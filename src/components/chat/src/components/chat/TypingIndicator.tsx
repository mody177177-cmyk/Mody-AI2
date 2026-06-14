'use client';

import { useTheme } from '@/components/providers/ThemeProvider';

export default function TypingIndicator() {
  const { theme } = useTheme();
  const isDark = theme === 'dark';

  return (
    <div className="py-4">
      <div className="max-w-3xl mx-auto px-4 md:px-0">
        <div className="flex gap-3">
          <div className="flex-shrink-0 w-7 h-7 rounded-full bg-accent flex items-center justify-center mt-0.5">
            <span className="text-white text-xs font-bold">M</span>
          </div>
          <div className="flex items-center gap-1 pt-2">
            <span className={`typing-dot w-2 h-2 rounded-full ${isDark ? 'bg-dark-text-secondary' : 'bg-light-text-secondary'}`} />
            <span className={`typing-dot w-2 h-2 rounded-full ${isDark ? 'bg-dark-text-secondary' : 'bg-light-text-secondary'}`} />
            <span className={`typing-dot w-2 h-2 rounded-full ${isDark ? 'bg-dark-text-secondary' : 'bg-light-text-secondary'}`} />
          </div>
        </div>
      </div>
    </div>
  );
}
