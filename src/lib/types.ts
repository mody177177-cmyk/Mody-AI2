export type ResponseMode = 'fast' | 'thinking';

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  images?: string[];
  responseMode?: ResponseMode;
  timestamp: number;
  liked?: boolean;
  disliked?: boolean;
}

export interface ChatThread {
  id: string;
  title: string;
  messages: ChatMessage[];
  createdAt: number;
  updatedAt: number;
}

export type ThemeMode = 'dark' | 'light';

export type Language = 'en' | 'de';

export interface UserSettings {
  language: Language;
  theme: ThemeMode;
  tokensRemaining: number;
  unlimitedTokens: boolean;
  username: string;
  fontSize: 'small' | 'medium' | 'large';
  sendWithEnter: boolean;
  showTimestamps: boolean;
  showTokenCount: boolean;
  completionSound: boolean;
  personality: 'balanced' | 'professional' | 'friendly' | 'concise' | 'creative';
  temperature?: number;
}

export const DEFAULT_SETTINGS: UserSettings = {
  language: 'en',
  theme: 'dark',
  tokensRemaining: Number.MAX_SAFE_INTEGER,
  unlimitedTokens: true,
  username: '',
  fontSize: 'medium',
  sendWithEnter: true,
  showTimestamps: true,
  showTokenCount: true,
  completionSound: true,
  personality: 'balanced',
};
