'use client';

import { motion } from 'framer-motion';
import type { UserSettings } from '@/lib/types';
import { Zap } from 'lucide-react';

export default function TokenLiquid({ settings }: { settings: UserSettings }) {
  if (settings.unlimitedTokens) {
    return (
      <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-sky-500/10 border border-sky-500/20 text-sky-400 font-mono-code text-xs">
        <Zap size={14} />
        <span>UNLIMITED</span>
      </div>
    );
  }

  // Assuming max baseline is 100, if user has more, expand the max
  const maxTokens = Math.max(100, settings.tokensRemaining);
  const remaining = Math.max(0, settings.tokensRemaining);
  const percentage = (remaining / maxTokens) * 100;

  // Change color based on how many tokens left
  const colorLow = remaining < 20 ? 'rgba(239,68,68,0.8)' : 'rgba(14,165,233,0.8)';
  const colorHigh = remaining < 20 ? 'rgba(248,113,113,0.4)' : 'rgba(56,189,248,0.4)';

  return (
    <div className="flex items-center gap-3">
      <div className="flex flex-col text-right">
        <span className="font-mono-heading text-[9px] uppercase text-[var(--text-muted)] tracking-wider">Live Tokens</span>
        <span className={`font-mono-code text-xs font-bold ${remaining < 20 ? 'text-red-400' : 'text-sky-400'}`}>
          {remaining}
        </span>
      </div>
      
      <div className="relative w-8 h-8 rounded-full border-2 border-[var(--border)] overflow-hidden shadow-inner bg-[var(--bg-3)]">
        {/* Animated Liquid Wave 1 */}
        <motion.div 
          className="absolute w-[200%] h-[200%] -left-[50%]"
          initial={{ top: '100%' }}
          animate={{ 
            top: `${100 - percentage}%`,
            rotate: [0, 360]
          }}
          transition={{ 
            top: { duration: 1, ease: 'easeInOut' },
            rotate: { duration: 5, repeat: Infinity, ease: 'linear' }
          }}
          style={{
            background: `linear-gradient(180deg, ${colorHigh} 0%, ${colorLow} 100%)`,
            borderRadius: '40% 45% 35% 50%',
            opacity: 0.8
          }}
        />
        {/* Animated Liquid Wave 2 */}
        <motion.div 
          className="absolute w-[200%] h-[200%] -left-[50%]"
          initial={{ top: '100%' }}
          animate={{ 
            top: `${100 - percentage}%`,
            rotate: [360, 0]
          }}
          transition={{ 
            top: { duration: 1, ease: 'easeInOut' },
            rotate: { duration: 7, repeat: Infinity, ease: 'linear' }
          }}
          style={{
            background: `linear-gradient(180deg, ${colorHigh} 0%, ${colorLow} 100%)`,
            borderRadius: '45% 40% 50% 35%',
            opacity: 0.5
          }}
        />
      </div>
    </div>
  );
}
