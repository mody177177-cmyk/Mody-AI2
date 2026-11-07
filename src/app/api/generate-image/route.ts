import { NextRequest } from 'next/server';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const prompt = searchParams.get('prompt');
    const width = searchParams.get('width') || '1024';
    const height = searchParams.get('height') || '1024';

    if (!prompt) {
      return new Response(JSON.stringify({ error: 'Prompt is required' }), { status: 400 });
    }

    const HF_TOKEN = process.env.HUGGINGFACE_API_KEY;
    const MODEL = process.env.HUGGINGFACE_IMAGE_MODEL || 'prompthero/openjourney';

    if (!HF_TOKEN) {
      return new Response(JSON.stringify({ error: 'Image generation is not configured.' }), { status: 503 });
    }

    const response = await fetch(`https://api-inference.huggingface.co/models/${MODEL}`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${HF_TOKEN}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        inputs: prompt,
      }),
      signal: AbortSignal.timeout(9000), // timeout before Vercel kills us
    });

    // Handle "Model is loading" 503 error by telling frontend to retry
    if (response.status === 503) {
      const errText = await response.text();
      let estTime = 5;
      try {
        const errJson = JSON.parse(errText);
        if (errJson.estimated_time) estTime = errJson.estimated_time;
      } catch (e) {}
      
      return new Response(JSON.stringify({ status: 'loading', estimated_time: estTime }), { 
        status: 503,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    if (!response.ok) {
      const errText = await response.text();
      console.error('HF API Error:', response.status, errText);
      return new Response(JSON.stringify({ error: 'Image generation failed', details: errText }), { status: 502 });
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
