import React from 'react';

export const Toggle: React.FC<{ on: boolean }> = ({ on }) => (
  <div
    style={{
      width: 36,
      height: 20,
      borderRadius: 10,
      background: on ? 'var(--amber)' : 'var(--line)',
      position: 'relative',
      transition: 'background 0.15s ease',
      cursor: 'pointer',
    }}
  >
    <div
      style={{
        width: 14,
        height: 14,
        borderRadius: '50%',
        background: on ? '#16130a' : 'var(--text-dim)',
        position: 'absolute',
        top: 3,
        left: on ? 19 : 3,
        transition: 'left 0.15s ease',
      }}
    />
  </div>
);