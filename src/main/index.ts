import { app, BrowserWindow, dialog, ipcMain, Notification, shell } from 'electron';
import path from 'path';
import * as db from './database';

if (process.env.NODE_ENV === 'development') {
  require('electron-reload')(__dirname, {
    electron: require('path').join(__dirname, '../../node_modules/.bin/electron'),
    hardResetMethod: 'exit',
  });
}

let mainWindow: BrowserWindow | null = null;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
    },
  });

  if (process.env.NODE_ENV === 'development') {
    mainWindow.loadURL('http://localhost:5173');
    mainWindow.webContents.openDevTools();
  } else {
    mainWindow.loadFile(path.join(__dirname, '../renderer/index.html'));
  }

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

app.whenReady().then(createWindow);

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

// ============================================================
// IPC: ОКНО
// ============================================================

ipcMain.handle('window:enterFullscreen', () => {
  mainWindow?.setFullScreen(true);
});

ipcMain.handle('window:exitFullscreen', () => {
  mainWindow?.setFullScreen(false);
});

ipcMain.handle('window:isFullscreen', () => {
  return mainWindow?.isFullScreen() ?? false;
});

// ============================================================
// IPC: УВЕДОМЛЕНИЯ
// ============================================================

ipcMain.handle('notify', (_event, title: string, body: string) => {
  if (!Notification.isSupported()) {
    console.warn(`Notifications are not supported on ${process.platform}`);
    return false;
  }

  new Notification({ title, body }).show();
  return true;
});

// ============================================================
// IPC: БАЗА ДАННЫХ — ПРОЕКТЫ
// ============================================================

ipcMain.handle('db:getProjects', () => db.getProjects());
ipcMain.handle('db:getCurrentUserId', () => db.getCurrentUserId());
ipcMain.handle('db:addProject', (_, project: db.Project) => db.addProject(project));
ipcMain.handle('db:deleteProject', (_, id: string) => db.deleteProject(id));

// ============================================================
// IPC: БАЗА ДАННЫХ — ЗАДАЧИ
// ============================================================

ipcMain.handle('db:getTasks', () => db.getTasks());
ipcMain.handle('db:addTask', (_, task: db.Task) => db.addTask(task));
ipcMain.handle('db:toggleTask', (_, id: string, done: boolean) =>
  db.toggleTask(id, done)
);
ipcMain.handle('db:deleteTask', (_, id: string) => db.deleteTask(id));
ipcMain.handle(
  'db:setReminder',
  (_, id: string, time: string | null, fired: boolean) =>
    db.setReminder(id, time, fired)
);
ipcMain.handle('db:markReminderFired', (_, id: string) =>
  db.markReminderFired(id)
);

// ============================================================
// IPC: БАЗА ДАННЫХ — ВРЕМЯ РАБОТЫ  ← НОВОЕ
// ============================================================

ipcMain.handle(
  'db:addTimeToTask',
  (_, id: string, seconds: number) => db.addTimeToTask(id, seconds)
);

ipcMain.handle('db:getTask', (_, id: string) => db.getTask(id));
ipcMain.handle('db:saveSession', (_, token: string, userId: string, email: string) =>
  db.saveSession(token, userId, email)
);
ipcMain.handle('db:getSession', () => db.getSession());
ipcMain.handle('db:clearSession', () => db.clearSession());
ipcMain.handle('db:addToSyncQueue', (_, actionType: db.SyncActionType, entityId: string, payload: unknown) =>
  db.addToSyncQueue(actionType, entityId, payload)
);
ipcMain.handle('db:getSyncQueue', () => db.getSyncQueue());
ipcMain.handle('db:removeFromSyncQueue', (_, queueId: number) =>
  db.removeFromSyncQueue(queueId)
);
ipcMain.handle(
  'db:markAsSynced',
  (_, table: 'projects' | 'tasks' | 'users' | 'project_access' | 'comments', id: string) =>
    db.markAsSynced(table, id)
);

ipcMain.handle('attachments:select', async () => {
  const result = await dialog.showOpenDialog({
    properties: ['openFile', 'multiSelections'],
  });
  return result.canceled ? [] : result.filePaths;
});
ipcMain.handle(
  'attachments:add',
  (_, projectId: string | null, taskId: string | null, sourcePaths: string[]) =>
    db.addAttachments(projectId, taskId, sourcePaths),
);
ipcMain.handle(
  'attachments:get',
  (_, projectId: string | null, taskId: string | null) =>
    db.getAttachments(projectId, taskId),
);
ipcMain.handle('attachments:open', async (_, id: string) => {
  const filePath = db.openAttachment(id);
  if (!filePath) return false;
  // openPath возвращает пустую строку при успехе и текст ошибки иначе
  return (await shell.openPath(filePath)) === '';
});
ipcMain.handle('attachments:reveal', (_, id: string) => {
  const filePath = db.openAttachment(id);
  if (!filePath) return false;
  shell.showItemInFolder(filePath);
  return true;
});
ipcMain.handle('attachments:delete', (_, id: string) => db.deleteAttachment(id));

ipcMain.handle(
  'projects:invite',
  (_, projectId: string, email: string, role: 'editor' | 'viewer') =>
    db.inviteProjectMember(projectId, email, role),
);
ipcMain.handle(
  'projects:getMembers',
  (_, projectId: string) => db.getProjectMembers(projectId),
);
ipcMain.handle(
  'projects:removeMember',
  (_, projectId: string, memberId: string) =>
    db.removeProjectMember(projectId, memberId),
);

ipcMain.handle('auth:register', (_, credentials: db.AuthCredentials) =>
  db.registerUser(credentials.email, credentials.password)
);
ipcMain.handle('auth:login', (_, credentials: db.AuthCredentials) =>
  db.loginUser(credentials.email, credentials.password)
);
ipcMain.handle('auth:logout', () => {
  db.clearSession();
  return { success: true };
});

ipcMain.handle('auth:check', () => {
  return db.getSession();
});