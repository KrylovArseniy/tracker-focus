import React, { useState } from 'react';
import { ChevronLeft, ChevronRight, Check, Clock, X } from 'lucide-react';
import { PageHeader } from '../components/PageHeader';
import { ProjectFilter } from '../components/ProjectFilter';
import { PRIORITY_COLOR } from '../constants';
import { MONTHS, WEEKDAYS, formatDate, todayStr } from '../utils/date';
import type { Task, Project } from '../types';

interface Props {
  tasks: Task[];
  projects: Project[];
  onToggleTask: (id: string) => void;
  onSetReminder: (id: string, time: string | null) => void;
}

export const CalendarPage: React.FC<Props> = ({
  tasks,
  projects,
  onToggleTask,
  onSetReminder,
}) => {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [projectFilter, setProjectFilter] = useState<string | null>(null);
  const [selectedDay, setSelectedDay] = useState<string | null>(null);
  const [editingReminder, setEditingReminder] = useState<string | null>(null);

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();

  const firstDayOfMonth = new Date(year, month, 1);
  const lastDayOfMonth = new Date(year, month + 1, 0);
  const daysInMonth = lastDayOfMonth.getDate();

  const visibleTasks = tasks.filter(
    (task) =>
      projectFilter === null ||
      (projectFilter === '__personal__'
        ? task.projectId === null
        : task.projectId === projectFilter)
  );

  const startWeekday = (firstDayOfMonth.getDay() + 6) % 7;

  const cells: (Date | null)[] = [];
  for (let i = 0; i < startWeekday; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(new Date(year, month, d));
  while (cells.length % 7 !== 0) cells.push(null);

  const prevMonth = () => setCurrentDate(new Date(year, month - 1, 1));
  const nextMonth = () => setCurrentDate(new Date(year, month + 1, 1));
  const goToday = () => setCurrentDate(new Date());

  const today = todayStr();

  const projectColor = (id: string | null) =>
    projects.find((p) => p.id === id)?.color || 'var(--text-faint)';

  const projectName = (id: string | null) =>
    projects.find((p) => p.id === id)?.title || 'Личное';

  const selectedDayTasks = selectedDay
    ? visibleTasks.filter((t) => t.date === selectedDay)
    : [];

  return (
    <div>
      <PageHeader
        title="Календарь"
        subtitle="Клик по дню — список задач с напоминаниями"
        action={
          <div className="flex items-center gap-2">
            <ProjectFilter
              projects={projects}
              value={projectFilter}
              onChange={setProjectFilter}
            />
            <div className="flex items-center gap-1 ml-2">
              <button
                onClick={prevMonth}
                className="px-3 py-2 flex items-center"
                style={{
                  background: 'transparent',
                  color: 'var(--text-dim)',
                  border: '1px solid var(--line)',
                  borderRadius: 3,
                }}
              >
                <ChevronLeft size={16} />
              </button>
              <button
                onClick={goToday}
                className="px-4 py-2 text-[13px]"
                style={{
                  background: 'transparent',
                  color: 'var(--text-dim)',
                  border: '1px solid var(--line)',
                  borderRadius: 3,
                }}
              >
                Сегодня
              </button>
              <button
                onClick={nextMonth}
                className="px-3 py-2 flex items-center"
                style={{
                  background: 'transparent',
                  color: 'var(--text-dim)',
                  border: '1px solid var(--line)',
                  borderRadius: 3,
                }}
              >
                <ChevronRight size={16} />
              </button>
            </div>
          </div>
        }
      />

      <div
        className="mb-4 text-center text-[18px] font-semibold"
        style={{ color: 'var(--text)' }}
      >
        {MONTHS[month]} {year}
      </div>

      <div
        style={{
          background: 'var(--panel)',
          border: '1px solid var(--line)',
          borderRadius: 4,
          overflow: 'hidden',
        }}
      >
        <div
          className="grid grid-cols-7"
          style={{ borderBottom: '1px solid var(--line)' }}
        >
          {WEEKDAYS.map((wd) => (
            <div
              key={wd}
              className="py-3 text-center text-[11px] font-medium"
              style={{ color: 'var(--text-faint)' }}
            >
              {wd}
            </div>
          ))}
        </div>

        <div className="grid grid-cols-7">
          {cells.map((date, idx) => {
            if (!date) {
              return (
                <div
                  key={idx}
                  style={{
                    minHeight: 110,
                    borderRight:
                      (idx + 1) % 7 === 0 ? 'none' : '1px solid var(--line-soft)',
                    borderBottom:
                      idx >= cells.length - 7 ? 'none' : '1px solid var(--line-soft)',
                    background: 'rgba(0,0,0,0.15)',
                  }}
                />
              );
            }
            const dateStr = formatDate(date);
            const isToday = dateStr === today;
            const dayTasks = visibleTasks.filter((t) => t.date === dateStr);

            return (
              <div
                key={idx}
                onClick={() => setSelectedDay(dateStr)}
                className="cursor-pointer transition-colors"
                style={{
                  minHeight: 110,
                  padding: 8,
                  borderRight:
                    (idx + 1) % 7 === 0 ? 'none' : '1px solid var(--line-soft)',
                  borderBottom:
                    idx >= cells.length - 7 ? 'none' : '1px solid var(--line-soft)',
                  background: isToday ? 'rgba(255,157,28,0.06)' : 'transparent',
                }}
              >
                <div className="flex items-center justify-between mb-1.5">
                  <span
                    className="text-[12px] font-mono"
                    style={{
                      color: isToday ? 'var(--amber)' : 'var(--text-dim)',
                      fontWeight: isToday ? 600 : 400,
                    }}
                  >
                    {date.getDate()}
                  </span>
                  {dayTasks.length > 0 && (
                    <span
                      className="text-[10px] font-mono"
                      style={{ color: 'var(--text-faint)' }}
                    >
                      {dayTasks.filter((t) => t.done).length}/{dayTasks.length}
                    </span>
                  )}
                </div>
                <div className="space-y-1">
                  {dayTasks.slice(0, 3).map((t) => (
                    <div
                      key={t.id}
                      className="text-[10px] px-1.5 py-0.5 truncate flex items-center gap-1"
                      style={{
                        background: 'rgba(255,255,255,0.04)',
                        borderLeft: `2px solid ${PRIORITY_COLOR[t.priority]}`,
                        borderRadius: 2,
                        color: t.done ? 'var(--text-faint)' : 'var(--text)',
                        textDecoration: t.done ? 'line-through' : 'none',
                      }}
                      title={`${t.title} · ${projectName(t.projectId)}`}
                    >
                      <span
                        style={{
                          width: 6,
                          height: 6,
                          borderRadius: '50%',
                          background: projectColor(t.projectId),
                          flexShrink: 0,
                        }}
                      />
                      <span className="truncate">{t.title}</span>
                      {t.reminderTime && (
                        <Clock
                          size={9}
                          style={{
                            marginLeft: 'auto',
                            flexShrink: 0,
                            color: 'var(--amber)',
                          }}
                        />
                      )}
                    </div>
                  ))}
                  {dayTasks.length > 3 && (
                    <div
                      className="text-[10px] px-1.5"
                      style={{ color: 'var(--text-faint)' }}
                    >
                      +{dayTasks.length - 3} ещё
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {selectedDay && (
        <div
          className="fixed inset-0 flex items-center justify-center z-50"
          style={{ background: 'rgba(0,0,0,0.6)' }}
          onClick={() => {
            setSelectedDay(null);
            setEditingReminder(null);
          }}
        >
          <div
            className="w-[600px] max-h-[80vh] overflow-y-auto"
            style={{
              background: 'var(--panel)',
              border: '1px solid var(--line)',
              borderRadius: 6,
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div
              className="px-6 py-4 border-b flex items-center justify-between"
              style={{ borderColor: 'var(--line)' }}
            >
              <div>
                <div
                  className="text-[16px] font-semibold"
                  style={{ color: 'var(--text)' }}
                >
                  {selectedDay}
                </div>
                <div
                  className="text-[12px] mt-0.5"
                  style={{ color: 'var(--text-faint)' }}
                >
                  Задач: {selectedDayTasks.length}
                </div>
              </div>
              <button
                onClick={() => {
                  setSelectedDay(null);
                  setEditingReminder(null);
                }}
                style={{ color: 'var(--text-faint)' }}
              >
                <X size={18} />
              </button>
            </div>

            <div>
              {selectedDayTasks.length === 0 && (
                <div
                  className="px-6 py-12 text-center text-[13px]"
                  style={{ color: 'var(--text-faint)' }}
                >
                  На этот день задач нет
                </div>
              )}
              {selectedDayTasks.map((task) => (
                <div
                  key={task.id}
                  className="flex items-stretch border-b last:border-b-0"
                  style={{ borderColor: 'var(--line-soft)' }}
                >
                  <div
                    className="shrink-0"
                    style={{ width: 3, background: PRIORITY_COLOR[task.priority] }}
                  />
                  <div className="flex items-center justify-between flex-1 px-5 py-3">
                    <div className="flex items-center gap-3">
                      <div
                        onClick={() => onToggleTask(task.id)}
                        className="flex items-center justify-center cursor-pointer"
                        style={{
                          width: 18,
                          height: 18,
                          border: '1.5px solid var(--text-faint)',
                          borderRadius: 3,
                          background: task.done ? 'var(--amber)' : 'transparent',
                          borderColor: task.done
                            ? 'var(--amber)'
                            : 'var(--text-faint)',
                        }}
                      >
                        {task.done && (
                          <Check size={12} color="#16130a" strokeWidth={3} />
                        )}
                      </div>
                      <span
                        className={`text-[14px] ${task.done ? 'line-through' : ''}`}
                        style={{
                          color: task.done ? 'var(--text-faint)' : 'var(--text)',
                        }}
                      >
                        {task.title}
                      </span>
                      <span
                        className="text-[10px] px-2 py-0.5"
                        style={{
                          color: projectColor(task.projectId),
                          border: `1px solid ${projectColor(task.projectId)}`,
                          borderRadius: 3,
                        }}
                      >
                        {projectName(task.projectId)}
                      </span>
                    </div>

                    <div className="flex items-center gap-3">
                      {editingReminder === task.id ? (
                        <div className="flex items-center gap-2">
                          <input
                            type="time"
                            value={task.reminderTime || ''}
                            onChange={(e) =>
                              onSetReminder(task.id, e.target.value || null)
                            }
                            autoFocus
                            className="px-2 py-1 font-mono text-[12px] outline-none"
                            style={{
                              background: 'var(--bg)',
                              color: 'var(--text)',
                              border: '1px solid var(--amber)',
                              borderRadius: 3,
                            }}
                          />
                          <button
                            onClick={() => {
                              onSetReminder(task.id, null);
                              setEditingReminder(null);
                            }}
                            style={{ color: 'var(--text-faint)' }}
                            title="Убрать напоминание"
                          >
                            <X size={14} />
                          </button>
                          <button
                            onClick={() => setEditingReminder(null)}
                            className="px-2 py-1 text-[11px]"
                            style={{
                              color: 'var(--text-dim)',
                              border: '1px solid var(--line)',
                              borderRadius: 3,
                            }}
                            title="Готово"
                          >
                            ✓
                          </button>
                        </div>
                      ) : (
                        <button
                          onClick={() => setEditingReminder(task.id)}
                          className="flex items-center gap-1.5 px-2 py-1 transition-colors"
                          style={{
                            color: task.reminderTime
                              ? 'var(--amber)'
                              : 'var(--text-faint)',
                            border: `1px solid ${
                              task.reminderTime ? 'var(--amber)' : 'transparent'
                            }`,
                            borderRadius: 3,
                          }}
                          title={
                            task.reminderTime
                              ? `Напоминание в ${task.reminderTime}`
                              : 'Поставить напоминание'
                          }
                        >
                          <Clock size={14} />
                          {task.reminderTime && (
                            <span className="font-mono text-[11px]">
                              {task.reminderTime}
                            </span>
                          )}
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};