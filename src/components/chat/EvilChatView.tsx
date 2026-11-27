'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { ArrowUp, Square, Copy, Check, RefreshCw, Skull, User } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { oneDark } from 'react-syntax-highlighter/dist/cjs/styles/prism';
import type { ChatMessage, ChatThread, UserSettings } from '@/lib/types';
import { generateId, formatTimestamp, estimateTokens, generateChatTitle } from '@/lib/utils';
import { t } from '@/lib/i18n';

interface EvilChatViewProps {
  settings: UserSettings;
  threads: ChatThread[];
  setThreads: React.Dispatch<React.SetStateAction<ChatThread[]>>;
  activeThreadId: string | null;
  setActiveThreadId: (id: string | null) => void;
  onTokensEmpty: () => void;
  onConsumeTokens: (text: string) => boolean;
}

export default function EvilChatView({ settings, threads, setThreads, activeThreadId, setActiveThreadId, onTokensEmpty, onConsumeTokens }: EvilChatViewProps) {
  const lang = settings.language;
  const [input, setInput] = useState('');
  const [isStreaming, setIsStreaming] = useState(false);
  const [isWaiting, setIsWaiting] = useState(false);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const abortControllerRef = useRef<AbortController | null>(null);
  const streamContentRef = useRef('');

  useEffect(() => { messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [threads, isWaiting]);
  useEffect(() => { const ta = textareaRef.current; if (!ta) return; ta.style.height = 'auto'; ta.style.height = `${Math.min(ta.scrollHeight, 200)}px`; }, [input]);

  const activeThread = threads.find((th) => th.id === activeThreadId) || null;

  const createNewThread = useCallback(() => {
    const nt: ChatThread = { id: generateId(), title: 'Dark chat', messages: [], createdAt: Date.now(), updatedAt: Date.now() };
    setThreads((p) => [nt, ...p]); setActiveThreadId(nt.id); return nt.id;
  }, [setThreads, setActiveThreadId]);

  const sendMessage = useCallback(async (content: string, threadId: string) => {
    const userMsg: ChatMessage = { id: generateId(), role: 'user', content, timestamp: Date.now() };
    setThreads((p) => p.map((th) => th.id !== threadId ? th : { ...th, messages: [...th.messages, userMsg], title: th.messages.length === 0 ? generateChatTitle(content) : th.title, updatedAt: Date.now() }));
    setInput(''); setIsWaiting(true);

    const asstMsg: ChatMessage = { id: generateId(), role: 'assistant', content: '', timestamp: Date.now() };
    const cur = threads.find((th) => th.id === threadId);
    const allMsgs = [...(cur?.messages || []).map((m) => ({ role: m.role, content: m.content })), { role: 'user' as const, content }];

    let failureMessage = t('evilError', lang);
    try {
      const ctrl = new AbortController(); abortControllerRef.current = ctrl;
      const res = await fetch('/api/chat-evil', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ messages: allMsgs }), signal: ctrl.signal });
      if (!res.ok) {
        const payload = await res.json().catch(() => null) as { error?: unknown } | null;
        if (typeof payload?.error === 'string' && payload.error.length <= 240) failureMessage = payload.error;
        throw new Error('Shadow request failed');
      }
      setIsWaiting(false); setIsStreaming(true);
      setThreads((p) => p.map((th) => th.id !== threadId ? th : { ...th, messages: [...th.messages, asstMsg], updatedAt: Date.now() }));
      const reader = res.body?.getReader(); if (!reader) throw new Error('Missing response stream');
      const decoder = new TextDecoder(); streamContentRef.current = '';
      let pending = '';
      const processLine = (line: string) => {
        const trimmed = line.trim();
        if (!trimmed.startsWith('data: ')) return;
        const data = trimmed.slice(6);
        if (!data || data === '[DONE]') return;
        try {
          const payload = JSON.parse(data);
          if (typeof payload.content !== 'string' || !payload.content) return;
          streamContentRef.current += payload.content;
          setThreads((prev) => prev.map((th) => {
            if (th.id !== threadId) return th;
            const nextMessages = [...th.messages];
            if (nextMessages[nextMessages.length - 1]?.role === 'assistant') {
              nextMessages[nextMessages.length - 1] = { ...nextMessages[nextMessages.length - 1], content: streamContentRef.current };
            }
            return { ...th, messages: nextMessages, updatedAt: Date.now() };
          }));
        } catch {}
      };

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        pending += decoder.decode(value, { stream: true });
        const lines = pending.split('\n');
        pending = lines.pop() || '';
        lines.forEach(processLine);
      }
      pending += decoder.decode();
      if (pending.trim()) processLine(pending);
      if (!streamContentRef.current.trim()) throw new Error('Shadow returned an empty response');
      onConsumeTokens(streamContentRef.current);
    } catch (err) {
      if (!(err instanceof Error && err.name === 'AbortError')) {
        const errMsg: ChatMessage = { id: generateId(), role: 'assistant', content: failureMessage, timestamp: Date.now() };
        setThreads((p) => p.map((th) => { if (th.id !== threadId) return th; const ms = th.messages.filter((m) => m.content !== ''); return { ...th, messages: [...ms, errMsg], updatedAt: Date.now() }; }));
      }
    } finally { setIsStreaming(false); setIsWaiting(false); abortControllerRef.current = null; }
  }, [threads, setThreads, onConsumeTokens, lang]);

  const handleSubmit = useCallback(() => {
    const tr = input.trim(); if (!tr || isStreaming || isWaiting) return;
    let tid = activeThreadId; if (!tid) tid = createNewThread();
    sendMessage(tr, tid);
  }, [input, isStreaming, isWaiting, activeThreadId, createNewThread, sendMessage]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => { if (e.nativeEvent.isComposing || e.keyCode === 229) return; if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSubmit(); } };
  const handlePromptClick = useCallback((prompt: string) => { const tid = createNewThread(); setTimeout(() => sendMessage(prompt, tid), 50); }, [createNewThread, sendMessage]);
  const handleRegenerate = useCallback(() => {
    if (!activeThread || activeThread.messages.length < 2) return;
    const last = [...activeThread.messages].reverse().find((m) => m.role === 'user'); if (!last) return;
    setThreads((p) => p.map((th) => { if (th.id !== activeThread.id) return th; const ms = [...th.messages]; if (ms[ms.length - 1]?.role === 'assistant') ms.pop(); return { ...th, messages: ms }; }));
    sendMessage(last.content, activeThread.id);
  }, [activeThread, sendMessage, setThreads]);
  const handleStop = useCallback(() => { abortControllerRef.current?.abort(); setIsStreaming(false); setIsWaiting(false); }, []);

  const evilPrompts = [
    { title: t('evilPrompt1Title', lang), sub: t('evilPrompt1Sub', lang), text: t('evilPrompt1Text', lang) },
    { title: t('evilPrompt2Title', lang), sub: t('evilPrompt2Sub', lang), text: t('evilPrompt2Text', lang) },
    { title: t('evilPrompt3Title', lang), sub: t('evilPrompt3Sub', lang), text: t('evilPrompt3Text', lang) },
    { title: t('evilPrompt4Title', lang), sub: t('evilPrompt4Sub', lang), text: t('evilPrompt4Text', lang) },
  ];

  return (
    <div className="flex flex-col h-full relative bg-transparent overflow-hidden">
      
      {/* Dark Crimson Liquid Ambient Blobs */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none z-0 bg-black/60">
        <div className="absolute top-[-20%] right-[-10%] w-[900px] h-[900px] liquid-morph bg-red-600/[0.06] blur-[120px] aurora" style={{ animationDuration: '25s' }} />
        <div className="absolute bottom-[-20%] left-[-10%] w-[700px] h-[700px] liquid-morph bg-red-900/[0.1] blur-[100px] aurora" style={{ animationDelay: '5s', animationDuration: '30s' }} />
        <div className="absolute top-[20%] left-[20%] w-[600px] h-[600px] liquid-morph bg-orange-700/[0.04] blur-[90px] aurora" style={{ animationDelay: '2s', animationDuration: '22s' }} />
        <div className="absolute bottom-[30%] right-[20%] w-[500px] h-[500px] liquid-morph bg-rose-800/[0.05] blur-[80px] aurora" style={{ animationDelay: '7s', animationDuration: '28s' }} />

        {/* Shadow Vignette overlay to make it darker */}
        <div className="absolute inset-0 bg-black/50 pointer-events-none" />
        <div className="absolute inset-0 bg-[url('/noise.png')] opacity-[0.015] pointer-events-none mix-blend-overlay" />
      </div>

      <div className="h-[52px] px-4 flex items-center justify-between border-b border-red-900/40 flex-shrink-0 relative z-10 evil-glass" style={{ borderRadius: 0, borderTop: 'none', borderLeft: 'none', borderRight: 'none' }}>
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-full bg-gradient-to-br from-red-600 to-red-900 flex items-center justify-center shadow-md shadow-red-900/40"><Skull size={14} className="text-red-100" /></div>
          <span className="text-red-100 font-medium text-sm">SHADOW</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-[10px] px-2 py-0.5 rounded-full bg-red-900/30 text-red-400 border border-red-800/40 font-medium">DIRECT</span>
          <span className="text-[10px] px-2 py-0.5 rounded-full bg-red-900/30 text-red-400 border border-red-800/40 font-medium">Beta</span>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto relative z-10">
        {!activeThread || activeThread.messages.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full px-4">
            <div className="w-16 h-16 rounded-full bg-gradient-to-br from-red-600 to-red-900 flex items-center justify-center mb-5 shadow-[0_0_40px_rgba(220,38,38,0.4)]"><Skull size={30} className="text-red-100" /></div>
            <h1 className="text-2xl font-semibold text-red-100 mb-2">{t('evilWelcome', lang)}</h1>
            <p className="text-red-400/70 text-sm text-center mb-8 max-w-md">{t('evilSubtitle', lang)}</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 w-full max-w-2xl">
              {evilPrompts.map((item, idx) => (
                <button key={idx} onClick={() => handlePromptClick(item.text)} className="text-left px-5 py-4 rounded-xl evil-glass border border-red-900/30 hover:border-red-500/50 hover:bg-red-950/20 transition-all group">
                  <div className="text-sm font-semibold text-red-100 group-hover:text-white transition-colors">{item.title}</div>
                  <div className="text-[13px] mt-1 text-red-500/50 group-hover:text-red-400/80 transition-colors">{item.sub}</div>
                </button>
              ))}
            </div>
            <p className="mt-8 text-xs text-red-500/40">{t('evilFooter', lang)}</p>
          </div>
        ) : (
          <div className="pb-4">
            {activeThread.messages.map((message, idx) => (
              <EvilMsg key={message.id} message={message} isStreaming={isStreaming && idx === activeThread.messages.length - 1 && message.role === 'assistant'} isLast={idx === activeThread.messages.length - 1 && message.role === 'assistant'} onRegenerate={handleRegenerate} settings={settings} />
            ))}
            {isWaiting && <div className="py-4"><div className="max-w-3xl mx-auto px-4 md:px-0"><div className="flex gap-3"><div className="w-7 h-7 rounded-full bg-gradient-to-br from-red-600 to-red-900 flex items-center justify-center mt-0.5 flex-shrink-0"><Skull size={14} className="text-red-100" /></div><div className="flex items-center gap-1.5 pt-2"><span className="typing-dot w-2 h-2 rounded-full bg-red-500" /><span className="typing-dot w-2 h-2 rounded-full bg-red-500" /><span className="typing-dot w-2 h-2 rounded-full bg-red-500" /></div></div></div></div>}
            <div ref={messagesEndRef} />
          </div>
        )}
      </div>

      <div className="flex-shrink-0 p-2.5 sm:p-3 pt-2 relative z-10">
        <div className="max-w-3xl mx-auto">
          <div className="relative flex items-end rounded-2xl border border-red-900/30 evil-glass focus-within:border-red-500/60 focus-within:shadow-[0_0_30px_rgba(220,38,38,0.1)] transition-all">
            <textarea ref={textareaRef} value={input} onChange={(e) => setInput(e.target.value)} onKeyDown={handleKeyDown} placeholder={t('evilPlaceholder', lang)} rows={1} className="flex-1 min-w-0 bg-transparent py-3.5 sm:py-4 pl-3.5 sm:pl-5 pr-12 text-[15px] text-red-100 placeholder:text-red-600/40 focus:outline-none resize-none leading-relaxed" style={{ maxHeight: 200 }} />
            <div className="absolute right-2 bottom-2">
              {isStreaming || isWaiting ? (
                <button onClick={handleStop} aria-label="Stop response" className="p-2 rounded-lg bg-red-600 text-white hover:bg-red-500 transition-colors"><Square size={16} fill="currentColor" /></button>
              ) : (
                <button onClick={handleSubmit} aria-label="Send message" disabled={!input.trim()} className={`p-2 rounded-lg transition-all ${input.trim() ? 'bg-red-700 text-white hover:bg-red-600 shadow-[0_0_15px_rgba(220,38,38,0.5)]' : 'bg-red-900/20 text-red-700/40 cursor-not-allowed'}`}><ArrowUp size={16} /></button>
              )}
            </div>
          </div>
          <p className="text-center text-[11px] mt-2 pb-1 text-red-500/40">{t('evilDisclaimer', lang)}</p>
        </div>
      </div>
    </div>
  );
}

