import type { LucideIcon } from 'lucide-react';

export type PageKey = 'today' | 'projects' | 'calendar' | 'statistics' | 'settings';

export type Priority = 'Высокий' | 'Средний' | 'Низкий';

export interface TimerSettings {
  workMinutes: number;
  breakMinutes: number;
  workSound: string;
  breakSound: string;
  notificationsEnabled: boolean;
  backgroundImage: string | null;
  backgroundDarkness: number;
}

export interface NavItem {
  key: PageKey;
  label: string;
  icon: LucideIcon;
}

export interface Task {
  id: string;
  name: string;
  priority: Priority;
  date: string;
  done: boolean;
  completedAt: string | null;
  projectId: string | null;
  reminderTime: string | null;
  reminderFired: boolean;
  timeSpent: number;
  lastWorkedAt: string | null;
}

export interface Project {
  id: string;
  name: string;
  color: string;
}