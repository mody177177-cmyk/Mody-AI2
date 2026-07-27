'use client';

import { useEffect, useState, useRef, useCallback } from 'react';
import { getThreads, getEvilThreads } from '@/lib/chatStore';

const LS_KEY_LOCAL = 'mody-token-usage-local';
const LS_KEY_GLOBAL = 'mody-token-usage-global';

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

// ========== PHYSICS WATER SIMULATION ==========
interface Bubble {
  x: number;
  y: number;
  r: number;
  speed: number;
  wobble: number;
  wobbleSpeed: number;
  opacity: number;
}

interface Drop {
  x: number;
  y: number;
  vy: number;
  r: number;
  opacity: number;
}

interface Ripple {
  x: number;
  amplitude: number;
  decay: number;
  time: number;
}

class WaterSim {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  w: number;
  h: number;
  waterLevel: number; // 0-1 how full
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

  constructor(canvas: HTMLCanvasElement, colorTop: string, colorMid: string, colorBot: string, glowColor: string) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d')!;
    this.w = canvas.width;
    this.h = canvas.height;
    this.waterLevel = 0;
    this.targetLevel = 0;
    this.bubbles = [];
    this.drops = [];
    this.ripples = [];
    this.time = 0;
    this.colorTop = colorTop;
    this.colorMid = colorMid;
    this.colorBot = colorBot;
    this.glowColor = glowColor;
    this.animId = null;

