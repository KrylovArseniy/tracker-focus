export {};

declare global {
  interface Window {
    api: {
      platform: string;
      enterFullscreen: () => Promise<void>;
      exitFullscreen: () => Promise<void>;
      isFullscreen: () => Promise<boolean>;
      notify: (title: string, body: string) => Promise<void>;

      // БАЗА ДАННЫХ
      getProjects: () => Promise<any[]>;
      addProject: (project: any) => Promise<void>;
      deleteProject: (id: string) => Promise<void>;

      getTasks: () => Promise<any[]>;
      addTask: (task: any) => Promise<void>;
      toggleTask: (id: string, done: boolean) => Promise<void>;
      deleteTask: (id: string) => Promise<void>;
      setReminder: (id: string, time: string | null, fired: boolean) => Promise<void>;
      markReminderFired: (id: string) => Promise<void>;
    };
  }
}