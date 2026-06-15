'use client';

import { useRef, useEffect, useCallback, useState } from 'react';
import { ArrowUp, Square, Paperclip, X, Image as ImageIcon, MessageSquare } from 'lucide-react';
import { useTheme } from '@/components/providers/ThemeProvider';
import type { Language } from '@/lib/types';
import { t } from '@/lib/i18n';

interface ChatInputProps {
  value: string;
  onChange: (value: string) => void;
  onSubmit: (images?: string[], isImageGen?: boolean) => void;
  onStop: () => void;
  isStreaming: boolean;
  disabled?: boolean;
  language: Language;
}

export default function ChatInput({ value, onChange, onSubmit, onStop, isStreaming, disabled, language: lang }: ChatInputProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { theme } = useTheme();
  const isDark = theme === 'dark';
  
  const [images, setImages] = useState<string[]>([]);
  const [isImageGen, setIsImageGen] = useState(false);

  const adjustHeight = useCallback(() => {
    const textarea = textareaRef.current;
    if (!textarea) return;
    textarea.style.height = 'auto';
    textarea.style.height = `${Math.min(textarea.scrollHeight, 200)}px`;
  }, []);

  useEffect(() => { adjustHeight(); }, [value, adjustHeight]);
  useEffect(() => { textareaRef.current?.focus(); }, []);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) { 
      e.preventDefault(); 
      if (!isStreaming && (value.trim() || images.length > 0)) {
        onSubmit(images, isImageGen);
        setImages([]);
      }
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files) return;
    const files = Array.from(e.target.files);
    files.forEach(file => {
      const reader = new FileReader();
      reader.onload = (e) => {
        if (e.target?.result) {
          setImages(prev => [...prev, e.target!.result as string]);
        }
      };
      reader.readAsDataURL(file);
    });
    e.target.value = ''; // reset
  };

  const removeImage = (index: number) => {
    setImages(prev => prev.filter((_, i) => i !== index));
  };

  const canSend = (value.trim().length > 0 || images.length > 0) && !isStreaming && !disabled;

  return (
    <div className="w-full max-w-5xl mx-auto px-4 relative z-20">
      {/* Mode Toggle */}
      <div className="flex justify-center mb-3">
        <div className={`flex items-center p-1 rounded-full border ${isDark ? 'bg-black/40 border-white/10 backdrop-blur-md' : 'bg-white/40 border-black/10 backdrop-blur-md'}`}>
          <button onClick={() => setIsImageGen(false)} className={`flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-medium transition-all ${!isImageGen ? (isDark ? 'bg-white text-black' : 'bg-black text-white') : (isDark ? 'text-white/50 hover:text-white' : 'text-black/50 hover:text-black')}`}>
            <MessageSquare size={14} /> Text AI
          </button>
          <button onClick={() => setIsImageGen(true)} className={`flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-medium transition-all ${isImageGen ? (isDark ? 'bg-white text-black' : 'bg-black text-white') : (isDark ? 'text-white/50 hover:text-white' : 'text-black/50 hover:text-black')}`}>
            <ImageIcon size={14} /> Image Gen
          </button>
        </div>
      </div>

      <div className={`relative flex flex-col rounded-[28px] border shadow-[0_8px_30px_rgb(0,0,0,0.5)] backdrop-blur-2xl transition-all duration-300 ${isDark ? 'bg-black/60 border-white/10 focus-within:border-white/30 focus-within:bg-black/80' : 'bg-white/80 border-black/10 focus-within:border-black/30 focus-within:bg-white focus-within:shadow-md'}`}>
        
        {/* Image Previews */}
        {images.length > 0 && (
          <div className="flex gap-2 p-3 pb-0 overflow-x-auto">
            {images.map((img, i) => (
              <div key={i} className="relative w-16 h-16 shrink-0 rounded-xl overflow-hidden border border-white/10 group">
                <img src={img} alt="upload" className="w-full h-full object-cover" />
                <button onClick={() => removeImage(i)} className="absolute top-1 right-1 p-1 rounded-full bg-black/50 text-white opacity-0 group-hover:opacity-100 transition-opacity">
                  <X size={12} />
                </button>
              </div>
            ))}
          </div>
        )}

        <div className="flex items-end">
          <input type="file" ref={fileInputRef} accept="image/*" multiple className="hidden" onChange={handleFileChange} />
          
          <button 
            onClick={() => fileInputRef.current?.click()}
            disabled={isImageGen}
            className={`p-3.5 ml-2 mb-2.5 rounded-full transition-colors ${isImageGen ? 'opacity-20 cursor-not-allowed' : (isDark ? 'text-white/40 hover:text-white hover:bg-white/10' : 'text-black/40 hover:text-black hover:bg-black/10')}`}
            title="Attach images"
          >
            <Paperclip size={18} />
          </button>

          <textarea
            ref={textareaRef} value={value} onChange={(e) => onChange(e.target.value)} onKeyDown={handleKeyDown}
            placeholder={isImageGen ? "Describe the image you want to create..." : t('messagePlaceholder', lang)} 
            disabled={disabled} rows={1}
            className={`flex-1 bg-transparent py-5 px-3 text-[15px] font-mono leading-relaxed placeholder:text-[15px] focus:outline-none ${isDark ? 'text-white placeholder:text-white/30' : 'text-black placeholder:text-black/40'}`}
            style={{ maxHeight: 200, resize: 'none' }}
          />
          <div className="p-2 mb-0.5">
            {isStreaming ? (
              <button onClick={onStop} className="p-3.5 rounded-full bg-red-500/10 text-red-500 hover:bg-red-500/20 transition-colors" title={t('stopGenerating', lang)}>
                <Square size={16} fill="currentColor" />
              </button>
            ) : (
              <button onClick={() => { onSubmit(images, isImageGen); setImages([]); }} disabled={!canSend} className={`p-3.5 rounded-full transition-all duration-200 flex items-center justify-center shadow-md ${canSend ? isDark ? 'bg-white text-black hover:scale-105' : 'bg-black text-white hover:scale-105' : isDark ? 'bg-white/20 text-white opacity-10' : 'bg-black/10 text-black/30 opacity-10'}`} title={t('sendMessage', lang)}>
                <ArrowUp size={16} strokeWidth={2.5} />
              </button>
            )}
          </div>
        </div>
      </div>
      <p className={`text-center text-[11px] mt-2 pb-2 ${isDark ? 'text-dark-text-secondary' : 'text-light-text-secondary'}`}>
        {t('chatDisclaimer', lang)}
      </p>
    </div>
  );
}
