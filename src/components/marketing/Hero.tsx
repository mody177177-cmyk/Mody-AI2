'use client';

import { motion } from 'framer-motion';
import Link from 'next/link';
import { ArrowRight, Sparkles, Download } from 'lucide-react';

export default function Hero() {
  return (
    <section className="relative min-h-screen flex items-center justify-center pt-24 overflow-hidden">
      {/* Background Glows */}
      <div className="absolute inset-0 z-0 pointer-events-none">
        <div className="absolute top-1/4 left-1/4 w-[500px] h-[500px] bg-white/[0.03] rounded-full blur-[120px]" />
        <div className="absolute bottom-1/4 right-1/4 w-[400px] h-[400px] bg-white/[0.02] rounded-full blur-[100px]" />
      </div>

      <div className="max-w-7xl mx-auto px-6 relative z-10 w-full">
        <div className="flex flex-col items-center text-center">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
            className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/5 border border-white/10 text-white/70 text-xs font-medium mb-8 backdrop-blur-sm"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>MODY AI 2026 EDITION IS HERE</span>
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 40 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 1, ease: [0.16, 1, 0.3, 1], delay: 0.1 }}
            className="text-5xl md:text-7xl lg:text-8xl font-['Share_Tech_Mono'] tracking-tighter text-transparent bg-clip-text bg-gradient-to-b from-white via-white to-white/40 mb-6"
          >
            INTELLIGENCE,
            <br />
            REDEFINED.
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 1, ease: [0.16, 1, 0.3, 1], delay: 0.2 }}
            className="max-w-2xl text-lg md:text-xl text-white/50 mb-10 leading-relaxed font-light"
          >
            Experience the next generation of AI interaction. Premium, OLED-optimized, 
            and designed for seamless integration into your workflow. 
            Welcome to the future.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 1, ease: [0.16, 1, 0.3, 1], delay: 0.3 }}
            className="flex flex-col sm:flex-row items-center gap-6"
          >
            <a href="https://github.com/mody177177-cmyk/Mody-agent-download/releases/download/v0.2.1/MODY.Agent.Setup.0.2.1.exe" className="group relative block w-full sm:w-auto">
              <div className="absolute -inset-1 bg-gradient-to-r from-violet-600 via-indigo-600 to-violet-600 rounded-xl blur opacity-40 group-hover:opacity-100 transition duration-1000 group-hover:duration-200"></div>
              <button className="relative w-full sm:w-auto px-8 py-4 rounded-xl bg-black border border-white/10 text-white font-semibold text-lg hover:bg-white/5 transition-all flex items-center justify-center gap-3">
                <Download className="w-5 h-5 text-violet-400 group-hover:-translate-y-1 transition-transform" />
                Download for Windows
              </button>
            </a>
            <Link href="#features">
              <button className="w-full sm:w-auto px-8 py-4 rounded-xl bg-white/5 text-white font-medium text-lg hover:bg-white/10 hover:scale-105 active:scale-95 border border-white/10 transition-all backdrop-blur-sm">
                Explore Features
              </button>
            </Link>
          </motion.div>
        </div>

        {/* Floating Abstract Mockup */}
        <motion.div
          initial={{ opacity: 0, y: 100 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 1.2, ease: [0.16, 1, 0.3, 1], delay: 0.5 }}
          className="mt-24 relative mx-auto max-w-5xl"
        >
          <div className="absolute inset-0 bg-gradient-to-t from-black via-transparent to-transparent z-10" />
          <div className="rounded-2xl border border-white/10 bg-black/40 backdrop-blur-xl overflow-hidden shadow-[0_0_60px_rgba(255,255,255,0.05)] aspect-[16/9] flex items-center justify-center relative group">
            {/* Inner Glow on hover */}
            <div className="absolute inset-0 bg-gradient-to-tr from-white/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-700" />
            
            <div className="text-center z-20">
              <div className="w-20 h-20 mx-auto rounded-2xl bg-white/5 border border-white/10 flex items-center justify-center mb-6">
                <Sparkles className="w-10 h-10 text-white/50" />
              </div>
              <h3 className="text-2xl font-['Share_Tech_Mono'] text-white/80">MODY AI TERMINAL</h3>
              <p className="text-white/40 mt-2 font-mono text-sm">System initialized. Awaiting commands...</p>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
