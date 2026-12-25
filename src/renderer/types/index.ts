import type { LucideIcon } from 'lucide-react';

export type PageKey = 'today' | 'projects' | 'calendar' | 'statistics' | 'settings';

export type Priority = 'Высокий' | 'Средний' | 'Низкий';
export type TaskStatus = 'todo' | 'in_progress' | 'done' | 'cancelled';
export type SyncActionType =
  | 'CREATE_PROJECT'
  | 'UPDATE_PROJECT'
  | 'DELETE_PROJECT'
  | 'CREATE_TASK'
  | 'UPDATE_TASK'
  | 'DELETE_TASK';

export interface AuthSession {
  token: string | null;
  user_id: string | null;
  user_email: string | null;
}

export interface AuthCredentials {
  email: string;
  password: string;
}

export interface AuthUser {
  id: string;
  email: string;
  username?: string;
}

export interface AuthResult {
  success: boolean;
  error?: string;
  user?: AuthUser;
}

export interface SyncQueueItem {
  id: number;
  action_type: string;
  entity_id: string;
  payload: string;
  created_at: string;
}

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
  title: string;
  description?: string;
  priority: Priority;
  date: string;
  deadline?: string;
  status: TaskStatus;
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
  ownerId: string;
  title: string;
  description?: string;
  color: string;
  role?: 'owner' | 'editor' | 'viewer';
}

export type ProjectMemberRole = 'owner' | 'editor' | 'viewer';

export interface ProjectMember {
  id: string;
  email: string;
  username?: string;
  role: ProjectMemberRole;
}

export interface Attachment {
  id: string;
  ownerId: string;
  projectId: string | null;
  taskId: string | null;
  name: string;
  mimeType: string | null;
  size: number;
  createdAt: string;
}