import { useState, useEffect, useRef } from 'react';
import type { TimerSettings } from '../types';

interface UseTimerOptions {
  settings: TimerSettings;
  playSound: (sound: string) => void;
  /** Вызывается, когда work-фаза закончилась. Получает отработанные секунды. */
  onWorkSessionEnd?: (seconds: number) => void;
  /** ID активной задачи (или null, если таймер свободный) */
  activeTaskId?: string | null;
}

export const useTimer = ({
  settings,
  playSound,
  onWorkSessionEnd,
  activeTaskId = null,
}: UseTimerOptions) => {
  const [phase, setPhase] = useState<'work' | 'break'>('work');
  const [secondsLeft, setSecondsLeft] = useState(settings.workMinutes * 60);
  const [isPaused, setIsPaused] = useState(true);
  const [completedSessions, setCompletedSessions] = useState(0);

  // Сколько секунд уже натикало в текущей work-фазе
  const workedInPhaseRef = useRef(0);

  // Синхронизируем активную задачу из App
  const [attachedTaskId, setAttachedTaskId] = useState<string | null>(activeTaskId);
  useEffect(() => {
    setAttachedTaskId(activeTaskId);
  }, [activeTaskId]);

  // Основной тик
  useEffect(() => {
    if (isPaused) return;
    const interval = setInterval(() => {
      setSecondsLeft((prev) => Math.max(prev - 1, 0));
      if (phase === 'work') {
        workedInPhaseRef.current += 1;
      }
    }, 1000);
    return () => clearInterval(interval);
  }, [isPaused, phase]);

  // Завершение фазы
  useEffect(() => {
    if (isPaused || secondsLeft !== 0) return;

    if (phase === 'work') {
      // Сохраняем накопленное время
      if (workedInPhaseRef.current > 0 && onWorkSessionEnd) {
        onWorkSessionEnd(workedInPhaseRef.current);
      }
      workedInPhaseRef.current = 0;

      if (settings.notificationsEnabled) {
        window.api.notify('Пора отдохнуть', 'Фокус-сессия завершена.');
      }
      playSound(settings.breakSound);
      setCompletedSessions((c) => c + 1);
      setPhase('break');
      setSecondsLeft(settings.breakMinutes * 60);
    } else {
      if (settings.notificationsEnabled) {
        window.api.notify('Пора за работу', 'Перерыв завершен.');
      }
      playSound(settings.workSound);
      setPhase('work');
      setSecondsLeft(settings.workMinutes * 60);
    }
  }, [isPaused, secondsLeft, phase, settings, playSound, onWorkSessionEnd]);

  /** Сохранить текущее время и остановить таймер */
  const stopAndSave = () => {
    if (phase === 'work' && workedInPhaseRef.current > 0 && onWorkSessionEnd) {
      onWorkSessionEnd(workedInPhaseRef.current);
    }
    workedInPhaseRef.current = 0;
    setPhase('work');
    setSecondsLeft(settings.workMinutes * 60);
    setIsPaused(true);
    setCompletedSessions(0);
  };

  const start = () => setIsPaused(false);
  const pause = () => setIsPaused(true);

  const reset = () => {
    // При сбросе тоже сохраняем — не теряем время
    if (phase === 'work' && workedInPhaseRef.current > 0 && onWorkSessionEnd) {
      onWorkSessionEnd(workedInPhaseRef.current);
    }
    workedInPhaseRef.current = 0;
    setPhase('work');
    setSecondsLeft(settings.workMinutes * 60);
    setIsPaused(true);
    setCompletedSessions(0);
  };

  return {
    phase,
    secondsLeft,
    isPaused,
    completedSessions,
    attachedTaskId,
    start,
    pause,
    reset,
    stopAndSave,
  };
};