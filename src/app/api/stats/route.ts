import { randomUUID } from 'node:crypto';
import { NextRequest } from 'next/server';
import {
  GENERIC_SECURITY_ERROR,
  getSecurityRedis,
  isAdminTokenValid,
  getEmergencyCircuitState,
  protectApiRequest,
  resetEmergencyCircuit,
} from '@/lib/security';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const ACTIVE_SESSIONS_KEY = 'mody:stats:active-sessions:v1';
const API_USAGE_KEY = 'mody:stats:api-usage:v1';
const API_LOGS_KEY = 'mody:stats:api-logs:v1';
const PROVIDERS = new Set(['groq', 'gemini', 'openrouter', 'xkiro', 'nvidia', 'gateway', 'zenmux', 'bazaarlink', 'sambanova', 'aimlapi', 'experiential']);

export async function GET(request: NextRequest) {
  const protection = await protectApiRequest(request, 'light', { lightLimit: 180, escalateLightRateLimit: false });
  if ('response' in protection) return protection.response;
  const { lease } = protection;

  try {
    const redis = getSecurityRedis();
    const { searchParams } = new URL(request.url);
    const action = searchParams.get('action');
    const now = Date.now();

    if (action === 'security') {
      const authorization = request.headers.get('authorization') || '';
      const token = authorization.startsWith('Bearer ') ? authorization.slice(7) : null;
      if (!isAdminTokenValid(token)) {
        return lease.wrap(Response.json({ error: GENERIC_SECURITY_ERROR }, { status: 401 }));
      }
      return lease.wrap(Response.json(await getEmergencyCircuitState(), {
        headers: { 'Cache-Control': 'no-store' },
      }));
    }

    if (action === 'ping') {
      await redis.zadd(ACTIVE_SESSIONS_KEY, { score: now, member: lease.sessionId });
      await redis.zremrangebyscore(ACTIVE_SESSIONS_KEY, 0, now - 30_000);
      return lease.wrap(Response.json({ ok: true }));
    }

    if (action === 'log') {
      const provider = searchParams.get('provider') || '';
      const model = searchParams.get('model') || '';
      if (PROVIDERS.has(provider) && /^[A-Za-z0-9._:/-]{1,120}$/.test(model)) {
        await redis.hincrby(API_USAGE_KEY, provider, 1);
        await redis.lpush(API_LOGS_KEY, JSON.stringify({
          id: randomUUID(),
          time: now,
          event: 'LLM_REQUEST',
          details: `[${provider.toUpperCase()}] Request to ${model}`,
        }));
        await redis.ltrim(API_LOGS_KEY, 0, 49);
      }
      return lease.wrap(Response.json({ ok: true }));
    }

    if (action === 'get') {
      const authorization = request.headers.get('authorization') || '';
      const token = authorization.startsWith('Bearer ') ? authorization.slice(7) : null;
      if (!isAdminTokenValid(token)) {
        return lease.wrap(Response.json({ error: GENERIC_SECURITY_ERROR }, { status: 401 }));
      }

      await redis.zremrangebyscore(ACTIVE_SESSIONS_KEY, 0, now - 30_000);
      const [onlineUsers, rawUsage, rawLogs] = await Promise.all([
        redis.zcard(ACTIVE_SESSIONS_KEY),
        redis.hgetall<Record<string, number | string>>(API_USAGE_KEY),
        redis.lrange<string>(API_LOGS_KEY, 0, 49),
      ]);
      const logs = rawLogs.map((entry) => {
        try {
          const parsed = JSON.parse(entry);
          if (!parsed || typeof parsed !== 'object') return null;
          return {
            id: String(parsed.id).slice(0, 80),
            time: Number(parsed.time) || 0,
            event: String(parsed.event).slice(0, 60),
            details: String(parsed.details).slice(0, 240),
          };
        } catch {
          return null;
        }
      }).filter(Boolean);

      return lease.wrap(Response.json({
        onlineUsers,
        apiUsage: rawUsage || {},
        logs,
      }));
    }

    return lease.wrap(Response.json({ error: GENERIC_SECURITY_ERROR }, { status: 400 }));
  } catch {
    await lease.release();
    return Response.json({ error: GENERIC_SECURITY_ERROR }, { status: 503 });
  }
}

export async function POST(request: NextRequest) {
  const protection = await protectApiRequest(request, 'light', { lightLimit: 180 });
  if ('response' in protection) return protection.response;
  const { lease } = protection;

  try {
    const { searchParams } = new URL(request.url);
    if (searchParams.get('action') !== 'security-reset') {
      return lease.wrap(Response.json({ error: GENERIC_SECURITY_ERROR }, { status: 400 }));
    }
    const authorization = request.headers.get('authorization') || '';
    const token = authorization.startsWith('Bearer ') ? authorization.slice(7) : null;
    if (!isAdminTokenValid(token)) {
      return lease.wrap(Response.json({ error: GENERIC_SECURITY_ERROR }, { status: 401 }));
    }
    await resetEmergencyCircuit();
    return lease.wrap(Response.json({ ok: true }, { headers: { 'Cache-Control': 'no-store' } }));
  } catch {
    await lease.release();
    return Response.json({ error: GENERIC_SECURITY_ERROR }, { status: 503 });
  }
}
