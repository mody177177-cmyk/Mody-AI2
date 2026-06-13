'use client';

import { useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { oneDark } from 'react-syntax-highlighter/dist/cjs/styles/prism';
import { Copy, Check, ThumbsUp, ThumbsDown, RefreshCw, User } from 'lucide-react';
import { useTheme } from '@/components/providers/ThemeProvider';
import type { ChatMessage, UserSettings } from '@/lib/types';
import { formatTimestamp, estimateTokens } from '@/lib/utils';

interface MessageBubbleProps {
  message: ChatMessage;
  isStreaming?: boolean;
  onRegenerate?: () => void;
  onLike?: () => void;
  onDislike?: () => void;
  isLast?: boolean;
  settings: UserSettings;
}

export default function MessageBubble({ message, isStreaming, onRegenerate, onLike, onDislike, isLast, settings }: MessageBubbleProps) {
  const { theme } = useTheme();
  const isDark = theme === 'dark';
  const [copiedMessage, setCopiedMessage] = useState(false);
  const isUser = message.role === 'user';
  const tokens = estimateTokens(message.content);

  const handleCopyMessage = async () => { await navigator.clipboard.writeText(message.content); setCopiedMessage(true); setTimeout(() => setCopiedMessage(false), 2000); };

  const fontSize = settings.fontSize === 'small' ? 'text-[13px]' : settings.fontSize === 'large' ? 'text-[17px]' : 'text-[15px]';

  return (
    <div className="py-4">
      <div className="max-w-3xl mx-auto px-4 md:px-0">
        <div className={`flex gap-3 ${isUser ? 'justify-end' : 'justify-start'}`}>
          {!isUser && (
            <div className="flex-shrink-0 w-7 h-7 rounded-full bg-accent flex items-center justify-center mt-0.5">
              <span className="text-white text-xs font-bold">M</span>
            </div>
          )}
          <div className={`flex flex-col ${isUser ? 'items-end' : 'items-start'} max-w-[85%] md:max-w-[75%]`}>
            <div className={`rounded-2xl px-4 py-3 ${isUser ? isDark ? 'bg-dark-input text-dark-text' : 'bg-light-input text-light-text' : isDark ? 'text-dark-text' : 'text-light-text'}`}>
              {isUser ? (
                <p className={`${fontSize} leading-relaxed whitespace-pre-wrap`}>{message.content}</p>
              ) : (
                <div className={`prose-chat ${fontSize}`}>
                  <ReactMarkdown remarkPlugins={[remarkGfm]} components={{
                    code({ className, children, ...props }) {
                      const match = /language-(\w+)/.exec(className || '');
                      const codeString = String(children).replace(/\n$/, '');
                      if (match) return <CodeBlock code={codeString} language={match[1]} isDark={isDark} />;
                      return <code className={className} {...props}>{children}</code>;
                    },
                  }}>
                    {message.content}
                  </ReactMarkdown>
                  {isStreaming && <span className="inline-flex ml-0.5"><span className="w-2 h-4 bg-accent/80 animate-pulse rounded-sm" /></span>}
                </div>
              )}
            </div>
            {!isStreaming && message.content && !isUser && (
              <div className="flex items-center gap-1 mt-1.5">
                {settings.showTimestamps && <span className={`text-[11px] px-1 ${isDark ? 'text-dark-text-secondary' : 'text-light-text-secondary'}`}>{formatTimestamp(message.timestamp)}</span>}
                {settings.showTokenCount && <span className={`text-[11px] ${isDark ? 'text-dark-text-secondary' : 'text-light-text-secondary'}`}>· ~{tokens} tokens</span>}
                <div className="flex items-center gap-0.5 ml-1">
                  <ActionBtn onClick={handleCopyMessage} isDark={isDark}>{copiedMessage ? <Check size={13} /> : <Copy size={13} />}</ActionBtn>
                  <ActionBtn onClick={onLike} isDark={isDark} active={message.liked}><ThumbsUp size={13} /></ActionBtn>
                  <ActionBtn onClick={onDislike} isDark={isDark} active={message.disliked}><ThumbsDown size={13} /></ActionBtn>
                  {isLast && onRegenerate && <ActionBtn onClick={onRegenerate} isDark={isDark}><RefreshCw size={13} /></ActionBtn>}
                </div>
              </div>
            )}
          </div>
          {isUser && (
            <div className={`flex-shrink-0 w-7 h-7 rounded-full flex items-center justify-center mt-0.5 ${isDark ? 'bg-dark-input' : 'bg-light-input'}`}>
              <User size={14} className={isDark ? 'text-dark-text-secondary' : 'text-light-text-secondary'} />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function ActionBtn({ onClick, isDark, active, children }: { onClick?: () => void; isDark: boolean; active?: boolean; children: React.ReactNode }) {
  return (
    <button onClick={onClick} className={`p-1 rounded transition-colors ${active ? 'text-accent' : isDark ? 'text-dark-text-secondary hover:text-dark-text hover:bg-white/5' : 'text-light-text-secondary hover:text-light-text hover:bg-black/5'}`}>
      {children}
    </button>
  );
}

function CodeBlock({ code, language, isDark }: { code: string; language: string; isDark: boolean }) {
  const [copied, setCopied] = useState(false);
  const handleCopy = async () => { await navigator.clipboard.writeText(code); setCopied(true); setTimeout(() => setCopied(false), 2000); };

  return (
    <div className={`rounded-lg overflow-hidden my-3 border ${isDark ? 'border-dark-border' : 'border-light-border'}`}>
      <div className={`flex items-center justify-between px-4 py-2 ${isDark ? 'bg-[#1a1a1a]' : 'bg-gray-100'}`}>
        <span className={`text-xs font-medium ${isDark ? 'text-dark-text-secondary' : 'text-light-text-secondary'}`}>{language}</span>
        <button onClick={handleCopy} className={`flex items-center gap-1.5 text-xs px-2 py-1 rounded transition-colors ${isDark ? 'text-dark-text-secondary hover:text-dark-text hover:bg-white/5' : 'text-light-text-secondary hover:text-light-text hover:bg-black/5'}`}>
          {copied ? <Check size={12} /> : <Copy size={12} />}
          {copied ? 'Copied' : 'Copy'}
        </button>
      </div>
      <SyntaxHighlighter language={language} style={oneDark} customStyle={{ margin: 0, padding: '16px', background: isDark ? '#0d0d0d' : '#f8f8f8', fontSize: '13px', lineHeight: '1.6', borderRadius: 0 }} wrapLongLines>
        {code}
      </SyntaxHighlighter>
    </div>
  );
}
