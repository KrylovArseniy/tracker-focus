import type {
  AuthCredentials,
  AuthResult,
  AuthSession,
  AuthUser,
  Attachment,
  Project,
  ProjectMember,
  ProjectMemberRole,
  SyncActionType,
  SyncQueueItem,
  Task,
} from './index';

export {};

declare global {
  interface Window {
    api: {
      platform: string;
      enterFullscreen: () => Promise<void>;
      exitFullscreen: () => Promise<void>;
      isFullscreen: () => Promise<boolean>;
      notify: (title: string, body: string) => Promise<boolean>;

      // БАЗА ДАННЫХ
      getProjects: () => Promise<Project[]>;
      getCurrentUserId: () => Promise<string>;
      addProject: (project: Project) => Promise<void>;
      deleteProject: (id: string) => Promise<void>;

      getTasks: () => Promise<Task[]>;
      addTask: (task: Task) => Promise<void>;
      toggleTask: (id: string, done: boolean) => Promise<void>;
      deleteTask: (id: string) => Promise<void>;
      setReminder: (id: string, time: string | null, fired: boolean) => Promise<void>;
      markReminderFired: (id: string) => Promise<void>;
      addTimeToTask: (id: string, seconds: number) => Promise<void>;
      getTask: (id: string) => Promise<Task | undefined>;
      saveSession: (token: string, userId: string, email: string) => Promise<void>;
      getSession: () => Promise<AuthSession | undefined>;
      clearSession: () => Promise<void>;
      addToSyncQueue: (
        actionType: SyncActionType,
        entityId: string,
        payload: unknown
      ) => Promise<void>;
      getSyncQueue: () => Promise<SyncQueueItem[]>;
      removeFromSyncQueue: (queueId: number) => Promise<void>;
      markAsSynced: (
        table: 'projects' | 'tasks' | 'users' | 'project_access' | 'comments',
        id: string
      ) => Promise<void>;
      selectAttachments: () => Promise<string[]>;
      addAttachments: (
        projectId: string | null,
        taskId: string | null,
        sourcePaths: string[]
      ) => Promise<Attachment[]>;
      getAttachments: (
        projectId: string | null,
        taskId: string | null
      ) => Promise<Attachment[]>;
      openAttachment: (id: string) => Promise<boolean>;
      revealAttachment: (id: string) => Promise<boolean>;
      deleteAttachment: (id: string) => Promise<void>;
      inviteProjectMember: (
        projectId: string,
        email: string,
        role: Exclude<ProjectMemberRole, 'owner'>
      ) => Promise<{ success: boolean; error?: string }>;
      getProjectMembers: (projectId: string) => Promise<ProjectMember[]>;
      removeProjectMember: (projectId: string, memberId: string) => Promise<void>;
      checkAuth: () => Promise<AuthSession | undefined>;
      login: (credentials: AuthCredentials) => Promise<AuthResult>;
      register: (credentials: AuthCredentials) => Promise<AuthResult>;
      logout: () => Promise<{ success: boolean }>;
    };
  }
}