import React, { useState } from 'react';
import { PageHeader } from '../components/PageHeader';
import type { Task, Project } from '../types';

interface Props {
  tasks: Task[];
  projects: Project[];
}

export const StatisticsPage: React.FC<Props> = ({ tasks, projects }) => {
  const [period, setPeriod] = useState<'week' | 'month' | 'all'>('month');

  const getPeriodStart = (): Date | null => {
    const now = new Date();
    if (period === 'week') {
      const d = new Date(now);
      d.setDate(d.getDate() - 7);
      return d;
    }
    if (period === 'month') {
      const d = new Date(now);
      d.setMonth(d.getMonth() - 1);
      return d;
    }
    return null;
  };

  const periodStart = getPeriodStart();

  const completedInPeriod = tasks.filter((t) => {
    if (!t.done || !t.completedAt) return false;
    if (!periodStart) return true;
    return new Date(t.completedAt) >= periodStart;
  });

  const byProject = new Map<string, number>();
  for (const t of completedInPeriod) {
    const key = t.projectId ?? '__personal__';
    byProject.set(key, (byProject.get(key) || 0) + 1);
  }

  const rows = Array.from(byProject.entries())
    .map(([id, count]) => {
      if (id === '__personal__') {
        return { id, name: 'Личные задачи', color: 'var(--text-faint)', count };
      }
      const p = projects.find((p) => p.id === id);
      return {
        id,
        name: p?.name ?? 'Удалённый проект',
        color: p?.color ?? 'var(--text-faint)',
        count,
      };
    })
    .sort((a, b) => b.count - a.count);

  const maxCount = Math.max(1, ...rows.map((r) => r.count));
  const total = completedInPeriod.length;

  const periodLabel =
    period === 'week'
      ? 'за последнюю неделю'
      : period === 'month'
      ? 'за последний месяц'
      : 'за всё время';

  return (
    <div>
      <PageHeader
        title="Статистика"
        subtitle={`Выполнено задач ${periodLabel}: ${total}`}
        action={
          <div className="flex items-center gap-1">
            {(['week', 'month', 'all'] as const).map((p) => (
              <button
                key={p}
                onClick={() => setPeriod(p)}
                className="px-3 py-1.5 text-[12px]"
                style={{
                  background: period === p ? 'var(--amber)' : 'transparent',
                  color: period === p ? '#16130a' : 'var(--text-dim)',
                  border: `1px solid ${
                    period === p ? 'var(--amber)' : 'var(--line)'
                  }`,
                  borderRadius: 3,
                }}
              >
                {p === 'week' ? 'Неделя' : p === 'month' ? 'Месяц' : 'Всё время'}
              </button>
            ))}
          </div>
        }
      />

      <div
        className="p-7"
        style={{
          background: 'var(--panel)',
          border: '1px solid var(--line)',
          borderRadius: 4,
        }}
      >
        <div className="text-[13px] mb-6" style={{ color: 'var(--text-dim)' }}>
          Выполнено задач по проектам
        </div>

        {rows.length === 0 && (
          <div
            className="py-12 text-center text-[13px]"
            style={{ color: 'var(--text-faint)' }}
          >
            За этот период нет выполненных задач.
          </div>
        )}

        <div className="space-y-5">
          {rows.map((r) => (
            <div key={r.id}>
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2.5">
                  <span
                    style={{
                      width: 10,
                      height: 10,
                      borderRadius: 3,
                      background: r.color,
                      flexShrink: 0,
                    }}
                  />
                  <span className="text-[14px]" style={{ color: 'var(--text)' }}>
                    {r.name}
                  </span>
                </div>
                <span className="font-mono text-[14px]" style={{ color: 'var(--text)' }}>
                  {r.count}
                </span>
              </div>
              <div style={{ height: 4, background: 'var(--line)', borderRadius: 2 }}>
                <div
                  style={{
                    width: `${(r.count / maxCount) * 100}%`,
                    height: '100%',
                    background: r.color,
                    borderRadius: 2,
                    transition: 'width 0.3s ease',
                  }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};