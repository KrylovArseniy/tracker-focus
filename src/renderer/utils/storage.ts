import type { TimerSettings } from '../types';

const STORAGE_KEY = 'focus-timer-settings';

export const loadSettings = (): TimerSettings | null => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
};

export const saveSettings = (settings: TimerSettings) => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // Игнорируем ошибки переполнения localStorage
  }
};