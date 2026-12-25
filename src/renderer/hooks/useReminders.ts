import { useEffect } from 'react';
import type { Task } from '../types';
import { todayStr } from '../utils/date';

export const useReminders = (
  setTasks: React.Dispatch<React.SetStateAction<Task[]>>,
  notificationsEnabled: boolean
) => {
  useEffect(() => {
    const check = () => {
      const now = new Date();
      const currentTime = `${String(now.getHours()).padStart(2, '0')}:${String(
        now.getMinutes()
      ).padStart(2, '0')}`;
      const today = todayStr();

      setTasks((prev) =>
        prev.map((task) => {
          if (
            task.date === today &&
            !task.done &&
            task.reminderTime === currentTime &&
            !task.reminderFired
          ) {
            if (notificationsEnabled) {
              window.api.notify('Напоминание', task.title);
            }
            window.api.markReminderFired(task.id);
            return { ...task, reminderFired: true };
          }
          return task;
        })
      );
    };

    check();
    const interval = setInterval(check, 30000);
    return () => clearInterval(interval);
  }, [setTasks, notificationsEnabled]);
};