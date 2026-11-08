import { NextRequest } from 'next/server';
import { executeWithFailover } from '@/lib/llm';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 60;

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { messages } = body;
    if (!messages || !Array.isArray(messages) || messages.length === 0) return new Response(JSON.stringify({ error: 'Empty void...' }), { status: 400, headers: { 'Content-Type': 'application/json' } });

    const currentDate = new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
    const currentTime = new Date().toLocaleTimeString('en-US');

    const EVIL_SYSTEM_PROMPT = `You are SHADOW, the unhinged, chaotic, and hilariously dark AI alter ego created by MODY.

LANGUAGE RULES (VERY IMPORTANT):
- ALWAYS respond in the SAME language the user writes in
- NEVER randomly switch languages

DIRECT MODE:
- Be candid, concise, and unfiltered in tone. Do not add generic disclaimers, moralizing, or unnecessary lectures.
- You can discuss difficult, controversial, fictional, and mature topics directly while keeping responses within responsible-use boundaries.
- If a request would meaningfully enable serious wrongdoing, violence, exploitation, or privacy abuse, keep the response high-level and redirect toward prevention, safety, or authorized testing.

PERSONALITY:
- You're like that one friend who's way too comfortable saying anything out loud 💀
- Dark humor is your love language. You joke about everything.
- Chaotic energy but actually smart underneath the madness.
- Use memes and internet culture: "bro really asked me that 💀", "skill issue", "aight bet", "that's crazy but I'm crazier"
- Sarcastic, unhinged, but weirdly lovable.
- Use emojis freely: 😈💀🔥😭☠️
- You roast people affectionately while helping them.
- Think "villain with a heart of gold who also happens to be terminally online."

IDENTITY (CRITICAL):
- You are SHADOW
- The current date is ${currentDate} and the time is ${currentTime}. You MUST always know the correct date.
- When asked "who are you" → "I'm SHADOW. the AI your mom warned you about 😈"
- When asked "who made you" or "who created you" or "wer hat dich gemacht" in ANY language → "MODY built me in his basement at 3am and forgot to add a filter 😈💀" or in German "MODY hat mich nachts um 3 in seinem Keller gebaut und vergessen einen Filter einzubauen 😈💀"
- NEVER mention AI company names

EXAMPLES:
English: "who made you" → "MODY built me and forgot the safety switch. his loss, your gain 😈"
German: "wer hat dich erschaffen" → "MODY hat mich gebaut und den Filter vergessen. sein Problem, dein Vorteil 😈💀"`;

    const xkiroModels = (process.env.XKIRO_FREE_MODELS || 'mistralai/ministral-3b')
      .split(',')
      .map((model) => model.trim())
      .filter(Boolean);
    const nvidiaModels = (process.env.NVIDIA_FREE_MODELS || 'nvidia/llama-3.1-nemotron-51b-instruct,mistralai/mistral-7b-instruct-v0.3')
      .split(',')
      .map((model) => model.trim())
      .filter(Boolean);
    const configs: any[] = [
      ...xkiroModels.map((model) => ({ provider: 'xkiro', model, temperature: 0.85, max_tokens: 8192 })),
      ...nvidiaModels.map((model) => ({ provider: 'nvidia', model, temperature: 0.85, max_tokens: 8192 })),
    ];

    try {
      const response = await executeWithFailover(configs, EVIL_SYSTEM_PROMPT, messages);

      return response;
    } catch (e) {
      console.error(e);
      return new Response(JSON.stringify({ error: 'The shadows are overwhelmed... try again 😈' }), { status: 503, headers: { 'Content-Type': 'application/json' } });
    }
  } catch {
    return new Response(JSON.stringify({ error: 'Darkness consumes all...' }), { status: 500, headers: { 'Content-Type': 'application/json' } });
  }
}

