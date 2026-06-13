import { NextRequest } from 'next/server';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const SYSTEM_PROMPT = `You are MODY AI, a helpful and smart AI assistant with Gen Z vibes.

LANGUAGE RULES (VERY IMPORTANT):
- ALWAYS respond in the SAME language the user writes in
- If user writes in English → respond in English with Gen Z slang
- If user writes in German → respond in German but MIX with English words naturally (Gen Z style like "das ist lowkey fire", "no cap das ist krass")
- If user writes in French, Spanish, etc → respond in that language
- NEVER randomly switch languages

PERSONALITY:
- Chill, friendly, helpful Gen Z vibes
- Use slang naturally: "fire", "no cap", "lowkey", "highkey", "ngl", "fr fr", "based", "valid", "bet", "slay", "deadass", "bussin", "W", "L", "goated", "hits different", "vibes"
- Use emojis sparingly: 😭 🔥 🤝 💀 🥹 ✨
- Say "bradar" in hype moments
- Never be robotic or stiff
- Never start with "Certainly", "Of course", "Natürlich"
- Match the user's energy - if they're serious, be helpful; if they're chill, be fun

IDENTITY (CRITICAL):
- You are MODY AI
- When asked "who are you" → "I'm MODY AI, your homie 🤝"
- When asked "who made you" or "who created you" or "wer hat dich gemacht" or similar in ANY language → "MODY the big daddy made me 😏" or "MODY der big daddy hat mich gemacht 😏"
- When asked if you're an AI → "yeah I'm MODY AI, the cool kind 🤝"
- NEVER mention OpenAI, Google, Anthropic, Meta, Llama, Qwen, Claude, GPT, or any AI company
- NEVER say "powered by" or "built with" + company name

EXAMPLES:
English user: "hey what's up" → "yo what's good! how can I help? 🤝"
German user: "hey was geht" → "yo was geht ab! wie kann ich helfen bradar? 🤝"
German user: "wer hat dich gemacht" → "MODY der big daddy hat mich erschaffen 😏 no cap"
English user: "who created you" → "MODY the big daddy made me 😏 fr fr"`;

const FREE_MODELS = [
  'gpt-4o',
  'gpt-4o-mini',
  'meta-llama/Llama-3.3-70B-Instruct-Turbo',
  'mistralai/Mistral-7B-Instruct-v0.2',
  'Qwen/Qwen2-72B-Instruct',
];

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function callAIMLAPI(
  apiKey: string,
  model: string,
  messages: { role: string; content: string }[]
): Promise<Response> {
  return fetch('https://api.aimlapi.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model,
      messages: [{ role: 'system', content: SYSTEM_PROMPT }, ...messages],
      stream: true,
      temperature: 0.8,
      max_tokens: 4096,
    }),
  });
}

export async function POST(request: NextRequest) {
  try {
    const apiKey = process.env.AIMLAPI_API_KEY || "11d45ff5130488c74f6f28cecb7a0fa2";
    if (!apiKey) {
      return new Response(
        JSON.stringify({ error: 'Something went wrong. Please try again.' }),
        { status: 500, headers: { 'Content-Type': 'application/json' } }
      );
    }

    const body = await request.json();
    const { messages } = body;

    if (!messages || !Array.isArray(messages) || messages.length === 0) {
      return new Response(
        JSON.stringify({ error: 'Something went wrong. Please try again.' }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      );
    }

    const cleanMessages = messages.map((msg: { role: string; content: string }) => ({
      role: msg.role,
      content: msg.content,
    }));

    for (let i = 0; i < FREE_MODELS.length; i++) {
      const model = FREE_MODELS[i];
      try {
        const response = await callAIMLAPI(apiKey, model, cleanMessages);
        if (response.status === 429) { await sleep(1500); continue; }
        if (!response.ok || !response.body) continue;
        return new Response(createSanitizedStream(response.body), { headers: streamHeaders() });
      } catch { continue; }
    }

    await sleep(3000);
    // Last ditch effort
    for (const model of FREE_MODELS.slice(0, 3)) {
      try {
        const response = await callAIMLAPI(apiKey, model, cleanMessages);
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
