import { beforeEach, describe, expect, it } from 'vitest';
import { makeTask, openTestDb } from './helpers/testDb';

describe('Задачи', () => {
  let db: Awaited<ReturnType<typeof openTestDb>>['db'];

  beforeEach(async () => {
    ({ db } = await openTestDb());
  });

  it('сохраняет задачу и возвращает её с теми же полями', () => {
    db.addTask(makeTask({ priority: 'Высокий', deadline: '2026-12-30' }));

    expect(db.getTasks()).toHaveLength(1);
    expect(db.getTask('t1')).toMatchObject({
      title: 'Написать отчёт',
      priority: 'Высокий',
      deadline: '2026-12-30',
      done: false,
    });
  });

  it('отмечает задачу выполненной и снимает отметку', () => {
    db.addTask(makeTask());

    db.toggleTask('t1', true);
    expect(db.getTask('t1')).toMatchObject({ done: true, status: 'done' });
    expect(db.getTask('t1')?.completedAt).not.toBeNull();

    db.toggleTask('t1', false);
    expect(db.getTask('t1')).toMatchObject({ done: false, status: 'todo', completedAt: null });
  });

  it('суммирует отработанное время и игнорирует нулевое и отрицательное', () => {
    db.addTask(makeTask());

    db.addTimeToTask('t1', 1500);
    db.addTimeToTask('t1', 300);
    db.addTimeToTask('t1', 0);
    db.addTimeToTask('t1', -100);

    expect(db.getTask('t1')?.timeSpent).toBe(1800);
  });

  it('устанавливает напоминание и помечает его сработавшим', () => {
    db.addTask(makeTask());

    db.setReminder('t1', '09:30', false);
    expect(db.getTask('t1')).toMatchObject({ reminderTime: '09:30', reminderFired: false });

    db.markReminderFired('t1');
    expect(db.getTask('t1')?.reminderFired).toBe(true);
  });

  it('удаляет задачу', () => {
    db.addTask(makeTask());
    db.deleteTask('t1');

    expect(db.getTasks()).toEqual([]);
  });

  it('не показывает и не даёт изменить чужую задачу', async () => {
    await db.registerUser('owner@mail.ru', 'password123');
    db.addTask(makeTask());
    await db.registerUser('other@mail.ru', 'password123');

    expect(db.getTasks()).toEqual([]);
    db.toggleTask('t1', true);
    db.deleteTask('t1');

    await db.loginUser('owner@mail.ru', 'password123');
    expect(db.getTask('t1')?.done).toBe(false);
  });
});

describe('Очередь синхронизации', () => {
  let db: Awaited<ReturnType<typeof openTestDb>>['db'];
  const actions = () => db.getSyncQueue().map((item) => item.action_type);

  beforeEach(async () => {
    ({ db } = await openTestDb());
  });

  it('записывает создание и изменение задачи по порядку', () => {
    db.addTask(makeTask());
    db.toggleTask('t1', true);

    expect(actions()).toEqual(['CREATE_TASK', 'UPDATE_TASK']);
  });

  it('очищается, если удалена ещё не синхронизированная задача', () => {
    db.addTask(makeTask());
    db.toggleTask('t1', true);
    db.deleteTask('t1');

    expect(actions()).toEqual([]);
  });

  it('получает DELETE_TASK, если удалена уже синхронизированная задача', () => {
    db.addTask(makeTask());
    db.removeFromSyncQueue(db.getSyncQueue()[0].id);
    db.markAsSynced('tasks', 't1');

    db.deleteTask('t1');

    expect(actions()).toEqual(['DELETE_TASK']);
  });
});