    // Spawn initial bubbles
    for (let i = 0; i < 6; i++) {
      this.spawnBubble();
    }
  }

  spawnBubble() {
    this.bubbles.push({
      x: 4 + Math.random() * (this.w - 8),
      y: this.h + 5,
      r: 1 + Math.random() * 2.5,
      speed: 0.3 + Math.random() * 0.6,
      wobble: 0,
      wobbleSpeed: 0.02 + Math.random() * 0.04,
      opacity: 0.3 + Math.random() * 0.5
    });
  }

  pourWater() {
    // Spawn drops from above
    for (let i = 0; i < 8; i++) {
      this.drops.push({
        x: this.w * 0.3 + Math.random() * this.w * 0.4,
        y: -5 - Math.random() * 15,
        vy: 1.5 + Math.random() * 2,
        r: 1 + Math.random() * 2,
        opacity: 0.8
      });
    }
    // Add ripple
    this.ripples.push({
      x: this.w * 0.3 + Math.random() * this.w * 0.4,
      amplitude: 3 + Math.random() * 2,
      decay: 0.97,
      time: 0
    });
    // Extra bubbles
    for (let i = 0; i < 4; i++) this.spawnBubble();
  }

  setLevel(pct: number) {
    this.targetLevel = Math.min(1, Math.max(0.02, pct));
  }

  getSurfaceY(): number {
    return this.h - this.waterLevel * this.h;
  }

  update() {
    this.time += 0.016;

    // Smooth water level approach
    const diff = this.targetLevel - this.waterLevel;
    this.waterLevel += diff * 0.03;

    // Update bubbles
    const surfaceY = this.getSurfaceY();
    for (let i = this.bubbles.length - 1; i >= 0; i--) {
      const b = this.bubbles[i];
      b.y -= b.speed;
      b.wobble += b.wobbleSpeed;
      b.x += Math.sin(b.wobble) * 0.4;

      // Pop at surface
      if (b.y < surfaceY + 2) {
        this.bubbles.splice(i, 1);
        // Tiny ripple from bubble pop
        this.ripples.push({ x: b.x, amplitude: 0.8, decay: 0.93, time: 0 });
      }
    }

    // Respawn bubbles
    if (this.bubbles.length < 6 && Math.random() < 0.03) {
      this.spawnBubble();
    }

    // Update drops
    for (let i = this.drops.length - 1; i >= 0; i--) {
      const d = this.drops[i];
      d.vy += 0.15; // gravity
      d.y += d.vy;
      if (d.y >= surfaceY) {
        // Splash ripple
        this.ripples.push({ x: d.x, amplitude: 2 + d.vy * 0.3, decay: 0.95, time: 0 });
        this.drops.splice(i, 1);
      }
    }

    // Update ripples
    for (let i = this.ripples.length - 1; i >= 0; i--) {
      const r = this.ripples[i];
      r.time += 0.08;
      r.amplitude *= r.decay;
      if (r.amplitude < 0.05) this.ripples.splice(i, 1);
    }
  }

  draw() {
    const ctx = this.ctx;
    const w = this.w;
    const h = this.h;
    ctx.clearRect(0, 0, w, h);

    const surfaceBaseY = this.getSurfaceY();
    const dpr = window.devicePixelRatio || 1;

    // --- Draw glass container ---
    // Glass background
    const glassBg = ctx.createLinearGradient(0, 0, w, 0);
    glassBg.addColorStop(0, 'rgba(255,255,255,0.04)');
    glassBg.addColorStop(0.15, 'rgba(255,255,255,0.02)');
    glassBg.addColorStop(0.85, 'rgba(255,255,255,0.01)');
    glassBg.addColorStop(1, 'rgba(0,0,0,0.1)');

    // Rounded rect for glass
    const radius = 6;
    const radiusBottom = 12;
    ctx.beginPath();
    ctx.moveTo(radius, 0);
    ctx.lineTo(w - radius, 0);
    ctx.quadraticCurveTo(w, 0, w, radius);
    ctx.lineTo(w, h - radiusBottom);
    ctx.quadraticCurveTo(w, h, w - radiusBottom, h);
    ctx.lineTo(radiusBottom, h);
    ctx.quadraticCurveTo(0, h, 0, h - radiusBottom);
    ctx.lineTo(0, radius);
    ctx.quadraticCurveTo(0, 0, radius, 0);
    ctx.closePath();
    ctx.fillStyle = glassBg;
    ctx.fill();

    // Clip to glass shape for water
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(radius, 0);
    ctx.lineTo(w - radius, 0);
    ctx.quadraticCurveTo(w, 0, w, radius);
    ctx.lineTo(w, h - radiusBottom);
    ctx.quadraticCurveTo(w, h, w - radiusBottom, h);
    ctx.lineTo(radiusBottom, h);
    ctx.quadraticCurveTo(0, h, 0, h - radiusBottom);
    ctx.lineTo(0, radius);
    ctx.quadraticCurveTo(0, 0, radius, 0);
    ctx.closePath();
    ctx.clip();

    // --- Measurement lines (behind water) ---
    ctx.strokeStyle = 'rgba(255,255,255,0.08)';
    ctx.lineWidth = 0.5;
    for (let pct = 0.25; pct <= 0.75; pct += 0.25) {
      const my = h - pct * h;
      ctx.beginPath();
      ctx.moveTo(0, my);
      ctx.lineTo(5, my);
      ctx.stroke();
    }

    // --- Draw water body ---
    if (this.waterLevel > 0.005) {
      // Water surface path with waves
      ctx.beginPath();
      ctx.moveTo(0, h);
      ctx.lineTo(0, surfaceBaseY);

      // Draw wavy surface
      for (let x = 0; x <= w; x += 1) {
        let y = surfaceBaseY;
        // Base waves (2 overlapping sine waves)
        y += Math.sin(x * 0.12 + this.time * 2.5) * 1.5;
        y += Math.sin(x * 0.2 - this.time * 1.8) * 0.8;
        // Ripple disturbances
        for (const r of this.ripples) {
          const dist = Math.abs(x - r.x);
          y += Math.sin(dist * 0.3 - r.time * 4) * r.amplitude * Math.exp(-dist * 0.04);
        }
        ctx.lineTo(x, y);
      }
      ctx.lineTo(w, h);
      ctx.closePath();

      // Water gradient
      const waterGrad = ctx.createLinearGradient(0, surfaceBaseY, 0, h);
      waterGrad.addColorStop(0, this.colorTop);
      waterGrad.addColorStop(0.4, this.colorMid);
      waterGrad.addColorStop(1, this.colorBot);
      ctx.fillStyle = waterGrad;
      ctx.fill();

      // --- Subsurface light caustics ---
      ctx.globalAlpha = 0.12;
      for (let i = 0; i < 3; i++) {
        const cx = (w * 0.3 + Math.sin(this.time * 0.7 + i * 2) * w * 0.3);
        const cy = surfaceBaseY + (h - surfaceBaseY) * (0.3 + i * 0.2);
        const cr = 8 + Math.sin(this.time + i) * 3;
        const caustic = ctx.createRadialGradient(cx, cy, 0, cx, cy, cr);
        caustic.addColorStop(0, 'rgba(255,255,255,0.6)');
        caustic.addColorStop(1, 'transparent');
        ctx.fillStyle = caustic;
        ctx.fillRect(0, surfaceBaseY, w, h - surfaceBaseY);
      }
      ctx.globalAlpha = 1;

      // --- Surface highlight (meniscus) ---
      ctx.strokeStyle = 'rgba(255,255,255,0.35)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      for (let x = 0; x <= w; x += 1) {
        let y = surfaceBaseY;
        y += Math.sin(x * 0.12 + this.time * 2.5) * 1.5;
        y += Math.sin(x * 0.2 - this.time * 1.8) * 0.8;
        for (const r of this.ripples) {
          const dist = Math.abs(x - r.x);
          y += Math.sin(dist * 0.3 - r.time * 4) * r.amplitude * Math.exp(-dist * 0.04);
        }
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();

      // --- Draw bubbles ---
      for (const b of this.bubbles) {
        if (b.y > surfaceBaseY && b.y < h) {
          // Bubble body
          ctx.beginPath();
          ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(255,255,255,${b.opacity * 0.3})`;
          ctx.fill();
          ctx.strokeStyle = `rgba(255,255,255,${b.opacity * 0.6})`;
          ctx.lineWidth = 0.5;
          ctx.stroke();

          // Bubble highlight
          ctx.beginPath();
          ctx.arc(b.x - b.r * 0.3, b.y - b.r * 0.3, b.r * 0.35, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(255,255,255,${b.opacity * 0.8})`;
          ctx.fill();
        }
      }
    }

    // --- Draw drops (falling from above) ---
    for (const d of this.drops) {
      ctx.beginPath();
      // Teardrop shape
      ctx.ellipse(d.x, d.y, d.r * 0.7, d.r * 1.3, 0, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(180,220,255,${d.opacity})`;
      ctx.fill();
      // Drop highlight
      ctx.beginPath();
      ctx.arc(d.x - d.r * 0.2, d.y - d.r * 0.4, d.r * 0.3, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(255,255,255,${d.opacity * 0.8})`;
      ctx.fill();
    }

    ctx.restore(); // end clip

    // --- Glass edge highlights (on top of everything) ---
    // Left edge highlight
    const leftHighlight = ctx.createLinearGradient(0, 0, 6, 0);
    leftHighlight.addColorStop(0, 'rgba(255,255,255,0.15)');
    leftHighlight.addColorStop(1, 'transparent');
    ctx.fillStyle = leftHighlight;
    ctx.fillRect(1, 2, 5, h - 4);

    // Right edge shadow
    const rightShadow = ctx.createLinearGradient(w - 6, 0, w, 0);
    rightShadow.addColorStop(0, 'transparent');
    rightShadow.addColorStop(1, 'rgba(0,0,0,0.2)');
    ctx.fillStyle = rightShadow;
    ctx.fillRect(w - 5, 2, 5, h - 4);

    // Top rim
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    ctx.fillRect(2, 0, w - 4, 1.5);

    // Bottom glass glow
    if (this.waterLevel > 0.1) {
      ctx.shadowColor = this.glowColor;
      ctx.shadowBlur = 15;
      ctx.fillStyle = 'transparent';
      ctx.fillRect(0, h - 2, w, 2);
      ctx.shadowBlur = 0;
    }

    // Glass outline
    ctx.strokeStyle = 'rgba(255,255,255,0.08)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(radius, 0);
    ctx.lineTo(w - radius, 0);
    ctx.quadraticCurveTo(w, 0, w, radius);
    ctx.lineTo(w, h - radiusBottom);
    ctx.quadraticCurveTo(w, h, w - radiusBottom, h);
    ctx.lineTo(radiusBottom, h);
    ctx.quadraticCurveTo(0, h, 0, h - radiusBottom);
    ctx.lineTo(0, radius);
    ctx.quadraticCurveTo(0, 0, radius, 0);
    ctx.closePath();
    ctx.stroke();
  }

  tick() {
    this.update();
    this.draw();
    this.animId = requestAnimationFrame(() => this.tick());
  }

  start() {
    if (!this.animId) this.tick();
  }

  stop() {
    if (this.animId) {
      cancelAnimationFrame(this.animId);
      this.animId = null;
    }
  }
}

