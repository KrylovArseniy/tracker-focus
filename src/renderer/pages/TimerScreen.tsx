import React from 'react';
import { RotateCcw, Minimize2 } from 'lucide-react';
import type { TimerSettings } from '../types';

interface Props {
  phase: 'work' | 'break';
  secondsLeft: number;
  isPaused: boolean;
  completedSessions: number;
  settings: TimerSettings;
  onPause: () => void;
  onStart: () => void;
  onReset: () => void;
  onClose: () => void;
  onToggleFullscreen: () => void;
  activeTaskName: string | null;
}

export const TimerScreen: React.FC<Props> = ({
  phase,
  secondsLeft,
  isPaused,
  completedSessions,
  settings,
  onPause,
  onStart,
  onReset,
  onClose,
  onToggleFullscreen,
  activeTaskName,
}) => {
  const m = Math.floor(secondsLeft / 60);
  const s = secondsLeft % 60;
  const totalSeconds =
    phase === 'work' ? settings.workMinutes * 60 : settings.breakMinutes * 60;
  const progress = 1 - secondsLeft / totalSeconds;
  const phaseLabel = phase === 'work' ? 'Работа' : 'Перерыв';
  const phaseColor = phase === 'work' ? 'var(--amber)' : 'var(--teal)';

  return (
    <div
      className="flex-1 flex flex-col items-center justify-center"
      style={{ background: 'var(--bg)' }}
    >
      <div className="text-[13px] mb-2" style={{ color: 'var(--text-dim)' }}>
  Фокус-сессия
</div>
<div className="text-[14px] mb-2" style={{ color: phaseColor }}>
  {phaseLabel} · Сессия {completedSessions + 1}
</div>
{activeTaskName && (
  <div
    className="text-[15px] mb-8 px-3 py-1"
    style={{
      color: 'var(--amber)',
      background: 'rgba(255,157,28,0.08)',
      border: '1px solid var(--amber)',
      borderRadius: 3,
    }}
  >
    {activeTaskName}
  </div>
)}
      <div className="font-mono text-[120px] leading-none" style={{ color: phaseColor }}>
        {String(m).padStart(2, '0')}:{String(s).padStart(2, '0')}
      </div>
      <div
        className="w-[400px] h-1 mt-8 mb-12"
        style={{ background: 'var(--line)', borderRadius: 2 }}
      >
        <div
          style={{
            width: `${progress * 100}%`,
            height: '100%',
            background: phaseColor,
            borderRadius: 2,
            transition: 'width 1s linear',
          }}
        />
      </div>
      <div className="flex gap-4">
        {isPaused ? (
          <button
            onClick={onStart}
            className="px-8 py-3 text-[14px] font-semibold"
            style={{ background: 'var(--amber)', color: '#16130a', borderRadius: 3 }}
          >
            Продолжить
          </button>
        ) : (
          <button
            onClick={onPause}
            className="px-8 py-3 text-[14px] font-semibold"
            style={{
              background: 'transparent',
              color: 'var(--text)',
              border: '1px solid var(--line)',
              borderRadius: 3,
            }}
          >
            Пауза
          </button>
        )}
        <button
          onClick={onReset}
          className="px-6 py-3 text-[14px] flex items-center gap-2"
          style={{
            background: 'transparent',
            color: 'var(--text-dim)',
            border: '1px solid var(--line)',
            borderRadius: 3,
          }}
        >
          <RotateCcw size={16} /> Сбросить
        </button>
        <button
          onClick={onToggleFullscreen}
          className="px-6 py-3 text-[14px] flex items-center gap-2"
          style={{
            background: 'transparent',
            color: 'var(--text-dim)',
            border: '1px solid var(--line)',
            borderRadius: 3,
          }}
        >
          <Minimize2 size={16} /> Свернуть
        </button>
        <button
          onClick={onClose}
          className="px-8 py-3 text-[14px]"
          style={{
            background: 'transparent',
            color: 'var(--text-dim)',
            border: '1px solid var(--line)',
            borderRadius: 3,
          }}
        >
          Завершить
        </button>
      </div>
      <div className="mt-12 text-[12px]" style={{ color: 'var(--text-faint)' }}>
        Схема: {settings.workMinutes} / {settings.breakMinutes}
      </div>
    </div>
  );
};