import { Target, LayoutGrid, Calendar as CalendarIcon, BarChart3, Settings as SettingsIcon } from 'lucide-react';
import type { NavItem, Priority, TimerSettings } from '../types';

export const NAV: NavItem[] = [
  { key: 'today', label: 'Сегодня', icon: Target },
  { key: 'projects', label: 'Проекты', icon: LayoutGrid },
  { key: 'calendar', label: 'Календарь', icon: CalendarIcon },
  { key: 'statistics', label: 'Статистика', icon: BarChart3 },
  { key: 'settings', label: 'Настройки', icon: SettingsIcon },
];

export const PRIORITY_COLOR: Record<Priority, string> = {
  'Высокий': '#ff6b6b',
  'Средний': '#ff9d1c',
  'Низкий': '#4fc9be',
};

export const PROJECT_COLORS = ['#ff9d1c', '#4fc9be', '#ff6b6b', '#a78bfa', '#f472b6', '#60a5fa'];

export const DEFAULT_SETTINGS: TimerSettings = {
  workMinutes: 25,
  breakMinutes: 5,
  workSound: 'none',
  breakSound: 'none',
  notificationsEnabled: true,
  backgroundImage: null,
  backgroundDarkness: 50,
};