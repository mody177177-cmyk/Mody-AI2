import assert from 'node:assert/strict';
import test from 'node:test';
import type { Redis } from '@upstash/redis';
import {
  acquireGlobalConcurrencySlot,
  compactChatMessages,
  createSessionSigningCookie,
  noteAbusiveAttempt,
  validateChatMessages,
  recordRateLimitAbuse,
  recordGlobalApiRequest,
  recordProviderAttempt,
  SECURITY_COOLDOWN_MS,
  SECURITY_MESSAGE_INTERVAL_MS,
  wrapResponseWithLease,
} from '@/lib/security';

type ActiveLease = { expiresAt: number };

class AtomicRedisMock {
  readonly counts = new Map<string, number>();
  readonly active = new Map<string, ActiveLease>();
  readonly circuit = new Map<string, { expiresAt: number; value: string }>();
  readonly cooldowns = new Map<string, number>();
  evalCalls = 0;

  async eval<T>(script: string, keys: string[], args: (string | number)[]): Promise<T> {
    this.evalCalls += 1;
    const now = Number(args[0]) || Date.now();

    if (script.includes('aggregate_request_spike') || script.includes('aggregate_provider_usage')) {
      const requestNow = Number(args[2]);
      const circuitKey = keys[2];
      const existing = this.circuit.get(circuitKey);
      if (existing && existing.expiresAt > requestNow) return 0 as T;
      if (existing) this.circuit.delete(circuitKey);
      const first = (this.counts.get(keys[0]) || 0) + 1;
      const second = (this.counts.get(keys[1]) || 0) + 1;
      this.counts.set(keys[0], first);
      this.counts.set(keys[1], second);
      const limit10 = Number(args[0]);
      const limit60 = Number(args[1]);
      if (first > limit10 || second > limit60) {
        const openedAt = Number(args[2]);
        const seconds = Number(args[3]);
        const reason = script.includes('aggregate_provider_usage') ? 'aggregate_provider_usage' : 'aggregate_request_spike';
        this.circuit.set(circuitKey, {
          expiresAt: openedAt + seconds * 1000,
          value: JSON.stringify({ reason, openedAt, expiresAt: openedAt + seconds * 1000 }),
        });
        return -1 as T;
      }
      return 1 as T;
    }

    if (script.includes('global_concurrency_limit')) {
      const activeKey = keys[0];
      const circuitKey = keys[1];
      for (const [token, lease] of this.active) {
        if (lease.expiresAt <= now) this.active.delete(token);
      }
      const existing = this.circuit.get(circuitKey);
      if (existing && existing.expiresAt > now) return 0 as T;
      const cap = Number(args[1]);
      const seconds = Number(args[2]);
      const token = String(args[4]);
      if (this.active.size >= cap) {
        this.circuit.set(circuitKey, {
          expiresAt: now + seconds * 1000,
          value: JSON.stringify({ reason: 'global_concurrency_limit', openedAt: now, expiresAt: now + seconds * 1000 }),
        });
        return -1 as T;
      }
      this.active.set(token, { expiresAt: now + Number(args[3]) });
      return 1 as T;
    }

    if (script.includes("redis.call('INCR'")) {
      const value = (this.counts.get(keys[0]) || 0) + 1;
      this.counts.set(keys[0], value);
      return value as T;
    }

    if (script.includes("redis.call('ZREM'")) {
      return Number(this.active.delete(String(args[0]))) as T;
    }

    throw new Error('Unexpected test Lua script.');
  }

  async set(key: string, value: string, options: { nx?: boolean; px?: number } = {}) {
    if (options.nx && this.cooldowns.has(key)) return null;
    if (options.px) this.cooldowns.set(key, options.px);
    return 'OK';
  }
}

function asRedis(mock: AtomicRedisMock) {
  return mock as unknown as Redis;
}

