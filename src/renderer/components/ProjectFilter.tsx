import React from 'react';
import type { Project } from '../types';

interface Props {
  projects: Project[];
  value: string | null;
  onChange: (value: string | null) => void;
}

export const ProjectFilter: React.FC<Props> = ({ projects, value, onChange }) => (
  <select
    value={value ?? ''}
    onChange={(e) => onChange(e.target.value || null)}
    className="px-3 py-1.5 text-[12px] outline-none cursor-pointer transition-colors"
    style={{
      background: 'var(--bg)',
      color: value ? 'var(--amber)' : 'var(--text-dim)',
      border: `1px solid ${value ? 'var(--amber)' : 'var(--line)'}`,
      borderRadius: 3,
      fontFamily: 'inherit',
      appearance: 'none',
      paddingRight: 26,
      backgroundImage: `url("data:image/svg+xml;charset=utf-8,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 24 24' fill='none' stroke='%238b909b' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpolyline points='6 9 12 15 18 9'%3E%3C/polyline%3E%3C/svg%3E")`,
      backgroundRepeat: 'no-repeat',
      backgroundPosition: 'right 8px center',
    }}
  >
    <option value="">Все проекты</option>
    <option value="__personal__">Личные задачи</option>
    {projects.map((p) => (
      <option key={p.id} value={p.id}>
        {p.title}
      </option>
    ))}
  </select>
);