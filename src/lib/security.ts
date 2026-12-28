import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import { Redis } from '@upstash/redis';
import { checkBotId } from 'botid/server';

export const GENERIC_SECURITY_ERROR = 'Something went wrong. Please try again later.';
export const SESSION_LIFETIME_SECONDS = 60 * 60 * 24 * 30;
export const SECURITY_COOLDOWN_MS = 5 * 60 * 1000;
export const SECURITY_MESSAGE_INTERVAL_MS = 3 * 1000;
const COOLDOWN_MS = SECURITY_COOLDOWN_MS;
const MESSAGE_INTERVAL_MS = SECURITY_MESSAGE_INTERVAL_MS;
const ACTIVE_REQUEST_TTL_SECONDS = 2 * 60;
const GLOBAL_SLOT_LEASE_MS = 120_000;
const RATE_LIMIT_PREFIX = 'mody:security:v1';
const GLOBAL_ACTIVE_KEY = `${RATE_LIMIT_PREFIX}:global:active`;
const GLOBAL_CIRCUIT_KEY = `${RATE_LIMIT_PREFIX}:global:circuit`;

const GLOBAL_REQUESTS_LUA = `
  local circuit = redis.call('GET', KEYS[3])
if circuit then return 0 end
local count10 = redis.call('INCR', KEYS[1])
if count10 == 1 then redis.call('EXPIRE', KEYS[1], 12) end
local count60 = redis.call('INCR', KEYS[2])
if count60 == 1 then redis.call('EXPIRE', KEYS[2], 62) end
if count10 > tonumber(ARGV[1]) or count60 > tonumber(ARGV[2]) then
  local state = cjson.encode({ reason = 'aggregate_request_spike', openedAt = tonumber(ARGV[3]), expiresAt = tonumber(ARGV[3]) + tonumber(ARGV[4]) * 1000 })
  redis.call('SET', KEYS[3], state, 'EX', tonumber(ARGV[4]), 'NX')
  return -1
end
return 1
`;

const PROVIDER_ATTEMPTS_LUA = `
  local circuit = redis.call('GET', KEYS[3])
if circuit then return 0 end
local count10 = redis.call('INCR', KEYS[1])
if count10 == 1 then redis.call('EXPIRE', KEYS[1], 12) end
local count60 = redis.call('INCR', KEYS[2])
if count60 == 1 then redis.call('EXPIRE', KEYS[2], 62) end
if count10 > tonumber(ARGV[1]) or count60 > tonumber(ARGV[2]) then
  local state = cjson.encode({ reason = 'aggregate_provider_usage', openedAt = tonumber(ARGV[3]), expiresAt = tonumber(ARGV[3]) + tonumber(ARGV[4]) * 1000 })
  redis.call('SET', KEYS[3], state, 'EX', tonumber(ARGV[4]), 'NX')
  return -1
end
return 1
`;

const ACQUIRE_GLOBAL_SLOT_LUA = `
redis.call('ZREMRANGEBYSCORE', KEYS[1], '-inf', ARGV[1])
if redis.call('EXISTS', KEYS[2]) == 1 then return 0 end
if redis.call('ZCARD', KEYS[1]) >= tonumber(ARGV[2]) then
  local state = cjson.encode({ reason = 'global_concurrency_limit', openedAt = tonumber(ARGV[1]), expiresAt = tonumber(ARGV[1]) + tonumber(ARGV[3]) * 1000 })
  redis.call('SET', KEYS[2], state, 'EX', tonumber(ARGV[3]), 'NX')
  return -1
end
redis.call('ZADD', KEYS[1], tonumber(ARGV[1]) + tonumber(ARGV[4]), ARGV[5])
return 1
`;

const RENEW_GLOBAL_SLOT_LUA = `
if redis.call('ZSCORE', KEYS[1], ARGV[1]) then
  redis.call('ZADD', KEYS[1], tonumber(ARGV[2]) + tonumber(ARGV[3]), ARGV[1])
  return 1
end
return 0
`;

