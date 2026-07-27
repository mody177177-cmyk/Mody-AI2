'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Globe,
  MessageSquare,
  Shield,
  Trash2,
  ChevronRight,
  Zap,
  Crown,
  X,
  ArrowLeft,
  Moon,
  Sun
} from 'lucide-react';
import { useTheme } from '@/components/providers/ThemeProvider';
import type { UserSettings, Language } from '@/lib/types';
import JellySlider from '../ui/JellySlider';

interface SettingsViewProps {
  settings: UserSettings;
  onSettingsChange: (settings: UserSettings) => void;
  onUnlockTokens: () => void;
}

type SettingsSection = 'main' | 'general' | 'chat' | 'data';

export default function SettingsView({ settings, onSettingsChange, onUnlockTokens }: SettingsViewProps) {
  const { theme, toggleTheme } = useTheme();
  const lang = settings.language;
  const [section, setSection] = useState<SettingsSection>('main');
  const [showUnlockModal, setShowUnlockModal] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  const update = (partial: Partial<UserSettings>) => onSettingsChange({ ...settings, ...partial });

  const sections = [
    { id: 'general' as const, icon: Globe, label: lang === 'de' ? 'Allgemein' : 'General', desc: lang === 'de' ? 'Sprache, Theme, Name' : 'Language, theme, name' },
    { id: 'chat' as const, icon: MessageSquare, label: 'Chat', desc: lang === 'de' ? 'Nachrichten, Verhalten' : 'Messages, behavior' },
    { id: 'data' as const, icon: Shield, label: lang === 'de' ? 'Daten' : 'Data', desc: lang === 'de' ? 'Verlauf löschen' : 'Clear history' },
  ];

  const variants = {
    initial: { opacity: 0, x: 20 },
    animate: { opacity: 1, x: 0 },
    exit: { opacity: 0, x: -20 }
  };

  return (
    <div className="flex flex-col h-full bg-[var(--bg)] text-[var(--text)] transition-colors duration-500 overflow-hidden relative">
      {/* Background ambient glow */}
      <div className="absolute top-[-20%] right-[-20%] w-96 h-96 bg-purple-500/10 blur-[100px] rounded-full pointer-events-none" />
      <div className="absolute bottom-[-20%] left-[-20%] w-96 h-96 bg-blue-500/10 blur-[100px] rounded-full pointer-events-none" />

      <AnimatePresence mode="wait">
        {/* MAIN MENU */}
        {section === 'main' && (
          <motion.div key="main" variants={variants} initial="initial" animate="animate" exit="exit" className="flex flex-col h-full z-10">
            <Header title={lang === 'de' ? 'Einstellungen' : 'Settings'} />
            <div className="flex-1 overflow-y-auto pb-20">
              <div className="max-w-xl mx-auto px-4 py-8 space-y-6">
                
                {/* Token Card Premium */}
                <div className="glass-panel p-1 border border-[var(--border)] rounded-2xl overflow-hidden relative group">
                  <div className="absolute inset-0 bg-gradient-to-r from-purple-500/10 to-blue-500/10 opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
                  <div className="relative bg-[var(--bg-2)] rounded-xl p-5 flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      {settings.unlimitedTokens ? (
                        <div className="w-12 h-12 rounded-2xl bg-purple-500/20 border border-purple-500/30 flex items-center justify-center shadow-[0_0_20px_rgba(168,85,247,0.3)]">
                          <Zap size={24} className="text-purple-400" />
                        </div>
                      ) : (
                        <div className="w-12 h-12 rounded-2xl bg-amber-500/20 border border-amber-500/30 flex items-center justify-center shadow-[0_0_20px_rgba(245,158,11,0.3)]">
                          <Crown size={24} className="text-amber-400" />
                        </div>
                      )}
                      <div>
                        <div className="text-lg font-bold font-mono-heading bg-clip-text text-transparent bg-gradient-to-r from-white to-white/60">
                          {settings.unlimitedTokens ? 'Unlimited Plan' : 'Free Plan'}
                        </div>
                        <div className="text-sm text-[var(--text-secondary)]">
                          {settings.unlimitedTokens ? (lang === 'de' ? 'Keine Limits 🔥' : 'No limits 🔥') : `${settings.tokensRemaining} tokens left`}
                        </div>
                      </div>
                    </div>
                    {!settings.unlimitedTokens && (
                      <button
                        onClick={() => setShowUnlockModal(true)}
                        className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-purple-500 to-blue-500 text-white text-sm font-bold shadow-lg shadow-purple-500/25 hover:shadow-purple-500/40 hover:scale-105 transition-all"
                      >
                        Upgrade
                      </button>
                    )}
                  </div>
                </div>

                {/* Navigation Sections */}
                <div className="space-y-2">
                  {sections.map((s, i) => {
                    const Icon = s.icon;
                    return (
                      <motion.button
                        key={s.id}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: i * 0.1 }}
                        onClick={() => setSection(s.id)}
                        className="w-full flex items-center gap-4 p-4 rounded-2xl bg-[var(--bg-2)] border border-[var(--border)] hover:border-purple-500/30 hover:shadow-[0_8px_30px_rgba(168,85,247,0.1)] transition-all group"
                      >
                        <div className="w-10 h-10 rounded-xl bg-[var(--bg-3)] flex items-center justify-center group-hover:scale-110 group-hover:text-purple-400 transition-all">
                          <Icon size={20} className="text-[var(--text-secondary)] group-hover:text-purple-400" />
                        </div>
                        <div className="flex-1 text-left">
                          <div className="text-sm font-bold">{s.label}</div>
                          <div className="text-xs text-[var(--text-secondary)] mt-0.5">{s.desc}</div>
                        </div>
                        <ChevronRight size={18} className="text-[var(--text-muted)] group-hover:text-[var(--text)] group-hover:translate-x-1 transition-all" />
                      </motion.button>
                    );
                  })}
                </div>

                <div className="mt-12 text-center">
                  <div className="inline-block px-4 py-1.5 rounded-full bg-[var(--bg-2)] border border-[var(--border)] text-xs font-mono-code text-[var(--text-muted)]">
                    MODY AI Beta v2.0.0
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        )}

        {/* GENERAL SETTINGS */}
        {section === 'general' && (
          <motion.div key="general" variants={variants} initial="initial" animate="animate" exit="exit" className="flex flex-col h-full z-10">
            <Header title={lang === 'de' ? 'Allgemein' : 'General'} onBack={() => setSection('main')} />
            <div className="flex-1 overflow-y-auto">
              <div className="max-w-xl mx-auto px-4 py-6 space-y-4">
                
                <SettingItem label={lang === 'de' ? 'Sprache' : 'Language'}>
                  <select
                    value={settings.language}
                    onChange={(e) => update({ language: e.target.value as Language })}
                    className="px-4 py-2.5 rounded-xl text-sm font-medium bg-[var(--bg-3)] border border-[var(--border)] hover:border-[var(--text-muted)] transition-colors focus:outline-none focus:ring-2 focus:ring-purple-500/50"
                  >
                    <option value="en">🇺🇸 English</option>
                    <option value="de">🇩🇪 Deutsch</option>
                  </select>
                </SettingItem>

                <SettingItem label="Theme">
                  <div className="flex bg-[var(--bg-3)] rounded-xl p-1 border border-[var(--border)]">
                    <button
                      onClick={() => { if (theme !== 'dark') toggleTheme(); update({ theme: 'dark' }); }}
                      className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all ${theme === 'dark' ? 'bg-gradient-to-r from-purple-500 to-blue-500 text-white shadow-lg shadow-purple-500/20' : 'text-[var(--text-secondary)] hover:text-[var(--text)]'}`}
                    >
                      <Moon size={16} />
                      Dark
                    </button>
                    <button
                      onClick={() => { if (theme !== 'light') toggleTheme(); update({ theme: 'light' }); }}
                      className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all ${theme === 'light' ? 'bg-gradient-to-r from-orange-400 to-yellow-400 text-white shadow-lg shadow-orange-500/20' : 'text-[var(--text-secondary)] hover:text-[var(--text)]'}`}
                    >
                      <Sun size={16} />
                      Light
                    </button>
                  </div>
                </SettingItem>

                <SettingItem label={lang === 'de' ? 'Anzeigename' : 'Display name'}>
                  <input
                    type="text"
                    value={settings.username}
                    onChange={(e) => update({ username: e.target.value })}
                    placeholder={lang === 'de' ? 'Dein Name' : 'Your name'}
                    className="w-48 px-4 py-2.5 rounded-xl text-sm font-medium bg-[var(--bg-3)] border border-[var(--border)] placeholder:text-[var(--text-muted)] focus:outline-none focus:ring-2 focus:ring-purple-500/50 transition-all"
                  />
                </SettingItem>

                <SettingItem label={lang === 'de' ? 'Schriftgröße' : 'Font size'}>
                  <div className="flex bg-[var(--bg-3)] rounded-xl p-1 border border-[var(--border)]">
                    {(['small', 'medium', 'large'] as const).map((size) => (
                      <button
                        key={size}
                        onClick={() => update({ fontSize: size })}
                        className={`px-4 py-2 rounded-lg text-sm font-medium capitalize transition-all ${settings.fontSize === size ? 'bg-[var(--text)] text-[var(--bg)] shadow-md' : 'text-[var(--text-secondary)] hover:text-[var(--text)]'}`}
                      >
                        {size === 'small' ? (lang === 'de' ? 'Klein' : 'S') : size === 'large' ? (lang === 'de' ? 'Groß' : 'L') : 'M'}
                      </button>
                    ))}
                  </div>
                </SettingItem>
              </div>
            </div>
          </motion.div>
        )}

        {/* CHAT SETTINGS */}
        {section === 'chat' && (
          <motion.div key="chat" variants={variants} initial="initial" animate="animate" exit="exit" className="flex flex-col h-full z-10">
            <Header title="Chat" onBack={() => setSection('main')} />
            <div className="flex-1 overflow-y-auto">
              <div className="max-w-xl mx-auto px-4 py-6 space-y-4">
                
                <div className="glass-panel p-6 rounded-2xl border border-[var(--border)] relative overflow-hidden">
                  <div className="absolute top-0 right-0 w-32 h-32 bg-purple-500/10 blur-[50px]" />
                  <div className="text-sm font-bold mb-6 font-mono-heading">
                    {lang === 'de' ? 'Kreativität (Liquid Glass)' : 'Creativity (Liquid Glass)'}
                  </div>
                  <JellySlider 
                    value={settings.temperature || 50} 
                    onChange={(v) => update({ temperature: v })} 
                    min={0} 
                    max={100} 
                    step={1} 
                  />
                  <div className="mt-6 flex justify-between text-xs font-medium text-[var(--text-muted)]">
                    <span>{lang === 'de' ? 'Fokussiert' : 'Focused'}</span>
                    <span>{lang === 'de' ? 'Kreativ' : 'Creative'}</span>
                  </div>
                </div>

                <div className="glass-panel rounded-2xl border border-[var(--border)] overflow-hidden">
                  <ToggleItem
                    label={lang === 'de' ? 'Mit Enter senden' : 'Send with Enter'}
                    desc={lang === 'de' ? 'Enter sendet die Nachricht ab' : 'Press Enter to send message'}
                    enabled={settings.sendWithEnter}
                    onChange={(v) => update({ sendWithEnter: v })}
                  />
                  <ToggleItem
                    label={lang === 'de' ? 'Zeitstempel' : 'Timestamps'}
                    desc={lang === 'de' ? 'Zeige Uhrzeit an' : 'Show time on messages'}
                    enabled={settings.showTimestamps}
                    onChange={(v) => update({ showTimestamps: v })}
                  />
                  <ToggleItem
                    label={lang === 'de' ? 'Token-Zähler' : 'Token counter'}
                    desc={lang === 'de' ? 'Zeige generierte Tokens' : 'Show tokens on responses'}
                    enabled={settings.showTokenCount}
                    onChange={(v) => update({ showTokenCount: v })}
                    isLast
                  />
                </div>
                
                <SettingItem label={lang === 'de' ? 'KI-Persönlichkeit' : 'AI Personality'}>
                  <select
                    value={settings.personality || 'balanced'}
                    onChange={(e) => update({ personality: e.target.value as any })}
                    className="px-4 py-2.5 rounded-xl text-sm font-medium bg-[var(--bg-3)] border border-[var(--border)] focus:outline-none focus:ring-2 focus:ring-purple-500/50"
                  >
                    <option value="balanced">{lang === 'de' ? 'Ausgewogen' : 'Balanced'}</option>
                    <option value="professional">{lang === 'de' ? 'Professionell' : 'Professional'}</option>
                    <option value="friendly">{lang === 'de' ? 'Freundlich' : 'Friendly'}</option>
                    <option value="concise">{lang === 'de' ? 'Kurz & Knapp' : 'Concise'}</option>
                    <option value="creative">{lang === 'de' ? 'Gen Z / Kreativ' : 'Gen Z / Creative'}</option>
                  </select>
                </SettingItem>
              </div>
            </div>
          </motion.div>
        )}

        {/* DATA SETTINGS */}
        {section === 'data' && (
          <motion.div key="data" variants={variants} initial="initial" animate="animate" exit="exit" className="flex flex-col h-full z-10">
            <Header title={lang === 'de' ? 'Daten & Verlauf' : 'Data & History'} onBack={() => setSection('main')} />
            <div className="flex-1 overflow-y-auto">
              <div className="max-w-xl mx-auto px-4 py-8">
                
                <div className="glass-panel p-6 rounded-3xl border-red-500/20 bg-red-500/5 relative overflow-hidden">
                  <div className="absolute top-0 right-0 w-32 h-32 bg-red-500/10 blur-[50px]" />
                  <div className="flex items-start gap-4 mb-6">
                    <div className="w-12 h-12 rounded-2xl bg-red-500/20 border border-red-500/30 flex items-center justify-center text-red-500">
                      <Trash2 size={24} />
                    </div>
                    <div>
                      <h3 className="text-lg font-bold text-red-500">{lang === 'de' ? 'Gefahrenzone' : 'Danger Zone'}</h3>
                      <p className="text-sm text-[var(--text-secondary)] mt-1">
                        {lang === 'de' ? 'Hier kannst du deinen gesamten Chatverlauf unwiderruflich löschen.' : 'You can permanently delete your entire chat history here.'}
                      </p>
                    </div>
                  </div>
                  
                  {!showDeleteConfirm ? (
                    <button
                      onClick={() => setShowDeleteConfirm(true)}
                      className="w-full py-3.5 rounded-xl bg-red-500/10 hover:bg-red-500/20 border border-red-500/30 text-red-500 font-bold transition-all"
                    >
                      {lang === 'de' ? 'Alle Chats löschen' : 'Delete all chats'}
                    </button>
                  ) : (
                    <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} className="space-y-3">
                      <p className="text-sm font-bold text-[var(--text)] text-center mb-4">
                        {lang === 'de' ? 'Bist du dir zu 100% sicher?' : 'Are you 100% sure?'}
                      </p>
                      <div className="flex gap-3">
                        <button
                          onClick={() => {
                            localStorage.removeItem('mody-chat-threads');
                            localStorage.removeItem('shadow-chat-threads');
                            setShowDeleteConfirm(false);
                            window.location.reload();
                          }}
                          className="flex-1 py-3 rounded-xl bg-red-500 text-white font-bold hover:bg-red-600 transition-colors shadow-lg shadow-red-500/20"
                        >
                          {lang === 'de' ? 'Ja, weg damit' : 'Yes, delete it'}
                        </button>
                        <button
                          onClick={() => setShowDeleteConfirm(false)}
                          className="flex-1 py-3 rounded-xl bg-[var(--bg-3)] border border-[var(--border)] font-bold hover:bg-[var(--border)] transition-colors"
                        >
                          {lang === 'de' ? 'Abbrechen' : 'Cancel'}
                        </button>
                      </div>
                    </motion.div>
                  )}
                </div>

              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <UnlockModal isOpen={showUnlockModal} onClose={() => setShowUnlockModal(false)} onUnlock={onUnlockTokens} lang={lang} />
    </div>
  );
}

