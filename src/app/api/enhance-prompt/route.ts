import { NextRequest } from 'next/server';
import {
  GENERIC_SECURITY_ERROR,
  isStringWithin,
  protectApiRequest,
  readJsonBody,
  RequestBodyError,
  recordProviderAttempt,
} from '@/lib/security';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
  const protection = await protectApiRequest(request, 'expensive');
  if ('response' in protection) return protection.response;
  const { lease } = protection;

  try {
    const body = await readJsonBody<{ prompt?: unknown }>(request, 32_000);
    if (typeof body.prompt !== 'string' || !isStringWithin(body.prompt, 3_000)) {
      await lease.release();
      return Response.json({ error: GENERIC_SECURITY_ERROR }, { status: 400 });
    }

    const apiKey = process.env.XKIRO_API_KEY;
    if (!apiKey) {
      await lease.release();
      return Response.json({ error: GENERIC_SECURITY_ERROR }, { status: 503 });
    }

    if (await recordProviderAttempt() !== 1) {
      await lease.release();
      return Response.json({ error: GENERIC_SECURITY_ERROR }, { status: 503 });
    }

    const response = await fetch('https://api.xkiro.com/v1/chat/completions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` },
      body: JSON.stringify({
        model: process.env.XKIRO_FREE_ENHANCER_MODEL || 'qwen/qwen3.5-flash:free',
        messages: [
          { role: 'system', content: 'Expand image descriptions into vivid, detailed prompts under 150 words. Return only the enhanced prompt.' },
          { role: 'user', content: `Enhance this image prompt: ${body.prompt.trim()}` },
        ],
        max_tokens: 200,
      }),
      signal: AbortSignal.timeout(30_000),
    });

    if (!response.ok) {
      await response.body?.cancel();
      return lease.wrap(Response.json({ error: GENERIC_SECURITY_ERROR }, { status: 502 }));
    }

    const data = await response.json();
    const enhanced = data.choices?.[0]?.message?.content?.trim();
    if (!enhanced || typeof enhanced !== 'string' || enhanced.length > 12_000) {
      await lease.release();
      return Response.json({ error: GENERIC_SECURITY_ERROR }, { status: 502 });
    }

    return lease.wrap(Response.json({ prompt: enhanced }));
  } catch (error) {
    await lease.release();
    const status = error instanceof RequestBodyError ? error.status : 502;
    return Response.json({ error: GENERIC_SECURITY_ERROR }, { status });
  }
}
