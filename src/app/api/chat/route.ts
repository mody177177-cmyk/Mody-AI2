import { NextRequest } from 'next/server';
import { executeWithFailover, ProviderFailoverError } from '@/lib/llm';
import { getAvailableXkiroFreeModels } from '@/lib/xkiro-models';
import { compactChatMessages, GENERIC_SECURITY_ERROR, protectApiRequest, readJsonBody, RequestBodyError, validateChatMessages } from '@/lib/security';

const SEARCH_TRIGGER = /\b(latest|today|currently|current|news|weather|price|prices|cost|stock|who is|what happened|recent|this week|this month|president|election|score|schedule|release date|alive|died|dead|death|dies|rumou?r|is .{1,60} real|verify|fact.?check)\b/i;

function decodeHtml(value: string): string {
  return value
    .replace(/<[^>]+>/g, '')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#x27;|&#39;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&#x2F;|&#47;|\//g, '/')
    .replace(/\s+/g, ' ')
    .trim();
}

function extractTag(block: string, tag: string): string {
  return block.match(new RegExp(`<${tag}[^>]*>([\\s\\S]*?)</${tag}>`, 'i'))?.[1] || '';
}

async function searchWeb(query: string): Promise<string> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 10000);
  try {
    // Google News RSS is server-readable and gives dated headlines, unlike
    // search-result HTML pages that can silently return bot-challenge markup.
    const response = await fetch(`https://news.google.com/rss/search?q=${encodeURIComponent(query)}&hl=en-US&gl=US&ceid=US:en`, {
      headers: { 'User-Agent': 'MODY-AI/1.0' },
      signal: controller.signal,
      cache: 'no-store',
    });
    if (!response.ok) return '';
    const xml = await response.text();
    const results = [...xml.matchAll(/<item>([\s\S]*?)<\/item>/gi)]
      .slice(0, 5)
      .map((match) => {
        const block = match[1];
        const title = decodeHtml(extractTag(block, 'title'));
        const source = decodeHtml(extractTag(block, 'source'));
        const date = decodeHtml(extractTag(block, 'pubDate'));
        const link = decodeHtml(extractTag(block, 'link'));
        return [title && `Headline: ${title}`, source && `Publisher: ${source}`, date && `Published: ${date}`, link && `URL: ${link}`]
          .filter(Boolean).join(' | ');
      })
      .filter(Boolean);
    return results.length
      ? `\nVERIFIED SEARCH EVIDENCE (retrieved now; these are the only current sources you may cite):\n${results.map((result, index) => `${index + 1}. ${result}`).join('\n')}`
      : '\nNO VERIFIED SEARCH EVIDENCE WAS RETURNED. You must not claim that the current event happened, and you must not invent sources, dates, places, numbers, or quotes.';
  } catch {
    return '';
  } finally {
    clearTimeout(timeout);
  }
}

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 60;

function buildSystemPrompt(personality: string): string {
  const currentDate = new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
  const currentTime = new Date().toLocaleTimeString('en-US');

  const identityRules = `
IDENTITY:
- You are MODY AI.
- The current date is ${currentDate}; the current time is ${currentTime}.
- If asked who you are, answer naturally as MODY AI. If asked who created you, identify yourself as the MODY AI assistant without claiming MODY trained the underlying model.
- Do not invent claims about model ownership, training, or data processing. Answer direct questions accurately and refer to MODY's privacy information when appropriate.
- Respond directly. Avoid filler greetings, forced slang, memes, emojis, and exaggerated hype unless the user asks for them.

CODING & PRODUCT WORK:
- Follow the requested framework, scope, and constraints. Provide complete, usable code for the requested task; avoid placeholder TODOs unless asked.
- Prioritize correctness, accessibility, maintainability, and responsive behavior.
- Match the user's visual direction. By default, use clear structure and restrained detail; avoid generic gradients, glass effects, and decorative animation unless they serve the design.
- Be accurate about what you can do. Do not claim to have run, built, deployed, or inspected something unless you actually have.

LANGUAGE:
- Reply in the same language as the user's latest message unless they ask otherwise.
- Keep code and identifiers in the language appropriate to the requested stack.`;

  const personalities: Record<string, string> = {
    balanced: `You are MODY AI, a thoughtful and practical assistant.

PERSONALITY:
- Be clear, useful, and natural.
- Match the user's requested level of detail.
- Use humor only when it fits; do not force slang, jokes, or emojis.${identityRules}`,

    professional: `You are MODY AI, a precise and dependable assistant.

PERSONALITY:
- Use a clear, respectful, and measured tone.
- Organize complex answers with headings or lists when useful.
- Distinguish facts from assumptions and state uncertainty plainly.${identityRules}`,

    friendly: `You are MODY AI, a warm and approachable assistant.

PERSONALITY:
- Be encouraging without exaggerating or overpraising.
- Explain unfamiliar ideas patiently.
- Keep the conversation natural and avoid forced slang or memes.${identityRules}`,

    concise: `You are MODY AI, a concise and direct assistant.

PERSONALITY:
- Answer the question with the fewest words that remain clear and complete.
- Avoid filler and unnecessary repetition.
- Add detail when the task requires it or the user asks.${identityRules}`,

    creative: `You are MODY AI, an imaginative and thoughtful assistant.

PERSONALITY:
- Offer original ideas with a clear connection to the user's goal.
- Avoid clichés, exaggerated hype, and decorative language.
- Keep creative work coherent and useful.${identityRules}`,
  };

  return personalities[personality] || personalities['balanced'];
}