const RELEASE_GLOBAL_SLOT_LUA = `return redis.call('ZREM', KEYS[1], ARGV[1])`;
const RENEW_SESSION_SLOT_LUA = `
if redis.call('GET', KEYS[1]) == ARGV[1] then return redis.call('EXPIRE', KEYS[1], tonumber(ARGV[2])) end
return 0
`;
const RELEASE_SESSION_SLOT_LUA = `
if redis.call('GET', KEYS[1]) == ARGV[1] then return redis.call('DEL', KEYS[1]) end
return 0
`;
const RESET_CIRCUIT_LUA = `return redis.call('DEL', unpack(KEYS))`;

export function sessionCookieName() {
  return process.env.NODE_ENV === 'production' ? '__Host-mody_session' : 'mody_session';
}

function sessionSigningKey() {
  const key = process.env.MODY_SESSION_SECRET;
  return key && Buffer.byteLength(key) >= 32 ? key : null;
}

function signSessionPayload(payload: string) {
  const key = sessionSigningKey();
  if (!key) return null;
  return createHmac('sha256', key).update(`mody-session-v1:${payload}`).digest('base64url');
}

export function createSessionToken(now = Date.now()) {
  const id = randomBytes(32).toString('base64url');
  const expiresAt = now + SESSION_LIFETIME_SECONDS * 1000;
  const payload = Buffer.from(`${id}.${expiresAt}`).toString('base64url');
  const signature = signSessionPayload(payload);
  return signature ? `${payload}.${signature}` : null;
}

export function verifySessionToken(token: string | undefined, now = Date.now()) {
  if (!token) return null;
  const [payload, signature, extra] = token.split('.');
  if (!payload || !signature || extra) return null;

  const expected = signSessionPayload(payload);
  if (!expected) return null;
  const actualBuffer = Buffer.from(signature);
  const expectedBuffer = Buffer.from(expected);
  if (actualBuffer.length !== expectedBuffer.length || !timingSafeEqual(actualBuffer, expectedBuffer)) return null;

  try {
    const decoded = Buffer.from(payload, 'base64url').toString('utf8');
    const separator = decoded.lastIndexOf('.');
    const id = decoded.slice(0, separator);
    const expiresAt = Number(decoded.slice(separator + 1));
    if (!id || !Number.isSafeInteger(expiresAt) || expiresAt <= now) return null;
    return { id, expiresAt };
  } catch {
    return null;
  }
}

export function getSessionIdFromRequest(request: Request) {
  const cookieName = sessionCookieName();
  const cookieHeader = request.headers.get('cookie') || '';
  const cookie = cookieHeader
    .split(';')
    .map((part) => part.trim())
    .find((part) => part.startsWith(`${cookieName}=`));
  return verifySessionToken(cookie?.slice(cookieName.length + 1))?.id || null;
}

let redisClient: Redis | null = null;
let redisClientKey = '';

function resolveUpstashRestConfig() {
  const rawUrl = process.env.UPSTASH_REDIS_REST_URL?.trim();
  const token = process.env.UPSTASH_REDIS_REST_TOKEN?.trim();
  if (!rawUrl || !token || token.startsWith('sk-')) return null;
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'https:' || !parsed.hostname.endsWith('.upstash.io')) return null;
    return { url: parsed.origin, token };
  } catch {
    return null;
  }
}

export function getSecurityRedis() {
  const upstash = resolveUpstashRestConfig();
  const url = upstash?.url || process.env.KV_REST_API_URL;
  const token = upstash?.token || process.env.KV_REST_API_TOKEN;
  if (!url || !token) throw new Error('Shared security storage is not configured.');
  const clientKey = `${url}|${token}`;
  if (!redisClient || redisClientKey !== clientKey) {
    redisClient = new Redis({ url, token, enableTelemetry: false });
    redisClientKey = clientKey;
  }
  return redisClient;
}

type RedisLuaClient = Redis & {
  eval<T>(script: string, keys: string[], args: (string | number)[]): Promise<T>;
};

function runLua<T>(redis: Redis, script: string, keys: string[], args: (string | number)[]) {
  return (redis as RedisLuaClient).eval<T>(script, keys, args);
}

function boundedEnvNumber(name: string, fallback: number, min: number, max: number) {
  const value = Number(process.env[name]);
  return Number.isInteger(value) && value >= min && value <= max ? value : fallback;
}

