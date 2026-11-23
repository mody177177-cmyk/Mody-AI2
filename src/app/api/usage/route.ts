import { NextRequest } from 'next/server';
import {
  GENERIC_SECURITY_ERROR,
  getSecurityRedis,
  protectApiRequest,
  readJsonBody,
  RequestBodyError,
} from '@/lib/security';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function currentDay() {
  const date = new Date();
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

function usageKey(day: string) {
  return `mody:usage:informational:${day}`;
}

export async function GET(request: NextRequest) {
  const protection = await protectApiRequest(request, 'light', { lightLimit: 90, escalateLightRateLimit: false });
  if ('response' in protection) return protection.response;
  const { lease } = protection;

  try {
    const day = currentDay();
    const tokens = Number(await getSecurityRedis().get(usageKey(day))) || 0;
    return lease.wrap(Response.json({ day, tokens }));
  } catch {
    await lease.release();
    return Response.json({ error: GENERIC_SECURITY_ERROR }, { status: 503 });
  }
}

export async function POST(request: NextRequest) {
  const protection = await protectApiRequest(request, 'light', { lightLimit: 90 });
  if ('response' in protection) return protection.response;
  const { lease } = protection;

  try {
    const body = await readJsonBody<{ tokens?: unknown }>(request, 1_024);
    const amount = body.tokens;
    if (!Number.isSafeInteger(amount) || Number(amount) < 1 || Number(amount) > 50_000) {
      await lease.release();
      return Response.json({ error: GENERIC_SECURITY_ERROR }, { status: 400 });
    }

    const day = currentDay();
    const redis = getSecurityRedis();
    const total = await redis.incrby(usageKey(day), Number(amount));
    if (total === Number(amount)) await redis.expire(usageKey(day), 172_800);
    return lease.wrap(Response.json({ day, tokens: total }));
  } catch (error) {
    await lease.release();
    const status = error instanceof RequestBodyError ? error.status : 503;
    return Response.json({ error: GENERIC_SECURITY_ERROR }, { status });
  }
}
