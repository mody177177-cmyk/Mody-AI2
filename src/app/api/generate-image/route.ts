import { NextRequest } from 'next/server';
import { GENERIC_SECURITY_ERROR, isStringWithin, protectApiRequest, recordProviderAttempt } from '@/lib/security';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const protection = await protectApiRequest(request, 'expensive');
  if ('response' in protection) return protection.response;
  const { lease } = protection;

  try {
    const { searchParams } = new URL(request.url);
    const prompt = searchParams.get('prompt');
    const width = Number(searchParams.get('width') || 1024);
    const height = Number(searchParams.get('height') || 1024);
    if (
      typeof prompt !== 'string' || !isStringWithin(prompt, 4_000) ||
      !Number.isInteger(width) || width < 256 || width > 2048 ||
      !Number.isInteger(height) || height < 256 || height > 2048 ||
      request.url.length > 8_000
    ) {
      await lease.release();
      return Response.json({ error: GENERIC_SECURITY_ERROR }, { status: 400 });
    }

    const apiKey = process.env.HUGGINGFACE_API_KEY;
    const model = process.env.HUGGINGFACE_IMAGE_MODEL || 'prompthero/openjourney';
    if (!apiKey || !/^[A-Za-z0-9_.\/-]{1,160}$/.test(model)) {
      await lease.release();
      return Response.json({ error: GENERIC_SECURITY_ERROR }, { status: 503 });
    }

    if (await recordProviderAttempt() !== 1) {
      await lease.release();
      return Response.json({ error: GENERIC_SECURITY_ERROR }, { status: 503 });
    }

    const response = await fetch(`https://api-inference.huggingface.co/models/${model}`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ inputs: prompt.trim() }),
      signal: AbortSignal.timeout(9_000),
    });

    if (response.status === 503) {
      const errorText = (await response.text()).slice(0, 2_000);
      let estimatedTime = 5;
      try {
        const errorBody = JSON.parse(errorText);
        if (Number.isFinite(errorBody.estimated_time)) {
          estimatedTime = Math.min(30, Math.max(1, Math.ceil(errorBody.estimated_time)));
        }
      } catch {
        // Keep the safe default when the upstream response is not JSON.
      }
      return lease.wrap(Response.json({ status: 'loading', estimated_time: estimatedTime }, { status: 503 }));
    }

    if (!response.ok) {
      await response.body?.cancel();
      return lease.wrap(Response.json({ error: GENERIC_SECURITY_ERROR }, { status: 502 }));
    }

    const contentType = response.headers.get('content-type') || '';
    const contentLength = Number(response.headers.get('content-length') || 0);
    if (!contentType.startsWith('image/') || contentLength > 15_000_000) {
      await response.body?.cancel();
      return lease.wrap(Response.json({ error: GENERIC_SECURITY_ERROR }, { status: 502 }));
    }

    const imageBuffer = await response.arrayBuffer();
    if (imageBuffer.byteLength > 15_000_000) {
      await lease.release();
      return Response.json({ error: GENERIC_SECURITY_ERROR }, { status: 502 });
    }

    return lease.wrap(new Response(imageBuffer, {
      status: 200,
      headers: {
        'Content-Type': contentType,
        'Cache-Control': 'private, no-store',
        'X-Content-Type-Options': 'nosniff',
      },
    }));
  } catch {
    await lease.release();
    return Response.json({ error: GENERIC_SECURITY_ERROR }, { status: 502 });
  }
}