function globalThresholds() {
  return {
    requests10s: boundedEnvNumber('MODY_GLOBAL_REQUESTS_PER_10S', 600, 1, 100_000),
    requests60s: boundedEnvNumber('MODY_GLOBAL_REQUESTS_PER_MINUTE', 3_000, 1, 1_000_000),
    providers10s: boundedEnvNumber('MODY_GLOBAL_PROVIDER_CALLS_PER_10S', 150, 1, 100_000),
    providers60s: boundedEnvNumber('MODY_GLOBAL_PROVIDER_CALLS_PER_MINUTE', 900, 1, 1_000_000),
    concurrency: boundedEnvNumber('MODY_GLOBAL_AI_CONCURRENCY', 40, 1, 2_000),
    circuitSeconds: boundedEnvNumber('MODY_AI_CIRCUIT_SECONDS', 60, 10, 900),
  };
}

function globalWindowKey(kind: string, seconds: number, now = Date.now()) {
  return `${RATE_LIMIT_PREFIX}:global:${kind}:${Math.floor(now / (seconds * 1000))}`;
}

// Instance-local limiter used only while shared security storage rejects commands
// (for example after the Upstash monthly request quota is exhausted).
const memoryCounters = new Map<string, { count: number; expiresAt: number }>();
const memoryReservations = new Map<string, number>();
const memorySessionLeases = new Map<string, { token: string; expiresAt: number }>();
const memoryGlobalLeases = new Map<string, number>();
let memoryCircuitUntil = 0;

function pruneMemoryState(now: number) {
  if (memoryCounters.size > 2_000) {
    for (const [key, entry] of memoryCounters) if (entry.expiresAt <= now) memoryCounters.delete(key);
  }
  if (memoryReservations.size > 2_000) {
    for (const [key, expiresAt] of memoryReservations) if (expiresAt <= now) memoryReservations.delete(key);
  }
  if (memorySessionLeases.size > 2_000) {
    for (const [key, lease] of memorySessionLeases) if (lease.expiresAt <= now) memorySessionLeases.delete(key);
  }
  if (memoryGlobalLeases.size > 2_000) {
    for (const [token, expiresAt] of memoryGlobalLeases) if (expiresAt <= now) memoryGlobalLeases.delete(token);
  }
}

function memoryIncrement(key: string, ttlMs: number, now: number) {
  const entry = memoryCounters.get(key);
  if (!entry || entry.expiresAt <= now) {
    memoryCounters.set(key, { count: 1, expiresAt: now + ttlMs });
    return 1;
  }
  entry.count += 1;
  return entry.count;
}

function memoryReserve(key: string, ttlMs: number, now: number) {
  const existing = memoryReservations.get(key);
  if (existing && existing > now) return false;
  memoryReservations.set(key, now + ttlMs);
  return true;
}

function memoryReserved(key: string, now: number) {
  const expiresAt = memoryReservations.get(key);
  if (expiresAt === undefined) return false;
  if (expiresAt <= now) {
    memoryReservations.delete(key);
    return false;
  }
  return true;
}

function memoryNoteAbusiveAttempt(sessionKey: string, ipKey: string, now: number) {
  const sessionViolations = memoryIncrement(`violations:session:${sessionKey}:${Math.floor(now / 60_000)}`, 62_000, now);
  const ipViolations = memoryIncrement(`violations:ip:${ipKey}:${Math.floor(now / 60_000)}`, 62_000, now);
  if (sessionViolations >= 10) memoryReservations.set(`cooldown:session:${sessionKey}`, now + COOLDOWN_MS);
  if (ipViolations >= 60) memoryReservations.set(`cooldown:ip:${ipKey}`, now + COOLDOWN_MS);
}

function memoryGlobalAdmission(kind: 'requests' | 'providers', now: number) {
  if (memoryCircuitUntil > now) return 0;
  const thresholds = globalThresholds();
  const limit10s = kind === 'requests' ? thresholds.requests10s : thresholds.providers10s;
  const limit60s = kind === 'requests' ? thresholds.requests60s : thresholds.providers60s;
  const count10s = memoryIncrement(`global:${kind}:10s:${Math.floor(now / 10_000)}`, 12_000, now);
  const count60s = memoryIncrement(`global:${kind}:60s:${Math.floor(now / 60_000)}`, 62_000, now);
  if (count10s > limit10s || count60s > limit60s) {
    memoryCircuitUntil = now + thresholds.circuitSeconds * 1000;
    return -1;
  }
  return 1;
}

