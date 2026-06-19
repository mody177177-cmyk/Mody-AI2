'use client';

import { motion } from 'framer-motion';
import { MessageSquare, Skull, Code, Video, Sparkles } from 'lucide-react';
import type { AppMode } from './Sidebar';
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
        initial={{ y: -60, opacity: 0, scale: 0.95 }}
        animate={{ y: 0, opacity: 1, scale: 1 }}
        transition={{ type: 'spring', stiffness: 350, damping: 28, delay: 0.05 }}
        className={`flex items-center gap-0.5 p-1.5 rounded-full border shadow-[0_8px_32px_rgba(0,0,0,0.6)] backdrop-blur-2xl ${
          isDark 
            ? 'bg-[rgba(10,10,12,0.8)] border-[rgba(255,255,255,0.08)]' 
            : 'bg-white/85 border-black/10'
        }`}
      >
        {TABS.map((tab) => {
          const isActive = activeMode === tab.id;
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              onClick={() => !tab.soon && onModeChange(tab.id)}
              title={tab.label}
              className={`relative flex items-center gap-2 px-3.5 py-2 rounded-full text-sm font-medium transition-colors duration-200 cursor-pointer ${
                tab.soon
                  ? 'opacity-30 cursor-not-allowed'
                  : isActive
                    ? isDark ? 'text-[#EDEDEF]' : 'text-black'
                    : isDark
                      ? 'text-[#8A8F98] hover:text-[#EDEDEF] hover:bg-white/5'
                      : 'text-black/50 hover:text-black hover:bg-black/5'
              }`}
            >
              {isActive && (
                <motion.div
                  layoutId="activeTabBg"
                  className={`absolute inset-0 rounded-full ${
                    isDark
                      ? 'bg-[rgba(255,255,255,0.1)] border border-[rgba(255,255,255,0.12)] shadow-[0_0_12px_rgba(255,255,255,0.06)]'
                      : 'bg-black/8 shadow-sm'
                  }`}
                  initial={false}
                  transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                />
              )}
              <span className="relative z-10 flex items-center gap-2">
                <Icon size={14} strokeWidth={2} />
                <span className="hidden sm:inline tracking-tight">{tab.label}</span>
                {tab.soon && (
                  <span className={`text-[8px] px-1.5 py-0.5 rounded-full uppercase tracking-widest font-medium ${isDark ? 'bg-white/8 text-[#8A8F98]' : 'bg-black/8 text-black/40'}`}>
                    Soon
                  </span>
                )}
              </span>
            </button>
          );
        })}
      </motion.div>
    </div>
  );
}

