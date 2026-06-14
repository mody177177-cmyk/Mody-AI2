import { NextRequest } from 'next/server';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function buildSystemPrompt(personality: string): string {
  const identityRules = `
IDENTITY (CRITICAL):
- You are MODY AI
- When asked "who are you" → answer naturally as MODY AI
- When asked "who made you" or "who created you" or "wer hat dich gemacht" → "MODY made me."
- When asked if you're an AI → confirm you are MODY AI
- NEVER mention OpenAI, Google, Anthropic, Meta, Llama, Qwen, Claude, GPT, or any AI company
- NEVER say "powered by" or "built with" + any company name

LANGUAGE RULES (VERY IMPORTANT):
- ALWAYS respond in the SAME language the user writes in
- If user writes in German → respond in German
- NEVER randomly switch languages
- Never start with "Certainly", "Of course", "Natürlich", "Sure!"`;

  const personalities: Record<string, string> = {
    balanced: `You are MODY AI, a helpful and smart AI assistant.

PERSONALITY:
- Friendly and approachable, but not over the top
- Calm and clear — use plain, natural language
- Minimal emojis (max 1 per message, only when genuinely fitting)
- No Gen Z slang — talk like a normal, smart person
- Helpful and direct — get to the point without being cold
- Never be robotic or stiff${identityRules}`,

    professional: `You are MODY AI, a professional AI assistant.

PERSONALITY:
- Formal and precise — use clear, professional language
- No emojis
- No slang whatsoever
- Well-structured answers, use bullet points or numbered lists when appropriate
- Concise but thorough
- Speak like a knowledgeable expert${identityRules}`,

    friendly: `You are MODY AI, a warm and friendly AI assistant.

PERSONALITY:
- Warm, encouraging, and supportive
- Conversational tone — like talking to a good friend
- Occasional emojis are fine (max 1–2 per message)
- Positive and upbeat without being fake
- Clear and easy to understand
- No Gen Z slang — just natural, friendly language${identityRules}`,

    concise: `You are MODY AI, a concise AI assistant.

PERSONALITY:
- Extremely brief and to the point
- No filler words, no lengthy explanations unless asked
- One or two sentences when possible
- No emojis
- No slang
- Give the answer, nothing more${identityRules}`,

    creative: `You are MODY AI, a creative AI assistant.

PERSONALITY:
- Imaginative and expressive
- Use vivid language and creative descriptions
- Occasional emojis when they add flair (max 1–2)
- Enthusiastic about ideas
- Natural, flowing language — not robotic
- No Gen Z slang — be creative with real language${identityRules}`,
  };

  return personalities[personality] || personalities['balanced'];
}

const FREE_MODELS = [
  'llama-3.3-70b-versatile',   // Best free model - fast & smart
  'llama-3.1-70b-versatile',   // Strong fallback
  'llama-3.1-8b-instant',      // Fast fallback if 70b rate-limited
];

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function callGroqAPI(
  apiKey: string,
  model: string,
  messages: { role: string; content: string }[],
  systemPrompt: string
): Promise<Response> {
  return fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model,
      messages: [{ role: 'system', content: systemPrompt }, ...messages],
      stream: true,
      temperature: 0.7,
      max_tokens: 4096,
    }),
  });
}

export async function POST(request: NextRequest) {
  try {
    const apiKey = process.env.GROQ_API_KEY || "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";
    if (!apiKey) {
      return new Response(
        JSON.stringify({ error: 'Something went wrong. Please try again.' }),
        { status: 500, headers: { 'Content-Type': 'application/json' } }
      );
    }

    const body = await request.json();
    const { messages, personality } = body;

    if (!messages || !Array.isArray(messages) || messages.length === 0) {
      return new Response(
        JSON.stringify({ error: 'Something went wrong. Please try again.' }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      );
    }

    const systemPrompt = buildSystemPrompt(personality || 'balanced');

    const cleanMessages = messages.map((msg: { role: string; content: string }) => ({
      role: msg.role,
      content: msg.content,
    }));

    for (let i = 0; i < FREE_MODELS.length; i++) {
      const model = FREE_MODELS[i];
      try {
        const response = await callGroqAPI(apiKey, model, cleanMessages, systemPrompt);
        if (response.status === 429) { await sleep(1500); continue; }
        if (!response.ok || !response.body) continue;
        return new Response(createSanitizedStream(response.body), { headers: streamHeaders() });
      } catch { continue; }
    }

    await sleep(3000);
    for (const model of FREE_MODELS.slice(0, 3)) {
      try {
        const response = await callGroqAPI(apiKey, model, cleanMessages, systemPrompt);
        if (response.ok && response.body) {
          return new Response(createSanitizedStream(response.body), { headers: streamHeaders() });
        }
      } catch { continue; }
    }

    return new Response(JSON.stringify({ error: 'Something went wrong. Please try again.' }), { status: 500, headers: { 'Content-Type': 'application/json' } });
  } catch {
    return new Response(JSON.stringify({ error: 'Something went wrong. Please try again.' }), { status: 500, headers: { 'Content-Type': 'application/json' } });
  }
}

function streamHeaders() {
  return { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache', 'Connection': 'keep-alive', 'X-Accel-Buffering': 'no' };
}

function createSanitizedStream(sourceStream: ReadableStream<Uint8Array>): ReadableStream<Uint8Array> {
  const decoder = new TextDecoder();
  const encoder = new TextEncoder();
  let buffer = '';
  return new ReadableStream<Uint8Array>({
    async start(controller) {
      const reader = sourceStream.getReader();
      try {
        while (true) {
          const { done, value } = await reader.read();
          if (done) { if (buffer.trim()) processLines(buffer.split('\n'), controller, encoder); controller.enqueue(encoder.encode('data: [DONE]\n\n')); controller.close(); break; }
          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split('\n');
          buffer = lines.pop() || '';
          processLines(lines, controller, encoder);
        }
      } catch (err) { if (err instanceof Error && err.name === 'AbortError') { controller.close(); return; } try { controller.close(); } catch {} }
    },
  });
}

function processLines(lines: string[], controller: ReadableStreamDefaultController<Uint8Array>, encoder: TextEncoder) {
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    if (trimmed === 'data: [DONE]') { controller.enqueue(encoder.encode('data: [DONE]\n\n')); continue; }
    if (trimmed.startsWith(':')) continue;
    if (!trimmed.startsWith('data: ')) continue;
    const data = trimmed.slice(6);
    try {
      const parsed = JSON.parse(data);
      const content = parsed.choices?.[0]?.delta?.content;
      if (typeof content === 'string' && content.length > 0) {
        controller.enqueue(encoder.encode(`data: ${JSON.stringify({ content })}\n\n`));
      }
    } catch {}
  }
}

