import assert from 'node:assert/strict';
import test from 'node:test';
import { executeWithFailover, ProviderFailoverError } from '@/lib/llm';

const originalKeys = new Map(['XKIRO_API_KEY', 'XKIRO_API_KEYS', 'NVIDIA_API_KEY', 'NVIDIA_API_KEYS', 'FREEMODEL_API_KEY', 'FREEMODEL_API_KEYS'].map((name) => [name, process.env[name]]));
const configs = [
  { provider: 'xkiro', model: 'xkiro/test-model', temperature: 0.7, max_tokens: 8 },
  { provider: 'nvidia', model: 'nvidia/test-model', temperature: 0.7, max_tokens: 8 },
];
const successStream = (content: string) => `data: ${JSON.stringify({ choices: [{ delta: { content } }] })}\n\ndata: [DONE]\n\n`;
const dependencies = (fetchImpl: typeof fetch, extra: { timeoutMs?: number; sleepImpl?: (milliseconds: number) => Promise<void> } = {}) => ({
  fetchImpl,
  recordProviderAttempt: async () => 1,
  ...extra,
});

test.before(() => {
  process.env.XKIRO_API_KEY = 'test-xkiro-key';
  process.env.XKIRO_API_KEYS = '';
  process.env.NVIDIA_API_KEY = 'test-nvidia-key';
  process.env.NVIDIA_API_KEYS = '';
  process.env.FREEMODEL_API_KEY = 'test-freemodel-key';
  process.env.FREEMODEL_API_KEYS = '';
});
test.after(() => {
  for (const [name, value] of originalKeys) {
    if (value === undefined) delete process.env[name];
    else process.env[name] = value;
  }
});

test('uses XKIRO when its complete stream succeeds', async () => {
  const attempts: string[] = [];
  const response = await executeWithFailover(
    configs,
    'system',
    [{ role: 'user', content: 'hello' }],
    dependencies(async (input) => {
      attempts.push(String(input));
      return new Response(successStream('hello'), { status: 200 });
    }),
  );

  assert.deepEqual(attempts, ['https://api.xkiro.com/v1/chat/completions']);
  assert.match(await response.text(), /"content":"hello"/);
});

test('uses FreeModel with a server-side bearer key and its OpenAI-compatible endpoint', async () => {
  let endpoint = '';
  let authorization = '';
  let requestBody: { model?: string } | undefined;
  const response = await executeWithFailover(
    [{ provider: 'freemodel', model: 'deepseek-v4.1-flash-1017', temperature: 0.2, max_tokens: 8 }],
    'system',
    [{ role: 'user', content: 'help me code' }],
    dependencies(async (input, init) => {
      endpoint = String(input);
      authorization = new Headers(init?.headers).get('authorization') || '';
      requestBody = JSON.parse(String(init?.body));
      return new Response(successStream('FreeModel response'), { status: 200 });
    }),
  );

  assert.equal(endpoint, 'https://freemodel.in/v1/chat/completions');
  assert.equal(authorization, 'Bearer test-freemodel-key');
  assert.equal(requestBody?.model, 'deepseek-v4.1-flash-1017');
  assert.match(await response.text(), /FreeModel response/);
});

test('reasoning content is never included in the client-visible stream', async () => {
  const response = await executeWithFailover(
    [{ provider: 'xkiro', model: 'xkiro/test-model', temperature: 0.5, max_tokens: 8, reasoning: { effort: 'medium' } }],
    'system',
    [{ role: 'user', content: 'hello' }],
    dependencies(async () => new Response([
      `data: ${JSON.stringify({ choices: [{ delta: { reasoning_content: 'private internal reasoning' } }] })}`,
      `data: ${JSON.stringify({ choices: [{ delta: { content: 'safe final answer' } }] })}`,
      'data: [DONE]',
      '',
    ].join('\n\n'), { status: 200 })),
  );

  const streamed = await response.text();
  assert.match(streamed, /safe final answer/);
  assert.doesNotMatch(streamed, /private internal reasoning/);
});

