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
        className="fixed md:relative z-50 h-full overflow-hidden flex flex-col bg-[var(--bg)] border-r border-[var(--border)]"
      >
        <div className="absolute inset-0 bg-gradient-to-b from-white/[0.02] to-transparent pointer-events-none" />
        
        <div className="flex flex-col h-full w-[260px] relative z-10">
          
          <div className="flex flex-col px-5 py-6 border-b border-[var(--border)]">
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center gap-3">
                <div className="w-7 h-7 rounded-md overflow-hidden bg-[var(--text)] border border-[var(--border)] flex items-center justify-center">
                  <img src="/logo.jpg" alt="MODY" className="w-full h-full object-cover" />
                </div>
                <span className="font-mono-heading font-semibold tracking-wider text-[var(--text)] text-base">MODY AI</span>
              </div>
              <button
                onClick={onClose}
                className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-[var(--text)] hover:bg-[var(--bg-3)] transition-all"
              >
                <PanelLeftClose size={18} />
              </button>
            </div>

            <button
              onClick={onNewChat}
              className="group relative flex items-center gap-2 w-full px-4 py-3 rounded-xl bg-[var(--bg-2)] border border-[var(--border)] hover:border-[var(--border-hover)] hover:bg-[var(--bg-3)] transition-all duration-300"
            >
              <div className="absolute inset-0 rounded-xl bg-gradient-to-r from-purple-500/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
              <Plus size={18} className="text-[var(--text)] relative z-10 group-hover:scale-110 transition-transform" />
              <span className="font-mono-code text-sm font-medium text-[var(--text)] relative z-10">{t('newChat', lang)}</span>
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
                    <span className="text-xs font-mono-heading uppercase tracking-[0.15em] text-[var(--text-muted)]">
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
                              isActive ? 'bg-[var(--border)] text-[var(--text)]' : 'text-[var(--text-secondary)] hover:bg-[var(--bg-3)] hover:text-[var(--text)]'
                            }`}
                          >
                            <MessageSquare size={16} className={isActive ? 'text-[var(--text)]' : 'text-[var(--text-muted)]'} />
                            <span className="font-mono-code text-sm truncate pr-6">{truncateText(thread.title, 24)}</span>
                          </button>
                          
                          <AnimatePresence>
                            {hoveredThread === thread.id && (
                              <motion.button
                                initial={{ opacity: 0, x: 5 }}
                                animate={{ opacity: 1, x: 0 }}
                                exit={{ opacity: 0, x: 5 }}
                                onClick={e => { e.stopPropagation(); onDeleteThread(thread.id); }}
                                className="absolute right-2 top-1/2 -translate-y-1/2 p-2 rounded-lg text-[var(--text-muted)] hover:text-red-400 hover:bg-red-400/10 transition-colors"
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

          <div className="flex flex-col gap-2 p-5 bg-[var(--sidebar-bg)] border-t border-[var(--border)] shrink-0">
            <a
              href="https://github.com/mody177177-cmyk/Mody-agent-download/releases/download/v0.2.1/MODY.Agent.Setup.0.2.1.exe"
              className="group flex items-center justify-between w-full px-4 py-3 rounded-xl border border-[var(--border)] bg-[var(--bg-2)] hover:bg-[var(--bg-3)] hover:border-[var(--border-hover)] transition-all"
            >
              <div className="flex items-center gap-3">
                <Download size={18} className="text-[var(--text-secondary)] group-hover:text-[var(--text)]" />
                <span className="font-mono-code text-base text-[var(--text-secondary)] group-hover:text-[var(--text)]">Agent App</span>
              </div>
              <span className="text-[10px] px-2 py-0.5 rounded font-mono-heading font-bold bg-[var(--text)] text-[var(--bg)] uppercase tracking-widest">BETA</span>
            </a>

            <a
              href="https://discord.gg/vtJyS57G4m"
              target="_blank"
              rel="noopener noreferrer"
              className="group relative w-full block overflow-hidden rounded-xl"
            >
              {/* Animated gradient glow behind */}
              <div className="absolute -inset-[1px] rounded-xl bg-gradient-to-r from-[#5865F2] via-[#7B68EE] to-[#5865F2] opacity-30 group-hover:opacity-100 transition-opacity duration-500 blur-[1px]" style={{ backgroundSize: '200% 100%', animation: 'gradient-shift 4s linear infinite' }} />
              {/* Pulsing ambient glow on hover */}
              <div className="absolute inset-0 rounded-xl opacity-0 group-hover:opacity-100 transition-opacity duration-500" style={{ boxShadow: '0 0 30px rgba(88,101,242,0.3), 0 0 60px rgba(88,101,242,0.1)' }} />
              {/* Inner content */}
              <div className="relative flex items-center justify-between w-full px-4 py-3.5 rounded-xl bg-[#0a0a14] border border-[#5865F2]/10 group-hover:bg-[#5865F2]/10 transition-all duration-300">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ background: 'linear-gradient(135deg, #5865F2, #7B68EE)', boxShadow: '0 4px 15px rgba(88,101,242,0.3)' }}>
                    <svg className="w-4 h-4 text-white" fill="currentColor" viewBox="0 0 127.14 96.36">
                      <path d="M107.7,8.07A105.15,105.15,0,0,0,81.47,0a72.06,72.06,0,0,0-3.36,6.83A97.68,97.68,0,0,0,49,6.83,72.37,72.37,0,0,0,45.64,0,105.89,105.89,0,0,0,19.39,8.09C2.79,32.65-1.71,56.6.54,80.21h0A105.73,105.73,0,0,0,32.71,96.36,77.7,77.7,0,0,0,39.6,85.25a68.42,68.42,0,0,1-10.85-5.18c.91-.66,1.8-1.34,2.66-2a75.57,75.57,0,0,0,64.32,0c.87.71,1.76,1.39,2.66,2a68.68,68.68,0,0,1-10.87,5.19,77,77,0,0,0,6.89,11.1A105.25,105.25,0,0,0,126.6,80.22h0C129.24,52.84,122.09,29.11,107.7,8.07ZM42.45,65.69C36.18,65.69,31,60,31,53s5-12.74,11.43-12.74S54,46,53.89,53,48.84,65.69,42.45,65.69Zm42.24,0C78.41,65.69,73.31,60,73.31,53s5-12.74,11.43-12.74S96.2,46,96.09,53,91,65.69,84.69,65.69Z" />
                    </svg>
                  </div>
                  <div className="flex flex-col">
                    <span className="font-mono-heading text-sm font-bold text-white/90 group-hover:text-white transition-colors">Join Discord</span>
                    <span className="text-[10px] text-white/30 group-hover:text-white/50 transition-colors">Community & Updates</span>
                  </div>
                </div>
                <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[10px] font-bold uppercase tracking-widest transition-all duration-300" style={{ background: 'linear-gradient(135deg, #5865F2, #7B68EE)', color: 'white', boxShadow: '0 2px 10px rgba(88,101,242,0.3)' }}>
                  <span className="relative flex h-2 w-2">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75" />
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-green-400" />
                  </span>
                  LIVE
                </div>
              </div>
            </a>

            <div className="flex items-center gap-3 px-4 py-3 rounded-xl border border-transparent">
              {settings.unlimitedTokens
                ? <Zap size={18} className="text-[var(--text-muted)]" />
                : <Coins size={18} className={settings.tokensRemaining > 20 ? 'text-amber-400/70' : 'text-red-400/70'} />}
              <span className="font-mono-code text-base text-[var(--text-secondary)]">
                {settings.unlimitedTokens ? '∞ tokens' : `${settings.tokensRemaining} tokens`}
              </span>
            </div>

            <button
              onClick={() => onModeChange('settings')}
              className={`flex items-center gap-3 w-full px-4 py-3 rounded-xl transition-all ${
                activeMode === 'settings' ? 'bg-[var(--border)] text-[var(--text)]' : 'text-[var(--text-secondary)] hover:bg-[var(--bg-3)] hover:text-[var(--text)]'
              }`}
            >
              <Settings size={18} />
              <span className="font-mono-code text-base">{t('settings', lang)}</span>
            </button>

            <button
              onClick={toggleTheme}
              className="flex items-center gap-3 w-full px-4 py-3 rounded-xl text-[var(--text-secondary)] hover:bg-[var(--bg-3)] hover:text-[var(--text)] transition-all"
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
