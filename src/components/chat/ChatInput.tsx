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
      <div className={`relative flex items-end rounded-[24px] border shadow-sm transition-all duration-300 ${isDark ? 'bg-white/[0.02] border-white/10 focus-within:border-white/20 focus-within:bg-white/[0.04]' : 'bg-black/[0.01] border-black/10 focus-within:border-black/20 focus-within:bg-black/[0.03] focus-within:shadow-md'}`}>
        <textarea
          ref={textareaRef} value={value} onChange={(e) => onChange(e.target.value)} onKeyDown={handleKeyDown}
          placeholder={t('messagePlaceholder', lang)} disabled={disabled} rows={1}
          className={`flex-1 bg-transparent py-4 pl-5 pr-14 text-[15px] leading-relaxed placeholder:text-[15px] focus:outline-none ${isDark ? 'text-white placeholder:text-white/30' : 'text-black placeholder:text-black/40'}`}
          style={{ maxHeight: 200, resize: 'none' }}
        />
        <div className="absolute right-2 bottom-2">
          {isStreaming ? (
            <button onClick={onStop} className="p-2.5 rounded-full bg-red-500/10 text-red-500 hover:bg-red-500/20 transition-colors" title={t('stopGenerating', lang)}>
              <Square size={15} fill="currentColor" />
            </button>
          ) : (
            <button onClick={onSubmit} disabled={!canSend} className={`p-2.5 rounded-full transition-all duration-200 flex items-center justify-center ${canSend ? isDark ? 'bg-white text-black hover:scale-105' : 'bg-black text-white hover:scale-105' : isDark ? 'bg-white/10 text-white/30 cursor-not-allowed' : 'bg-black/5 text-black/30 cursor-not-allowed'}`} title={t('sendMessage', lang)}>
              <ArrowUp size={16} strokeWidth={2.5} />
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
