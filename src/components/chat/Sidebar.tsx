'use client';

import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  MessageSquare, Plus, Trash2, Moon, Sun, PanelLeftClose,
  Skull, Code, Video, Sparkles, Settings, Coins, Zap, Download,
} from 'lucide-react';
import { useTheme } from '@/components/providers/ThemeProvider';
import type { ChatThread, UserSettings } from '@/lib/types';
import { truncateText } from '@/lib/utils';
import { t } from '@/lib/i18n';
import AdminDashboard from '../admin/AdminDashboard';

export type AppMode = 'chat' | 'evil' | 'image' | 'video' | 'more' | 'settings';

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
  threads, activeThreadId, onSelectThread, onNewChat, onDeleteThread,
  isOpen, onClose, activeMode, onModeChange, settings,
}: SidebarProps) {
  const { theme, toggleTheme } = useTheme();
  const [hoveredThread, setHoveredThread] = useState<string | null>(null);
  const lang = settings.language;
  const [clickCount, setClickCount] = useState(0);
  const [showPwd, setShowPwd] = useState(false);
  const [pwdInput, setPwdInput] = useState('');
  const [showAdmin, setShowAdmin] = useState(false);

  const handleSecretClick = () => {
    setClickCount(p => {
      if (p + 1 >= 5) { setShowPwd(true); return 0; }
      return p + 1;
    });
  };

  const handlePwdSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (pwdInput === '1w2q3r4e5tr') { setShowPwd(false); setPwdInput(''); setShowAdmin(true); }
    else { setShowPwd(false); setPwdInput(''); }
  };

  const sortedThreads = [...threads].sort((a, b) => b.updatedAt - a.updatedAt);
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const yesterday = new Date(today); yesterday.setDate(yesterday.getDate() - 1);
  const weekAgo = new Date(today); weekAgo.setDate(weekAgo.getDate() - 7);

  const groups: { label: string; threads: ChatThread[] }[] = [];
  const todayT = sortedThreads.filter(t => t.updatedAt >= today.getTime());
  const ystdT = sortedThreads.filter(t => t.updatedAt >= yesterday.getTime() && t.updatedAt < today.getTime());
  const weekT = sortedThreads.filter(t => t.updatedAt >= weekAgo.getTime() && t.updatedAt < yesterday.getTime());
  const olderT = sortedThreads.filter(t => t.updatedAt < weekAgo.getTime());
  if (todayT.length) groups.push({ label: t('today', lang), threads: todayT });
  if (ystdT.length) groups.push({ label: t('yesterday', lang), threads: ystdT });
  if (weekT.length) groups.push({ label: t('previous7', lang), threads: weekT });
  if (olderT.length) groups.push({ label: t('older', lang), threads: olderT });

  return (
    <>
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 z-40 md:hidden bg-black/80 backdrop-blur-sm"
            onClick={onClose}
          />
        )}
      </AnimatePresence>

      <motion.aside
        initial={false}
        animate={{ width: isOpen ? 260 : 0, opacity: isOpen ? 1 : 0 }}
        transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
        className="fixed md:relative z-50 h-full overflow-hidden flex flex-col bg-[#030303] border-r border-white/5"
      >
        <div className="absolute inset-0 bg-gradient-to-b from-white/[0.02] to-transparent pointer-events-none" />
        
        <div className="flex flex-col h-full w-[260px] relative z-10">
          
          <div className="flex flex-col px-5 py-6 border-b border-white/5">
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center gap-3">
                <div className="w-7 h-7 rounded-md bg-white border border-white/20 flex items-center justify-center text-black font-bold font-mono-heading text-sm leading-none pt-[2px]">
                  M
                </div>
                <span className="font-mono-heading font-semibold tracking-wider text-base">MODY AI</span>
              </div>
              <button
                onClick={onClose}
                className="p-1.5 rounded-lg text-white/30 hover:text-white/80 hover:bg-white/5 transition-all"
              >
                <PanelLeftClose size={18} />
              </button>
            </div>

            <button
              onClick={onNewChat}
              className="group relative flex items-center gap-2 w-full px-4 py-3 rounded-xl bg-white/[0.03] border border-white/10 hover:border-white/20 hover:bg-white/[0.06] transition-all duration-300"
            >
              <div className="absolute inset-0 rounded-xl bg-gradient-to-r from-white/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
              <Plus size={18} className="text-white/70 relative z-10 group-hover:scale-110 transition-transform" />
              <span className="font-mono-code text-sm font-medium text-white/70 group-hover:text-white relative z-10">{t('newChat', lang)}</span>
            </button>
          </div>

          {(activeMode === 'chat' || activeMode === 'evil') && (
            <div className="flex-1 overflow-y-auto px-3 py-4">
              {groups.length === 0 && (
                <div className="px-4 py-10 text-center text-sm font-mono-code text-white/30">
                  {t('noChatYet', lang)}
                </div>
              )}
              {groups.map((group, groupIdx) => (
                <motion.div 
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: groupIdx * 0.1 }}
                  key={group.label} 
                  className="mb-6"
                >
                  <div className="px-2 mb-2">
                    <span className="text-xs font-mono-heading uppercase tracking-[0.15em] text-white/30">
                      {group.label}
                    </span>
                  </div>
                  <div className="space-y-0.5">
                    {group.threads.map(thread => {
                      const isActive = activeThreadId === thread.id;
                      return (
                        <div 
                          key={thread.id} 
                          className="relative group/item"
                          onMouseEnter={() => setHoveredThread(thread.id)} 
                          onMouseLeave={() => setHoveredThread(null)}
                        >
                          <button
                            onClick={() => onSelectThread(thread.id)}
                            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-left transition-all duration-200 ${
                              isActive ? 'bg-white/10 text-white' : 'text-white/40 hover:bg-white/[0.03] hover:text-white/80'
                            }`}
                          >
                            <MessageSquare size={16} className={isActive ? 'text-white/70' : 'text-white/30'} />
                            <span className="font-mono-code text-sm truncate pr-6">{truncateText(thread.title, 24)}</span>
                          </button>
                          
                          <AnimatePresence>
                            {hoveredThread === thread.id && (
                              <motion.button
                                initial={{ opacity: 0, x: 5 }}
                                animate={{ opacity: 1, x: 0 }}
                                exit={{ opacity: 0, x: 5 }}
                                onClick={e => { e.stopPropagation(); onDeleteThread(thread.id); }}
                                className="absolute right-2 top-1/2 -translate-y-1/2 p-2 rounded-lg text-white/30 hover:text-red-400 hover:bg-red-400/10 transition-colors"
                              >
                                <Trash2 size={16} />
                              </motion.button>
                            )}
                          </AnimatePresence>
                        </div>
                      );
                    })}
                  </div>
                </motion.div>
              ))}
            </div>
          )}

          {(activeMode !== 'chat' && activeMode !== 'evil') && <div className="flex-1" />}

          <div className="flex flex-col gap-2 p-5 bg-black/20 border-t border-white/5 shrink-0">
            <a
              href="https://github.com/mody177177-cmyk/Mody-agent-download/releases/download/v0.2.0/MODY_Agent_Setup_0.2.0.exe"
              className="group flex items-center justify-between w-full px-4 py-3 rounded-xl border border-white/5 bg-white/[0.02] hover:bg-white/[0.05] hover:border-white/20 transition-all"
            >
              <div className="flex items-center gap-3">
                <Download size={18} className="text-white/50 group-hover:text-white" />
                <span className="font-mono-code text-base text-white/60 group-hover:text-white">Agent App</span>
              </div>
              <span className="text-[10px] px-2 py-0.5 rounded font-mono-heading font-bold bg-white/10 text-white/90 uppercase tracking-widest">BETA</span>
            </a>

            <div className="flex items-center gap-3 px-4 py-3 rounded-xl border border-transparent">
              {settings.unlimitedTokens
                ? <Zap size={18} className="text-white/50" />
                : <Coins size={18} className={settings.tokensRemaining > 20 ? 'text-amber-400/70' : 'text-red-400/70'} />}
              <span className="font-mono-code text-base text-white/50">
                {settings.unlimitedTokens ? '∞ tokens' : `${settings.tokensRemaining} tokens`}
              </span>
            </div>

            <button
              onClick={() => onModeChange('settings')}
              className={`flex items-center gap-3 w-full px-4 py-3 rounded-xl transition-all ${
                activeMode === 'settings' ? 'bg-white/10 text-white' : 'text-white/50 hover:bg-white/[0.03] hover:text-white/90'
              }`}
            >
              <Settings size={18} />
              <span className="font-mono-code text-base">{t('settings', lang)}</span>
            </button>

            <button
              onClick={toggleTheme}
              className="flex items-center gap-3 w-full px-4 py-3 rounded-xl text-white/50 hover:bg-white/[0.03] hover:text-white/90 transition-all"
            >
              {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
              <span className="font-mono-code text-base">{theme === 'dark' ? t('lightMode', lang) : t('darkMode', lang)}</span>
            </button>

            <div className="absolute bottom-0 right-0 w-8 h-8 opacity-0 cursor-pointer" onClick={handleSecretClick} />
          </div>
        </div>
      </motion.aside>

      <AnimatePresence>
        {showPwd && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/80 backdrop-blur-md"
          >
            <motion.form 
              initial={{ scale: 0.9, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.9, y: 20 }}
              onSubmit={handlePwdSubmit} 
              className="p-8 rounded-3xl w-full max-w-sm bg-[#050505] border border-red-500/20 shadow-[0_0_40px_rgba(255,0,0,0.1)]"
            >
              <h3 className="text-xs mb-6 font-mono-heading uppercase tracking-[0.2em] text-red-500/90 flex items-center gap-2">
                <Skull size={14} /> SYSTEM AUTH
              </h3>
              <input 
                type="password" 
                autoFocus 
                value={pwdInput} 
                onChange={e => setPwdInput(e.target.value)}
                className="w-full px-4 py-3 rounded-xl text-sm bg-black/50 border border-red-500/30 text-red-400 font-mono-code focus:outline-none focus:border-red-500/80 transition-colors shadow-inner"
                placeholder="ENTER PASSCODE" 
              />
            </motion.form>
          </motion.div>
        )}
      </AnimatePresence>

      {showAdmin && <AdminDashboard onClose={() => setShowAdmin(false)} />}
    </>
  );
}
