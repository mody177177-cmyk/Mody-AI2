import type { ChatThread, ChatMessage } from './types';
import { generateId, generateChatTitle } from './utils';

const STORAGE_KEY = 'mody-chat-threads';

export function getThreads(): ChatThread[] {
  if (typeof window === 'undefined') return [];
  try {
    const data = localStorage.getItem(STORAGE_KEY);
    return data ? JSON.parse(data) : [];
  } catch {
    return [];
  }
}

export function saveThreads(threads: ChatThread[]): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(threads));
  } catch {
    // Storage full or unavailable
  }
}

const EVIL_STORAGE_KEY = 'shadow-chat-threads';

export function getEvilThreads(): ChatThread[] {
  if (typeof window === 'undefined') return [];
  try {
    const data = localStorage.getItem(EVIL_STORAGE_KEY);
    return data ? JSON.parse(data) : [];
  } catch {
    return [];
  }
}

export function saveEvilThreads(threads: ChatThread[]): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(EVIL_STORAGE_KEY, JSON.stringify(threads));
  } catch {
    // Storage full or unavailable
  }
}

export function createThread(): ChatThread {
  return {
    id: generateId(),
    title: 'New chat',
    messages: [],
    createdAt: Date.now(),
    updatedAt: Date.now(),
  };
}

export function addMessageToThread(
  threads: ChatThread[],
  threadId: string,
  message: ChatMessage
): ChatThread[] {
  return threads.map((t) => {
    if (t.id !== threadId) return t;
    const updatedMessages = [...t.messages, message];
    const title =
      t.messages.length === 0 && message.role === 'user'
        ? generateChatTitle(message.content)
        : t.title;
    return {
      ...t,
      messages: updatedMessages,
      title,
      updatedAt: Date.now(),
    };
  });
}

export function updateLastAssistantMessage(
  threads: ChatThread[],
  threadId: string,
  content: string
): ChatThread[] {
  return threads.map((t) => {
    if (t.id !== threadId) return t;
    const msgs = [...t.messages];
    const lastIdx = msgs.length - 1;
    if (lastIdx >= 0 && msgs[lastIdx].role === 'assistant') {
      msgs[lastIdx] = { ...msgs[lastIdx], content };
    }
    return { ...t, messages: msgs, updatedAt: Date.now() };
  });
}

export function deleteThread(threads: ChatThread[], threadId: string): ChatThread[] {
  return threads.filter((t) => t.id !== threadId);
}
