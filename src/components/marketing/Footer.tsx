'use client';

import Link from 'next/link';
import { Terminal } from 'lucide-react';

export default function Footer() {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="border-t border-white/10 bg-black pt-20 pb-10 relative overflow-hidden">
      <div className="absolute inset-0 z-0 pointer-events-none">
         <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-[800px] h-[300px] bg-white/[0.02] blur-[120px] rounded-[100%]" />
      </div>

      <div className="max-w-7xl mx-auto px-6 relative z-10">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-12 mb-16">
          <div className="col-span-1 md:col-span-2">
            <Link href="/" className="flex items-center gap-2 mb-6 group">
              <div className="w-8 h-8 rounded-lg bg-white/5 border border-white/10 flex items-center justify-center">
                <Terminal className="w-4 h-4 text-white" />
              </div>
              <span className="font-['Share_Tech_Mono'] text-lg font-bold tracking-wider text-white">MODY AI</span>
            </Link>
            <p className="text-white/40 max-w-sm text-sm leading-relaxed">
              The next generation of artificial intelligence interfaces. 
              Designed for speed, built for the future.
            </p>
          </div>
          
          <div>
            <h4 className="text-white font-semibold mb-6">Product</h4>
            <ul className="space-y-4">
              <li><Link href="#features" className="text-white/50 hover:text-white transition-colors text-sm">Features</Link></li>
              <li><Link href="#how-it-works" className="text-white/50 hover:text-white transition-colors text-sm">How it works</Link></li>
              <li><Link href="/chat" className="text-white/50 hover:text-white transition-colors text-sm">Start free AI chat</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="text-white font-semibold mb-6">Legal</h4>
            <ul className="space-y-4">
              <li><Link href="/privacy" className="text-white/50 hover:text-white transition-colors text-sm">Privacy Policy</Link></li>
              <li><Link href="/terms" className="text-white/50 hover:text-white transition-colors text-sm">Terms of Use</Link></li>
              <li><Link href="/cookie-policy" className="text-white/50 hover:text-white transition-colors text-sm">Cookie Policy</Link></li>
              <li><Link href="/copyright" className="text-white/50 hover:text-white transition-colors text-sm">Copyright Notice</Link></li>
              <li><Link href="/acceptable-use" className="text-white/50 hover:text-white transition-colors text-sm">Acceptable Use</Link></li>
              <li><Link href="/legal" className="text-white/50 hover:text-white transition-colors text-sm">Legal Contact</Link></li>
            </ul>
          </div>
        </div>

        <div className="pt-8 border-t border-white/5 flex flex-col md:flex-row items-center justify-between gap-4">
          <p className="text-white/30 text-xs">
            &copy; {currentYear} MODY AI. All rights reserved.
          </p>
          <div className="flex items-center gap-4">
            <a 
              href="https://discord.gg/vtJyS57G4m" 
              target="_blank" 
              rel="noopener noreferrer" 
              className="group relative inline-flex items-center gap-2.5 px-5 py-2.5 rounded-xl overflow-hidden transition-all duration-300 hover:scale-105"
            >
              <div className="absolute inset-0 bg-gradient-to-r from-[#5865F2] to-[#7B68EE] opacity-80 group-hover:opacity-100 transition-opacity" />
              <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500" style={{ boxShadow: 'inset 0 0 20px rgba(255,255,255,0.1)' }} />
              <svg className="w-4 h-4 text-white relative z-10" fill="currentColor" viewBox="0 0 127.14 96.36">
                <path d="M107.7,8.07A105.15,105.15,0,0,0,81.47,0a72.06,72.06,0,0,0-3.36,6.83A97.68,97.68,0,0,0,49,6.83,72.37,72.37,0,0,0,45.64,0,105.89,105.89,0,0,0,19.39,8.09C2.79,32.65-1.71,56.6.54,80.21h0A105.73,105.73,0,0,0,32.71,96.36,77.7,77.7,0,0,0,39.6,85.25a68.42,68.42,0,0,1-10.85-5.18c.91-.66,1.8-1.34,2.66-2a75.57,75.57,0,0,0,64.32,0c.87.71,1.76,1.39,2.66,2a68.68,68.68,0,0,1-10.87,5.19,77,77,0,0,0,6.89,11.1A105.25,105.25,0,0,0,126.6,80.22h0C129.24,52.84,122.09,29.11,107.7,8.07ZM42.45,65.69C36.18,65.69,31,60,31,53s5-12.74,11.43-12.74S54,46,53.89,53,48.84,65.69,42.45,65.69Zm42.24,0C78.41,65.69,73.31,60,73.31,53s5-12.74,11.43-12.74S96.2,46,96.09,53,91,65.69,84.69,65.69Z" />
              </svg>
              <span className="relative z-10 text-white text-xs font-semibold">Join Discord</span>
            </a>
            <a href="https://github.com/mody177177-cmyk" target="_blank" rel="noopener noreferrer" className="text-white/30 hover:text-white transition-colors text-xs px-4 py-2.5 rounded-xl border border-white/5 hover:border-white/20 hover:bg-white/5">GitHub</a>
          </div>
        </div>
      </div>
    </footer>
  );
}
