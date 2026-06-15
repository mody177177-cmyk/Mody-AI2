import { NextRequest } from 'next/server';
import { executeWithFailover } from '@/lib/llm';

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

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { messages } = body;

    if (!messages || !Array.isArray(messages) || messages.length === 0) {
      return new Response(
        JSON.stringify({ error: 'No messages provided.' }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      );
    }

    // Define the failover config for Code chat (prioritizing big models)
    const configs: any[] = [
      { provider: 'groq', model: 'llama-3.3-70b-versatile', temperature: 0.2, max_tokens: 8192 },
      { provider: 'openrouter', model: 'google/gemini-2.5-pro', temperature: 0.2, max_tokens: 8192 },
      { provider: 'gemini', model: 'gemini-2.5-pro', temperature: 0.2, max_tokens: 8192 },
      { provider: 'openrouter', model: 'meta-llama/llama-3.3-70b-instruct', temperature: 0.2, max_tokens: 8192 },
    ];

    try {
      const response = await executeWithFailover(configs, CODE_SYSTEM_PROMPT, messages);
      return response;
    } catch (e) {
      console.error(e);
      return new Response(JSON.stringify({ error: 'All code providers are currently busy. Please try again in a minute.' }), { status: 503, headers: { 'Content-Type': 'application/json' } });
    }
  } catch {
    return new Response(JSON.stringify({ error: 'Something went wrong. Please try again.' }), { status: 500, headers: { 'Content-Type': 'application/json' } });
  }
}

