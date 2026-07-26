export const API_KEYS = {
  groq: [
    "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",
    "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"
  ],
  openrouter: [
    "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"
  ],
  gemini: [
    "AQ.Ab8RN6ITaqG2kilkSAduF3XZAczZ9OyicZhVcwJlhXUo55bJRA",
    "AQ.Ab8RN6JCZkNmrOa-NGs011X78vZWq_xh9IEpPfrXyn7zpK4joQ",
    "AQ.Ab8RN6KgNpOTxnmp9eZjdwUTN3TjA3uHFg6dMUZoJd_1iPdfmw"
  ],
  zenmux: [
    "sk-ai-v1-971372c62943c922a5c7f97820d6986f799337420ecd188e9f9e9eb88ee0258c"
  ],
  omniroute: [
    "sk-e3ed1ec3134451a1-1de461-adf89d19"
  ]
};

// Global index tracking to evenly distribute load
let groqIndex = 0;
let geminiIndex = 0;
let orIndex = 0;
let zenmuxIndex = 0;
let omniIndex = 0;

interface LLMConfig {
  provider: 'groq' | 'gemini' | 'openrouter' | 'zenmux' | 'omniroute';
  model: string;
  temperature: number;
  max_tokens: number;
}

export async function executeWithFailover(
  configs: LLMConfig[],
  systemPrompt: string,
  messages: { role: string; content: string; images?: string[] }[]
): Promise<Response> {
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
    
    if (config.provider === 'groq') {
      keys = API_KEYS.groq;
      currentIndex = groqIndex;
      endpoint = 'https://api.groq.com/openai/v1/chat/completions';
    } else if (config.provider === 'gemini') {
      keys = API_KEYS.gemini;
      currentIndex = geminiIndex;
      endpoint = 'https://generativelanguage.googleapis.com/v1beta/openai/chat/completions';
    } else if (config.provider === 'openrouter') {
      keys = API_KEYS.openrouter;
      currentIndex = orIndex;
      endpoint = 'https://openrouter.ai/api/v1/chat/completions';
    } else if (config.provider === 'zenmux') {
      keys = API_KEYS.zenmux;
      currentIndex = zenmuxIndex;
      endpoint = 'https://zenmux.ai/api/v1/chat/completions';
    } else if (config.provider === 'omniroute') {
      keys = API_KEYS.omniroute;
      currentIndex = omniIndex;
      endpoint = process.env.NEXT_PUBLIC_OMNIROUTE_URL || process.env.OMNIROUTE_URL || 'https://mody-omniroute.onrender.com/v1/chat/completions';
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

        // Use 3s timeout for omniroute if local/unreachable
        const controller = new AbortController();
        const timeout = setTimeout(() => {
          if (config.provider === 'omniroute' && endpoint.includes('localhost')) {
            controller.abort();
          }
        }, 3000);

        const response = await fetch(endpoint, {
          method: 'POST',
          headers,
          signal: controller.signal,
          body: JSON.stringify({
            model: config.model,
            messages: [{ role: 'system', content: systemPrompt }, ...cleanMessages],
            stream: true,
            temperature: config.temperature,
            max_tokens: config.max_tokens,
          }),
        });
        clearTimeout(timeout);

        if (response.status === 429) {
          console.warn(`Rate limited on ${config.provider} (Key ${keyIndex}). Rotating...`);
          if (config.provider === 'groq') groqIndex = (groqIndex + 1) % keys.length;
          if (config.provider === 'gemini') geminiIndex = (geminiIndex + 1) % keys.length;
          if (config.provider === 'openrouter') orIndex = (orIndex + 1) % keys.length;
          if (config.provider === 'zenmux') zenmuxIndex = (zenmuxIndex + 1) % keys.length;
          if (config.provider === 'omniroute') omniIndex = (omniIndex + 1) % keys.length;
          continue;
        }

        if (response.ok && response.body) {
          if (config.provider === 'groq') groqIndex = keyIndex;
          if (config.provider === 'gemini') geminiIndex = keyIndex;
          if (config.provider === 'openrouter') orIndex = keyIndex;
          if (config.provider === 'zenmux') zenmuxIndex = keyIndex;
          if (config.provider === 'omniroute') omniIndex = keyIndex;
          
          return new Response(createSanitizedStream(response.body), { headers: streamHeaders() });
        }
      } catch (e) {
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
