// @vitest-environment jsdom
import { cleanup, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useReminders } from '../src/renderer/hooks/useReminders';
import type { Task } from '../src/renderer/types';
import { makeTask } from './helpers/testDb';

describe('useReminders — напоминания', () => {
  const notify = vi.fn();
  const markReminderFired = vi.fn();

  // Запускает хук над списком задач и возвращает то, во что он его превратил
  const run = (initial: Task[], notificationsEnabled = true) => {
    let tasks = initial;
    const setTasks = (update: any) => {
      tasks = update(tasks);
    };
    renderHook(() => useReminders(setTasks, notificationsEnabled));
    return () => tasks;
  };

  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 11, 25, 9, 30));
    vi.resetAllMocks();
    (window as any).api = { notify, markReminderFired };
  });
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
  });

  it('показывает уведомление в назначенное время и только один раз', () => {
    const tasks = run([makeTask({ reminderTime: '09:30' })]);
    vi.advanceTimersByTime(30000);

    expect(notify).toHaveBeenCalledOnce();

    expect(notify).toHaveBeenCalledWith('Напоминание', 'Написать отчёт');
    expect(markReminderFired).toHaveBeenCalledOnce();
    expect(markReminderFired).toHaveBeenCalledWith('t1');
    expect(tasks()[0].reminderFired).toBe(true);
  });

  it('не срабатывает для выполненной задачи, другой даты и другого времени', () => {
    run([
      makeTask({ id: 'a', reminderTime: '09:30', done: true }),
      makeTask({ id: 'b', reminderTime: '09:30', date: '2026-12-26' }),
      makeTask({ id: 'c', reminderTime: '10:00' }),
    ]);

    expect(markReminderFired).not.toHaveBeenCalled();
  });

  it('при выключенных уведомлениях только помечает напоминание', () => {
    run([makeTask({ reminderTime: '09:30' })], false);

    expect(notify).not.toHaveBeenCalled();
    expect(markReminderFired).toHaveBeenCalledWith('t1');
  });
});
