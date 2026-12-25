import React, { useState } from 'react';
import { ChevronDown, ChevronRight } from 'lucide-react';
import { PageHeader } from '../components/PageHeader';
import type { Task, Project } from '../types';

interface Props {
  tasks: Task[];
  projects: Project[];
}

const formatDuration = (seconds: number): string => {
  if (seconds < 60) return `${seconds} сек`;
  const totalMin = Math.floor(seconds / 60);
  const hours = Math.floor(totalMin / 60);
  const minutes = totalMin % 60;
  if (hours > 0) return minutes > 0 ? `${hours} ч ${minutes} мин` : `${hours} ч`;
  return `${minutes} мин`;
};

export const StatisticsPage: React.FC<Props> = ({ tasks, projects }) => {
  const [period, setPeriod] = useState<'week' | 'month' | 'all'>('month');
  const [expandedProjectId, setExpandedProjectId] = useState<string | null>(null);

  const getPeriodStart = (): Date | null => {
    const now = new Date();
    if (period === 'week') {
      const start = new Date(now);
      start.setDate(start.getDate() - 7);
      return start;
    }
    if (period === 'month') {
      const start = new Date(now);
      start.setMonth(start.getMonth() - 1);
      return start;
    }
    return null;
  };
  const periodStart = getPeriodStart();

  const completedInPeriod = tasks.filter((task) => {
    if (!task.done || !task.completedAt) return false;
    return !periodStart || new Date(task.completedAt) >= periodStart;
  });

  const byProjectDone = new Map<string, number>();
  for (const task of completedInPeriod) {
    const key = task.projectId ?? '__personal__';
    byProjectDone.set(key, (byProjectDone.get(key) || 0) + 1);
  }

  const doneRows = Array.from(byProjectDone.entries())
    .map(([id, count]) => {
      if (id === '__personal__') {
        return { id, name: 'Личные задачи', color: 'var(--text-faint)', count };
      }
      const project = projects.find((item) => item.id === id);
      return {
        id,
        name: project?.title ?? 'Удалённый проект',
        color: project?.color ?? 'var(--text-faint)',
        count,
      };
    })
    .sort((a, b) => b.count - a.count);

  const maxDone = Math.max(1, ...doneRows.map((row) => row.count));
  type TimeEntry = { totalSeconds: number; tasks: { task: Task; seconds: number }[] };
  const timeByProject = new Map<string, TimeEntry>();

  for (const task of tasks) {
    const spent = task.timeSpent ?? 0;
    if (spent === 0) continue;
    if (periodStart && task.lastWorkedAt && new Date(task.lastWorkedAt) < periodStart) {
      continue;
    }

    const key = task.projectId ?? '__personal__';
    if (!timeByProject.has(key)) {
      timeByProject.set(key, { totalSeconds: 0, tasks: [] });
    }
    const entry = timeByProject.get(key)!;
    entry.totalSeconds += spent;
    entry.tasks.push({ task, seconds: spent });
  }

  const timeRows = Array.from(timeByProject.entries())
    .map(([id, entry]) => {
      const project = projects.find((item) => item.id === id);
      const name = id === '__personal__' ? 'Личные задачи' : project?.title ?? 'Удалённый проект';
      const color = id === '__personal__' ? 'var(--text-faint)' : project?.color ?? 'var(--text-faint)';
      const sortedTasks = [...entry.tasks].sort((a, b) => b.seconds - a.seconds);
      return { id, name, color, totalSeconds: entry.totalSeconds, tasks: sortedTasks };
    })
    .sort((a, b) => b.totalSeconds - a.totalSeconds);

  const maxTime = Math.max(1, ...timeRows.map((row) => row.totalSeconds));
  const totalTime = timeRows.reduce((sum, row) => sum + row.totalSeconds, 0);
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
        subtitle={`Выполнено задач ${periodLabel}: ${completedInPeriod.length} · Всего времени: ${formatDuration(totalTime)}`}
        action={
          <div className="flex items-center gap-1">
            {(['week', 'month', 'all'] as const).map((value) => (
              <button
                key={value}
                onClick={() => setPeriod(value)}
                className="px-3 py-1.5 text-[12px]"
                style={{
                  background: period === value ? 'var(--amber)' : 'transparent',
                  color: period === value ? '#16130a' : 'var(--text-dim)',
                  border: `1px solid ${period === value ? 'var(--amber)' : 'var(--line)'}`,
                  borderRadius: 3,
                }}
              >
                {value === 'week' ? 'Неделя' : value === 'month' ? 'Месяц' : 'Всё время'}
              </button>
            ))}
          </div>
        }
      />

      <div
        className="p-7 mb-6"
        style={{
          background: 'var(--panel)',
          border: '1px solid var(--line)',
          borderRadius: 4,
        }}
      >
        <div className="text-[13px] mb-6" style={{ color: 'var(--text-dim)' }}>
          Выполнено задач по проектам
        </div>
        {doneRows.length === 0 && (
          <div className="py-12 text-center text-[13px]" style={{ color: 'var(--text-faint)' }}>
            За этот период нет выполненных задач.
          </div>
        )}
        <div className="space-y-5">
          {doneRows.map((row) => (
            <div key={row.id}>
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2.5">
                  <span
                    style={{
                      width: 10,
                      height: 10,
                      borderRadius: 3,
                      background: row.color,
                      flexShrink: 0,
                    }}
                  />
                  <span className="text-[14px]" style={{ color: 'var(--text)' }}>
                    {row.name}
                  </span>
                </div>
                <span className="font-mono text-[14px]" style={{ color: 'var(--text)' }}>
                  {row.count}
                </span>
              </div>
              <div style={{ height: 4, background: 'var(--line)', borderRadius: 2 }}>
                <div
                  style={{
                    width: `${(row.count / maxDone) * 100}%`,
                    height: '100%',
                    background: row.color,
                    borderRadius: 2,
                    transition: 'width 0.3s ease',
                  }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      <div
        className="p-7"
        style={{
          background: 'var(--panel)',
          border: '1px solid var(--line)',
          borderRadius: 4,
        }}
      >
        <div className="text-[13px] mb-6" style={{ color: 'var(--text-dim)' }}>
          Время по проектам
        </div>
        {timeRows.length === 0 && (
          <div className="py-12 text-center text-[13px]" style={{ color: 'var(--text-faint)' }}>
            Пока нет отработанного времени. Возьми задачу в работу — время запишется сюда.
          </div>
        )}
        <div className="space-y-5">
          {timeRows.map((row) => {
            const expanded = expandedProjectId === row.id;
            return (
              <div key={row.id}>
                <div
                  onClick={() => setExpandedProjectId(expanded ? null : row.id)}
                  className="cursor-pointer group"
                >
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2.5">
                      <span style={{ color: 'var(--text-faint)' }}>
                        {expanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                      </span>
                      <span
                        style={{
                          width: 10,
                          height: 10,
                          borderRadius: 3,
                          background: row.color,
                          flexShrink: 0,
                        }}
                      />
                      <span
                        className="text-[14px] group-hover:opacity-80"
                        style={{ color: 'var(--text)' }}
                      >
                        {row.name}
                      </span>
                    </div>
                    <span className="font-mono text-[14px]" style={{ color: 'var(--text)' }}>
                      {formatDuration(row.totalSeconds)}
                    </span>
                  </div>
                  <div style={{ height: 4, background: 'var(--line)', borderRadius: 2 }}>
                    <div
                      style={{
                        width: `${(row.totalSeconds / maxTime) * 100}%`,
                        height: '100%',
                        background: row.color,
                        borderRadius: 2,
                        transition: 'width 0.3s ease',
                      }}
                    />
                  </div>
                </div>
                {expanded && (
                  <div
                    className="mt-4 ml-6 space-y-1"
                    style={{ borderLeft: '2px solid var(--line)', paddingLeft: 16 }}
                  >
                    {row.tasks.map(({ task, seconds }) => (
                      <div
                        key={task.id}
                        className="flex items-center justify-between py-2 px-3"
                        style={{ background: 'rgba(255,255,255,0.02)', borderRadius: 3 }}
                      >
                        <div className="flex items-center gap-2">
                          <span
                            className={`text-[13px] ${task.done ? 'line-through' : ''}`}
                            style={{ color: task.done ? 'var(--text-faint)' : 'var(--text)' }}
                          >
                            {task.title}
                          </span>
                          {task.done && (
                            <span
                              className="text-[10px] px-1.5 py-0.5"
                              style={{
                                color: 'var(--teal)',
                                border: '1px solid var(--teal)',
                                borderRadius: 3,
                              }}
                            >
                              готово
                            </span>
                          )}
                        </div>
                        <span className="font-mono text-[12px]" style={{ color: 'var(--amber)' }}>
                          {formatDuration(seconds)}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
