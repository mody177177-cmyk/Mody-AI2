'use client';

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import Link from 'next/link';
import { ShieldCheck, X } from 'lucide-react';

export default function CookieBanner() {
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    // Check if consent has been given previously
    const consent = localStorage.getItem('mody-ai-cookie-consent');
    if (!consent) {
      // Delay appearance slightly for a better UX
      const timer = setTimeout(() => setIsVisible(true), 1500);
      return () => clearTimeout(timer);
    }
  }, []);

  const handleAccept = () => {
    localStorage.setItem('mody-ai-cookie-consent', 'accepted');
    setIsVisible(false);
  };

  const handleReject = () => {
    localStorage.setItem('mody-ai-cookie-consent', 'rejected');
    setIsVisible(false);
  };

  return (
    <AnimatePresence>
      {isVisible && (
        <motion.div
          initial={{ y: 100, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 100, opacity: 0 }}
          transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
          className="fixed bottom-3 left-3 right-3 z-[100] max-h-[calc(100dvh-1.5rem)] overflow-y-auto rounded-2xl border border-white/10 bg-black/90 p-4 shadow-[0_20px_40px_rgba(0,0,0,0.5)] backdrop-blur-xl sm:bottom-6 sm:left-auto sm:right-6 sm:w-[420px] sm:p-6"
        >
          <div className="mb-2 flex items-start justify-between sm:mb-4">
            <div className="flex items-center gap-2 text-white font-medium">
              <ShieldCheck className="w-5 h-5 text-white/70" />
              Your Privacy
            </div>
            <button type="button" aria-label="Use essential cookies only" onClick={handleReject} className="rounded-sm text-white/40 transition-colors hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white">
              <X className="w-5 h-5" />
            </button>
          </div>
          
          <p className="mb-3 text-xs leading-5 text-white/55 sm:mb-6 sm:text-sm sm:leading-relaxed">
            We use cookies and local storage to remember your preferences. Read our{' '}
            <Link href="/cookie-policy" className="text-white underline hover:text-white/80 transition-colors">Cookie Policy</Link>{' '}
            for details.
          </p>

          <div className="flex flex-row gap-2 sm:gap-3">
            <button
              onClick={handleAccept}
              className="min-h-10 flex-1 rounded-lg bg-white px-3 py-2 text-xs font-semibold text-black transition-colors hover:bg-white/90 sm:px-4 sm:py-2.5 sm:text-sm"
            >
              Accept All
            </button>
            <button
              onClick={handleReject}
              className="min-h-10 flex-1 rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-xs font-medium text-white transition-colors hover:bg-white/10 sm:px-4 sm:py-2.5 sm:text-sm"
            >
              Essential Only
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
