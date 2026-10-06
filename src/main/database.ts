import Database from 'better-sqlite3';
import path from 'path';
import { app } from 'electron';

// Файл БД лежит в системной папке пользователя:
// Windows: C:\Users\<user>\AppData\Roaming\tracker-focus\tracker.db
// macOS: ~/Library/Application Support/tracker-focus/tracker.db
// Linux: ~/.config/tracker-focus/tracker.db
const dbPath = path.join(app.getPath('userData'), 'tracker.db');
const db = new Database(dbPath);

// Включаем WAL-режим — быстрее и надежнее при частых записях
db.pragma('journal_mode = WAL');

// Создаём таблицы при первом запуске
db.exec(`
  CREATE TABLE IF NOT EXISTS projects (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    color TEXT NOT NULL,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS tasks (
    id TEXT PRIMARY KEY,
    project_id TEXT,
    name TEXT NOT NULL,
    priority TEXT NOT NULL,
    date TEXT NOT NULL,
    done INTEGER NOT NULL DEFAULT 0,
    reminder_time TEXT,
    reminder_fired INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL
  );

  CREATE INDEX IF NOT EXISTS idx_tasks_date ON tasks(date);
  CREATE INDEX IF NOT EXISTS idx_tasks_project ON tasks(project_id);
`);

// ============================================================
// ТИПЫ (совпадают с типами в App.tsx)
// ============================================================

export type Priority = 'Высокий' | 'Средний' | 'Низкий';

export interface Task {
  id: string;
  name: string;
  priority: Priority;
  date: string;
  done: boolean;
  projectId: string | null;
  reminderTime: string | null;
  reminderFired: boolean;
}

export interface Project {
  id: string;
  name: string;
  color: string;
}

// ============================================================
// ПРОЕКТЫ
// ============================================================

export const getProjects = (): Project[] => {
  const rows = db.prepare('SELECT * FROM projects ORDER BY created_at').all() as any[];
  return rows.map((r) => ({
    id: r.id,
    name: r.name,
    color: r.color,
  }));
};

export const addProject = (project: Project): void => {
  db.prepare(
    'INSERT INTO projects (id, name, color, created_at) VALUES (?, ?, ?, ?)'
  ).run(project.id, project.name, project.color, new Date().toISOString());
};

export const deleteProject = (id: string): void => {
  // Сначала удаляем все задачи проекта, потом сам проект
  db.prepare('DELETE FROM tasks WHERE project_id = ?').run(id);
  db.prepare('DELETE FROM projects WHERE id = ?').run(id);
};

// ============================================================
// ЗАДАЧИ
// ============================================================

export const getTasks = (): Task[] => {
  const rows = db.prepare('SELECT * FROM tasks ORDER BY created_at').all() as any[];
  return rows.map((r) => ({
    id: r.id,
    name: r.name,
    priority: r.priority,
    date: r.date,
    done: r.done === 1,
    projectId: r.project_id,
    reminderTime: r.reminder_time,
    reminderFired: r.reminder_fired === 1,
  }));
};

export const addTask = (task: Task): void => {
  db.prepare(`
    INSERT INTO tasks (id, project_id, name, priority, date, done, reminder_time, reminder_fired, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    task.id,
    task.projectId,
    task.name,
    task.priority,
    task.date,
    task.done ? 1 : 0,
    task.reminderTime,
    task.reminderFired ? 1 : 0,
    new Date().toISOString()
  );
};

export const toggleTask = (id: string, done: boolean): void => {
  db.prepare('UPDATE tasks SET done = ? WHERE id = ?').run(done ? 1 : 0, id);
};

export const deleteTask = (id: string): void => {
  db.prepare('DELETE FROM tasks WHERE id = ?').run(id);
};

export const setReminder = (
  id: string,
  time: string | null,
  fired: boolean
): void => {
  db.prepare(
    'UPDATE tasks SET reminder_time = ?, reminder_fired = ? WHERE id = ?'
  ).run(time, fired ? 1 : 0, id);
};

export const markReminderFired = (id: string): void => {
  db.prepare('UPDATE tasks SET reminder_fired = 1 WHERE id = ?').run(id);
};