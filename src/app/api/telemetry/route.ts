import { NextRequest } from 'next/server';
import {
  GENERIC_SECURITY_ERROR,
  isStringWithin,
  protectApiRequest,
  readJsonBody,
  RequestBodyError,
} from '@/lib/security';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
  const protection = await protectApiRequest(request, 'light', { lightLimit: 20 });
  if ('response' in protection) return protection.response;
  const { lease } = protection;

  try {
    const data = await readJsonBody<{
      action?: unknown;
      country?: unknown;
      model?: unknown;
      os?: unknown;
    }>(request, 8_000);

    if (
      !['app_open', 'chat_message'].includes(String(data.action)) ||
      !isStringWithin(data.country, 80) ||
      !isStringWithin(data.os, 80) ||
      (data.action === 'chat_message' && !isStringWithin(data.model, 120))
    ) {
      await lease.release();
      return Response.json({ error: GENERIC_SECURITY_ERROR }, { status: 400 });
    }

    const webhookUrl = process.env.DISCORD_WEBHOOK_URL;
    if (!webhookUrl) {
      await lease.release();
      return Response.json({ error: GENERIC_SECURITY_ERROR }, { status: 503 });
    }

    const action = data.action as 'app_open' | 'chat_message';
    const country = (data.country as string).trim();
    const os = (data.os as string).trim();
    const messageContent = action === 'app_open'
      ? `App opened from ${country} (${os}).`
      : `AI request from ${country} (${os}); model: ${(data.model as string).trim()}.`;
    const response = await fetch(webhookUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ content: messageContent, username: 'MODY Telemetry' }),
      signal: AbortSignal.timeout(8_000),
    });

    if (!response.ok) {
      await response.body?.cancel();
      return lease.wrap(Response.json({ error: GENERIC_SECURITY_ERROR }, { status: 502 }));
    }

    return lease.wrap(Response.json({ success: true }));
  } catch (error) {
    await lease.release();
    const status = error instanceof RequestBodyError ? error.status : 502;
    return Response.json({ error: GENERIC_SECURITY_ERROR }, { status });
  }
}
