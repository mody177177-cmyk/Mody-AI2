'use client';

import { motion } from 'framer-motion';
import { MessageSquare, Skull, Code, Video, Sparkles } from 'lucide-react';
import type { AppMode } from './Sidebar'; // we will reuse the AppMode type for now, or just inline it
import { useTheme } from '@/components/providers/ThemeProvider';
import { t } from '@/lib/i18n';
import type { Language } from '@/lib/types';

interface TopNavProps {
  activeMode: AppMode;
  onModeChange: (mode: AppMode) => void;
  language: Language;
}

export default function TopNav({ activeMode, onModeChange, language: lang }: TopNavProps) {
  const { theme } = useTheme();
  const isDark = theme === 'dark';

  const TABS = [
    { id: 'chat' as AppMode, label: t('modyChat', lang), icon: MessageSquare, soon: false },
    { id: 'evil' as AppMode, label: t('shadowMode', lang), icon: Skull, soon: false },
    { id: 'code' as AppMode, label: t('codeAi', lang), icon: Code, soon: false },
    { id: 'video' as AppMode, label: t('videoAi', lang), icon: Video, soon: true },
    { id: 'more' as AppMode, label: t('moreTools', lang), icon: Sparkles, soon: true },
  ];

  return (
    <div className="absolute top-4 left-1/2 -translate-x-1/2 z-50 w-full max-w-fit px-4">
      <motion.div 
        initial={{ y: -50, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ type: 'spring', stiffness: 400, damping: 30 }}
        className={`flex items-center gap-1 p-1.5 rounded-full border shadow-2xl backdrop-blur-2xl ${isDark ? 'bg-black/60 border-white/10' : 'bg-white/80 border-black/10'}`}
      >
        {TABS.map((tab) => {
          const isActive = activeMode === tab.id;
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              onClick={() => !tab.soon && onModeChange(tab.id)}
              className={`relative flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium transition-colors ${
                tab.soon 
                  ? 'opacity-40 cursor-not-allowed' 
                  : isActive
                    ? isDark ? 'text-white' : 'text-black'
                    : isDark ? 'text-white/50 hover:text-white/80 hover:bg-white/5' : 'text-black/50 hover:text-black/80 hover:bg-black/5'
              }`}
            >
              {isActive && (
                <motion.div
                  layoutId="activeTab"
                  className={`absolute inset-0 rounded-full ${isDark ? 'bg-white/15 shadow-[0_0_15px_rgba(255,255,255,0.1)]' : 'bg-black/10 shadow-sm'}`}
                  initial={false}
                  transition={{ type: "spring", stiffness: 400, damping: 30 }}
                />
              )}
              <span className="relative z-10 flex items-center gap-2">
                <Icon size={15} />
                <span className="hidden sm:inline">{tab.label}</span>
                {tab.soon && <span className={`text-[9px] px-1.5 py-0.5 rounded-full uppercase tracking-widest ${isDark ? 'bg-white/10' : 'bg-black/10'}`}>Soon</span>}
              </span>
            </button>
          );
        })}
      </motion.div>
    </div>
  );
}
