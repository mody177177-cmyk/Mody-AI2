'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import Image from 'next/image';
import { ArrowDown, ArrowUp, Check, Copy, Image as ImageIcon, Mic, MicOff, RefreshCw, Square, X } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { oneDark } from 'react-syntax-highlighter/dist/cjs/styles/prism';
import type { ChatMessage, ChatThread, UserSettings } from '@/lib/types';
import { generateId, formatTimestamp, generateChatTitle } from '@/lib/utils';
import { t } from '@/lib/i18n';
import { playCompletionSound, prepareCompletionSound } from '@/lib/completionSound';

interface EvilChatViewProps {
  settings: UserSettings;
  threads: ChatThread[];
  setThreads: React.Dispatch<React.SetStateAction<ChatThread[]>>;
  activeThreadId: string | null;
  setActiveThreadId: (id: string | null) => void;
}

export default function EvilChatView({
  settings,
  threads,
  setThreads,
  activeThreadId,
  setActiveThreadId,
}: EvilChatViewProps) {
  const lang = settings.language;
  const [input, setInput] = useState('');
  const [pendingImages, setPendingImages] = useState<string[]>([]);
  const [isListening, setIsListening] = useState(false);
  const [isStreaming, setIsStreaming] = useState(false);
  const [isWaiting, setIsWaiting] = useState(false);
  const [showJumpToLatest, setShowJumpToLatest] = useState(false);

  const messagesViewportRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const recognitionRef = useRef<{ stop: () => void } | null>(null);
  const voiceBaseRef = useRef('');
  const abortControllerRef = useRef<AbortController | null>(null);
  const streamContentRef = useRef('');
  const shouldFollowRef = useRef(true);

  const activeThread = threads.find((thread) => thread.id === activeThreadId) || null;

  useEffect(() => {
    shouldFollowRef.current = true;
  }, [activeThreadId]);

  useEffect(() => {
    const viewport = messagesViewportRef.current;
    if (!activeThread?.messages.length || !viewport || !shouldFollowRef.current) return;
    viewport.scrollTop = viewport.scrollHeight;
  }, [activeThread?.messages, isWaiting]);

  useEffect(() => {
    const textarea = textareaRef.current;
    if (!textarea) return;
    textarea.style.height = 'auto';
    textarea.style.height = `${Math.min(textarea.scrollHeight, 180)}px`;
  }, [input]);

  useEffect(() => () => {
    abortControllerRef.current?.abort();
    recognitionRef.current?.stop();
  }, []);

  const createNewThread = useCallback(() => {
    const thread: ChatThread = {
      id: generateId(),
      title: 'New conversation',
      messages: [],
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };
    setThreads((previous) => [thread, ...previous]);
    setActiveThreadId(thread.id);
    shouldFollowRef.current = true;
    setShowJumpToLatest(false);
    return thread.id;
  }, [setActiveThreadId, setThreads]);

  const sendMessage = useCallback(async (content: string, threadId: string, images: string[] = []) => {
    if (settings.completionSound) prepareCompletionSound();
    let responseCompleted = false;
    const userMessage: ChatMessage = {
      id: generateId(),
      role: 'user',
      content,
      images,
      timestamp: Date.now(),
    };
    const assistantMessage: ChatMessage = {
      id: generateId(),
      role: 'assistant',
      content: '',
      timestamp: Date.now(),
    };
    const thread = threads.find((item) => item.id === threadId);
    const messages = [
      ...(thread?.messages || []).map((message) => ({ role: message.role, content: message.content, images: message.images })),
      { role: 'user' as const, content, images },
    ];

    shouldFollowRef.current = true;
    setShowJumpToLatest(false);
    setThreads((previous) => previous.map((item) => item.id !== threadId ? item : {
      ...item,
      messages: [...item.messages, userMessage],
      title: item.messages.length === 0 ? generateChatTitle(content) : item.title,
      updatedAt: Date.now(),
    }));
    setInput('');
    setPendingImages([]);
    setIsWaiting(true);
    streamContentRef.current = '';

    let failureMessage = t('evilError', lang);
    let streamFrame: number | null = null;

    const publishStream = () => {
      if (streamFrame !== null) cancelAnimationFrame(streamFrame);
      streamFrame = null;
      const streamedContent = streamContentRef.current;
      if (!streamedContent) return;

      setThreads((previous) => previous.map((item) => {
        if (item.id !== threadId) return item;
        const messageIndex = item.messages.findIndex((message) => message.id === assistantMessage.id);
        if (messageIndex === -1) return item;
        const nextMessages = [...item.messages];
        nextMessages[messageIndex] = { ...nextMessages[messageIndex], content: streamedContent };
        return { ...item, messages: nextMessages, updatedAt: Date.now() };
      }));
    };

    const scheduleStreamPublish = () => {
      if (streamFrame !== null) return;
      streamFrame = requestAnimationFrame(() => {
        streamFrame = null;
        publishStream();
      });
    };

    try {
      const controller = new AbortController();
      abortControllerRef.current = controller;
      const response = await fetch('/api/chat-evil', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages }),
        signal: controller.signal,
      });

      if (!response.ok) {
        const payload = await response.json().catch(() => null) as { error?: unknown } | null;
        if (typeof payload?.error === 'string' && payload.error.length <= 240) failureMessage = payload.error;
        throw new Error('MODY Evil request failed');
      }

      setIsStreaming(true);
      setThreads((previous) => previous.map((item) => item.id !== threadId ? item : {
        ...item,
        messages: [...item.messages, assistantMessage],
        updatedAt: Date.now(),
      }));

      const reader = response.body?.getReader();
      if (!reader) throw new Error('Missing response stream');
      const decoder = new TextDecoder();
      let pending = '';

      const processLine = (line: string) => {
        const trimmed = line.trim();
        if (!trimmed.startsWith('data: ')) return;
        const data = trimmed.slice(6);
        if (!data || data === '[DONE]') return;
        try {
          const payload = JSON.parse(data);
          if (typeof payload.content !== 'string' || !payload.content) return;
          setIsWaiting(false);
          streamContentRef.current += payload.content;
          scheduleStreamPublish();
        } catch {
          // Ignore incomplete or non-JSON server-sent events.
        }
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
      publishStream();
      if (!streamContentRef.current.trim()) throw new Error('MODY Evil returned an empty response');
      responseCompleted = true;
    } catch (error) {
      publishStream();
      if (!(error instanceof Error && error.name === 'AbortError')) {
        const errorMessage: ChatMessage = {
          id: generateId(),
          role: 'assistant',
          content: failureMessage,
          timestamp: Date.now(),
        };
        setThreads((previous) => previous.map((item) => {
          if (item.id !== threadId) return item;
          const messagesWithoutEmpty = item.messages.filter((message) => message.content !== '');
          return { ...item, messages: [...messagesWithoutEmpty, errorMessage], updatedAt: Date.now() };
        }));
      }
    } finally {
      if (streamFrame !== null) cancelAnimationFrame(streamFrame);
      if (responseCompleted && settings.completionSound) playCompletionSound();
      setIsStreaming(false);
      setIsWaiting(false);
      abortControllerRef.current = null;
    }
  }, [lang, setThreads, threads, settings.completionSound]);

  const handleSubmit = useCallback(() => {
    const trimmedInput = input.trim();
    if ((!trimmedInput && pendingImages.length === 0) || isStreaming || isWaiting) return;
    const threadId = activeThreadId || createNewThread();
    void sendMessage(trimmedInput, threadId, pendingImages);
  }, [activeThreadId, createNewThread, input, isStreaming, isWaiting, pendingImages, sendMessage]);

  const handleImageSelection = (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files || []);
    const eligibleFiles = files.filter((file) => file.type.startsWith('image/') && file.size <= 5 * 1024 * 1024);
    if (eligibleFiles.length) {
      Promise.all(eligibleFiles.slice(0, Math.max(0, 4 - pendingImages.length)).map((file) => new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => typeof reader.result === 'string' ? resolve(reader.result) : reject(new Error('Could not read image'));
        reader.onerror = () => reject(new Error('Could not read image'));
        reader.readAsDataURL(file);
      }))).then((loadedImages) => setPendingImages((current) => [...current, ...loadedImages].slice(0, 4))).catch(() => undefined);
    }
    event.target.value = '';
  };

  const toggleVoiceInput = () => {
    if (isListening) {
      recognitionRef.current?.stop();
      return;
    }
    const browserWindow = window as typeof window & { SpeechRecognition?: new () => any; webkitSpeechRecognition?: new () => any };
    const SpeechRecognition = browserWindow.SpeechRecognition || browserWindow.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      window.alert(lang === 'de' ? 'Spracheingabe wird in diesem Browser nicht unterstützt. Bitte Chrome oder Safari verwenden.' : 'Voice input is not supported in this browser. Try Chrome or Safari.');
      return;
    }
    const recognition = new SpeechRecognition();
    recognition.continuous = false;
    recognition.interimResults = true;
    recognition.lang = lang === 'de' ? 'de-DE' : 'en-US';
    recognition.onstart = () => setIsListening(true);
    recognition.onresult = (event: { resultIndex: number; results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }> }) => {
      let transcript = '';
      for (let index = 0; index < event.results.length; index += 1) transcript += event.results[index][0].transcript;
      setInput(`${voiceBaseRef.current}${voiceBaseRef.current && transcript ? ' ' : ''}${transcript}`);
    };
    recognition.onerror = () => setIsListening(false);
    recognition.onend = () => {
      setIsListening(false);
      recognitionRef.current = null;
    };
    voiceBaseRef.current = input.trim();
    recognitionRef.current = recognition;
    recognition.start();
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.nativeEvent.isComposing || event.keyCode === 229) return;
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      handleSubmit();
    }
  };

  const handlePromptClick = useCallback((prompt: string) => {
    const threadId = createNewThread();
    window.setTimeout(() => void sendMessage(prompt, threadId), 0);
  }, [createNewThread, sendMessage]);

  const handleRegenerate = useCallback(() => {
    if (!activeThread || activeThread.messages.length < 2 || isStreaming || isWaiting) return;
    const latestUserMessage = [...activeThread.messages].reverse().find((message) => message.role === 'user');
    if (!latestUserMessage) return;
    setThreads((previous) => previous.map((thread) => {
      if (thread.id !== activeThread.id) return thread;
      const messages = [...thread.messages];
      if (messages[messages.length - 1]?.role === 'assistant') messages.pop();
      return { ...thread, messages };
    }));
    void sendMessage(latestUserMessage.content, activeThread.id, latestUserMessage.images);
  }, [activeThread, isStreaming, isWaiting, sendMessage, setThreads]);

  const handleStop = useCallback(() => {
    abortControllerRef.current?.abort();
    setIsStreaming(false);
    setIsWaiting(false);
  }, []);

  const handleScroll = useCallback(() => {
    const viewport = messagesViewportRef.current;
    if (!viewport) return;
    const nearLatest = viewport.scrollHeight - viewport.scrollTop - viewport.clientHeight < 88;
    shouldFollowRef.current = nearLatest;
    setShowJumpToLatest(!nearLatest);
  }, []);

  const evilPrompts = [
    { title: t('evilPrompt1Title', lang), sub: t('evilPrompt1Sub', lang), text: t('evilPrompt1Text', lang) },
    { title: t('evilPrompt2Title', lang), sub: t('evilPrompt2Sub', lang), text: t('evilPrompt2Text', lang) },
    { title: t('evilPrompt3Title', lang), sub: t('evilPrompt3Sub', lang), text: t('evilPrompt3Text', lang) },
    { title: t('evilPrompt4Title', lang), sub: t('evilPrompt4Sub', lang), text: t('evilPrompt4Text', lang) },
  ];

  return (
    <div className="relative flex h-full min-h-0 flex-col overflow-hidden bg-[#100607] text-[#f2f0eb] selection:bg-[#ef4444]/30">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_50%_0%,rgba(153,27,27,0.34),transparent_58%),radial-gradient(ellipse_at_0%_80%,rgba(127,29,29,0.16),transparent_48%)]" />
      <header className="relative z-10 flex h-[58px] shrink-0 items-center justify-between border-b border-red-200/[0.08] bg-[#100607]/85 px-4 backdrop-blur-xl sm:px-7">
        <div className="flex items-center gap-3">
          <Image
            src="https://hebbkx1anhila5yf.public.blob.vercel-storage.com/file_00000000dbf4821093be204221b4092c-uV0xqEzR6Plcc4gXyndWcPtYPXI5mz.png"
            alt="MODY Evil profile"
            width={36}
            height={36}
            priority
            className="size-9 rounded-lg border border-red-400/50 object-cover shadow-[0_0_22px_rgba(239,68,68,0.32)]"
          />
          <div>
            <p className="text-[13px] font-semibold tracking-[0.16em] text-white">MODY EVIL</p>
            <p className="text-[10px] tracking-wide text-red-100/45">DIRECT MODE</p>
          </div>
        </div>
        <div className="flex items-center gap-2 text-[10px] font-medium tracking-[0.13em] text-white/45">
          <span aria-hidden="true" className="size-1.5 rounded-full bg-[#ef4444]" />
          READY
        </div>
      </header>

      <div
        ref={messagesViewportRef}
        onScroll={handleScroll}
        className="relative min-h-0 flex-1 overflow-y-auto overscroll-contain"
        role="log"
        aria-label="MODY Evil conversation"
        aria-live="off"
      >
        {!activeThread || activeThread.messages.length === 0 ? (
          <section className="mx-auto flex min-h-full w-full max-w-3xl flex-col justify-start px-5 py-8 sm:justify-center sm:px-8" aria-labelledby="shadow-welcome">
            <p className="mb-4 text-[10px] font-medium tracking-[0.24em] text-[#ef4444]">MODY EVIL / DIRECT</p>
            <h1 id="shadow-welcome" className="shadow-chat-title max-w-xl text-[clamp(2.15rem,8vw,3.9rem)] font-semibold leading-[1.02] tracking-[-0.055em] text-[#f4f1ec]">
              {t('evilWelcome', lang)}
            </h1>
            <p className="mt-4 max-w-lg text-[13px] leading-6 text-white/55 sm:text-[15px]">
              {t('evilSubtitle', lang)}
            </p>

            <div className="mt-7 grid grid-cols-2 gap-2.5 sm:mt-10 sm:gap-3" aria-label="Conversation starters">
              {evilPrompts.map((item, index) => (
                <button
                  key={item.title}
                  type="button"
                  onClick={() => handlePromptClick(item.text)}
                  className="group min-h-[82px] rounded-lg border border-white/[0.09] bg-white/[0.025] px-3 py-3 text-left transition-colors hover:border-[#ef4444]/45 hover:bg-white/[0.05] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ef4444] sm:min-h-[96px] sm:px-4"
                >
                  <span className="mb-2 block text-[9px] font-medium tracking-[0.18em] text-white/35">0{index + 1}</span>
                  <span className="block text-[12px] font-semibold text-white/90 transition-colors group-hover:text-white sm:text-[13px]">{item.title}</span>
                  <span className="mt-1 block text-[10px] leading-4 text-white/45 sm:text-[11px]">{item.sub}</span>
                </button>
              ))}
            </div>
            <p className="mt-5 text-[10px] tracking-wide text-white/35">{t('evilFooter', lang)}</p>
          </section>
        ) : (
          <div className="mx-auto w-full max-w-3xl py-3 sm:py-6">
            {activeThread.messages.map((message, index) => (
              <EvilMsg
                key={message.id}
                message={message}
                isStreaming={isStreaming && index === activeThread.messages.length - 1 && message.role === 'assistant'}
                isLast={index === activeThread.messages.length - 1 && message.role === 'assistant'}
                onRegenerate={handleRegenerate}
                settings={settings}
              />
            ))}
            {isWaiting && (
              <div className="flex items-center gap-2.5 px-5 py-4 text-[11px] tracking-wide text-white/45 sm:px-8" role="status" aria-live="polite">
                <span className="flex items-center gap-1" aria-hidden="true">
                  <span className="shadow-typing-dot size-1.5 rounded-full bg-[#ef4444]" />
                  <span className="shadow-typing-dot size-1.5 rounded-full bg-[#ef4444] [animation-delay:120ms]" />
                  <span className="shadow-typing-dot size-1.5 rounded-full bg-[#ef4444] [animation-delay:240ms]" />
                </span>
                {t('evilThinking', lang)}
              </div>
            )}
          </div>
        )}

        {showJumpToLatest && activeThread?.messages.length ? (
          <button
            type="button"
            onClick={() => {
              shouldFollowRef.current = true;
              setShowJumpToLatest(false);
              const viewport = messagesViewportRef.current;
              if (viewport) viewport.scrollTop = viewport.scrollHeight;
            }}
            className="sticky bottom-4 left-1/2 z-10 mx-auto flex min-h-9 -translate-x-1/2 items-center gap-2 rounded-full border border-white/10 bg-[#22211f] px-3 text-[11px] text-white/80 shadow-lg transition-colors hover:bg-[#302d29] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#ef4444]"
            aria-label="Jump to latest message"
          >
            <ArrowDown size={14} aria-hidden="true" />
            Latest message
          </button>
        ) : null}
      </div>

      <footer className="relative z-10 shrink-0 border-t border-red-200/[0.08] bg-[#100607]/90 px-3 pb-[calc(env(safe-area-inset-bottom)+0.65rem)] pt-3 backdrop-blur-xl sm:px-7 sm:pb-4 sm:pt-4">
        <div className="mx-auto w-full max-w-3xl">
          {pendingImages.length > 0 && (
            <div className="mb-2 flex gap-2 overflow-x-auto pb-1" aria-label="Images ready to send">
              {pendingImages.map((image, index) => (
                <div key={`${index}-${image.slice(-16)}`} className="relative size-14 shrink-0 overflow-hidden rounded-lg border border-white/10">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={image} alt={`Image attachment ${index + 1}`} className="size-full object-cover" />
                  <button type="button" onClick={() => setPendingImages((current) => current.filter((_, imageIndex) => imageIndex !== index))} aria-label={`Remove image ${index + 1}`} className="absolute right-0.5 top-0.5 flex size-5 items-center justify-center rounded-full bg-black/75 text-white">
                    <X size={12} aria-hidden="true" />
                  </button>
                </div>
              ))}
            </div>
          )}
          <div className="rounded-xl border border-white/[0.11] bg-[#171715] transition-colors focus-within:border-[#ef4444]/65">
            <input ref={fileInputRef} type="file" accept="image/png,image/jpeg,image/webp,image/gif" multiple className="sr-only" onChange={handleImageSelection} aria-label="Choose images to attach" />
            <div className="flex items-end gap-1.5 px-2 py-2 sm:gap-2 sm:px-3">
              <button type="button" onClick={() => fileInputRef.current?.click()} disabled={isWaiting || isStreaming || pendingImages.length >= 4} aria-label="Attach image" title="Attach image" className="flex size-10 shrink-0 items-center justify-center rounded-lg text-white/55 transition-colors hover:bg-white/[0.06] hover:text-white disabled:opacity-35 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#ef4444]">
                <ImageIcon size={18} aria-hidden="true" />
              </button>
              <textarea
                ref={textareaRef}
                value={input}
                onChange={(event) => setInput(event.target.value)}
                onKeyDown={handleKeyDown}
                placeholder={t('evilPlaceholder', lang)}
                aria-label={t('evilPlaceholder', lang)}
                rows={1}
                disabled={isWaiting || isStreaming}
                className="max-h-[180px] min-h-10 min-w-0 flex-1 resize-none bg-transparent px-1 py-2 text-[13px] leading-5 text-[#f2f0eb] outline-none placeholder:text-white/35 disabled:opacity-60 sm:text-[14px]"
              />
              <button type="button" onClick={toggleVoiceInput} disabled={isWaiting || isStreaming} aria-label={isListening ? 'Stop voice input' : 'Start voice input'} title={isListening ? 'Stop voice input' : 'Speak to MODY'} className={`flex size-10 shrink-0 items-center justify-center rounded-lg transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#ef4444] ${isListening ? 'bg-[#ef4444]/15 text-[#ff8a70]' : 'text-white/55 hover:bg-white/[0.06] hover:text-white'}`}>
                {isListening ? <MicOff size={18} aria-hidden="true" /> : <Mic size={18} aria-hidden="true" />}
              </button>
              {isStreaming || isWaiting ? (
                <button type="button" onClick={handleStop} aria-label="Stop response" title="Stop response" className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-[#ef4444] text-[#1b100d] transition-transform hover:scale-[1.03] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ef4444]">
                  <Square size={14} fill="currentColor" aria-hidden="true" />
                </button>
              ) : (
                <button type="button" onClick={handleSubmit} aria-label="Send message" title="Send message" disabled={!input.trim() && pendingImages.length === 0} className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-[#ef4444] text-[#1b100d] transition-all hover:bg-[#f07b60] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ef4444] disabled:cursor-not-allowed disabled:opacity-35">
                  <ArrowUp size={17} aria-hidden="true" />
                </button>
              )}
            </div>
          </div>
          <p className="mt-2 px-1 text-center text-[10px] text-white/35">{t('evilDisclaimer', lang)}</p>
        </div>
      </footer>
    </div>
  );
}

