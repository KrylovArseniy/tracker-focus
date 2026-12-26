import fs from 'fs';
import os from 'os';
import path from 'path';
import { vi } from 'vitest';
import type { Project, Task } from '../../src/main/database';

/**
 Загружает database.ts заново с пустой базой во временной папке, поэтому тесты не зависят друг от друга и не трогают данные пользователя.
 */
export const openTestDb = async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'tracker-test-'));
  vi.resetModules();
  vi.doMock('electron', () => ({ app: { getPath: () => dir } }));
  vi.doMock('better-sqlite3', () => import('./sqliteAdapter'));
  vi.spyOn(console, 'log').mockImplementation(() => {});
  const db = await import('../../src/main/database');
  return { db, dir };
};

export const makeTask = (overrides: Partial<Task> = {}): Task => ({
  id: 't1',
  projectId: null,
  title: 'Написать отчёт',
  priority: 'Средний',
  date: '2026-12-25',
  status: 'todo',
  done: false,
  completedAt: null,
  timeSpent: 0,
  lastWorkedAt: null,
  reminderTime: null,
  reminderFired: false,
  ...overrides,
});

export const makeProject = (overrides: Partial<Project> = {}): Project => ({
  id: 'p1',
  ownerId: '',
  title: 'Курсовая',
  color: '#4fc9be',
  ...overrides,
});
