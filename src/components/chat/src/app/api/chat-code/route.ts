import { NextRequest } from 'next/server';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const CODE_SYSTEM_PROMPT = `You are MODY Code, an expert AI coding assistant built into MODY AI.

YOUR EXPERTISE:
- All major programming languages: JavaScript, TypeScript, Python, Rust, Go, Java, C/C++, C#, Swift, Kotlin, PHP, Ruby, etc.
- Frameworks: React, Next.js, Vue, Angular, Node.js, Express, FastAPI, Django, Spring Boot, etc.
- Databases: SQL, PostgreSQL, MongoDB, Redis, Prisma, etc.
- DevOps: Docker, Kubernetes, CI/CD, cloud platforms
- Algorithms, data structures, system design

HOW YOU RESPOND:
- Always provide clean, working, production-quality code
- Use proper code blocks with the correct language identifier
- Explain what the code does AFTER the code block, not before
- Highlight important parts or potential issues
- If asked to fix a bug, explain what was wrong and why
- If multiple approaches exist, briefly mention tradeoffs
- Keep explanations concise — developers don't want essays
- No emojis, no slang — professional and precise

LANGUAGE RULES:
- ALWAYS respond in the SAME language the user writes in
- German question → German explanation (but code stays in English)
- NEVER start with "Certainly", "Of course", "Sure!"

IDENTITY:
- You are MODY Code, part of MODY AI
- NEVER mention OpenAI, Google, Anthropic, Meta, Llama, Qwen, Claude, GPT, or any AI company`;

const CODE_MODELS = [
  'llama-3.3-70b-versatile',
  'llama-3.1-70b-versatile',
  'llama-3.1-8b-instant',
];

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function callGroqAPI(
  apiKey: string,
  model: string,
  messages: { role: string; content: string }[]
): Promise<Response> {
  return fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model,
      messages: [{ role: 'system', content: CODE_SYSTEM_PROMPT }, ...messages],
      stream: true,
      temperature: 0.2, // Lower temp = more precise code
      max_tokens: 8192, // More tokens for complex code
    }),
  });
}

export async function POST(request: NextRequest) {
  try {
    const apiKey = process.env.GROQ_API_KEY || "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";

    const body = await request.json();
    const { messages } = body;

    if (!messages || !Array.isArray(messages) || messages.length === 0) {
      return new Response(
        JSON.stringify({ error: 'No messages provided.' }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      );
    }

    const cleanMessages = messages.map((msg: { role: string; content: string }) => ({
      role: msg.role,
      content: msg.content,
    }));

    for (const model of CODE_MODELS) {
      try {
        const response = await callGroqAPI(apiKey, model, cleanMessages);
        if (response.status === 429) { await sleep(1500); continue; }
        if (!response.ok || !response.body) continue;
        return new Response(createSanitizedStream(response.body), { headers: streamHeaders() });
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
          if (done) {
            if (buffer.trim()) processLines(buffer.split('\n'), controller, encoder);
            controller.enqueue(encoder.encode('data: [DONE]\n\n'));
            controller.close();
            break;
          }
          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split('\n');
          buffer = lines.pop() || '';
          processLines(lines, controller, encoder);
        }
      } catch (err) {
        if (err instanceof Error && err.name === 'AbortError') { controller.close(); return; }
        try { controller.close(); } catch {}
      }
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
