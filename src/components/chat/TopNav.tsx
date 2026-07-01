'use client';

import { motion, AnimatePresence } from 'framer-motion';
import { MessageSquare, Skull, Code, Video, Sparkles } from 'lucide-react';
import type { AppMode } from './Sidebar';
import { t } from '@/lib/i18n';
import type { Language } from '@/lib/types';

interface TopNavProps {
  activeMode: AppMode;
  onModeChange: (mode: AppMode) => void;
  language: Language;
}

export default function TopNav({ activeMode, onModeChange, language: lang }: TopNavProps) {
  const TABS = [
    { id: 'chat' as AppMode, label: t('modyChat', lang), icon: MessageSquare, soon: false },
    { id: 'evil' as AppMode, label: t('shadowMode', lang), icon: Skull, soon: false },
    { id: 'code' as AppMode, label: t('codeAi', lang), icon: Code, soon: false },
    { id: 'video' as AppMode, label: t('videoAi', lang), icon: Video, soon: true },
    { id: 'more' as AppMode, label: t('moreTools', lang), icon: Sparkles, soon: true },
  ];

  return (
    <motion.div
      initial={{ opacity: 0, y: -8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
      className="flex items-center gap-1 p-1 rounded-2xl relative overflow-x-auto no-scrollbar max-w-full"
      style={{
        background: 'rgba(255,255,255,0.02)',
        border: '1px solid rgba(255,255,255,0.06)',
        backdropFilter: 'blur(20px)',
        boxShadow: '0 4px 24px rgba(0,0,0,0.4), inset 0 1px 0 rgba(255,255,255,0.04)',
      }}
    >
      {TABS.map((tab) => {
        const isActive = activeMode === tab.id;
        const Icon = tab.icon;
        return (
          <button
            key={tab.id}
            onClick={() => !tab.soon && onModeChange(tab.id)}
            title={tab.label}
            disabled={tab.soon}
            className="relative flex items-center gap-2.5 px-4 py-2.5 rounded-xl text-base font-medium transition-all duration-300 cursor-pointer disabled:cursor-not-allowed disabled:opacity-20"
            style={{
              flexShrink: 0,
              fontFamily: "'Fira Code', monospace",
              color: isActive ? 'rgba(255,255,255,0.95)' : 'rgba(255,255,255,0.35)',
            }}
          >
            {isActive && (
              <motion.div
                layoutId="tabActive"
                className="absolute inset-0 rounded-xl"
                style={{
                  background: 'rgba(255,255,255,0.08)',
                  border: '1px solid rgba(255,255,255,0.12)',
                  boxShadow: '0 0 20px rgba(255,255,255,0.04), inset 0 1px 0 rgba(255,255,255,0.06)',
                }}
                transition={{ type: 'spring', stiffness: 400, damping: 30 }}
              />
            )}
            <span className="relative z-10 flex items-center gap-2">
              <Icon size={15} strokeWidth={isActive ? 2.5 : 1.8} className="shrink-0" />
              <span className="hidden sm:inline whitespace-nowrap">{tab.label}</span>
              {tab.soon && (
                <span
                  className="text-[8px] px-1 py-0.5 rounded-full uppercase tracking-wider"
                  style={{
                    background: 'rgba(255,200,50,0.15)',
                    color: 'rgba(255,200,50,0.8)',
                    fontFamily: "'Share Tech Mono', monospace",
                  }}
                >
                  soon
                </span>
              )}
            </span>
          </button>
        );
      })}
    </motion.div>
  );
}
