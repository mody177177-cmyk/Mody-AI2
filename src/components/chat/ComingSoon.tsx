'use client';

import { motion } from 'framer-motion';
import { Image, Video, Code, Sparkles } from 'lucide-react';
import type { Language } from '@/lib/types';
import { t } from '@/lib/i18n';

interface ComingSoonProps {
  module: 'image' | 'video' | 'code' | 'more';
  language: Language;
}

const MODULE_INFO = {
  image: { icon: Image, titleKey: 'imageAi' as const, descKey: 'imageDesc' as const, features: ['Text to Image', 'Image Editing', 'Style Transfer', 'Upscaling'] },
  video: { icon: Video, titleKey: 'videoAi' as const, descKey: 'videoDesc' as const, features: ['Text to Video', 'Video Editing', 'Effects & Filters', 'Animation'] },
  code: { icon: Code, titleKey: 'codeAi' as const, descKey: 'codeDesc' as const, features: ['Code Generation', 'Debugging', 'Refactoring', 'Full App Builder'] },
  more: { icon: Sparkles, titleKey: 'moreTools' as const, descKey: 'moreDesc' as const, features: ['Document AI', 'Voice AI', 'Music AI', 'Translation'] },
};

export default function ComingSoon({ module, language: lang }: ComingSoonProps) {
  const info = MODULE_INFO[module];
  const Icon = info.icon;

  return (
    <div className="flex flex-col items-center justify-center flex-1 px-6 py-12 relative overflow-hidden h-full">
      
      {/* Background Ambience */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden flex items-center justify-center">
        <motion.div 
          animate={{ scale: [1, 1.2, 1], opacity: [0.1, 0.2, 0.1] }}
          transition={{ duration: 8, repeat: Infinity, ease: "easeInOut" }}
          className="w-[500px] h-[500px] rounded-full bg-gradient-to-r from-blue-500/20 to-purple-500/20 blur-[100px]"
        />
      </div>

      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
        className="relative z-10 w-full max-w-xl p-10 rounded-3xl bg-white/[0.02] border border-white/10 backdrop-blur-3xl shadow-2xl text-center"
      >
        <div className="absolute inset-0 bg-gradient-to-b from-white/[0.05] to-transparent rounded-3xl pointer-events-none" />

        <motion.div 
          initial={{ scale: 0.8, rotate: -10 }}
          animate={{ scale: 1, rotate: 0 }}
          transition={{ type: 'spring', delay: 0.2 }}
          className="w-24 h-24 mx-auto mb-8 rounded-3xl flex items-center justify-center relative group"
        >
          <div className="absolute inset-0 bg-gradient-to-br from-white/20 to-white/5 rounded-3xl blur-md opacity-50" />
          <div className="relative w-full h-full bg-black border border-white/20 rounded-3xl flex items-center justify-center shadow-inner overflow-hidden">
            <div className="absolute inset-0 bg-gradient-to-tr from-blue-500/20 to-purple-500/20 opacity-50" />
            <Icon size={40} className="text-white relative z-10 drop-shadow-[0_0_15px_rgba(255,255,255,0.5)]" />
          </div>
        </motion.div>

        <h1 className="text-3xl font-bold text-white mb-4 font-mono-heading tracking-wide">
          {t(info.titleKey, lang)}
        </h1>
        <p className="text-base text-white/50 mb-10 font-mono-code leading-relaxed max-w-md mx-auto">
          {t(info.descKey, lang)}
        </p>

        <div className="grid grid-cols-2 gap-3 mb-10 text-left">
          {info.features.map((feature, i) => (
            <motion.div 
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.3 + (i * 0.1) }}
              key={i} 
              className="px-4 py-3 rounded-xl border border-white/5 bg-white/[0.03] flex items-center gap-3"
            >
              <div className="w-1.5 h-1.5 rounded-full bg-blue-400" />
              <span className="text-xs text-white/70 font-mono-code">{feature}</span>
            </motion.div>
          ))}
        </div>

        <motion.div 
          animate={{ boxShadow: ['0 0 0 0 rgba(255,255,255,0.1)', '0 0 0 10px rgba(255,255,255,0)', '0 0 0 0 rgba(255,255,255,0)'] }}
          transition={{ duration: 2, repeat: Infinity }}
          className="inline-flex items-center gap-3 px-6 py-3 rounded-full bg-white/10 border border-white/20"
        >
          <div className="w-2.5 h-2.5 rounded-full bg-white animate-pulse" />
          <span className="text-sm font-bold text-white font-mono-heading tracking-widest uppercase">
            {t('comingSoon', lang)}
          </span>
        </motion.div>
        
        <p className="mt-6 text-xs text-white/30 font-mono-code">
          {t('comingSoonCook', lang)}
        </p>
      </motion.div>
    </div>
  );
}