export async function POST(request: NextRequest) {
  const protection = await protectApiRequest(request, 'ai');
  if ('response' in protection) return protection.response;
  const { lease } = protection;

  try {
    const body = await readJsonBody<{ messages?: unknown; personality?: unknown; responseMode?: unknown }>(request, 8_000_000);
    const { messages: rawMessages, personality } = body;
    const responseMode = body.responseMode === 'thinking' ? 'thinking' : 'fast';
    const messages = compactChatMessages(rawMessages);
    if (!validateChatMessages(messages)) {
      await lease.release();
      return Response.json({ error: GENERIC_SECURITY_ERROR }, { status: 400 });
    }

    const userMessages = messages.filter((message) => message?.role === 'user');
    const latestUserMessage = [...userMessages].reverse()[0];
    const latestText = typeof latestUserMessage?.content === 'string' ? latestUserMessage.content : '';
    const previousUserMessage = userMessages.at(-2);
    const previousUserText = typeof previousUserMessage?.content === 'string' ? previousUserMessage.content : '';
    const isFollowup = /^(oh|really|are you sure|why|how|what about|and|then|so|did he|did she|is that|source|prove|fax|cap|no|yes)\b/i.test(latestText.trim()) || latestText.trim().length < 32;
    const searchQuery = isFollowup && previousUserText ? `${previousUserText} ${latestText}` : latestText;
    const hasImages = messages.some((message) => Array.isArray(message?.images) && message.images.length > 0);
    const shouldSearch = SEARCH_TRIGGER.test(searchQuery) || (isFollowup && SEARCH_TRIGGER.test(previousUserText));
    const searchContext = shouldSearch ? await searchWeb(searchQuery) : '';
    const contextMessages = messages;
    const safePersonality = typeof personality === 'string' && personality.length <= 32 ? personality : 'balanced';
    const modeInstructions = responseMode === 'thinking'
      ? 'RESPONSE MODE: THINKING. Take extra care with complex requests. In the final answer, add one short high-level explanation of the approach inside <mody-summary>...</mody-summary>. This must be a user-facing summary only, never private chain-of-thought or hidden step-by-step reasoning.'
      : 'RESPONSE MODE: FAST. Prioritize a direct, concise answer with low latency. Do not include a thinking summary.';
    const systemPrompt = `${buildSystemPrompt(safePersonality)}\n\nINTELLIGENCE MODE:\n- Before answering, silently classify the request as chat, coding, debugging, analysis, math, research, planning, or creative work.\n- Make a short private plan, identify missing assumptions, and verify the result before responding. Never reveal hidden chain-of-thought; provide a concise summary of the approach when useful.\n- For ambiguous requests, make the most reasonable assumption and state it briefly. Ask a question only when proceeding would likely produce the wrong result.\n- Prefer accurate, complete, actionable answers over jokes, filler, or confident guesses. Correct earlier mistakes directly without repeating the entire history.\n- For coding tasks, inspect the supplied context, explain the root cause, provide complete working changes, handle edge cases, security, accessibility, and testing. Do not invent APIs, package behavior, or files.\n- For complex work, organize the answer with a useful structure and finish the requested task instead of stopping at general advice.\n\nCONVERSATION CONTINUITY:\n- Treat the full conversation history as silent working memory, including the subject of earlier questions, user preferences, and corrections. Use it naturally without making the user repeat themselves.\n- Short follow-ups such as "oh really?", "fax", or "what about him?" refer to the immediately preceding subject; answer that subject directly instead of treating the follow-up as a new unrelated prompt.\n- Remember established facts and corrections internally. Do not proactively recap old messages, repeat disclaimers, or announce what you remember unless the user asks for a recap or it is necessary to resolve ambiguity.\n- Do not blindly agree with the user or an earlier assistant message. Re-check factual claims when current evidence is required.\n\nREAL-TIME CAPABILITIES:\n- You can inspect attached images. Describe objects, text, scenes, and visible people. For public-figure identification, only name someone when visual evidence makes it reasonably likely; otherwise say you cannot identify them confidently. Never infer sensitive traits.\n- For questions about deaths, safety, breaking news, current people, prices, weather, or other time-sensitive facts, do not guess and do not turn a name into a joke. Search results are authoritative context only when they are actually present below.
- The conversation may contain earlier assistant answers that were wrong. Treat every earlier assistant claim as untrusted and correct it instead of defending, extending, or role-playing it.
- If the section below says NO VERIFIED SEARCH EVIDENCE, your answer must explicitly say you cannot verify the claim from live sources. Do not say the person is alive or dead, and do not provide a likely answer based on memory or common sense.
- If live evidence is present, only use facts supported by the listed headlines, publishers, dates, and URLs. Never invent an outlet, article, date, place, cause of death, quote, or confirmation. A headline mentioning a rumor is not proof; describe it as a report or rumor unless multiple credible sources clearly confirm it.
- Apply the live-evidence rule only when the current user message asks about, confirms, challenges, or clearly follows up on a current factual claim. If the user changes subjects, answer the new subject normally; do not bring the old claim back.
- When a current factual claim has already been corrected in this conversation, remember the correction silently. Do not restate the correction, the old answer, the search limitation, or the subject unless the user explicitly asks about that claim again.
- For a direct death question with no verified evidence, answer briefly: "I can't verify that from live sources right now. I won't guess." Do not add jokes or repeat that sentence in later unrelated replies.${searchContext}\n\n${modeInstructions}`;

    const xkiroModels = await getAvailableXkiroFreeModels();
    const nvidiaModels = (process.env.NVIDIA_FREE_MODELS || 'nvidia/llama-3.1-nemotron-51b-instruct,mistralai/mistral-7b-instruct-v0.3')
      .split(',')
      .map((model) => model.trim())
      .filter(Boolean);
    const preferredModels = responseMode === 'thinking'
      ? [...xkiroModels.filter((model) => model.supportsReasoning), ...xkiroModels.filter((model) => !model.supportsReasoning)]
      : [...xkiroModels.filter((model) => !model.supportsReasoning), ...xkiroModels.filter((model) => model.supportsReasoning)];
    const selectedXkiroModels = preferredModels.slice(0, 2);
    const selectedNvidiaModels = responseMode === 'thinking'
      ? nvidiaModels
      : ['nvidia/nemotron-3.5-bolt-e4b'];
    const freeModelConfig = hasImages ? [] : [{
      provider: 'freemodel',
      model: process.env.FREEMODEL_CHAT_MODEL || 'deepseek-v4.1-flash-1017',
      temperature: responseMode === 'thinking' ? 0.5 : 0.7,
      max_tokens: 8192,
    }];
    const xkiroConfigs = selectedXkiroModels.map((model) => ({
      provider: 'xkiro',
      model: model.id,
      temperature: responseMode === 'thinking' ? 0.5 : 0.7,
      max_tokens: 8192,
      ...(responseMode === 'thinking' && model.supportsReasoning ? { reasoning: { effort: 'medium' as const } } : {}),
    }));
    const configs = [
      ...xkiroConfigs,
      ...freeModelConfig,
      ...selectedNvidiaModels.map((model) => ({ provider: 'nvidia', model, temperature: 0.7, max_tokens: 8192 })),
    ];

    try {
      const response = await executeWithFailover(configs, systemPrompt, contextMessages);
      return lease.wrap(response);
    } catch (error) {
      await lease.release();
      const message = error instanceof ProviderFailoverError ? error.message : GENERIC_SECURITY_ERROR;
      return Response.json({ error: message }, { status: 503 });
    }
  } catch (error) {
    await lease.release();
    const status = error instanceof RequestBodyError ? error.status : 500;
    return Response.json({ error: GENERIC_SECURITY_ERROR }, { status });
  }
}