export async function recordGlobalApiRequest(redis?: Redis) {
  const now = Date.now();
  const thresholds = globalThresholds();
  try {
    const client = redis ?? getSecurityRedis();
    return await runLua<number>(client, GLOBAL_REQUESTS_LUA, [
      globalWindowKey('requests:10s', 10, now),
      globalWindowKey('requests:60s', 60, now),
      GLOBAL_CIRCUIT_KEY,
    ], [thresholds.requests10s, thresholds.requests60s, now, thresholds.circuitSeconds]);
  } catch {
    pruneMemoryState(now);
    return memoryGlobalAdmission('requests', now);
  }
}

export class ProviderAdmissionError extends Error {
  constructor() {
    super('Provider request admission is unavailable.');
    this.name = 'ProviderAdmissionError';
  }
}

export async function recordProviderAttempt(redis?: Redis) {
  const now = Date.now();
  const thresholds = globalThresholds();
  try {
    const client = redis ?? getSecurityRedis();
    return await runLua<number>(client, PROVIDER_ATTEMPTS_LUA, [
      globalWindowKey('providers:10s', 10, now),
      globalWindowKey('providers:60s', 60, now),
      GLOBAL_CIRCUIT_KEY,
    ], [thresholds.providers10s, thresholds.providers60s, now, thresholds.circuitSeconds]);
  } catch {
    pruneMemoryState(now);
    return memoryGlobalAdmission('providers', now);
  }
}

export async function acquireGlobalConcurrencySlot(redis: Redis, token: string) {
  const now = Date.now();
  const thresholds = globalThresholds();
  return runLua<number>(redis, ACQUIRE_GLOBAL_SLOT_LUA, [GLOBAL_ACTIVE_KEY, GLOBAL_CIRCUIT_KEY], [
    now,
    thresholds.concurrency,
    thresholds.circuitSeconds,
    GLOBAL_SLOT_LEASE_MS,
    token,
  ]);
}

export async function getEmergencyCircuitState() {
  const redis = getSecurityRedis();
  const raw = await redis.get<string>(GLOBAL_CIRCUIT_KEY);
  let state: { reason?: string; openedAt?: number; expiresAt?: number } | null = null;
  if (raw) {
    try {
      state = JSON.parse(raw);
    } catch {
      state = { reason: 'active', expiresAt: Date.now() + 1_000 };
    }
  }
  const now = Date.now();
  const current10s = globalWindowKey('providers:10s', 10, now);
  const current60s = globalWindowKey('providers:60s', 60, now);
  await redis.zremrangebyscore(GLOBAL_ACTIVE_KEY, 0, now);
  const active = await redis.zcard(GLOBAL_ACTIVE_KEY);
  const [providerCalls10s, providerCalls60s, request10s, requests60s] = await Promise.all([
    redis.get<number>(current10s),
    redis.get<number>(current60s),
    redis.get<number>(globalWindowKey('requests:10s', 10, now)),
    redis.get<number>(globalWindowKey('requests:60s', 60, now)),
  ]);
  return {
    paused: Boolean(state),
    reason: state?.reason || null,
    openedAt: state?.openedAt || null,
    expiresAt: state?.expiresAt || null,
    activeGlobalRequests: active,
    providerCalls10s: Number(providerCalls10s) || 0,
    providerCalls60s: Number(providerCalls60s) || 0,
    requests10s: Number(request10s) || 0,
    requests60s: Number(requests60s) || 0,
    thresholds: globalThresholds(),
  };
}

export async function resetEmergencyCircuit() {
  const redis = getSecurityRedis();
  const now = Date.now();
  return runLua<number>(redis, RESET_CIRCUIT_LUA, [
    GLOBAL_CIRCUIT_KEY,
    globalWindowKey('requests:10s', 10, now),
    globalWindowKey('requests:60s', 60, now),
    globalWindowKey('providers:10s', 10, now),
    globalWindowKey('providers:60s', 60, now),
  ], []);
}

export function securityResponse(status = 429) {
  return Response.json({ error: GENERIC_SECURITY_ERROR }, { status });
}