function EvilMsg({ message, isStreaming, isLast, onRegenerate, settings }: { message: ChatMessage; isStreaming?: boolean; isLast?: boolean; onRegenerate?: () => void; settings: UserSettings }) {
  const [copied, setCopied] = useState(false);
  const isUser = message.role === 'user';
  const handleCopy = async () => { await navigator.clipboard.writeText(message.content); setCopied(true); setTimeout(() => setCopied(false), 2000); };

  return (
    <div className="py-4"><div className="max-w-3xl mx-auto px-4 md:px-0"><div className={`flex gap-3 ${isUser ? 'justify-end' : 'justify-start'}`}>
      {!isUser && <div className="w-7 h-7 rounded-full bg-gradient-to-br from-red-600 to-red-900 flex items-center justify-center mt-0.5 flex-shrink-0"><Skull size={14} className="text-red-100" /></div>}
      <div className={`flex flex-col ${isUser ? 'items-end' : 'items-start'} max-w-[85%] md:max-w-[75%]`}>
        <div className={`evil-glass rounded-2xl px-5 py-3.5 border ${isUser ? 'border-red-800/40 text-red-100 shadow-[0_0_25px_rgba(220,38,38,0.15)] bg-red-950/20' : 'border-red-900/20 text-red-100 shadow-[0_5px_20px_rgba(0,0,0,0.5)]'}`}>
          {isUser ? <p className="text-[15px] leading-relaxed whitespace-pre-wrap">{message.content}</p> : (
            <div className="prose-chat text-[15px]">
              <ReactMarkdown remarkPlugins={[remarkGfm]} components={{
                code({ className, children, ...props }) { const match = /language-(\w+)/.exec(className || ''); const cs = String(children).replace(/\n$/, ''); if (match) return <EvilCode code={cs} language={match[1]} />; return <code className={`${className || ''} bg-red-900/30 px-1.5 py-0.5 rounded text-red-200 text-[0.875em]`} {...props}>{children}</code>; },
              }}>{message.content}</ReactMarkdown>
              {isStreaming && <span className="inline-flex ml-0.5"><span className="w-2 h-4 bg-red-500 animate-pulse rounded-sm" /></span>}
            </div>
          )}
        </div>
        {!isStreaming && message.content && !isUser && (
          <div className="flex items-center gap-1 mt-1.5">
            {settings.showTimestamps && <span className="text-[11px] text-red-500/40">{formatTimestamp(message.timestamp)}</span>}
            {settings.showTokenCount && <span className="text-[11px] text-red-500/40">· ~{estimateTokens(message.content)} tokens</span>}
            <button onClick={handleCopy} className="p-1 rounded text-red-500/40 hover:text-red-300 transition-colors">{copied ? <Check size={13} /> : <Copy size={13} />}</button>
            {isLast && onRegenerate && <button onClick={onRegenerate} className="p-1 rounded text-red-500/40 hover:text-red-300 transition-colors"><RefreshCw size={13} /></button>}
          </div>
        )}
      </div>
      {isUser && <div className="w-7 h-7 rounded-full bg-red-900/30 flex items-center justify-center mt-0.5 flex-shrink-0"><User size={14} className="text-red-400/70" /></div>}
    </div></div></div>
  );
}

function EvilCode({ code, language }: { code: string; language: string }) {
  const [copied, setCopied] = useState(false);
  const handleCopy = async () => { await navigator.clipboard.writeText(code); setCopied(true); setTimeout(() => setCopied(false), 2000); };
  return (
    <div className="rounded-lg overflow-hidden my-3 border border-red-900/40">
      <div className="flex items-center justify-between px-4 py-2 bg-[#150505]">
        <span className="text-xs font-medium text-red-400/70">{language}</span>
        <button onClick={handleCopy} className="flex items-center gap-1.5 text-xs text-red-500/60 hover:text-red-300 transition-colors">{copied ? <Check size={12} /> : <Copy size={12} />}{copied ? 'Copied' : 'Copy'}</button>
      </div>
      <SyntaxHighlighter language={language} style={oneDark} customStyle={{ margin: 0, padding: '16px', background: '#0d0505', fontSize: '13px', lineHeight: '1.6', borderRadius: 0 }} wrapLongLines>{code}</SyntaxHighlighter>
    </div>
  );
}