function Header({ title, onBack }: { title: string; onBack?: () => void }) {
  return (
    <div className="h-[60px] px-4 flex items-center gap-4 border-b border-[var(--border)] bg-[var(--bg)]/80 backdrop-blur-xl flex-shrink-0 z-20 sticky top-0">
      {onBack && (
        <button 
          onClick={onBack} 
          className="w-10 h-10 rounded-xl flex items-center justify-center bg-[var(--bg-3)] border border-[var(--border)] hover:bg-[var(--border)] transition-all hover:scale-105"
        >
          <ArrowLeft size={18} className="text-[var(--text)]" />
        </button>
      )}
      <h1 className="text-lg font-bold font-mono-heading tracking-wide bg-clip-text text-transparent bg-gradient-to-r from-[var(--text)] to-[var(--text-secondary)]">
        {title}
      </h1>
    </div>
  );
}

function SettingItem({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between p-4 rounded-2xl bg-[var(--bg-2)] border border-[var(--border)] hover:border-purple-500/20 transition-colors">
      <span className="text-sm font-bold text-[var(--text)]">{label}</span>
      {children}
    </div>
  );
}

function ToggleItem({ label, desc, enabled, onChange, isLast }: { label: string; desc: string; enabled: boolean; onChange: (v: boolean) => void; isLast?: boolean }) {
  return (
    <div className={`flex items-center justify-between p-4 bg-[var(--bg-2)] hover:bg-[var(--bg-3)] transition-colors ${!isLast ? 'border-b border-[var(--border)]' : ''}`}>
      <div>
        <div className="text-sm font-bold text-[var(--text)]">{label}</div>
        <div className="text-xs font-medium mt-0.5 text-[var(--text-secondary)]">{desc}</div>
      </div>
      <button
        onClick={() => onChange(!enabled)}
        className={`relative w-12 h-6 rounded-full transition-all duration-300 ${enabled ? 'bg-gradient-to-r from-purple-500 to-blue-500 shadow-md shadow-purple-500/20' : 'bg-[var(--bg-3)] border border-[var(--border)]'}`}
      >
        <motion.div 
          animate={{ x: enabled ? 24 : 2 }} 
          transition={{ type: 'spring', stiffness: 500, damping: 30 }} 
          className="absolute top-1 w-4 h-4 rounded-full bg-white shadow-sm" 
        />
      </button>
    </div>
  );
}