export class RequestBodyError extends Error {
  constructor(public readonly status: 400 | 413) {
    super(status === 413 ? 'Request body too large.' : 'Invalid request body.');
  }
}

export async function readJsonBody<T>(request: Request, maxBytes: number): Promise<T> {
  const contentLength = Number(request.headers.get('content-length') || 0);
  if (contentLength > maxBytes) throw new RequestBodyError(413);
  if (!request.body) throw new RequestBodyError(400);

  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let totalBytes = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      totalBytes += value.byteLength;
      if (totalBytes > maxBytes) {
        await reader.cancel();
        throw new RequestBodyError(413);
      }
      chunks.push(value);
    }
  } catch (error) {
    if (error instanceof RequestBodyError) throw error;
    throw new RequestBodyError(400);
  }

  try {
    const bytes = new Uint8Array(totalBytes);
    let offset = 0;
    for (const chunk of chunks) {
      bytes.set(chunk, offset);
      offset += chunk.byteLength;
    }
    return JSON.parse(new TextDecoder().decode(bytes)) as T;
  } catch {
    throw new RequestBodyError(400);
  }
}

export type ChatMessage = {
  role: 'user' | 'assistant';
  content: string;
  images?: string[];
};

export function compactChatMessages(value: unknown): unknown {
  if (!Array.isArray(value) || value.length <= 120) return value;
  return [...value.slice(0, 16), ...value.slice(-104)];
}

export function validateChatMessages(value: unknown): value is ChatMessage[] {
  if (!Array.isArray(value) || value.length === 0 || value.length > 120) return false;
  let totalTextLength = 0;
  let totalImageLength = 0;

  for (const message of value) {
    if (!message || typeof message !== 'object') return false;
    const candidate = message as Record<string, unknown>;
    if (candidate.role !== 'user' && candidate.role !== 'assistant') return false;
    if (typeof candidate.content !== 'string' || candidate.content.length > 40_000) return false;
    totalTextLength += candidate.content.length;
    if (totalTextLength > 240_000) return false;

    if (candidate.images !== undefined) {
      if (!Array.isArray(candidate.images) || candidate.images.length > 4) return false;
      for (const image of candidate.images) {
        if (typeof image !== 'string' || image.length > 7_500_000) return false;
        if (image.startsWith('data:')) {
          if (!/^data:image\/(?:png|jpeg|webp|gif);base64,[A-Za-z0-9+/]+=*$/.test(image)) return false;
        } else {
          try {
            const url = new URL(image);
            if (url.protocol !== 'https:') return false;
          } catch {
            return false;
          }
        }
        totalImageLength += image.length;
        if (totalImageLength > 7_500_000) return false;
      }
    }
  }

  return true;
}

export function isStringWithin(value: unknown, maxLength: number) {
  return typeof value === 'string' && value.trim().length > 0 && value.length <= maxLength;
}

function digestKey(value: string) {
  const key = sessionSigningKey();
  if (!key) throw new Error('Session signing is not configured.');
  return createHmac('sha256', key).update(value).digest('hex');
}

function getClientIp(request: Request) {
  const trustedIp = request.headers.get('x-real-ip')?.trim();
  if (trustedIp) return trustedIp;
  const forwarded = request.headers.get('x-forwarded-for');
  return forwarded?.split(',')[0]?.trim() || 'unknown';
}

const INCREMENT_WITH_TTL_LUA = `
local count = redis.call('INCR', KEYS[1])
if count == 1 then redis.call('EXPIRE', KEYS[1], tonumber(ARGV[1])) end
return count
`;

export async function incrementSecurityWindow(redis: Redis, key: string, ttlSeconds: number) {
  return runLua<number>(redis, INCREMENT_WITH_TTL_LUA, [key], [ttlSeconds]);
}

