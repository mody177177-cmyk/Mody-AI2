'use client';

import { useEffect, useState } from 'react';
import { Menu, SlidersHorizontal, Mic, MicOff, PhoneOff, Volume2 } from 'lucide-react';
import { motion } from 'framer-motion';

interface VoiceCallOverlayProps {
  isListening: boolean;
  isSpeaking: boolean;
  language: string;
  onEnd: () => void;
  onToggleMute: () => void;
}

export default function VoiceCallOverlay({ isListening, isSpeaking, language, onEnd, onToggleMute }: VoiceCallOverlayProps) {
  const [showSettings, setShowSettings] = useState(false);
  const languageName = language === 'de' ? 'Deutsch' : 'English';

  useEffect(() => {
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = ''; };
  }, []);

  return (
    <div className="fixed inset-0 z-50 flex min-h-dvh flex-col overflow-hidden bg-black text-white" role="dialog" aria-label="MODY voice call">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_48%,rgba(76,106,255,0.16),transparent_34%),radial-gradient(circle_at_50%_90%,rgba(45,212,191,0.08),transparent_30%)]" />
      <div className="relative z-10 flex items-center justify-between px-5 pt-[max(1.25rem,env(safe-area-inset-top))]">
        <button type="button" onClick={onEnd} aria-label="Close voice call" className="grid h-12 w-12 place-items-center rounded-full border border-white/10 bg-white/[0.09] text-white/80 transition hover:bg-white/15"><Menu size={22} /></button>
        <div className="text-center"><p className="font-mono-heading text-sm tracking-[0.3em] text-white">MODY</p><p className="mt-1 text-[10px] uppercase tracking-[0.22em] text-white/45">Voice mode</p></div>
        <button type="button" onClick={() => setShowSettings(value => !value)} aria-label="Voice settings" className="grid h-12 w-12 place-items-center rounded-full border border-white/10 bg-white/[0.09] text-white/80 transition hover:bg-white/15"><SlidersHorizontal size={21} /></button>
      </div>

      <div className="relative z-10 flex flex-1 flex-col items-center justify-center px-6 pb-20">
        <motion.div animate={{ scale: isSpeaking ? [1, 1.08, 1] : isListening ? [1, 1.035, 1] : 1 }} transition={{ duration: isSpeaking ? 1.1 : 2.6, repeat: isSpeaking || isListening ? Infinity : 0, ease: 'easeInOut' }} className="relative grid h-56 w-56 place-items-center rounded-full bg-gradient-to-br from-[#6179ff] via-[#98a9ff] to-[#e9edff] shadow-[0_0_100px_rgba(98,119,255,0.42)] sm:h-72 sm:w-72">
          <div className="absolute inset-3 rounded-full bg-gradient-to-br from-white/40 via-transparent to-[#526bff]/25 blur-sm" />
          <div className="absolute inset-0 rounded-full ring-1 ring-white/30" />
          <span className="relative text-xs font-medium uppercase tracking-[0.28em] text-[#18235f]/70">{isSpeaking ? 'Speaking' : isListening ? 'Listening' : 'MODY'}</span>
        </motion.div>
        <p className="mt-10 text-sm text-white/60">{isSpeaking ? 'MODY is speaking' : isListening ? 'Listening to you' : 'Ready when you are'}</p>
        <p className="mt-2 text-xs text-white/30">{languageName} · voice replies enabled</p>
        {showSettings && <div className="mt-5 rounded-2xl border border-white/10 bg-white/[0.08] px-4 py-3 text-center text-xs text-white/60">Voice settings are managed by your device.</div>}
      </div>

      <div className="relative z-10 flex items-center justify-center gap-5 px-6 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
        <button type="button" onClick={onToggleMute} aria-label={isListening ? 'Mute microphone' : 'Unmute microphone'} className={`grid h-16 w-16 place-items-center rounded-full border border-white/10 transition ${isListening ? 'bg-white/10 text-white' : 'bg-red-500/20 text-red-200'}`}>
          {isListening ? <Mic size={25} /> : <MicOff size={25} />}
        </button>
        <button type="button" onClick={onEnd} aria-label="End voice call" className="grid h-16 w-16 place-items-center rounded-full bg-white text-black shadow-[0_0_30px_rgba(255,255,255,0.2)] transition hover:scale-105"><PhoneOff size={26} /></button>
        <div className="grid h-16 w-16 place-items-center rounded-full border border-white/10 bg-white/[0.07] text-white/45" aria-label="Voice output active"><Volume2 size={23} /></div>
      </div>
    </div>
  );
}

export type { VoiceCallOverlayProps };
