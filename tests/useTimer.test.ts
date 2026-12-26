// @vitest-environment jsdom
import { act, cleanup, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useTimer } from '../src/renderer/hooks/useTimer';
import type { TimerSettings } from '../src/renderer/types';

// 1 минута работы и 1 минута перерыва
const settings: TimerSettings = {
  workMinutes: 1,
  breakMinutes: 1,
  workSound: 'bell',
  breakSound: 'chime',
  notificationsEnabled: true,
  backgroundImage: null,
  backgroundDarkness: 50,
};

describe('useTimer — таймер Pomodoro', () => {
  const notify = vi.fn();
  const playSound = vi.fn();
  const onWorkSessionEnd = vi.fn();

  const setup = () =>
    renderHook(() => useTimer({ settings, playSound, onWorkSessionEnd }));

  // Время идёт по секунде, чтобы React успевал обновлять состояние
  const tick = (seconds: number) => {
    for (let i = 0; i < seconds; i++) act(() => vi.advanceTimersByTime(1000));
  };

  beforeEach(() => {
    vi.useFakeTimers();
    vi.resetAllMocks();
    (window as any).api = { notify };
  });
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
  });

  it('изначально стоит на паузе в рабочей фазе', () => {
    const { result } = setup();
    tick(5);

    expect(result.current).toMatchObject({ phase: 'work', secondsLeft: 60, isPaused: true });
  });

  it('отсчитывает время после старта и замирает на паузе', () => {
    const { result } = setup();

    act(() => result.current.start());
    tick(10);
    act(() => result.current.pause());
    tick(10);

    expect(result.current.secondsLeft).toBe(50);
  });

  it('после рабочей фазы включает перерыв и сообщает отработанное время', () => {
    const { result } = setup();

    act(() => result.current.start());
    tick(60);

    expect(result.current).toMatchObject({ phase: 'break', secondsLeft: 60, completedSessions: 1 });
    expect(onWorkSessionEnd).toHaveBeenCalledOnce();
    expect(onWorkSessionEnd).toHaveBeenCalledWith(60);
    expect(playSound).toHaveBeenCalledWith('chime');
    expect(notify).toHaveBeenCalledOnce();
  });

  it('после перерыва возвращается к работе, не засчитывая перерыв', () => {
    const { result } = setup();

    act(() => result.current.start());
    tick(120);

    expect(result.current).toMatchObject({ phase: 'work', secondsLeft: 60 });
    expect(onWorkSessionEnd).toHaveBeenCalledOnce();
    expect(playSound).toHaveBeenLastCalledWith('bell');
  });

  it('при сбросе сохраняет отработанное и возвращается в начало', () => {
    const { result } = setup();

    act(() => result.current.start());
    tick(25);
    act(() => result.current.reset());

    expect(onWorkSessionEnd).toHaveBeenCalledOnce();

    expect(onWorkSessionEnd).toHaveBeenCalledWith(25);
    expect(result.current).toMatchObject({ phase: 'work', secondsLeft: 60, isPaused: true });
  });

  it('при повторной остановке не засчитывает время дважды', () => {
    const { result } = setup();

    act(() => result.current.start());
    tick(15);
    act(() => result.current.stopAndSave());
    act(() => result.current.stopAndSave());

    expect(onWorkSessionEnd).toHaveBeenCalledOnce();

    expect(onWorkSessionEnd).toHaveBeenCalledWith(15);
  });
});
