'use client';

import { useRef, useEffect, useCallback, useState } from 'react';
import { ArrowUp, Square, Paperclip, X, Image as ImageIcon, Sparkles, Mic, MicOff, Phone, PhoneOff } from 'lucide-react';
import type { Language } from '@/lib/types';
import { t } from '@/lib/i18n';
import { motion, AnimatePresence } from 'framer-motion';

interface ChatInputProps {
  value: string;
  onChange: (value: string) => void;
  onSubmit: (images?: string[], content?: string) => void;
  onStop: () => void;
  isStreaming: boolean;
  disabled?: boolean;
  language: Language;
  onVoiceCallChange?: (state: { active: boolean; listening: boolean; stop: () => void; toggleMute: () => void }) => void;
  voiceCallSpeaking?: boolean;
}

export default function ChatInput({ value, onChange, onSubmit, onStop, isStreaming, disabled, language: lang, onVoiceCallChange, voiceCallSpeaking = false }: ChatInputProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [images, setImages] = useState<string[]>([]);
  const [isFocused, setIsFocused] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [isVoiceCallActive, setIsVoiceCallActive] = useState(false);
  const recognitionRef = useRef<any>(null);
  const voiceCallRef = useRef(false);
  const speakingRef = useRef(Boolean(voiceCallSpeaking));
  const transcriptRef = useRef('');
  const lastFinalTranscriptRef = useRef('');
  const submitTimerRef = useRef<number | null>(null);
  const mutedRef = useRef(false);

  const getSpeechRecognition = useCallback(() => {
    return (window as typeof window & {
      SpeechRecognition?: new () => any;
      webkitSpeechRecognition?: new () => any;
    }).SpeechRecognition || (window as typeof window & {
      webkitSpeechRecognition?: new () => any;
    }).webkitSpeechRecognition;
  }, []);

  const createRecognition = useCallback((continuous: boolean) => {
    const RecognitionConstructor = getSpeechRecognition();
    if (!RecognitionConstructor) return null;

    const recognition = new RecognitionConstructor();
    recognition.continuous = continuous;
    recognition.interimResults = true;
    recognition.lang = lang === 'de' ? 'de-DE' : 'en-US';
    recognition.onstart = () => setIsListening(true);
    recognition.onresult = (event: any) => {
      let finalTranscript = '';
      let interimTranscript = '';
      for (let index = event.resultIndex; index < event.results.length; index += 1) {
        const text = event.results[index][0].transcript;
        if (event.results[index].isFinal) finalTranscript += text;
        else interimTranscript += text;
      }
      if (continuous) {
        const cleanFinal = finalTranscript.trim();
        if (cleanFinal && cleanFinal !== lastFinalTranscriptRef.current) {
          lastFinalTranscriptRef.current = cleanFinal;
          transcriptRef.current = `${transcriptRef.current} ${cleanFinal}`.trim();
        }
        if (submitTimerRef.current) window.clearTimeout(submitTimerRef.current);
        if (transcriptRef.current) {
          submitTimerRef.current = window.setTimeout(() => {
            const message = transcriptRef.current.trim();
            transcriptRef.current = '';
            lastFinalTranscriptRef.current = '';
            if (message && voiceCallRef.current && !speakingRef.current && !mutedRef.current) onSubmit(undefined, message);
          }, 1200);
        }
      } else {
        onChange(`${finalTranscript}${interimTranscript}`);
      }
    };
    recognition.onerror = () => {
      // Keep the call room open when microphone recognition is unavailable or denied.
      // The user can still use the room controls and hear MODY's spoken replies.
      setIsListening(false);
    };
    recognition.onend = () => {
      setIsListening(false);
      recognitionRef.current = null;
      if (voiceCallRef.current && !speakingRef.current && !mutedRef.current) {
        window.setTimeout(() => {
          if (!voiceCallRef.current || speakingRef.current || mutedRef.current) return;
          const next = createRecognition(true);
          if (next) {
            recognitionRef.current = next;
            next.start();
          }
        }, 250);
      }
    };
    return recognition;
  }, [getSpeechRecognition, lang, onChange, onSubmit]);

  const toggleVoiceInput = useCallback(() => {
    if (isListening) {
      recognitionRef.current?.stop();
      return;
    }
    const recognition = createRecognition(false);
    if (!recognition) {
      window.alert('Voice input is not supported in this browser. Try Chrome or Safari.');
      return;
    }
    recognitionRef.current = recognition;
    recognition.start();
  }, [createRecognition, isListening]);

  const toggleVoiceCall = useCallback(() => {
    if (isVoiceCallActive) {
      voiceCallRef.current = false;
      mutedRef.current = false;
      setIsVoiceCallActive(false);
      recognitionRef.current?.stop();
      return;
    }
    voiceCallRef.current = true;
    setIsVoiceCallActive(true);
    const recognition = createRecognition(true);
    if (!recognition) return;
    recognitionRef.current = recognition;
    recognition.start();
  }, [createRecognition, isVoiceCallActive]);

  const stopVoiceCall = useCallback(() => {
    voiceCallRef.current = false;
    mutedRef.current = false;
    setIsVoiceCallActive(false);
    recognitionRef.current?.stop();
  }, []);

  const toggleVoiceCallMute = useCallback(() => {
    mutedRef.current = isListening;
    transcriptRef.current = '';
    lastFinalTranscriptRef.current = '';
    if (isListening) recognitionRef.current?.stop();
    else {
      const recognition = createRecognition(true);
      if (recognition) {
        recognitionRef.current = recognition;
        recognition.start();
      }
    }
  }, [createRecognition, isListening]);

  useEffect(() => {
    onVoiceCallChange?.({ active: isVoiceCallActive, listening: isListening, stop: stopVoiceCall, toggleMute: toggleVoiceCallMute });
  }, [isVoiceCallActive, isListening, onVoiceCallChange, stopVoiceCall, toggleVoiceCallMute]);

  useEffect(() => {
    speakingRef.current = voiceCallSpeaking;
    if (!isVoiceCallActive) return;
    if (voiceCallSpeaking) {
      recognitionRef.current?.stop();
      return;
    }
    if (!recognitionRef.current && voiceCallRef.current) {
      const recognition = createRecognition(true);
      if (recognition) {
        recognitionRef.current = recognition;
        recognition.start();
      }
    }
  }, [createRecognition, isVoiceCallActive, voiceCallSpeaking]);

  useEffect(() => () => {
    voiceCallRef.current = false;
    if (submitTimerRef.current) window.clearTimeout(submitTimerRef.current);
    recognitionRef.current?.stop();
  }, []);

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
    <div className="w-full max-w-3xl mx-auto px-2.5 sm:px-4 relative">
      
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
          className={`absolute -inset-1 bg-gradient-to-r from-[var(--border)] via-[var(--bg-3)] to-[var(--border)] rounded-3xl blur-md transition-opacity duration-500 pointer-events-none ${isFocused ? 'opacity-100' : 'opacity-0'}`} 
        />

        {/* Input Container */}
        <div
          className={`glass-panel relative flex items-end w-full rounded-2xl px-2.5 py-2.5 sm:px-5 sm:py-3.5 gap-1.5 sm:gap-4 transition-all duration-300 ${isFocused ? 'border-[var(--border-hover)] shadow-lg' : 'border-[var(--border)] shadow-sm hover:border-[var(--border-hover)] hover:shadow-md'}`}
        >
          <input type="file" ref={fileInputRef} accept="image/*" multiple className="hidden" onChange={handleFileChange} />

          {/* Attachment Button */}
          <button
            onClick={() => fileInputRef.current?.click()}
            className="relative z-10 p-2.5 rounded-full text-[var(--text-muted)] hover:text-[var(--text)] hover:bg-[var(--bg-3)] transition-colors"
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
            className="relative z-10 flex-1 min-w-0 bg-transparent py-2.5 px-2 sm:px-3 focus:outline-none min-h-[44px]"
            style={{
              maxHeight: 200,
              resize: 'none',
              color: 'var(--text)',
              fontFamily: "'Fira Code', monospace",
              fontSize: '14px',
              lineHeight: '1.5',
              caretColor: 'var(--text)',
            }}
          />

          {/* Voice input */}
          <button
            onClick={toggleVoiceInput}
            disabled={disabled || isStreaming || isVoiceCallActive}
            aria-label={isListening && !isVoiceCallActive ? 'Stop voice input' : 'Start voice input'}
            title={isListening && !isVoiceCallActive ? 'Stop voice input' : 'Speak to MODY'}
            className={`relative z-10 p-2.5 rounded-full transition-colors ${isListening && !isVoiceCallActive ? 'bg-red-500/15 text-red-300 animate-pulse' : 'text-[var(--text-muted)] hover:text-[var(--text)] hover:bg-[var(--bg-3)]'}`}
          >
            {isListening && !isVoiceCallActive ? <MicOff size={20} /> : <Mic size={20} />}
          </button>

          {/* Two-way voice call */}
          <button
            onClick={toggleVoiceCall}
            disabled={disabled || isStreaming && !isVoiceCallActive}
            aria-label={isVoiceCallActive ? 'End voice call' : 'Start voice call'}
            title={isVoiceCallActive ? 'End voice call' : 'Talk with MODY'}
            className={`relative z-10 p-2.5 rounded-full transition-colors ${isVoiceCallActive ? 'bg-emerald-500/20 text-emerald-300 animate-pulse' : 'text-[var(--text-muted)] hover:text-[var(--text)] hover:bg-[var(--bg-3)]'}`}
          >
            {isVoiceCallActive ? <PhoneOff size={20} /> : <Phone size={20} />}
          </button>

          {/* Send/Stop Button */}
          <div className="relative z-10 flex items-center justify-center" style={{ flexShrink: 0 }}>
            {isStreaming ? (
              <button
                onClick={onStop}
                className="w-10 h-10 rounded-2xl flex items-center justify-center bg-[var(--bg-3)] hover:bg-[var(--border)] text-[var(--text)] transition-all shadow-md"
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
                    ? 'bg-[var(--text)] text-[var(--bg)] shadow-md hover:scale-105 active:scale-95' 
                    : 'bg-[var(--bg-3)] text-[var(--text-muted)]'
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
        <Sparkles size={10} className="text-[var(--text-secondary)]" />
        <p className="text-[10px] font-mono-code text-[var(--text-secondary)] tracking-wide uppercase">
          {t('chatDisclaimer', lang)}
        </p>
        <Sparkles size={10} className="text-[var(--text-secondary)]" />
      </div>
    </div>
  );
}