test('HTTP 500 from XKIRO attempts NVIDIA and returns its full response with the original context', async () => {
  const attempts: string[] = [];
  const conversation = [
    { role: 'user', content: 'previous question' },
    { role: 'assistant', content: 'previous answer' },
    { role: 'user', content: 'follow-up question' },
  ];
  let nvidiaBody: { messages: Array<{ role: string; content: string }> } | undefined;
  const response = await executeWithFailover(configs, 'system prompt', conversation, dependencies(async (input, init) => {
    const endpoint = String(input);
    attempts.push(endpoint);
    if (endpoint.includes('xkiro')) return new Response('provider unavailable', { status: 500 });
    nvidiaBody = JSON.parse(String(init?.body));
    return new Response(successStream('complete NVIDIA response'), { status: 200 });
  }));

  assert.deepEqual(attempts, [
    'https://api.xkiro.com/v1/chat/completions',
    'https://integrate.api.nvidia.com/v1/chat/completions',
  ]);
  assert.deepEqual(nvidiaBody?.messages, [{ role: 'system', content: 'system prompt' }, ...conversation]);
  const streamed = await response.text();
  assert.match(streamed, /complete NVIDIA response/);
  assert.equal(streamed.split('[DONE]').length - 1, 1);
});

test('a provider timeout aborts XKIRO and attempts NVIDIA', async () => {
  const attempts: string[] = [];
  const response = await executeWithFailover(configs, 'system', [{ role: 'user', content: 'hello' }], dependencies((async (input, init) => {
    const endpoint = String(input);
    attempts.push(endpoint);
    if (endpoint.includes('nvidia')) return new Response(successStream('recovered after timeout'), { status: 200 });
    return new Promise<Response>((_resolve, reject) => {
      init?.signal?.addEventListener('abort', () => reject(new DOMException('Aborted', 'AbortError')), { once: true });
    });
  }) as typeof fetch, { timeoutMs: 5 }));

  assert.deepEqual(attempts, [
    'https://api.xkiro.com/v1/chat/completions',
    'https://integrate.api.nvidia.com/v1/chat/completions',
  ]);
  assert.match(await response.text(), /recovered after timeout/);
});

test('a connection failure from XKIRO attempts NVIDIA', async () => {
  const attempts: string[] = [];
  const response = await executeWithFailover(configs, 'system', [{ role: 'user', content: 'hello' }], dependencies(async (input) => {
    const endpoint = String(input);
    attempts.push(endpoint);
    if (endpoint.includes('xkiro')) throw new TypeError('fetch failed');
    return new Response(successStream('connection recovered'), { status: 200 });
  }));

  assert.equal(attempts.length, 2);
  assert.match(await response.text(), /connection recovered/);
});

test('HTTP 429 honors the existing bounded Retry-After delay before failing over', async () => {
  const attempts: string[] = [];
  const waits: number[] = [];
  const response = await executeWithFailover(configs, 'system', [{ role: 'user', content: 'hello' }], dependencies(async (input) => {
    const endpoint = String(input);
    attempts.push(endpoint);
    return endpoint.includes('xkiro')
      ? new Response('rate limited', { status: 429, headers: { 'Retry-After': '0' } })
      : new Response(successStream('after rate limit'), { status: 200 });
  }, { sleepImpl: async (milliseconds) => { waits.push(milliseconds); } }));

  assert.deepEqual(waits, [250]);
  assert.equal(attempts.length, 2);
  assert.match(await response.text(), /after rate limit/);
});

for (const status of [401, 403]) {
  test(`HTTP ${status} is treated as a provider configuration failure and allows configured fallback`, async () => {
    const response = await executeWithFailover(configs, 'system', [{ role: 'user', content: 'hello' }], dependencies(async (input) =>
      String(input).includes('xkiro')
        ? new Response('invalid key', { status })
        : new Response(successStream('fallback available'), { status: 200 }),
    ));

    assert.match(await response.text(), /fallback available/);
  });
}

test('invalid provider keys produce a safe configuration error when all configured providers reject authentication', async () => {
  await assert.rejects(
    executeWithFailover(configs, 'system', [{ role: 'user', content: 'hello' }], dependencies(async (input) =>
      new Response('secret invalid-key detail', { status: String(input).includes('xkiro') ? 401 : 403 }),
    )),
    (error: unknown) => error instanceof ProviderFailoverError
      && error.message === 'MODY AI is temporarily unavailable. Please try again soon.'
      && !error.message.includes('secret'),
  );
});

