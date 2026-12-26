import { contextBridge, ipcRenderer } from 'electron';
import type {
  AuthCredentials,
  AuthResult,
  AuthSession,
  Attachment,
  ProjectMember,
  ProjectMemberRole,
  Project,
  SyncActionType,
  SyncQueueItem,
  Task,
} from './database';

contextBridge.exposeInMainWorld('api', {
  platform: process.platform,

  enterFullscreen: () => ipcRenderer.invoke('window:enterFullscreen'),
  exitFullscreen: () => ipcRenderer.invoke('window:exitFullscreen'),
  isFullscreen: () => ipcRenderer.invoke('window:isFullscreen'),
  notify: (title: string, body: string) => ipcRenderer.invoke('notify', title, body),

  // БАЗА ДАННЫХ
  getProjects: () => ipcRenderer.invoke('db:getProjects'),
  getCurrentUserId: () => ipcRenderer.invoke('db:getCurrentUserId'),
  addProject: (project: Project) => ipcRenderer.invoke('db:addProject', project),
  deleteProject: (id: string) => ipcRenderer.invoke('db:deleteProject', id),

  getTasks: () => ipcRenderer.invoke('db:getTasks'),
  addTask: (task: Task) => ipcRenderer.invoke('db:addTask', task),
  toggleTask: (id: string, done: boolean) => ipcRenderer.invoke('db:toggleTask', id, done),
  deleteTask: (id: string) => ipcRenderer.invoke('db:deleteTask', id),
  setReminder: (id: string, time: string | null, fired: boolean) =>
    ipcRenderer.invoke('db:setReminder', id, time, fired),
  markReminderFired: (id: string) => ipcRenderer.invoke('db:markReminderFired', id),

  addTimeToTask: (id: string, seconds: number) =>
    ipcRenderer.invoke('db:addTimeToTask', id, seconds),
  getTask: (id: string) => ipcRenderer.invoke('db:getTask', id),
  saveSession: (token: string, userId: string, email: string) =>
    ipcRenderer.invoke('db:saveSession', token, userId, email),
  getSession: () => ipcRenderer.invoke('db:getSession') as Promise<AuthSession | undefined>,
  clearSession: () => ipcRenderer.invoke('db:clearSession'),
  addToSyncQueue: (actionType: SyncActionType, entityId: string, payload: unknown) =>
    ipcRenderer.invoke('db:addToSyncQueue', actionType, entityId, payload),
  getSyncQueue: () =>
    ipcRenderer.invoke('db:getSyncQueue') as Promise<SyncQueueItem[]>,
  removeFromSyncQueue: (queueId: number) =>
    ipcRenderer.invoke('db:removeFromSyncQueue', queueId),
  markAsSynced: (
    table: 'projects' | 'tasks' | 'users' | 'project_access' | 'comments',
    id: string,
  ) => ipcRenderer.invoke('db:markAsSynced', table, id),
  selectAttachments: () =>
    ipcRenderer.invoke('attachments:select') as Promise<string[]>,
  addAttachments: (
    projectId: string | null,
    taskId: string | null,
    sourcePaths: string[],
  ) => ipcRenderer.invoke(
    'attachments:add',
    projectId,
    taskId,
    sourcePaths,
  ) as Promise<Attachment[]>,
  getAttachments: (
    projectId: string | null,
    taskId: string | null,
  ) => ipcRenderer.invoke(
    'attachments:get',
    projectId,
    taskId,
  ) as Promise<Attachment[]>,
  openAttachment: (id: string) =>
    ipcRenderer.invoke('attachments:open', id) as Promise<boolean>,
  revealAttachment: (id: string) =>
    ipcRenderer.invoke('attachments:reveal', id) as Promise<boolean>,
  deleteAttachment: (id: string) =>
    ipcRenderer.invoke('attachments:delete', id) as Promise<void>,
  inviteProjectMember: (
    projectId: string,
    email: string,
    role: Exclude<ProjectMemberRole, 'owner'>,
  ) => ipcRenderer.invoke(
    'projects:invite',
    projectId,
    email,
    role,
  ) as Promise<{ success: boolean; error?: string }>,
  getProjectMembers: (projectId: string) =>
    ipcRenderer.invoke('projects:getMembers', projectId) as Promise<ProjectMember[]>,
  removeProjectMember: (projectId: string, memberId: string) =>
    ipcRenderer.invoke('projects:removeMember', projectId, memberId),
  checkAuth: () => ipcRenderer.invoke('auth:check') as Promise<AuthSession | undefined>,
  login: (credentials: AuthCredentials) =>
    ipcRenderer.invoke('auth:login', credentials) as Promise<AuthResult>,
  register: (credentials: AuthCredentials) =>
    ipcRenderer.invoke('auth:register', credentials) as Promise<AuthResult>,
  logout: () => ipcRenderer.invoke('auth:logout') as Promise<{ success: boolean }>,
});