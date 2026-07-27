import { NextRequest, NextResponse } from 'next/server';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

// In-memory counter — persists across warm Vercel invocations, resets on cold start
// Each entry: { day: "YYYY-MM-DD", tokens: number }
let globalUsage = { day: '', tokens: 0 };

function getTodayStr() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
}

function ensureToday() {
  const today = getTodayStr();
  if (globalUsage.day !== today) {
    globalUsage = { day: today, tokens: 0 };
  }
}

// GET: return current global usage
export async function GET() {
  ensureToday();
  return NextResponse.json({ day: globalUsage.day, tokens: globalUsage.tokens });
}

// POST: increment global usage { tokens: number }
export async function POST(req: NextRequest) {
  ensureToday();
  try {
    const body = await req.json();
    const amount = Math.max(0, Math.min(50000, Number(body.tokens) || 0));
    globalUsage.tokens += amount;
    return NextResponse.json({ day: globalUsage.day, tokens: globalUsage.tokens });
  } catch {
    return NextResponse.json({ error: 'bad request' }, { status: 400 });
  }
}
