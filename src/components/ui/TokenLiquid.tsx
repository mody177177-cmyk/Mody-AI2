'use client';

import { motion } from 'framer-motion';
import { useEffect, useState } from 'react';
import type { UserSettings } from '@/lib/types';

export default function TokenLiquid({ settings }: { settings: UserSettings }) {
  const [globalTokens, setGlobalTokens] = useState(0);
  const [bubbles, setBubbles] = useState<Array<{ id: number; left: string; size: number; duration: number; delay: number }>>([]);

  const DAILY_MAX = 2000000;

  useEffect(() => {
    const now = new Date();
    const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const secondsPassed = (now.getTime() - startOfDay.getTime()) / 1000;
    setGlobalTokens(Math.floor(secondsPassed * 20));

    const interval = setInterval(() => {
      setGlobalTokens(prev => prev + Math.floor(Math.random() * 35));
    }, 800);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    const newBubbles = Array.from({ length: 12 }).map((_, i) => ({
      id: i,
      left: `${Math.random() * 100}%`,
      size: Math.random() * 5 + 2,
      duration: Math.random() * 2 + 1,
      delay: Math.random() * 2
    }));
    setBubbles(newBubbles);
  }, []);

  // Local calculation
  const isUnlimited = settings.unlimitedTokens;
  const localRemaining = Math.max(0, settings.tokensRemaining);
  const localPercentage = isUnlimited ? 100 : (localRemaining / Math.max(100, settings.tokensRemaining)) * 100;
  
  const renderTank = (
    title: string, 
    value: string, 
    suffix: string, 
    percentage: number, 
    colorTop: string, 
    colorBottom: string, 
    shadowGlow: string, 
    textColor: string
  ) => (
    <div className="w-full flex flex-col gap-1.5">
      <div className="flex justify-between items-end px-1">
        <span className="font-mono-heading text-[9px] uppercase text-[var(--text-muted)] tracking-widest font-bold">
          {title}
        </span>
        <span className={`font-mono-code text-xs font-bold ${textColor} drop-shadow-md`}>
          {value} <span className="text-[9px] text-[var(--text-muted)] font-normal uppercase">{suffix}</span>
        </span>
      </div>

      <div 
        className="relative w-full h-8 rounded-xl bg-black/60 shadow-2xl overflow-hidden"
        style={{
          boxShadow: 'inset 0 4px 15px rgba(0,0,0,0.8), inset 0 0 0 1px rgba(255,255,255,0.05), 0 5px 15px rgba(0,0,0,0.3)',
          backdropFilter: 'blur(10px)'
        }}
      >
        <div className="absolute top-0 left-0 right-0 h-1/3 bg-gradient-to-b from-white/20 to-transparent pointer-events-none z-30" />
        <div className="absolute bottom-0 left-0 right-0 h-1/2 bg-gradient-to-t from-black/60 to-transparent pointer-events-none z-30" />
        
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
          {bubbles.map(bubble => (
            <motion.div
              key={bubble.id}
              className="absolute rounded-full bg-white/40 shadow-[0_0_5px_rgba(255,255,255,0.8)]"
              style={{ left: bubble.left, width: bubble.size, height: bubble.size, bottom: -10 }}
              animate={{ y: [-10, -40], x: ['-5%', '5%', '-2%', '10%'], opacity: [0, 1, 0] }}
              transition={{
                y: { duration: bubble.duration, repeat: Infinity, ease: 'linear', delay: bubble.delay },
                x: { duration: bubble.duration, repeat: Infinity, ease: 'easeInOut', delay: bubble.delay },
                opacity: { duration: bubble.duration, repeat: Infinity, ease: 'easeInOut', delay: bubble.delay }
              }}
            />
          ))}
          <motion.div 
            className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent"
            animate={{ x: ['-100%', '200%'] }}
            transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}
          />
        </motion.div>
        <div className="absolute inset-0 pointer-events-none z-0 opacity-20" style={{ backgroundImage: 'linear-gradient(rgba(255,255,255,0.2) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.2) 1px, transparent 1px)', backgroundSize: '10px 10px' }} />
      </div>
    </div>
  );

  return (
    <div className="w-full flex flex-col gap-4 relative z-10 group cursor-default">
      {renderTank(
        'Your Tokens',
        isUnlimited ? '∞' : localRemaining.toString(),
        isUnlimited ? 'ml' : 'tkns',
        localPercentage,
        isUnlimited ? '#c084fc' : localRemaining < 20 ? '#ef4444' : '#38bdf8',
        isUnlimited ? '#3b82f6' : localRemaining < 20 ? '#991b1b' : '#0369a1',
        isUnlimited ? 'rgba(168,85,247,0.5)' : localRemaining < 20 ? 'rgba(239,68,68,0.5)' : 'rgba(56,189,248,0.5)',
        isUnlimited ? 'text-purple-400' : localRemaining < 20 ? 'text-red-400' : 'text-sky-400'
      )}
      
      {renderTank(
        'Global Usage',
        globalTokens.toLocaleString(),
        'tkns',
        Math.min(100, Math.max(5, (globalTokens / DAILY_MAX) * 100)),
        '#38bdf8',
        '#0369a1',
        'rgba(56,189,248,0.5)',
        'text-sky-400'
      )}
    </div>
  );
}
