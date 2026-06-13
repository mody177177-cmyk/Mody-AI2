'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Zap, Check, Crown } from 'lucide-react';
import { useTheme } from '@/components/providers/ThemeProvider';
import type { Language } from '@/lib/types';

interface TokenPopupProps {
  isOpen: boolean;
  onClose: () => void;
  onUnlock: () => void;
  language: Language;
}

export default function TokenPopup({ isOpen, onClose, onUnlock, language: lang }: TokenPopupProps) {
  const { theme } = useTheme();
  const isDark = theme === 'dark';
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

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[200] flex items-center justify-center bg-black/70 p-4"
        >
          <motion.div
            initial={{ scale: 0.85, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.85, opacity: 0 }}
            transition={{ type: 'spring', damping: 20, stiffness: 300 }}
            className={`relative w-full max-w-sm rounded-2xl border overflow-hidden ${isDark ? 'bg-dark-sidebar border-dark-border' : 'bg-white border-light-border'}`}
          >
            {/* Stage 1: Shock price */}
            {stage === 'price' && (
              <div className="p-6 text-center">
                <button onClick={handleClose} className={`absolute top-3 right-3 p-1.5 rounded-lg transition-colors ${isDark ? 'text-dark-text-secondary hover:bg-white/5' : 'text-light-text-secondary hover:bg-black/5'}`}>
                  <X size={18} />
                </button>
                <motion.div initial={{ scale: 0, rotate: -10 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: 'spring', delay: 0.1 }} className="text-6xl mb-4">💀</motion.div>
                <h2 className={`text-xl font-bold mb-2 ${isDark ? 'text-dark-text' : 'text-light-text'}`}>
                  {lang === 'de' ? 'bruh keine tokens mehr 💀' : 'bruh you ran out of tokens 💀'}
                </h2>
                <p className={`text-sm mb-6 ${isDark ? 'text-dark-text-secondary' : 'text-light-text-secondary'}`}>
                  {lang === 'de' ? 'no cap deine 100 gratis tokens sind WEG' : 'no cap your 100 free tokens are GONE'}
                </p>
                <div className={`rounded-xl border p-4 mb-4 ${isDark ? 'border-amber-500/30 bg-amber-500/5' : 'border-amber-200 bg-amber-50'}`}>
                  <div className="flex items-center justify-center gap-2 mb-1">
                    <Crown size={16} className="text-amber-500" />
                    <span className="text-xs font-medium text-amber-500">Premium Unlimited Plan</span>
                  </div>
                  <div className={`text-4xl font-bold ${isDark ? 'text-dark-text' : 'text-light-text'}`}>€10,000</div>
                  <div className={`text-xs ${isDark ? 'text-dark-text-secondary' : 'text-light-text-secondary'}`}>/month</div>
                </div>
                <button onClick={handleNext} className="w-full py-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-black font-medium text-sm transition-colors flex items-center justify-center gap-2">
                  💸 {lang === 'de' ? 'Jetzt kaufen' : 'Buy Now'}
                </button>
              </div>
            )}

            {/* Stage 2: Joke reveal */}
            {stage === 'joke' && (
              <div className="p-6 text-center">
                <motion.div initial={{ rotate: -10, scale: 0 }} animate={{ rotate: 0, scale: 1 }} transition={{ type: 'spring' }} className="text-6xl mb-4">😭</motion.div>
                <h2 className={`text-xl font-bold mb-2 ${isDark ? 'text-dark-text' : 'text-light-text'}`}>
                  {lang === 'de' ? 'nah spaß haha 😭' : 'nah im playing 😭'}
                </h2>
                <p className={`text-sm mb-6 ${isDark ? 'text-dark-text-secondary' : 'text-light-text-secondary'}`}>
                  {lang === 'de' ? '€10,000?? bruh als ob wir so drauf sind 💀' : '€10,000?? bruh as if we\'re like that 💀'}
                </p>
                <button onClick={handleNext} className="w-full py-3 rounded-xl bg-accent hover:bg-accent-hover text-white font-medium text-sm transition-colors">
                  {lang === 'de' ? 'Zeig echten Preis 👀' : 'Show real price 👀'}
                </button>
              </div>
            )}

            {/* Stage 3: Free reveal */}
            {stage === 'free' && (
              <div className="p-6 text-center">
                <motion.div initial={{ y: -20, opacity: 0 }} animate={{ y: 0, opacity: 1 }}>
                  <div className="w-16 h-16 rounded-full bg-accent/10 flex items-center justify-center mx-auto mb-4">
                    <Zap size={32} className="text-accent" />
                  </div>
                  <h2 className={`text-xl font-bold mb-2 ${isDark ? 'text-dark-text' : 'text-light-text'}`}>
                    {lang === 'de' ? 'deadass gratis fr fr 🤝' : 'deadass free fr fr 🤝'}
                  </h2>
                  <p className={`text-sm mb-2 ${isDark ? 'text-dark-text-secondary' : 'text-light-text-secondary'}`}>
                    {lang === 'de' ? 'keine kreditkarte. kein abo. kein catch.' : 'no credit card. no subscription. no catch.'}
                  </p>
                  <p className={`text-sm mb-6 ${isDark ? 'text-dark-text-secondary' : 'text-light-text-secondary'}`}>
                    {lang === 'de' ? 'wir sind einfach built different bradar 🔥' : 'we just built different 🔥'}
                  </p>
                  <div className={`rounded-xl border p-4 mb-4 ${isDark ? 'border-accent/30 bg-accent/5' : 'border-accent/20 bg-emerald-50'}`}>
                    <div className="flex items-center justify-between">
                      <span className={`text-sm ${isDark ? 'text-dark-text' : 'text-light-text'}`}>Unlimited Tokens</span>
                      <div className="flex items-baseline gap-2">
                        <span className="text-2xl font-bold text-accent">€0</span>
                        <span className={`text-sm line-through ${isDark ? 'text-dark-text-secondary' : 'text-light-text-secondary'}`}>€10,000</span>
                      </div>
                    </div>
                  </div>
                  <button onClick={handleNext} className="w-full py-3 rounded-xl bg-accent hover:bg-accent-hover text-white font-medium text-sm transition-colors">
                    {lang === 'de' ? 'JETZT AKTIVIEREN 🚀' : 'ACTIVATE NOW 🚀'}
                  </button>
                </motion.div>
              </div>
            )}

            {/* Stage 4: Done */}
            {stage === 'done' && (
              <div className="p-6 text-center">
                <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 300 }}>
                  <div className="text-6xl mb-4">🔥</div>
                  <h2 className={`text-xl font-bold mb-2 ${isDark ? 'text-dark-text' : 'text-light-text'}`}>
                    {lang === 'de' ? 'UNLIMITED AKTIVIERT 🔥' : 'UNLIMITED ACTIVATED 🔥'}
                  </h2>
                  <p className={`text-sm mb-4 ${isDark ? 'text-dark-text-secondary' : 'text-light-text-secondary'}`}>
                    {lang === 'de' ? 'du bist goated fr, keine limits mehr' : 'you\'re goated fr, no more limits'}
                  </p>
                  <div className="flex items-center justify-center gap-2 text-accent">
                    <Check size={20} />
                    <span className="font-bold text-lg">UNLIMITED ∞</span>
                  </div>
                </motion.div>
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