const envKeys = [
  'MODY_GLOBAL_REQUESTS_PER_10S',
  'MODY_GLOBAL_REQUESTS_PER_MINUTE',
  'MODY_GLOBAL_PROVIDER_CALLS_PER_10S',
  'MODY_GLOBAL_PROVIDER_CALLS_PER_MINUTE',
  'MODY_GLOBAL_AI_CONCURRENCY',
  'MODY_AI_CIRCUIT_SECONDS',
] as const;
const originalEnv = new Map(envKeys.map((key) => [key, process.env[key]]));

test.after(() => {
  for (const key of envKeys) {
    const value = originalEnv.get(key);
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
});

test('HTTPS session cookies work in embedded preview contexts', () => {
  const cookie = createSessionSigningCookie('signed-session-token', true);

  assert.match(cookie, /; Secure(?:;|$)/);
  assert.match(cookie, /; SameSite=None(?:;|$)/);
  assert.match(cookie, /; Partitioned(?:;|$)/);
  assert.match(cookie, /; HttpOnly(?:;|$)/);
});

test('local HTTP session cookies remain usable without secure transport', () => {
  const cookie = createSessionSigningCookie('signed-session-token', false);

  assert.match(cookie, /; SameSite=Lax(?:;|$)/);
  assert.doesNotMatch(cookie, /; Secure(?:;|$)/);
  assert.doesNotMatch(cookie, /; Partitioned(?:;|$)/);
});

test('shared concurrency admits no more than the configured cap atomically', async () => {
  process.env.MODY_GLOBAL_AI_CONCURRENCY = '4';
  const redis = new AtomicRedisMock();
  const results = await Promise.all(
    Array.from({ length: 50 }, (_, index) => acquireGlobalConcurrencySlot(asRedis(redis), `slot-${index}`)),
  );

  assert.equal(results.filter((result) => result === 1).length, 4);
  assert.equal(redis.active.size, 4);
  assert.equal(redis.evalCalls, 50);
});

test('expired concurrency leases are reclaimed during the next atomic acquisition', async () => {
  process.env.MODY_GLOBAL_AI_CONCURRENCY = '1';
  const redis = new AtomicRedisMock();
  redis.active.set('abandoned', { expiresAt: Date.now() - 1 });

  assert.equal(await acquireGlobalConcurrencySlot(asRedis(redis), 'new-request'), 1);
  assert.equal(redis.active.size, 1);
  assert.equal(redis.active.has('abandoned'), false);
});

test('aggregate request spikes open a temporary shared circuit across sessions', async () => {
  process.env.MODY_GLOBAL_REQUESTS_PER_10S = '2';
  process.env.MODY_GLOBAL_REQUESTS_PER_MINUTE = '100';
  process.env.MODY_AI_CIRCUIT_SECONDS = '60';
  const redis = new AtomicRedisMock();
  const realNow = Date.now;
  const clock = realNow();
  Date.now = () => clock;

  try {
    assert.equal(await recordGlobalApiRequest(asRedis(redis)), 1);
    assert.equal(await recordGlobalApiRequest(asRedis(redis)), 1);
    assert.equal(await recordGlobalApiRequest(asRedis(redis)), -1, JSON.stringify([...redis.counts]));
    assert.equal(await recordGlobalApiRequest(asRedis(redis)), 0);
    assert.equal(redis.circuit.size, 1);
  } finally {
    Date.now = realNow;
  }
});

test('provider usage trips the circuit and automatically recovers after its TTL', async () => {
  process.env.MODY_GLOBAL_PROVIDER_CALLS_PER_10S = '1';
  process.env.MODY_GLOBAL_PROVIDER_CALLS_PER_MINUTE = '100';
  process.env.MODY_AI_CIRCUIT_SECONDS = '60';
  const redis = new AtomicRedisMock();
  const realNow = Date.now;
  let clock = realNow();
  Date.now = () => clock;

  try {
    assert.equal(await recordProviderAttempt(asRedis(redis)), 1);
    assert.equal(await recordProviderAttempt(asRedis(redis)), -1);
    clock += 61_000;
    assert.equal(await recordProviderAttempt(asRedis(redis)), 1);
  } finally {
    Date.now = realNow;
  }
});

test('abuse counters stay atomic and the existing cooldown and cadence remain unchanged', async () => {
  assert.equal(SECURITY_COOLDOWN_MS, 5 * 60 * 1000);
  assert.equal(SECURITY_MESSAGE_INTERVAL_MS, 3 * 1000);
  const redis = new AtomicRedisMock();

  await Promise.all(Array.from({ length: 10 }, () => noteAbusiveAttempt(asRedis(redis), 'session', 'ip')));

  assert.equal(redis.cooldowns.get('mody:security:v1:cooldown:session:session'), SECURITY_COOLDOWN_MS);
  assert.equal(redis.cooldowns.has('mody:security:v1:cooldown:ip:ip'), false);
  assert.equal(redis.evalCalls, 20);
});

test('chat history is bounded before validation at 120, 121, and larger sizes', () => {
  const makeMessages = (count: number) => Array.from({ length: count }, (_, index) => ({
    role: index % 2 === 0 ? 'user' as const : 'assistant' as const,
    content: `message-${index}`,
  }));

  const atLimit = makeMessages(120);
  assert.equal(compactChatMessages(atLimit), atLimit);
  assert.equal(validateChatMessages(compactChatMessages(atLimit)), true);
  const overLimit = makeMessages(121);
  const compactedOverLimit = compactChatMessages(overLimit);
  assert.equal(validateChatMessages(compactedOverLimit), true);
  assert.deepEqual(compactedOverLimit, [
    ...makeMessages(121).slice(0, 16),
    ...makeMessages(121).slice(-104),
  ]);
  const longer = compactChatMessages(makeMessages(260));
  assert.ok(Array.isArray(longer));
  assert.equal(validateChatMessages(longer), true);
  assert.equal(longer.length, 120);
  assert.equal(longer[0].content, 'message-0');
  assert.equal(longer[15].content, 'message-15');
  assert.equal(longer[16].content, 'message-156');
  assert.equal(longer[119].content, 'message-259');
});

test('passive light polling limits do not escalate, while genuine abuse still cools down', async () => {
  const redis = new AtomicRedisMock();

  await Promise.all(Array.from({ length: 200 }, () =>
    recordRateLimitAbuse(asRedis(redis), 'poll-session', 'poll-ip', 'light', false),
  ));
  assert.equal(redis.counts.size, 0);
  assert.equal(redis.cooldowns.size, 0);

  await Promise.all(Array.from({ length: 10 }, () =>
    recordRateLimitAbuse(asRedis(redis), 'abusive-session', 'abusive-ip', 'ai'),
  ));
  assert.equal(redis.cooldowns.get('mody:security:v1:cooldown:session:abusive-session'), SECURITY_COOLDOWN_MS);
});

test('stream completion, cancellation, and errors release a lease exactly once', async (t) => {
  await t.test('completion', async () => {
    let releases = 0;
    const response = new Response(new ReadableStream<Uint8Array>({
      start(controller) {
        controller.enqueue(new TextEncoder().encode('ok'));
        controller.close();
      },
    }));
    const wrapped = wrapResponseWithLease(response, true, async () => { releases += 1; });

    assert.equal(await wrapped.text(), 'ok');
    assert.equal(releases, 1);
  });

  await t.test('client cancellation', async () => {
    let releases = 0;
    let cancelled = false;
    const response = new Response(new ReadableStream<Uint8Array>({
      cancel() { cancelled = true; },
    }));
    const wrapped = wrapResponseWithLease(response, true, async () => { releases += 1; });
    await wrapped.body?.cancel();

    assert.equal(cancelled, true);
    assert.equal(releases, 1);
  });

  await t.test('stream failure', async () => {
    let releases = 0;
    const response = new Response(new ReadableStream<Uint8Array>({
      start(controller) { controller.error(new Error('controlled stream failure')); },
    }));
    const wrapped = wrapResponseWithLease(response, true, async () => { releases += 1; });

    await assert.rejects(wrapped.text());
    assert.equal(releases, 1);
  });
});
