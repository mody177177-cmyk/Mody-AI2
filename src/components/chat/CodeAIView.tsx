'use client';

import { useState, useRef, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Terminal, Send, Square, RotateCcw, Copy, Check, ChevronRight, Cpu } from 'lucide-react';
import type { Language } from '@/lib/types';
import ReactMarkdown from 'react-markdown';

interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
}

interface CodeAIViewProps {
  language: Language;
}

const SUGGESTIONS = {
  en: [
    { label: 'React Hook', prompt: 'Write a custom React hook for debouncing input values' },
    { label: 'Binary Search', prompt: 'Implement binary search in TypeScript with full type safety' },
    { label: 'SQL Query', prompt: 'Write an optimized SQL query to find the top 10 customers by revenue' },
    { label: 'API Debug', prompt: 'Why would a Next.js API route return 405 Method Not Allowed?' },
  ],
  de: [
    { label: 'React Hook', prompt: 'Schreib einen Custom React Hook für Debouncing' },
    { label: 'Binäre Suche', prompt: 'Implementiere Binäre Suche in TypeScript mit vollständiger Typsicherheit' },
    { label: 'SQL Query', prompt: 'Schreib eine optimierte SQL-Abfrage für die Top 10 Kunden nach Umsatz' },
    { label: 'API Debug', prompt: 'Warum gibt eine Next.js API Route 405 Method Not Allowed zurück?' },
  ],
};

