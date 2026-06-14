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
    <div className="w-full max-w-4xl mx-auto px-4 relative z-20">
      <div className={`relative flex items-end rounded-[28px] border shadow-[0_8px_30px_rgb(0,0,0,0.5)] backdrop-blur-2xl transition-all duration-300 ${isDark ? 'bg-black/60 border-white/10 focus-within:border-white/30 focus-within:bg-black/80' : 'bg-white/80 border-black/10 focus-within:border-black/30 focus-within:bg-white focus-within:shadow-md'}`}>
        <textarea
          ref={textareaRef} value={value} onChange={(e) => onChange(e.target.value)} onKeyDown={handleKeyDown}
          placeholder={t('messagePlaceholder', lang)} disabled={disabled} rows={1}
          className={`flex-1 bg-transparent py-5 pl-6 pr-14 text-[15px] font-mono leading-relaxed placeholder:text-[15px] focus:outline-none ${isDark ? 'text-white placeholder:text-white/30' : 'text-black placeholder:text-black/40'}`}
          style={{ maxHeight: 200, resize: 'none' }}
        />
        <div className="absolute right-3 bottom-2.5">
          {isStreaming ? (
            <button onClick={onStop} className="p-3.5 rounded-full bg-red-500/10 text-red-500 hover:bg-red-500/20 transition-colors" title={t('stopGenerating', lang)}>
              <Square size={16} fill="currentColor" />
            </button>
          ) : (
            <button onClick={onSubmit} disabled={!canSend} className={`p-3.5 m-0.5 rounded-full transition-all duration-200 flex items-center justify-center shadow-md ${canSend ? isDark ? 'bg-white text-black hover:scale-105' : 'bg-black text-white hover:scale-105' : isDark ? 'bg-white/20 text-white opacity-10' : 'bg-black/10 text-black/30 opacity-10'}`} title={t('sendMessage', lang)}>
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
