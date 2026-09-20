'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { PanelLeft } from 'lucide-react';
import { motion } from 'framer-motion';
import Sidebar, { type AppMode } from './Sidebar';
import ChatInput from './ChatInput';
import MessageBubble from './MessageBubble';
import WelcomeScreen from './WelcomeScreen';
import TypingIndicator from './TypingIndicator';
import EvilChatView from './EvilChatView';
import ComingSoon from './ComingSoon';
import SettingsView from './SettingsView';
import TokenPopup from './TokenPopup';
import TokenLiquid from '@/components/ui/TokenLiquid';
import VoiceCallOverlay from './VoiceCallOverlay';

import TopNav from './TopNav';
import type { ChatThread, ChatMessage, UserSettings } from '@/lib/types';
import { DEFAULT_SETTINGS } from '@/lib/types';
import { getSettings, saveSettings } from '@/lib/settingsStore';
import { t } from '@/lib/i18n';
import {
  getThreads, saveThreads, getEvilThreads, saveEvilThreads, createThread, addMessageToThread,
  updateLastAssistantMessage, deleteThread,
} from '@/lib/chatStore';
import { generateId, estimateTokens } from '@/lib/utils';

export default function ChatView() {
  const [threads, setThreads] = useState<ChatThread[]>([]);
  const [activeThreadId, setActiveThreadId] = useState<string | null>(null);
  const [evilThreads, setEvilThreads] = useState<ChatThread[]>([]);
  const [activeEvilThreadId, setActiveEvilThreadId] = useState<string | null>(null);
  const [input, setInput] = useState('');
  const [isStreaming, setIsStreaming] = useState(false);
  const [isWaiting, setIsWaiting] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [activeMode, setActiveMode] = useState<AppMode>('chat');
  const [mounted, setMounted] = useState(false);
  const [settings, setSettings] = useState<UserSettings>(DEFAULT_SETTINGS);
  const [showTokenPopup, setShowTokenPopup] = useState(false);
  const [voiceCall, setVoiceCall] = useState<{ active: boolean; listening: boolean; speaking: boolean; stop: () => void; toggleMute: () => void } | null>(null);


  const messagesEndRef = useRef<HTMLDivElement>(null);
  const abortControllerRef = useRef<AbortController | null>(null);
  const streamContentRef = useRef('');
  const lastSpokenMessageIdRef = useRef<string | null>(null);

  useEffect(() => {
    setMounted(true);
    setThreads(getThreads());
    setEvilThreads(getEvilThreads());
    setSettings(getSettings());

    if (typeof window !== 'undefined' && window.innerWidth < 768) setSidebarOpen(false);
  }, []);

  useEffect(() => { if (mounted) saveThreads(threads); }, [threads, mounted]);
  useEffect(() => { if (mounted) saveEvilThreads(evilThreads); }, [evilThreads, mounted]);
  useEffect(() => { if (mounted) saveSettings(settings); }, [settings, mounted]);

  const scrollToBottom = useCallback(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: isStreaming ? 'auto' : 'smooth' });
  }, [isStreaming]);

  useEffect(() => { scrollToBottom(); }, [threads, isWaiting, scrollToBottom]);

  const activeThread = threads.find(t => t.id === activeThreadId) || null;

  useEffect(() => {
    if (!voiceCall?.active || isStreaming || isWaiting || !activeThread) return;
    const lastMessage = activeThread.messages[activeThread.messages.length - 1];
    if (!lastMessage || lastMessage.role !== 'assistant' || !lastMessage.content.trim()) return;
    if (lastSpokenMessageIdRef.current === lastMessage.id) return;
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;

    lastSpokenMessageIdRef.current = lastMessage.id;
    window.speechSynthesis.cancel();
    const spokenText = lastMessage.content
      .replace(/```[\s\S]*?```/g, ' ')
      .replace(/`[^`]*`/g, ' ')
      .replace(/https?:\/\/\S+/g, ' ')
      .replace(/[#*_~>|]/g, ' ')
      .replace(/[\p{Extended_Pictographic}\p{Emoji_Presentation}\uFE0F]/gu, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    if (!spokenText) return;

    const utterance = new SpeechSynthesisUtterance(spokenText);
    const voices = window.speechSynthesis.getVoices();
    const preferredVoice = voices.find(voice => voice.lang.toLowerCase().startsWith(settings.language.toLowerCase()))
      ?? voices.find(voice => /natural|neural|premium|enhanced|google|microsoft/i.test(voice.name) && voice.lang.toLowerCase().startsWith('en'))
      ?? voices.find(voice => voice.lang.toLowerCase().startsWith('en'));
    if (preferredVoice) utterance.voice = preferredVoice;
    utterance.lang = preferredVoice?.lang ?? (settings.language === 'de' ? 'de-DE' : 'en-US');
    utterance.rate = 0.94;
    utterance.pitch = 0.98;
    utterance.volume = 1;
    setVoiceCall(current => current ? { ...current, speaking: true } : current);
    utterance.onend = () => setVoiceCall(current => current ? { ...current, speaking: false } : current);
    window.speechSynthesis.speak(utterance);
  }, [activeThread, isStreaming, isWaiting, voiceCall?.active]);

  // Online stats ping
  useEffect(() => {
    const userId = localStorage.getItem('mody_uid') || Math.random().toString(36).slice(2);
    localStorage.setItem('mody_uid', userId);
    const ping = () => fetch(`/api/stats?action=ping&userId=${userId}`).catch(() => {});
    ping();
    const interval = setInterval(ping, 10000);
    return () => clearInterval(interval);
  }, []);

  const lang = settings.language;

  const handleVoiceCallChange = useCallback((state: { active: boolean; listening: boolean; stop: () => void; toggleMute: () => void }) => {
    setVoiceCall(current => ({ ...state, speaking: current?.speaking ?? false }));
  }, []);

  const handleSettingsChange = useCallback((s: UserSettings) => setSettings(s), []);
  const handleUnlockTokens = useCallback(() => setSettings(p => ({ ...p, unlimitedTokens: true, tokensRemaining: 999999 })), []);

  const consumeTokens = useCallback((_text: string) => true, []);

  const handleNewChat = useCallback(() => {
    if (activeMode === 'evil') {
      const t = createThread();
      setEvilThreads(prev => [t, ...prev]);
      setActiveEvilThreadId(t.id);
    } else {
      if (activeMode !== 'chat') setActiveMode('chat');
      const t = createThread();
      setThreads(prev => [t, ...prev]);
      setActiveThreadId(t.id);
    }
  }, [activeMode]);

  const handleSelectThread = useCallback((id: string) => {
    if (activeMode === 'evil') {
      setActiveEvilThreadId(id);
    } else {
      setActiveThreadId(id);
      setActiveMode('chat');
    }
    if (window.innerWidth < 768) setSidebarOpen(false);
  }, [activeMode]);

  const handleDeleteThread = useCallback((id: string) => {
    if (activeMode === 'evil') {
      setEvilThreads(prev => deleteThread(prev, id));
      if (activeEvilThreadId === id) setActiveEvilThreadId(null);
    } else {
      setThreads(prev => deleteThread(prev, id));
      if (activeThreadId === id) setActiveThreadId(null);
    }
  }, [activeMode, activeThreadId, activeEvilThreadId]);

  const handleModeChange = useCallback((mode: AppMode) => {
    setActiveMode(mode);
    if (window.innerWidth < 768) setSidebarOpen(false);
  }, []);

  const handleLike = useCallback((threadId: string, msgId: string) => {
    setThreads(prev => prev.map(t => t.id !== threadId ? t : { ...t, messages: t.messages.map(m => m.id !== msgId ? m : { ...m, liked: !m.liked, disliked: false }) }));
  }, []);

  const handleDislike = useCallback((threadId: string, msgId: string) => {
    setThreads(prev => prev.map(t => t.id !== threadId ? t : { ...t, messages: t.messages.map(m => m.id !== msgId ? m : { ...m, disliked: !m.disliked, liked: false }) }));
  }, []);

  const sendMessage = useCallback(async (content: string, threadId: string, images?: string[]) => {
    const userMessage: ChatMessage = { id: generateId(), role: 'user', content, images, timestamp: Date.now() };
    setThreads(prev => addMessageToThread(prev, threadId, userMessage));
    setInput('');
    setIsWaiting(true);
    const assistantMessage: ChatMessage = { id: generateId(), role: 'assistant', content: '', timestamp: Date.now() };
    const currentThread = threads.find(t => t.id === threadId);
    const allMessages = [
      ...(currentThread?.messages || []).map(m => ({ role: m.role, content: m.content, images: m.images })),
      { role: 'user' as const, content, images },
    ];
    try {
      const controller = new AbortController();
      abortControllerRef.current = controller;
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: allMessages, personality: settings.personality || 'balanced' }),
        signal: controller.signal,
      });
      if (!response.ok) {
    const errorBody = await response.json().catch(() => null);
    throw new Error(errorBody?.error || `Chat request failed (${response.status})`);
  }
      setIsWaiting(false);
      setIsStreaming(true);
      setThreads(prev => addMessageToThread(prev, threadId, assistantMessage));
      const reader = response.body?.getReader();
      if (!reader) throw new Error('No reader');
      const decoder = new TextDecoder();
      streamContentRef.current = '';
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        const chunk = decoder.decode(value, { stream: true });
        for (const line of chunk.split('\n')) {
          const trimmed = line.trim();
          if (!trimmed || !trimmed.startsWith('data: ')) continue;
          const data = trimmed.slice(6);
          if (data === '[DONE]') continue;
          try {
            const parsed = JSON.parse(data);
            if (parsed.content) {
              streamContentRef.current += parsed.content;
              setThreads(prev => updateLastAssistantMessage(prev, threadId, streamContentRef.current));
            }
          } catch {}
        }
      }
      consumeTokens(streamContentRef.current);
    } catch (err) {
      if (!(err instanceof Error && err.name === 'AbortError')) {
        const errorMessage = err instanceof Error && err.message ? err.message : 'The AI service is temporarily unavailable.';
        const errorMsg: ChatMessage = { id: generateId(), role: 'assistant', content: errorMessage, timestamp: Date.now() };
        setThreads(prev => {
          const thread = prev.find(t => t.id === threadId);
          if (thread?.messages[thread.messages.length - 1]?.role === 'assistant' && thread.messages[thread.messages.length - 1].content === '') {
            return addMessageToThread(prev.map(t => t.id !== threadId ? t : { ...t, messages: t.messages.slice(0, -1) }), threadId, errorMsg);
          }
          return addMessageToThread(prev, threadId, errorMsg);
        });
      }
    } finally {
      setIsStreaming(false);
      setIsWaiting(false);
      abortControllerRef.current = null;
    }
  }, [threads, consumeTokens, settings]);

  const handleSubmit = useCallback((images?: string[], content?: string) => {
    const trimmed = (content ?? input).trim();
    if ((!trimmed && (!images || images.length === 0)) || isStreaming) return;
    let threadId = activeThreadId;
    if (!threadId) {
      const newThread = createThread();
      threadId = newThread.id;
      setThreads(prev => [newThread, ...prev]);
      setActiveThreadId(threadId);
    }
    sendMessage(trimmed, threadId, images);
  }, [input, isStreaming, activeThreadId, sendMessage, settings]);

  const handleStop = useCallback(() => {
    abortControllerRef.current?.abort();
    setIsStreaming(false);
    setIsWaiting(false);
  }, []);

  const handleRegenerate = useCallback(() => {
    if (!activeThread || activeThread.messages.length < 2) return;
    const lastUserMsg = [...activeThread.messages].reverse().find(m => m.role === 'user');
    if (!lastUserMsg) return;
    setThreads(prev => prev.map(t => {
      if (t.id !== activeThread.id) return t;
      const msgs = [...t.messages];
      if (msgs[msgs.length - 1]?.role === 'assistant') msgs.pop();
      return { ...t, messages: msgs };
    }));
    sendMessage(lastUserMsg.content, activeThread.id);
  }, [activeThread, sendMessage]);

  const handlePromptClick = useCallback((prompt: string) => {
    const newThread = createThread();
    setThreads(prev => [newThread, ...prev]);
    setActiveThreadId(newThread.id);
    setTimeout(() => sendMessage(prompt, newThread.id), 50);
  }, [sendMessage, settings]);

  if (!mounted) return <div className="flex h-dvh" style={{ background: '#000' }} />;



  const sidebarProps = {
    threads: activeMode === 'evil' ? evilThreads : threads, 
    activeThreadId: activeMode === 'evil' ? activeEvilThreadId : activeThreadId, 
    onSelectThread: handleSelectThread, onNewChat: handleNewChat,
    onDeleteThread: handleDeleteThread, isOpen: sidebarOpen, onClose: () => setSidebarOpen(false),
    activeMode, onModeChange: handleModeChange, settings,
  };

  const topNav = <TopNav activeMode={activeMode} onModeChange={setActiveMode} language={lang} />;

  const header = (
    <header
      className="flex items-center justify-between px-3 py-2.5 sm:px-6 sm:py-4 shrink-0 relative z-20"
      style={{ borderBottom: '1px solid rgba(255,255,255,0.04)' }}
    >
      {!sidebarOpen ? (
        <button
          onClick={() => setSidebarOpen(true)}
          className="p-2 rounded-lg transition-all duration-200 cursor-pointer"
          style={{ color: 'rgba(255,255,255,0.3)' }}
          onMouseEnter={e => { (e.currentTarget as HTMLElement).style.color = 'rgba(255,255,255,0.8)'; (e.currentTarget as HTMLElement).style.background = 'rgba(255,255,255,0.05)'; }}
          onMouseLeave={e => { (e.currentTarget as HTMLElement).style.color = 'rgba(255,255,255,0.3)'; (e.currentTarget as HTMLElement).style.background = 'transparent'; }}
        >
          <PanelLeft size={16} />
        </button>
      ) : <div className="w-8" />}

      <div className="flex-1 flex justify-center min-w-0 mx-4 overflow-x-auto relative">
        {topNav}
      </div>

      <div className="w-8" />
    </header>
  );

  // ── LAYOUT SHELL ─────────────────────────────────────────────
  const shell = (content: React.ReactNode, showInput = false) => (
    <>

      <div className="flex h-dvh relative overflow-hidden bg-black text-white selection:bg-white/20 selection:text-white">
        
        {/* Liquid glass ambient blobs */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none z-0">
          <div className="absolute top-[-10%] right-[-5%] w-[600px] h-[600px] liquid-morph bg-blue-500/[0.04] blur-[100px] aurora" />
          <div className="absolute bottom-[-10%] left-[-5%] w-[700px] h-[700px] liquid-morph bg-violet-500/[0.04] blur-[120px] aurora" style={{ animationDelay: '2s', animationDuration: '15s' }} />
          <div className="absolute top-[40%] left-[50%] w-[400px] h-[400px] liquid-morph bg-cyan-400/[0.025] blur-[80px] aurora" style={{ animationDelay: '4s', animationDuration: '12s' }} />
        </div>

        <Sidebar {...sidebarProps} />
        <div className="flex-1 flex flex-col min-w-0 min-h-0 h-full relative z-10">
          {header}
          <div className="flex-1 overflow-y-auto">
            {content}
          </div>
          {showInput && (
            <div className="shrink-0 py-3 sm:py-8 bg-gradient-to-t from-black via-black/80 to-transparent">
              <ChatInput value={input} onChange={setInput} onSubmit={handleSubmit} onStop={handleStop} isStreaming={isStreaming} language={lang} onVoiceCallChange={handleVoiceCallChange} voiceCallSpeaking={voiceCall?.speaking ?? false} />
            </div>
          )}
        </div>
        <TokenPopup isOpen={showTokenPopup} onClose={() => setShowTokenPopup(false)} onUnlock={handleUnlockTokens} language={lang} />
        {voiceCall?.active && <VoiceCallOverlay isListening={voiceCall.listening} isSpeaking={voiceCall.speaking} language={lang} onEnd={voiceCall.stop} onToggleMute={voiceCall.toggleMute} />}
      </div>
    </>
  );

  // ── MODES ─────────────────────────────────────────────────────
  if (activeMode === 'video' || activeMode === 'more') {
    return shell(<ComingSoon module={activeMode} language={lang} />);
  }

  if (activeMode === 'settings') {
    return shell(<SettingsView settings={settings} onSettingsChange={handleSettingsChange} onUnlockTokens={handleUnlockTokens} />);
  }

  if (activeMode === 'evil') {
    return shell(
      <EvilChatView 
        settings={settings} 
        threads={evilThreads}
        setThreads={setEvilThreads}
        activeThreadId={activeEvilThreadId}
        setActiveThreadId={setActiveEvilThreadId}
        onTokensEmpty={() => setShowTokenPopup(true)} 
        onConsumeTokens={consumeTokens} 
      />
    );
  }

  // ── NORMAL CHAT ───────────────────────────────────────────────
  return shell(
    <div className="h-full flex flex-col">
      {!activeThread || activeThread.messages.length === 0 ? (
        <WelcomeScreen onPromptClick={handlePromptClick} language={lang} />
      ) : (
        <div className="flex-1 overflow-y-auto">
          <div className="pb-6 pt-4">
            {activeThread.messages.map((message, idx) => (
              <MessageBubble
                key={message.id}
                message={message}
                isStreaming={isStreaming && idx === activeThread.messages.length - 1 && message.role === 'assistant'}
                isLast={idx === activeThread.messages.length - 1 && message.role === 'assistant'}
                onRegenerate={handleRegenerate}
                onLike={() => handleLike(activeThread.id, message.id)}
                onDislike={() => handleDislike(activeThread.id, message.id)}
                settings={settings}
              />
            ))}
            {isWaiting && <TypingIndicator />}
            <div ref={messagesEndRef} className="h-8" />
          </div>
        </div>
      )}
    </div>,
    true // showInput
  );
}
