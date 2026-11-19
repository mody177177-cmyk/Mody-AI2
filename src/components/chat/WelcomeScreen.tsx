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
    <div className="relative flex flex-1 flex-col items-center justify-start overflow-y-auto px-3 py-6 sm:justify-center sm:px-6 sm:py-12">
      
      <div className="relative z-10 flex flex-col items-center w-full max-w-4xl">
        <motion.div
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
          className="mb-6 flex flex-col items-center sm:mb-10"
        >
          <div className="relative group">
            <div className="relative w-20 h-20 sm:w-24 sm:h-24 rounded-2xl border border-[var(--border)] flex items-center justify-center overflow-hidden shadow-lg bg-[var(--bg-2)]">
              <div className="absolute inset-0 bg-gradient-to-br from-white/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500 z-10 pointer-events-none" />
              <img src="/logo.jpg" alt="MODY Logo" className="w-full h-full object-cover" />
            </div>
          </div>

          <h1 className="mt-8 sm:mt-12 text-3xl sm:text-4xl md:text-5xl font-semibold tracking-tight text-center text-[var(--text)]">
            {t('welcomeTitle', lang)}
          </h1>
          <p className="mt-4 text-center text-base md:text-lg text-[var(--text-secondary)] max-w-lg leading-relaxed">
            {t('welcomeSubtitle', lang)}
          </p>

          <a 
            href="https://github.com/mody177177-cmyk/Mody-agent-download/releases/download/v0.2.2/MODY.Agent.Setup.0.2.2.exe"
            className="mt-8 flex items-center gap-3 rounded-xl border border-white/10 bg-black/60 px-6 py-3 backdrop-blur-md transition-colors hover:bg-white/5 group sm:mt-12"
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
          className="grid w-full grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-6"
        >
          {prompts.map((item, idx) => {
            const Icon = item.icon;
            return (
              <motion.button
                key={idx}
                variants={itemAnim}
                whileHover={{ y: -1 }}
                whileTap={{ scale: 0.99 }}
                onClick={() => onPromptClick(item.text)}
                className="group relative overflow-hidden rounded-2xl border border-white/10 bg-black/55 p-4 text-left backdrop-blur-md transition-all duration-300 hover:-translate-y-0.5 hover:border-white/20 hover:bg-black/65 sm:p-5"
              >
                <div className="relative z-10 flex items-start gap-4">
                  <div className="flex size-11 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/5 backdrop-blur-sm transition-colors duration-200 sm:size-12">
                    <Icon size={18} className="text-[var(--text-muted)] group-hover:text-[var(--text)] transition-colors duration-200" />
                  </div>
                  <div>
                    <h3 className="text-sm md:text-base font-semibold mb-1 text-[var(--text)]">
                      {item.title}
                    </h3>
                    <p className="text-xs md:text-sm text-[var(--text-secondary)] group-hover:text-[var(--text)] transition-colors duration-200 leading-relaxed">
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
          className="mt-12 text-center text-xs md:text-sm text-[var(--text-muted)]"
        >
          {t('welcomeFooter', lang)}
        </motion.p>
      </div>
    </div>
  );
}
