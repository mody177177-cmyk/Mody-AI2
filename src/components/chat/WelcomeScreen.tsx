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
