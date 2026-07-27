'use client';

import { motion } from 'framer-motion';
import { useEffect, useState } from 'react';

export default function TokenLiquid() {
  const [globalTokens, setGlobalTokens] = useState(0);
  const [bubbles, setBubbles] = useState<Array<{ id: number; left: string; size: number; duration: number; delay: number }>>([]);

  const DAILY_MAX = 2000000; // 2 Million tokens daily capacity

  useEffect(() => {
    // 1. Calculate realistic baseline based on time of day
    const now = new Date();
    const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const secondsPassed = (now.getTime() - startOfDay.getTime()) / 1000;
    // Assume average of ~20 tokens per second globally
    const baseline = Math.floor(secondsPassed * 20);
    setGlobalTokens(baseline);

    // 2. Simulate live active usage jumping up every second
    const interval = setInterval(() => {
      setGlobalTokens(prev => prev + Math.floor(Math.random() * 35));
    }, 800);

    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    const newBubbles = Array.from({ length: 15 }).map((_, i) => ({
      id: i,
      left: `${Math.random() * 100}%`,
      size: Math.random() * 5 + 2,
      duration: Math.random() * 2 + 1,
      delay: Math.random() * 2
    }));
    setBubbles(newBubbles);
  }, []);

  const percentage = Math.min(100, Math.max(5, (globalTokens / DAILY_MAX) * 100));
  
  // Theme colors for global liquid (always a rich cyan/blue for "water")
  const colorTop = '#38bdf8';
  const colorBottom = '#0369a1';
  const shadowGlow = 'rgba(56,189,248,0.5)';

  return (
    <div className="w-full flex flex-col gap-2 relative z-10 px-1 group cursor-default">
      
      {/* Header */}
      <div className="flex justify-between items-end px-1">
        <span className="font-mono-heading text-[9px] uppercase text-[var(--text-muted)] tracking-widest font-bold">
          Global Usage Today
        </span>
        <span className="font-mono-code text-xs font-bold text-sky-400 drop-shadow-md">
          {globalTokens.toLocaleString()} <span className="text-[9px] text-[var(--text-muted)] font-normal uppercase">tkns</span>
        </span>
      </div>

      {/* The 3D Glass Tank (Horizontal) */}
      <div 
        className="relative w-full h-8 rounded-xl bg-black/60 shadow-2xl overflow-hidden"
        style={{
          boxShadow: 'inset 0 4px 15px rgba(0,0,0,0.8), inset 0 0 0 1px rgba(255,255,255,0.05), 0 5px 15px rgba(0,0,0,0.3)',
          backdropFilter: 'blur(10px)'
        }}
      >
        {/* Glass reflection top highlight */}
        <div className="absolute top-0 left-0 right-0 h-1/3 bg-gradient-to-b from-white/20 to-transparent pointer-events-none z-30" />
        {/* Glass reflection bottom shadow */}
        <div className="absolute bottom-0 left-0 right-0 h-1/2 bg-gradient-to-t from-black/60 to-transparent pointer-events-none z-30" />
        
        {/* The Liquid Container */}
        <motion.div 
          className="absolute bottom-0 left-0 top-0 overflow-hidden z-10"
          initial={{ width: 0 }}
          animate={{ width: `${percentage}%` }}
          transition={{ type: 'spring', stiffness: 20, damping: 10 }}
          style={{
            background: `linear-gradient(90deg, ${colorBottom} 0%, ${colorTop} 100%)`,
            boxShadow: `inset -5px 0 15px rgba(0,0,0,0.3), 5px 0 20px ${shadowGlow}`,
            borderRight: '1px solid rgba(255,255,255,0.3)'
          }}
        >
          {/* Bubbles */}
          {bubbles.map(bubble => (
            <motion.div
              key={bubble.id}
              className="absolute rounded-full bg-white/40 shadow-[0_0_5px_rgba(255,255,255,0.8)]"
              style={{
                left: bubble.left,
                width: bubble.size,
                height: bubble.size,
                bottom: -10
              }}
              animate={{
                y: [-10, -40],
                x: ['-5%', '5%', '-2%', '10%'],
                opacity: [0, 1, 0]
              }}
              transition={{
                y: { duration: bubble.duration, repeat: Infinity, ease: 'linear', delay: bubble.delay },
                x: { duration: bubble.duration, repeat: Infinity, ease: 'easeInOut', delay: bubble.delay },
                opacity: { duration: bubble.duration, repeat: Infinity, ease: 'easeInOut', delay: bubble.delay }
              }}
            />
          ))}

          {/* Liquid slosh (subtle horizontal stretch and compress) */}
          <motion.div 
            className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent"
            animate={{ x: ['-100%', '200%'] }}
            transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}
          />
        </motion.div>

        {/* Empty tank grid background (gives it a sci-fi look) */}
        <div className="absolute inset-0 pointer-events-none z-0 opacity-20" style={{ backgroundImage: 'linear-gradient(rgba(255,255,255,0.2) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.2) 1px, transparent 1px)', backgroundSize: '10px 10px' }} />
      </div>
    </div>
  );
}
