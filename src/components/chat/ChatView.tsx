'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { PanelLeft } from 'lucide-react';
import { useTheme } from '@/components/providers/ThemeProvider';
import Sidebar, { type AppMode } from './Sidebar';
import ChatInput from './ChatInput';
import MessageBubble from './MessageBubble';
import WelcomeScreen from './WelcomeScreen';
import TypingIndicator from './TypingIndicator';
import EvilChatView from './EvilChatView';
import ComingSoon from './ComingSoon';
import CodeAIView from './CodeAIView';
import SettingsView from './SettingsView';
import TokenPopup from './TokenPopup';
import DiscordGate from './DiscordGate';
import type { ChatThread, ChatMessage, UserSettings } from '@/lib/types';
import { DEFAULT_SETTINGS } from '@/lib/types';
import { getSettings, saveSettings } from '@/lib/settingsStore';
import { t } from '@/lib/i18n';
import {
  getThreads,
  saveThreads,
  createThread,
  addMessageToThread,
  updateLastAssistantMessage,
  deleteThread,
} from '@/lib/chatStore';
import { generateId, estimateTokens } from '@/lib/utils';

export default function ChatView() {
  const { theme } = useTheme();
  const isDark = theme === 'dark';

  const [threads, setThreads] = useState<ChatThread[]>([]);
  const [activeThreadId, setActiveThreadId] = useState<string | null>(null);
  const [input, setInput] = useState('');
  const [isStreaming, setIsStreaming] = useState(false);
  const [isWaiting, setIsWaiting] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [activeMode, setActiveMode] = useState<AppMode>('chat');
  const [mounted, setMounted] = useState(false);
  const [settings, setSettings] = useState<UserSettings>(DEFAULT_SETTINGS);
  const [showTokenPopup, setShowTokenPopup] = useState(false);
  const [hasJoinedDiscord, setHasJoinedDiscord] = useState(true);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const abortControllerRef = useRef<AbortController | null>(null);
  const streamContentRef = useRef('');

  useEffect(() => {
    setMounted(true);
    setThreads(getThreads());
    setSettings(getSettings());
    if (localStorage.getItem('mody-joined-discord') !== 'true') setHasJoinedDiscord(false);
    if (typeof window !== 'undefined' && window.innerWidth < 768) setSidebarOpen(false);
  }, []);

  useEffect(() => { if (mounted) saveThreads(threads); }, [threads, mounted]);
  useEffect(() => { if (mounted) saveSettings(settings); }, [settings, mounted]);

  const scrollToBottom = useCallback(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: isStreaming ? 'auto' : 'smooth' });
  }, [isStreaming]);

  useEffect(() => { scrollToBottom(); }, [threads, isWaiting, scrollToBottom]);

  const activeThread = threads.find((t) => t.id === activeThreadId) || null;
  const lang = settings.language;

  const handleSettingsChange = useCallback((newSettings: UserSettings) => {
    setSettings(newSettings);
  }, []);

  const handleUnlockTokens = useCallback(() => {
    setSettings((prev) => ({ ...prev, unlimitedTokens: true, tokensRemaining: 999999 }));
  }, []);

  const consumeTokens = useCallback((text: string) => {
    if (settings.unlimitedTokens) return true;
    const cost = estimateTokens(text);
    const remaining = settings.tokensRemaining - cost;
    if (remaining <= 0) {
      setSettings((prev) => ({ ...prev, tokensRemaining: 0 }));
      setShowTokenPopup(true);
      return false;
    }
    setSettings((prev) => ({ ...prev, tokensRemaining: remaining }));
    return true;
  }, [settings]);

  const handleNewChat = useCallback(() => {
    if (activeMode !== 'chat') { setActiveMode('chat'); }
    const newThread = createThread();
    setThreads((prev) => [newThread, ...prev]);
    setActiveThreadId(newThread.id);
  }, [activeMode]);

  const handleSelectThread = useCallback((id: string) => {
    setActiveThreadId(id);
    setActiveMode('chat');
    if (typeof window !== 'undefined' && window.innerWidth < 768) setSidebarOpen(false);
  }, []);

  const handleDeleteThread = useCallback((id: string) => {
    setThreads((prev) => deleteThread(prev, id));
    if (activeThreadId === id) setActiveThreadId(null);
  }, [activeThreadId]);

  const handleModeChange = useCallback((mode: AppMode) => {
    setActiveMode(mode);
    if (typeof window !== 'undefined' && window.innerWidth < 768) setSidebarOpen(false);
  }, []);

  const handleLike = useCallback((threadId: string, messageId: string) => {
    setThreads((prev) => prev.map((t) => t.id !== threadId ? t : { ...t, messages: t.messages.map((m) => m.id !== messageId ? m : { ...m, liked: !m.liked, disliked: false }) }));
  }, []);

  const handleDislike = useCallback((threadId: string, messageId: string) => {
    setThreads((prev) => prev.map((t) => t.id !== threadId ? t : { ...t, messages: t.messages.map((m) => m.id !== messageId ? m : { ...m, disliked: !m.disliked, liked: false }) }));
  }, []);

  const sendMessage = useCallback(async (content: string, threadId: string, images?: string[], isImageGen?: boolean) => {
    // Check tokens before sending
    if (!settings.unlimitedTokens && settings.tokensRemaining <= 0) {
      setShowTokenPopup(true);
      return;
    }

    if (isImageGen) {
      const userMessage: ChatMessage = { id: generateId(), role: 'user', content, timestamp: Date.now() };
      setThreads((prev) => addMessageToThread(prev, threadId, userMessage));
      setInput('');
      setIsWaiting(true);

      try {
        const seed = Math.floor(Math.random() * 999999);
        const params = new URLSearchParams({ prompt: content, width: '1024', height: '1024', seed: String(seed) });
        let blob: Blob | null = null;
        let retries = 0;
        
        while (retries < 15) {
          const res = await fetch(`/api/generate-image?${params.toString()}`);
          if (res.status === 503) {
            await new Promise(resolve => setTimeout(resolve, 5000));
            retries++;
            continue;
          }
          if (!res.ok) throw new Error('Failed to generate image');
          blob = await res.blob();
          break;
        }

        if (!blob) throw new Error('Timeout');

        const reader = new FileReader();
        reader.readAsDataURL(blob);
        reader.onloadend = () => {
          const base64data = reader.result as string;
          const assistantMessage: ChatMessage = { 
            id: generateId(), role: 'assistant', content: '✨ Image generated successfully!', images: [base64data], timestamp: Date.now() 
          };
          setThreads((prev) => addMessageToThread(prev, threadId, assistantMessage));
          setIsWaiting(false);
          consumeTokens('image generated consume tokens');
        };
      } catch (err) {
        setIsWaiting(false);
        const errorMsg: ChatMessage = { id: generateId(), role: 'assistant', content: 'Image generation failed. Please try again.', timestamp: Date.now() };
        setThreads((prev) => addMessageToThread(prev, threadId, errorMsg));
      }
      return;
    }

    const userMessage: ChatMessage = { id: generateId(), role: 'user', content, images, timestamp: Date.now() };
    setThreads((prev) => addMessageToThread(prev, threadId, userMessage));
    setInput('');
    setIsWaiting(true);

    const assistantMessage: ChatMessage = { id: generateId(), role: 'assistant', content: '', timestamp: Date.now() };
    const currentThread = threads.find((t) => t.id === threadId);
    const allMessages = [
      ...(currentThread?.messages || []).map((m) => ({ role: m.role, content: m.content, images: m.images })),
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

      if (!response.ok) throw new Error('Request failed');

      setIsWaiting(false);
      setIsStreaming(true);
      setThreads((prev) => addMessageToThread(prev, threadId, assistantMessage));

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
              setThreads((prev) => updateLastAssistantMessage(prev, threadId, streamContentRef.current));
            }
          } catch {}
        }
      }

      // Consume tokens after response
      consumeTokens(streamContentRef.current);
    } catch (err) {
      if (!(err instanceof Error && err.name === 'AbortError')) {
        const errorMsg: ChatMessage = { id: generateId(), role: 'assistant', content: 'Something went wrong. Please try again.', timestamp: Date.now() };
        setThreads((prev) => {
          const thread = prev.find((t) => t.id === threadId);
          if (thread?.messages[thread.messages.length - 1]?.role === 'assistant' && thread.messages[thread.messages.length - 1].content === '') {
            const updated = prev.map((t) => t.id !== threadId ? t : { ...t, messages: t.messages.slice(0, -1) });
            return addMessageToThread(updated, threadId, errorMsg);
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

  const handleSubmit = useCallback((images?: string[], isImageGen?: boolean) => {
    const trimmed = input.trim();
    if ((!trimmed && (!images || images.length === 0)) || isStreaming) return;
    if (!settings.unlimitedTokens && settings.tokensRemaining <= 0) { setShowTokenPopup(true); return; }

    let threadId = activeThreadId;
    if (!threadId) {
      const newThread = createThread();
      threadId = newThread.id;
      setThreads((prev) => [newThread, ...prev]);
      setActiveThreadId(threadId);
    }
    sendMessage(trimmed, threadId, images, isImageGen);
  }, [input, isStreaming, activeThreadId, sendMessage, settings]);

  const handleStop = useCallback(() => {
    abortControllerRef.current?.abort();
    setIsStreaming(false);
    setIsWaiting(false);
  }, []);

  const handleRegenerate = useCallback(() => {
    if (!activeThread || activeThread.messages.length < 2) return;
    const lastUserMsg = [...activeThread.messages].reverse().find((m) => m.role === 'user');
    if (!lastUserMsg) return;
    setThreads((prev) => prev.map((t) => {
      if (t.id !== activeThread.id) return t;
      const msgs = [...t.messages];
      if (msgs[msgs.length - 1]?.role === 'assistant') msgs.pop();
      return { ...t, messages: msgs };
    }));
    sendMessage(lastUserMsg.content, activeThread.id);
  }, [activeThread, sendMessage]);

  const handlePromptClick = useCallback((prompt: string) => {
    if (!settings.unlimitedTokens && settings.tokensRemaining <= 0) { setShowTokenPopup(true); return; }
    const newThread = createThread();
    setThreads((prev) => [newThread, ...prev]);
    setActiveThreadId(newThread.id);
    setTimeout(() => sendMessage(prompt, newThread.id), 50);
  }, [sendMessage, settings]);

  if (!mounted) return <div className={`flex h-dvh ${isDark ? 'bg-dark-bg' : 'bg-light-bg'}`}><div className="flex-1" /></div>;

  const handleUnlockDiscord = () => {
    localStorage.setItem('mody-joined-discord', 'true');
    setHasJoinedDiscord(true);
  };

  const sidebarProps = {
    threads, activeThreadId, onSelectThread: handleSelectThread, onNewChat: handleNewChat,
    onDeleteThread: handleDeleteThread, isOpen: sidebarOpen, onClose: () => setSidebarOpen(false),
    activeMode, onModeChange: handleModeChange, settings,
  };

  const headerBtn = !sidebarOpen && (
    <button onClick={() => setSidebarOpen(true)} className={`p-2 rounded-lg transition-colors ${isDark ? 'text-dark-text-secondary hover:text-dark-text hover:bg-white/5' : 'text-light-text-secondary hover:text-light-text hover:bg-black/5'}`}>
      <PanelLeft size={18} />
    </button>
  );



  // Coming Soon (video, more)
  if (activeMode === 'video' || activeMode === 'more') {
    return (
      <div className={`flex h-dvh ${isDark ? 'bg-dark-bg' : 'bg-light-bg'}`}>
        <Sidebar {...sidebarProps} />
        <div className="flex-1 flex flex-col min-w-0 h-full">
          <header className={`flex items-center h-[52px] px-3 flex-shrink-0 ${isDark ? 'border-dark-border' : 'border-light-border'}`}>
            {headerBtn}
          </header>
          <ComingSoon module={activeMode} language={lang} />
        </div>
        <TokenPopup isOpen={showTokenPopup} onClose={() => setShowTokenPopup(false)} onUnlock={handleUnlockTokens} language={lang} />
      </div>
    );
  }

  // Settings
  if (activeMode === 'settings') {
    return (
      <div className={`flex h-dvh ${isDark ? 'bg-dark-bg' : 'bg-light-bg'}`}>
        <Sidebar {...sidebarProps} />
        <div className="flex-1 flex flex-col min-w-0 h-full">
          {!sidebarOpen && (
            <div className="absolute top-3 left-3 z-10">{headerBtn}</div>
          )}
          <SettingsView settings={settings} onSettingsChange={handleSettingsChange} onUnlockTokens={handleUnlockTokens} />
        </div>
        <TokenPopup isOpen={showTokenPopup} onClose={() => setShowTokenPopup(false)} onUnlock={handleUnlockTokens} language={lang} />
      </div>
    );
  }

  // Code AI
  if (activeMode === 'code') {
    return (
      <div className={`flex h-dvh ${isDark ? 'bg-dark-bg' : 'bg-light-bg'}`}>
        <Sidebar {...sidebarProps} />
        <div className="flex-1 flex flex-col min-w-0 h-full overflow-hidden">
          <header className={`flex items-center h-[52px] px-3 flex-shrink-0 ${isDark ? 'border-dark-border' : 'border-light-border'}`}>
            {headerBtn}
          </header>
          <div className="flex-1 overflow-hidden">
            <CodeAIView language={lang} />
          </div>
        </div>
        <TokenPopup isOpen={showTokenPopup} onClose={() => setShowTokenPopup(false)} onUnlock={handleUnlockTokens} language={lang} />
      </div>
    );
  }

  // Evil
  if (activeMode === 'evil') {
    return (
      <div className={`flex h-dvh ${isDark ? 'bg-dark-bg' : 'bg-light-bg'}`}>
        <Sidebar {...sidebarProps} />
        <div className="flex-1 flex flex-col min-w-0 h-full">
          {!sidebarOpen && (
            <button onClick={() => setSidebarOpen(true)} className="absolute top-3 left-3 z-10 p-2 rounded-lg text-red-400 hover:text-red-300 hover:bg-red-900/20 transition-colors">
              <PanelLeft size={18} />
            </button>
          )}
          <EvilChatView settings={settings} onTokensEmpty={() => setShowTokenPopup(true)} onConsumeTokens={consumeTokens} />
        </div>
        <TokenPopup isOpen={showTokenPopup} onClose={() => setShowTokenPopup(false)} onUnlock={handleUnlockTokens} language={lang} />
      </div>
    );
  }

  // Normal Chat
  return (
    <>
      {!hasJoinedDiscord && <DiscordGate onUnlock={handleUnlockDiscord} isDark={isDark} />}
      <div className={`flex h-dvh ${isDark ? 'bg-dark-bg' : 'bg-light-bg'}`}>
        <Sidebar {...sidebarProps} />
        <div className="flex-1 flex flex-col min-w-0 h-full">
          <header className={`flex items-center justify-between h-[52px] px-3 flex-shrink-0 ${isDark ? 'border-dark-border' : 'border-light-border'}`}>
            <div className="flex items-center gap-2">
              {headerBtn}
              <span className={`text-sm font-medium ${isDark ? 'text-dark-text' : 'text-light-text'}`}>{t('modyChat', lang)}</span>
            </div>
            <span className={`text-sm px-3 py-1.5 rounded-full font-semibold tracking-wide border shadow-sm ${isDark ? 'bg-white/10 text-white/90 border-white/10' : 'bg-black/5 text-black/80 border-black/10'}`}>BETA</span>
          </header>
          <div className="flex-1 overflow-y-auto relative z-10">
            {/* Subtle background glow */}
            {isDark && <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full max-w-2xl h-[400px] bg-white/[0.02] blur-[120px] rounded-full pointer-events-none" />}
            
            {!activeThread || activeThread.messages.length === 0 ? (
              <WelcomeScreen onPromptClick={handlePromptClick} language={lang} />
            ) : (
              <div className="pb-24 pt-4">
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
                <div ref={messagesEndRef} className="h-12" />
              </div>
            )}
          </div>
          <div className="absolute bottom-6 left-0 right-0 z-20 pointer-events-none">
            <div className="pointer-events-auto">
              <ChatInput value={input} onChange={setInput} onSubmit={handleSubmit} onStop={handleStop} isStreaming={isStreaming} language={lang} />
            </div>
          </div>
        </div>
        <TokenPopup isOpen={showTokenPopup} onClose={() => setShowTokenPopup(false)} onUnlock={handleUnlockTokens} language={lang} />
      </div>
    </>
  );
}
