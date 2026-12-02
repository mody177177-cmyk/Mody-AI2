'use client';

import { BookOpen, Code2, Lightbulb, PenLine } from 'lucide-react';
import type { Language } from '@/lib/types';
import { t } from '@/lib/i18n';

interface WelcomeScreenProps {
  onPromptClick: (prompt: string) => void;
  language: Language;
}

export default function WelcomeScreen({ onPromptClick, language: lang }: WelcomeScreenProps) {
  const prompts = [
    { title: t('prompt1Title', lang), sub: t('prompt1Sub', lang), text: t('prompt1Text', lang), icon: BookOpen },
    { title: t('prompt2Title', lang), sub: t('prompt2Sub', lang), text: t('prompt2Text', lang), icon: Lightbulb },
    { title: t('prompt3Title', lang), sub: t('prompt3Sub', lang), text: t('prompt3Text', lang), icon: Code2 },
    { title: t('prompt4Title', lang), sub: t('prompt4Sub', lang), text: t('prompt4Text', lang), icon: PenLine },
  ];

  return (
    <div className="flex flex-1 flex-col items-center justify-start overflow-y-auto px-4 py-4 sm:justify-center sm:px-6 sm:py-10">
      <div className="flex w-full max-w-3xl flex-col items-start">
        <p className="mb-3 text-sm text-[var(--text-muted)]">MODY AI</p>
        <h1 className="font-ui-heading text-3xl font-medium text-[var(--text)] sm:text-4xl">
          {t('welcomeTitle', lang)}
        </h1>
        <p className="mt-3 max-w-xl text-sm leading-6 text-[var(--text-secondary)] sm:text-base sm:leading-7">
          {t('welcomeSubtitle', lang)}
        </p>

        <div className="mt-8 grid w-full grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4">
          {prompts.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.title}
                type="button"
                onClick={() => onPromptClick(item.text)}
                className="group rounded-xl border border-[var(--border)] bg-[var(--bg-2)] p-4 text-left transition-colors hover:border-[var(--border-hover)] hover:bg-[var(--bg-3)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--text-secondary)] sm:p-5"
              >
                <div className="flex items-start gap-3">
                  <Icon aria-hidden="true" size={18} className="mt-0.5 shrink-0 text-[var(--text-muted)] transition-colors group-hover:text-[var(--text-secondary)]" />
                  <div>
                    <h2 className="font-ui-heading text-sm font-medium text-[var(--text)] sm:text-base">
                      {item.title}
                    </h2>
                    <p className="mt-1 text-xs leading-5 text-[var(--text-secondary)] sm:text-sm">
                      {item.sub}
                    </p>
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        <p className="mt-6 text-xs text-[var(--text-muted)] sm:text-sm">
          {t('welcomeFooter', lang)}
        </p>
      </div>
    </div>
  );
}
