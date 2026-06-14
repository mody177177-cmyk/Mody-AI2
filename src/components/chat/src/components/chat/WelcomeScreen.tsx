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
      <div className="mb-10 w-full max-w-2xl">
        <div className={`w-12 h-12 rounded-[14px] flex items-center justify-center mb-6 mx-auto border shadow-sm ${isDark ? 'bg-gradient-to-b from-white/10 to-transparent border-white/10' : 'bg-gradient-to-b from-black/5 to-transparent border-black/10'}`}>
          <span className={`text-lg font-bold font-mono tracking-tight ${isDark ? 'text-white' : 'text-black'}`}>M</span>
        </div>
        <h1 className={`text-[28px] font-medium tracking-tight text-center mb-2.5 ${isDark ? 'text-white' : 'text-black'}`}>
          {t('welcomeTitle', lang)}
        </h1>
        <p className={`text-[15px] text-center tracking-tight ${isDark ? 'text-dark-text-secondary' : 'text-light-text-secondary'}`}>
          {t('welcomeSubtitle', lang)}
        </p>

        {/* Download Banner */}
        <div className="mt-8 flex justify-center">
          <a href="https://github.com/mody177177-cmyk/Mody-AI2/releases/download/v0.1.0/MODY-Agent-Setup.exe" download className={`group relative inline-flex items-center gap-3 px-6 py-3 rounded-full border transition-all duration-300 overflow-hidden ${isDark ? 'bg-white/5 border-white/10 hover:bg-white/10 hover:border-white/20' : 'bg-black/5 border-black/10 hover:bg-black/10 hover:border-black/20'}`}>
            <div className={`absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500 ${isDark ? 'bg-gradient-to-r from-transparent via-white/5 to-transparent' : 'bg-gradient-to-r from-transparent via-black/5 to-transparent'}`} style={{ transform: 'translateX(-100%)', animation: 'shimmer 2s infinite' }} />
            <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className={isDark ? "text-white" : "text-black"}><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" x2="12" y1="15" y2="3"/></svg>
            <div className="flex flex-col text-left">
              <span className={`text-sm font-semibold tracking-tight leading-tight ${isDark ? 'text-white' : 'text-black'}`}>MODY Agent App</span>
              <span className={`text-[11px] font-medium tracking-wide uppercase ${isDark ? 'text-amber-400/80' : 'text-amber-600/80'}`}>
                {lang === 'de' ? 'Windows Setup (Beta)' : 'Windows Setup (Beta)'}
              </span>
            </div>
          </a>
        </div>
        <div className={`mt-2 text-center text-[10.5px] font-medium uppercase tracking-widest ${isDark ? 'text-white/30' : 'text-black/40'}`}>
          {lang === 'de' 
            ? 'Beta-Version. Noch nicht auf Leistung optimiert.' 
            : 'Beta version. Not yet optimized for performance.'}
        </div>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 w-full max-w-2xl">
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
