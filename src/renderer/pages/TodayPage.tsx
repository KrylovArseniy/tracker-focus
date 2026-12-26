import React, { useState } from 'react';
import {
  Plus,
  Check,
  Clock,
  RotateCcw,
  Maximize2,
  X,
  Play,
  Paperclip,
} from 'lucide-react';
import { PageHeader } from '../components/PageHeader';
import { TaskFiles } from '../components/Attachments';
import { FocusDial } from '../components/FocusDial';
import { ProjectFilter } from '../components/ProjectFilter';
import { PRIORITY_COLOR } from '../constants';
import type { Task, Project, TimerSettings } from '../types';

interface Props {
  tasks: Task[];
  projects: Project[];
  onAddTask: (name: string, filePaths: string[]) => Promise<void>;
  onToggleTask: (id: string) => void;
  onSetReminder: (id: string, time: string | null) => void;
  phase: 'work' | 'break';
  secondsLeft: number;
  isPaused: boolean;
  completedSessions: number;
  settings: TimerSettings;
  onStart: () => void;
  onPause: () => void;
  onReset: () => void;
  onDeleteTask: (id: string) => void;
  onToggleFullscreen: () => void;
  // для таймера с привязкой к задаче
  activeTaskId: string | null;
  onStartTask: (id: string) => void;
  onStopTask: () => void;
  allTasks: Task[];
}