// ========== REACT COMPONENT ==========

function WaterGlass({ 
  label, value, max, colorTop, colorMid, colorBot, glowColor, textColor 
}: {
  label: string;
  value: number;
  max: number;
  colorTop: string;
  colorMid: string;
  colorBot: string;
  glowColor: string;
  textColor: string;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const simRef = useRef<WaterSim | null>(null);
  const prevValueRef = useRef(0);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    // HiDPI support
    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;
    canvas.getContext('2d')!.scale(dpr, dpr);
    // Reset logical size for the sim
    const sim = new WaterSim(
      canvas,
      colorTop, colorMid, colorBot, glowColor
    );
    sim.w = rect.width;
    sim.h = rect.height;
    simRef.current = sim;
    sim.start();

    return () => { sim.stop(); };
  }, [colorTop, colorMid, colorBot, glowColor]);

  // Update water level & pour effect
  useEffect(() => {
    const sim = simRef.current;
    if (!sim) return;

    const pct = Math.min(1, Math.max(0, value / max));
    sim.setLevel(pct);

    // If value increased significantly, pour water
    if (value > prevValueRef.current + 10) {
      sim.pourWater();
    }
    prevValueRef.current = value;
  }, [value, max]);

  return (
    <div className="flex flex-col items-center gap-1.5 flex-1 min-w-0">
      <span className="font-mono-heading text-[9px] uppercase text-[var(--text-muted)] tracking-widest font-bold">
        {label}
      </span>
      <canvas
        ref={canvasRef}
        className="w-[48px] h-[120px]"
        style={{ imageRendering: 'auto' }}
      />
      <div className="flex flex-col items-center leading-none">
        <span className={`font-mono-code text-[11px] font-bold ${textColor}`}>
          {value.toLocaleString()}
        </span>
        <span className="text-[7px] text-[var(--text-muted)] font-mono-code uppercase tracking-wider">
          tokens
        </span>
      </div>
    </div>
  );
}

