import React from 'react';

interface Props {
  secondsLeft: number;
  totalSeconds: number;
  phase: 'work' | 'break';
}

export const FocusDial: React.FC<Props> = ({ secondsLeft, totalSeconds, phase }) => {
  const pct = 1 - secondsLeft / totalSeconds;
  const r = 64;
  const c = 2 * Math.PI * r;
  const m = Math.floor(secondsLeft / 60);
  const s = secondsLeft % 60;
  const color = phase === 'work' ? 'var(--amber)' : 'var(--teal)';

  return (
    <div className="relative shrink-0" style={{ width: 168, height: 168 }}>
      <svg width="168" height="168" viewBox="0 0 168 168">
        <circle cx="84" cy="84" r={r} fill="none" stroke="var(--line)" strokeWidth="8" />
        {Array.from({ length: 48 }).map((_, i) => {
          const angle = (i / 48) * 360;
          const major = i % 4 === 0;
          return (
            <line
              key={i}
              x1="84"
              y1="10"
              x2="84"
              y2={major ? 16 : 14}
              stroke="var(--text-faint)"
              strokeWidth={major ? 1.2 : 0.8}
              opacity={major ? 0.5 : 0.25}
              transform={`rotate(${angle} 84 84)`}
            />
          );
        })}
        <circle
          cx="84"
          cy="84"
          r={r}
          fill="none"
          stroke={color}
          strokeWidth="8"
          strokeLinecap="round"
          strokeDasharray={`${c * pct} ${c}`}
          transform="rotate(-90 84 84)"
          style={{ transition: 'stroke-dasharray 1s linear' }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="font-mono text-[26px] leading-none" style={{ color }}>
          {String(m).padStart(2, '0')}:{String(s).padStart(2, '0')}
        </span>
        <span className="text-[10px] mt-1.5" style={{ color: 'var(--text-faint)' }}>
          {phase === 'work' ? 'работа' : 'перерыв'}
        </span>
      </div>
    </div>
  );
};