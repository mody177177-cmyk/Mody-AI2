'use client';

import { useRef, useEffect, useCallback, useState } from 'react';
import { ArrowUp, Square, Paperclip, X, Image as ImageIcon, Sparkles } from 'lucide-react';
import type { Language } from '@/lib/types';
import { t } from '@/lib/i18n';
import { motion, AnimatePresence } from 'framer-motion';

interface ChatInputProps {
  value: string;
  onChange: (value: string) => void;
  onSubmit: (images?: string[]) => void;
  onStop: () => void;
  isStreaming: boolean;
  disabled?: boolean;
  language: Language;
}

export default function ChatInput({ value, onChange, onSubmit, onStop, isStreaming, disabled, language: lang }: ChatInputProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [images, setImages] = useState<string[]>([]);
  const [isFocused, setIsFocused] = useState(false);

  const adjustHeight = useCallback(() => {
    const ta = textareaRef.current;
    if (!ta) return;
    ta.style.height = 'auto';
    ta.style.height = `${Math.min(ta.scrollHeight, 200)}px`;
  }, []);

  useEffect(() => { adjustHeight(); }, [value, adjustHeight]);
  
  // Focus on mount
  useEffect(() => { 
    if (!disabled && window.innerWidth > 768) {
      textareaRef.current?.focus(); 
    }
  }, [disabled]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      if (!isStreaming && (value.trim() || images.length > 0)) { onSubmit(images); setImages([]); }
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files) return;
    Array.from(e.target.files).forEach(file => {
      const reader = new FileReader();
      reader.onload = ev => { if (ev.target?.result) setImages(prev => [...prev, ev.target!.result as string]); };
      reader.readAsDataURL(file);
    });
    e.target.value = '';
  };

  const canSend = (value.trim().length > 0 || images.length > 0) && !isStreaming && !disabled;

  return (
    <div className="w-full max-w-3xl mx-auto px-4 relative">
      
      {/* Attached Images */}
      <AnimatePresence>
        {images.length > 0 && (
          <motion.div 
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 10 }}
            className="flex gap-3 mb-3 px-1 overflow-x-auto pb-2"
          >
            {images.map((img, i) => (
              <motion.div 
                initial={{ scale: 0.8, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                key={i} 
                className="relative w-16 h-16 shrink-0 rounded-2xl overflow-hidden group border border-white/10 shadow-lg"
              >
                <img src={img} alt="upload" className="w-full h-full object-cover" />
                <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                  <button onClick={() => setImages(prev => prev.filter((_, j) => j !== i))}
                    className="p-1.5 rounded-full bg-red-500/80 text-white hover:bg-red-500 hover:scale-110 transition-all">
                    <X size={12} strokeWidth={3} />
                  </button>
                </div>
              </motion.div>
            ))}
          </motion.div>
        )}
      </AnimatePresence>

      <div className="relative group">
        {/* Glow behind input when focused */}
        <div 
          className={`absolute -inset-1 bg-gradient-to-r from-white/10 via-white/5 to-white/10 rounded-3xl blur-md transition-opacity duration-500 pointer-events-none ${isFocused ? 'opacity-100' : 'opacity-0'}`} 
        />

        {/* Input Container */}
        <div
          className={`relative flex items-end w-full rounded-[32px] pl-4 pr-2 py-1.5 transition-all duration-300 ${isFocused ? 'border-white/20 bg-[#0a0a0a]' : 'border-white/10 bg-[#050505] hover:border-white/15'}`}
          style={{
            border: '1px solid',
            boxShadow: isFocused ? '0 8px 32px rgba(0,0,0,0.8), inset 0 1px 0 rgba(255,255,255,0.05)' : '0 4px 20px rgba(0,0,0,0.5)',
          }}
        >
          <input type="file" ref={fileInputRef} accept="image/*" multiple className="hidden" onChange={handleFileChange} />

          {/* Attachment Button */}
          <button
            onClick={() => fileInputRef.current?.click()}
            className="relative z-10 p-2.5 m-0.5 rounded-full text-white/30 hover:text-white hover:bg-white/5 transition-colors"
            style={{ flexShrink: 0 }}
            title="Attach image"
          >
            <ImageIcon size={20} strokeWidth={2} />
          </button>

          {/* Textarea */}
          <textarea
            ref={textareaRef}
            value={value}
            onChange={e => onChange(e.target.value)}
            onKeyDown={handleKeyDown}
            onFocus={() => setIsFocused(true)}
            onBlur={() => setIsFocused(false)}
            placeholder={t('messagePlaceholder', lang)}
            disabled={disabled}
            rows={1}
            className="relative z-10 flex-1 bg-transparent py-2.5 px-3 focus:outline-none min-h-[44px]"
            style={{
              maxHeight: 200,
              resize: 'none',
              color: 'rgba(255,255,255,0.9)',
              fontFamily: "'Fira Code', monospace",
              fontSize: '14px',
              lineHeight: '1.5',
              caretColor: '#ffffff',
            }}
          />

          {/* Send/Stop Button */}
          <div className="relative z-10 p-0.5 ml-1 flex items-center justify-center" style={{ flexShrink: 0 }}>
            {isStreaming ? (
              <button
                onClick={onStop}
                className="w-10 h-10 rounded-2xl flex items-center justify-center bg-white/10 hover:bg-white/20 text-white transition-all shadow-md"
                title={t('stopGenerating', lang)}
              >
                <Square size={14} fill="currentColor" />
              </button>
            ) : (
              <button
                onClick={() => { onSubmit(images); setImages([]); }}
                disabled={!canSend}
                className={`w-10 h-10 rounded-2xl flex items-center justify-center transition-all duration-300 ${
                  canSend 
                    ? 'bg-white text-black shadow-[0_0_20px_rgba(255,255,255,0.3)] hover:scale-105 active:scale-95' 
                    : 'bg-white/5 text-white/20'
                }`}
                title={t('sendMessage', lang)}
              >
                <ArrowUp size={18} strokeWidth={3} />
              </button>
            )}
          </div>
        </div>
      </div>

      <div className="flex items-center justify-center gap-2 mt-3 pb-2 opacity-50 hover:opacity-100 transition-opacity">
        <Sparkles size={10} className="text-white/50" />
        <p className="text-[10px] font-mono-code text-white/50 tracking-wide uppercase">
          {t('chatDisclaimer', lang)}
        </p>
        <Sparkles size={10} className="text-white/50" />
      </div>
    </div>
  );
}
