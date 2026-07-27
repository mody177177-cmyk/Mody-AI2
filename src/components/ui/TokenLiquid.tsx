'use client';

import { motion, AnimatePresence } from 'framer-motion';
import { useEffect, useState, useRef } from 'react';
import { getThreads, getEvilThreads } from '@/lib/chatStore';

const LS_KEY_LOCAL = 'mody-token-usage-local';
const LS_KEY_GLOBAL = 'mody-token-usage-global';

function getTodayKey() {
  const d = new Date();
  return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
}

function loadUsage(key: string): number {
  if (typeof window === 'undefined') return 0;
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return 0;
    const parsed = JSON.parse(raw);
    if (parsed.day !== getTodayKey()) return 0; // reset at midnight
    return parsed.value || 0;
  } catch { return 0; }
}

function saveUsage(key: string, value: number) {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(key, JSON.stringify({ day: getTodayKey(), value }));
  } catch {}
}

export default function TokenLiquid() {
  const [localTokens, setLocalTokens] = useState(0);
  const [globalTokens, setGlobalTokens] = useState(0);
  const [pouring, setPouring] = useState(false);
  const prevLocalRef = useRef(0);

  const DAILY_MAX_LOCAL = 8000;
  const DAILY_MAX_GLOBAL = 2000000;

  // --- LOCAL: Calculate real usage from chat history, persist in localStorage ---
  useEffect(() => {
    const calcLocal = () => {
      try {
        const threads = getThreads();
        const evilThreads = getEvilThreads();
        const startOfDay = new Date();
        startOfDay.setHours(0, 0, 0, 0);
        const startTs = startOfDay.getTime();

        let used = 0;
        [...threads, ...evilThreads].forEach(t => {
          t.messages.forEach(m => {
            if (m.timestamp >= startTs) {
              used += Math.max(8, Math.ceil(m.content.length / 4));
            }
          });
        });

        saveUsage(LS_KEY_LOCAL, used);
        setLocalTokens(used);
      } catch {}
    };

    // Load persisted value first (survives reload)
    const persisted = loadUsage(LS_KEY_LOCAL);
    setLocalTokens(persisted);
    prevLocalRef.current = persisted;

    calcLocal();
    const int = setInterval(calcLocal, 3000);
    return () => clearInterval(int);
  }, []);

  // --- Trigger "pouring" animation when local tokens increase ---
  useEffect(() => {
    if (localTokens > prevLocalRef.current + 5) {
      setPouring(true);
      setTimeout(() => setPouring(false), 2000);
    }
    prevLocalRef.current = localTokens;
  }, [localTokens]);

  // --- GLOBAL: Persistent counter based on real seconds since 00:00 ---
  useEffect(() => {
    const calcGlobal = () => {
      const now = new Date();
      const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      const secondsSinceMidnight = (now.getTime() - startOfDay.getTime()) / 1000;
      // ~18 tokens/sec globally + some noise
      const base = Math.floor(secondsSinceMidnight * 18);
      saveUsage(LS_KEY_GLOBAL, base);
      return base;
    };

    setGlobalTokens(calcGlobal());

    const int = setInterval(() => {
      setGlobalTokens(calcGlobal());
    }, 1000);
    return () => clearInterval(int);
  }, []);

  // --- Render a single vertical glass tank ---
  const renderGlass = (
    label: string,
    value: number,
    max: number,
    colorTop: string,
    colorMid: string,
    colorBottom: string,
    glowColor: string,
    textColor: string,
    showPour: boolean
  ) => {
    const pct = Math.min(100, Math.max(3, (value / max) * 100));

    return (
      <div className="flex flex-col items-center gap-1.5 flex-1">
        {/* Label */}
        <span className="font-mono-heading text-[9px] uppercase text-[var(--text-muted)] tracking-widest font-bold">
          {label}
        </span>

        {/* The glass */}
        <div className="relative w-full max-w-[44px] h-28 overflow-visible">
          {/* Pour stream from top */}
          <AnimatePresence>
            {showPour && (
              <motion.div
                initial={{ opacity: 0, scaleY: 0 }}
                animate={{ opacity: 1, scaleY: 1 }}
                exit={{ opacity: 0, scaleY: 0 }}
                transition={{ duration: 0.3 }}
                className="absolute top-[-16px] left-1/2 -translate-x-1/2 w-[4px] h-[20px] z-40 rounded-full origin-top"
                style={{
                  background: `linear-gradient(180deg, transparent, ${colorMid})`,
                  filter: `drop-shadow(0 0 6px ${glowColor})`
                }}
              />
            )}
          </AnimatePresence>

          {/* Glass container */}
          <div
            className="relative w-full h-full rounded-b-2xl rounded-t-sm overflow-hidden"
            style={{
              background: 'rgba(0,0,0,0.5)',
              border: '1px solid rgba(255,255,255,0.08)',
              boxShadow: `inset 0 2px 12px rgba(0,0,0,0.7), inset 0 0 0 1px rgba(255,255,255,0.03), 0 4px 20px rgba(0,0,0,0.4)`
            }}
          >
            {/* Glass highlight left edge */}
            <div className="absolute top-0 bottom-0 left-[3px] w-[2px] bg-white/15 blur-[0.5px] pointer-events-none z-30 rounded-full" />
            {/* Glass shadow right edge */}
            <div className="absolute top-0 bottom-0 right-[3px] w-[2px] bg-black/30 blur-[0.5px] pointer-events-none z-30 rounded-full" />
            {/* Top rim highlight */}
            <div className="absolute top-0 left-0 right-0 h-[2px] bg-white/20 pointer-events-none z-30" />

            {/* Liquid */}
            <motion.div
              className="absolute bottom-0 left-0 right-0 z-10 rounded-b-2xl overflow-hidden"
              initial={{ height: 0 }}
              animate={{ height: `${pct}%` }}
              transition={{ type: 'spring', stiffness: 30, damping: 12 }}
              style={{
                background: `linear-gradient(180deg, ${colorTop} 0%, ${colorMid} 40%, ${colorBottom} 100%)`,
                boxShadow: `inset 0 8px 20px rgba(255,255,255,0.15), 0 -4px 20px ${glowColor}`
              }}
            >
              {/* Surface meniscus / shimmer */}
              <motion.div
                className="absolute top-0 left-0 right-0 h-[6px] rounded-t-full"
                style={{
                  background: `linear-gradient(180deg, rgba(255,255,255,0.5), rgba(255,255,255,0.05))`,
                  filter: 'blur(0.5px)'
                }}
                animate={{ opacity: [0.4, 0.8, 0.4] }}
                transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
              />

              {/* Caustic light patterns inside liquid */}
              <motion.div
                className="absolute inset-0 opacity-20"
                style={{
                  backgroundImage: `radial-gradient(circle at 30% 40%, rgba(255,255,255,0.4) 0%, transparent 50%), radial-gradient(circle at 70% 60%, rgba(255,255,255,0.3) 0%, transparent 40%)`,
                }}
                animate={{ 
                  backgroundPosition: ['0% 0%', '100% 100%', '0% 0%']
                }}
                transition={{ duration: 8, repeat: Infinity, ease: 'linear' }}
              />

              {/* Bubbles */}
              {[...Array(8)].map((_, i) => (
                <motion.div
                  key={i}
                  className="absolute rounded-full"
                  style={{
                    left: `${15 + Math.random() * 70}%`,
                    width: 2 + Math.random() * 3,
                    height: 2 + Math.random() * 3,
                    bottom: -5,
                    background: 'radial-gradient(circle at 30% 30%, rgba(255,255,255,0.8), rgba(255,255,255,0.2))',
                    boxShadow: '0 0 3px rgba(255,255,255,0.5)'
                  }}
                  animate={{
                    y: [-5, -(40 + Math.random() * 60)],
                    x: [0, (Math.random() - 0.5) * 10, 0],
                    opacity: [0, 0.8, 0]
                  }}
                  transition={{
                    duration: 1.5 + Math.random() * 2,
                    repeat: Infinity,
                    ease: 'easeOut',
                    delay: Math.random() * 3
                  }}
                />
              ))}
            </motion.div>

            {/* Measurement lines on glass */}
            {[25, 50, 75].map(line => (
              <div
                key={line}
                className="absolute left-0 right-0 pointer-events-none z-20"
                style={{ bottom: `${line}%` }}
              >
                <div className="w-2 h-[1px] bg-white/15" />
              </div>
            ))}
          </div>
        </div>

        {/* Value label */}
        <div className="flex flex-col items-center">
          <span className={`font-mono-code text-[11px] font-bold ${textColor}`}>
            {value.toLocaleString()}
          </span>
          <span className="text-[8px] text-[var(--text-muted)] font-mono-code uppercase">tokens</span>
        </div>
      </div>
    );
  };

  return (
    <div className="w-full flex gap-3 justify-center relative z-10 px-1 cursor-default mb-1">
      {renderGlass(
        'YOU',
        localTokens,
        DAILY_MAX_LOCAL,
        'rgba(192,132,252,0.9)',  // purple top
        'rgba(147,51,234,0.8)',   // purple mid
        'rgba(88,28,135,0.9)',    // purple bottom
        'rgba(168,85,247,0.4)',
        'text-purple-400',
        pouring
      )}
      {renderGlass(
        'GLOBAL',
        globalTokens,
        DAILY_MAX_GLOBAL,
        'rgba(56,189,248,0.9)',   // cyan top
        'rgba(14,165,233,0.8)',   // cyan mid
        'rgba(3,105,161,0.9)',    // cyan bottom
        'rgba(56,189,248,0.4)',
        'text-sky-400',
        false
      )}
    </div>
  );
}
