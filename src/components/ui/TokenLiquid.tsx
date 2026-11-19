'use client';

import { useEffect, useState, useRef, useCallback } from 'react';
import { getThreads, getEvilThreads } from '@/lib/chatStore';

const LS_KEY_LOCAL = 'mody-token-usage-local';

function getTodayKey() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
}

function loadUsage(key: string): number {
  if (typeof window === 'undefined') return 0;
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return 0;
    const parsed = JSON.parse(raw);
    if (parsed.day !== getTodayKey()) return 0;
    return parsed.value || 0;
  } catch { return 0; }
}

function saveUsage(key: string, value: number) {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(key, JSON.stringify({ day: getTodayKey(), value }));
  } catch {}
}

// ========== CANVAS WATER PHYSICS ==========
interface Bubble {
  x: number; y: number; r: number; speed: number;
  wobble: number; wobbleSpeed: number; opacity: number;
}
interface Drop {
  x: number; y: number; vy: number; r: number; opacity: number;
}
interface Ripple {
  x: number; amplitude: number; decay: number; time: number;
}

class WaterSim {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  w: number;
  h: number;
  waterLevel: number;
  targetLevel: number;
  bubbles: Bubble[];
  drops: Drop[];
  ripples: Ripple[];
  time: number;
  colorTop: string;
  colorMid: string;
  colorBot: string;
  glowColor: string;
  animId: number | null;

