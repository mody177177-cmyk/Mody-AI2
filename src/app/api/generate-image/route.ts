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

    const HF_TOKEN = process.env.HUGGINGFACE_API_KEY || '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';
    // Using openjourney instead of FLUX because FLUX requires manual license agreement on the HuggingFace website
    const MODEL = 'prompthero/openjourney';

    let response = await fetch(`https://api-inference.huggingface.co/models/${MODEL}`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${HF_TOKEN}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        inputs: prompt,
      }),
      signal: AbortSignal.timeout(60000),
    });

    // Handle "Model is loading" 503 error (retry once after wait)
    if (response.status === 503) {
      const errText = await response.text();
      try {
        const errJson = JSON.parse(errText);
        if (errJson.estimated_time) {
          console.log(`Model loading, waiting ${errJson.estimated_time}s...`);
          // Wait up to 10 seconds max to not timeout Vercel free tier
          const waitTime = Math.min(errJson.estimated_time * 1000, 10000);
          await new Promise(r => setTimeout(r, waitTime));
          
          // Retry once
          response = await fetch(`https://api-inference.huggingface.co/models/${MODEL}`, {
            method: 'POST',
            headers: {
              'Authorization': `Bearer ${HF_TOKEN}`,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({ inputs: prompt }),
            signal: AbortSignal.timeout(45000),
          });
        }
      } catch (e) {
        // Ignore json parse error
      }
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
