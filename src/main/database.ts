import Database from 'better-sqlite3';
import path from 'path';
import { app } from 'electron';

// Файл БД лежит в системной папке пользователя:
// Windows: C:\Users\<user>\AppData\Roaming\tracker-focus\tracker.db
// macOS: ~/Library/Application Support/tracker-focus/tracker.db
// Linux: ~/.config/tracker-focus/tracker.db
const dbPath = path.join(app.getPath('userData'), 'tracker.db');
console.log('[DB] Real path:', dbPath);
const db = new Database(dbPath);

// Включаем WAL-режим — быстрее и надежнее при частых записях
db.pragma('journal_mode = WAL');

// ============================================================
// СОЗДАНИЕ ТАБЛИЦ
// ============================================================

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
    completed_at TEXT,
    reminder_time TEXT,
    reminder_fired INTEGER NOT NULL DEFAULT 0,
    time_spent INTEGER NOT NULL DEFAULT 0,
    last_worked_at TEXT,
    created_at TEXT NOT NULL
  );

  CREATE INDEX IF NOT EXISTS idx_tasks_date ON tasks(date);
  CREATE INDEX IF NOT EXISTS idx_tasks_project ON tasks(project_id);
`);

// ============================================================
// МИГРАЦИИ
// Для уже существующих БД: добавляем новые колонки,
// если их ещё нет. Проверяем через PRAGMA table_info,
// чтобы не упасть с "duplicate column name".
// ============================================================

const migrate = () => {
  const columns = db
    .prepare(`PRAGMA table_info(tasks)`)
    .all() as { name: string }[];
  const names = new Set(columns.map((c) => c.name));

  if (!names.has('time_spent')) {
    console.log('[DB] Migration: adding column time_spent');
    db.exec(`ALTER TABLE tasks ADD COLUMN time_spent INTEGER NOT NULL DEFAULT 0`);
  }

  if (!names.has('last_worked_at')) {
    console.log('[DB] Migration: adding column last_worked_at');
    db.exec(`ALTER TABLE tasks ADD COLUMN last_worked_at TEXT`);
  }
};

migrate();

// ============================================================
// ТИПЫ (совпадают с типами в renderer/types/index.ts)
// ============================================================

export type Priority = 'Высокий' | 'Средний' | 'Низкий';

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
  timeSpent: number;           // ← НОВОЕ: секунды, потраченные на задачу
  lastWorkedAt: string | null; // ← НОВОЕ: ISO-дата последней работы над задачей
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
    completedAt: r.completed_at,
    projectId: r.project_id,
    reminderTime: r.reminder_time,
    reminderFired: r.reminder_fired === 1,
    timeSpent: r.time_spent ?? 0,          // ← fallback для старых строк
    lastWorkedAt: r.last_worked_at ?? null,
  }));
};

export const addTask = (task: Task): void => {
  db.prepare(`
    INSERT INTO tasks (
      id, project_id, name, priority, date, done, completed_at,
      reminder_time, reminder_fired, time_spent, last_worked_at, created_at
    )
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    task.id,
    task.projectId,
    task.name,
    task.priority,
    task.date,
    task.done ? 1 : 0,
    task.completedAt,
    task.reminderTime,
    task.reminderFired ? 1 : 0,
    task.timeSpent,
    task.lastWorkedAt,
    new Date().toISOString()
  );
};

export const toggleTask = (id: string, done: boolean): void => {
  const completedAt = done ? new Date().toISOString() : null;
  db.prepare(
    'UPDATE tasks SET done = ?, completed_at = ? WHERE id = ?'
  ).run(done ? 1 : 0, completedAt, id);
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

// ============================================================
// ВРЕМЯ РАБОТЫ НАД ЗАДАЧЕЙ
// ============================================================

/**
 * Прибавляет секунды к задаче и обновляет last_worked_at.
 * Вызывается при завершении work-сессии таймера.
 */
export const addTimeToTask = (id: string, seconds: number): void => {
  if (seconds <= 0) return;
  db.prepare(`
    UPDATE tasks
    SET time_spent = time_spent + ?,
        last_worked_at = ?
    WHERE id = ?
  `).run(seconds, new Date().toISOString(), id);
};

/**
 * Получить одну задачу по id (например, чтобы сверить актуальное время).
 */
export const getTask = (id: string): Task | undefined => {
  const r = db.prepare('SELECT * FROM tasks WHERE id = ?').get(id) as any;
  if (!r) return undefined;
  return {
    id: r.id,
    name: r.name,
    priority: r.priority,
    date: r.date,
    done: r.done === 1,
    completedAt: r.completed_at,
    projectId: r.project_id,
    reminderTime: r.reminder_time,
    reminderFired: r.reminder_fired === 1,
    timeSpent: r.time_spent ?? 0,
    lastWorkedAt: r.last_worked_at ?? null,
  };
};