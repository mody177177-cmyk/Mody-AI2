'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Zap, Check, Crown } from 'lucide-react';
import type { Language } from '@/lib/types';

interface TokenPopupProps {
  isOpen: boolean;
  onClose: () => void;
  onUnlock: () => void;
  language: Language;
}

export default function TokenPopup({ isOpen, onClose, onUnlock, language: lang }: TokenPopupProps) {
  const [stage, setStage] = useState<'price' | 'joke' | 'free' | 'done'>('price');

  const handleNext = () => {
    if (stage === 'price') setStage('joke');
    else if (stage === 'joke') setStage('free');
    else if (stage === 'free') {
      setStage('done');
      onUnlock();
      setTimeout(() => { onClose(); setStage('price'); }, 2500);
    }
  };

  const handleClose = () => { onClose(); setStage('price'); };

  const variants = {
    enter: { x: 50, opacity: 0 },
    center: { x: 0, opacity: 1 },
    exit: { x: -50, opacity: 0 }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-black/80 backdrop-blur-2xl"
        >
          <motion.div
            initial={{ scale: 0.9, opacity: 0, y: 20 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.9, opacity: 0, y: 20 }}
            transition={{ type: 'spring', damping: 25, stiffness: 300 }}
            className="relative w-full max-w-sm rounded-3xl bg-[#0a0a0a] border border-white/10 overflow-hidden shadow-[0_20px_60px_rgba(0,0,0,0.8)]"
          >
            <button 
              onClick={handleClose} 
              className="absolute top-4 right-4 z-50 p-2 rounded-full bg-white/5 text-white/40 hover:bg-white/10 hover:text-white transition-colors"
            >
              <X size={16} />
            </button>

            <AnimatePresence mode="wait">
              
              {stage === 'price' && (
                <motion.div 
                  key="price"
                  variants={variants} initial="enter" animate="center" exit="exit"
                  className="p-8 text-center relative"
                >
                  <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[200px] h-[100px] bg-amber-500/20 blur-[50px] pointer-events-none rounded-full" />
                  <motion.div initial={{ scale: 0, rotate: -20 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: 'spring', delay: 0.2 }} className="text-7xl mb-6 drop-shadow-2xl">💀</motion.div>
                  <h2 className="text-2xl font-bold mb-2 text-white font-mono-heading">
                    {lang === 'de' ? 'bruh keine tokens mehr 💀' : 'bruh you ran out of tokens 💀'}
                  </h2>
                  <p className="text-sm mb-8 text-white/50 font-mono-code">
                    {lang === 'de' ? 'no cap deine 100 gratis tokens sind WEG' : 'no cap your 100 free tokens are GONE'}
                  </p>
                  <div className="rounded-2xl border border-amber-500/30 bg-amber-500/5 p-6 mb-8 relative overflow-hidden">
                    <div className="absolute inset-0 bg-gradient-to-br from-amber-500/10 to-transparent pointer-events-none" />
                    <div className="flex items-center justify-center gap-2 mb-2 relative z-10">
                      <Crown size={18} className="text-amber-500" />
                      <span className="text-xs font-bold uppercase tracking-widest text-amber-500 font-mono-heading">Premium Unlimited</span>
                    </div>
                    <div className="text-5xl font-bold text-white relative z-10 font-mono-heading tracking-tight">€10,000</div>
                    <div className="text-xs text-white/40 mt-1 relative z-10 font-mono-code">/month</div>
                  </div>
                  <button onClick={handleNext} className="w-full py-4 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-black font-bold text-sm transition-all transform hover:scale-[1.02] active:scale-[0.98] shadow-[0_0_20px_rgba(245,158,11,0.3)] font-mono-heading tracking-wider">
                    {lang === 'de' ? 'JETZT KAUFEN' : 'BUY NOW'}
                  </button>
                </motion.div>
              )}

              {stage === 'joke' && (
                <motion.div 
                  key="joke"
                  variants={variants} initial="enter" animate="center" exit="exit"
                  className="p-8 text-center"
                >
                  <motion.div initial={{ rotate: -20, scale: 0 }} animate={{ rotate: [0, 10, -10, 0], scale: 1 }} transition={{ type: 'spring', duration: 0.6 }} className="text-7xl mb-6">😭</motion.div>
                  <h2 className="text-2xl font-bold mb-2 text-white font-mono-heading">
                    {lang === 'de' ? 'nah spaß haha 😭' : 'nah im playing 😭'}
                  </h2>
                  <p className="text-sm mb-8 text-white/50 font-mono-code">
                    {lang === 'de' ? '€10,000?? bruh als ob wir so drauf sind 💀' : '€10,000?? bruh as if we\'re like that 💀'}
                  </p>
                  <button onClick={handleNext} className="w-full py-4 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-white font-bold text-sm transition-all transform hover:scale-[1.02] active:scale-[0.98] font-mono-heading tracking-wider">
                    {lang === 'de' ? 'ZEIG ECHTEN PREIS 👀' : 'SHOW REAL PRICE 👀'}
                  </button>
                </motion.div>
              )}

              {stage === 'free' && (
                <motion.div 
                  key="free"
                  variants={variants} initial="enter" animate="center" exit="exit"
                  className="p-8 text-center relative"
                >
                  <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[200px] h-[150px] bg-emerald-500/20 blur-[60px] pointer-events-none rounded-full" />
                  
                  <div className="w-20 h-20 rounded-full bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center mx-auto mb-6 relative z-10">
                    <Zap size={36} className="text-emerald-400" />
                  </div>
                  <h2 className="text-2xl font-bold mb-2 text-white font-mono-heading relative z-10">
                    {lang === 'de' ? 'deadass gratis fr fr 🤝' : 'deadass free fr fr 🤝'}
                  </h2>
                  <p className="text-sm mb-1 text-white/70 font-mono-code relative z-10">
                    {lang === 'de' ? 'keine kreditkarte. kein abo. kein catch.' : 'no credit card. no subscription. no catch.'}
                  </p>
                  <p className="text-sm mb-8 text-white/40 font-mono-code relative z-10">
                    {lang === 'de' ? 'wir sind einfach built different bradar 🔥' : 'we just built different 🔥'}
                  </p>
                  <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-5 mb-8 relative z-10 backdrop-blur-md">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-bold text-emerald-400 font-mono-heading tracking-wider">UNLIMITED PLAN</span>
                      <div className="flex items-baseline gap-2">
                        <span className="text-3xl font-bold text-white font-mono-heading">€0</span>
                        <span className="text-sm line-through text-white/30 font-mono-code">€10,000</span>
                      </div>
                    </div>
                  </div>
                  <button onClick={handleNext} className="w-full py-4 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-black font-bold text-sm transition-all transform hover:scale-[1.02] active:scale-[0.98] shadow-[0_0_30px_rgba(16,185,129,0.3)] font-mono-heading tracking-widest relative z-10">
                    {lang === 'de' ? 'JETZT AKTIVIEREN 🚀' : 'ACTIVATE NOW 🚀'}
                  </button>
                </motion.div>
              )}

              {stage === 'done' && (
                <motion.div 
                  key="done"
                  variants={variants} initial="enter" animate="center" exit="exit"
                  className="p-10 text-center relative"
                >
                  <div className="absolute inset-0 bg-gradient-to-t from-emerald-500/10 to-transparent pointer-events-none" />
                  <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 300, delay: 0.1 }} className="text-7xl mb-6 relative z-10 drop-shadow-2xl">🔥</motion.div>
                  <h2 className="text-2xl font-bold mb-3 text-white font-mono-heading relative z-10">
                    {lang === 'de' ? 'UNLIMITED AKTIVIERT' : 'UNLIMITED ACTIVATED'}
                  </h2>
                  <p className="text-sm mb-8 text-white/50 font-mono-code relative z-10">
                    {lang === 'de' ? 'du bist goated fr, keine limits mehr' : 'you\'re goated fr, no more limits'}
                  </p>
                  <motion.div 
                    initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }}
                    className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full bg-emerald-500/20 border border-emerald-500/30 text-emerald-400 relative z-10"
                  >
                    <Check size={18} strokeWidth={3} />
                    <span className="font-bold font-mono-heading tracking-widest">UNLIMITED ∞</span>
                  </motion.div>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
