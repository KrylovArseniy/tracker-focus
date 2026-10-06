import React, { useState, useEffect, useRef } from 'react';
import {
  Target,
  LayoutGrid,
  Calendar as CalendarIcon,
  BarChart3,
  Settings as SettingsIcon,
  ChevronLeft,
  ChevronRight,
  Flame,
  Clock,
  Plus,
  Check,
  LucideIcon,
  Maximize2,
  Minimize2,
  RotateCcw,
  X,
  Upload,
  Trash2,
} from 'lucide-react';

// ============================================================
// ТИПЫ
// ============================================================

type PageKey = 'today' | 'projects' | 'calendar' | 'statistics' | 'settings';

interface TimerSettings {
  workMinutes: number;
  breakMinutes: number;
  workSound: string;
  breakSound: string;
  notificationsEnabled: boolean;
  backgroundImage: string | null;
  backgroundDarkness: number;
}

interface NavItem {
  key: PageKey;
  label: string;
  icon: LucideIcon;
}

type Priority = 'Высокий' | 'Средний' | 'Низкий';

interface Task {
  id: string;
  name: string;
  priority: Priority;
  date: string;
  done: boolean;
  projectId: string | null;
  reminderTime: string | null;
  reminderFired: boolean;
}

interface Project {
  id: string;
  name: string;
  color: string;
}

// ============================================================
// УТИЛИТЫ
// ============================================================

const uid = () => Math.random().toString(36).slice(2, 10);

const todayStr = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

const formatDate = (d: Date) => {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

const MONTHS = ['Январь', 'Февраль', 'Март', 'Апрель', 'Май', 'Июнь', 'Июль', 'Август', 'Сентябрь', 'Октябрь', 'Ноябрь', 'Декабрь'];
const WEEKDAYS = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'];

const STORAGE_KEY = 'focus-timer-settings';

const loadSettings = (): TimerSettings | null => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
};

const saveSettings = (settings: TimerSettings) => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // Игнорируем ошибки переполнения localStorage
  }
};

// ============================================================
// КОНСТАНТЫ
// ============================================================

const NAV: NavItem[] = [
  { key: 'today', label: 'Сегодня', icon: Target },
  { key: 'projects', label: 'Проекты', icon: LayoutGrid },
  { key: 'calendar', label: 'Календарь', icon: CalendarIcon },
  { key: 'statistics', label: 'Статистика', icon: BarChart3 },
  { key: 'settings', label: 'Настройки', icon: SettingsIcon },
];

const PRIORITY_COLOR: Record<Priority, string> = {
  'Высокий': '#ff6b6b',
  'Средний': '#ff9d1c',
  'Низкий': '#4fc9be',
};

const PROJECT_COLORS = ['#ff9d1c', '#4fc9be', '#ff6b6b', '#a78bfa', '#f472b6', '#60a5fa'];

const DEFAULT_SETTINGS: TimerSettings = {
  workMinutes: 25,
  breakMinutes: 5,
  workSound: 'none',
  breakSound: 'none',
  notificationsEnabled: true,
  backgroundImage: null,
  backgroundDarkness: 50,
};

// ============================================================
// PROJECT FILTER
// ============================================================

const ProjectFilter: React.FC<{
  projects: Project[];
  value: string | null;
  onChange: (value: string | null) => void;
}> = ({ projects, value, onChange }) => (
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
        {p.name}
      </option>
    ))}
  </select>
);

// ============================================================
// SIDEBAR
// ============================================================

