'use client';

import { useTheme } from '@/components/providers/ThemeProvider';
import type { Language } from '@/lib/types';
import { t } from '@/lib/i18n';

interface WelcomeScreenProps {
  onPromptClick: (prompt: string) => void;
  language: Language;
}

export default function WelcomeScreen({ onPromptClick, language: lang }: WelcomeScreenProps) {
  const { theme } = useTheme();
  const isDark = theme === 'dark';

  const prompts = [
    { title: t('prompt1Title', lang), sub: t('prompt1Sub', lang), text: t('prompt1Text', lang) },
    { title: t('prompt2Title', lang), sub: t('prompt2Sub', lang), text: t('prompt2Text', lang) },
    { title: t('prompt3Title', lang), sub: t('prompt3Sub', lang), text: t('prompt3Text', lang) },
    { title: t('prompt4Title', lang), sub: t('prompt4Sub', lang), text: t('prompt4Text', lang) },
  ];

  return (
    <div className="flex flex-col items-center justify-center flex-1 px-4">
      <div className="mb-10 w-full max-w-5xl">
        <div className="relative w-16 h-16 mx-auto mb-8">
          {/* Subtle glow behind logo */}
          <div className={`absolute inset-0 blur-xl rounded-full opacity-50 ${isDark ? 'bg-white/20' : 'bg-black/10'}`} />
          <div className={`relative w-full h-full rounded-[16px] flex items-center justify-center border shadow-lg backdrop-blur-md transition-all ${isDark ? 'bg-gradient-to-b from-white/10 to-transparent border-white/10 shadow-white/5' : 'bg-gradient-to-b from-black/5 to-transparent border-black/10 shadow-black/5'}`}>
            <span className={`text-2xl font-bold font-mono tracking-tight ${isDark ? 'text-white' : 'text-black'}`}>M</span>
          </div>
        </div>
        <h1 className={`text-[28px] font-medium tracking-tight text-center mb-2.5 ${isDark ? 'text-white' : 'text-black'}`}>
          {t('welcomeTitle', lang)}
        </h1>
        <p className={`text-[15px] text-center tracking-tight ${isDark ? 'text-dark-text-secondary' : 'text-light-text-secondary'}`}>
          {t('welcomeSubtitle', lang)}
        </p>

        <a 
          href="https://github.com/mody177177-cmyk/Mody-AI2/releases/download/v0.2.1/MODY-Agent-Setup.exe"
          className={`inline-flex items-center gap-2 mt-6 px-4 py-2 rounded-full text-[12px] font-medium tracking-wide transition-all duration-200 ${isDark ? 'text-white/40 hover:text-white/80 hover:bg-white/5 border border-white/[0.06] hover:border-white/15' : 'text-black/40 hover:text-black/80 hover:bg-black/5 border border-black/[0.06] hover:border-black/15'}`}
        >
          <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" x2="12" y1="15" y2="3"/></svg>
          {lang === 'de' ? 'MODY Agent App herunterladen' : 'Download MODY Agent App'}
          <span className={`text-[9px] px-1.5 py-0.5 rounded-sm font-bold uppercase ${isDark ? 'bg-white/10 text-white/50' : 'bg-black/10 text-black/50'}`}>Beta</span>
        </a>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 w-full max-w-5xl">
        {prompts.map((item, idx) => (
          <button key={idx} onClick={() => onPromptClick(item.text)} className={`group text-left px-5 py-4 rounded-2xl border transition-all duration-200 ${isDark ? 'border-white/5 bg-white/[0.01] hover:bg-white/[0.03] hover:border-white/10' : 'border-black/5 bg-black/[0.01] hover:bg-black/[0.03] hover:border-black/10'}`}>
            <div className={`text-[14px] font-medium tracking-tight mb-1 transition-colors ${isDark ? 'text-white/80 group-hover:text-white' : 'text-black/80 group-hover:text-black'}`}>{item.title}</div>
            <div className={`text-[13px] tracking-tight transition-colors ${isDark ? 'text-white/40 group-hover:text-white/60' : 'text-black/40 group-hover:text-black/60'}`}>{item.sub}</div>
          </button>
        ))}
      </div>
      <p className={`mt-8 text-xs ${isDark ? 'text-dark-text-secondary/50' : 'text-light-text-secondary/50'}`}>
        {t('welcomeFooter', lang)}
      </p>
    </div>
  );
}
