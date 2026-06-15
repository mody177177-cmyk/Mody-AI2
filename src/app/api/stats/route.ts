import { NextRequest, NextResponse } from 'next/server';

// Use global object to maintain state across hot reloads in dev
// and across warm invocations in serverless (will reset on cold start).
const globalStats = global as unknown as {
  stats: {
    activeUsers: Map<string, number>;
    apiUsage: Record<string, number>;
    logs: Array<{ id: string; time: number; event: string; details: string }>;
  }
};

if (!globalStats.stats) {
  globalStats.stats = {
    activeUsers: new Map(),
    apiUsage: { groq: 0, gemini: 0, openrouter: 0 },
    logs: [],
  };
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const action = searchParams.get('action');

  // Clean up inactive users (no ping in 30s)
  const now = Date.now();
  for (const [id, lastSeen] of globalStats.stats.activeUsers.entries()) {
    if (now - lastSeen > 30000) {
      globalStats.stats.activeUsers.delete(id);
    }
  }

  if (action === 'ping') {
    const userId = searchParams.get('userId') || 'unknown';
    globalStats.stats.activeUsers.set(userId, now);
    return NextResponse.json({ ok: true });
  }

  if (action === 'log') {
    const provider = searchParams.get('provider');
    const model = searchParams.get('model');
    if (provider && globalStats.stats.apiUsage[provider] !== undefined) {
      globalStats.stats.apiUsage[provider]++;
      
      // Add log
      globalStats.stats.logs.unshift({
        id: Math.random().toString(36).substring(7),
        time: now,
        event: 'LLM_REQUEST',
        details: `[${provider.toUpperCase()}] Request to ${model}`
      });
      // Keep only last 50 logs
      if (globalStats.stats.logs.length > 50) globalStats.stats.logs.pop();
    }
    return NextResponse.json({ ok: true });
  }

  if (action === 'get') {
    const password = searchParams.get('pwd');
    if (password !== '1w2q3r4e5tr') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    return NextResponse.json({
      onlineUsers: globalStats.stats.activeUsers.size,
      apiUsage: globalStats.stats.apiUsage,
      logs: globalStats.stats.logs
    });
  }

  return NextResponse.json({ error: 'Invalid action' }, { status: 400 });
}
