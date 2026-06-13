import { NextRequest } from 'next/server';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const prompt = searchParams.get('prompt');
    const width = searchParams.get('width') || '1024';
    const height = searchParams.get('height') || '1024';
    const seed = searchParams.get('seed') || String(Math.floor(Math.random() * 999999));

    if (!prompt) {
      return new Response(JSON.stringify({ error: 'Prompt is required' }), { status: 400 });
    }

    const encodedPrompt = encodeURIComponent(prompt);
    const pollinationsUrl = `https://image.pollinations.ai/prompt/${encodedPrompt}?width=${width}&height=${height}&seed=${seed}&nologo=true&model=flux`;

    const response = await fetch(pollinationsUrl, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (compatible; ModyAI/1.0)',
      },
      // 60 second timeout
      signal: AbortSignal.timeout(60000),
    });

    if (!response.ok) {
      return new Response(JSON.stringify({ error: 'Image generation failed' }), { status: 502 });
    }

    const contentType = response.headers.get('content-type') || 'image/jpeg';
    const imageBuffer = await response.arrayBuffer();

    return new Response(imageBuffer, {
      status: 200,
      headers: {
        'Content-Type': contentType,
        'Cache-Control': 'public, max-age=86400',
        'Access-Control-Allow-Origin': '*',
      },
    });
  } catch (err) {
    console.error('Image generation error:', err);
    return new Response(JSON.stringify({ error: 'Image generation failed' }), { status: 500 });
  }
}
