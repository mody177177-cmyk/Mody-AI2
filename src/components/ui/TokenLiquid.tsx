'use client';

import { motion } from 'framer-motion';
import { useEffect, useState } from 'react';
import { getThreads, getEvilThreads } from '@/lib/chatStore';

export default function TokenLiquid() {
  const [globalTokens, setGlobalTokens] = useState(0);
  const [localTokens, setLocalTokens] = useState(0);
  const [bubbles, setBubbles] = useState<Array<{ id: number; left: string; size: number; duration: number; delay: number }>>([]);

  const DAILY_MAX_GLOBAL = 2000000;
  const DAILY_MAX_LOCAL = 5000; // Typical personal daily limit for visual scaling

  useEffect(() => {
    // Global usage from 00:00
    const now = new Date();
    const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const secondsPassed = (now.getTime() - startOfDay.getTime()) / 1000;
    setGlobalTokens(Math.floor(secondsPassed * 18)); // ~18 tokens per sec globally

    const interval = setInterval(() => {
      setGlobalTokens(prev => prev + Math.floor(Math.random() * 25));
    }, 800);

    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    // Real local usage from 00:00 based on actual chat history
    const updateLocal = () => {
      try {
        const threads = getThreads();
        const evilThreads = getEvilThreads();
        let usedToday = 0;
        const startOfDay = new Date();
        startOfDay.setHours(0, 0, 0, 0);
        
        const allThreads = [...threads, ...evilThreads];
        allThreads.forEach(t => {
          t.messages.forEach(m => {
            if (m.timestamp > startOfDay.getTime()) {
              // rough estimate: 4 chars = 1 token
              usedToday += Math.max(10, Math.ceil(m.content.length / 4)); 
            }
          });
        });
        setLocalTokens(usedToday);
      } catch(e) {}
    };
    
    updateLocal();
    // Check every few seconds in case they send a new message
    const int = setInterval(updateLocal, 5000);
    return () => clearInterval(int);
  }, []);

  useEffect(() => {
    const newBubbles = Array.from({ length: 20 }).map((_, i) => ({
      id: i,
      left: `${Math.random() * 100}%`,
      size: Math.random() * 4 + 2,
      duration: Math.random() * 2 + 1,
      delay: Math.random() * 2
    }));
    setBubbles(newBubbles);
  }, []);

  const renderVerticalTank = (
    title: string,
    value: string,
    percentage: number,
    colorTop: string,
    colorBottom: string,
    glow: string,
    textColor: string
  ) => {
    // visually ensure the tank is never completely empty if value is 0, just a tiny bit for aesthetics
    const safePercent = Math.min(100, Math.max(5, percentage));
    
    return (
      <div className="flex flex-col items-center gap-2 w-full">
        <span className="font-mono-heading text-[10px] uppercase text-[var(--text-muted)] tracking-widest font-bold whitespace-nowrap">
          {title}
        </span>
        
        <div 
          className="relative w-12 h-32 rounded-b-3xl rounded-t-sm bg-black/60 shadow-2xl overflow-hidden"
          style={{
            boxShadow: 'inset 0 4px 15px rgba(0,0,0,0.8), inset 0 0 0 1px rgba(255,255,255,0.05), 0 5px 15px rgba(0,0,0,0.3)',
            backdropFilter: 'blur(10px)'
          }}
        >
          {/* Glass reflections */}
          <div className="absolute top-0 left-0 right-0 h-1/3 bg-gradient-to-b from-white/20 to-transparent pointer-events-none z-30" />
          <div className="absolute bottom-0 left-0 right-0 h-1/4 bg-gradient-to-t from-black/60 to-transparent pointer-events-none z-30 rounded-b-3xl" />
          <div className="absolute top-0 bottom-0 left-1 w-[2px] bg-white/10 blur-[1px] pointer-events-none z-30" />
          <div className="absolute top-0 bottom-0 right-1 w-[2px] bg-black/20 blur-[1px] pointer-events-none z-30" />
          
          {/* The Liquid Container */}
          <motion.div 
            className="absolute bottom-0 left-0 right-0 overflow-hidden z-10 rounded-b-3xl"
            initial={{ height: 0 }}
            animate={{ height: `${safePercent}%` }}
            transition={{ type: 'spring', stiffness: 20, damping: 10 }}
            style={{
              background: `linear-gradient(180deg, ${colorTop} 0%, ${colorBottom} 100%)`,
              boxShadow: `inset 0 5px 15px rgba(0,0,0,0.3), 0 -5px 20px ${glow}`,
              borderTop: '1px solid rgba(255,255,255,0.4)'
            }}
          >
            {/* Bubbles */}
            {bubbles.map(b => (
              <motion.div
                key={b.id}
                className="absolute rounded-full bg-white/40 shadow-[0_0_5px_rgba(255,255,255,0.8)]"
                style={{ left: b.left, width: b.size, height: b.size, bottom: -10 }}
                animate={{ y: [-10, -100], x: ['-10%', '10%', '-5%', '5%'], opacity: [0, 1, 0] }}
                transition={{
                  y: { duration: b.duration, repeat: Infinity, ease: 'linear', delay: b.delay },
                  x: { duration: b.duration, repeat: Infinity, ease: 'easeInOut', delay: b.delay },
                  opacity: { duration: b.duration, repeat: Infinity, ease: 'easeInOut', delay: b.delay }
                }}
              />
            ))}
            
            {/* Surface highlight wave */}
            <motion.div 
              className="absolute -top-1 left-0 right-0 h-3 bg-gradient-to-b from-white/40 to-transparent blur-[1px]"
              animate={{ opacity: [0.3, 0.7, 0.3] }}
              transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
            />
          </motion.div>
          
          {/* Empty tank grid background (gives it a sci-fi look) */}
          <div className="absolute inset-0 pointer-events-none z-0 opacity-20" style={{ backgroundImage: 'linear-gradient(rgba(255,255,255,0.2) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.2) 1px, transparent 1px)', backgroundSize: '6px 6px' }} />
        </div>
        
        <span className={`font-mono-code text-[10px] font-bold ${textColor} drop-shadow-md`}>
          {value} <span className="text-[8px] text-[var(--text-muted)] font-normal uppercase">tkns</span>
        </span>
      </div>
    );
  };

  return (
    <div className="w-full flex gap-6 justify-center relative z-10 px-2 cursor-default mb-2">
      {renderVerticalTank(
        'YOU',
        localTokens.toLocaleString(),
        (localTokens / DAILY_MAX_LOCAL) * 100,
        '#c084fc', // purple top
        '#7e22ce', // purple bottom
        'rgba(168,85,247,0.5)',
        'text-purple-400'
      )}
      
      {renderVerticalTank(
        'GLOBAL',
        globalTokens.toLocaleString(),
        (globalTokens / DAILY_MAX_GLOBAL) * 100,
        '#38bdf8', // cyan top
        '#0369a1', // cyan bottom
        'rgba(56,189,248,0.5)',
        'text-sky-400'
      )}
    </div>
  );
}
