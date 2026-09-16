'use client';

import { motion } from 'framer-motion';
import { Sparkles, Code, Lightbulb, Palette, Zap } from 'lucide-react';
import type { Language } from '@/lib/types';
import { t } from '@/lib/i18n';

interface WelcomeScreenProps {
  onPromptClick: (prompt: string) => void;
  language: Language;
}

export default function WelcomeScreen({ onPromptClick, language: lang }: WelcomeScreenProps) {
  const prompts = [
    { title: t('prompt1Title', lang), sub: t('prompt1Sub', lang), text: t('prompt1Text', lang), icon: Lightbulb },
    { title: t('prompt2Title', lang), sub: t('prompt2Sub', lang), text: t('prompt2Text', lang), icon: Code },
    { title: t('prompt3Title', lang), sub: t('prompt3Sub', lang), text: t('prompt3Text', lang), icon: Palette },
    { title: t('prompt4Title', lang), sub: t('prompt4Sub', lang), text: t('prompt4Text', lang), icon: Sparkles },
  ];

  const container = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: { staggerChildren: 0.1 }
    }
  };

  const itemAnim = {
    hidden: { opacity: 0, y: 20 },
    show: { opacity: 1, y: 0, transition: { type: 'spring' as const, stiffness: 300, damping: 24 } }
  };

  return (
    <div className="flex flex-col items-center justify-center flex-1 px-4 sm:px-6 py-8 sm:py-12 relative overflow-y-auto">
      
      {/* Liquid glass ambient orbs */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden z-0">
        <motion.div 
          animate={{ y: [0, -25, 0], scale: [1, 1.08, 1], opacity: [0.4, 0.7, 0.4] }}
          transition={{ duration: 8, repeat: Infinity, ease: "easeInOut" }}
          className="absolute top-[15%] left-[25%] w-[350px] h-[350px] liquid-morph bg-blue-500/[0.04] blur-[80px]"
        />
        <motion.div 
          animate={{ y: [0, 20, 0], scale: [1, 0.95, 1], opacity: [0.3, 0.6, 0.3] }}
          transition={{ duration: 10, repeat: Infinity, ease: "easeInOut", delay: 1.5 }}
          className="absolute bottom-[15%] right-[20%] w-[300px] h-[300px] liquid-morph bg-violet-500/[0.04] blur-[70px]"
        />
        <motion.div 
          animate={{ x: [-10, 10, -10], opacity: [0.2, 0.5, 0.2] }}
          transition={{ duration: 12, repeat: Infinity, ease: "easeInOut", delay: 3 }}
          className="absolute top-[50%] right-[40%] w-[250px] h-[250px] liquid-morph bg-cyan-400/[0.03] blur-[60px]"
        />
      </div>

      <div className="relative z-10 flex flex-col items-center w-full max-w-4xl">
        <motion.div
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
          className="mb-8 sm:mb-10 flex flex-col items-center"
        >
          <div className="relative group">
            <div className="absolute -inset-1 bg-gradient-to-r from-purple-500/20 via-blue-500/20 to-purple-500/20 rounded-[2rem] blur opacity-30 group-hover:opacity-60 transition duration-1000 group-hover:duration-200" />
            <div className="relative w-20 h-20 sm:w-24 sm:h-24 rounded-[2rem] border border-[var(--border)] flex items-center justify-center overflow-hidden shadow-2xl bg-[var(--bg)]">
              <div className="absolute inset-0 bg-gradient-to-br from-white/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500 z-10 pointer-events-none" />
              <img src="/logo.jpg" alt="MODY Logo" className="w-full h-full object-cover" />
            </div>
          </div>

          <h1 className="mt-8 sm:mt-12 text-3xl sm:text-4xl md:text-5xl font-bold text-center font-mono-heading gradient-text">
            {t('welcomeTitle', lang)}
          </h1>
          <p className="mt-4 text-center text-base md:text-lg font-mono-code text-[var(--text-secondary)] max-w-lg leading-relaxed">
            {t('welcomeSubtitle', lang)}
          </p>

          <a 
            href="https://github.com/mody177177-cmyk/Mody-agent-download/releases/download/v0.2.2/MODY.Agent.Setup.0.2.2.exe"
            className="mt-12 glass-button flex items-center gap-3 px-6 py-3 group"
          >
            <Zap size={16} className="text-[var(--text-muted)] group-hover:text-[var(--text)] transition-colors" />
            <span className="text-sm font-mono-code text-[var(--text-secondary)] group-hover:text-[var(--text)] transition-colors">MODY Agent App</span>
            <span className="text-[10px] px-2 py-0.5 rounded font-mono-heading font-bold bg-[var(--text)] text-[var(--bg)] uppercase tracking-widest">BETA</span>
          </a>
        </motion.div>

        <motion.div 
          variants={container}
          initial="hidden"
          animate="show"
          className="grid grid-cols-1 sm:grid-cols-2 gap-6 w-full"
        >
          {prompts.map((item, idx) => {
            const Icon = item.icon;
            return (
              <motion.button
                key={idx}
                variants={itemAnim}
                whileHover={{ scale: 1.02, y: -2 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => onPromptClick(item.text)}
                className="group relative text-left p-6 rounded-2xl bg-[var(--bg-2)] border border-[var(--border)] hover:border-purple-500/30 hover:shadow-[0_8px_30px_rgba(168,85,247,0.08)] transition-all duration-300 overflow-hidden"
              >
                <div className="absolute inset-0 bg-gradient-to-br from-purple-500/[0.05] to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
                <div className="relative z-10 flex items-start gap-4">
                  <div className="w-10 h-10 rounded-xl bg-[var(--bg-3)] border border-[var(--border)] flex items-center justify-center shrink-0 group-hover:border-purple-500/30 transition-colors duration-300">
                    <Icon size={18} className="text-[var(--text-muted)] group-hover:text-purple-500 transition-colors duration-300" />
                  </div>
                  <div>
                    <h3 className="text-sm md:text-base font-semibold mb-1 font-mono-code text-[var(--text)] transition-colors duration-300">
                      {item.title}
                    </h3>
                    <p className="text-xs md:text-sm font-mono-code text-[var(--text-secondary)] group-hover:text-[var(--text)] transition-colors duration-300 leading-relaxed">
                      {item.sub}
                    </p>
                  </div>
                </div>
              </motion.button>
            );
          })}
        </motion.div>

        <motion.p 
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1 }}
          className="mt-12 text-center text-xs md:text-sm font-mono-code text-[var(--text-muted)]"
        >
          {t('welcomeFooter', lang)}
        </motion.p>
      </div>
    </div>
  );
}