  constructor(canvas: HTMLCanvasElement, cT: string, cM: string, cB: string, glow: string) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d')!;
    this.w = 0; this.h = 0;
    this.waterLevel = 0; this.targetLevel = 0;
    this.bubbles = []; this.drops = []; this.ripples = [];
    this.time = 0;
    this.colorTop = cT; this.colorMid = cM; this.colorBot = cB; this.glowColor = glow;
    this.animId = null;
    for (let i = 0; i < 5; i++) this.spawnBubble();
  }

  spawnBubble() {
    this.bubbles.push({
      x: 4 + Math.random() * Math.max(1, this.w - 8),
      y: this.h + 5,
      r: 1 + Math.random() * 2.5,
      speed: 0.3 + Math.random() * 0.5,
      wobble: Math.random() * 6,
      wobbleSpeed: 0.02 + Math.random() * 0.04,
      opacity: 0.3 + Math.random() * 0.5
    });
  }

  pourWater() {
    for (let i = 0; i < 6; i++) {
      this.drops.push({
        x: this.w * 0.25 + Math.random() * this.w * 0.5,
        y: -5 - Math.random() * 12,
        vy: 1.5 + Math.random() * 2,
        r: 1 + Math.random() * 1.5,
        opacity: 0.8
      });
    }
    this.ripples.push({
      x: this.w * 0.3 + Math.random() * this.w * 0.4,
      amplitude: 3 + Math.random() * 2, decay: 0.96, time: 0
    });
    for (let i = 0; i < 3; i++) this.spawnBubble();
  }

  setLevel(pct: number) { this.targetLevel = Math.min(1, Math.max(0.02, pct)); }
  getSurfaceY(): number { return this.h - this.waterLevel * this.h; }

  update() {
    this.time += 0.016;
    this.waterLevel += (this.targetLevel - this.waterLevel) * 0.03;
    const surfY = this.getSurfaceY();

    for (let i = this.bubbles.length - 1; i >= 0; i--) {
      const b = this.bubbles[i];
      b.y -= b.speed; b.wobble += b.wobbleSpeed; b.x += Math.sin(b.wobble) * 0.35;
      if (b.y < surfY + 2) {
        this.ripples.push({ x: b.x, amplitude: 0.6, decay: 0.92, time: 0 });
        this.bubbles.splice(i, 1);
      }
    }
    if (this.bubbles.length < 5 && Math.random() < 0.025) this.spawnBubble();

    for (let i = this.drops.length - 1; i >= 0; i--) {
      const d = this.drops[i];
      d.vy += 0.15; d.y += d.vy;
      if (d.y >= surfY) {
        this.ripples.push({ x: d.x, amplitude: 2 + d.vy * 0.3, decay: 0.95, time: 0 });
        this.drops.splice(i, 1);
      }
    }

    for (let i = this.ripples.length - 1; i >= 0; i--) {
      this.ripples[i].time += 0.08;
      this.ripples[i].amplitude *= this.ripples[i].decay;
      if (this.ripples[i].amplitude < 0.04) this.ripples.splice(i, 1);
    }
  }

  drawGlassPath(ctx: CanvasRenderingContext2D) {
    const w = this.w, h = this.h, rT = 5, rB = 10;
    ctx.beginPath();
    ctx.moveTo(rT, 0); ctx.lineTo(w - rT, 0);
    ctx.quadraticCurveTo(w, 0, w, rT);
    ctx.lineTo(w, h - rB); ctx.quadraticCurveTo(w, h, w - rB, h);
    ctx.lineTo(rB, h); ctx.quadraticCurveTo(0, h, 0, h - rB);
    ctx.lineTo(0, rT); ctx.quadraticCurveTo(0, 0, rT, 0);
    ctx.closePath();
  }

  getWaveY(x: number, baseY: number): number {
    let y = baseY;
    y += Math.sin(x * 0.12 + this.time * 2.5) * 1.5;
    y += Math.sin(x * 0.2 - this.time * 1.8) * 0.8;
    for (const r of this.ripples) {
      const d = Math.abs(x - r.x);
      y += Math.sin(d * 0.3 - r.time * 4) * r.amplitude * Math.exp(-d * 0.04);
    }
    return y;
  }

  draw() {
    const ctx = this.ctx, w = this.w, h = this.h;
    ctx.clearRect(0, 0, w, h);
    const surfY = this.getSurfaceY();

    // Glass background
    const bg = ctx.createLinearGradient(0, 0, w, 0);
    bg.addColorStop(0, 'rgba(255,255,255,0.04)');
    bg.addColorStop(0.5, 'rgba(255,255,255,0.015)');
    bg.addColorStop(1, 'rgba(0,0,0,0.08)');
    ctx.save(); this.drawGlassPath(ctx); ctx.fillStyle = bg; ctx.fill();

    // Clip for water
    this.drawGlassPath(ctx); ctx.clip();

    // Measurement ticks
    ctx.strokeStyle = 'rgba(255,255,255,0.07)'; ctx.lineWidth = 0.5;
    for (const p of [0.25, 0.5, 0.75]) {
      const my = h - p * h;
      ctx.beginPath(); ctx.moveTo(0, my); ctx.lineTo(4, my); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(w - 4, my); ctx.lineTo(w, my); ctx.stroke();
    }

    // Water body
    if (this.waterLevel > 0.005) {
      ctx.beginPath(); ctx.moveTo(0, h); ctx.lineTo(0, surfY);
      for (let x = 0; x <= w; x++) ctx.lineTo(x, this.getWaveY(x, surfY));
      ctx.lineTo(w, h); ctx.closePath();
      const wg = ctx.createLinearGradient(0, surfY, 0, h);
      wg.addColorStop(0, this.colorTop); wg.addColorStop(0.4, this.colorMid); wg.addColorStop(1, this.colorBot);
      ctx.fillStyle = wg; ctx.fill();

      // Caustics
      ctx.globalAlpha = 0.1;
      for (let i = 0; i < 3; i++) {
        const cx = w * 0.3 + Math.sin(this.time * 0.7 + i * 2) * w * 0.25;
        const cy = surfY + (h - surfY) * (0.25 + i * 0.2);
        const cr = 6 + Math.sin(this.time + i) * 3;
        const cg = ctx.createRadialGradient(cx, cy, 0, cx, cy, cr);
        cg.addColorStop(0, 'rgba(255,255,255,0.5)'); cg.addColorStop(1, 'transparent');
        ctx.fillStyle = cg; ctx.fillRect(0, surfY, w, h - surfY);
      }
      ctx.globalAlpha = 1;

      // Surface line
      ctx.strokeStyle = 'rgba(255,255,255,0.3)'; ctx.lineWidth = 1.2;
      ctx.beginPath();
      for (let x = 0; x <= w; x++) {
        const y = this.getWaveY(x, surfY);
        x === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
      }
      ctx.stroke();

      // Bubbles
      for (const b of this.bubbles) {
        if (b.y > surfY && b.y < h) {
          ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(255,255,255,${b.opacity * 0.25})`; ctx.fill();
          ctx.strokeStyle = `rgba(255,255,255,${b.opacity * 0.5})`; ctx.lineWidth = 0.4; ctx.stroke();
          ctx.beginPath(); ctx.arc(b.x - b.r * 0.3, b.y - b.r * 0.3, b.r * 0.3, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(255,255,255,${b.opacity * 0.7})`; ctx.fill();
        }
      }
    }

    // Drops
    for (const d of this.drops) {
      ctx.beginPath(); ctx.ellipse(d.x, d.y, d.r * 0.7, d.r * 1.3, 0, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(180,220,255,${d.opacity})`; ctx.fill();
    }

    ctx.restore();

    // Glass edges
    const lh = ctx.createLinearGradient(0, 0, 5, 0);
    lh.addColorStop(0, 'rgba(255,255,255,0.12)'); lh.addColorStop(1, 'transparent');
    ctx.fillStyle = lh; ctx.fillRect(1, 2, 4, h - 4);
    const rs = ctx.createLinearGradient(w - 5, 0, w, 0);
    rs.addColorStop(0, 'transparent'); rs.addColorStop(1, 'rgba(0,0,0,0.15)');
    ctx.fillStyle = rs; ctx.fillRect(w - 4, 2, 4, h - 4);
    ctx.fillStyle = 'rgba(255,255,255,0.1)'; ctx.fillRect(2, 0, w - 4, 1.5);

    // Glass outline
    ctx.strokeStyle = 'rgba(255,255,255,0.07)'; ctx.lineWidth = 1;
    this.drawGlassPath(ctx); ctx.stroke();
  }

  tick() { this.update(); this.draw(); this.animId = requestAnimationFrame(() => this.tick()); }
  start() { if (!this.animId) this.tick(); }
  stop() { if (this.animId) { cancelAnimationFrame(this.animId); this.animId = null; } }
}

// ========== REACT COMPONENTS ==========
function WaterGlass({ label, value, max, colorTop, colorMid, colorBot, glowColor, textColor }: {
  label: string; value: number; max: number;
  colorTop: string; colorMid: string; colorBot: string; glowColor: string; textColor: string;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const simRef = useRef<WaterSim | null>(null);
  const prevRef = useRef(0);

  useEffect(() => {
    const c = canvasRef.current;
    if (!c) return;
    const dpr = window.devicePixelRatio || 1;
    const rect = c.getBoundingClientRect();
    c.width = rect.width * dpr; c.height = rect.height * dpr;
    c.getContext('2d')!.scale(dpr, dpr);
    const sim = new WaterSim(c, colorTop, colorMid, colorBot, glowColor);
    sim.w = rect.width; sim.h = rect.height;
    simRef.current = sim;
    sim.start();
    return () => sim.stop();
  }, [colorTop, colorMid, colorBot, glowColor]);

  useEffect(() => {
    const sim = simRef.current;
    if (!sim) return;
    sim.setLevel(Math.min(1, Math.max(0, value / max)));
    if (value > prevRef.current + 5) sim.pourWater();
    prevRef.current = value;
  }, [value, max]);

  return (
    <div className="flex flex-col items-center gap-1.5 flex-1 min-w-0">
      <span className="font-mono-heading text-[9px] uppercase text-[var(--text-muted)] tracking-widest font-bold">{label}</span>
      <canvas ref={canvasRef} className="h-16 w-9 sm:h-[120px] sm:w-[48px]" style={{ imageRendering: 'auto' }} />
      <div className="flex flex-col items-center leading-none">
        <span className={`font-mono-code text-[11px] font-bold ${textColor}`}>{value.toLocaleString()}</span>
        <span className="text-[7px] text-[var(--text-muted)] font-mono-code uppercase tracking-wider">tokens</span>
      </div>
    </div>
  );
}

export default function TokenLiquid() {
  const [localTokens, setLocalTokens] = useState(0);
  const [globalTokens, setGlobalTokens] = useState(0);

  const DAILY_MAX_LOCAL = 10000;
  const DAILY_MAX_GLOBAL = 500000;

  // LOCAL: real usage from chat history
  useEffect(() => {
    const calc = () => {
      try {
        const threads = getThreads();
        const evilThreads = getEvilThreads();
        const sod = new Date(); sod.setHours(0, 0, 0, 0);
        const ts = sod.getTime();
        let used = 0;
        [...threads, ...evilThreads].forEach(t => {
          t.messages.forEach(m => {
            if (m.timestamp >= ts) used += Math.max(8, Math.ceil(m.content.length / 4));
          });
        });
        saveUsage(LS_KEY_LOCAL, used);
        setLocalTokens(used);
      } catch {}
    };
    setLocalTokens(loadUsage(LS_KEY_LOCAL));
    calc();
    const int = setInterval(calc, 3000);
    return () => clearInterval(int);
  }, []);

  // GLOBAL: poll real server endpoint
  useEffect(() => {
    const poll = async () => {
      try {
        const res = await fetch('/api/usage');
        if (res.ok) {
          const data = await res.json();
          setGlobalTokens(data.tokens || 0);
        }
      } catch {}
    };
    poll();
    const int = setInterval(poll, 5000);
    return () => clearInterval(int);
  }, []);

  return (
    <div className="w-full flex gap-4 justify-center relative z-10 px-1 cursor-default mb-1">
      <WaterGlass
        label="YOU" value={localTokens} max={DAILY_MAX_LOCAL}
        colorTop="rgba(192,132,252,0.7)" colorMid="rgba(147,51,234,0.8)"
        colorBot="rgba(88,28,135,0.9)" glowColor="rgba(168,85,247,0.5)" textColor="text-purple-400"
      />
      <WaterGlass
        label="GLOBAL" value={globalTokens} max={DAILY_MAX_GLOBAL}
        colorTop="rgba(56,189,248,0.7)" colorMid="rgba(14,165,233,0.8)"
        colorBot="rgba(3,105,161,0.9)" glowColor="rgba(56,189,248,0.5)" textColor="text-sky-400"
      />
    </div>
  );
}
