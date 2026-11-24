import assert from 'node:assert/strict';
import test from 'node:test';
import { executeWithFailover } from '@/lib/llm';

const originalKeys = new Map(['XKIRO_API_KEY', 'XKIRO_API_KEYS', 'NVIDIA_API_KEY', 'NVIDIA_API_KEYS'].map((name) => [name, process.env[name]]));
test.before(() => {
  process.env.XKIRO_API_KEY = 'test-xkiro-key';
  process.env.XKIRO_API_KEYS = '';
  process.env.NVIDIA_API_KEY = 'test-nvidia-key';
  process.env.NVIDIA_API_KEYS = '';
});
test.after(() => {
  for (const [name, value] of originalKeys) {
    if (value === undefined) delete process.env[name];
    else process.env[name] = value;
  }
});

test('streaming response completes with the existing SSE format', async () => {
  const source = 'data: {"choices":[{"delta":{"content":"hello"}}]}\n\ndata: [DONE]\n\n';
  const response = await executeWithFailover(
    [{ provider: 'xkiro', model: 'xkiro/test-model', temperature: 0.7, max_tokens: 8 }],
    'system',
    [{ role: 'user', content: 'hello' }],
    {
      fetchImpl: async () => new Response(source, { status: 200 }),
      recordProviderAttempt: async () => 1,
    },
  );

  assert.equal(response.headers.get('content-type'), 'text/event-stream');
  const streamed = await response.text();
  assert.ok(streamed.startsWith('data: {"content":"hello"}'));
  assert.equal(streamed.split('[DONE]').length - 1, 2);
});

test('provider errors fail over without changing the streamed response format', async () => {
  const attempts: string[] = [];
  const source = 'data: {"choices":[{"delta":{"content":"recovered"}}]}\n\ndata: [DONE]\n\n';
  const response = await executeWithFailover(
    [
      { provider: 'xkiro', model: 'xkiro/test-model', temperature: 0.7, max_tokens: 8 },
      { provider: 'nvidia', model: 'nvidia/test-model', temperature: 0.7, max_tokens: 8 },
    ],
    'system',
    [{ role: 'user', content: 'hello' }],
    {
      fetchImpl: async (input) => {
        const endpoint = String(input);
        attempts.push(endpoint);
        return endpoint.includes('xkiro')
          ? new Response('provider unavailable', { status: 503 })
          : new Response(source, { status: 200 });
      },
      recordProviderAttempt: async () => 1,
    },
  );

  assert.deepEqual(attempts, [
    'https://api.xkiro.com/v1/chat/completions',
    'https://integrate.api.nvidia.com/v1/chat/completions',
  ]);
  const streamed = await response.text();
  assert.ok(streamed.startsWith('data: {"content":"recovered"}'));
  assert.equal(streamed.split('[DONE]').length - 1, 2);
});
