import React, { useState } from 'react';
import { ChevronDown, ChevronRight } from 'lucide-react';
import { PageHeader } from '../components/PageHeader';
import type { Task, Project } from '../types';

interface Props {
  tasks: Task[];
  projects: Project[];
}

/** Форматирование секунд в читаемый вид: "1 ч 5 мин", "12 мин", "45 сек" */
const formatDuration = (seconds: number): string => {
  if (seconds < 60) return `${seconds} сек`;
  const totalMin = Math.floor(seconds / 60);
  const h = Math.floor(totalMin / 60);
  const m = totalMin % 60;
  if (h > 0) return m > 0 ? `${h} ч ${m} мин` : `${h} ч`;
  return `${m} мин`;
};

export const StatisticsPage: React.FC<Props> = ({ tasks, projects }) => {
  const [period, setPeriod] = useState<'week' | 'month' | 'all'>('month');
  // Состояние для раскрытия конкретного проекта
  const [expandedProjectId, setExpandedProjectId] = useState<string | null>(null);

  // --- Фильтр по датам (для выполненных задач) ---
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

  // ============================================================
  // БЛОК 1: ВЫПОЛНЕННЫЕ ЗАДАЧИ
  // ============================================================
  const completedInPeriod = tasks.filter((t) => {
    if (!t.done || !t.completedAt) return false;
    if (!periodStart) return true;
    return new Date(t.completedAt) >= periodStart;
  });

  const byProjectDone = new Map<string, number>();
  for (const t of completedInPeriod) {
    const key = t.projectId ?? '__personal__';
    byProjectDone.set(key, (byProjectDone.get(key) || 0) + 1);
  }

  const doneRows = Array.from(byProjectDone.entries())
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

  const maxDone = Math.max(1, ...doneRows.map((r) => r.count));

  // ============================================================
  // БЛОК 2: ВРЕМЯ ПО ПРОЕКТАМ
  // ============================================================
  type TimeEntry = { totalSeconds: number; tasks: { task: Task; seconds: number }[] };
  const timeByProject = new Map<string, TimeEntry>();

  for (const t of tasks) {
    const spent = t.timeSpent ?? 0;
    if (spent === 0) continue;

    // Фильтруем по периоду (используем lastWorkedAt)
    if (periodStart && t.lastWorkedAt) {
      if (new Date(t.lastWorkedAt) < periodStart) continue;
    }

    const key = t.projectId ?? '__personal__';
    if (!timeByProject.has(key)) {
      timeByProject.set(key, { totalSeconds: 0, tasks: [] });
    }
    const entry = timeByProject.get(key)!;
    entry.totalSeconds += spent;
    entry.tasks.push({ task: t, seconds: spent });
  }

  const timeRows = Array.from(timeByProject.entries())
    .map(([id, entry]) => {
      const name =
        id === '__personal__'
          ? 'Личные задачи'
          : projects.find((p) => p.id === id)?.name ?? 'Удалённый проект';
      const color =
        id === '__personal__'
          ? 'var(--text-faint)'
          : projects.find((p) => p.id === id)?.color ?? 'var(--text-faint)';
      // Сортируем задачи внутри проекта по времени (сначала самые долгие)
      const sortedTasks = [...entry.tasks].sort((a, b) => b.seconds - a.seconds);
      return { id, name, color, totalSeconds: entry.totalSeconds, tasks: sortedTasks };
    })
    .sort((a, b) => b.totalSeconds - a.totalSeconds); // Сортируем проекты по времени

  const maxTime = Math.max(1, ...timeRows.map((r) => r.totalSeconds));
  const totalTime = timeRows.reduce((sum, r) => sum + r.totalSeconds, 0);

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
            {(['week', 'month', 'all'] as const).map((p) => (
              <button
                key={p}
                onClick={() => setPeriod(p)}
                className="px-3 py-1.5 text-[12px]"
                style={{
                  background: period === p ? 'var(--amber)' : 'transparent',
                  color: period === p ? '#16130a' : 'var(--text-dim)',
                  border: `1px solid ${period === p ? 'var(--amber)' : 'var(--line)'}`,
                  borderRadius: 3,
                }}
              >
                {p === 'week' ? 'Неделя' : p === 'month' ? 'Месяц' : 'Всё время'}
              </button>
            ))}
          </div>
        }
      />

      {/* БЛОК 1: ВЫПОЛНЕННЫЕ ЗАДАЧИ */}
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
          {doneRows.map((r) => (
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
                    width: `${(r.count / maxDone) * 100}%`,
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

      {/* БЛОК 2: ВРЕМЯ ПО ПРОЕКТАМ */}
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
          {timeRows.map((r) => {
            const expanded = expandedProjectId === r.id;
            return (
              <div key={r.id}>
                {/* Строка проекта (кликабельная) */}
                <div
                  onClick={() => setExpandedProjectId(expanded ? null : r.id)}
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
                          background: r.color,
                          flexShrink: 0,
                        }}
                      />
                      <span className="text-[14px] group-hover:opacity-80" style={{ color: 'var(--text)' }}>
                        {r.name}
                      </span>
                    </div>
                    <span className="font-mono text-[14px]" style={{ color: 'var(--text)' }}>
                      {formatDuration(r.totalSeconds)}
                    </span>
                  </div>
                  <div style={{ height: 4, background: 'var(--line)', borderRadius: 2 }}>
                    <div
                      style={{
                        width: `${(r.totalSeconds / maxTime) * 100}%`,
                        height: '100%',
                        background: r.color,
                        borderRadius: 2,
                        transition: 'width 0.3s ease',
                      }}
                    />
                  </div>
                </div>

                {/* Раскрытый список задач */}
                {expanded && (
                  <div
                    className="mt-4 ml-6 space-y-1"
                    style={{
                      borderLeft: '2px solid var(--line)',
                      paddingLeft: 16,
                    }}
                  >
                    {r.tasks.map(({ task, seconds }) => (
                      <div
                        key={task.id}
                        className="flex items-center justify-between py-2 px-3"
                        style={{
                          background: 'rgba(255,255,255,0.02)',
                          borderRadius: 3,
                        }}
                      >
                        <div className="flex items-center gap-2">
                          <span
                            className={`text-[13px] ${task.done ? 'line-through' : ''}`}
                            style={{
                              color: task.done ? 'var(--text-faint)' : 'var(--text)',
                            }}
                          >
                            {task.name}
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
                        <span
                          className="font-mono text-[12px]"
                          style={{ color: 'var(--amber)' }}
                        >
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