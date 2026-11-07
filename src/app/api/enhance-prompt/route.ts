import { NextRequest } from 'next/server';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
  try {
    const { prompt } = await request.json();
    if (typeof prompt !== 'string' || !prompt.trim()) {
      return Response.json({ error: 'Prompt is required' }, { status: 400 });
    }

    const apiKey = process.env.XKIRO_API_KEY;
    if (!apiKey) return Response.json({ error: 'Xkiro is not configured.' }, { status: 503 });

    const response = await fetch('https://api.xkiro.com/v1/chat/completions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` },
      body: JSON.stringify({
        model: process.env.XKIRO_FREE_ENHANCER_MODEL || 'qwen/qwen3.5-flash:free',
        messages: [
          { role: 'system', content: 'Expand image descriptions into vivid, detailed prompts under 150 words. Return only the enhanced prompt.' },
          { role: 'user', content: `Enhance this image prompt: ${prompt.trim()}` },
        ],
        max_tokens: 200,
      }),
      signal: AbortSignal.timeout(30000),
    });

    if (!response.ok) return Response.json({ error: 'Prompt enhancement failed.' }, { status: 502 });
    const data = await response.json();
    const enhanced = data.choices?.[0]?.message?.content?.trim();
    return enhanced ? Response.json({ prompt: enhanced }) : Response.json({ error: 'No enhanced prompt returned.' }, { status: 502 });
  } catch {
    return Response.json({ error: 'Prompt enhancement failed.' }, { status: 500 });
  }
}
