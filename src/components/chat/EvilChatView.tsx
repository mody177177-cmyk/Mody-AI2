'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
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
    <div className="flex h-full min-h-0 flex-col overflow-hidden bg-black text-white selection:bg-white/20 selection:text-white">
      <div
        ref={messagesViewportRef}
        onScroll={handleScroll}
        className="relative min-h-0 flex-1 overflow-y-auto overscroll-contain"
        role="log"
        aria-label="MODY Evil conversation"
        aria-live="off"
      >
        {!activeThread || activeThread.messages.length === 0 ? (
          <section className="mx-auto flex min-h-full w-full max-w-3xl flex-col justify-start px-4 py-4 sm:justify-center sm:px-6 sm:py-10" aria-labelledby="shadow-welcome">
            <div className="flex w-full flex-col items-start">
              <p className="mb-3 text-sm text-[var(--text-muted)]">MODY EVIL</p>
              <h1 id="shadow-welcome" className="font-ui-heading text-3xl font-medium text-[var(--text)] sm:text-4xl">
                {t('evilWelcome', lang)}
              </h1>
              <p className="mt-3 max-w-xl text-sm leading-6 text-[var(--text-secondary)] sm:text-base sm:leading-7">
                {t('evilSubtitle', lang)}
              </p>

              <div className="mt-8 grid w-full grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4" aria-label="Conversation starters">
                {evilPrompts.map((item) => (
                  <button
                    key={item.title}
                    type="button"
                    onClick={() => handlePromptClick(item.text)}
                    className="group rounded-xl border border-[var(--border)] bg-[var(--bg-2)] p-4 text-left transition-colors hover:border-[var(--border-hover)] hover:bg-[var(--bg-3)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--text-secondary)] sm:p-5"
                  >
                    <span className="block font-ui-heading text-sm font-medium text-[var(--text)] sm:text-base">{item.title}</span>
                    <span className="mt-1 block text-xs leading-5 text-[var(--text-secondary)] sm:text-sm">{item.sub}</span>
                  </button>
                ))}
              </div>
              <p className="mt-6 text-xs text-[var(--text-muted)] sm:text-sm">{t('evilFooter', lang)}</p>
            </div>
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

      <footer className="shrink-0 bg-gradient-to-t from-black via-black/90 to-transparent px-1 pb-[calc(env(safe-area-inset-bottom)+0.5rem)] pt-2 sm:px-0 sm:py-8">
        <div className="mx-auto w-full max-w-3xl px-2.5 sm:px-4">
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
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--bg-2)] px-2.5 py-2.5 transition-colors hover:border-[var(--border-hover)] focus-within:border-[var(--border-hover)] sm:px-5 sm:py-3.5">
            <input ref={fileInputRef} type="file" accept="image/png,image/jpeg,image/webp,image/gif" multiple className="sr-only" onChange={handleImageSelection} aria-label="Choose images to attach" />
            <div className="flex items-end gap-1.5 sm:gap-2">
              <button type="button" onClick={() => fileInputRef.current?.click()} disabled={isWaiting || isStreaming || pendingImages.length >= 4} aria-label="Attach image" title="Attach image" className="flex size-11 shrink-0 items-center justify-center rounded-full text-[var(--text-muted)] transition-colors hover:bg-[var(--bg-3)] hover:text-[var(--text)] disabled:opacity-35 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--text-secondary)]">
                <ImageIcon size={20} aria-hidden="true" />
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
                className="max-h-[180px] min-h-11 min-w-0 flex-1 resize-none bg-transparent px-2 py-2.5 text-sm leading-5 text-[var(--text)] outline-none placeholder:text-[var(--text-muted)] disabled:opacity-60 sm:px-3"
              />
              <button type="button" onClick={toggleVoiceInput} disabled={isWaiting || isStreaming} aria-label={isListening ? 'Stop voice input' : 'Start voice input'} title={isListening ? 'Stop voice input' : 'Speak to MODY'} className={`flex size-11 shrink-0 items-center justify-center rounded-full transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--text-secondary)] ${isListening ? 'animate-pulse bg-red-500/15 text-red-300' : 'text-[var(--text-muted)] hover:bg-[var(--bg-3)] hover:text-[var(--text)]'}`}>
                {isListening ? <MicOff size={20} aria-hidden="true" /> : <Mic size={20} aria-hidden="true" />}
              </button>
              {isStreaming || isWaiting ? (
                <button type="button" onClick={handleStop} aria-label="Stop response" title="Stop response" className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-[var(--bg-3)] text-[var(--text)] transition-colors hover:bg-[var(--border)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--text-secondary)]">
                  <Square size={14} fill="currentColor" aria-hidden="true" />
                </button>
              ) : (
                <button type="button" onClick={handleSubmit} aria-label="Send message" title="Send message" disabled={!input.trim() && pendingImages.length === 0} className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-[var(--text)] text-[var(--bg)] transition-all hover:scale-105 active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--text-secondary)] disabled:cursor-not-allowed disabled:bg-[var(--bg-3)] disabled:text-[var(--text-muted)]">
                  <ArrowUp size={18} strokeWidth={3} aria-hidden="true" />
                </button>
              )}
            </div>
          </div>
          <p className="mt-3 px-1 pb-2 text-center text-xs leading-5 text-[var(--text-muted)]">{t('evilDisclaimer', lang)}</p>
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
    <article className="shadow-message-enter px-3 py-4 sm:px-6 sm:py-6" aria-label={isUser ? 'Your message' : 'MODY EVIL response'}>
      <div className={`mx-auto flex w-full max-w-3xl ${isUser ? 'justify-end' : 'justify-start gap-3'}`}>
        {!isUser && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src="/mody-evil-avatar.png" alt="MODY Evil" className="mt-1 size-8 shrink-0 rounded-xl border border-[var(--border)] object-cover" />
        )}
        <div className={`flex max-w-[88%] flex-col sm:max-w-[85%] ${isUser ? 'items-end' : 'items-start'}`}>
          <div className={isUser
            ? 'rounded-3xl rounded-tr-sm border border-[var(--border)] bg-[var(--bg-2)] px-4 py-3 text-[var(--text)] sm:px-5 sm:py-3.5'
            : 'w-full py-1 text-[var(--text)]'}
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
