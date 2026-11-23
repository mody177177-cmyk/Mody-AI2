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
};

export async function executeWithFailover(
  configs: LLMConfig[],
  systemPrompt: string,
  messages: { role: string; content: string; images?: string[] }[],
  dependencies: LLMExecutionDependencies = {},
): Promise<Response> {
  const fetchImpl = dependencies.fetchImpl ?? fetch;
  const admitProviderAttempt = dependencies.recordProviderAttempt ?? recordProviderAttempt;
  // Format messages to handle images (multimodal)
  const cleanMessages = messages.map(msg => {
    if (msg.images && msg.images.length > 0) {
      // Build multimodal content array for vision models
      const contentParts: any[] = [{ type: 'text', text: msg.content || 'What is in this image?' }];
      for (const img of msg.images) {
        // Support both base64 data URLs and regular URLs
        if (img.startsWith('data:')) {
          const [meta, b64data] = img.split(',');
          const mimeType = meta.split(':')[1].split(';')[0];
          contentParts.push({ type: 'image_url', image_url: { url: `data:${mimeType};base64,${b64data}` } });
        } else {
          contentParts.push({ type: 'image_url', image_url: { url: img } });
        }
      }
      return { role: msg.role, content: contentParts };
    }
    return { role: msg.role, content: msg.content };
  });

  for (const config of configs) {
    let keys: string[] = [];
    let currentIndex = 0;
    let endpoint = '';
    
    if (config.provider === 'xkiro') {
      keys = apiKeysFor('xkiro');
      currentIndex = xkiroIndex;
      endpoint = 'https://api.xkiro.com/v1/chat/completions';
    } else if (config.provider === 'nvidia') {
      keys = apiKeysFor('nvidia');
      currentIndex = nvidiaIndex;
      endpoint = 'https://integrate.api.nvidia.com/v1/chat/completions';
    } else if (config.provider === 'groq') {
      keys = apiKeysFor('groq');
      currentIndex = groqIndex;
      endpoint = 'https://api.groq.com/openai/v1/chat/completions';
    } else if (config.provider === 'gemini') {
      keys = apiKeysFor('gemini');
      currentIndex = geminiIndex;
      endpoint = 'https://generativelanguage.googleapis.com/v1beta/openai/chat/completions';
    } else if (config.provider === 'openrouter') {
      keys = apiKeysFor('openrouter');
      currentIndex = orIndex;
      endpoint = 'https://openrouter.ai/api/v1/chat/completions';
    } else if (config.provider === 'gateway') {
      keys = apiKeysFor('ai_gateway');
      currentIndex = gatewayIndex;
      endpoint = 'https://ai-gateway.vercel.sh/v1/chat/completions';
    } else if (config.provider === 'zenmux') {
      keys = apiKeysFor('zenmux');
      currentIndex = zenmuxIndex;
      endpoint = 'https://zenmux.ai/api/v1/chat/completions';
    } else if (config.provider === 'bazaarlink') {
      keys = apiKeysFor('bazaarlink');
      currentIndex = bazaarlinkIndex;
      endpoint = 'https://bazaarlink.ai/api/v1/chat/completions';
    } else if (config.provider === 'sambanova') {
      keys = apiKeysFor('sambanova');
      currentIndex = sambanovaIndex;
      endpoint = 'https://api.sambanova.ai/v1/chat/completions';
    } else if (config.provider === 'aimlapi') {
      keys = apiKeysFor('aimlapi');
      currentIndex = aimlapiIndex;
      endpoint = 'https://api.aimlapi.com/v1/chat/completions';
    } else if (config.provider === 'experiential') {
      keys = apiKeysFor('experiential_labs');
      currentIndex = experientialIndex;
      endpoint = 'https://api.experientiallabs.ai/v1/chat/completions';
    }

    if (keys.length === 0) {
      console.warn(`No API keys configured for ${config.provider}, skipping...`);
      continue;
    }

    // Try all keys for this provider before falling back to the next config
    for (let attempt = 0; attempt < keys.length; attempt++) {
      const keyIndex = (currentIndex + attempt) % keys.length;
      const key = keys[keyIndex];

      try {
        try {
          if (await admitProviderAttempt() !== 1) throw new ProviderAdmissionError();
        } catch {
          throw new ProviderAdmissionError();
        }
        if (typeof window !== 'undefined') {
          fetch(`/api/stats?action=log&provider=${config.provider}&model=${config.model}`).catch(() => {});
        }

        const headers: any = {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${key}`
        };
        
        if (config.provider === 'openrouter') {
          headers['HTTP-Referer'] = 'https://mody-ai.vercel.app';
          headers['X-Title'] = 'MODY AI';
        }

        let requestModel = config.model;
        if (config.provider === 'experiential' && requestModel === 'free-auto') {
          const modelsResponse = await fetchImpl('https://api.experientiallabs.ai/v1/models', { headers: { Authorization: `Bearer ${key}` } });
          if (!modelsResponse.ok) continue;
          const modelsPayload = await modelsResponse.json() as { data?: Array<{ id?: string; pricing?: { prompt?: string | number; completion?: string | number } }> };
          const freeModels = (modelsPayload.data || []).filter((model) => {
            const prompt = Number(model.pricing?.prompt);
            const completion = Number(model.pricing?.completion);
            return model.id && prompt === 0 && completion === 0;
          });
          if (!freeModels.length) continue;
          requestModel = freeModels[experientialIndex % freeModels.length].id as string;
        }

        // Universal 60s connection timeout so no slow endpoint can ever hang the UI forever
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 60000);

        const response = await fetchImpl(endpoint, {
          method: 'POST',
          headers,
          signal: controller.signal,
          body: JSON.stringify({
            model: requestModel,
            messages: [{ role: 'system', content: systemPrompt }, ...cleanMessages],
            stream: true,
            temperature: config.temperature,
            max_tokens: config.max_tokens,
            ...(config.reasoning ? { reasoning: config.reasoning } : {}),
          }),
        });
        clearTimeout(timeout);

        if (!response.ok) {
          const detail = (await response.text()).slice(0, 500);
          console.warn(`[MODY] ${config.provider}/${config.model} returned ${response.status}: ${detail}`);
          if ((response.status === 400 || response.status === 404 || response.status === 422) && config.reasoning) {
            try {
              if (await admitProviderAttempt() !== 1) throw new ProviderAdmissionError();
            } catch {
              throw new ProviderAdmissionError();
            }
            const retry = await fetchImpl(endpoint, {
              method: 'POST',
              headers,
              body: JSON.stringify({
                model: requestModel,
                messages: [{ role: 'system', content: systemPrompt }, ...cleanMessages],
                stream: true,
                temperature: config.temperature,
                max_tokens: config.max_tokens,
              }),
            });
            if (retry.ok && retry.body) return new Response(createSanitizedStream(retry.body), { headers: streamHeaders() });
          }
        }

        if (response.status === 429) {
          const retryAfter = Number(response.headers.get('retry-after'));
          const waitMs = Number.isFinite(retryAfter)
            ? Math.min(Math.max(retryAfter * 1000, 250), 3000)
            : 500;
          console.warn(`Rate limited on ${config.provider} (key ${keyIndex}, model ${config.model}). Retrying/failing over...`);
          await new Promise((resolve) => setTimeout(resolve, waitMs));
          if (config.provider === 'xkiro') xkiroIndex = (xkiroIndex + 1) % keys.length;
          if (config.provider === 'nvidia') nvidiaIndex = (nvidiaIndex + 1) % keys.length;
          if (config.provider === 'groq') groqIndex = (groqIndex + 1) % keys.length;
          if (config.provider === 'gemini') geminiIndex = (geminiIndex + 1) % keys.length;
          if (config.provider === 'openrouter') orIndex = (orIndex + 1) % keys.length;
          if (config.provider === 'zenmux') zenmuxIndex = (zenmuxIndex + 1) % keys.length;
          if (config.provider === 'bazaarlink') bazaarlinkIndex = (bazaarlinkIndex + 1) % keys.length;
          if (config.provider === 'sambanova') sambanovaIndex = (sambanovaIndex + 1) % keys.length;
          if (config.provider === 'aimlapi') aimlapiIndex = (aimlapiIndex + 1) % keys.length;
          continue;
        }

        if (response.ok && response.body) {
          if (config.provider === 'xkiro') xkiroIndex = keyIndex;
          if (config.provider === 'nvidia') nvidiaIndex = keyIndex;
          if (config.provider === 'groq') groqIndex = keyIndex;
          if (config.provider === 'gemini') geminiIndex = keyIndex;
          if (config.provider === 'openrouter') orIndex = keyIndex;
          if (config.provider === 'zenmux') zenmuxIndex = keyIndex;
          if (config.provider === 'bazaarlink') bazaarlinkIndex = keyIndex;
          if (config.provider === 'sambanova') sambanovaIndex = keyIndex;
          if (config.provider === 'aimlapi') aimlapiIndex = keyIndex;
          
          return new Response(createSanitizedStream(response.body), { headers: streamHeaders() });
        }
      } catch (e) {
        if (e instanceof ProviderAdmissionError) throw e;
        console.error(`Network error on ${config.provider}:`, e);
      }
    }
  }

  throw new Error('All providers exhausted.');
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
  const state = { isThinking: false };
  
  return new ReadableStream<Uint8Array>({
    async start(controller) {
      const reader = sourceStream.getReader();
      try {
        while (true) {
          const { done, value } = await reader.read();
          if (done) {
            if (buffer.trim()) processLines(buffer.split('\n'), controller, encoder, state);
            if (state.isThinking) controller.enqueue(encoder.encode(`data: ${JSON.stringify({ content: '\n</think>\n' })}\n\n`));
            controller.enqueue(encoder.encode('data: [DONE]\n\n'));
            controller.close();
            break;
          }
          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split('\n');
          buffer = lines.pop() || '';
          processLines(lines, controller, encoder, state);
        }
      } catch (err) {
        if (err instanceof Error && err.name === 'AbortError') { controller.close(); return; }
        try { controller.close(); } catch {}
      }
    },
  });
}

function processLines(lines: string[], controller: ReadableStreamDefaultController<Uint8Array>, encoder: TextEncoder, state: { isThinking: boolean }) {
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    if (trimmed === 'data: [DONE]') {
      if (state.isThinking) {
        controller.enqueue(encoder.encode(`data: ${JSON.stringify({ content: '\n</think>\n' })}\n\n`));
        state.isThinking = false;
      }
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
