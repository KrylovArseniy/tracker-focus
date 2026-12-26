import Database from 'better-sqlite3';
import { randomUUID } from 'crypto';
import path from 'path';
import fs from 'fs';
import { app } from 'electron';
import bcrypt from 'bcrypt';

const dbPath = path.join(app.getPath('userData'), 'tracker.db');
console.log('[DB] Real path:', dbPath);
const db = new Database(dbPath);

db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

const attachmentsSchema = `
  CREATE TABLE IF NOT EXISTS attachments (
    id TEXT PRIMARY KEY,
    owner_id TEXT NOT NULL,
    project_id TEXT,
    task_id TEXT,
    name TEXT NOT NULL,
    stored_name TEXT NOT NULL,
    mime_type TEXT,
    size INTEGER NOT NULL,
    created_at TEXT NOT NULL,
    is_synced INTEGER DEFAULT 0,
    FOREIGN KEY (owner_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE,
    FOREIGN KEY (task_id) REFERENCES tasks(id) ON DELETE CASCADE,
    CHECK ((project_id IS NOT NULL AND task_id IS NULL) OR
           (project_id IS NULL AND task_id IS NOT NULL))
  );
`;

db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    email TEXT UNIQUE NOT NULL,
    password_hash TEXT,
    username TEXT,
    settings TEXT,
    created_at TEXT NOT NULL,
    is_synced INTEGER DEFAULT 0
  );

  CREATE TABLE IF NOT EXISTS projects (
    id TEXT PRIMARY KEY,
    owner_id TEXT NOT NULL,
    title TEXT NOT NULL,
    description TEXT,
    color TEXT,
    created_at TEXT NOT NULL,
    is_synced INTEGER DEFAULT 0,
    FOREIGN KEY (owner_id) REFERENCES users(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS project_access (
    id TEXT PRIMARY KEY,
    project_id TEXT NOT NULL,
    user_id TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT 'editor',
    created_at TEXT NOT NULL,
    is_synced INTEGER DEFAULT 0,
    UNIQUE(project_id, user_id),
    FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS tasks (
    id TEXT PRIMARY KEY,
    server_id INTEGER,
    owner_id TEXT NOT NULL,
    project_id TEXT,
    title TEXT NOT NULL,
    description TEXT,
    priority TEXT,
    date TEXT NOT NULL,
    deadline TEXT,
    status TEXT DEFAULT 'todo',
    done INTEGER NOT NULL DEFAULT 0,
    completed_at TEXT,
    time_spent INTEGER NOT NULL DEFAULT 0,
    last_worked_at TEXT,
    reminder_time TEXT,
    reminder_fired INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL,
    is_synced INTEGER DEFAULT 0,
    FOREIGN KEY (owner_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS task_access (
    id TEXT PRIMARY KEY,
    task_id TEXT NOT NULL,
    user_id TEXT NOT NULL,
    FOREIGN KEY (task_id) REFERENCES tasks(id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS comments (
    id TEXT PRIMARY KEY,
    task_id TEXT NOT NULL,
    user_id TEXT NOT NULL,
    text TEXT NOT NULL,
    created_at TEXT NOT NULL,
    is_synced INTEGER DEFAULT 0,
    FOREIGN KEY (task_id) REFERENCES tasks(id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS auth (
    id INTEGER PRIMARY KEY CHECK (id = 1),
    token TEXT,
    user_id TEXT,
    user_email TEXT
  );

  CREATE TABLE IF NOT EXISTS sync_queue (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    action_type TEXT NOT NULL,
    entity_id TEXT NOT NULL,
    payload TEXT NOT NULL,
    created_at TEXT NOT NULL
  );
`);
db.exec(attachmentsSchema);

const columnsFor = (table: string): Set<string> => {
  const rows = db.prepare(`PRAGMA table_info("${table}")`).all() as { name: string }[];
  return new Set(rows.map(({ name }) => name));
};

const addColumnIfMissing = (table: string, name: string, definition: string) => {
  if (!columnsFor(table).has(name)) {
    db.exec(`ALTER TABLE "${table}" ADD COLUMN "${name}" ${definition}`);
  }
};

const migrate = db.transaction(() => {
  const userColumns = columnsFor('users');
  if (!userColumns.has('email')) addColumnIfMissing('users', 'email', 'TEXT');
  addColumnIfMissing('users', 'password_hash', 'TEXT');
  addColumnIfMissing('users', 'username', 'TEXT');
  addColumnIfMissing('users', 'settings', 'TEXT');
  addColumnIfMissing('users', 'created_at', 'TEXT');
  addColumnIfMissing('users', 'is_synced', 'INTEGER NOT NULL DEFAULT 0');

  addColumnIfMissing('projects', 'owner_id', 'TEXT');
  addColumnIfMissing('projects', 'title', 'TEXT');
  addColumnIfMissing('projects', 'description', 'TEXT');
  addColumnIfMissing('projects', 'is_synced', 'INTEGER NOT NULL DEFAULT 0');

  addColumnIfMissing('tasks', 'server_id', 'INTEGER');
  addColumnIfMissing('tasks', 'owner_id', 'TEXT REFERENCES users(id) ON DELETE CASCADE');
  addColumnIfMissing('tasks', 'title', 'TEXT');
  addColumnIfMissing('tasks', 'description', 'TEXT');
  addColumnIfMissing('tasks', 'deadline', 'TEXT');
  addColumnIfMissing('tasks', 'status', "TEXT NOT NULL DEFAULT 'todo'");
  addColumnIfMissing('tasks', 'time_spent', 'INTEGER NOT NULL DEFAULT 0');
  addColumnIfMissing('tasks', 'last_worked_at', 'TEXT');
  addColumnIfMissing('tasks', 'reminder_time', 'TEXT');
  addColumnIfMissing('tasks', 'reminder_fired', 'INTEGER NOT NULL DEFAULT 0');
  addColumnIfMissing('tasks', 'completed_at', 'TEXT');
  addColumnIfMissing('tasks', 'is_synced', 'INTEGER NOT NULL DEFAULT 0');
  addColumnIfMissing('project_access', 'role', "TEXT NOT NULL DEFAULT 'editor'");

  if (columnsFor('projects').has('name')) {
    db.exec(`UPDATE projects SET title = name WHERE title IS NULL OR title = ''`);
  }
  if (columnsFor('tasks').has('name')) {
    db.exec(`UPDATE tasks SET title = name WHERE title IS NULL OR title = ''`);
  }

  const localEmail = 'local@tracker-focus.invalid';
  let localUser = db.prepare('SELECT id FROM users WHERE email = ?').get(localEmail) as
    | { id: string }
    | undefined;
  if (!localUser) {
    localUser = { id: randomUUID() };
    db.prepare(`
      INSERT INTO users (id, email, username, created_at, is_synced)
      VALUES (?, ?, ?, ?, 1)
    `).run(localUser.id, localEmail, 'Local user', new Date().toISOString());
  }

  db.prepare(`
    UPDATE projects
    SET owner_id = ?
    WHERE owner_id IS NULL OR owner_id = ''
       OR NOT EXISTS (SELECT 1 FROM users WHERE users.id = projects.owner_id)
  `).run(localUser.id);
  db.prepare(`
    UPDATE tasks
    SET owner_id = COALESCE(
      (SELECT owner_id FROM projects WHERE projects.id = tasks.project_id),
      ?
    )
    WHERE owner_id IS NULL OR owner_id = ''
       OR project_id IS NOT NULL
          AND EXISTS (SELECT 1 FROM projects WHERE projects.id = tasks.project_id)
  `).run(localUser.id);
  db.exec(`UPDATE projects SET title = '' WHERE title IS NULL`);
  db.exec(`UPDATE tasks SET title = '' WHERE title IS NULL`);
  db.exec(`
    UPDATE tasks
    SET status = CASE WHEN done = 1 THEN 'done' ELSE 'todo' END
    WHERE status IS NULL OR status = '' OR status = 'todo' AND done = 1
  `);
});

migrate();

const migrateAttachments = db.transaction(() => {
  const required = [
    'id', 'owner_id', 'project_id', 'task_id', 'name', 'stored_name',
    'mime_type', 'size', 'created_at', 'is_synced',
  ];
  const info = db.prepare('PRAGMA table_info("attachments")').all() as
    { name: string; notnull: number; dflt_value: unknown }[];
  const old = new Set(info.map((column) => column.name));
  const outdated = required.some((name) => !old.has(name)) ||
    info.some((c) => !required.includes(c.name) && c.notnull === 1 && c.dflt_value == null);
  if (!outdated) return;

  db.exec(`
    DROP TABLE IF EXISTS attachments_backup;
    CREATE TABLE attachments_backup AS SELECT * FROM attachments;
    DROP TABLE attachments;
  `);
  db.exec(attachmentsSchema);

  // Переносим только записи, по которым можно найти файл
  if (!['id', 'name', 'stored_name'].every((name) => old.has(name))) return;
  const projectId = old.has('project_id') ? 'b.project_id' : 'NULL';
  const taskId = old.has('task_id') ? 'b.task_id' : 'NULL';
  db.exec(`
    INSERT OR IGNORE INTO attachments
      (id, owner_id, project_id, task_id, name, stored_name, size, created_at)
    SELECT b.id,
      COALESCE(
        (SELECT owner_id FROM tasks WHERE id = ${taskId}),
        (SELECT owner_id FROM projects WHERE id = ${projectId})
      ),
      CASE WHEN ${taskId} IS NULL THEN ${projectId} END,
      ${taskId}, b.name, b.stored_name,
      ${old.has('size') ? 'COALESCE(b.size, 0)' : '0'},
      ${old.has('created_at') ? "COALESCE(b.created_at, datetime('now'))" : "datetime('now')"}
    FROM attachments_backup b
    WHERE (${taskId} IS NULL OR EXISTS (SELECT 1 FROM tasks WHERE id = ${taskId}))
      AND (${projectId} IS NULL OR EXISTS (SELECT 1 FROM projects WHERE id = ${projectId}))
  `);
});

migrateAttachments();

db.exec(`
  CREATE INDEX IF NOT EXISTS idx_tasks_project ON tasks(project_id);
  CREATE INDEX IF NOT EXISTS idx_tasks_date ON tasks(date);
  CREATE INDEX IF NOT EXISTS idx_tasks_owner ON tasks(owner_id);
  CREATE INDEX IF NOT EXISTS idx_project_access ON project_access(project_id, user_id);
`);
db.exec(`
  DELETE FROM project_access
  WHERE rowid NOT IN (
    SELECT MIN(rowid) FROM project_access GROUP BY project_id, user_id
  );
  CREATE UNIQUE INDEX IF NOT EXISTS idx_project_access_unique
    ON project_access(project_id, user_id);
`);

export type Priority = 'Высокий' | 'Средний' | 'Низкий';
export type TaskStatus = 'todo' | 'in_progress' | 'done' | 'cancelled';
export type SyncActionType =
  | 'CREATE_PROJECT'
  | 'UPDATE_PROJECT'
  | 'DELETE_PROJECT'
  | 'CREATE_TASK'
  | 'UPDATE_TASK'
  | 'DELETE_TASK';

export interface User {
  id: string;
  email: string;
  username?: string;
  settings?: string;
}

export interface AuthCredentials {
  email: string;
  password: string;
}

export interface AuthResult {
  success: boolean;
  error?: string;
  user?: User;
}

export interface AuthSession {
  token: string | null;
  user_id: string | null;
  user_email: string | null;
}

export interface Project {
  id: string;
  ownerId: string;
  title: string;
  description?: string;
  color: string;
  role?: 'owner' | 'editor' | 'viewer';
}

export type ProjectMemberRole = 'owner' | 'editor' | 'viewer';

export interface ProjectMember {
  id: string;
  email: string;
  username?: string;
  role: ProjectMemberRole;
}

export interface Attachment {
  id: string;
  ownerId: string;
  projectId: string | null;
  taskId: string | null;
  name: string;
  mimeType: string | null;
  size: number;
  createdAt: string;
}

export interface Task {
  id: string;
  projectId: string | null;
  title: string;
  description?: string;
  priority: Priority;
  date: string;
  deadline?: string;
  status: TaskStatus;
  done: boolean;
  completedAt: string | null;
  timeSpent: number;
  lastWorkedAt: string | null;
  reminderTime: string | null;
  reminderFired: boolean;
}

export interface SyncQueueItem {
  id: number;
  action_type: string;
  entity_id: string;
  payload: string;
  created_at: string;
}

const getLocalUserId = (): string => {
  const session = db.prepare('SELECT user_id FROM auth WHERE id = 1').get() as
    | { user_id: string | null }
    | undefined;
  if (session?.user_id) return session.user_id;
  const localUser = db
    .prepare('SELECT id FROM users WHERE email = ?')
    .get('local@tracker-focus.invalid') as { id: string };
  return localUser.id;
};

export const getCurrentUserId = getLocalUserId;

export const saveSession = (token: string, userId: string, email: string): void => {
  const save = db.transaction(() => {
    db.prepare(`
      INSERT INTO users (id, email, username, created_at, is_synced)
      VALUES (?, ?, ?, ?, 1)
      ON CONFLICT(id) DO UPDATE SET email = excluded.email
    `).run(userId, email, email, new Date().toISOString());
    db.prepare(`
      INSERT OR REPLACE INTO auth (id, token, user_id, user_email)
      VALUES (1, ?, ?, ?)
    `).run(token, userId, email);
  });
  save();
};

export const getSession = (): AuthSession | undefined => {
  return db.prepare('SELECT token, user_id, user_email FROM auth WHERE id = 1').get() as
    | AuthSession
    | undefined;
};

export const clearSession = (): void => {
  db.prepare('DELETE FROM auth WHERE id = 1').run();
};

export const getProjects = (): Project[] => {
  const userId = getLocalUserId();
  const rows = db.prepare(`
    SELECT DISTINCT p.*, pa.role AS access_role
    FROM projects p
    LEFT JOIN project_access pa ON pa.project_id = p.id AND pa.user_id = ?
    WHERE p.owner_id = ? OR pa.user_id = ?
    ORDER BY p.created_at
  `).all(userId, userId, userId) as Record<string, unknown>[];

  return rows.map((row) => ({
    id: String(row.id),
    ownerId: String(row.owner_id),
    title: String(row.title),
    description: row.description == null ? undefined : String(row.description),
    color: row.color == null ? '#ff9d1c' : String(row.color),
    role: String(row.owner_id) === userId
      ? 'owner'
      : ((row.access_role as 'editor' | 'viewer') ?? 'viewer'),
  }));
};

const hasColumn = (table: string, column: string): boolean => columnsFor(table).has(column);

export const addProject = (project: Project): void => {
  const ownerId = getLocalUserId();
  const names = ['id', 'owner_id', 'title', 'description', 'color', 'created_at', 'is_synced'];
  const values: unknown[] = [
    project.id,
    ownerId,
    project.title,
    project.description ?? null,
    project.color,
    new Date().toISOString(),
    0,
  ];
  if (hasColumn('projects', 'name')) {
    names.splice(3, 0, 'name');
    values.splice(3, 0, project.title);
  }
  db.prepare(`
    INSERT INTO projects (${names.join(', ')})
    VALUES (${names.map(() => '?').join(', ')})
  `).run(...values);
  addToSyncQueue('CREATE_PROJECT', project.id, { ...project, ownerId });
};

export const deleteProject = (id: string): void => {
  const remove = db.transaction(() => {
    const project = db.prepare(
      'SELECT is_synced FROM projects WHERE id = ? AND owner_id = ?'
    ).get(id, getLocalUserId()) as
      | { is_synced: number }
      | undefined;
    if (!project) return;

    const hasPendingCreate = db.prepare(`
      SELECT 1 FROM sync_queue
      WHERE entity_id = ? AND action_type = 'CREATE_PROJECT'
      LIMIT 1
    `).get(id);
    const hasPendingUpdate = db.prepare(`
      SELECT 1 FROM sync_queue
      WHERE entity_id = ? AND action_type = 'UPDATE_PROJECT'
      LIMIT 1
    `).get(id);

    if (project.is_synced === 1 || (!hasPendingCreate && hasPendingUpdate)) {
      addToSyncQueue('DELETE_PROJECT', id, { id });
    } else {
      db.prepare(`DELETE FROM sync_queue WHERE entity_id = ?`).run(id);
    }

    const taskIds = db.prepare(
      'SELECT id FROM tasks WHERE project_id = ? AND owner_id = ?'
    ).all(id, getLocalUserId()) as
      { id: string }[];
    const removeTaskQueue = db.prepare('DELETE FROM sync_queue WHERE entity_id = ?');
    taskIds.forEach(({ id: taskId }) => removeTaskQueue.run(taskId));
    taskIds.forEach(({ id: taskId }) => {
      const taskAttachments = db.prepare(
        'SELECT stored_name FROM attachments WHERE task_id = ?',
      ).all(taskId) as { stored_name: string }[];
      taskAttachments.forEach(({ stored_name }) => {
        const filePath = path.join(getAttachmentsDir(), taskId, stored_name);
        if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
      });
    });
    db.prepare('DELETE FROM tasks WHERE project_id = ? AND owner_id = ?')
      .run(id, getLocalUserId());
    db.prepare('DELETE FROM project_access WHERE project_id = ?').run(id);
    const projectAttachments = db.prepare(
      'SELECT stored_name FROM attachments WHERE project_id = ?',
    ).all(id) as { stored_name: string }[];
    projectAttachments.forEach(({ stored_name }) => {
      const filePath = path.join(getAttachmentsDir(), id, stored_name);
      if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
    });
    db.prepare('DELETE FROM projects WHERE id = ?').run(id);
  });
  remove();
};

export const getTasks = (projectId?: string): Task[] => {
  const userId = getLocalUserId();
  const rows = projectId
    ? db.prepare(
      `SELECT t.* FROM tasks t
       WHERE t.project_id = ?
         AND (
           t.owner_id = ?
           OR EXISTS (
             SELECT 1 FROM project_access pa
             WHERE pa.project_id = t.project_id AND pa.user_id = ?
           )
         )
       ORDER BY t.created_at`
    ).all(projectId, userId, userId)
    : db.prepare(
      `SELECT t.* FROM tasks t
       WHERE t.owner_id = ?
          OR EXISTS (
            SELECT 1 FROM project_access pa
            WHERE pa.project_id = t.project_id AND pa.user_id = ?
          )
       ORDER BY t.created_at`
    ).all(userId, userId);

  return (rows as Record<string, unknown>[]).map((row) => ({
    id: String(row.id),
    projectId: row.project_id == null ? null : String(row.project_id),
    title: String(row.title),
    description: row.description == null ? undefined : String(row.description),
    priority: (row.priority ?? 'Средний') as Priority,
    date: String(row.date ?? ''),
    deadline: row.deadline == null ? undefined : String(row.deadline),
    status: (row.status ?? (row.done === 1 ? 'done' : 'todo')) as TaskStatus,
    done: row.done === 1,
    completedAt: row.completed_at == null ? null : String(row.completed_at),
    timeSpent: Number(row.time_spent ?? 0),
    lastWorkedAt: row.last_worked_at == null ? null : String(row.last_worked_at),
    reminderTime: row.reminder_time == null ? null : String(row.reminder_time),
    reminderFired: row.reminder_fired === 1,
  }));
};

export const addTask = (task: Task): void => {
  const ownerId = getLocalUserId();
  if (task.projectId) {
    const project = db.prepare(
      `SELECT p.owner_id,
              pa.role AS access_role
       FROM projects p
       LEFT JOIN project_access pa
         ON pa.project_id = p.id AND pa.user_id = ?
       WHERE p.id = ?`
    ).get(ownerId, task.projectId) as
      | { owner_id: string; access_role: string | null }
      | undefined;
    if (!project ||
        (project.owner_id !== ownerId && project.access_role === 'viewer')) {
      throw new Error('Project does not exist or does not belong to the current user');
    }
  }
  const names = [
    'id', 'server_id', 'owner_id', 'project_id', 'title', 'description', 'priority', 'date',
    'deadline', 'status', 'done', 'completed_at', 'time_spent', 'last_worked_at',
    'reminder_time', 'reminder_fired', 'created_at', 'is_synced',
  ];
  const values: unknown[] = [
    task.id, null, ownerId, task.projectId, task.title, task.description ?? null, task.priority,
    task.date, task.deadline ?? null, task.status, task.done ? 1 : 0,
    task.completedAt, task.timeSpent, task.lastWorkedAt, task.reminderTime,
    task.reminderFired ? 1 : 0, new Date().toISOString(), 0,
  ];
  if (hasColumn('tasks', 'name')) {
    names.splice(4, 0, 'name');
    values.splice(4, 0, task.title);
  }
  db.prepare(`
    INSERT INTO tasks (${names.join(', ')})
    VALUES (${names.map(() => '?').join(', ')})
  `).run(...values);
  addToSyncQueue('CREATE_TASK', task.id, task);
};

export const toggleTask = (id: string, done: boolean): void => {
  const completedAt = done ? new Date().toISOString() : null;
  const status: TaskStatus = done ? 'done' : 'todo';
  const userId = getLocalUserId();
  const result = db.prepare(`
    UPDATE tasks
    SET done = ?, status = ?, completed_at = ?, is_synced = 0
    WHERE id = ?
      AND (
        owner_id = ?
        OR EXISTS (
          SELECT 1 FROM projects p
          JOIN project_access pa ON pa.project_id = p.id
          WHERE p.id = tasks.project_id
            AND pa.user_id = ?
            AND pa.role != 'viewer'
        )
      )
  `).run(done ? 1 : 0, status, completedAt, id, userId, userId);
  if (result.changes === 0) return;
  addToSyncQueue('UPDATE_TASK', id, { id, done, status, completedAt });
};

export const deleteTask = (id: string): void => {
  const userId = getLocalUserId();
  const remove = db.transaction(() => {
    const task = db.prepare(
      `SELECT t.is_synced
       FROM tasks t
       WHERE t.id = ?
         AND (
           t.owner_id = ?
           OR EXISTS (
             SELECT 1 FROM project_access pa
             WHERE pa.project_id = t.project_id
               AND pa.user_id = ?
               AND pa.role != 'viewer'
           )
         )`
    ).get(id, userId, userId) as
      | { is_synced: number }
      | undefined;
    if (!task) return;
    const hasPendingCreate = db.prepare(`
      SELECT 1 FROM sync_queue
      WHERE entity_id = ? AND action_type = 'CREATE_TASK'
      LIMIT 1
    `).get(id);
    const hasPendingUpdate = db.prepare(`
      SELECT 1 FROM sync_queue
      WHERE entity_id = ? AND action_type = 'UPDATE_TASK'
      LIMIT 1
    `).get(id);

    if (task.is_synced === 1 || (!hasPendingCreate && hasPendingUpdate)) {
      addToSyncQueue('DELETE_TASK', id, { id });
    } else {
      db.prepare('DELETE FROM sync_queue WHERE entity_id = ?').run(id);
    }
    const taskAttachments = db.prepare(
      'SELECT stored_name FROM attachments WHERE task_id = ?',
    ).all(id) as { stored_name: string }[];
    taskAttachments.forEach(({ stored_name }) => {
      const filePath = path.join(getAttachmentsDir(), id, stored_name);
      if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
    });
    db.prepare(`
      DELETE FROM tasks
      WHERE id = ?
        AND (
          owner_id = ?
          OR EXISTS (
            SELECT 1 FROM project_access pa
            WHERE pa.project_id = tasks.project_id
              AND pa.user_id = ?
              AND pa.role != 'viewer'
          )
        )
    `).run(id, userId, userId);
  });
  remove();
};

export const setReminder = (id: string, time: string | null, fired: boolean): void => {
  const userId = getLocalUserId();
  const result = db.prepare(`
    UPDATE tasks
    SET reminder_time = ?, reminder_fired = ?, is_synced = 0
    WHERE id = ?
      AND (
        owner_id = ?
        OR EXISTS (
          SELECT 1 FROM project_access pa
          WHERE pa.project_id = tasks.project_id
            AND pa.user_id = ?
            AND pa.role != 'viewer'
        )
      )
  `).run(time, fired ? 1 : 0, id, userId, userId);
  if (result.changes === 0) return;
  addToSyncQueue('UPDATE_TASK', id, { id, reminderTime: time, reminderFired: fired });
};

export const markReminderFired = (id: string): void => {
  const userId = getLocalUserId();
  db.prepare(`
    UPDATE tasks SET reminder_fired = 1
    WHERE id = ?
      AND (
        owner_id = ?
        OR EXISTS (
          SELECT 1 FROM project_access pa
          WHERE pa.project_id = tasks.project_id
            AND pa.user_id = ?
            AND pa.role != 'viewer'
        )
      )
  `).run(id, userId, userId);
};

export const addTimeToTask = (id: string, seconds: number): void => {
  if (seconds <= 0) return;
  const workedAt = new Date().toISOString();
  const userId = getLocalUserId();
  const result = db.prepare(`
    UPDATE tasks
    SET time_spent = time_spent + ?, last_worked_at = ?, is_synced = 0
    WHERE id = ?
      AND (
        owner_id = ?
        OR EXISTS (
          SELECT 1 FROM project_access pa
          WHERE pa.project_id = tasks.project_id
            AND pa.user_id = ?
            AND pa.role != 'viewer'
        )
      )
  `).run(seconds, workedAt, id, userId, userId);
  if (result.changes === 0) return;
  addToSyncQueue('UPDATE_TASK', id, { id, addedTime: seconds, lastWorkedAt: workedAt });
};

export const getTask = (id: string): Task | undefined => {
  return getTasks().find((task) => task.id === id);
};

export const addToSyncQueue = (
  actionType: SyncActionType,
  entityId: string,
  payload: unknown,
): void => {
  db.prepare(`
    INSERT INTO sync_queue (action_type, entity_id, payload, created_at)
    VALUES (?, ?, ?, ?)
  `).run(actionType, entityId, JSON.stringify(payload), new Date().toISOString());
};

export const getSyncQueue = (): SyncQueueItem[] => {
  return db.prepare('SELECT * FROM sync_queue ORDER BY id').all() as SyncQueueItem[];
};

export const removeFromSyncQueue = (queueId: number): void => {
  db.prepare('DELETE FROM sync_queue WHERE id = ?').run(queueId);
};

export const markAsSynced = (
  table: 'projects' | 'tasks' | 'users' | 'project_access' | 'comments',
  id: string,
): void => {
  db.prepare(`UPDATE "${table}" SET is_synced = 1 WHERE id = ?`).run(id);
};

export const inviteProjectMember = (
  projectId: string,
  email: string,
  role: Exclude<ProjectMemberRole, 'owner'>,
): { success: boolean; error?: string } => {
  const userId = getLocalUserId();
  const normalizedEmail = email.trim().toLowerCase();
  const project = db.prepare(
    'SELECT id FROM projects WHERE id = ? AND owner_id = ?',
  ).get(projectId, userId);
  if (!project) return { success: false, error: 'Проект не найден или нет прав владельца' };

  const user = db.prepare(
    'SELECT id, email FROM users WHERE lower(email) = ?',
  ).get(normalizedEmail) as { id: string; email: string } | undefined;
  if (!user) return { success: false, error: 'Пользователь с таким email не найден' };
  if (user.id === userId) return { success: false, error: 'Нельзя пригласить самого себя' };

  db.prepare(`
    INSERT INTO project_access (id, project_id, user_id, role, created_at, is_synced)
    VALUES (?, ?, ?, ?, ?, 0)
    ON CONFLICT(project_id, user_id) DO UPDATE SET role = excluded.role
  `).run(randomUUID(), projectId, user.id, role, new Date().toISOString());
  return { success: true };
};

export const getProjectMembers = (projectId: string): ProjectMember[] => {
  const userId = getLocalUserId();
  const project = db.prepare(
    'SELECT owner_id FROM projects WHERE id = ?',
  ).get(projectId) as { owner_id: string } | undefined;
  if (!project) return [];

  const hasAccess = project.owner_id === userId || db.prepare(`
    SELECT 1 FROM project_access
    WHERE project_id = ? AND user_id = ?
  `).get(projectId, userId);
  if (!hasAccess) return [];

  const owner = db.prepare(`
    SELECT u.id, u.email, u.username
    FROM users u
    JOIN projects p ON p.owner_id = u.id
    WHERE p.id = ?
  `).get(projectId) as { id: string; email: string; username: string | null } | undefined;

  const members = db.prepare(`
    SELECT u.id, u.email, u.username, pa.role
    FROM project_access pa
    JOIN users u ON u.id = pa.user_id
    WHERE pa.project_id = ?
    ORDER BY pa.created_at
  `).all(projectId) as { id: string; email: string; username: string | null; role: ProjectMemberRole }[];

  return [
    ...(owner ? [{
      id: owner.id,
      email: owner.email,
      username: owner.username ?? undefined,
      role: 'owner' as const,
    }] : []),
    ...members.map((member) => ({
      id: member.id,
      email: member.email,
      username: member.username ?? undefined,
      role: member.role,
    })),
  ];
};

export const removeProjectMember = (projectId: string, memberId: string): void => {
  const userId = getLocalUserId();
  db.prepare(
    'DELETE FROM project_access WHERE project_id = ? AND user_id = ? AND EXISTS (SELECT 1 FROM projects WHERE id = ? AND owner_id = ?)',
  ).run(projectId, memberId, projectId, userId);
};

const getAttachmentsDir = (): string => {
  const dir = path.join(app.getPath('userData'), 'attachments');
  fs.mkdirSync(dir, { recursive: true });
  return dir;
};

const canAccessAttachmentEntity = (
  projectId: string | null,
  taskId: string | null,
): boolean => {
  const userId = getLocalUserId();
  if (projectId) {
    return Boolean(db.prepare(`
      SELECT 1 FROM projects p
      LEFT JOIN project_access pa ON pa.project_id = p.id AND pa.user_id = ?
      WHERE p.id = ? AND (p.owner_id = ? OR pa.user_id = ?)
    `).get(userId, projectId, userId, userId));
  }
  if (taskId) {
    return Boolean(db.prepare(`
      SELECT 1 FROM tasks t
      LEFT JOIN projects p ON p.id = t.project_id
      LEFT JOIN project_access pa ON pa.project_id = p.id AND pa.user_id = ?
      WHERE t.id = ? AND (
        t.owner_id = ? OR pa.user_id = ?
      )
    `).get(userId, taskId, userId, userId));
  }
  return false;
};

export const addAttachments = (
  projectId: string | null,
  taskId: string | null,
  sourcePaths: string[],
): Attachment[] => {
  if (!canAccessAttachmentEntity(projectId, taskId)) {
    throw new Error('Нет доступа к этому проекту или задаче');
  }

  const userId = getLocalUserId();
  const baseDir = getAttachmentsDir();
  const entityDir = path.join(baseDir, taskId ?? projectId ?? 'personal');
  fs.mkdirSync(entityDir, { recursive: true });

  return sourcePaths.map((sourcePath) => {
    const id = randomUUID();
    const originalName = path.basename(sourcePath);
    const safeName = originalName.replace(/[<>:"/\\|?*\x00-\x1F]/g, '_');
    const storedName = `${id}-${safeName}`;
    const targetPath = path.join(entityDir, storedName);
    fs.copyFileSync(sourcePath, targetPath);
    const size = fs.statSync(targetPath).size;

    db.prepare(`
      INSERT INTO attachments (
        id, owner_id, project_id, task_id, name, stored_name,
        mime_type, size, created_at, is_synced
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 0)
    `).run(
      id,
      userId,
      projectId,
      taskId,
      originalName,
      storedName,
      null,
      size,
      new Date().toISOString(),
    );

    return {
      id,
      ownerId: userId,
      projectId,
      taskId,
      name: originalName,
      mimeType: null,
      size,
      createdAt: new Date().toISOString(),
    };
  });
};

export const getAttachments = (
  projectId: string | null,
  taskId: string | null,
): Attachment[] => {
  if (!canAccessAttachmentEntity(projectId, taskId)) return [];

  const rows = taskId
    ? db.prepare('SELECT * FROM attachments WHERE task_id = ? ORDER BY created_at').all(taskId)
    : db.prepare('SELECT * FROM attachments WHERE project_id = ? ORDER BY created_at').all(projectId);

  return (rows as Record<string, unknown>[]).map((row) => ({
    id: String(row.id),
    ownerId: String(row.owner_id),
    projectId: row.project_id == null ? null : String(row.project_id),
    taskId: row.task_id == null ? null : String(row.task_id),
    name: String(row.name),
    mimeType: row.mime_type == null ? null : String(row.mime_type),
    size: Number(row.size),
    createdAt: String(row.created_at),
  }));
};

export const openAttachment = (attachmentId: string): string | null => {
  const attachment = db.prepare(
    'SELECT * FROM attachments WHERE id = ?',
  ).get(attachmentId) as Record<string, unknown> | undefined;
  if (!attachment) return null;

  const projectId = attachment.project_id == null ? null : String(attachment.project_id);
  const taskId = attachment.task_id == null ? null : String(attachment.task_id);
  if (!canAccessAttachmentEntity(projectId, taskId)) return null;

  const entityDir = path.join(getAttachmentsDir(), taskId ?? projectId ?? 'personal');
  const filePath = path.join(entityDir, String(attachment.stored_name));
  return fs.existsSync(filePath) ? filePath : null;
};

export const deleteAttachment = (attachmentId: string): void => {
  const attachment = db.prepare(
    'SELECT * FROM attachments WHERE id = ?',
  ).get(attachmentId) as Record<string, unknown> | undefined;
  if (!attachment) return;

  const projectId = attachment.project_id == null ? null : String(attachment.project_id);
  const taskId = attachment.task_id == null ? null : String(attachment.task_id);
  if (!canAccessAttachmentEntity(projectId, taskId)) return;

  const entityDir = path.join(getAttachmentsDir(), taskId ?? projectId ?? 'personal');
  const filePath = path.join(entityDir, String(attachment.stored_name));
  if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
  db.prepare('DELETE FROM attachments WHERE id = ?').run(attachmentId);
};






// ============================================================
// АВТОРИЗАЦИЯ (Локальная)
// ============================================================

export const registerUser = async (email: string, password: string): Promise<AuthResult> => {
  try {
    const normalizedEmail = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      return { success: false, error: 'Введите корректный email' };
    }
    if (password.length < 8) {
      return { success: false, error: 'Пароль должен содержать не менее 8 символов' };
    }

    const existing = db.prepare('SELECT id FROM users WHERE lower(email) = ?').get(normalizedEmail);
    if (existing) {
      return { success: false, error: 'Пользователь с таким email уже существует' };
    }

    const hash = await bcrypt.hash(password, 10);
    const userId = randomUUID();
    const createUser = db.transaction(() => {
      db.prepare(`
        INSERT INTO users (id, email, password_hash, username, created_at, is_synced)
        VALUES (?, ?, ?, ?, ?, 0)
      `).run(userId, normalizedEmail, hash, normalizedEmail.split('@')[0], new Date().toISOString());
      saveSession(`local_token_${userId}`, userId, normalizedEmail);
    });
    createUser();

    return { success: true, user: { id: userId, email: normalizedEmail } };
  } catch (error) {
    console.error('Registration failed:', error);
    return { success: false, error: 'Не удалось создать аккаунт. Попробуйте ещё раз.' };
  }
};

export const loginUser = async (email: string, password: string): Promise<AuthResult> => {
  try {
    const normalizedEmail = email.trim().toLowerCase();
    const user = db.prepare('SELECT * FROM users WHERE lower(email) = ?').get(normalizedEmail) as
      | { id: string; email: string; password_hash: string | null; username: string | null }
      | undefined;

    if (!user) {
      return { success: false, error: 'Неверный email или пароль' };
    }

    if (!user.password_hash) {
      return { success: false, error: 'У этого пользователя нет пароля' };
    }

    const isValid = await bcrypt.compare(password, user.password_hash);
    if (!isValid) {
      return { success: false, error: 'Неверный email или пароль' };
    }

    // Создаем сессию
    saveSession(`local_token_${user.id}`, user.id, user.email);

    return {
      success: true,
      user: { id: user.id, email: user.email, username: user.username ?? undefined },
    };
  } catch (error) {
    console.error('Login failed:', error);
    return { success: false, error: 'Не удалось выполнить вход. Попробуйте ещё раз.' };
  }
};