export default function CodeAIView({ language }: CodeAIViewProps) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [isStreaming, setIsStreaming] = useState(false);
  const [isWaiting, setIsWaiting] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const abortRef = useRef<AbortController | null>(null);
  const streamRef = useRef('');
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isWaiting]);

  const sendMessage = useCallback(async (content: string) => {
    if (!content.trim() || isStreaming) return;

    const userMsg: Message = { id: Date.now().toString(), role: 'user', content };
    const allMessages = [...messages, userMsg];
    setMessages(allMessages);
    setInput('');
    if (textareaRef.current) { textareaRef.current.style.height = '44px'; }
    setIsWaiting(true);

    const assistantId = (Date.now() + 1).toString();
    streamRef.current = '';

    try {
      const controller = new AbortController();
      abortRef.current = controller;

      const response = await fetch('/api/chat-code', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: allMessages.map(m => ({ role: m.role, content: m.content })),
        }),
        signal: controller.signal,
      });

      if (!response.ok) throw new Error('Request failed');

      setIsStreaming(true);
      setMessages(prev => [...prev, { id: assistantId, role: 'assistant', content: '' }]);

      const reader = response.body?.getReader();
      if (!reader) throw new Error('No reader');
      const decoder = new TextDecoder();
      let pending = '';
      const processLine = (line: string) => {
        const trimmed = line.trim();
        if (!trimmed.startsWith('data: ') || trimmed === 'data: [DONE]') return;
        try {
          const parsed = JSON.parse(trimmed.slice(6));
          if (typeof parsed.content === 'string' && parsed.content) {
            setIsWaiting(false);
            streamRef.current += parsed.content;
            setMessages(prev => prev.map(m =>
              m.id === assistantId ? { ...m, content: streamRef.current } : m
            ));
          }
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
    } catch (err) {
      if (!(err instanceof Error && err.name === 'AbortError')) {
        setMessages(prev => {
          const last = prev[prev.length - 1];
          if (last?.role === 'assistant' && last.content === '') {
            return [...prev.slice(0, -1), { id: assistantId, role: 'assistant', content: 'Something went wrong. Please try again.' }];
          }
          return prev;
        });
      }
    } finally {
      setIsStreaming(false);
      setIsWaiting(false);
      abortRef.current = null;
    }
  }, [messages, isStreaming]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage(input);
    }
  };

  const handleInput = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setInput(e.target.value);
    e.target.style.height = '44px';
    e.target.style.height = `${Math.min(e.target.scrollHeight, 160)}px`;
  };

  return (
    <div className="flex flex-col h-full bg-[#0a0a0f]">
      {/* Top bar — editor-style */}
      <div className="flex items-center gap-3 px-5 py-3 border-b border-white/[0.06] bg-[#0d0d14] flex-shrink-0">
        <div className="flex items-center gap-2">
          <div className="w-2 h-2 rounded-full bg-red-500/80" />
          <div className="w-2 h-2 rounded-full bg-yellow-500/80" />
          <div className="w-2 h-2 rounded-full bg-green-500/80" />
        </div>
        <div className="flex items-center gap-2 ml-3">
          <Terminal size={14} className="text-violet-400" />
          <span className="text-xs font-mono text-white/60">mody-code — chat</span>
        </div>
        <div className="ml-auto flex items-center gap-1.5">
          <Cpu size={12} className="text-violet-400/60" />
          <span className="text-[10px] font-mono text-white/30">mody-core-v1</span>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto">
        {messages.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center px-6 py-12">
            {/* Animated icon */}
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
              className="mb-8"
            >
              <div className="w-20 h-20 rounded-2xl bg-violet-500/10 border border-violet-500/20 flex items-center justify-center">
                <Terminal size={36} className="text-violet-400" />
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.1 }}
              className="text-center mb-10"
            >
              <h2 className="text-2xl font-bold text-white mb-2 tracking-tight">MODY Code</h2>
              <p className="text-sm text-white/40 font-mono">
                {language === 'de'
                  ? '// Dein KI-Coding-Partner — schreib, debug, erkläre'
                  : '// Your AI coding partner — write, debug, explain'}
              </p>
            </motion.div>

            {/* Suggestion chips */}
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.2 }}
              className="grid grid-cols-2 gap-2 w-full max-w-md"
            >
              {SUGGESTIONS[language].map((s, i) => (
                <button
                  key={i}
                  onClick={() => sendMessage(s.prompt)}
                  className="group text-left px-4 py-3 rounded-lg border border-white/[0.06] bg-white/[0.02] hover:bg-violet-500/10 hover:border-violet-500/30 transition-all"
                >
                  <div className="flex items-center gap-2 mb-1">
                    <ChevronRight size={11} className="text-violet-400/60 group-hover:text-violet-400 transition-colors" />
                    <span className="text-[10px] font-mono text-violet-400/60 group-hover:text-violet-400 transition-colors">{s.label}</span>
                  </div>
                  <p className="text-xs text-white/40 group-hover:text-white/60 transition-colors leading-relaxed">{s.prompt}</p>
                </button>
              ))}
            </motion.div>
          </div>
        ) : (
          <div className="max-w-3xl mx-auto px-4 py-6 space-y-8">
            <AnimatePresence initial={false}>
              {messages.map((msg, i) => (
                <motion.div
                  key={msg.id}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.25 }}
                >
                  <MessageBlock
                    message={msg}
                    isStreaming={isStreaming && i === messages.length - 1 && msg.role === 'assistant'}
                  />
                </motion.div>
              ))}
            </AnimatePresence>

            {isWaiting && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="flex items-center gap-3"
              >
                <div className="w-7 h-7 rounded-md bg-violet-500/10 border border-violet-500/20 flex items-center justify-center flex-shrink-0">
                  <Terminal size={13} className="text-violet-400" />
                </div>
                <div className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-white/[0.03] border border-white/[0.06]">
                  {[0, 1, 2].map(i => (
                    <motion.div
                      key={i}
                      className="w-1 h-1 rounded-full bg-violet-400"
                      animate={{ opacity: [0.2, 1, 0.2], scale: [0.8, 1.2, 0.8] }}
                      transition={{ duration: 1.2, repeat: Infinity, delay: i * 0.2 }}
                    />
                  ))}
                </div>
              </motion.div>
            )}
            <div ref={messagesEndRef} />
          </div>
        )}
      </div>

      {/* Input bar */}
      <div className="px-4 py-4 border-t border-white/[0.06] bg-[#0d0d14] flex-shrink-0">
        <div className="max-w-3xl mx-auto">
          <div className="flex items-end gap-2 rounded-xl border border-white/[0.08] bg-white/[0.03] p-2 focus-within:border-violet-500/40 transition-colors">
            <textarea
              ref={textareaRef}
              value={input}
              onChange={handleInput}
              onKeyDown={handleKeyDown}
              placeholder={language === 'de' ? '// Frag mich über Code...' : '// Ask me about code...'}
              rows={1}
              className="flex-1 resize-none bg-transparent text-sm outline-none py-2 px-2 font-mono text-white placeholder:text-white/20"
              style={{ minHeight: '44px', maxHeight: '160px' }}
            />
            <div className="flex gap-1.5 pb-0.5">
              {messages.length > 0 && (
                <button
                  onClick={() => setMessages([])}
                  className="p-2 rounded-lg text-white/20 hover:text-white/50 hover:bg-white/5 transition-colors"
                  title={language === 'de' ? 'Neu starten' : 'Reset'}
                >
                  <RotateCcw size={14} />
                </button>
              )}
              {isStreaming ? (
                <button onClick={() => { abortRef.current?.abort(); setIsStreaming(false); setIsWaiting(false); }}
                  className="p-2 rounded-lg bg-red-500/10 text-red-400 hover:bg-red-500/20 transition-colors">
                  <Square size={14} />
                </button>
              ) : (
                <button
                  onClick={() => sendMessage(input)}
                  disabled={!input.trim()}
                  className="p-2 rounded-lg bg-violet-500 text-white hover:bg-violet-600 disabled:opacity-20 disabled:cursor-not-allowed transition-colors"
                >
                  <Send size={14} />
                </button>
              )}
            </div>
          </div>
          <p className="mt-2 text-[10px] text-white/15 font-mono text-center">
            {language === 'de' ? 'Shift+Enter für neue Zeile · Enter zum Senden' : 'Shift+Enter for new line · Enter to send'}
          </p>
        </div>
      </div>
    </div>
  );
}

