'use client';

import { motion } from 'framer-motion';
import { useEffect, useState } from 'react';
import type { UserSettings } from '@/lib/types';

export default function TokenLiquid({ settings }: { settings: UserSettings }) {
  const isUnlimited = settings.unlimitedTokens;
  const maxTokens = Math.max(100, settings.tokensRemaining);
  const remaining = Math.max(0, settings.tokensRemaining);
  const percentage = isUnlimited ? 100 : (remaining / maxTokens) * 100;
  
  // Theme colors based on state
  const colorTop = isUnlimited ? '#c084fc' : remaining < 20 ? '#ef4444' : '#38bdf8';
  const colorBottom = isUnlimited ? '#3b82f6' : remaining < 20 ? '#991b1b' : '#0369a1';
  const shadowGlow = isUnlimited ? 'rgba(168,85,247,0.6)' : remaining < 20 ? 'rgba(239,68,68,0.6)' : 'rgba(56,189,248,0.6)';

  // Generate random bubbles for physics feel
  const [bubbles, setBubbles] = useState<Array<{ id: number; left: string; size: number; duration: number; delay: number }>>([]);

  useEffect(() => {
    const newBubbles = Array.from({ length: 10 }).map((_, i) => ({
      id: i,
      left: `${Math.random() * 100}%`,
      size: Math.random() * 6 + 2,
      duration: Math.random() * 2 + 1.5,
      delay: Math.random() * 2
    }));
    setBubbles(newBubbles);
  }, [percentage]);

  return (
    <div className="w-full flex flex-col gap-2 relative z-10 px-2 group cursor-default">
      
      {/* Header */}
      <div className="flex justify-between items-end px-1">
        <span className="font-mono-heading text-[10px] uppercase text-[var(--text-muted)] tracking-widest font-bold">
          Neural Fluid
        </span>
        <span className={`font-mono-code text-xs font-bold drop-shadow-md ${isUnlimited ? 'text-purple-400' : remaining < 20 ? 'text-red-400' : 'text-sky-400'}`}>
          {isUnlimited ? '∞' : remaining} <span className="text-[10px] text-[var(--text-muted)] font-normal uppercase">ml</span>
        </span>
      </div>

      {/* The 3D Glass Tank (Horizontal) */}
      <div 
        className="relative w-full h-10 rounded-2xl bg-black/60 shadow-2xl overflow-hidden"
        style={{
          boxShadow: 'inset 0 4px 15px rgba(0,0,0,0.8), inset 0 0 0 1px rgba(255,255,255,0.05), 0 5px 15px rgba(0,0,0,0.3)',
          backdropFilter: 'blur(10px)'
        }}
      >
        {/* Glass reflection top highlight */}
        <div className="absolute top-0 left-0 right-0 h-1/3 bg-gradient-to-b from-white/20 to-transparent pointer-events-none z-30" />
        {/* Glass reflection bottom shadow */}
        <div className="absolute bottom-0 left-0 right-0 h-1/2 bg-gradient-to-t from-black/50 to-transparent pointer-events-none z-30" />
        {/* Side reflections */}
        <div className="absolute top-0 bottom-0 left-2 w-1 bg-white/10 blur-[2px] pointer-events-none z-30" />
        <div className="absolute top-0 bottom-0 right-2 w-1 bg-black/20 blur-[2px] pointer-events-none z-30" />
        
        {/* The Liquid Container */}
        <motion.div 
          className="absolute bottom-0 left-0 top-0 overflow-hidden z-10"
          initial={{ width: 0 }}
          animate={{ width: `${percentage}%` }}
          transition={{ type: 'spring', stiffness: 40, damping: 15 }}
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
                y: [-10, -50],
                x: ['-10%', '10%', '-5%', '15%'],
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
            className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent"
            animate={{ x: ['-100%', '200%'] }}
            transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}
          />
        </motion.div>

        {/* Empty tank grid background (gives it a sci-fi look) */}
        <div className="absolute inset-0 pointer-events-none z-0 opacity-20" style={{ backgroundImage: 'linear-gradient(rgba(255,255,255,0.2) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.2) 1px, transparent 1px)', backgroundSize: '10px 10px' }} />
      </div>

    </div>
  );
}