export async function noteAbusiveAttempt(redis: Redis, sessionKey: string, ipKey: string) {
  const [sessionViolations, ipViolations] = await Promise.all([
    incrementSecurityWindow(redis, `${RATE_LIMIT_PREFIX}:violations:session:${sessionKey}`, 60),
    incrementSecurityWindow(redis, `${RATE_LIMIT_PREFIX}:violations:ip:${ipKey}`, 60),
  ]);
  const cooldowns: Promise<unknown>[] = [];
  if (sessionViolations >= 10) {
    cooldowns.push(redis.set(`${RATE_LIMIT_PREFIX}:cooldown:session:${sessionKey}`, '1', { nx: true, px: COOLDOWN_MS }));
  }
  if (ipViolations >= 60) {
    cooldowns.push(redis.set(`${RATE_LIMIT_PREFIX}:cooldown:ip:${ipKey}`, '1', { nx: true, px: COOLDOWN_MS }));
  }
  if (cooldowns.length) await Promise.all(cooldowns);
}

export type ProtectionKind = 'ai' | 'expensive' | 'light';

export async function recordRateLimitAbuse(
  redis: Redis,
  sessionKey: string,
  ipKey: string,
  kind: ProtectionKind,
  escalateLightRateLimit = true,
) {
  if (kind === 'light' && !escalateLightRateLimit) return;
  await noteAbusiveAttempt(redis, sessionKey, ipKey);
}

export type ProtectionLease = {
  sessionId: string;
  release: () => Promise<void>;
  wrap: (response: Response) => Response;
};

export type ProtectionResult = { lease: ProtectionLease } | { response: Response };

export function wrapResponseWithLease(response: Response, hasLease: boolean, release: () => Promise<void>) {
  if (!hasLease || !response.body) {
    void release();
    return response;
  }

  const reader = response.body.getReader();
  const body = new ReadableStream<Uint8Array>({
    async pull(controller) {
      try {
        const result = await reader.read();
        if (result.done) {
          controller.close();
          await release();
        } else {
          controller.enqueue(result.value);
        }
      } catch (error) {
        controller.error(error);
        await release();
      }
    },
    async cancel(reason) {
      try {
        await reader.cancel(reason);
      } finally {
        await release();
      }
    },
  });

  return new Response(body, {
    status: response.status,
    statusText: response.statusText,
    headers: new Headers(response.headers),
  });
}

type InMemoryProtectionInput = {
  sessionId: string;
  sessionKey: string;
  ipKey: string;
  kind: ProtectionKind;
  options: { lightLimit?: number; escalateLightRateLimit?: boolean };
  globalAccounted: boolean;
};

function protectApiRequestInMemory(input: InMemoryProtectionInput): ProtectionResult {
  const now = Date.now();
  pruneMemoryState(now);
  const thresholds = globalThresholds();

  if (!input.globalAccounted) {
    const globalState = memoryGlobalAdmission('requests', now);
    if (input.kind !== 'light' && globalState !== 1) return { response: securityResponse(503) };
  }

  const sessionCooldownKey = `cooldown:session:${input.sessionKey}`;
  const ipCooldownKey = `cooldown:ip:${input.ipKey}`;
  if (memoryReserved(sessionCooldownKey, now) || memoryReserved(ipCooldownKey, now)) {
    return { response: securityResponse(429) };
  }

  const ipRequests = memoryIncrement(`requests:ip:${input.ipKey}:${Math.floor(now / 60_000)}`, 62_000, now);
  if (ipRequests > 600) {
    memoryReservations.set(ipCooldownKey, now + COOLDOWN_MS);
    return { response: securityResponse(429) };
  }

  if (input.kind === 'light') {
    const sessionRequests = memoryIncrement(`requests:light:${input.sessionKey}:${Math.floor(now / 60_000)}`, 62_000, now);
    if (sessionRequests > (input.options.lightLimit ?? 90)) {
      if (input.options.escalateLightRateLimit !== false) memoryNoteAbusiveAttempt(input.sessionKey, input.ipKey, now);
      return { response: securityResponse(429) };
    }
    return { lease: { sessionId: input.sessionId, release: async () => {}, wrap: (response) => response } };
  }

  if (!memoryReserve(`cadence:${input.sessionKey}`, MESSAGE_INTERVAL_MS, now)) {
    memoryNoteAbusiveAttempt(input.sessionKey, input.ipKey, now);
    return { response: securityResponse(429) };
  }

  const existingLease = memorySessionLeases.get(input.sessionKey);
  if (existingLease && existingLease.expiresAt > now) {
    memoryNoteAbusiveAttempt(input.sessionKey, input.ipKey, now);
    return { response: securityResponse(429) };
  }

  for (const [activeToken, expiresAt] of memoryGlobalLeases) {
    if (expiresAt <= now) memoryGlobalLeases.delete(activeToken);
  }
  if (memoryGlobalLeases.size >= thresholds.concurrency) {
    memoryCircuitUntil = Math.max(memoryCircuitUntil, now + thresholds.circuitSeconds * 1000);
    memoryNoteAbusiveAttempt(input.sessionKey, input.ipKey, now);
    return { response: securityResponse(503) };
  }

  const token = randomBytes(18).toString('base64url');
  memorySessionLeases.set(input.sessionKey, { token, expiresAt: now + ACTIVE_REQUEST_TTL_SECONDS * 1000 });
  memoryGlobalLeases.set(token, now + GLOBAL_SLOT_LEASE_MS);

  let released = false;
  const release = async () => {
    if (released) return;
    released = true;
    memoryGlobalLeases.delete(token);
    if (memorySessionLeases.get(input.sessionKey)?.token === token) memorySessionLeases.delete(input.sessionKey);
  };

  return {
    lease: {
      sessionId: input.sessionId,
      release,
      wrap: (response: Response) => wrapResponseWithLease(response, true, release),
    },
  };
}