export default function TokenLiquid() {
  const [localTokens, setLocalTokens] = useState(0);
  const [globalTokens, setGlobalTokens] = useState(0);

  const DAILY_MAX_LOCAL = 10000;
  const DAILY_MAX_GLOBAL = 2000000;

  // --- LOCAL: real usage from chat history, persistent ---
  useEffect(() => {
    const calc = () => {
      try {
        const threads = getThreads();
        const evilThreads = getEvilThreads();
        const startOfDay = new Date();
        startOfDay.setHours(0, 0, 0, 0);
        const ts = startOfDay.getTime();
        let used = 0;
        [...threads, ...evilThreads].forEach(t => {
          t.messages.forEach(m => {
            if (m.timestamp >= ts) {
              used += Math.max(8, Math.ceil(m.content.length / 4));
            }
          });
        });
        saveUsage(LS_KEY_LOCAL, used);
        setLocalTokens(used);
      } catch {}
    };

    const persisted = loadUsage(LS_KEY_LOCAL);
    setLocalTokens(persisted);
    calc();
    const int = setInterval(calc, 3000);
    return () => clearInterval(int);
  }, []);

  // --- GLOBAL: persistent, based on real seconds since 00:00 ---
  useEffect(() => {
    const calc = () => {
      const now = new Date();
      const start = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      const sec = (now.getTime() - start.getTime()) / 1000;
      const val = Math.floor(sec * 18);
      saveUsage(LS_KEY_GLOBAL, val);
      return val;
    };
    setGlobalTokens(calc());
    const int = setInterval(() => setGlobalTokens(calc()), 1000);
    return () => clearInterval(int);
  }, []);

  return (
    <div className="w-full flex gap-4 justify-center relative z-10 px-1 cursor-default mb-1">
      <WaterGlass
        label="YOU"
        value={localTokens}
        max={DAILY_MAX_LOCAL}
        colorTop="rgba(192,132,252,0.7)"
        colorMid="rgba(147,51,234,0.8)"
        colorBot="rgba(88,28,135,0.9)"
        glowColor="rgba(168,85,247,0.5)"
        textColor="text-purple-400"
      />
      <WaterGlass
        label="GLOBAL"
        value={globalTokens}
        max={DAILY_MAX_GLOBAL}
        colorTop="rgba(56,189,248,0.7)"
        colorMid="rgba(14,165,233,0.8)"
        colorBot="rgba(3,105,161,0.9)"
        glowColor="rgba(56,189,248,0.5)"
        textColor="text-sky-400"
      />
    </div>
  );
}