const Sidebar: React.FC<{
  page: PageKey;
  setPage: (page: PageKey) => void;
  collapsed: boolean;
  setCollapsed: (collapsed: boolean) => void;
  tasksToday: number;
}> = ({ page, setPage, collapsed, setCollapsed, tasksToday }) => {
  return (
    <div
      className="flex flex-col shrink-0 transition-all duration-300"
      style={{
        width: collapsed ? 64 : 232,
        background: 'rgba(26, 29, 35, 0.95)',
        backdropFilter: 'blur(12px)',
        borderRight: '1px solid var(--line)',
      }}
    >
      <div
        className="flex items-center border-b"
        style={{
          height: 64,
          paddingLeft: collapsed ? 0 : 20,
          paddingRight: 12,
          justifyContent: collapsed ? 'center' : 'space-between',
          borderColor: 'var(--line)',
        }}
      >
        <div className="flex items-center gap-2.5">
          <div
            className="flex items-center justify-center shrink-0"
            style={{ width: 26, height: 26, borderRadius: 3, border: '1.5px solid var(--amber)' }}
          >
            <div style={{ width: 8, height: 8, borderRadius: '50%', background: 'var(--amber)' }} />
          </div>
          {!collapsed && (
            <span className="text-[15px] font-semibold tracking-tight" style={{ color: 'var(--text)' }}>
              Фокус
            </span>
          )}
        </div>
        {!collapsed && (
          <button onClick={() => setCollapsed(true)} style={{ color: 'var(--text-faint)' }}>
            <ChevronLeft size={16} />
          </button>
        )}
      </div>

      {collapsed && (
        <button
          onClick={() => setCollapsed(false)}
          className="flex justify-center py-2 border-b"
          style={{ color: 'var(--text-faint)', borderColor: 'var(--line)' }}
        >
          <ChevronRight size={16} />
        </button>
      )}

      <nav className="flex-1 py-3">
        {NAV.map(({ key, label, icon: Icon }) => {
          const active = page === key;
          return (
            <button
              key={key}
              onClick={() => setPage(key)}
              className="w-full flex items-center gap-3 text-[13px] transition-colors"
              style={{
                padding: collapsed ? '11px 0' : '11px 18px',
                justifyContent: collapsed ? 'center' : 'flex-start',
                color: active ? 'var(--amber)' : 'var(--text-dim)',
                borderLeft: active ? '2px solid var(--amber)' : '2px solid transparent',
                background: active
                  ? 'linear-gradient(90deg, rgba(255,157,28,0.09), transparent)'
                  : 'transparent',
              }}
            >
              <Icon size={16} strokeWidth={1.75} />
              {!collapsed && <span>{label}</span>}
              {key === 'today' && tasksToday > 0 && !collapsed && (
                <span
                  className="ml-auto text-[10px] font-mono px-1.5 py-0.5"
                  style={{ background: 'var(--amber)', color: '#16130a', borderRadius: 3 }}
                >
                  {tasksToday}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      <div className="border-t px-4 py-4" style={{ borderColor: 'var(--line)' }}>
        {collapsed ? (
          <div className="flex flex-col items-center gap-3">
            <Flame size={14} color="var(--amber)" />
            <Clock size={14} color="var(--teal)" />
          </div>
        ) : (
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1.5 text-[11px]" style={{ color: 'var(--text-faint)' }}>
                <Flame size={12} color="var(--amber)" /> Стрик
              </span>
              <span className="font-mono text-[12px]" style={{ color: 'var(--amber)' }}>
                7 дней
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1.5 text-[11px]" style={{ color: 'var(--text-faint)' }}>
                <Clock size={12} color="var(--teal)" /> Сегодня
              </span>
              <span className="font-mono text-[12px]" style={{ color: 'var(--teal)' }}>
                {tasksToday} задач
              </span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

// ============================================================
// FOCUS DIAL
// ============================================================

const FocusDial: React.FC<{
  secondsLeft: number;
  totalSeconds: number;
  phase: 'work' | 'break';
}> = ({ secondsLeft, totalSeconds, phase }) => {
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
              x1="84" y1="10" x2="84" y2={major ? 16 : 14}
              stroke="var(--text-faint)"
              strokeWidth={major ? 1.2 : 0.8}
              opacity={major ? 0.5 : 0.25}
              transform={`rotate(${angle} 84 84)`}
            />
          );
        })}
        <circle
          cx="84" cy="84" r={r}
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

// ============================================================
// PAGE HEADER
// ============================================================

const PageHeader: React.FC<{
  title: string;
  subtitle: string;
  action?: React.ReactNode;
}> = ({ title, subtitle, action }) => (
  <div className="flex items-end justify-between mb-8">
    <div>
      <h1 className="text-[26px] font-semibold tracking-tight" style={{ color: 'var(--text)' }}>
        {title}
      </h1>
      <p className="text-[13px] mt-1" style={{ color: 'var(--text-dim)' }}>
        {subtitle}
      </p>
    </div>
    {action}
  </div>
);

// ============================================================
// TIMER SCREEN
// ============================================================

const TimerScreen: React.FC<{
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
}> = ({
  phase, secondsLeft, isPaused, completedSessions, settings,
  onPause, onStart, onReset, onClose, onToggleFullscreen,
}) => {
  const m = Math.floor(secondsLeft / 60);
  const s = secondsLeft % 60;
  const totalSeconds = phase === 'work' ? settings.workMinutes * 60 : settings.breakMinutes * 60;
  const progress = 1 - secondsLeft / totalSeconds;
  const phaseLabel = phase === 'work' ? 'Работа' : 'Перерыв';
  const phaseColor = phase === 'work' ? 'var(--amber)' : 'var(--teal)';

  return (
    <div className="flex-1 flex flex-col items-center justify-center" style={{ background: 'var(--bg)' }}>
      <div className="text-[13px] mb-2" style={{ color: 'var(--text-dim)' }}>
        Фокус-сессия
      </div>
      <div className="text-[14px] mb-8" style={{ color: phaseColor }}>
        {phaseLabel} · Сессия {completedSessions + 1}
      </div>
      <div className="font-mono text-[120px] leading-none" style={{ color: phaseColor }}>
        {String(m).padStart(2, '0')}:{String(s).padStart(2, '0')}
      </div>
      <div className="w-[400px] h-1 mt-8 mb-12" style={{ background: 'var(--line)', borderRadius: 2 }}>
        <div style={{
          width: `${progress * 100}%`, height: '100%', background: phaseColor,
          borderRadius: 2, transition: 'width 1s linear',
        }} />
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
            style={{ background: 'transparent', color: 'var(--text)', border: '1px solid var(--line)', borderRadius: 3 }}
          >
            Пауза
          </button>
        )}
        <button
          onClick={onReset}
          className="px-6 py-3 text-[14px] flex items-center gap-2"
          style={{ background: 'transparent', color: 'var(--text-dim)', border: '1px solid var(--line)', borderRadius: 3 }}
        >
          <RotateCcw size={16} /> Сбросить
        </button>
        <button
          onClick={onToggleFullscreen}
          className="px-6 py-3 text-[14px] flex items-center gap-2"
          style={{ background: 'transparent', color: 'var(--text-dim)', border: '1px solid var(--line)', borderRadius: 3 }}
        >
          <Minimize2 size={16} /> Свернуть
        </button>
        <button
          onClick={onClose}
          className="px-8 py-3 text-[14px]"
          style={{ background: 'transparent', color: 'var(--text-dim)', border: '1px solid var(--line)', borderRadius: 3 }}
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

// ============================================================
// TODAY PAGE
// ============================================================

const TodayPage: React.FC<{
  tasks: Task[];
  projects: Project[];
  onAddTask: (name: string) => void;
  onToggleTask: (id: string) => void;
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
}> = ({
  tasks, projects, onAddTask, onToggleTask,
  phase, secondsLeft, isPaused, completedSessions, settings,
  onStart, onPause, onReset, onToggleFullscreen, onDeleteTask
}) => {
  const [isAdding, setIsAdding] = useState(false);
  const [newTaskName, setNewTaskName] = useState('');
  const [projectFilter, setProjectFilter] = useState<string | null>(null);

  const visibleTasks = tasks.filter((task) =>
    projectFilter === null ||
    (projectFilter === '__personal__'
      ? task.projectId === null
      : task.projectId === projectFilter)
  );

  const doneCount = visibleTasks.filter((t) => t.done).length;
  const totalSeconds = phase === 'work' ? settings.workMinutes * 60 : settings.breakMinutes * 60;

  const submit = () => {
    if (!newTaskName.trim()) return;
    onAddTask(newTaskName.trim());
    setNewTaskName('');
    setIsAdding(false);
  };

  const projectColor = (id: string | null) =>
    projects.find((p) => p.id === id)?.color || 'var(--text-faint)';

  const projectName = (id: string | null) =>
    projects.find((p) => p.id === id)?.name || 'Личное';

  return (
    <div>
      <PageHeader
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
        style={{ background: 'var(--panel)', border: '1px solid var(--line)', borderRadius: 4 }}
      >
        <FocusDial secondsLeft={secondsLeft} totalSeconds={totalSeconds} phase={phase} />

        <div className="flex-1">
          <div className="text-[11px] mb-1.5" style={{ color: 'var(--text-faint)' }}>
            Фокус-сессия
          </div>
          <div className="text-[13px] mb-4" style={{ color: 'var(--text-dim)' }}>
            {phase === 'work' ? 'Работа' : 'Перерыв'} · Сессия {completedSessions + 1}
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
                style={{ background: 'transparent', color: 'var(--text)', border: '1px solid var(--line)', borderRadius: 3 }}
              >
                ⏸ Пауза
              </button>
            )}
            <button
              onClick={onReset}
              className="px-4 py-2.5 text-[13px] flex items-center gap-2"
              style={{ background: 'transparent', color: 'var(--text-dim)', border: '1px solid var(--line)', borderRadius: 3 }}
            >
              <RotateCcw size={14} /> Сбросить
            </button>
            <button
              onClick={onToggleFullscreen}
              className="px-6 py-2.5 text-[13px] flex items-center gap-2"
              style={{ background: 'transparent', color: 'var(--text-dim)', border: '1px solid var(--line)', borderRadius: 3 }}
            >
              <Maximize2 size={14} /> На весь экран
            </button>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-6 border-l pl-8" style={{ borderColor: 'var(--line)' }}>
          <div>
            <div className="text-[11px] mb-1.5" style={{ color: 'var(--text-faint)' }}>Задач</div>
            <div className="font-mono text-[22px]">
              {doneCount}<span style={{ color: 'var(--text-faint)' }}>/{visibleTasks.length}</span>
            </div>
          </div>
          <div>
            <div className="text-[11px] mb-1.5" style={{ color: 'var(--text-faint)' }}>Сессий</div>
            <div className="font-mono text-[22px]" style={{ color: 'var(--amber)' }}>{completedSessions}</div>
          </div>
          <div>
            <div className="text-[11px] mb-1.5" style={{ color: 'var(--text-faint)' }}>Схема</div>
            <div className="font-mono text-[22px]" style={{ color: 'var(--teal)' }}>
              {settings.workMinutes}
              <span className="text-[13px]" style={{ color: 'var(--text-faint)' }}> мин</span>
            </div>
          </div>
        </div>
      </div>

      {isAdding && (
        <div
          className="mb-4 p-4 flex items-center gap-3"
          style={{ background: 'var(--panel)', border: '1px solid var(--line)', borderRadius: 4 }}
        >
          <input
            type="text"
            value={newTaskName}
            onChange={(e) => setNewTaskName(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && submit()}
            placeholder="Название личной задачи на сегодня..."
            autoFocus
            className="flex-1 bg-transparent outline-none text-[14px]"
            style={{ color: 'var(--text)' }}
          />
          <button
            onClick={submit}
            className="px-4 py-2 text-[13px] font-semibold"
            style={{ background: 'var(--amber)', color: '#16130a', borderRadius: 3 }}
          >
            Добавить
          </button>
          <button
            onClick={() => { setIsAdding(false); setNewTaskName(''); }}
            className="px-4 py-2 text-[13px]"
            style={{ color: 'var(--text-dim)' }}
          >
            Отмена
          </button>
        </div>
      )}

      <div style={{ background: 'var(--panel)', border: '1px solid var(--line)', borderRadius: 4 }}>
        <div
          className="px-6 py-4 border-b text-[13px] font-medium flex items-center justify-between"
          style={{ borderColor: 'var(--line)', color: 'var(--text-dim)' }}
        >
          <span>Задачи на сегодня</span>
          <ProjectFilter projects={projects} value={projectFilter} onChange={setProjectFilter} />
        </div>
        <div>
          {visibleTasks.length === 0 && (
            <div className="px-6 py-12 text-center text-[13px]" style={{ color: 'var(--text-faint)' }}>
              На сегодня задач нет. Добавь личную задачу или создай проект.
            </div>
          )}
          {visibleTasks.map((task) => (
            <div
              key={task.id}
              className="flex items-stretch border-b last:border-b-0"
              style={{ borderColor: 'var(--line-soft)' }}
            >
              <div className="shrink-0" style={{ width: 3, background: PRIORITY_COLOR[task.priority] }} />
              <div className="flex items-center justify-between flex-1 px-6 py-4">
                <div className="flex items-center gap-3.5">
                  <div
                    onClick={() => onToggleTask(task.id)}
                    className="flex items-center justify-center cursor-pointer"
                    style={{
                      width: 18, height: 18,
                      border: '1.5px solid var(--text-faint)', borderRadius: 3,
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
                    {task.name}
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
                  {task.reminderTime && (
                    <span
                      className="flex items-center gap-1 font-mono text-[11px]"
                      style={{ color: 'var(--amber)' }}
                    >
                      <Clock size={11} /> {task.reminderTime}
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-5 text-[12px]">
                  <span style={{ color: PRIORITY_COLOR[task.priority] }}>{task.priority}</span>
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

// ============================================================
// PROJECTS PAGE
// ============================================================

const ProjectsPage: React.FC<{
  projects: Project[];
  tasks: Task[];
  onAddProject: (name: string) => void;
  onAddTask: (projectId: string, name: string, priority: Priority, date: string) => void;
  onToggleTask: (id: string) => void;
  onDeleteTask: (id: string) => void;
  onDeleteProject: (id: string) => void;
}> = ({ projects, tasks, onAddProject, onAddTask, onToggleTask, onDeleteTask, onDeleteProject }) => {
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(null);
  const [isAddingProject, setIsAddingProject] = useState(false);
  const [newProjectName, setNewProjectName] = useState('');

  const [isAddingTask, setIsAddingTask] = useState(false);
  const [newTaskName, setNewTaskName] = useState('');
  const [newTaskPriority, setNewTaskPriority] = useState<Priority>('Средний');
  const [newTaskDate, setNewTaskDate] = useState(todayStr());

  const submitProject = () => {
    if (!newProjectName.trim()) return;
    onAddProject(newProjectName.trim());
    setNewProjectName('');
    setIsAddingProject(false);
  };

  const submitTask = () => {
    if (!selectedProjectId || !newTaskName.trim()) return;
    onAddTask(selectedProjectId, newTaskName.trim(), newTaskPriority, newTaskDate);
    setNewTaskName('');
    setNewTaskPriority('Средний');
    setNewTaskDate(todayStr());
    setIsAddingTask(false);
  };

  if (selectedProjectId) {
    const project = projects.find((p) => p.id === selectedProjectId);
    if (!project) { setSelectedProjectId(null); return null; }
    const projectTasks = tasks.filter((t) => t.projectId === project.id);

    return (
      <div>
        <PageHeader
          title={project.name}
          subtitle={`Задач в проекте: ${projectTasks.length}, выполнено: ${projectTasks.filter((t) => t.done).length}`}
          action={
            <div className="flex gap-3">
              <button
                onClick={() => setSelectedProjectId(null)}
                className="px-4 py-2.5 text-[13px]"
                style={{ background: 'transparent', color: 'var(--text-dim)', border: '1px solid var(--line)', borderRadius: 3 }}
              >
                ← К проектам
              </button>
              <button
                onClick={() => setIsAddingTask(true)}
                className="flex items-center gap-1.5 px-4 py-2.5 text-[13px] font-semibold"
                style={{ background: 'var(--amber)', color: '#16130a', borderRadius: 3 }}
              >
                <Plus size={15} /> Задача
              </button>
            </div>
          }
        />

        {isAddingTask && (
          <div
            className="mb-4 p-4"
            style={{ background: 'var(--panel)', border: '1px solid var(--line)', borderRadius: 4 }}
          >
            <div className="flex flex-col gap-3">
              <input
                type="text"
                value={newTaskName}
                onChange={(e) => setNewTaskName(e.target.value)}
                placeholder="Название задачи..."
                autoFocus
                className="w-full bg-transparent outline-none text-[14px] pb-2 border-b"
                style={{ color: 'var(--text)', borderColor: 'var(--line)' }}
              />
              <div className="flex items-center gap-3 flex-wrap">
                <div className="flex items-center gap-2">
                  <span className="text-[12px]" style={{ color: 'var(--text-faint)' }}>Приоритет:</span>
                  <select
                    value={newTaskPriority}
                    onChange={(e) => setNewTaskPriority(e.target.value as Priority)}
                    className="px-2 py-1 text-[12px] outline-none"
                    style={{ background: 'var(--bg)', color: 'var(--text)', border: '1px solid var(--line)', borderRadius: 3 }}
                  >
                    <option value="Высокий">Высокий</option>
                    <option value="Средний">Средний</option>
                    <option value="Низкий">Низкий</option>
                  </select>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-[12px]" style={{ color: 'var(--text-faint)' }}>Дата:</span>
                  <input
                    type="date"
                    value={newTaskDate}
                    onChange={(e) => setNewTaskDate(e.target.value)}
                    className="px-2 py-1 font-mono text-[12px]"
                    style={{ background: 'var(--bg)', color: 'var(--text)', border: '1px solid var(--line)', borderRadius: 3 }}
                  />
                </div>
              </div>
              <div className="flex gap-3">
                <button
                  onClick={submitTask}
                  className="px-4 py-2 text-[13px] font-semibold"
                  style={{ background: 'var(--amber)', color: '#16130a', borderRadius: 3 }}
                >
                  Добавить
                </button>
                <button
                  onClick={() => { setIsAddingTask(false); setNewTaskName(''); }}
                  className="px-4 py-2 text-[13px]"
                  style={{ color: 'var(--text-dim)' }}
                >
                  Отмена
                </button>
              </div>
            </div>
          </div>
        )}

        <div style={{ background: 'var(--panel)', border: '1px solid var(--line)', borderRadius: 4 }}>
          <div
            className="px-6 py-4 border-b text-[13px] font-medium"
            style={{ borderColor: 'var(--line)', color: 'var(--text-dim)' }}
          >
            Задачи проекта
          </div>
          {projectTasks.length === 0 && (
            <div className="px-6 py-12 text-center text-[13px]" style={{ color: 'var(--text-faint)' }}>
              В проекте пока нет задач
            </div>
          )}
          {projectTasks.map((task) => (
            <div
              key={task.id}
              className="flex items-stretch border-b last:border-b-0"
              style={{ borderColor: 'var(--line-soft)' }}
            >
              <div className="shrink-0" style={{ width: 3, background: PRIORITY_COLOR[task.priority] }} />
              <div className="flex items-center justify-between flex-1 px-6 py-4">
                <div className="flex items-center gap-3.5">
                  <div
                    onClick={() => onToggleTask(task.id)}
                    className="flex items-center justify-center cursor-pointer"
                    style={{
                      width: 18, height: 18,
                      border: '1.5px solid var(--text-faint)', borderRadius: 3,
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
                    {task.name}
                  </span>
                  <span className="text-[11px] font-mono" style={{ color: 'var(--text-faint)' }}>
                    📅 {task.date}
                  </span>
                  {task.reminderTime && (
                    <span className="flex items-center gap-1 font-mono text-[11px]" style={{ color: 'var(--amber)' }}>
                      <Clock size={11} /> {task.reminderTime}
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-4 text-[12px]">
                  <span style={{ color: PRIORITY_COLOR[task.priority] }}>{task.priority}</span>
                  <button
                    onClick={() => onDeleteTask(task.id)}
                    className="transition-colors"
                    style={{ color: 'var(--text-faint)' }}
                  >
                    <X size={14} />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div>
      <PageHeader
        title="Проекты"
        subtitle={`${projects.length} проектов · ${tasks.filter((t) => t.projectId).length} задач`}
        action={
          <button
            onClick={() => setIsAddingProject(true)}
            className="flex items-center gap-1.5 px-4 py-2.5 text-[13px] font-semibold"
            style={{ background: 'var(--amber)', color: '#16130a', borderRadius: 3 }}
          >
            <Plus size={15} /> Новый проект
          </button>
        }
      />

      {isAddingProject && (
        <div
          className="mb-4 p-4 flex items-center gap-3"
          style={{ background: 'var(--panel)', border: '1px solid var(--line)', borderRadius: 4 }}
        >
          <input
            type="text"
            value={newProjectName}
            onChange={(e) => setNewProjectName(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && submitProject()}
            placeholder="Название проекта..."
            autoFocus
            className="flex-1 bg-transparent outline-none text-[14px]"
            style={{ color: 'var(--text)' }}
          />
          <button
            onClick={submitProject}
            className="px-4 py-2 text-[13px] font-semibold"
            style={{ background: 'var(--amber)', color: '#16130a', borderRadius: 3 }}
          >
            Создать
          </button>
          <button
            onClick={() => { setIsAddingProject(false); setNewProjectName(''); }}
            className="px-4 py-2 text-[13px]"
            style={{ color: 'var(--text-dim)' }}
          >
            Отмена
          </button>
        </div>
      )}

      {projects.length === 0 && (
        <div
          className="p-12 text-center text-[13px]"
          style={{ background: 'var(--panel)', border: '1px solid var(--line)', borderRadius: 4, color: 'var(--text-faint)' }}
        >
          Проектов пока нет. Создай первый!
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {projects.map((p) => {
          const projectTasks = tasks.filter((t) => t.projectId === p.id);
          const doneCount = projectTasks.filter((t) => t.done).length;
          const pct = projectTasks.length === 0 ? 0 : Math.round((doneCount / projectTasks.length) * 100);
          return (
            <div
              key={p.id}
              className="p-6 cursor-pointer transition-colors"
              style={{ background: 'var(--panel)', border: '1px solid var(--line)', borderRadius: 4 }}
              onClick={() => setSelectedProjectId(p.id)}
            >
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-3">
                  <div style={{ width: 12, height: 12, borderRadius: 3, background: p.color }} />
                  <h3 className="text-[15px] font-medium" style={{ color: 'var(--text)' }}>
                    {p.name}
                  </h3>
                </div>
                <div className="flex items-center gap-3">
                  <span className="font-mono text-[12px]" style={{ color: 'var(--text-faint)' }}>
                    {doneCount}/{projectTasks.length}
                  </span>
                  <button
                    onClick={(e) => { e.stopPropagation(); onDeleteProject(p.id); }}
                    style={{ color: 'var(--text-faint)' }}
                  >
                    <X size={14} />
                  </button>
                </div>
              </div>
              <div style={{ height: 3, background: 'var(--line)', borderRadius: 2 }}>
                <div style={{ width: `${pct}%`, height: '100%', background: p.color, borderRadius: 2 }} />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

// ============================================================
// CALENDAR PAGE
// ============================================================

const CalendarPage: React.FC<{
  tasks: Task[];
  projects: Project[];
  onToggleTask: (id: string) => void;
  onSetReminder: (id: string, time: string | null) => void;
}> = ({ tasks, projects, onToggleTask, onSetReminder }) => {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [projectFilter, setProjectFilter] = useState<string | null>(null);
  const [selectedDay, setSelectedDay] = useState<string | null>(null);
  const [editingReminder, setEditingReminder] = useState<string | null>(null);

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();

  const firstDayOfMonth = new Date(year, month, 1);
  const lastDayOfMonth = new Date(year, month + 1, 0);
  const daysInMonth = lastDayOfMonth.getDate();

  const visibleTasks = tasks.filter((task) =>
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
    projects.find((p) => p.id === id)?.name || 'Личное';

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
            <ProjectFilter projects={projects} value={projectFilter} onChange={setProjectFilter} />
            <div className="flex items-center gap-1 ml-2">
              <button
                onClick={prevMonth}
                className="px-3 py-2 flex items-center"
                style={{ background: 'transparent', color: 'var(--text-dim)', border: '1px solid var(--line)', borderRadius: 3 }}
              >
                <ChevronLeft size={16} />
              </button>
              <button
                onClick={goToday}
                className="px-4 py-2 text-[13px]"
                style={{ background: 'transparent', color: 'var(--text-dim)', border: '1px solid var(--line)', borderRadius: 3 }}
              >
                Сегодня
              </button>
              <button
                onClick={nextMonth}
                className="px-3 py-2 flex items-center"
                style={{ background: 'transparent', color: 'var(--text-dim)', border: '1px solid var(--line)', borderRadius: 3 }}
              >
                <ChevronRight size={16} />
              </button>
            </div>
          </div>
        }
      />

      <div className="mb-4 text-center text-[18px] font-semibold" style={{ color: 'var(--text)' }}>
        {MONTHS[month]} {year}
      </div>

      <div style={{ background: 'var(--panel)', border: '1px solid var(--line)', borderRadius: 4, overflow: 'hidden' }}>
        <div className="grid grid-cols-7" style={{ borderBottom: '1px solid var(--line)' }}>
          {WEEKDAYS.map((wd) => (
            <div key={wd} className="py-3 text-center text-[11px] font-medium" style={{ color: 'var(--text-faint)' }}>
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
                    borderRight: (idx + 1) % 7 === 0 ? 'none' : '1px solid var(--line-soft)',
                    borderBottom: idx >= cells.length - 7 ? 'none' : '1px solid var(--line-soft)',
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
                  borderRight: (idx + 1) % 7 === 0 ? 'none' : '1px solid var(--line-soft)',
                  borderBottom: idx >= cells.length - 7 ? 'none' : '1px solid var(--line-soft)',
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
                    <span className="text-[10px] font-mono" style={{ color: 'var(--text-faint)' }}>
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
                      title={`${t.name} · ${projectName(t.projectId)}`}
                    >
                      <span
                        style={{
                          width: 6, height: 6, borderRadius: '50%',
                          background: projectColor(t.projectId), flexShrink: 0,
                        }}
                      />
                      <span className="truncate">{t.name}</span>
                      {t.reminderTime && (
                        <Clock size={9} style={{ marginLeft: 'auto', flexShrink: 0, color: 'var(--amber)' }} />
                      )}
                    </div>
                  ))}
                  {dayTasks.length > 3 && (
                    <div className="text-[10px] px-1.5" style={{ color: 'var(--text-faint)' }}>
                      +{dayTasks.length - 3} ещё
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* МОДАЛКА ДНЯ */}
      {selectedDay && (
        <div
          className="fixed inset-0 flex items-center justify-center z-50"
          style={{ background: 'rgba(0,0,0,0.6)' }}
          onClick={() => { setSelectedDay(null); setEditingReminder(null); }}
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
                <div className="text-[16px] font-semibold" style={{ color: 'var(--text)' }}>
                  {selectedDay}
                </div>
                <div className="text-[12px] mt-0.5" style={{ color: 'var(--text-faint)' }}>
                  Задач: {selectedDayTasks.length}
                </div>
              </div>
              <button
                onClick={() => { setSelectedDay(null); setEditingReminder(null); }}
                style={{ color: 'var(--text-faint)' }}
              >
                <X size={18} />
              </button>
            </div>

            <div>
              {selectedDayTasks.length === 0 && (
                <div className="px-6 py-12 text-center text-[13px]" style={{ color: 'var(--text-faint)' }}>
                  На этот день задач нет
                </div>
              )}
              {selectedDayTasks.map((task) => (
                <div
                  key={task.id}
                  className="flex items-stretch border-b last:border-b-0"
                  style={{ borderColor: 'var(--line-soft)' }}
                >
                  <div className="shrink-0" style={{ width: 3, background: PRIORITY_COLOR[task.priority] }} />
                  <div className="flex items-center justify-between flex-1 px-5 py-3">
                    <div className="flex items-center gap-3">
                      <div
                        onClick={() => onToggleTask(task.id)}
                        className="flex items-center justify-center cursor-pointer"
                        style={{
                          width: 18, height: 18,
                          border: '1.5px solid var(--text-faint)', borderRadius: 3,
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
                        {task.name}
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
                            border: `1px solid ${task.reminderTime ? 'var(--amber)' : 'transparent'}`,
                            borderRadius: 3,
                          }}
                          title={task.reminderTime ? `Напоминание в ${task.reminderTime}` : 'Поставить напоминание'}
                        >
                          <Clock size={14} />
                          {task.reminderTime && (
                            <span className="font-mono text-[11px]">{task.reminderTime}</span>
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

// ============================================================
// STATISTICS PAGE
// ============================================================

const StatisticsPage: React.FC = () => {
  const days = [
    { d: 'Пн', v: 180 }, { d: 'Вт', v: 240 }, { d: 'Ср', v: 90 },
    { d: 'Чт', v: 210 }, { d: 'Пт', v: 270 }, { d: 'Сб', v: 60 }, { d: 'Вс', v: 30 },
  ];
  const max = Math.max(...days.map((d) => d.v));
  const categories = [
    { name: 'Разработка', pct: 48, color: 'var(--amber)' },
    { name: 'Дизайн', pct: 27, color: 'var(--teal)' },
    { name: 'Встречи', pct: 15, color: 'var(--red)' },
    { name: 'Другое', pct: 10, color: 'var(--text-faint)' },
  ];

  return (
    <div>
      <PageHeader title="Статистика" subtitle="Неделя с 1 по 7 сентября — 1080 минут фокуса" />
      <div className="grid grid-cols-1 md:grid-cols-5 gap-6">
        <div className="md:col-span-3 p-7" style={{ background: 'var(--panel)', border: '1px solid var(--line)', borderRadius: 4 }}>
          <div className="text-[13px] mb-6" style={{ color: 'var(--text-dim)' }}>Фокус по дням, минут</div>
          <div className="flex items-end gap-4" style={{ height: 160 }}>
            {days.map((d, i) => (
              <div key={i} className="flex-1 flex flex-col items-center gap-2">
                <span className="font-mono text-[11px]" style={{ color: 'var(--text-faint)' }}>{d.v}</span>
                <div className="w-full" style={{
                  height: `${(d.v / max) * 110}px`,
                  background: d.d === 'Пт' ? 'var(--amber)' : 'var(--line)',
                  borderRadius: '2px 2px 0 0',
                }} />
                <span className="text-[11px]" style={{ color: 'var(--text-faint)' }}>{d.d}</span>
              </div>
            ))}
          </div>
        </div>
        <div className="md:col-span-2 p-7" style={{ background: 'var(--panel)', border: '1px solid var(--line)', borderRadius: 4 }}>
          <div className="text-[13px] mb-6" style={{ color: 'var(--text-dim)' }}>По категориям</div>
          <div className="space-y-4">
            {categories.map((c, i) => (
              <div key={i}>
                <div className="flex justify-between text-[12px] mb-1.5">
                  <span style={{ color: 'var(--text-dim)' }}>{c.name}</span>
                  <span className="font-mono">{c.pct}%</span>
                </div>
                <div style={{ height: 3, background: 'var(--line)', borderRadius: 2 }}>
                  <div style={{ width: `${c.pct}%`, height: '100%', background: c.color, borderRadius: 2 }} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

// ============================================================
// SETTINGS PAGE
// ============================================================

const SettingsRow: React.FC<{ label: string; hint?: string; control: React.ReactNode }> = ({ label, hint, control }) => (
  <div className="flex items-center justify-between px-6 py-5 border-b last:border-b-0" style={{ borderColor: 'var(--line-soft)' }}>
    <div>
      <div className="text-[14px]" style={{ color: 'var(--text)' }}>{label}</div>
      {hint && <div className="text-[12px] mt-0.5" style={{ color: 'var(--text-faint)' }}>{hint}</div>}
    </div>
    {control}
  </div>
);

const Toggle: React.FC<{ on: boolean }> = ({ on }) => (
  <div style={{
    width: 36, height: 20, borderRadius: 10,
    background: on ? 'var(--amber)' : 'var(--line)',
    position: 'relative', transition: 'background 0.15s ease', cursor: 'pointer',
  }}>
    <div style={{
      width: 14, height: 14, borderRadius: '50%',
      background: on ? '#16130a' : 'var(--text-dim)',
      position: 'absolute', top: 3, left: on ? 19 : 3, transition: 'left 0.15s ease',
    }} />
  </div>
);

const SettingsPage: React.FC<{
  timerSettings: TimerSettings;
  setTimerSettings: (s: TimerSettings) => void;
  playSound: (name: string) => void;
}> = ({ timerSettings, setTimerSettings, playSound }) => {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const presets = [
    { label: 'Классический', work: 25, break: 5 },
    { label: '52/17', work: 52, break: 17 },
    { label: '90/20', work: 90, break: 20 },
  ];

  const sounds = [
    { value: 'none', label: 'Без звука' },
    { value: 'bell', label: 'Колокольчик' },
    { value: 'chime', label: 'Цифровой' },
    { value: 'beep', label: 'Писк' },
  ];

  const handleBackgroundUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 3 * 1024 * 1024) {
      alert('Файл слишком большой. Максимум 3 МБ.');
      e.target.value = '';
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      setTimerSettings({ ...timerSettings, backgroundImage: reader.result as string });
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  return (
    <div>
      <PageHeader title="Настройки" subtitle="Персонализируй приложение под себя" />

      {/* ВНЕШНИЙ ВИД */}
      <div className="mb-6" style={{ background: 'var(--panel)', border: '1px solid var(--line)', borderRadius: 4 }}>
        <div className="px-6 py-3 border-b text-[12px]" style={{ borderColor: 'var(--line)', color: 'var(--text-faint)' }}>
          Внешний вид
        </div>

        <SettingsRow
          label="Фоновое изображение"
          hint="Картинка до 3 МБ. Форматы: JPG, PNG, WebP"
          control={
            <div className="flex items-center gap-2">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleBackgroundUpload}
                style={{ display: 'none' }}
              />
              <button
                onClick={() => fileInputRef.current?.click()}
                className="flex items-center gap-1.5 px-3 py-1.5 text-[12px]"
                style={{
                  background: 'transparent',
                  color: 'var(--text-dim)',
                  border: '1px solid var(--line)',
                  borderRadius: 3,
                }}
              >
                <Upload size={13} /> Загрузить
              </button>
              {timerSettings.backgroundImage && (
                <button
                  onClick={() => setTimerSettings({ ...timerSettings, backgroundImage: null })}
                  className="flex items-center gap-1.5 px-3 py-1.5 text-[12px]"
                  style={{
                    background: 'transparent',
                    color: 'var(--red)',
                    border: '1px solid var(--line)',
                    borderRadius: 3,
                  }}
                  title="Удалить фон"
                >
                  <Trash2 size={13} />
                </button>
              )}
            </div>
          }
        />

        {timerSettings.backgroundImage && (
          <div className="px-6 py-5 border-b" style={{ borderColor: 'var(--line-soft)' }}>
            <div className="flex items-center justify-between mb-3">
              <span className="text-[14px]" style={{ color: 'var(--text)' }}>Затемнение</span>
              <span className="font-mono text-[13px]" style={{ color: 'var(--amber)' }}>
                {timerSettings.backgroundDarkness}%
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={90}
              step={5}
              value={timerSettings.backgroundDarkness}
              onChange={(e) =>
                setTimerSettings({ ...timerSettings, backgroundDarkness: Number(e.target.value) })
              }
              className="w-full cursor-pointer"
              style={{ accentColor: '#ff9d1c' }}
            />
            <div className="text-[11px] mt-2" style={{ color: 'var(--text-faint)' }}>
              Чем выше, тем темнее — текст лучше читается поверх картинки
            </div>
          </div>
        )}
      </div>

      {/* СХЕМА РАБОТЫ */}
      <div className="mb-6" style={{ background: 'var(--panel)', border: '1px solid var(--line)', borderRadius: 4 }}>
        <div className="px-6 py-3 border-b text-[12px]" style={{ borderColor: 'var(--line)', color: 'var(--text-faint)' }}>
          Схема работы
        </div>
        {presets.map((preset) => {
          const active = timerSettings.workMinutes === preset.work && timerSettings.breakMinutes === preset.break;
          return (
            <SettingsRow
              key={preset.label}
              label={preset.label}
              hint={`${preset.work} мин работы / ${preset.break} мин отдыха`}
              control={
                <button
                  onClick={() => setTimerSettings({ ...timerSettings, workMinutes: preset.work, breakMinutes: preset.break })}
                  className="px-4 py-1.5 text-[12px]"
                  style={{
                    background: active ? 'var(--amber)' : 'transparent',
                    color: active ? '#16130a' : 'var(--text-dim)',
                    border: `1px solid ${active ? 'var(--amber)' : 'var(--line)'}`,
                    borderRadius: 3,
                  }}
                >
                  {active ? 'Выбрано' : 'Выбрать'}
                </button>
              }
            />
          );
        })}
        <div className="flex items-center justify-between px-6 py-5" style={{ borderTop: '1px solid var(--line-soft)' }}>
          <div>
            <div className="text-[14px]" style={{ color: 'var(--text)' }}>Своя схема</div>
            <div className="text-[12px] mt-0.5" style={{ color: 'var(--text-faint)' }}>Настрой под себя</div>
          </div>
          <div className="flex items-center gap-2">
            <input
              type="number" min={1} max={120} value={timerSettings.workMinutes}
              onChange={(e) => setTimerSettings({ ...timerSettings, workMinutes: Math.max(1, Number(e.target.value)) })}
              className="w-16 px-2 py-1 text-center font-mono text-[13px]"
              style={{ background: 'var(--bg)', border: '1px solid var(--line)', borderRadius: 3, color: 'var(--text)' }}
            />
            <span className="text-[12px]" style={{ color: 'var(--text-faint)' }}>/</span>
            <input
              type="number" min={1} max={60} value={timerSettings.breakMinutes}
              onChange={(e) => setTimerSettings({ ...timerSettings, breakMinutes: Math.max(1, Number(e.target.value)) })}
              className="w-16 px-2 py-1 text-center font-mono text-[13px]"
              style={{ background: 'var(--bg)', border: '1px solid var(--line)', borderRadius: 3, color: 'var(--text)' }}
            />
          </div>
        </div>
      </div>

      {/* ЗВУКИ */}
      <div className="mb-6" style={{ background: 'var(--panel)', border: '1px solid var(--line)', borderRadius: 4 }}>
        <div className="px-6 py-3 border-b text-[12px]" style={{ borderColor: 'var(--line)', color: 'var(--text-faint)' }}>
          Звуки
        </div>

        <SettingsRow
          label="Начало работы"
          hint="Играет, когда перерыв закончился"
          control={
            <div className="flex items-center gap-2">
              <select
                value={timerSettings.workSound}
                onChange={(e) => setTimerSettings({ ...timerSettings, workSound: e.target.value })}
                className="px-3 py-1.5 text-[12px] outline-none cursor-pointer"
                style={{
                  background: 'var(--bg)',
                  color: 'var(--text)',
                  border: '1px solid var(--line)',
                  borderRadius: 3,
                  fontFamily: 'inherit',
                }}
              >
                {sounds.map((s) => (
                  <option key={s.value} value={s.value}>{s.label}</option>
                ))}
              </select>
              <button
                onClick={() => playSound(timerSettings.workSound)}
                className="px-3 py-1.5 text-[12px]"
                style={{
                  background: 'transparent',
                  color: 'var(--text-dim)',
                  border: '1px solid var(--line)',
                  borderRadius: 3,
                }}
                title="Прослушать"
              >
                ▶
              </button>
            </div>
          }
        />

        <SettingsRow
          label="Начало перерыва"
          hint="Играет, когда работа закончилась"
          control={
            <div className="flex items-center gap-2">
              <select
                value={timerSettings.breakSound}
                onChange={(e) => setTimerSettings({ ...timerSettings, breakSound: e.target.value })}
                className="px-3 py-1.5 text-[12px] outline-none cursor-pointer"
                style={{
                  background: 'var(--bg)',
                  color: 'var(--text)',
                  border: '1px solid var(--line)',
                  borderRadius: 3,
                  fontFamily: 'inherit',
                }}
              >
                {sounds.map((s) => (
                  <option key={s.value} value={s.value}>{s.label}</option>
                ))}
              </select>
              <button
                onClick={() => playSound(timerSettings.breakSound)}
                className="px-3 py-1.5 text-[12px]"
                style={{
                  background: 'transparent',
                  color: 'var(--text-dim)',
                  border: '1px solid var(--line)',
                  borderRadius: 3,
                }}
                title="Прослушать"
              >
                ▶
              </button>
            </div>
          }
        />
      </div>

      {/* УВЕДОМЛЕНИЯ */}
      <div style={{ background: 'var(--panel)', border: '1px solid var(--line)', borderRadius: 4 }}>
        <div className="px-6 py-3 border-b text-[12px]" style={{ borderColor: 'var(--line)', color: 'var(--text-faint)' }}>
          Уведомления
        </div>

        <SettingsRow
          label="Системные уведомления Windows"
          hint="Всплывающие окна при завершении сессии и напоминаниях"
          control={
            <button
              onClick={() =>
                setTimerSettings({
                  ...timerSettings,
                  notificationsEnabled: !timerSettings.notificationsEnabled,
                })
              }
              style={{ background: 'transparent', border: 'none', cursor: 'pointer', padding: 0 }}
            >
              <Toggle on={timerSettings.notificationsEnabled} />
            </button>
          }
        />

        <SettingsRow label="Напоминать о приоритетных задачах" control={<Toggle on={true} />} />
        <SettingsRow label="Еженедельный отчёт" hint="Каждое воскресенье в 19:00" control={<Toggle on={false} />} />
      </div>
    </div>
  );
};

// ============================================================
// APP
// ============================================================

const App: React.FC = () => {
  const [page, setPage] = useState<PageKey>('today');
  const [collapsed, setCollapsed] = useState<boolean>(false);

  const [timerSettings, setTimerSettings] = useState<TimerSettings>(() => {
    return loadSettings() || DEFAULT_SETTINGS;
  });

  // Сохраняем настройки в localStorage при каждом изменении
  useEffect(() => {
    saveSettings(timerSettings);
  }, [timerSettings]);

const [projects, setProjects] = useState<Project[]>([]);
const [tasks, setTasks] = useState<Task[]>([]);

useEffect(() => {
  (async () => {
    const loadedProjects = await window.api.getProjects();
    const loadedTasks = await window.api.getTasks();
    setProjects(loadedProjects);
    setTasks(loadedTasks);
  })();
}, []);

  const addTask = async (projectId: string | null, name: string, priority: Priority, date: string) => {
  const newTask: Task = {
    id: uid(),
    name,
    priority,
    date,
    done: false,
    projectId,
    reminderTime: null,
    reminderFired: false,
  };
  await window.api.addTask(newTask);
  setTasks((prev) => [...prev, newTask]);
};

  const addPersonalTaskToday = (name: string) => {
    addTask(null, name, 'Средний', todayStr());
  };

  const toggleTask = async (id: string) => {
  const task = tasks.find((t) => t.id === id);
  if (!task) return;
  const newDone = !task.done;
  await window.api.toggleTask(id, newDone);
  setTasks((prev) => prev.map((t) => (t.id === id ? { ...t, done: newDone } : t)));
};

  const deleteTask = async (id: string) => {
  await window.api.deleteTask(id);
  setTasks((prev) => prev.filter((t) => t.id !== id));
};

  const setReminder = async (id: string, time: string | null) => {
  await window.api.setReminder(id, time, false);
  setTasks((prev) =>
    prev.map((t) =>
      t.id === id ? { ...t, reminderTime: time, reminderFired: false } : t
    )
  );
};

  const addProject = async (name: string) => {
  const color = PROJECT_COLORS[projects.length % PROJECT_COLORS.length];
  const newProject: Project = { id: uid(), name, color };
  await window.api.addProject(newProject);
  setProjects((prev) => [...prev, newProject]);
};

  const deleteProject = async (id: string) => {
  await window.api.deleteProject(id);
  setProjects((prev) => prev.filter((p) => p.id !== id));
  setTasks((prev) => prev.filter((t) => t.projectId !== id));
};

  const [phase, setPhase] = useState<'work' | 'break'>('work');
  const [secondsLeft, setSecondsLeft] = useState(timerSettings.workMinutes * 60);
  const [isPaused, setIsPaused] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [completedSessions, setCompletedSessions] = useState(0);

  useEffect(() => {
    if (isPaused) return;
    const interval = setInterval(() => {
      setSecondsLeft((prev) => Math.max(prev - 1, 0));
    }, 1000);
    return () => clearInterval(interval);
  }, [isPaused]);

  const playSound = (soundName: string) => {
    if (soundName === 'none') return;
    const audio = new Audio(`./sounds/${soundName}.mp3`);
    audio.volume = 0.7;
    audio.play().catch(() => {});
  };

  useEffect(() => {
    if (isPaused || secondsLeft !== 0) return;

    if (phase === 'work') {
      if (timerSettings.notificationsEnabled) {
        window.api.notify('Пора отдохнуть', 'Фокус-сессия завершена. Время сделать перерыв.');
      }
      playSound(timerSettings.breakSound);
      setCompletedSessions((count) => count + 1);
      setPhase('break');
      setSecondsLeft(timerSettings.breakMinutes * 60);
    } else {
      if (timerSettings.notificationsEnabled) {
        window.api.notify('Пора за работу', 'Перерыв завершен. Можно начинать новую фокус-сессию.');
      }
      playSound(timerSettings.workSound);
      setPhase('work');
      setSecondsLeft(timerSettings.workMinutes * 60);
    }
  }, [isPaused, secondsLeft, phase, timerSettings]);

  // Глобальная проверка напоминаний
  useEffect(() => {
    const check = () => {
      const now = new Date();
      const currentTime = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
      const today = todayStr();

      setTasks((prev) =>
        prev.map((task) => {
          if (
            task.date === today &&
            !task.done &&
            task.reminderTime === currentTime &&
            !task.reminderFired
          ) {
            if (timerSettings.notificationsEnabled) {
              window.api.notify('Напоминание', task.name);
            }
            window.api.markReminderFired(task.id);
            return { ...task, reminderFired: true };
          }
          return task;
        })
      );
    };

    check();
    const interval = setInterval(check, 30000);
    return () => clearInterval(interval);
  }, [timerSettings.notificationsEnabled]);

  const startTimer = () => setIsPaused(false);
  const pauseTimer = () => setIsPaused(true);

  const resetTimer = () => {
    setPhase('work');
    setSecondsLeft(timerSettings.workMinutes * 60);
    setIsPaused(true);
    setCompletedSessions(0);
  };

  const toggleFullscreen = async () => {
    if (isFullscreen) {
      await window.api.exitFullscreen();
      setIsFullscreen(false);
    } else {
      await window.api.enterFullscreen();
      setIsFullscreen(true);
    }
  };

  const handleCloseFullscreen = async () => {
    if (isFullscreen) {
      await window.api.exitFullscreen();
      setIsFullscreen(false);
    }
    resetTimer();
  };

  const todayTasks = tasks.filter((t) => t.date === todayStr());
  const todayActive = todayTasks.filter((t) => !t.done);

  const hasBackground = !!timerSettings.backgroundImage;

  return (
    <div
      className="fx-root flex h-screen"
      style={{
        color: 'var(--text)',
        backgroundImage: hasBackground
          ? `linear-gradient(rgba(0,0,0,${timerSettings.backgroundDarkness / 100}), rgba(0,0,0,${timerSettings.backgroundDarkness / 100})), url(${timerSettings.backgroundImage})`
          : undefined,
        backgroundColor: 'var(--bg)',
        backgroundSize: 'cover',
        backgroundPosition: 'center',
        backgroundAttachment: 'fixed',
      }}
    >
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@400;500;600;700&family=IBM+Plex+Mono:wght@400;500;600&display=swap');

        .fx-root {
          --bg: #14161a;
          --panel: #1a1d23;
          --panel-2: #1f232a;
          --line: #2a2e37;
          --line-soft: #23262d;
          --text: #eae7e1;
          --text-dim: #8b909b;
          --text-faint: #565b66;
          --amber: #ff9d1c;
          --amber-dim: #4a3a1f;
          --teal: #4fc9be;
          --red: #ff6b6b;
          font-family: 'Space Grotesk', sans-serif;
          color: var(--text);
        }
        .fx-mono { font-family: 'IBM Plex Mono', monospace; }
        .fx-panel { background: var(--panel); border: 1px solid var(--line); border-radius: 4px; }
        .fx-hairline { border-color: var(--line); }
        .fx-hairline-soft { border-color: var(--line-soft); }
        ::selection { background: rgba(255,157,28,0.3); }

        /* Прозрачность панелей поверх фона */
        .fx-root .bg-panel-override {
          background: rgba(26, 29, 35, 0.85);
          backdrop-filter: blur(8px);
        }
      `}</style>

      {isFullscreen ? (
        <TimerScreen
          phase={phase}
          secondsLeft={secondsLeft}
          isPaused={isPaused}
          completedSessions={completedSessions}
          settings={timerSettings}
          onPause={pauseTimer}
          onStart={startTimer}
          onReset={resetTimer}
          onClose={handleCloseFullscreen}
          onToggleFullscreen={toggleFullscreen}
        />
      ) : (
        <>
          <Sidebar
            page={page}
            setPage={setPage}
            collapsed={collapsed}
            setCollapsed={setCollapsed}
            tasksToday={todayActive.length}
          />
          <div className="flex-1 overflow-y-auto">
            <div className="max-w-5xl mx-auto px-10 py-10">
              {page === 'today' && (
                <TodayPage
                  tasks={todayTasks}
                  projects={projects}
                  onAddTask={addPersonalTaskToday}
                  onToggleTask={toggleTask}
                  onDeleteTask={deleteTask}
                  phase={phase}
                  secondsLeft={secondsLeft}
                  isPaused={isPaused}
                  completedSessions={completedSessions}
                  settings={timerSettings}
                  onStart={startTimer}
                  onPause={pauseTimer}
                  onReset={resetTimer}
                  onToggleFullscreen={toggleFullscreen}
                />
              )}
              {page === 'projects' && (
                <ProjectsPage
                  projects={projects}
                  tasks={tasks}
                  onAddProject={addProject}
                  onAddTask={addTask}
                  onToggleTask={toggleTask}
                  onDeleteTask={deleteTask}
                  onDeleteProject={deleteProject}
                />
              )}
              {page === 'calendar' && (
                <CalendarPage
                  tasks={tasks}
                  projects={projects}
                  onToggleTask={toggleTask}
                  onSetReminder={setReminder}
                />
              )}
              {page === 'statistics' && <StatisticsPage />}
              {page === 'settings' && (
                <SettingsPage
                  timerSettings={timerSettings}
                  setTimerSettings={setTimerSettings}
                  playSound={playSound}
                />
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default App;