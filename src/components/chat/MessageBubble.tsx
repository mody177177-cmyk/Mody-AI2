'use client';

import { useState, memo } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { oneDark } from 'react-syntax-highlighter/dist/cjs/styles/prism';
import { Copy, Check, ThumbsUp, ThumbsDown, RefreshCw, User, Zap } from 'lucide-react';
import { motion } from 'framer-motion';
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

export default memo(function MessageBubble({ message, isStreaming, onRegenerate, onLike, onDislike, isLast, settings }: MessageBubbleProps) {
  const { theme } = useTheme();
  const isDark = theme === 'dark';
  const [copiedMessage, setCopiedMessage] = useState(false);
  const isUser = message.role === 'user';
  const tokens = estimateTokens(message.content);

  const handleCopyMessage = async () => { await navigator.clipboard.writeText(message.content); setCopiedMessage(true); setTimeout(() => setCopiedMessage(false), 2000); };

  const fontSize = settings.fontSize === 'small' ? 'text-[13px]' : settings.fontSize === 'large' ? 'text-[17px]' : 'text-[15px]';

  return (
    <motion.div 
      initial={{ opacity: 0, y: 10, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ type: "spring", stiffness: 400, damping: 30 }}
      className="py-4"
    >
      <div className="max-w-5xl mx-auto px-4 md:px-0">
        <div className={`flex gap-4 ${isUser ? 'justify-end' : 'justify-start'} group`}>
          {!isUser && (
            <div className={`flex-shrink-0 w-8 h-8 rounded-xl flex items-center justify-center mt-1 border shadow-[0_0_15px_rgba(255,255,255,0.1)] ${isDark ? 'bg-gradient-to-b from-white/[0.08] to-white/[0.02] border-white/10' : 'bg-gradient-to-b from-black/[0.08] to-black/[0.02] border-black/10'}`}>
              <Zap size={14} className={isDark ? 'text-white' : 'text-black'} />
            </div>
          )}
          <div className={`flex flex-col ${isUser ? 'items-end' : 'items-start'} max-w-[85%] md:max-w-[80%]`}>
            {message.images && message.images.length > 0 && (
              <div className="flex flex-wrap gap-3 mb-3">
                {message.images.map((img, i) => {
                  const isGenerated = img.startsWith('http') && !img.startsWith('data:');
                  return (
                    <div key={i} className={`relative rounded-2xl overflow-hidden border shadow-lg ${isDark ? 'border-white/10' : 'border-black/10'} ${isGenerated ? 'w-full max-w-sm' : 'w-[200px] h-[200px]'}`}>
                      {isGenerated && (
                        <div className={`absolute inset-0 animate-pulse ${isDark ? 'bg-white/5' : 'bg-black/5'}`} />
                      )}
                      <img
                        src={img}
                        alt={isGenerated ? 'AI generated image' : 'attachment'}
                        className={`relative w-full object-cover ${isGenerated ? 'min-h-[300px]' : 'h-full'}`}
                        onLoad={(e) => {
                          const skeleton = (e.target as HTMLImageElement).previousElementSibling as HTMLElement;
                          if (skeleton) skeleton.style.display = 'none';
                        }}
                      />
                    </div>
                  );
                })}
              </div>
            )}
            <div className={`${isUser ? `rounded-[24px] rounded-tr-sm px-6 py-4 border backdrop-blur-md shadow-lg ${isDark ? 'bg-[var(--color-dark-input)] text-white/90 border-[var(--color-dark-border)]' : 'bg-black/5 text-black border-black/5'}` : `py-1.5 ${isDark ? 'text-white/90' : 'text-black/90'}`}`}>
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
              <div className="flex items-center gap-1 mt-2 opacity-0 group-hover:opacity-100 transition-opacity">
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
            <div className={`flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center mt-1 ${isDark ? 'bg-white/10' : 'bg-black/5'}`}>
              <User size={14} className={isDark ? 'text-white/60' : 'text-black/60'} />
            </div>
          )}
        </div>
      </div>
    </motion.div>
  );
});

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
    <div className={`rounded-xl overflow-hidden my-4 border ${isDark ? 'border-white/10 bg-[#0a0a0a]' : 'border-black/10 bg-[#fbfbfb]'}`}>
      <div className={`flex items-center justify-between px-4 py-2.5 border-b ${isDark ? 'border-white/[0.06] bg-white/[0.02]' : 'border-black/[0.06] bg-black/[0.02]'}`}>
        <div className="flex items-center gap-2">
          <div className="flex gap-1.5">
            <div className={`w-2.5 h-2.5 rounded-full ${isDark ? 'bg-white/20' : 'bg-black/20'}`} />
            <div className={`w-2.5 h-2.5 rounded-full ${isDark ? 'bg-white/20' : 'bg-black/20'}`} />
            <div className={`w-2.5 h-2.5 rounded-full ${isDark ? 'bg-white/20' : 'bg-black/20'}`} />
          </div>
          <span className={`text-[11px] font-mono ml-2 ${isDark ? 'text-white/40' : 'text-black/40'}`}>{language}</span>
        </div>
        <button onClick={handleCopy} className={`flex items-center gap-1.5 text-[11px] font-medium transition-colors ${isDark ? 'text-white/40 hover:text-white' : 'text-black/40 hover:text-black'}`}>
          {copied ? <Check size={12} className="text-green-500" /> : <Copy size={12} />}
          {copied ? 'Copied' : 'Copy'}
        </button>
      </div>
      <SyntaxHighlighter language={language} style={oneDark} customStyle={{ margin: 0, padding: '20px', background: 'transparent', fontSize: '13px', lineHeight: '1.6', borderRadius: 0 }} wrapLongLines>
        {code}
      </SyntaxHighlighter>
    </div>
  );
}
