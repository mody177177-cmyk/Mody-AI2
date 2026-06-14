'use client';

import { useState, useRef, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import { Code, Send, Square, RotateCcw, Copy, Check } from 'lucide-react';
import { useTheme } from '@/components/providers/ThemeProvider';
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
    'Write a React hook for debouncing',
    'Explain async/await vs Promises',
    'Fix my Python code: def sum(a,b) return a+b',
    'Write a binary search algorithm in TypeScript',
  ],
  de: [
    'Schreib einen React Hook für Debouncing',
    'Erkläre async/await vs Promises',
    'Erstelle eine REST API mit Express.js',
    'Schreib einen Binärsuche-Algorithmus in TypeScript',
  ],
};

export default function CodeAIView({ language }: CodeAIViewProps) {
  const { theme } = useTheme();
  const isDark = theme === 'dark';
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [isStreaming, setIsStreaming] = useState(false);
  const [isWaiting, setIsWaiting] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const abortRef = useRef<AbortController | null>(null);
  const streamRef = useRef('');

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isWaiting]);

  const sendMessage = useCallback(async (content: string) => {
    if (!content.trim() || isStreaming) return;

    const userMsg: Message = { id: Date.now().toString(), role: 'user', content };
    const allMessages = [...messages, userMsg];
    setMessages(allMessages);
    setInput('');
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

      setIsWaiting(false);
      setIsStreaming(true);
      setMessages(prev => [...prev, { id: assistantId, role: 'assistant', content: '' }]);

      const reader = response.body?.getReader();
      if (!reader) throw new Error('No reader');
      const decoder = new TextDecoder();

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
              streamRef.current += parsed.content;
              setMessages(prev => prev.map(m => m.id === assistantId ? { ...m, content: streamRef.current } : m));
            }
          } catch {}
        }
      }
    } catch (err) {
      if (!(err instanceof Error && err.name === 'AbortError')) {
        setMessages(prev => {
          const last = prev[prev.length - 1];
          if (last?.role === 'assistant' && last.content === '') {
            return [...prev.slice(0, -1), { id: assistantId, role: 'assistant', content: 'Something went wrong. Please try again.' }];
          }
          return [...prev, { id: assistantId, role: 'assistant', content: 'Something went wrong. Please try again.' }];
        });
      }
    } finally {
      setIsStreaming(false);
      setIsWaiting(false);
      abortRef.current = null;
    }
  }, [messages, isStreaming]);

  const handleStop = () => {
    abortRef.current?.abort();
    setIsStreaming(false);
    setIsWaiting(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage(input);
    }
  };

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className={`px-6 py-4 border-b flex-shrink-0 ${isDark ? 'border-dark-border' : 'border-light-border'}`}>
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-violet-500/10 flex items-center justify-center">
            <Code size={16} className="text-violet-400" />
          </div>
          <div>
            <div className={`text-sm font-semibold ${isDark ? 'text-dark-text' : 'text-light-text'}`}>
              MODY Code
            </div>
            <div className={`text-xs ${isDark ? 'text-dark-text-secondary' : 'text-light-text-secondary'}`}>
              {language === 'de' ? 'KI-gestützter Code-Assistent' : 'AI-powered coding assistant'}
            </div>
          </div>
          <span className="ml-auto text-[9px] px-2 py-0.5 rounded bg-violet-500/10 text-violet-400 font-medium">NEW</span>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto">
        {messages.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center px-4 py-8">
            <div className="w-16 h-16 rounded-2xl bg-violet-500/10 flex items-center justify-center mb-4">
              <Code size={32} className="text-violet-400" />
            </div>
            <h2 className={`text-lg font-semibold mb-1 ${isDark ? 'text-dark-text' : 'text-light-text'}`}>
              {language === 'de' ? 'MODY Code' : 'MODY Code'}
            </h2>
            <p className={`text-sm text-center mb-8 ${isDark ? 'text-dark-text-secondary' : 'text-light-text-secondary'}`}>
              {language === 'de'
                ? 'Frag mich alles über Code — ich schreibe, erkläre und debugge.'
                : 'Ask me anything about code — I write, explain, and debug.'}
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 w-full max-w-lg">
              {SUGGESTIONS[language].map((s, i) => (
                <button
                  key={i}
                  onClick={() => sendMessage(s)}
                  className={`text-left px-4 py-3 rounded-xl text-sm border transition-colors ${
                    isDark
                      ? 'border-dark-border hover:border-violet-500/50 hover:bg-violet-500/5 text-dark-text-secondary hover:text-dark-text'
                      : 'border-light-border hover:border-violet-400/50 hover:bg-violet-50 text-light-text-secondary hover:text-light-text'
                  }`}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="max-w-3xl mx-auto px-4 py-4 space-y-6">
            {messages.map((msg) => (
              <MessageBlock key={msg.id} message={msg} isDark={isDark} isStreaming={isStreaming && msg.role === 'assistant' && msg === messages[messages.length - 1]} />
            ))}
            {isWaiting && (
              <div className="flex gap-3">
                <div className="w-8 h-8 rounded-lg bg-violet-500/10 flex items-center justify-center flex-shrink-0">
                  <Code size={14} className="text-violet-400" />
                </div>
                <div className={`flex items-center gap-1.5 px-4 py-3 rounded-xl ${isDark ? 'bg-white/5' : 'bg-black/5'}`}>
                  {[0, 1, 2].map(i => (
                    <motion.div key={i} className="w-1.5 h-1.5 rounded-full bg-violet-400"
                      animate={{ opacity: [0.3, 1, 0.3] }}
                      transition={{ duration: 1.2, repeat: Infinity, delay: i * 0.2 }}
                    />
                  ))}
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>
        )}
      </div>

      {/* Input */}
      <div className={`px-4 py-3 border-t flex-shrink-0 ${isDark ? 'border-dark-border' : 'border-light-border'}`}>
        <div className="max-w-3xl mx-auto">
          <div className={`flex items-end gap-2 rounded-xl border p-2 ${isDark ? 'bg-dark-input border-dark-border' : 'bg-light-input border-light-border'}`}>
            <textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={language === 'de' ? 'Frag mich über Code...' : 'Ask me about code...'}
              rows={1}
              className={`flex-1 resize-none bg-transparent text-sm outline-none py-1.5 px-2 max-h-40 ${isDark ? 'text-dark-text placeholder:text-dark-text-secondary' : 'text-light-text placeholder:text-light-text-secondary'}`}
              style={{ minHeight: '36px' }}
              onInput={(e) => {
                const target = e.target as HTMLTextAreaElement;
                target.style.height = 'auto';
                target.style.height = `${Math.min(target.scrollHeight, 160)}px`;
              }}
            />
            {isStreaming ? (
              <button onClick={handleStop} className="p-2 rounded-lg bg-red-500/10 text-red-400 hover:bg-red-500/20 transition-colors">
                <Square size={16} />
              </button>
            ) : (
              <button
                onClick={() => sendMessage(input)}
                disabled={!input.trim()}
                className="p-2 rounded-lg bg-violet-500 text-white hover:bg-violet-600 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
              >
                <Send size={16} />
              </button>
            )}
          </div>
          {messages.length > 0 && (
            <button
              onClick={() => { setMessages([]); setInput(''); }}
              className={`mt-2 flex items-center gap-1.5 text-xs ${isDark ? 'text-dark-text-secondary hover:text-dark-text' : 'text-light-text-secondary hover:text-light-text'}`}
            >
              <RotateCcw size={11} />
              {language === 'de' ? 'Neue Unterhaltung' : 'New conversation'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

function MessageBlock({ message, isDark, isStreaming }: { message: Message; isDark: boolean; isStreaming: boolean }) {
  const [copied, setCopied] = useState(false);

  if (message.role === 'user') {
    return (
      <div className="flex justify-end">
        <div className={`max-w-[80%] px-4 py-2.5 rounded-xl text-sm ${isDark ? 'bg-white/10 text-dark-text' : 'bg-black/5 text-light-text'}`}>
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
      <div className="w-8 h-8 rounded-lg bg-violet-500/10 flex items-center justify-center flex-shrink-0 mt-0.5">
        <Code size={14} className="text-violet-400" />
      </div>
      <div className="flex-1 min-w-0">
        <div className={`prose prose-sm max-w-none text-sm ${isDark ? 'prose-invert' : ''}`}>
          <ReactMarkdown
            components={{
              code({ node, className, children, ...props }: any) {
                const isBlock = !props.inline;
                const lang = className?.replace('language-', '') || '';
                const code = String(children).replace(/\n$/, '');
                if (isBlock) {
                  return <CodeBlock code={code} lang={lang} isDark={isDark} />;
                }
                return (
                  <code className={`px-1.5 py-0.5 rounded text-xs font-mono ${isDark ? 'bg-white/10 text-violet-300' : 'bg-black/5 text-violet-600'}`} {...props}>
                    {children}
                  </code>
                );
              },
            }}
          >
            {message.content}
          </ReactMarkdown>
        </div>
        {!isStreaming && message.content && (
          <button onClick={copyAll} className={`mt-2 flex items-center gap-1 text-xs transition-colors ${isDark ? 'text-dark-text-secondary hover:text-dark-text' : 'text-light-text-secondary hover:text-light-text'}`}>
            {copied ? <Check size={11} /> : <Copy size={11} />}
            {copied ? 'Copied!' : 'Copy'}
          </button>
        )}
      </div>
    </div>
  );
}

function CodeBlock({ code, lang, isDark }: { code: string; lang: string; isDark: boolean }) {
  const [copied, setCopied] = useState(false);

  const copy = () => {
    navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className={`relative rounded-xl overflow-hidden border my-3 ${isDark ? 'border-white/10 bg-[#0d0d0d]' : 'border-black/10 bg-gray-950'}`}>
      <div className={`flex items-center justify-between px-4 py-2 border-b ${isDark ? 'border-white/5' : 'border-black/10'}`}>
        <span className="text-xs text-violet-400 font-mono">{lang || 'code'}</span>
        <button onClick={copy} className="flex items-center gap-1 text-xs text-gray-400 hover:text-white transition-colors">
          {copied ? <Check size={11} /> : <Copy size={11} />}
          {copied ? 'Copied!' : 'Copy'}
        </button>
      </div>
      <pre className="overflow-x-auto p-4 text-xs font-mono text-gray-200 leading-relaxed">
        <code>{code}</code>
      </pre>
    </div>
  );
}
