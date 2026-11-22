import { initBotId } from 'botid/client/core';

initBotId({
  protect: [
    { path: '/api/chat', method: 'POST' },
    { path: '/api/chat-code', method: 'POST' },
    { path: '/api/chat-evil', method: 'POST' },
    { path: '/api/enhance-prompt', method: 'POST' },
    { path: '/api/generate-image', method: 'GET' },
    { path: '/api/stats', method: 'GET' },
    { path: '/api/usage', method: 'GET' },
    { path: '/api/usage', method: 'POST' },
    { path: '/api/telemetry', method: 'POST' },
  ],
});
