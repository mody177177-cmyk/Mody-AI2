'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Globe,
  Palette,
  MessageSquare,
  Bell,
  Shield,
  Trash2,
  ChevronRight,
  Check,
  Zap,
  Crown,
  X,
  ArrowLeft,
} from 'lucide-react';
import { useTheme } from '@/components/providers/ThemeProvider';
import type { UserSettings, Language } from '@/lib/types';
import { t } from '@/lib/i18n';
import JellySlider from '../ui/JellySlider';

interface SettingsViewProps {
  settings: UserSettings;
  onSettingsChange: (settings: UserSettings) => void;
  onUnlockTokens: () => void;
}

type SettingsSection = 'main' | 'general' | 'chat' | 'data';

export default function SettingsView({ settings, onSettingsChange, onUnlockTokens }: SettingsViewProps) {
  const { theme, toggleTheme } = useTheme();
  const isDark = theme === 'dark';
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

  // Main menu
  if (section === 'main') {
    return (
      <div className="flex flex-col h-full">
        <Header title={lang === 'de' ? 'Einstellungen' : 'Settings'} isDark={isDark} />
        <div className="flex-1 overflow-y-auto">
          <div className="max-w-xl mx-auto px-4 py-6">
            {/* Token Card */}
            <div className={`rounded-xl border p-4 mb-6 ${isDark ? 'border-dark-border bg-white/[0.02]' : 'border-light-border bg-black/[0.01]'}`}>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  {settings.unlimitedTokens ? (
                    <div className="w-10 h-10 rounded-xl bg-accent/10 flex items-center justify-center">
                      <Zap size={20} className="text-accent" />
                    </div>
                  ) : (
                    <div className="w-10 h-10 rounded-xl bg-amber-500/10 flex items-center justify-center">
                      <Crown size={20} className="text-amber-500" />
                    </div>
                  )}
                  <div>
                    <div className={`text-sm font-medium ${isDark ? 'text-dark-text' : 'text-light-text'}`}>
                      {settings.unlimitedTokens ? 'Unlimited Plan' : 'Free Plan'}
                    </div>
                    <div className={`text-xs ${isDark ? 'text-dark-text-secondary' : 'text-light-text-secondary'}`}>
                      {settings.unlimitedTokens ? (lang === 'de' ? 'Keine Limits 🔥' : 'No limits 🔥') : `${settings.tokensRemaining} tokens left`}
                    </div>
                  </div>
                </div>
                {!settings.unlimitedTokens && (
                  <button
                    onClick={() => setShowUnlockModal(true)}
                    className="px-3 py-1.5 rounded-lg bg-accent text-white text-xs font-medium hover:bg-accent-hover transition-colors"
                  >
                    Upgrade
                  </button>
                )}
              </div>
            </div>

            {/* Sections */}
            <div className="space-y-1">
              {sections.map((s) => {
                const Icon = s.icon;
                return (
                  <button
                    key={s.id}
                    onClick={() => setSection(s.id)}
                    className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-colors ${isDark ? 'hover:bg-white/5' : 'hover:bg-black/5'}`}
                  >
                    <div className={`w-9 h-9 rounded-lg flex items-center justify-center ${isDark ? 'bg-white/5' : 'bg-black/5'}`}>
                      <Icon size={18} className={isDark ? 'text-dark-text-secondary' : 'text-light-text-secondary'} />
                    </div>
                    <div className="flex-1 text-left">
                      <div className={`text-sm font-medium ${isDark ? 'text-dark-text' : 'text-light-text'}`}>{s.label}</div>
                      <div className={`text-xs ${isDark ? 'text-dark-text-secondary' : 'text-light-text-secondary'}`}>{s.desc}</div>
                    </div>
                    <ChevronRight size={16} className={isDark ? 'text-dark-text-secondary' : 'text-light-text-secondary'} />
                  </button>
                );
              })}
            </div>

            {/* Version */}
            <div className={`mt-8 text-center text-xs ${isDark ? 'text-dark-text-secondary/50' : 'text-light-text-secondary/50'}`}>
              MODY AI Beta v1.0.0
            </div>
          </div>
        </div>
        <UnlockModal isOpen={showUnlockModal} onClose={() => setShowUnlockModal(false)} onUnlock={onUnlockTokens} lang={lang} isDark={isDark} />
      </div>
    );
  }

  // General settings
  if (section === 'general') {
    return (
      <div className="flex flex-col h-full">
        <Header title={lang === 'de' ? 'Allgemein' : 'General'} isDark={isDark} onBack={() => setSection('main')} />
        <div className="flex-1 overflow-y-auto">
          <div className="max-w-xl mx-auto px-4 py-4">
            {/* Language */}
            <SettingItem label={lang === 'de' ? 'Sprache' : 'Language'} isDark={isDark}>
              <select
                value={settings.language}
                onChange={(e) => update({ language: e.target.value as Language })}
                className={`px-3 py-2 rounded-lg text-sm border ${isDark ? 'bg-dark-input border-dark-border text-dark-text' : 'bg-light-input border-light-border text-light-text'}`}
              >
                <option value="en">English</option>
                <option value="de">Deutsch</option>
              </select>
            </SettingItem>

            {/* Theme */}
            <SettingItem label="Theme" isDark={isDark}>
              <div className={`flex rounded-lg overflow-hidden border ${isDark ? 'border-dark-border' : 'border-light-border'}`}>
                <button
                  onClick={() => { if (theme !== 'dark') toggleTheme(); update({ theme: 'dark' }); }}
                  className={`px-4 py-2 text-sm ${theme === 'dark' ? 'bg-accent text-white' : isDark ? 'bg-dark-input text-dark-text-secondary' : 'bg-light-input text-light-text-secondary'}`}
                >
                  Dark
                </button>
                <button
                  onClick={() => { if (theme !== 'light') toggleTheme(); update({ theme: 'light' }); }}
                  className={`px-4 py-2 text-sm ${theme === 'light' ? 'bg-accent text-white' : isDark ? 'bg-dark-input text-dark-text-secondary' : 'bg-light-input text-light-text-secondary'}`}
                >
                  Light
                </button>
              </div>
            </SettingItem>

            {/* Display Name */}
            <SettingItem label={lang === 'de' ? 'Anzeigename' : 'Display name'} isDark={isDark}>
              <input
                type="text"
                value={settings.username}
                onChange={(e) => update({ username: e.target.value })}
                placeholder={lang === 'de' ? 'Dein Name' : 'Your name'}
                className={`w-48 px-3 py-2 rounded-lg text-sm border ${isDark ? 'bg-dark-input border-dark-border text-dark-text placeholder:text-dark-text-secondary' : 'bg-light-input border-light-border text-light-text placeholder:text-light-text-secondary'}`}
              />
            </SettingItem>

            {/* Font Size */}
            <SettingItem label={lang === 'de' ? 'Schriftgröße' : 'Font size'} isDark={isDark}>
              <div className={`flex rounded-lg overflow-hidden border ${isDark ? 'border-dark-border' : 'border-light-border'}`}>
                {(['small', 'medium', 'large'] as const).map((size) => (
                  <button
                    key={size}
                    onClick={() => update({ fontSize: size })}
                    className={`px-3 py-2 text-sm capitalize ${settings.fontSize === size ? 'bg-accent text-white' : isDark ? 'bg-dark-input text-dark-text-secondary' : 'bg-light-input text-light-text-secondary'}`}
                  >
                    {size === 'small' ? (lang === 'de' ? 'Klein' : 'Small') : size === 'large' ? (lang === 'de' ? 'Groß' : 'Large') : 'Medium'}
                  </button>
                ))}
              </div>
            </SettingItem>
          </div>
        </div>
      </div>
    );
  }

  // Chat settings
  if (section === 'chat') {
    return (
      <div className="flex flex-col h-full">
        <Header title="Chat" isDark={isDark} onBack={() => setSection('main')} />
        <div className="flex-1 overflow-y-auto">
          <div className="max-w-xl mx-auto px-4 py-6">
            
            {/* Jelly Slider Demonstration */}
            <div className={`p-5 mb-6 rounded-2xl border ${isDark ? 'border-white/10 bg-white/[0.02]' : 'border-black/10 bg-black/[0.02]'}`}>
              <div className={`text-sm font-bold mb-6 ${isDark ? 'text-dark-text' : 'text-light-text'}`}>
                {lang === 'de' ? 'Kreativität (Liquid Glass UI)' : 'Creativity (Liquid Glass UI)'}
              </div>
              <JellySlider 
                value={settings.temperature || 50} 
                onChange={(v) => update({ temperature: v })} 
                min={0} 
                max={100} 
                step={1} 
              />
            </div>

            <ToggleItem
              label={lang === 'de' ? 'Mit Enter senden' : 'Send with Enter'}
              desc={lang === 'de' ? 'Enter sendet die Nachricht' : 'Press Enter to send'}
              enabled={settings.sendWithEnter}
              onChange={(v) => update({ sendWithEnter: v })}
              isDark={isDark}
            />
            <ToggleItem
              label={lang === 'de' ? 'Zeitstempel anzeigen' : 'Show timestamps'}
              desc={lang === 'de' ? 'Zeige Uhrzeit bei Nachrichten' : 'Show time on messages'}
              enabled={settings.showTimestamps}
              onChange={(v) => update({ showTimestamps: v })}
              isDark={isDark}
            />
            <ToggleItem
              label={lang === 'de' ? 'Token Count anzeigen' : 'Show token count'}
              desc={lang === 'de' ? 'Zeige Tokens bei Antworten' : 'Show tokens on responses'}
              enabled={settings.showTokenCount}
              onChange={(v) => update({ showTokenCount: v })}
              isDark={isDark}
            />
            
            {/* Personality Setting */}
            <SettingItem label={lang === 'de' ? 'Persönlichkeit' : 'Personality'} isDark={isDark}>
              <select
                value={settings.personality || 'balanced'}
                onChange={(e) => update({ personality: e.target.value as any })}
                className={`px-3 py-2 rounded-lg text-sm border ${isDark ? 'bg-dark-input border-dark-border text-dark-text' : 'bg-light-input border-light-border text-light-text'}`}
              >
                <option value="balanced">{lang === 'de' ? 'Ausgewogen (Standard)' : 'Balanced (Default)'}</option>
                <option value="professional">{lang === 'de' ? 'Professionell' : 'Professional'}</option>
                <option value="friendly">{lang === 'de' ? 'Freundlich' : 'Friendly'}</option>
                <option value="concise">{lang === 'de' ? 'Kurz & Knapp' : 'Concise'}</option>
                <option value="creative">{lang === 'de' ? 'Kreativ' : 'Creative'}</option>
              </select>
            </SettingItem>
          </div>
        </div>
      </div>
    );
  }

  // Data settings
  if (section === 'data') {
    return (
      <div className="flex flex-col h-full">
        <Header title={lang === 'de' ? 'Daten' : 'Data'} isDark={isDark} onBack={() => setSection('main')} />
        <div className="flex-1 overflow-y-auto">
          <div className="max-w-xl mx-auto px-4 py-4">
            <button
              onClick={() => setShowDeleteConfirm(true)}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-colors ${isDark ? 'hover:bg-red-900/10' : 'hover:bg-red-50'}`}
            >
              <div className="w-9 h-9 rounded-lg flex items-center justify-center bg-red-500/10">
                <Trash2 size={18} className="text-red-500" />
              </div>
              <div className="flex-1 text-left">
                <div className="text-sm font-medium text-red-500">{lang === 'de' ? 'Alle Chats löschen' : 'Delete all chats'}</div>
                <div className={`text-xs ${isDark ? 'text-dark-text-secondary' : 'text-light-text-secondary'}`}>
                  {lang === 'de' ? 'Löscht deinen gesamten Verlauf' : 'Removes all your chat history'}
                </div>
              </div>
            </button>

            <AnimatePresence>
              {showDeleteConfirm && (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 10 }}
                  className={`mt-4 p-4 rounded-xl border ${isDark ? 'border-red-900/50 bg-red-900/10' : 'border-red-200 bg-red-50'}`}
                >
                  <p className={`text-sm mb-3 ${isDark ? 'text-dark-text' : 'text-light-text'}`}>
                    {lang === 'de' ? 'Fr willst du wirklich alles löschen? 💀' : 'Fr you wanna delete everything? 💀'}
                  </p>
                  <div className="flex gap-2">
                    <button
                      onClick={() => {
                        localStorage.removeItem('mody-chat-threads');
                        localStorage.removeItem('shadow-chat-threads');
                        setShowDeleteConfirm(false);
                        window.location.reload();
                      }}
                      className="px-4 py-2 rounded-lg bg-red-500 text-white text-sm font-medium hover:bg-red-400"
                    >
                      {lang === 'de' ? 'Ja, löschen' : 'Yes, delete'}
                    </button>
                    <button
                      onClick={() => setShowDeleteConfirm(false)}
                      className={`px-4 py-2 rounded-lg text-sm ${isDark ? 'bg-dark-input text-dark-text-secondary' : 'bg-light-input text-light-text-secondary'}`}
                    >
                      {lang === 'de' ? 'Abbrechen' : 'Cancel'}
                    </button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
        <UnlockModal isOpen={showUnlockModal} onClose={() => setShowUnlockModal(false)} onUnlock={onUnlockTokens} lang={lang} isDark={isDark} />
      </div>
    );
  }

  return null;
}

function Header({ title, isDark, onBack }: { title: string; isDark: boolean; onBack?: () => void }) {
  return (
    <div className={`h-[52px] px-4 flex items-center gap-3 border-b flex-shrink-0 ${isDark ? 'border-dark-border' : 'border-light-border'}`}>
      {onBack && (
        <button onClick={onBack} className={`p-1.5 -ml-1.5 rounded-lg transition-colors ${isDark ? 'hover:bg-white/5 text-dark-text-secondary' : 'hover:bg-black/5 text-light-text-secondary'}`}>
          <ArrowLeft size={18} />
        </button>
      )}
      <span className={`text-sm font-medium ${isDark ? 'text-dark-text' : 'text-light-text'}`}>{title}</span>
    </div>
  );
}

function SettingItem({ label, isDark, children }: { label: string; isDark: boolean; children: React.ReactNode }) {
  return (
    <div className={`flex items-center justify-between py-4 border-b ${isDark ? 'border-dark-border/50' : 'border-light-border/50'}`}>
      <span className={`text-sm ${isDark ? 'text-dark-text' : 'text-light-text'}`}>{label}</span>
      {children}
    </div>
  );
}

function ToggleItem({ label, desc, enabled, onChange, isDark }: { label: string; desc: string; enabled: boolean; onChange: (v: boolean) => void; isDark: boolean }) {
  return (
    <div className={`flex items-center justify-between py-4 border-b ${isDark ? 'border-dark-border/50' : 'border-light-border/50'}`}>
      <div>
        <div className={`text-sm ${isDark ? 'text-dark-text' : 'text-light-text'}`}>{label}</div>
        <div className={`text-xs mt-0.5 ${isDark ? 'text-dark-text-secondary' : 'text-light-text-secondary'}`}>{desc}</div>
      </div>
      <button
        onClick={() => onChange(!enabled)}
        className={`relative w-11 h-6 rounded-full transition-colors ${enabled ? 'bg-accent' : isDark ? 'bg-dark-border' : 'bg-light-border'}`}
      >
        <motion.div animate={{ x: enabled ? 20 : 2 }} transition={{ type: 'spring', stiffness: 500, damping: 30 }} className="absolute top-1 w-4 h-4 rounded-full bg-white shadow-sm" />
      </button>
    </div>
  );
}

function UnlockModal({ isOpen, onClose, onUnlock, lang, isDark }: { isOpen: boolean; onClose: () => void; onUnlock: () => void; lang: Language; isDark: boolean }) {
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
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 p-4"
        >
          <motion.div
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.9, opacity: 0 }}
            className={`w-full max-w-sm rounded-2xl border p-6 ${isDark ? 'bg-dark-sidebar border-dark-border' : 'bg-white border-light-border'}`}
          >
            {stage === 'price' && (
              <div className="text-center">
                <button onClick={close} className={`absolute top-4 right-4 p-1 rounded-lg ${isDark ? 'hover:bg-white/5 text-dark-text-secondary' : 'hover:bg-black/5 text-light-text-secondary'}`}><X size={18} /></button>
                <div className="text-5xl mb-4">💀</div>
                <h2 className={`text-xl font-bold mb-2 ${isDark ? 'text-dark-text' : 'text-light-text'}`}>
                  {lang === 'de' ? 'bruh keine tokens mehr 💀' : 'bruh no tokens left 💀'}
                </h2>
                <p className={`text-sm mb-6 ${isDark ? 'text-dark-text-secondary' : 'text-light-text-secondary'}`}>
                  {lang === 'de' ? 'deine free tokens sind weg no cap' : 'your free tokens are gone no cap'}
                </p>
                <div className={`rounded-xl border p-4 mb-4 ${isDark ? 'border-amber-500/30 bg-amber-500/5' : 'border-amber-200 bg-amber-50'}`}>
                  <div className="text-xs text-amber-500 font-medium mb-1">Premium Unlimited</div>
                  <div className={`text-3xl font-bold ${isDark ? 'text-dark-text' : 'text-light-text'}`}>€10,000</div>
                  <div className={`text-xs ${isDark ? 'text-dark-text-secondary' : 'text-light-text-secondary'}`}>/month</div>
                </div>
                <button onClick={handleNext} className="w-full py-3 rounded-xl bg-amber-500 text-black font-medium text-sm hover:bg-amber-400">
                  {lang === 'de' ? 'Jetzt kaufen 💸' : 'Buy now 💸'}
                </button>
              </div>
            )}
            {stage === 'joke' && (
              <div className="text-center">
                <div className="text-5xl mb-4">😭</div>
                <h2 className={`text-xl font-bold mb-2 ${isDark ? 'text-dark-text' : 'text-light-text'}`}>
                  {lang === 'de' ? 'nah spaß haha 😭' : 'nah jk haha 😭'}
                </h2>
                <p className={`text-sm mb-6 ${isDark ? 'text-dark-text-secondary' : 'text-light-text-secondary'}`}>
                  {lang === 'de' ? '€10,000?? bruh wir sind doch nicht verrückt 💀' : '€10,000?? bruh we ain\'t that crazy 💀'}
                </p>
                <button onClick={handleNext} className="w-full py-3 rounded-xl bg-accent text-white font-medium text-sm hover:bg-accent-hover">
                  {lang === 'de' ? 'Zeig mir den echten Preis' : 'Show me the real price'}
                </button>
              </div>
            )}
            {stage === 'free' && (
              <div className="text-center">
                <div className="w-16 h-16 rounded-full bg-accent/10 flex items-center justify-center mx-auto mb-4"><Zap size={32} className="text-accent" /></div>
                <h2 className={`text-xl font-bold mb-2 ${isDark ? 'text-dark-text' : 'text-light-text'}`}>
                  {lang === 'de' ? 'deadass kostenlos 🤝' : 'deadass free 🤝'}
                </h2>
                <p className={`text-sm mb-2 ${isDark ? 'text-dark-text-secondary' : 'text-light-text-secondary'}`}>
                  {lang === 'de' ? 'keine kreditkarte, kein abo, kein catch' : 'no credit card, no subscription, no catch'}
                </p>
                <p className={`text-sm mb-6 ${isDark ? 'text-dark-text-secondary' : 'text-light-text-secondary'}`}>
                  {lang === 'de' ? 'wir sind einfach built different 🔥' : 'we just built different 🔥'}
                </p>
                <div className={`rounded-xl border p-4 mb-4 ${isDark ? 'border-accent/30 bg-accent/5' : 'border-accent/20 bg-emerald-50'}`}>
                  <div className="flex items-center justify-between">
                    <span className={`text-sm ${isDark ? 'text-dark-text' : 'text-light-text'}`}>Unlimited Tokens</span>
                    <div className="flex items-baseline gap-2">
                      <span className="text-2xl font-bold text-accent">€0</span>
                      <span className={`text-xs line-through ${isDark ? 'text-dark-text-secondary' : 'text-light-text-secondary'}`}>€10,000</span>
                    </div>
                  </div>
                </div>
                <button onClick={handleNext} className="w-full py-3 rounded-xl bg-accent text-white font-medium text-sm hover:bg-accent-hover">
                  {lang === 'de' ? 'AKTIVIEREN 🚀' : 'ACTIVATE 🚀'}
                </button>
              </div>
            )}
            {stage === 'done' && (
              <div className="text-center py-4">
                <div className="text-5xl mb-4">🔥</div>
                <h2 className={`text-xl font-bold mb-2 ${isDark ? 'text-dark-text' : 'text-light-text'}`}>
                  {lang === 'de' ? 'UNLIMITED ACTIVATED 🔥' : 'UNLIMITED ACTIVATED 🔥'}
                </h2>
                <p className={`text-sm ${isDark ? 'text-dark-text-secondary' : 'text-light-text-secondary'}`}>
                  {lang === 'de' ? 'du bist goated fr fr' : 'you\'re goated fr fr'}
                </p>
                <div className="flex items-center justify-center gap-2 mt-4 text-accent">
                  <Check size={20} />
                  <span className="font-bold">UNLIMITED ∞</span>
                </div>
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
