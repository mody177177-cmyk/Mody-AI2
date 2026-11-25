import { ProviderAdmissionError, recordProviderAttempt } from '@/lib/security';

function keysFromEnv(name: string): string[] {
  return (process.env[name] || '').split(',').map((key) => key.trim()).filter(Boolean);
}

function apiKeysFor(provider: string): string[] {
  const prefix = provider.toUpperCase();
  return [...new Set([
    ...keysFromEnv(`${prefix}_API_KEYS`),
    ...keysFromEnv(`${prefix}_API_KEY`),
  ])];
}

  let xkiroIndex = 0;
  let nvidiaIndex = 0;
  let gatewayIndex = 0;
  let groqIndex = 0;
let geminiIndex = 0;
let orIndex = 0;
let zenmuxIndex = 0;
let bazaarlinkIndex = 0;
let sambanovaIndex = 0;
let aimlapiIndex = 0;
let experientialIndex = 0;

interface LLMConfig {
  provider: string;
  model: string;
  temperature: number;
  max_tokens: number;
  reasoning?: { effort: 'low' | 'medium' | 'high' };
}

type LLMExecutionDependencies = {
  fetchImpl?: typeof fetch;
  recordProviderAttempt?: () => Promise<number>;
  timeoutMs?: number;
  sleepImpl?: (milliseconds: number) => Promise<void>;
};

const DEFAULT_PROVIDER_TIMEOUT_MS = 25_000;
const MAX_RETRY_AFTER_MS = 3_000;
const MIN_RETRY_AFTER_MS = 250;

export class ProviderFailoverError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ProviderFailoverError';
  }
}

const PROVIDER_UNAVAILABLE_MESSAGE = 'AI services are temporarily unavailable. Please try again shortly.';
const PROVIDER_CONFIGURATION_MESSAGE = 'AI provider configuration is unavailable. Please contact support.';

function retryDelayMs(value: string | null): number {
  if (!value) return 500;
  const seconds = Number(value);
  const requestedMs = Number.isFinite(seconds)
    ? seconds * 1000
    : Date.parse(value) - Date.now();
  if (!Number.isFinite(requestedMs)) return 500;
  return Math.min(Math.max(requestedMs, MIN_RETRY_AFTER_MS), MAX_RETRY_AFTER_MS);
}

async function readCompleteProviderStream(source: ReadableStream<Uint8Array>): Promise<ReadableStream<Uint8Array>> {
  const reader = source.getReader();
  const decoder = new TextDecoder();
  const chunks: Uint8Array[] = [];
  let pending = '';
  let receivedDone = false;

  const inspectLines = (lines: string[]) => {
    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed.startsWith('data:')) continue;
      const data = trimmed.slice(5).trimStart();
      if (data === '[DONE]') {
        receivedDone = true;
        continue;
      }
      if (receivedDone || !data) continue;
      let event: unknown;
      try {
        event = JSON.parse(data);
      } catch {
        throw new Error('Provider returned an invalid streaming response.');
      }
      if (!event || typeof event !== 'object') {
        throw new Error('Provider returned an invalid streaming event.');
      }
      const payload = event as { error?: unknown; type?: unknown; message?: unknown; choices?: unknown };
      if ('error' in payload || payload.type === 'error' || (typeof payload.message === 'string' && !Array.isArray(payload.choices))) {
        throw new Error('Provider reported a streaming error.');
      }
    }
  };

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      chunks.push(value);
      pending += decoder.decode(value, { stream: true });
      const lines = pending.split('\n');
      pending = lines.pop() || '';
      inspectLines(lines);
    }
    pending += decoder.decode();
    if (pending) inspectLines(pending.split('\n'));
    if (!receivedDone) throw new Error('Provider stream ended before completion.');
  } catch (error) {
    try { await reader.cancel(error); } catch {}
    throw error;
  } finally {
    reader.releaseLock();
  }

  return new ReadableStream<Uint8Array>({
    start(controller) {
      for (const chunk of chunks) controller.enqueue(chunk);
      controller.close();
    },
  });
}

