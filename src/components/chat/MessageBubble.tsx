'use client';

import { useState, memo } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { vscDarkPlus } from 'react-syntax-highlighter/dist/cjs/styles/prism';
import { Copy, Check, ThumbsUp, ThumbsDown, RefreshCw, Brain, ChevronDown } from 'lucide-react';
import { motion } from 'framer-motion';
import type { ChatMessage, UserSettings } from '@/lib/types';
import { formatTimestamp, estimateTokens } from '@/lib/utils';
import { t } from '@/lib/i18n';

function parseAssistantContent(content: string) {
  const summaryMatch = content.match(/<mody-summary>([\s\S]*?)(?:<\/mody-summary>|$)/i);
  const answerContent = content
    .replace(/<think>[\s\S]*?(?:<\/think>|$)/gi, '')
    .replace(/<mody-summary>[\s\S]*?(?:<\/mody-summary>|$)/i, '')
    .trim();

  return { answerContent, approachSummary: summaryMatch?.[1].trim() || '' };
}

interface MessageBubbleProps {
  message: ChatMessage;
  isStreaming?: boolean;
  onRegenerate?: () => void;
  onLike?: () => void;
  onDislike?: () => void;
  isLast?: boolean;
  settings: UserSettings;
}

export default memo(function MessageBubble({ message, isStreaming, onRegenerate, onLike, onDislike, isLast, settings }: MessageBubbleProps) {
  const [copiedMessage, setCopiedMessage] = useState(false);
  const [isThinkingExpanded, setIsThinkingExpanded] = useState(false);
  const isUser = message.role === 'user';
  const { answerContent, approachSummary } = parseAssistantContent(message.content || '');
  const tokens = estimateTokens(isUser ? message.content : answerContent);
  const fontSize = settings.fontSize === 'small' ? '13px' : settings.fontSize === 'large' ? '16px' : '14px';

  const handleCopyMessage = async () => {
    await navigator.clipboard.writeText(answerContent);
    setCopiedMessage(true);
    setTimeout(() => setCopiedMessage(false), 2000);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
      className="py-4 sm:py-6"
    >
      <div className="max-w-3xl mx-auto px-3 sm:px-6 md:px-4">
        <div className={`flex gap-2.5 sm:gap-4 ${isUser ? 'justify-end' : 'justify-start'} group/msg`}>
          
          {/* AI Avatar */}
          {!isUser && (
            <div className="flex-shrink-0 w-8 h-8 rounded-xl bg-[var(--bg-2)] border border-[var(--border)] flex items-center justify-center mt-1 shadow-sm overflow-hidden">
              <img src="/logo.jpg" alt="MODY" className="w-full h-full object-cover" />
            </div>
          )}

          <div className={`flex flex-col ${isUser ? 'items-end' : 'items-start'} max-w-[85%]`}>
            {/* Attached Images */}
            {message.images && message.images.length > 0 && (
              <div className="flex flex-wrap gap-2 mb-3">
                {message.images.map((img, i) => {
                  const isGenerated = img.startsWith('http') && !img.startsWith('data:');
                  return (
                    <div key={i} className={`relative rounded-2xl overflow-hidden border border-white/10 shadow-lg ${isGenerated ? 'w-full max-w-sm' : 'w-48 h-48'}`}>
                      <img src={img} alt={isGenerated ? 'AI generated' : 'attachment'} className={`relative w-full object-cover ${isGenerated ? 'min-h-[240px]' : 'h-full'}`} />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent pointer-events-none" />
                    </div>
                  );
                })}
              </div>
            )}

            {/* Bubble Background */}
            <div
              className={`relative ${isUser ? 'rounded-3xl rounded-tr-sm border border-[var(--border)] bg-[var(--bg-2)] px-4 py-3 shadow-lg backdrop-blur-xl sm:px-5 sm:py-3.5' : 'py-1'}`}
            >
              <div className="relative z-10">
                {isUser ? (
                  <p className="font-mono-code text-[var(--text)] leading-relaxed whitespace-pre-wrap" style={{ fontSize }}>
                    {message.content}
                  </p>
                ) : (
                  <div className="prose-chat text-[var(--text)] font-mono-code leading-[1.8]" style={{ fontSize }}>
                    <ReactMarkdown remarkPlugins={[remarkGfm]} components={{
                      code({ className, children, ...props }) {
                        const match = /language-(\w+)/.exec(className || '');
                        const codeStr = String(children).replace(/\n$/, '');
                        if (match) return <CodeBlock code={codeStr} language={match[1]} />;
                        return <code className="bg-[var(--bg-3)] text-[var(--text)] border border-[var(--border)] rounded-md px-1.5 py-0.5 text-[0.9em]" {...props}>{children}</code>;
                      },
                    }}>
                      {answerContent}
                    </ReactMarkdown>
                    
                    {/* Blinking Cursor */}
                    {isStreaming && (
                      <span className="inline-block w-2.5 h-[1.2em] ml-1 align-middle bg-[var(--text)] animate-pulse rounded-sm opacity-70" />
                    )}
                    {message.responseMode === 'thinking' && (
                      <div className="mt-4 max-w-xl">
                        <button
                          type="button"
                          aria-expanded={isThinkingExpanded}
                          aria-controls={`mody-approach-${message.id}`}
                          onClick={() => setIsThinkingExpanded((expanded) => !expanded)}
                          className="flex min-h-10 items-center gap-2 rounded-xl border border-violet-300/15 bg-violet-300/[0.06] px-3 py-2 text-xs font-medium text-violet-100/80 transition-colors hover:bg-violet-300/10"
                        >
                          <Brain size={14} aria-hidden="true" />
                          <span>{t('thinkingSummary', settings.language)}</span>
                          <ChevronDown size={14} aria-hidden="true" className={`transition-transform ${isThinkingExpanded ? 'rotate-180' : ''}`} />
                        </button>
                        {isThinkingExpanded && (
                          <div id={`mody-approach-${message.id}`} role="region" className="mt-2 rounded-xl border border-white/5 bg-white/[0.025] px-3 py-2.5 text-xs leading-relaxed text-[var(--text-secondary)]">
                            {approachSummary
                              ? <ReactMarkdown remarkPlugins={[remarkGfm]}>{approachSummary}</ReactMarkdown>
                              : <p>{isStreaming ? t('thinkingSummaryStreaming', settings.language) : t('thinkingSummaryFallback', settings.language)}</p>}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* AI Action Buttons */}
            {!isStreaming && message.content && !isUser && (
              <div className="flex items-center gap-2 mt-3 opacity-100 transition-opacity duration-300 md:opacity-0 md:group-hover/msg:opacity-100 md:group-focus-within/msg:opacity-100">
                {settings.showTimestamps && (
                  <span className="text-[10px] font-mono-code text-[var(--text-secondary)] mr-2">
                    {formatTimestamp(message.timestamp)}
                  </span>
                )}
                {settings.showTokenCount && (
                  <span className="text-[10px] font-mono-code text-[var(--text-secondary)] mr-2">
                    ~{tokens} tokens
                  </span>
                )}
                <ActionBtn onClick={handleCopyMessage} tooltip="Copy text">
                  {copiedMessage ? <Check size={14} className="text-green-400" /> : <Copy size={14} />}
                </ActionBtn>
                <ActionBtn onClick={onLike} active={message.liked} tooltip="Helpful">
                  <ThumbsUp size={14} />
                </ActionBtn>
                <ActionBtn onClick={onDislike} active={message.disliked} tooltip="Not helpful">
                  <ThumbsDown size={14} />
                </ActionBtn>
                {isLast && onRegenerate && (
                  <ActionBtn onClick={onRegenerate} tooltip="Regenerate">
                    <RefreshCw size={14} />
                  </ActionBtn>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </motion.div>
  );
});

function ActionBtn({ onClick, active, children, tooltip }: { onClick?: () => void; active?: boolean; children: React.ReactNode, tooltip: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={tooltip}
      title={tooltip}
      className={`inline-flex min-h-9 min-w-9 items-center justify-center rounded-lg p-1.5 transition-all duration-200 ${
        active 
          ? 'bg-[var(--bg-3)] text-[var(--text)] border border-[var(--border)]' 
          : 'text-[var(--text-secondary)] hover:text-[var(--text)] hover:bg-[var(--bg-3)] border border-transparent hover:border-[var(--border)]'
      }`}
    >
      {children}
    </button>
  );
}

function CodeBlock({ code, language }: { code: string; language: string }) {
  const [copied, setCopied] = useState(false);
  
  const handleCopy = async () => { 
    await navigator.clipboard.writeText(code); 
    setCopied(true); 
    setTimeout(() => setCopied(false), 2000); 
  };

  return (
    <div className="rounded-2xl overflow-hidden my-4 border border-white/10 bg-[#020202] shadow-xl">
      <div className="flex items-center justify-between px-4 py-2.5 bg-white/[0.03] border-b border-white/5">
        <div className="flex items-center gap-3">
          <div className="flex gap-1.5">
            <div className="w-2.5 h-2.5 rounded-full bg-red-500/80" />
            <div className="w-2.5 h-2.5 rounded-full bg-amber-500/80" />
            <div className="w-2.5 h-2.5 rounded-full bg-green-500/80" />
          </div>
          <span className="text-[11px] font-mono-heading uppercase tracking-widest text-white/40">
            {language || 'text'}
          </span>
        </div>
        <button
          onClick={handleCopy}
          className={`flex items-center gap-1.5 px-2 py-1 rounded-md text-[11px] font-mono-code transition-colors ${
            copied ? 'text-green-400 bg-green-400/10' : 'text-white/40 hover:text-white hover:bg-white/10'
          }`}
        >
          {copied ? <Check size={12} /> : <Copy size={12} />}
          {copied ? 'COPIED' : 'COPY'}
        </button>
      </div>
      <div className="p-4 overflow-x-auto text-[13px] leading-relaxed">
        <SyntaxHighlighter
          language={language || 'text'}
          style={vscDarkPlus}
          customStyle={{ margin: 0, padding: 0, background: 'transparent' }}
          wrapLongLines={false}
        >
          {code}
        </SyntaxHighlighter>
      </div>
    </div>
  );
}
