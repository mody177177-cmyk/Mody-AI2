'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Globe,
  MessageSquare,
  Shield,
  Trash2,
  ChevronRight,
  ArrowLeft
} from 'lucide-react';
import type { Language, UserSettings } from '@/lib/types';
import JellySlider from '../ui/JellySlider';

interface SettingsViewProps {
  settings: UserSettings;
  onSettingsChange: (settings: UserSettings) => void;
}

type SettingsSection = 'main' | 'general' | 'chat' | 'data';

export default function SettingsView({ settings, onSettingsChange }: SettingsViewProps) {
  const lang = settings.language;
  const [section, setSection] = useState<SettingsSection>('main');
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  const update = (partial: Partial<UserSettings>) => onSettingsChange({ ...settings, ...partial });
  const modyModels = lang === 'de'
    ? [
        { name: 'MODY Fast', description: 'Schnelle Antworten für alltägliche Aufgaben.' },
        { name: 'MODY Thinking', description: 'Sorgfältige Analyse für komplexe Fragen.' },
        { name: 'MODY Evil', description: 'Ein direkter Gesprächsstil für klare Rückmeldungen.' },
      ]
    : [
        { name: 'MODY Fast', description: 'Quick replies for everyday tasks.' },
        { name: 'MODY Thinking', description: 'Careful reasoning for complex questions.' },
        { name: 'MODY Evil', description: 'A direct conversational style for candid feedback.' },
      ];

  const sections = [
    { id: 'general' as const, icon: Globe, label: lang === 'de' ? 'Allgemein' : 'General', desc: lang === 'de' ? 'Sprache und Anzeigename' : 'Language and display name' },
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
                
                <section aria-labelledby="mody-models-title" className="rounded-2xl border border-[var(--border)] bg-[var(--bg-2)] p-5">
                  <h2 id="mody-models-title" className="text-base font-bold">
                    {lang === 'de' ? 'MODY-Modelle' : 'MODY models'}
                  </h2>
                  <p className="mt-1 text-sm text-[var(--text-secondary)]">
                    {lang === 'de' ? 'Wähle dein Modell direkt im Chat aus.' : 'Choose a model directly in the chat.'}
                  </p>
                  <ul className="mt-4 space-y-3">
                    {modyModels.map((model) => (
                      <li key={model.name} className="rounded-xl border border-[var(--border)] bg-[var(--bg)]/60 p-3">
                        <h3 className="text-sm font-semibold">{model.name}</h3>
                        <p className="mt-1 text-xs leading-5 text-[var(--text-secondary)]">{model.description}</p>
                      </li>
                    ))}
                  </ul>
                </section>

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
                    <option value="en">English</option>
                    <option value="de">Deutsch</option>
                  </select>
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
                    {lang === 'de' ? 'Kreativität' : 'Creativity'}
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
                    label={lang === 'de' ? 'Leiser Antwortton' : 'Quiet completion sound'}
                    desc={lang === 'de' ? 'Kurzer Ton, wenn die Antwort fertig ist' : 'Play a soft tone when a reply is complete'}
                    enabled={settings.completionSound}
                    onChange={(v) => update({ completionSound: v })}
                    isLast
                  />
                </div>
                
                <SettingItem label={lang === 'de' ? 'MODY-Antwortstil' : 'MODY response style'}>
                  <select
                    value={settings.personality || 'balanced'}
                    onChange={(e) => update({ personality: e.target.value as any })}
                    className="px-4 py-2.5 rounded-xl text-sm font-medium bg-[var(--bg-3)] border border-[var(--border)] focus:outline-none focus:ring-2 focus:ring-purple-500/50"
                  >
                    <option value="balanced">{lang === 'de' ? 'Ausgewogen' : 'Balanced'}</option>
                    <option value="professional">{lang === 'de' ? 'Professionell' : 'Professional'}</option>
                    <option value="friendly">{lang === 'de' ? 'Freundlich' : 'Friendly'}</option>
                    <option value="concise">{lang === 'de' ? 'Kurz & Knapp' : 'Concise'}</option>
                    <option value="creative">{lang === 'de' ? 'Kreativ' : 'Creative'}</option>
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
        type="button"
        onClick={() => onChange(!enabled)}
        aria-label={label}
        aria-pressed={enabled}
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
