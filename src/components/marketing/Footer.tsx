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
              <li><Link href="#pricing" className="text-white/50 hover:text-white transition-colors text-sm">Pricing</Link></li>
              <li><Link href="/chat" className="text-white/50 hover:text-white transition-colors text-sm">App</Link></li>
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
          <div className="flex gap-4">
            <a href="#" className="text-white/30 hover:text-white transition-colors text-xs">Twitter</a>
            <a href="#" className="text-white/30 hover:text-white transition-colors text-xs">GitHub</a>
            <a href="#" className="text-white/30 hover:text-white transition-colors text-xs">Discord</a>
          </div>
        </div>
      </div>
    </footer>
  );
}
