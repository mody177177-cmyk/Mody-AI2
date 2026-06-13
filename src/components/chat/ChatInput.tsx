'use client';

import { useRef, useEffect, useCallback } from 'react';
import { ArrowUp, Square } from 'lucide-react';
import { useTheme } from '@/components/providers/ThemeProvider';
import type { Language } from '@/lib/types';
import { t } from '@/lib/i18n';

interface ChatInputProps {
  value: string;
  onChange: (value: string) => void;
  onSubmit: () => void;
  onStop: () => void;
  isStreaming: boolean;
  disabled?: boolean;
  language: Language;
}

export default function ChatInput({ value, onChange, onSubmit, onStop, isStreaming, disabled, language: lang }: ChatInputProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const { theme } = useTheme();
  const isDark = theme === 'dark';

  const adjustHeight = useCallback(() => {
    const textarea = textareaRef.current;
    if (!textarea) return;
    textarea.style.height = 'auto';
    textarea.style.height = `${Math.min(textarea.scrollHeight, 200)}px`;
  }, []);

  useEffect(() => { adjustHeight(); }, [value, adjustHeight]);
  useEffect(() => { textareaRef.current?.focus(); }, []);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); if (!isStreaming && value.trim()) onSubmit(); }
  };

  const canSend = value.trim().length > 0 && !isStreaming && !disabled;

  return (
    <div className="w-full max-w-3xl mx-auto px-4">
      <div className={`relative flex items-end rounded-2xl border transition-colors duration-200 ${isDark ? 'bg-dark-input border-dark-border focus-within:border-[#555]' : 'bg-light-input border-light-border focus-within:border-[#c5c5c5]'}`}>
        <textarea
          ref={textareaRef} value={value} onChange={(e) => onChange(e.target.value)} onKeyDown={handleKeyDown}
          placeholder={t('messagePlaceholder', lang)} disabled={disabled} rows={1}
          className={`flex-1 bg-transparent py-3.5 pl-4 pr-12 text-[15px] leading-relaxed placeholder:text-sm focus:outline-none ${isDark ? 'text-dark-text placeholder:text-dark-text-secondary' : 'text-light-text placeholder:text-light-text-secondary'}`}
          style={{ maxHeight: 200, resize: 'none' }}
        />
        <div className="absolute right-2 bottom-2">
          {isStreaming ? (
            <button onClick={onStop} className="p-2 rounded-lg bg-dark-text text-dark-bg hover:opacity-90 transition-opacity" title={t('stopGenerating', lang)}>
              <Square size={16} fill="currentColor" />
            </button>
          ) : (
            <button onClick={onSubmit} disabled={!canSend} className={`p-2 rounded-lg transition-all duration-150 ${canSend ? 'bg-dark-text text-dark-bg hover:opacity-90' : isDark ? 'bg-white/10 text-dark-text-secondary cursor-not-allowed' : 'bg-black/10 text-light-text-secondary cursor-not-allowed'}`} title={t('sendMessage', lang)}>
              <ArrowUp size={16} />
            </button>
          )}
        </div>
      </div>
      <p className={`text-center text-[11px] mt-2 pb-2 ${isDark ? 'text-dark-text-secondary' : 'text-light-text-secondary'}`}>
        {t('chatDisclaimer', lang)}
      </p>
    </div>
  );
}
