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
      <div className="mb-8">
        <div className="flex items-center justify-center w-14 h-14 rounded-full bg-accent mb-4 mx-auto">
          <span className="text-white text-2xl font-bold">M</span>
        </div>
        <h1 className={`text-2xl font-semibold text-center mb-2 ${isDark ? 'text-dark-text' : 'text-light-text'}`}>
          {t('welcomeTitle', lang)}
        </h1>
        <p className={`text-sm text-center ${isDark ? 'text-dark-text-secondary' : 'text-light-text-secondary'}`}>
          {t('welcomeSubtitle', lang)}
        </p>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 w-full max-w-2xl">
        {prompts.map((item, idx) => (
          <button key={idx} onClick={() => onPromptClick(item.text)} className={`text-left px-4 py-3.5 rounded-xl border transition-colors ${isDark ? 'border-dark-border hover:bg-white/[0.03] text-dark-text' : 'border-light-border hover:bg-black/[0.02] text-light-text'}`}>
            <div className="text-sm font-medium">{item.title}</div>
            <div className={`text-[13px] mt-0.5 ${isDark ? 'text-dark-text-secondary' : 'text-light-text-secondary'}`}>{item.sub}</div>
          </button>
        ))}
      </div>
      <p className={`mt-8 text-xs ${isDark ? 'text-dark-text-secondary/50' : 'text-light-text-secondary/50'}`}>
        {t('welcomeFooter', lang)}
      </p>
    </div>
  );
}
