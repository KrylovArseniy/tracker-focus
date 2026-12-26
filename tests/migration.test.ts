import fs from 'fs';
import path from 'path';
import { describe, expect, it, vi } from 'vitest';
import SqliteAdapter from './helpers/sqliteAdapter';
import { makeProject, makeTask, openTestDb } from './helpers/testDb';

describe('Обновление старой базы', () => {
  it('пересоздаёт таблицу attachments: файлы крепятся, задачи и проекты удаляются', async () => {
    const first = await openTestDb();
    const raw = new SqliteAdapter(path.join(first.dir, 'tracker.db'));
    raw.exec(`
      DROP TABLE attachments;
      CREATE TABLE attachments (
        id TEXT PRIMARY KEY, task_id TEXT, file_path TEXT NOT NULL
      );
      INSERT INTO attachments VALUES ('old', NULL, 'C:/old.txt');
    `);
    raw.close();

    vi.resetModules();
    const db = await import('../src/main/database');
    db.addProject(makeProject());
    db.addTask(makeTask({ projectId: 'p1' }));
    const source = path.join(first.dir, 'a.txt');
    fs.writeFileSync(source, 'a');

    db.addAttachments('p1', null, [source]);
    db.addAttachments(null, 't1', [source]);
    expect(db.getAttachments(null, 't1')).toHaveLength(1);

    db.deleteTask('t1');
    db.deleteProject('p1');
    expect(db.getProjects()).toEqual([]);
  });
});