export async function executeWithFailover(
  configs: LLMConfig[],
  systemPrompt: string,
  messages: { role: string; content: string; images?: string[] }[],
  dependencies: LLMExecutionDependencies = {},
): Promise<Response> {
  const fetchImpl = dependencies.fetchImpl ?? fetch;
  const admitProviderAttempt = dependencies.recordProviderAttempt ?? recordProviderAttempt;
  const sleep = dependencies.sleepImpl ?? ((milliseconds: number) => new Promise((resolve) => setTimeout(resolve, milliseconds)));
  const timeoutMs = dependencies.timeoutMs ?? DEFAULT_PROVIDER_TIMEOUT_MS;
  let sawProviderFailure = false;
  let sawAuthenticationFailure = false;
  let sawConfigurationFailure = false;

  const cleanMessages = messages.map((msg) => {
    if (!msg.images?.length) return { role: msg.role, content: msg.content };
    const contentParts: any[] = [{ type: 'text', text: msg.content || 'What is in this image?' }];
    for (const img of msg.images) {
      if (img.startsWith('data:')) {
        const [meta, b64data] = img.split(',');
        const mimeType = meta.split(':')[1].split(';')[0];
        contentParts.push({ type: 'image_url', image_url: { url: `data:${mimeType};base64,${b64data}` } });
      } else {
        contentParts.push({ type: 'image_url', image_url: { url: img } });
      }
    }
    return { role: msg.role, content: contentParts };
  });

  for (const config of configs) {
    let keys: string[] = [];
    let currentIndex = 0;
    let endpoint = '';

    if (config.provider === 'xkiro') {
      keys = apiKeysFor('xkiro'); currentIndex = xkiroIndex;
      endpoint = 'https://api.xkiro.com/v1/chat/completions';
    } else if (config.provider === 'nvidia') {
      keys = apiKeysFor('nvidia'); currentIndex = nvidiaIndex;
      endpoint = 'https://integrate.api.nvidia.com/v1/chat/completions';
    } else if (config.provider === 'groq') {
      keys = apiKeysFor('groq'); currentIndex = groqIndex;
      endpoint = 'https://api.groq.com/openai/v1/chat/completions';
    } else if (config.provider === 'gemini') {
      keys = apiKeysFor('gemini'); currentIndex = geminiIndex;
      endpoint = 'https://generativelanguage.googleapis.com/v1beta/openai/chat/completions';
    } else if (config.provider === 'openrouter') {
      keys = apiKeysFor('openrouter'); currentIndex = orIndex;
      endpoint = 'https://openrouter.ai/api/v1/chat/completions';
    } else if (config.provider === 'gateway') {
      keys = apiKeysFor('ai_gateway'); currentIndex = gatewayIndex;
      endpoint = 'https://ai-gateway.vercel.sh/v1/chat/completions';
    } else if (config.provider === 'zenmux') {
      keys = apiKeysFor('zenmux'); currentIndex = zenmuxIndex;
      endpoint = 'https://zenmux.ai/api/v1/chat/completions';
    } else if (config.provider === 'bazaarlink') {
      keys = apiKeysFor('bazaarlink'); currentIndex = bazaarlinkIndex;
      endpoint = 'https://bazaarlink.ai/api/v1/chat/completions';
    } else if (config.provider === 'sambanova') {
      keys = apiKeysFor('sambanova'); currentIndex = sambanovaIndex;
      endpoint = 'https://api.sambanova.ai/v1/chat/completions';
    } else if (config.provider === 'aimlapi') {
      keys = apiKeysFor('aimlapi'); currentIndex = aimlapiIndex;
      endpoint = 'https://api.aimlapi.com/v1/chat/completions';
    } else if (config.provider === 'experiential') {
      keys = apiKeysFor('experiential_labs'); currentIndex = experientialIndex;
      endpoint = 'https://api.experientiallabs.ai/v1/chat/completions';
    }

    if (keys.length === 0) {
      sawConfigurationFailure = true;
      console.warn(`No API keys configured for ${config.provider}, skipping...`);
      continue;
    }

    for (let attempt = 0; attempt < keys.length; attempt++) {
      const keyIndex = (currentIndex + attempt) % keys.length;
      const key = keys[keyIndex];
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), timeoutMs);

      try {
        try {
          if (await admitProviderAttempt() !== 1) throw new ProviderAdmissionError();
        } catch {
          throw new ProviderAdmissionError();
        }

        const headers: Record<string, string> = {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${key}`,
        };
        if (config.provider === 'openrouter') {
          headers['HTTP-Referer'] = 'https://mody-ai.vercel.app';
          headers['X-Title'] = 'MODY AI';
        }

        let requestModel = config.model;
        if (config.provider === 'experiential' && requestModel === 'free-auto') {
          const modelsResponse = await fetchImpl('https://api.experientiallabs.ai/v1/models', {
            headers: { Authorization: `Bearer ${key}` },
            signal: controller.signal,
          });
          if (!modelsResponse.ok) {
            sawProviderFailure = true;
            continue;
          }
          const modelsPayload = await modelsResponse.json() as { data?: Array<{ id?: string; pricing?: { prompt?: string | number; completion?: string | number } }> };
          const freeModels = (modelsPayload.data || []).filter((model) => Number(model.pricing?.prompt) === 0 && Number(model.pricing?.completion) === 0 && model.id);
          if (!freeModels.length) {
            sawProviderFailure = true;
            continue;
          }
          requestModel = freeModels[experientialIndex % freeModels.length].id as string;
        }

        const requestBody = (includeReasoning: boolean) => JSON.stringify({
          model: requestModel,
          messages: [{ role: 'system', content: systemPrompt }, ...cleanMessages],
          stream: true,
          temperature: config.temperature,
          max_tokens: config.max_tokens,
          ...(includeReasoning && config.reasoning ? { reasoning: config.reasoning } : {}),
        });
        const requestInit: RequestInit = {
          method: 'POST',
          headers,
          signal: controller.signal,
          body: requestBody(true),
        };

        let response = await fetchImpl(endpoint, requestInit);
        if ([400, 404, 422].includes(response.status) && config.reasoning) {
          try {
            if (await admitProviderAttempt() !== 1) throw new ProviderAdmissionError();
          } catch {
            throw new ProviderAdmissionError();
          }
          await response.body?.cancel();
          response = await fetchImpl(endpoint, { ...requestInit, body: requestBody(false) });
        }

        if (response.status === 429) {
          const waitMs = retryDelayMs(response.headers.get('retry-after'));
          console.warn(`Rate limited on ${config.provider} (key ${keyIndex}, model ${config.model}). Retrying/failing over...`);
          await response.body?.cancel();
          await sleep(waitMs);
          if (config.provider === 'xkiro') xkiroIndex = (keyIndex + 1) % keys.length;
          if (config.provider === 'nvidia') nvidiaIndex = (keyIndex + 1) % keys.length;
          if (config.provider === 'groq') groqIndex = (keyIndex + 1) % keys.length;
          if (config.provider === 'gemini') geminiIndex = (keyIndex + 1) % keys.length;
          if (config.provider === 'openrouter') orIndex = (keyIndex + 1) % keys.length;
          if (config.provider === 'gateway') gatewayIndex = (keyIndex + 1) % keys.length;
          if (config.provider === 'zenmux') zenmuxIndex = (keyIndex + 1) % keys.length;
          if (config.provider === 'bazaarlink') bazaarlinkIndex = (keyIndex + 1) % keys.length;
          if (config.provider === 'sambanova') sambanovaIndex = (keyIndex + 1) % keys.length;
          if (config.provider === 'aimlapi') aimlapiIndex = (keyIndex + 1) % keys.length;
          if (config.provider === 'experiential') experientialIndex = (keyIndex + 1) % keys.length;
          sawProviderFailure = true;
          continue;
        }

        if (!response.ok) {
          if (response.status === 401 || response.status === 403) sawAuthenticationFailure = true;
          else sawProviderFailure = true;
          console.warn(`[MODY] ${config.provider}/${config.model} returned HTTP ${response.status}.`);
          await response.body?.cancel();
          continue;
        }
        if (!response.body) {
          sawProviderFailure = true;
          continue;
        }

        const completeStream = await readCompleteProviderStream(response.body);
        if (config.provider === 'xkiro') xkiroIndex = keyIndex;
        if (config.provider === 'nvidia') nvidiaIndex = keyIndex;
        if (config.provider === 'groq') groqIndex = keyIndex;
        if (config.provider === 'gemini') geminiIndex = keyIndex;
        if (config.provider === 'openrouter') orIndex = keyIndex;
        if (config.provider === 'gateway') gatewayIndex = keyIndex;
        if (config.provider === 'zenmux') zenmuxIndex = keyIndex;
        if (config.provider === 'bazaarlink') bazaarlinkIndex = keyIndex;
        if (config.provider === 'sambanova') sambanovaIndex = keyIndex;
        if (config.provider === 'aimlapi') aimlapiIndex = keyIndex;
        if (config.provider === 'experiential') experientialIndex = keyIndex;
        return new Response(createSanitizedStream(completeStream), { headers: streamHeaders() });
      } catch (error) {
        if (error instanceof ProviderAdmissionError) throw error;
        sawProviderFailure = true;
        console.warn(`Provider attempt failed for ${config.provider}/${config.model}; trying the next configured option.`);
      } finally {
        clearTimeout(timeout);
      }
    }
  }

  if (sawAuthenticationFailure && !sawProviderFailure) {
    throw new ProviderFailoverError(PROVIDER_CONFIGURATION_MESSAGE);
  }
  if (sawConfigurationFailure && !sawProviderFailure && !sawAuthenticationFailure) {
    throw new ProviderFailoverError(PROVIDER_CONFIGURATION_MESSAGE);
  }
  throw new ProviderFailoverError(PROVIDER_UNAVAILABLE_MESSAGE);
}

export function streamHeaders() {
  return { 
    'Content-Type': 'text/event-stream', 
    'Cache-Control': 'no-cache', 
    'Connection': 'keep-alive', 
    'X-Accel-Buffering': 'no' 
  };
}

export function createSanitizedStream(sourceStream: ReadableStream<Uint8Array>): ReadableStream<Uint8Array> {
  const decoder = new TextDecoder();
  const encoder = new TextEncoder();
  let buffer = '';
  const state = { isThinking: false, isDone: false };

  return new ReadableStream<Uint8Array>({
    async start(controller) {
      const reader = sourceStream.getReader();
      try {
        while (true) {
          const { done, value } = await reader.read();
          if (done) {
            buffer += decoder.decode();
            if (buffer.trim()) processLines(buffer.split('\n'), controller, encoder, state);
            if (state.isThinking) controller.enqueue(encoder.encode(`data: ${JSON.stringify({ content: '\n</think>\n' })}\n\n`));
            if (!state.isDone) controller.enqueue(encoder.encode('data: [DONE]\n\n'));
            controller.close();
            break;
          }
          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split('\n');
          buffer = lines.pop() || '';
          processLines(lines, controller, encoder, state);
        }
      } catch (error) {
        controller.error(error);
      } finally {
        reader.releaseLock();
      }
    },
  });
}

function processLines(lines: string[], controller: ReadableStreamDefaultController<Uint8Array>, encoder: TextEncoder, state: { isThinking: boolean; isDone: boolean }) {
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    if (trimmed === 'data: [DONE]') {
      if (state.isDone) continue;
      if (state.isThinking) {
        controller.enqueue(encoder.encode(`data: ${JSON.stringify({ content: '\n</think>\n' })}\n\n`));
        state.isThinking = false;
      }
      state.isDone = true;
      controller.enqueue(encoder.encode('data: [DONE]\n\n'));
      continue;
    }
    if (trimmed.startsWith(':')) continue;
    if (!trimmed.startsWith('data: ')) continue;
    const data = trimmed.slice(6);
    try {
      const parsed = JSON.parse(data);
      const delta = parsed.choices?.[0]?.delta;
      if (!delta) continue;

      let outputContent = '';

      if (delta.reasoning_content) {
        if (!state.isThinking) {
          outputContent += '<think>\n';
          state.isThinking = true;
        }
        outputContent += delta.reasoning_content;
      } else if (delta.content !== undefined && delta.content !== null) {
        if (state.isThinking && delta.content !== '') {
          outputContent += '\n</think>\n';
          state.isThinking = false;
        }
        outputContent += delta.content;
      }

      if (outputContent.length > 0) {
        controller.enqueue(encoder.encode(`data: ${JSON.stringify({ content: outputContent })}\n\n`));
      }
    } catch {}
  }
}