function UnlockModal({ isOpen, onClose, onUnlock, lang }: { isOpen: boolean; onClose: () => void; onUnlock: () => void; lang: Language }) {
  const [stage, setStage] = useState<'price' | 'joke' | 'free' | 'done'>('price');

  const handleNext = () => {
    if (stage === 'price') setStage('joke');
    else if (stage === 'joke') setStage('free');
    else if (stage === 'free') {
      setStage('done');
      onUnlock();
      setTimeout(() => { onClose(); setStage('price'); }, 2000);
    }
  };

  const close = () => { onClose(); setStage('price'); };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
        >
          <motion.div
            initial={{ scale: 0.9, opacity: 0, y: 20 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.9, opacity: 0, y: 20 }}
            className="w-full max-w-sm rounded-3xl border border-[var(--border)] p-8 bg-[var(--bg)] shadow-2xl relative overflow-hidden"
          >
            {/* Background elements */}
            <div className="absolute top-0 right-0 w-40 h-40 bg-purple-500/10 blur-[50px] pointer-events-none" />
            <div className="absolute bottom-0 left-0 w-40 h-40 bg-blue-500/10 blur-[50px] pointer-events-none" />

            <button onClick={close} className="absolute top-4 right-4 w-8 h-8 rounded-full bg-[var(--bg-3)] flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text)] transition-colors z-10"><X size={16} /></button>

            {stage === 'price' && (
              <div className="text-center relative z-10">
                <div className="text-6xl mb-4 animate-bounce">💀</div>
                <h2 className="text-2xl font-bold mb-2 font-mono-heading">
                  {lang === 'de' ? 'bruh keine tokens mehr 💀' : 'bruh no tokens left 💀'}
                </h2>
                <p className="text-sm mb-6 text-[var(--text-secondary)]">
                  {lang === 'de' ? 'deine free tokens sind weg no cap' : 'your free tokens are gone no cap'}
                </p>
                <div className="rounded-2xl border border-amber-500/30 p-5 mb-6 bg-amber-500/10 shadow-[0_0_30px_rgba(245,158,11,0.1)] relative overflow-hidden group">
                  <div className="absolute inset-0 bg-gradient-to-r from-amber-500/0 via-amber-500/10 to-amber-500/0 -translate-x-full group-hover:translate-x-full transition-all duration-1000" />
                  <div className="text-xs text-amber-500 font-bold tracking-widest uppercase mb-1">Premium Unlimited</div>
                  <div className="text-4xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-amber-400 to-yellow-600 mb-2">€10,000</div>
                  <div className="text-xs text-[var(--text-muted)]">{lang === 'de' ? '/ monat (lol)' : '/ month (lol)'}</div>
                </div>
                <button onClick={handleNext} className="w-full py-3.5 rounded-xl bg-[var(--text)] text-[var(--bg)] font-bold shadow-lg hover:scale-[1.02] transition-all">
                  {lang === 'de' ? 'Kaufen' : 'Buy Now'}
                </button>
              </div>
            )}

            {stage === 'joke' && (
              <div className="text-center relative z-10 py-4">
                <motion.div initial={{ scale: 0 }} animate={{ scale: 1, rotate: [0, -10, 10, -10, 10, 0] }} transition={{ type: 'spring' }} className="text-6xl mb-6">🤡</motion.div>
                <h2 className="text-2xl font-bold mb-4 font-mono-heading">{lang === 'de' ? 'Spaaaaß 😂' : 'Jk 😂'}</h2>
                <p className="text-base text-[var(--text-secondary)] leading-relaxed mb-6">
                  {lang === 'de' ? 'Dachtest du wirklich wir verlangen 10k? Wir sind nicht Apple bro.' : 'Did you really think we charge 10k? We ain\'t Apple bro.'}
                </p>
                <button onClick={handleNext} className="w-full py-3.5 rounded-xl bg-gradient-to-r from-purple-500 to-blue-500 text-white font-bold shadow-lg shadow-purple-500/20 hover:scale-[1.02] transition-all">
                  {lang === 'de' ? 'Puh, ok weiter' : 'Phew, next'}
                </button>
              </div>
            )}

            {stage === 'free' && (
              <div className="text-center relative z-10 py-4">
                <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} className="text-6xl mb-6">🎉</motion.div>
                <h2 className="text-2xl font-bold mb-4 bg-clip-text text-transparent bg-gradient-to-r from-green-400 to-emerald-600 font-mono-heading">
                  {lang === 'de' ? 'ALLES IST FREE' : 'IT\'S ALL FREE'}
                </h2>
                <p className="text-base text-[var(--text-secondary)] mb-6">
                  {lang === 'de' ? 'Klick unten um unendlich Tokens freizuschalten. Gönn dir.' : 'Click below to unlock infinite tokens. Enjoy.'}
                </p>
                <button onClick={handleNext} className="w-full py-3.5 rounded-xl bg-gradient-to-r from-green-500 to-emerald-500 text-white font-bold shadow-lg shadow-green-500/30 hover:scale-[1.02] transition-all">
                  {lang === 'de' ? 'UNLIMITED FREISCHALTEN 🔓' : 'UNLOCK UNLIMITED 🔓'}
                </button>
              </div>
            )}

            {stage === 'done' && (
              <div className="text-center relative z-10 py-8">
                <motion.div animate={{ scale: [1, 1.2, 1] }} transition={{ repeat: Infinity, duration: 2 }} className="text-6xl mb-6 drop-shadow-[0_0_20px_rgba(34,197,94,0.5)]">✨</motion.div>
                <h2 className="text-2xl font-bold text-green-500 mb-2 font-mono-heading">{lang === 'de' ? 'Freigeschaltet!' : 'Unlocked!'}</h2>
                <p className="text-sm text-[var(--text-secondary)]">{lang === 'de' ? 'Viel Spaß mit MODY AI' : 'Have fun with MODY AI'}</p>
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
