'use client';

import { useTheme } from '@/components/providers/ThemeProvider';
import { Image, Video, Code, Sparkles } from 'lucide-react';
import type { Language } from '@/lib/types';
import { t } from '@/lib/i18n';

interface ComingSoonProps {
  module: 'image' | 'video' | 'code' | 'more';
  language: Language;
}

const MODULE_INFO = {
  image: { icon: Image, titleKey: 'imageAi' as const, descKey: 'imageDesc' as const, features: ['Text to Image', 'Image Editing', 'Style Transfer', 'Upscaling'] },
  video: { icon: Video, titleKey: 'videoAi' as const, descKey: 'videoDesc' as const, features: ['Text to Video', 'Video Editing', 'Effects & Filters', 'Animation'] },
  code: { icon: Code, titleKey: 'codeAi' as const, descKey: 'codeDesc' as const, features: ['Code Generation', 'Debugging', 'Refactoring', 'Full App Builder'] },
  more: { icon: Sparkles, titleKey: 'moreTools' as const, descKey: 'moreDesc' as const, features: ['Document AI', 'Voice AI', 'Music AI', 'Translation'] },
};

export default function ComingSoon({ module, language: lang }: ComingSoonProps) {
  const { theme } = useTheme();
  const isDark = theme === 'dark';
  const info = MODULE_INFO[module];
  const Icon = info.icon;

  return (
    <div className="flex flex-col items-center justify-center flex-1 px-4 py-8">
      <div className="text-center max-w-lg">
        <div className={`w-20 h-20 rounded-2xl mx-auto mb-6 flex items-center justify-center ${isDark ? 'bg-accent/10' : 'bg-accent/5'}`}>
          <Icon size={40} className="text-accent" />
        </div>
        <div className="flex items-center justify-center gap-2 mb-3">
          <h1 className={`text-2xl font-semibold ${isDark ? 'text-dark-text' : 'text-light-text'}`}>{t(info.titleKey, lang)}</h1>
          <span className={`text-[10px] px-2 py-0.5 rounded-full font-medium ${isDark ? 'bg-amber-500/20 text-amber-400' : 'bg-amber-500/10 text-amber-600'}`}>BETA</span>
        </div>
        <p className={`text-sm leading-relaxed mb-8 ${isDark ? 'text-dark-text-secondary' : 'text-light-text-secondary'}`}>{t(info.descKey, lang)}</p>
        <div className="grid grid-cols-2 gap-2 mb-8">
          {info.features.map((f, i) => (
            <div key={i} className={`px-4 py-3 rounded-xl border ${isDark ? 'border-dark-border bg-white/[0.02]' : 'border-light-border bg-black/[0.01]'}`}>
              <span className={`text-sm ${isDark ? 'text-dark-text-secondary' : 'text-light-text-secondary'}`}>{f}</span>
            </div>
          ))}
        </div>
        <div className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-full ${isDark ? 'bg-white/5' : 'bg-black/5'}`}>
          <div className="w-2 h-2 rounded-full bg-amber-400 animate-pulse" />
          <span className={`text-sm font-medium ${isDark ? 'text-dark-text-secondary' : 'text-light-text-secondary'}`}>{t('comingSoon', lang)}</span>
        </div>
        <p className={`mt-6 text-xs ${isDark ? 'text-dark-text-secondary/60' : 'text-light-text-secondary/60'}`}>{t('comingSoonCook', lang)}</p>
      </div>
    </div>
  );
}