function EvilMsg({
  message,
  isStreaming,
  isLast,
  onRegenerate,
  settings,
}: {
  message: ChatMessage;
  isStreaming?: boolean;
  isLast?: boolean;
  onRegenerate?: () => void;
  settings: UserSettings;
}) {
  const [copied, setCopied] = useState(false);
  const isUser = message.role === 'user';

  const handleCopy = async () => {
    await navigator.clipboard.writeText(message.content);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  return (
    <article className="shadow-message-enter px-5 py-4 sm:px-8 sm:py-5" aria-label={isUser ? 'Your message' : 'MODY EVIL response'}>
      <div className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}>
        <div className={`flex max-w-[92%] flex-col sm:max-w-[82%] ${isUser ? 'items-end' : 'items-start'}`}>
          <div className={`mb-2 flex items-center gap-2 text-[9px] font-medium tracking-[0.18em] ${isUser ? 'text-white/40' : 'text-[#ef4444]'}`}>
            <span>{isUser ? 'YOU' : 'MODY EVIL'}</span>
            {isStreaming && <span className="text-white/35">WRITING</span>}
          </div>
          <div className={isUser
            ? 'rounded-xl rounded-tr-sm border border-white/[0.09] bg-white/[0.045] px-3.5 py-3 text-white/90 sm:px-4'
            : 'w-full text-[#eeece7]'}
          >
            {isUser ? (
              <>
                {message.images?.length ? (
                  <div className="mb-3 grid grid-cols-2 gap-2">
                    {message.images.map((image, index) => (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img key={`${message.id}-${index}`} src={image} alt={`Attached image ${index + 1}`} className="max-h-56 w-full rounded-lg object-cover" />
                    ))}
                  </div>
                ) : null}
                {message.content ? <p className="whitespace-pre-wrap text-[13px] leading-6 sm:text-[14px]">{message.content}</p> : null}
              </>
            ) : (
              <div className="prose-chat text-[14px] leading-7 sm:text-[15px]">
                <ReactMarkdown
                  remarkPlugins={[remarkGfm]}
                  components={{
                    code({ className, children, ...props }) {
                      const match = /language-(\w+)/.exec(className || '');
                      const code = String(children).replace(/\n$/, '');
                      if (match) return <EvilCode code={code} language={match[1]} />;
                      return <code className="rounded bg-white/[0.07] px-1.5 py-0.5 text-[0.9em] text-[#f29a83]" {...props}>{children}</code>;
                    },
                  }}
                >
                  {message.content}
                </ReactMarkdown>
                {isStreaming && <span aria-hidden="true" className="ml-1 inline-block h-4 w-[2px] translate-y-[2px] animate-pulse bg-[#ef4444]" />}
              </div>
            )}
          </div>
          {!isUser && !isStreaming && message.content && (
            <div className="mt-2 flex items-center gap-1.5 text-white/35">
              {settings.showTimestamps && <span className="mr-1 text-[10px]">{formatTimestamp(message.timestamp)}</span>}
              <button
                type="button"
                onClick={handleCopy}
                aria-label={copied ? 'Copied response' : 'Copy response'}
                title={copied ? 'Copied' : 'Copy response'}
                className="rounded p-1.5 transition-colors hover:bg-white/[0.07] hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#ef4444]"
              >
                {copied ? <Check size={13} aria-hidden="true" /> : <Copy size={13} aria-hidden="true" />}
              </button>
              {isLast && onRegenerate && (
                <button
                  type="button"
                  onClick={onRegenerate}
                  aria-label="Regenerate response"
                  title="Regenerate response"
                  className="rounded p-1.5 transition-colors hover:bg-white/[0.07] hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#ef4444]"
                >
                  <RefreshCw size={13} aria-hidden="true" />
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </article>
  );
}

function EvilCode({ code, language }: { code: string; language: string }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    await navigator.clipboard.writeText(code);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="my-4 overflow-hidden rounded-lg border border-white/10 bg-[#151513]">
      <div className="flex items-center justify-between border-b border-white/[0.08] px-3 py-2">
        <span className="text-[10px] font-medium uppercase tracking-[0.14em] text-white/45">{language || 'text'}</span>
        <button
          type="button"
          onClick={handleCopy}
          aria-label={copied ? 'Copied code' : 'Copy code'}
          className="flex min-h-8 items-center gap-1.5 rounded px-2 text-[10px] text-white/50 transition-colors hover:bg-white/[0.06] hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#ef4444]"
        >
          {copied ? <Check size={12} aria-hidden="true" /> : <Copy size={12} aria-hidden="true" />}
          {copied ? 'Copied' : 'Copy'}
        </button>
      </div>
      <div className="overflow-x-auto p-3 text-[12px] leading-6 sm:p-4 sm:text-[13px]">
        <SyntaxHighlighter
          language={language || 'text'}
          style={oneDark}
          customStyle={{ margin: 0, padding: 0, background: 'transparent' }}
          wrapLongLines={false}
        >
          {code}
        </SyntaxHighlighter>
      </div>
    </div>
  );
}
