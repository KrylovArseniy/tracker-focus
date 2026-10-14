import { contextBridge, ipcRenderer } from 'electron';

contextBridge.exposeInMainWorld('api', {
  platform: process.platform,

  enterFullscreen: () => ipcRenderer.invoke('window:enterFullscreen'),
  exitFullscreen: () => ipcRenderer.invoke('window:exitFullscreen'),
  isFullscreen: () => ipcRenderer.invoke('window:isFullscreen'),
  notify: (title: string, body: string) => ipcRenderer.invoke('notify', title, body),

  // БАЗА ДАННЫХ
  getProjects: () => ipcRenderer.invoke('db:getProjects'),
  addProject: (project: any) => ipcRenderer.invoke('db:addProject', project),
  deleteProject: (id: string) => ipcRenderer.invoke('db:deleteProject', id),

  getTasks: () => ipcRenderer.invoke('db:getTasks'),
  addTask: (task: any) => ipcRenderer.invoke('db:addTask', task),
  toggleTask: (id: string, done: boolean) => ipcRenderer.invoke('db:toggleTask', id, done),
  deleteTask: (id: string) => ipcRenderer.invoke('db:deleteTask', id),
  setReminder: (id: string, time: string | null, fired: boolean) =>
    ipcRenderer.invoke('db:setReminder', id, time, fired),
  markReminderFired: (id: string) => ipcRenderer.invoke('db:markReminderFired', id),

  addTimeToTask: (id: string, seconds: number) =>
  ipcRenderer.invoke('db:addTimeToTask', id, seconds),
getTask: (id: string) => ipcRenderer.invoke('db:getTask', id),
});