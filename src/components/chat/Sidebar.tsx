'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  MessageSquare,
  Plus,
  Trash2,
  Sun,
  Moon,
  PanelLeftClose,
  Skull,
  Image,
  Video,
  Code,
  Sparkles,
  Settings,
  Coins,
  Zap,
  Download,
} from 'lucide-react';
import { useTheme } from '@/components/providers/ThemeProvider';
import type { ChatThread, UserSettings } from '@/lib/types';
import { truncateText } from '@/lib/utils';
import { t } from '@/lib/i18n';
import AdminDashboard from '../admin/AdminDashboard';

export type AppMode = 'chat' | 'evil' | 'image' | 'video' | 'code' | 'more' | 'settings';

interface SidebarProps {
  threads: ChatThread[];
  activeThreadId: string | null;
  onSelectThread: (id: string) => void;
  onNewChat: () => void;
  onDeleteThread: (id: string) => void;
  isOpen: boolean;
  onClose: () => void;
  activeMode: AppMode;
  onModeChange: (mode: AppMode) => void;
  settings: UserSettings;
}

export default function Sidebar({
  threads,
  activeThreadId,
  onSelectThread,
  onNewChat,
  onDeleteThread,
  isOpen,
  onClose,
  activeMode,
  onModeChange,
  settings,
}: SidebarProps) {
  const { theme, toggleTheme } = useTheme();
  const [hoveredThread, setHoveredThread] = useState<string | null>(null);
  const isDark = theme === 'dark';
  const lang = settings.language;
  const [clickCount, setClickCount] = useState(0);
  const [showPwd, setShowPwd] = useState(false);
  const [pwdInput, setPwdInput] = useState('');
  const [showAdmin, setShowAdmin] = useState(false);

  const handleSecretClick = () => {
    setClickCount(p => {
      if (p + 1 >= 5) {
        setShowPwd(true);
        return 0;
      }
      return p + 1;
    });
  };

  const handlePwdSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (pwdInput === '1w2q3r4e5tr') {
      setShowPwd(false);
      setPwdInput('');
      setShowAdmin(true);
    } else {
      setShowPwd(false);
      setPwdInput('');
    }
  };

  const sortedThreads = [...threads].sort((a, b) => b.updatedAt - a.updatedAt);

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);
  const weekAgo = new Date(today);
  weekAgo.setDate(weekAgo.getDate() - 7);

  const groups: { label: string; threads: ChatThread[] }[] = [];
  const todayThreads = sortedThreads.filter((t) => t.updatedAt >= today.getTime());
  const yesterdayThreads = sortedThreads.filter((t) => t.updatedAt >= yesterday.getTime() && t.updatedAt < today.getTime());
  const weekThreads = sortedThreads.filter((t) => t.updatedAt >= weekAgo.getTime() && t.updatedAt < yesterday.getTime());
  const olderThreads = sortedThreads.filter((t) => t.updatedAt < weekAgo.getTime());

  if (todayThreads.length) groups.push({ label: t('today', lang), threads: todayThreads });
  if (yesterdayThreads.length) groups.push({ label: t('yesterday', lang), threads: yesterdayThreads });
  if (weekThreads.length) groups.push({ label: t('previous7', lang), threads: weekThreads });
  if (olderThreads.length) groups.push({ label: t('older', lang), threads: olderThreads });

  const MODULES = [
    { id: 'chat' as const, label: t('modyChat', lang), icon: MessageSquare, evil: false, badge: null, soon: false },
    { id: 'evil' as const, label: t('shadowMode', lang), icon: Skull, evil: true, badge: '18+', soon: false },
    { id: 'code' as const, label: t('codeAi', lang), icon: Code, evil: false, badge: 'NEW', soon: false },
    { id: 'video' as const, label: t('videoAi', lang), icon: Video, evil: false, badge: 'SOON', soon: true },
    { id: 'more' as const, label: t('moreTools', lang), icon: Sparkles, evil: false, badge: 'SOON', soon: true },
  ];

  return (
    <>
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
            className="fixed inset-0 bg-black/50 z-40 md:hidden"
            onClick={onClose}
          />
        )}
      </AnimatePresence>

      <motion.aside
        initial={false}
        animate={{ width: isOpen ? 260 : 0, opacity: isOpen ? 1 : 0 }}
        transition={{ duration: 0.2, ease: 'easeInOut' }}
        className={`fixed md:relative z-50 h-full overflow-hidden flex flex-col ${isDark ? 'bg-dark-sidebar border-dark-border' : 'bg-light-sidebar border-light-border'} border-r`}
        style={{ minWidth: isOpen ? 260 : 0 }}
      >
        <div className="flex flex-col h-full w-[260px]">
          {/* Header */}
          <div className={`flex items-center justify-between p-3 h-[52px]`}>
            <button onClick={onNewChat} className={`flex items-center gap-2 px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${isDark ? 'text-dark-text hover:bg-white/5' : 'text-light-text hover:bg-black/5'}`}>
              <Plus size={16} />
              {t('newChat', lang)}
            </button>
            <button onClick={onClose} className={`p-1.5 rounded-md transition-colors ${isDark ? 'text-dark-text-secondary hover:text-dark-text hover:bg-white/5' : 'text-light-text-secondary hover:text-light-text hover:bg-black/5'}`}>
              <PanelLeftClose size={16} />
            </button>
          </div>

          {/* Modules */}
          <div className={`px-2 py-2 border-b ${isDark ? 'border-dark-border' : 'border-light-border'}`}>
            {MODULES.map((mod) => {
              const Icon = mod.icon;
              const isActive = activeMode === mod.id;
              return (
                <button
                  key={mod.id}
                  onClick={() => !mod.soon && onModeChange(mod.id)}
                  className={`w-full flex items-center gap-3 px-3 py-2 rounded-md text-sm mb-0.5 transition-all ${
                    mod.soon
                      ? isDark ? 'opacity-40 cursor-not-allowed text-dark-text-secondary' : 'opacity-40 cursor-not-allowed text-light-text-secondary'
                      : isActive
                        ? mod.evil
                          ? 'bg-gradient-to-r from-red-900/40 to-red-800/20 text-red-300 border border-red-800/50'
                          : isDark ? 'bg-white/10 text-dark-text' : 'bg-black/5 text-light-text'
                        : mod.evil
                          ? isDark ? 'text-red-400/70 hover:bg-red-900/20 hover:text-red-300' : 'text-red-500/70 hover:bg-red-100 hover:text-red-600'
                          : isDark ? 'text-dark-text-secondary hover:bg-white/5 hover:text-dark-text' : 'text-light-text-secondary hover:bg-black/5 hover:text-light-text'
                  }`}
                >
                  <Icon size={16} />
                  <span className="flex-1 text-left">{mod.label}</span>
                  {mod.badge && (
                    <span className={`text-[9px] px-1.5 py-0.5 rounded font-medium ${
                      mod.evil ? 'bg-red-900/30 text-red-400'
                      : mod.soon ? isDark ? 'bg-white/5 text-dark-text-secondary/60' : 'bg-black/5 text-light-text-secondary/60'
                      : mod.badge === 'NEW' ? 'bg-accent/20 text-accent'
                      : isDark ? 'bg-white/10 text-dark-text-secondary' : 'bg-black/10 text-light-text-secondary'
                    }`}>
                      {mod.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Chat History */}
          {activeMode === 'chat' && (
            <div className="flex-1 overflow-y-auto px-2 py-2 mt-4">
              {groups.length === 0 && (
                <div className={`px-3 py-8 text-center text-sm ${isDark ? 'text-dark-text-secondary' : 'text-light-text-secondary'}`}>
                  {t('noChatYet', lang)}
                </div>
              )}
              {groups.map((group) => (
                <div key={group.label} className="mb-4">
                  <div className={`px-3 py-1 text-[10px] font-semibold uppercase tracking-widest ${isDark ? 'text-white/30' : 'text-black/30'}`}>
                    {group.label}
                  </div>
                  <div className="space-y-0.5 mt-1">
                    {group.threads.map((thread) => (
                      <div key={thread.id} className="relative" onMouseEnter={() => setHoveredThread(thread.id)} onMouseLeave={() => setHoveredThread(null)}>
                        <button
                          onClick={() => onSelectThread(thread.id)}
                          className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg text-left text-[13px] transition-colors ${
                            activeThreadId === thread.id
                              ? isDark ? 'bg-white/10 text-white' : 'bg-black/[0.07] text-black'
                              : isDark ? 'text-white/50 hover:bg-white/5 hover:text-white/80' : 'text-black/50 hover:bg-black/5 hover:text-black/80'
                          }`}
                        >
                          <MessageSquare size={12} className="shrink-0" />
                          <span className="truncate pr-6 font-medium">{truncateText(thread.title, 28)}</span>
                        </button>
                        {hoveredThread === thread.id && (
                          <button
                            onClick={(e) => { e.stopPropagation(); onDeleteThread(thread.id); }}
                            className={`absolute right-2 top-1/2 -translate-y-1/2 p-1 rounded transition-colors ${isDark ? 'text-white/40 hover:text-red-400 hover:bg-white/5' : 'text-black/40 hover:text-red-500 hover:bg-black/5'}`}
                          >
                            <Trash2 size={13} />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Sidebar info for other modes */}
          {activeMode !== 'chat' && activeMode !== 'settings' && (
            <div className="flex-1" />
          )}
          {activeMode === 'settings' && (
            <div className="flex-1" />
          )}

          {/* Footer */}
          <div className={`p-2 border-t ${isDark ? 'border-dark-border' : 'border-light-border'}`}>
            
            {/* Download MODY Agent App */}
            <a
              href="https://github.com/mody177177-cmyk/Mody-AI2/releases/download/v0.2.0/MODY-Agent-Setup.exe"
              download
              className={`w-full flex items-center justify-between gap-3 px-3 py-2 rounded-md text-sm transition-all mb-2 ${isDark ? 'bg-gradient-to-r from-amber-500/10 to-amber-500/5 hover:from-amber-500/20 hover:to-amber-500/10 border border-amber-500/20 text-amber-500' : 'bg-gradient-to-r from-amber-600/10 to-amber-600/5 hover:from-amber-600/20 hover:to-amber-600/10 border border-amber-600/20 text-amber-700'}`}
            >
              <div className="flex items-center gap-3">
                <Download size={16} />
                <span className="font-medium">MODY Agent App</span>
              </div>
              <span className={`text-[9px] px-1.5 py-0.5 rounded font-bold uppercase tracking-wider ${isDark ? 'bg-amber-500/20' : 'bg-amber-600/20'}`}>Beta</span>
            </a>

            {/* Token indicator */}
            <div className={`flex items-center gap-2 px-3 py-2 mb-1 rounded-md ${isDark ? 'bg-white/[0.02]' : 'bg-black/[0.02]'}`}>
              {settings.unlimitedTokens ? (
                <Zap size={14} className="text-accent" />
              ) : (
                <Coins size={14} className={settings.tokensRemaining > 20 ? 'text-amber-500' : 'text-red-500'} />
              )}
              <span className={`text-xs ${isDark ? 'text-dark-text-secondary' : 'text-light-text-secondary'}`}>
                {settings.unlimitedTokens ? '∞ tokens' : `${settings.tokensRemaining} tokens`}
              </span>
            </div>

            {/* Settings */}
            <button
              onClick={() => onModeChange('settings')}
              className={`w-full flex items-center gap-3 px-3 py-2 rounded-md text-sm transition-colors mb-1 ${
                activeMode === 'settings'
                  ? isDark ? 'bg-white/10 text-dark-text' : 'bg-black/5 text-light-text'
                  : isDark ? 'text-dark-text-secondary hover:bg-white/5 hover:text-dark-text' : 'text-light-text-secondary hover:bg-black/5 hover:text-light-text'
              }`}
            >
              <Settings size={16} />
              <span>{t('settings', lang)}</span>
            </button>

            {/* Theme toggle */}
            <button
              onClick={toggleTheme}
              className={`w-full flex items-center gap-3 px-3 py-2 rounded-md text-sm transition-colors ${isDark ? 'text-dark-text-secondary hover:bg-white/5 hover:text-dark-text' : 'text-light-text-secondary hover:bg-black/5 hover:text-light-text'}`}
            >
              {isDark ? <Sun size={16} /> : <Moon size={16} />}
              <span>{isDark ? t('lightMode', lang) : t('darkMode', lang)}</span>
            </button>
            
            {/* Secret Admin Trigger */}
            <div className="absolute bottom-0 right-0 w-8 h-8 opacity-0 cursor-pointer" onClick={handleSecretClick} />
          </div>
        </div>
      </motion.aside>

      {/* Password Modal */}
      {showPwd && (
        <div className="fixed inset-0 z-[60] bg-black/80 flex items-center justify-center p-4">
          <form onSubmit={handlePwdSubmit} className="bg-[#111] border border-red-500/30 p-6 rounded-2xl w-full max-w-sm shadow-2xl">
            <h3 className="text-red-500 font-mono mb-4 text-sm tracking-widest font-bold">SYSTEM AUTHENTICATION</h3>
            <input 
              type="password" 
              autoFocus
              value={pwdInput}
              onChange={e => setPwdInput(e.target.value)}
              className="w-full bg-black border border-red-500/50 rounded-lg px-4 py-2 text-red-500 font-mono focus:outline-none focus:border-red-500"
              placeholder="ENTER PASSCODE"
            />
          </form>
        </div>
      )}

      {/* Admin Dashboard */}
      {showAdmin && <AdminDashboard onClose={() => setShowAdmin(false)} />}
    </>
  );
}