export const TodayPage: React.FC<Props> = ({
  tasks,
  projects,
  onAddTask,
  onToggleTask,
  onSetReminder,
  phase,
  secondsLeft,
  isPaused,
  completedSessions,
  settings,
  onStart,
  onPause,
  onReset,
  onToggleFullscreen,
  onDeleteTask,
  activeTaskId, onStartTask, onStopTask, allTasks,
}) => {
  const [isAdding, setIsAdding] = useState(false);
  const [newTaskName, setNewTaskName] = useState('');
  const [submissionError, setSubmissionError] = useState<string | null>(null);
  const [projectFilter, setProjectFilter] = useState<string | null>(null);
  const [editingReminder, setEditingReminder] = useState<string | null>(null);
  const [newTaskFiles, setNewTaskFiles] = useState<string[]>([]);

  const visibleTasks = tasks.filter(
    (task) =>
      projectFilter === null ||
      (projectFilter === '__personal__'
        ? task.projectId === null
        : task.projectId === projectFilter)
  );

  const doneCount = visibleTasks.filter((t) => t.done).length;
  const totalSeconds =
    phase === 'work' ? settings.workMinutes * 60 : settings.breakMinutes * 60;

  const submit = async () => {
    if (!newTaskName.trim()) return;
    setSubmissionError(null);
    try {
      await onAddTask(newTaskName.trim(), newTaskFiles);
      setNewTaskName('');
      setNewTaskFiles([]);
      setIsAdding(false);
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      console.error('Не удалось создать задачу:', error);
      setSubmissionError(message);
    }
  };

  const projectColor = (id: string | null) =>
    projects.find((p) => p.id === id)?.color || 'var(--text-faint)';

  const projectName = (id: string | null) =>
    projects.find((p) => p.id === id)?.title || 'Личное';

  return (
    <div>
      <PageHeader
        centered = {true}
        title="Сегодня"
        subtitle={`Задач на сегодня: ${visibleTasks.length}, выполнено: ${doneCount}`}
        action={
          <button
            onClick={() => setIsAdding(true)}
            className="flex items-center gap-1.5 px-4 py-2.5 text-[13px] font-semibold"
            style={{ background: 'var(--amber)', color: '#16130a', borderRadius: 3 }}
          >
            <Plus size={15} /> Новая задача
          </button>
        }
      />

      <div
        className="flex items-center gap-8 px-8 py-7 mb-6"
        style={{
          background: 'var(--panel)',
          border: '1px solid var(--line)',
          borderRadius: 4,
        }}
      >
        <FocusDial secondsLeft={secondsLeft} totalSeconds={totalSeconds} phase={phase} />

        <div className="flex-1">
          <div className="text-[11px] mb-1.5" style={{ color: 'var(--text-faint)' }}>
  Фокус-сессия
</div>
<div className="flex items-center gap-2 mb-4">
  <span className="text-[13px]" style={{ color: 'var(--text-dim)' }}>
    {phase === 'work' ? 'Работа' : 'Перерыв'} · Сессия {completedSessions + 1}
  </span>

  {activeTaskId && (() => {
    const t = allTasks.find((x) => x.id === activeTaskId);
    if (!t) return null;
    return (
      <>
        <span className="text-[13px]" style={{ color: 'var(--text-dim)' }}>·</span>
        <span
          className="text-[13px] px-2 py-0.5"
          style={{
            color: 'var(--amber)',
            background: 'rgba(255,157,28,0.08)',
            border: '1px solid var(--amber)',
            borderRadius: 3,
          }}
        >
          {t.title}
        </span>
        <button
          onClick={onStopTask}
          title="Открепить задачу"
          className="flex items-center justify-center"
          style={{
            width: 18,
            height: 18,
            color: 'var(--text-faint)',
            border: '1px solid var(--line)',
            borderRadius: 3,
            background: 'transparent',
            cursor: 'pointer',
          }}
        >
          <X size={11} />
        </button>
      </>
    );
  })()}
</div>
          <div className="flex gap-3">
            {isPaused ? (
              <button
                onClick={onStart}
                className="px-6 py-2.5 text-[13px] font-semibold"
                style={{ background: 'var(--amber)', color: '#16130a', borderRadius: 3 }}
              >
                ▶ Старт
              </button>
            ) : (
              <button
                onClick={onPause}
                className="px-6 py-2.5 text-[13px] font-semibold"
                style={{
                  background: 'transparent',
                  color: 'var(--text)',
                  border: '1px solid var(--line)',
                  borderRadius: 3,
                }}
              >
                ⏸ Пауза
              </button>
            )}
            <button
              onClick={onReset}
              className="px-4 py-2.5 text-[13px] flex items-center gap-2"
              style={{
                background: 'transparent',
                color: 'var(--text-dim)',
                border: '1px solid var(--line)',
                borderRadius: 3,
              }}
            >
              <RotateCcw size={14} /> Сбросить
            </button>
            <button
              onClick={onToggleFullscreen}
              className="px-6 py-2.5 text-[13px] flex items-center gap-2"
              style={{
                background: 'transparent',
                color: 'var(--text-dim)',
                border: '1px solid var(--line)',
                borderRadius: 3,
              }}
            >
              <Maximize2 size={14} /> На весь экран
            </button>
          </div>
        </div>

        <div
          className="grid grid-cols-3 gap-6 border-l pl-8"
          style={{ borderColor: 'var(--line)' }}
        >
          <div>
            <div className="text-[11px] mb-1.5" style={{ color: 'var(--text-faint)' }}>
              Задач
            </div>
            <div className="font-mono text-[22px]">
              {doneCount}
              <span style={{ color: 'var(--text-faint)' }}>/{visibleTasks.length}</span>
            </div>
          </div>
          <div>
            <div className="text-[11px] mb-1.5" style={{ color: 'var(--text-faint)' }}>
              Сессий
            </div>
            <div className="font-mono text-[22px]" style={{ color: 'var(--amber)' }}>
              {completedSessions}
            </div>
          </div>
          <div>
            <div className="text-[11px] mb-1.5" style={{ color: 'var(--text-faint)' }}>
              Схема
            </div>
            <div className="font-mono text-[22px]" style={{ color: 'var(--teal)' }}>
              {settings.workMinutes}
              <span className="text-[13px]" style={{ color: 'var(--text-faint)' }}>
                {' '}
                мин
              </span>
            </div>
          </div>
        </div>
      </div>

      {isAdding && (
        <div
          className="mb-4 p-4 flex flex-wrap items-center gap-3"
          style={{
            background: 'var(--panel)',
            border: '1px solid var(--line)',
            borderRadius: 4,
          }}
        >
          {submissionError && (
            <div role="alert" className="basis-full text-[13px]" style={{ color: 'var(--red)' }}>
              Не удалось создать задачу: {submissionError}
            </div>
          )}
          <input
            type="text"
            value={newTaskName}
            onChange={(e) => {
              setNewTaskName(e.target.value);
              setSubmissionError(null);
            }}
            onKeyDown={(e) => e.key === 'Enter' && submit()}
            placeholder="Название личной задачи на сегодня..."
            autoFocus
            className="flex-1 bg-transparent outline-none text-[14px]"
            style={{ color: 'var(--text)' }}
          />
          <button
            type="button"
            onClick={async () => {
              const paths = await window.api.selectAttachments();
              setNewTaskFiles((current) => [...current, ...paths]);
            }}
            className="flex items-center gap-1.5 px-3 py-2 text-[12px]"
            style={{
              color: 'var(--text-dim)',
              border: '1px solid var(--line)',
              borderRadius: 3,
            }}
          >
            <Paperclip size={13} />
            Файлы{newTaskFiles.length ? ` (${newTaskFiles.length})` : ''}
          </button>
          <button
            onClick={submit}
            className="px-4 py-2 text-[13px] font-semibold"
            style={{ background: 'var(--amber)', color: '#16130a', borderRadius: 3 }}
          >
            Добавить
          </button>
          <button
            onClick={() => {
              setIsAdding(false);
              setNewTaskName('');
            }}
            className="px-4 py-2 text-[13px]"
            style={{ color: 'var(--text-dim)' }}
          >
            Отмена
          </button>
        </div>
      )}

      <div
        style={{
          background: 'var(--panel)',
          border: '1px solid var(--line)',
          borderRadius: 4,
        }}
      >
        <div
          className="px-6 py-4 border-b text-[13px] font-medium flex items-center justify-between"
          style={{ borderColor: 'var(--line)', color: 'var(--text-dim)' }}
        >
          <span>Задачи на сегодня</span>
          <ProjectFilter
            projects={projects}
            value={projectFilter}
            onChange={setProjectFilter}
          />
        </div>
        <div>
          {visibleTasks.length === 0 && (
            <div
              className="px-6 py-12 text-center text-[13px]"
              style={{ color: 'var(--text-faint)' }}
            >
              На сегодня задач нет. Добавь личную задачу или создай проект.
            </div>
          )}
          {visibleTasks.map((task) => (
            <div
              key={task.id}
              className="flex items-stretch border-b last:border-b-0"
              style={{ borderColor: 'var(--line-soft)' }}
            >
              <div
                className="shrink-0"
                style={{ width: 3, background: PRIORITY_COLOR[task.priority] }}
              />
              <div className="flex items-center justify-between flex-1 px-6 py-4">
                <div className="flex items-center gap-3.5">
                  <div
                    onClick={() => onToggleTask(task.id)}
                    className="flex items-center justify-center cursor-pointer"
                    style={{
                      width: 18,
                      height: 18,
                      border: '1.5px solid var(--text-faint)',
                      borderRadius: 3,
                      background: task.done ? 'var(--amber)' : 'transparent',
                      borderColor: task.done ? 'var(--amber)' : 'var(--text-faint)',
                    }}
                  >
                    {task.done && <Check size={12} color="#16130a" strokeWidth={3} />}
                  </div>
                  <span
                    className={`text-[14px] ${task.done ? 'line-through' : ''}`}
                    style={{ color: task.done ? 'var(--text-faint)' : 'var(--text)' }}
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
                <div className="flex items-center gap-5 text-[12px]">
                    <button
  onClick={() => onStartTask(task.id)}
  className="flex items-center gap-1.5 px-2 py-1 transition-colors"
  style={{
    color: activeTaskId === task.id ? 'var(--amber)' : 'var(--text-faint)',
    border: `1px solid ${activeTaskId === task.id ? 'var(--amber)' : 'transparent'}`,
    borderRadius: 3,
    background: 'transparent',
    cursor: 'pointer',
  }}
  title={activeTaskId === task.id ? 'Задача в работе' : 'Взять в работу'}
>
  <Play size={12} />
  {activeTaskId === task.id && (
    <span className="text-[11px]">в работе</span>
  )}
</button>
                  <span style={{ color: PRIORITY_COLOR[task.priority] }}>
                    {task.priority}
                  </span>
                  {editingReminder === task.id ? (
                    <div className="flex items-center gap-2">
                      <input
                        type="time"
                        value={task.reminderTime || ''}
                        onChange={(e) => onSetReminder(task.id, e.target.value || null)}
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
                        color: task.reminderTime ? 'var(--amber)' : 'var(--text-faint)',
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
                  <TaskFiles taskId={task.id} />
                  <button
                    onClick={() => onDeleteTask(task.id)}
                    className="transition-colors"
                    style={{ color: 'var(--text-faint)' }}
                    title="Удалить задачу"
                  >
                    <X size={14} />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};