function MessageBlock({ message, isStreaming }: { message: Message; isStreaming: boolean }) {
  const [copied, setCopied] = useState(false);

  if (message.role === 'user') {
    return (
      <div className="flex justify-end">
        <div className="max-w-[80%] px-4 py-3 rounded-xl bg-violet-500/10 border border-violet-500/20 text-sm text-white/80 font-mono leading-relaxed">
          {message.content}
        </div>
      </div>
    );
  }

  const copyAll = () => {
    navigator.clipboard.writeText(message.content);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="flex gap-3">
      <div className="w-7 h-7 rounded-md bg-violet-500/10 border border-violet-500/20 flex items-center justify-center flex-shrink-0 mt-0.5">
        <Terminal size={13} className="text-violet-400" />
      </div>
      <div className="flex-1 min-w-0">
        <div className="text-sm text-white/85 leading-relaxed">
          <ReactMarkdown
            components={{
              p({ children }) {
                return <p className="mb-3 last:mb-0 text-white/75">{children}</p>;
              },
              strong({ children }) {
                return <strong className="text-white font-semibold">{children}</strong>;
              },
              ul({ children }) {
                return <ul className="list-none space-y-1 mb-3 pl-2">{children}</ul>;
              },
              li({ children }) {
                return (
                  <li className="flex gap-2 text-white/65">
                    <span className="text-violet-400 mt-0.5 flex-shrink-0">›</span>
                    <span>{children}</span>
                  </li>
                );
              },
              code({ node, className, children, ...props }: any) {
                const isBlock = !props.inline;
                const lang = className?.replace('language-', '') || '';
                const code = String(children).replace(/\n$/, '');
                if (isBlock) {
                  return <CodeBlock code={code} lang={lang} />;
                }
                return (
                  <code className="px-1.5 py-0.5 rounded text-xs font-mono bg-violet-500/10 text-violet-300 border border-violet-500/20">
                    {children}
                  </code>
                );
              },
              h1({ children }) { return <h1 className="text-lg font-bold text-white mb-2 mt-4">{children}</h1>; },
              h2({ children }) { return <h2 className="text-base font-semibold text-white mb-2 mt-4">{children}</h2>; },
              h3({ children }) { return <h3 className="text-sm font-semibold text-white/90 mb-1.5 mt-3">{children}</h3>; },
            }}
          >
            {message.content}
          </ReactMarkdown>
        </div>
        {!isStreaming && message.content && (
          <button onClick={copyAll} className="mt-3 flex items-center gap-1.5 text-[11px] font-mono text-white/20 hover:text-white/50 transition-colors">
            {copied ? <Check size={11} className="text-green-400" /> : <Copy size={11} />}
            {copied ? 'copied!' : 'copy response'}
          </button>
        )}
      </div>
    </div>
  );
}

function CodeBlock({ code, lang }: { code: string; lang: string }) {
  const [copied, setCopied] = useState(false);

  const copy = () => {
    navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="relative rounded-xl overflow-hidden border border-white/[0.08] my-4 bg-[#070710]">
      {/* Code header bar */}
      <div className="flex items-center justify-between px-4 py-2.5 border-b border-white/[0.06] bg-white/[0.02]">
        <div className="flex items-center gap-2">
          <div className="flex gap-1">
            <div className="w-2 h-2 rounded-full bg-white/10" />
            <div className="w-2 h-2 rounded-full bg-white/10" />
            <div className="w-2 h-2 rounded-full bg-white/10" />
          </div>
          <span className="text-[10px] font-mono text-violet-400/70 ml-1">{lang || 'code'}</span>
        </div>
        <button
          onClick={copy}
          className="flex items-center gap-1.5 text-[10px] font-mono text-white/25 hover:text-white/60 transition-colors"
        >
          {copied ? <Check size={10} className="text-green-400" /> : <Copy size={10} />}
          {copied ? 'copied!' : 'copy'}
        </button>
      </div>
      {/* Code content */}
      <pre className="overflow-x-auto p-5 text-[13px] font-mono text-white leading-[1.7] tracking-wide">
        <code>{code}</code>
      </pre>
    </div>
  );
}
