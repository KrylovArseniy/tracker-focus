import { app, BrowserWindow, ipcMain, Notification } from 'electron';
import path from 'path';
import * as db from './database';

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

ipcMain.handle('window:enterFullscreen', () => {
  mainWindow?.setFullScreen(true);
});

ipcMain.handle('window:exitFullscreen', () => {
  mainWindow?.setFullScreen(false);
});

ipcMain.handle('window:isFullscreen', () => {
  return mainWindow?.isFullScreen() ?? false;
});

ipcMain.on('notification:show', (_event, title: string, body: string) => {
  if (!Notification.isSupported()) return;
  new Notification({ title, body }).show();
});
// ============================================================
// IPC ОБРАБОТЧИКИ БАЗЫ ДАННЫХ
// ============================================================



ipcMain.handle('db:getProjects', () => db.getProjects());
ipcMain.handle('db:addProject', (_, project) => db.addProject(project));
ipcMain.handle('db:deleteProject', (_, id: string) => db.deleteProject(id));

ipcMain.handle('db:getTasks', () => db.getTasks());
ipcMain.handle('db:addTask', (_, task) => db.addTask(task));
ipcMain.handle('db:toggleTask', (_, id: string, done: boolean) => db.toggleTask(id, done));
ipcMain.handle('db:deleteTask', (_, id: string) => db.deleteTask(id));
ipcMain.handle('db:setReminder', (_, id: string, time: string | null, fired: boolean) =>
  db.setReminder(id, time, fired)
);
ipcMain.handle('db:markReminderFired', (_, id: string) => db.markReminderFired(id));
