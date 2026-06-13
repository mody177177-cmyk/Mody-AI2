import type { UserSettings } from './types';
import { DEFAULT_SETTINGS } from './types';

const SETTINGS_KEY = 'mody-settings';

export function getSettings(): UserSettings {
  if (typeof window === 'undefined') return DEFAULT_SETTINGS;
  try {
    const data = localStorage.getItem(SETTINGS_KEY);
    if (!data) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(data);
    return { ...DEFAULT_SETTINGS, ...parsed };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(settings: UserSettings): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {}
}

export function resetSettings(): UserSettings {
  if (typeof window === 'undefined') return DEFAULT_SETTINGS;
  localStorage.removeItem(SETTINGS_KEY);
  return DEFAULT_SETTINGS;
}

export function useTokens(amount: number, settings: UserSettings): UserSettings {
  if (settings.unlimitedTokens) return settings;
  const newTokens = Math.max(0, settings.tokensRemaining - amount);
  return { ...settings, tokensRemaining: newTokens };
}
