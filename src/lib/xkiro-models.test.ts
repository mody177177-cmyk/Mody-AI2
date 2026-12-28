import assert from 'node:assert/strict';
import test from 'node:test';
import { freeChatModelIds, freeChatModels } from '@/lib/xkiro-models';

test('returns every free chat model and excludes paid or non-chat models', () => {
  const models = freeChatModelIds({
    data: [
      { id: 'cohere/command-a', modality: 'chat', access_tier: 'free', pricing: { input: 0, output: 0 } },
      { id: 'cohere/command-r', modality: 'chat', pricing: { input: '0', output: '0' } },
      { id: 'openai/paid', modality: 'chat', access_tier: 'paid', pricing: { input: 2, output: 10 } },
      { id: 'openai/promotional', modality: 'chat', access_tier: 'premium', pricing: { input: 0, output: 0 }, access: { available: false } },
      { id: 'qwen/available', modality: 'chat', access_tier: 'free', pricing: { input: 0, output: 0 }, access: { available: true } },
      { id: 'cohere/vision', modality: 'image', access_tier: 'free', pricing: { input: 0, output: 0 } },
      { modality: 'chat', access_tier: 'free', pricing: { input: 0, output: 0 } },
    ],
  });

  assert.deepEqual(models, ['cohere/command-a', 'cohere/command-r', 'qwen/available']);
});

test('keeps reasoning capability metadata for free chat models', () => {
  assert.deepEqual(freeChatModels({
    data: [
      { id: 'cohere/command-a-reasoning', modality: 'chat', access_tier: 'free', capabilities: { reasoning: true } },
      { id: 'cohere/command-a', modality: 'chat', access_tier: 'free', capabilities: { reasoning: false } },
    ],
  }), [
    { id: 'cohere/command-a-reasoning', supportsReasoning: true },
    { id: 'cohere/command-a', supportsReasoning: false },
  ]);
});

test('returns an empty list for an invalid model catalog', () => {
  assert.deepEqual(freeChatModelIds(null), []);
  assert.deepEqual(freeChatModelIds({ data: 'not-an-array' }), []);
});