export async function protectApiRequest(
  request: Request,
  kind: ProtectionKind = 'ai',
  options: { detectBots?: boolean; lightLimit?: number; escalateLightRateLimit?: boolean } = {},
): Promise<ProtectionResult> {
  const sessionId = getSessionIdFromRequest(request);
  if (!sessionId) return { response: securityResponse(429) };

  if (options.detectBots !== false) {
    try {
      const botStatus = await checkBotId();
      if (botStatus.isBot) return { response: securityResponse(429) };
    } catch {
      if (process.env.NODE_ENV === 'production') return { response: securityResponse(503) };
    }
  }

  let sessionKey: string;
  let ipKey: string;
  try {
    sessionKey = digestKey(`session:${sessionId}`);
    ipKey = digestKey(`ip:${getClientIp(request)}`);
  } catch {
    return { response: securityResponse(503) };
  }

  let redis: Redis;
  let globalRequestState: number;
  try {
    redis = getSecurityRedis();
    globalRequestState = await recordGlobalApiRequest(redis);
  } catch {
    return protectApiRequestInMemory({ sessionId, sessionKey, ipKey, kind, options, globalAccounted: false });
  }

  if (kind !== 'light' && globalRequestState !== 1) {
    return { response: securityResponse(503) };
  }

  const sessionCooldownKey = `${RATE_LIMIT_PREFIX}:cooldown:session:${sessionKey}`;
  const ipCooldownKey = `${RATE_LIMIT_PREFIX}:cooldown:ip:${ipKey}`;
  const sessionActiveKey = `${RATE_LIMIT_PREFIX}:active:${sessionKey}`;
  const requiresLease = kind !== 'light';
  const activeToken = requiresLease ? randomBytes(18).toString('base64url') : null;
  let sessionLeaseAcquired = false;
  let globalLeaseAcquired = false;

  try {
    const [sessionCooldown, ipCooldown] = await Promise.all([
      redis.exists(sessionCooldownKey),
      redis.exists(ipCooldownKey),
    ]);
    if (sessionCooldown || ipCooldown) return { response: securityResponse(429) };

    const ipRequests = await incrementSecurityWindow(redis, `${RATE_LIMIT_PREFIX}:requests:ip:${ipKey}`, 60);
    if (ipRequests > 600) {
      await redis.set(ipCooldownKey, '1', { nx: true, px: COOLDOWN_MS });
      return { response: securityResponse(429) };
    }

    if (!requiresLease) {
      const sessionRequests = await incrementSecurityWindow(redis, `${RATE_LIMIT_PREFIX}:requests:light:${sessionKey}`, 60);
      const maxRequests = options.lightLimit ?? 90;
      if (sessionRequests > maxRequests) {
        await recordRateLimitAbuse(redis, sessionKey, ipKey, kind, options.escalateLightRateLimit);
        return { response: securityResponse(429) };
      }
    } else {
      const cadenceAccepted = await redis.set(
        `${RATE_LIMIT_PREFIX}:cadence:${sessionKey}`,
        '1',
        { nx: true, px: MESSAGE_INTERVAL_MS },
      );
      if (!cadenceAccepted) {
        await noteAbusiveAttempt(redis, sessionKey, ipKey);
        return { response: securityResponse(429) };
      }

      const sessionAcquired = await redis.set(sessionActiveKey, activeToken, { nx: true, ex: ACTIVE_REQUEST_TTL_SECONDS });
      if (!sessionAcquired) {
        await noteAbusiveAttempt(redis, sessionKey, ipKey);
        return { response: securityResponse(429) };
      }
      sessionLeaseAcquired = true;

      const leaseToken = activeToken;
      if (!leaseToken) return { response: securityResponse(503) };
      const globalAcquired = await acquireGlobalConcurrencySlot(redis, leaseToken);
      if (globalAcquired !== 1) {
        await runLua<number>(redis, RELEASE_SESSION_SLOT_LUA, [sessionActiveKey], [leaseToken]);
        sessionLeaseAcquired = false;
        await noteAbusiveAttempt(redis, sessionKey, ipKey);
        return { response: securityResponse(503) };
      }
      globalLeaseAcquired = true;
    }
  } catch {
    if (sessionLeaseAcquired && activeToken) {
      await runLua<number>(redis, RELEASE_SESSION_SLOT_LUA, [sessionActiveKey], [activeToken]).catch(() => 0);
    }
    if (globalLeaseAcquired && activeToken) {
      await runLua<number>(redis, RELEASE_GLOBAL_SLOT_LUA, [GLOBAL_ACTIVE_KEY], [activeToken]).catch(() => 0);
    }
    return protectApiRequestInMemory({ sessionId, sessionKey, ipKey, kind, options, globalAccounted: true });
  }

  let released = false;
  let heartbeat: ReturnType<typeof setInterval> | null = null;
  const renewLeases = async () => {
    if (!activeToken) return;
    const now = Date.now();
    try {
      await Promise.all([
        runLua<number>(redis, RENEW_GLOBAL_SLOT_LUA, [GLOBAL_ACTIVE_KEY], [activeToken, now, GLOBAL_SLOT_LEASE_MS]),
        runLua<number>(redis, RENEW_SESSION_SLOT_LUA, [sessionActiveKey], [activeToken, ACTIVE_REQUEST_TTL_SECONDS]),
      ]);
    } catch {
      // Lease expirations recover slots if Redis cannot renew them.
    }
  };

  if (activeToken) {
    heartbeat = setInterval(() => { void renewLeases(); }, Math.floor(GLOBAL_SLOT_LEASE_MS / 3));
    heartbeat.unref?.();
  }

  const release = async () => {
    if (released) return;
    released = true;
    if (heartbeat) clearInterval(heartbeat);
    if (!activeToken) return;
    await Promise.all([
      runLua<number>(redis, RELEASE_GLOBAL_SLOT_LUA, [GLOBAL_ACTIVE_KEY], [activeToken]).catch(() => 0),
      runLua<number>(redis, RELEASE_SESSION_SLOT_LUA, [sessionActiveKey], [activeToken]).catch(() => 0),
    ]);
  };

  const wrap = (response: Response) => wrapResponseWithLease(response, Boolean(activeToken), release);

  return { lease: { sessionId, release, wrap } };
}

export function isAdminTokenValid(candidate: string | null | undefined) {
  const expected = process.env.MODY_ADMIN_TOKEN;
  if (!candidate || !expected || Buffer.byteLength(expected) < 32) return false;
  const candidateBuffer = Buffer.from(candidate);
  const expectedBuffer = Buffer.from(expected);
  return candidateBuffer.length === expectedBuffer.length && timingSafeEqual(candidateBuffer, expectedBuffer);
}

export function createSessionSigningCookie(token: string, secure = process.env.NODE_ENV === 'production') {
  const attributes = [
    `${sessionCookieName()}=${token}`,
    'Path=/',
    `Max-Age=${SESSION_LIFETIME_SECONDS}`,
    'HttpOnly',
    secure ? 'Secure' : '',
    secure ? 'SameSite=None' : 'SameSite=Lax',
    secure ? 'Partitioned' : '',
  ].filter(Boolean);

  return attributes.join('; ');
}
