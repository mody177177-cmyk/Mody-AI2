'use client';

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Sparkles, Download, ArrowRight } from 'lucide-react';
import Link from 'next/link';

export default function UpdatePopup() {
  const [isVisible, setIsVisible] = useState(false);
  const [dontShowAgain, setDontShowAgain] = useState(false);

  useEffect(() => {
    // Check if the user has dismissed this specific update version
    const hasSeenUpdate = localStorage.getItem('mody-update-0.2.0-seen');
    if (hasSeenUpdate !== 'true') {
      // Small delay to let the page load before popping up
      const timer = setTimeout(() => setIsVisible(true), 1500);
      return () => clearTimeout(timer);
    }
  }, []);

  const handleClose = () => {
    setIsVisible(false);
    if (dontShowAgain) {
      localStorage.setItem('mody-update-0.2.0-seen', 'true');
    }
  };

  const handleDownload = () => {
    if (dontShowAgain) {
      localStorage.setItem('mody-update-0.2.0-seen', 'true');
    }
    // Close the popup after a short delay so the download can start
    setTimeout(() => setIsVisible(false), 500);
  };

  return (
    <AnimatePresence>
      {isVisible && (
        <>
          {/* Backdrop overlay */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[100]"
            onClick={handleClose}
          />
          
          {/* Popup Container */}
          <motion.div
            initial={{ opacity: 0, scale: 0.9, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 20 }}
            transition={{ type: "spring", stiffness: 300, damping: 25 }}
            className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[90%] max-w-md z-[101]"
          >
            <div className="relative group rounded-3xl overflow-hidden bg-[#050505] border border-white/10 shadow-[0_0_80px_rgba(0,0,0,0.8)]">
              {/* Premium Glow Effects */}
              <div className="absolute -inset-1 bg-gradient-to-r from-violet-500 to-indigo-500 rounded-3xl blur opacity-20 group-hover:opacity-30 transition duration-500"></div>
              <div className="absolute top-0 right-0 w-64 h-64 bg-violet-500/10 rounded-full blur-3xl -translate-y-1/2 translate-x-1/4 pointer-events-none"></div>

              <div className="relative p-8 bg-black/40 backdrop-blur-2xl">
                {/* Close Button */}
                <button 
                  onClick={handleClose}
                  className="absolute top-4 right-4 p-2 rounded-full text-white/40 hover:text-white hover:bg-white/10 transition-colors"
                >
                  <X size={16} />
                </button>

                {/* Content */}
                <div className="flex flex-col items-center text-center mt-2">
                  <div className="w-16 h-16 rounded-2xl bg-gradient-to-b from-violet-500/20 to-indigo-500/5 border border-violet-500/20 flex items-center justify-center mb-6 shadow-[0_0_30px_rgba(139,92,246,0.15)] relative">
                    <div className="absolute inset-0 bg-white/5 blur-xl rounded-2xl"></div>
                    <Sparkles className="w-8 h-8 text-violet-400 relative z-10" />
                  </div>
                  
                  <h2 className="text-2xl font-bold tracking-tight text-white mb-3" style={{ fontFamily: "'Share Tech Mono', monospace" }}>
                    MODY Agent v0.2.0 <br/>
                    <span className="text-transparent bg-clip-text bg-gradient-to-r from-violet-400 to-indigo-400">is out now!</span>
                  </h2>
                  
                  <p className="text-sm text-white/50 mb-8 leading-relaxed font-light">
                    The desktop app has been completely redesigned. Experience liquid glassmorphism, 
                    smarter and faster AI coding assistants, and an extreme premium performance.
                  </p>

                  <a 
                    href="https://github.com/mody177177-cmyk/Mody-agent-download/releases/download/v0.2.0/MODY_Agent_Setup_0.2.0.exe" 
                    onClick={handleDownload}
                    className="w-full relative group/btn block"
                  >
                    <div className="absolute -inset-0.5 bg-gradient-to-r from-violet-500 to-indigo-500 rounded-xl blur opacity-50 group-hover/btn:opacity-100 transition duration-500"></div>
                    <button className="relative w-full flex items-center justify-center gap-2 px-6 py-4 rounded-xl bg-black border border-white/10 text-white font-semibold text-[15px] hover:bg-white/5 transition-all shadow-inner">
                      <Download size={18} className="text-violet-400 group-hover/btn:-translate-y-1 transition-transform" />
                      Download for Windows
                    </button>
                  </a>

                  {/* Don't show again checkbox */}
                  <div className="mt-6 flex items-center justify-center gap-2">
                    <button 
                      onClick={() => setDontShowAgain(!dontShowAgain)}
                      className="flex items-center gap-2 text-white/40 hover:text-white/70 transition-colors"
                    >
                      <div className={`w-4 h-4 rounded border flex items-center justify-center transition-colors ${dontShowAgain ? 'bg-violet-500 border-violet-500 text-white' : 'border-white/20 bg-black'}`}>
                        {dontShowAgain && <X size={10} className="scale-125" />}
                      </div>
                      <span className="text-xs font-medium">Don't show this again</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