test('provider streaming errors are sanitized before they reach the client', async () => {
  const response = await executeWithFailover(
    [{ provider: 'xkiro', model: 'xkiro/test-model', temperature: 0.7, max_tokens: 8 }],
    'system',
    [{ role: 'user', content: 'hello' }],
    dependencies(async () => new Response('data: {"error":{"message":"Server, we are on it"}}\n\n', { status: 200 })),
  );

  await assert.rejects(response.text(), /Provider stream failed/);
});

test('plain provider error messages are sanitized in successful HTTP streams', async () => {
  const response = await executeWithFailover(
    [{ provider: 'xkiro', model: 'xkiro/test-model', temperature: 0.7, max_tokens: 8 }],
    'system',
    [{ role: 'user', content: 'hello' }],
    dependencies(async () => new Response('data: {"message":"Server, we are on it"}\n\ndata: [DONE]\n\n', { status: 200 })),
  );

  await assert.rejects(response.text(), /Provider stream failed/);
});

test('a mid-stream provider failure preserves only already-streamed content and stays sanitized', async () => {
  let upstream: ReadableStreamDefaultController<Uint8Array> | null = null;
  const partialStream = new ReadableStream<Uint8Array>({
    start(controller) { upstream = controller; },
  });
  const attempts: string[] = [];
  const response = await executeWithFailover(configs, 'system', [{ role: 'user', content: 'hello' }], dependencies(async (input) => {
    attempts.push(String(input));
    return String(input).includes('xkiro')
      ? new Response(partialStream, { status: 200 })
      : new Response(successStream('complete NVIDIA text'), { status: 200 });
  }));

  const reader = response.body!.getReader();
  upstream!.enqueue(new TextEncoder().encode(successStream('incomplete XKIRO text').replace('data: [DONE]\n\n', '')));
  const firstChunk = await reader.read();
  assert.match(new TextDecoder().decode(firstChunk.value), /incomplete XKIRO text/);
  upstream!.error(new Error('connection dropped during stream'));
  await assert.rejects(reader.read(), /Provider stream failed/);
  assert.deepEqual(attempts, ['https://api.xkiro.com/v1/chat/completions']);
});

test('clear safe error is returned when all configured providers fail', async () => {
  await assert.rejects(
    executeWithFailover(configs, 'system', [{ role: 'user', content: 'hello' }], dependencies(async () => new Response('down', { status: 503 }))),
    (error: unknown) => error instanceof ProviderFailoverError && error.message === 'MODY AI hit a snag. Please try again in a moment.',
  );
});

test('provider content is forwarded while the upstream stream is still open', async () => {
  let upstream: ReadableStreamDefaultController<Uint8Array> | null = null;
  const response = await executeWithFailover(
    [{ provider: 'xkiro', model: 'xkiro/test-model', temperature: 0.7, max_tokens: 8 }],
    'system',
    [{ role: 'user', content: 'hello' }],
    dependencies(async () => new Response(new ReadableStream<Uint8Array>({
      start(controller) { upstream = controller; },
    }), { status: 200 })),
  );

  const reader = response.body!.getReader();
  upstream!.enqueue(new TextEncoder().encode(`data: ${JSON.stringify({ choices: [{ delta: { content: 'first words' } }] })}\n\n`));
  const firstChunk = await reader.read();
  assert.match(new TextDecoder().decode(firstChunk.value), /first words/);
  upstream!.enqueue(new TextEncoder().encode('data: [DONE]\n\n'));
  upstream!.close();
  assert.equal((await reader.read()).done, false);
  assert.equal((await reader.read()).done, true);
});

test('one successful SSE stream emits only one completion marker', async () => {
  const response = await executeWithFailover(
    [{ provider: 'xkiro', model: 'xkiro/test-model', temperature: 0.7, max_tokens: 8 }],
    'system',
    [{ role: 'user', content: 'hello' }],
    dependencies(async () => new Response(`${successStream('hello')}data: [DONE]\n\n`, { status: 200 })),
  );

  const streamed = await response.text();
  assert.match(streamed, /"content":"hello"/);
  assert.equal(streamed.split('[DONE]').length - 1, 1);
});
