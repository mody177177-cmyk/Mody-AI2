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
          className="fixed bottom-6 left-6 right-6 md:left-auto md:right-6 md:w-[450px] z-[100] bg-black/80 backdrop-blur-xl border border-white/10 p-6 rounded-2xl shadow-[0_20px_40px_rgba(0,0,0,0.5)]"
        >
          <div className="flex items-start justify-between mb-4">
            <div className="flex items-center gap-2 text-white font-medium">
              <ShieldCheck className="w-5 h-5 text-white/70" />
              Your Privacy
            </div>
            <button onClick={handleReject} className="text-white/40 hover:text-white transition-colors">
              <X className="w-5 h-5" />
            </button>
          </div>
          
          <p className="text-white/50 text-sm leading-relaxed mb-6">
            We use cookies to enhance your experience, analyze site traffic, and serve tailored content. 
            Read our <Link href="/cookie-policy" className="text-white underline hover:text-white/80 transition-colors">Cookie Policy</Link> for details.
          </p>

          <div className="flex flex-col sm:flex-row gap-3">
            <button
              onClick={handleAccept}
              className="flex-1 px-4 py-2.5 bg-white text-black text-sm font-semibold rounded-lg hover:bg-white/90 transition-colors"
            >
              Accept All
            </button>
            <button
              onClick={handleReject}
              className="flex-1 px-4 py-2.5 bg-white/5 text-white text-sm font-medium rounded-lg border border-white/10 hover:bg-white/10 transition-colors"
            >
              Essential Only
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
