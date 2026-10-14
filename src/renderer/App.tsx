import React, { useState, useEffect } from 'react';
import { Sidebar } from './components/Sidebar';
import {
  TimerScreen,
  TodayPage,
  ProjectsPage,
  CalendarPage,
  StatisticsPage,
  SettingsPage,
} from './pages';
import { useTimer } from './hooks/useTimer';
import { useReminders } from './hooks/useReminders';
import { DEFAULT_SETTINGS, PROJECT_COLORS } from './constants';
import { loadSettings, saveSettings } from './utils/storage';
import { todayStr, uid } from './utils/date';
import type {
  PageKey,
  TimerSettings,
  Project,
  Task,
  Priority,
} from './types';

const App: React.FC = () => {
  const [page, setPage] = useState<PageKey>('today');
  const [collapsed, setCollapsed] = useState<boolean>(false);

  const [timerSettings, setTimerSettings] = useState<TimerSettings>(() => {
    return loadSettings() || DEFAULT_SETTINGS;
  });

  useEffect(() => {
    saveSettings(timerSettings);
  }, [timerSettings]);

  const [projects, setProjects] = useState<Project[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [activeTaskId, setActiveTaskId] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      const loadedProjects = await window.api.getProjects();
      const loadedTasks = await window.api.getTasks();
      setProjects(loadedProjects);
      setTasks(loadedTasks);
    })();
  }, []);

  const playSound = (soundName: string) => {
    if (soundName === 'none') return;
    const audio = new Audio(`./sounds/${soundName}.mp3`);
    audio.volume = 0.7;
    audio.play().catch(() => {});
  };
  const handleWorkSessionEnd = async (seconds: number) => {
  if (!activeTaskId) return; // свободный запуск — никуда не пишем
  if (seconds <= 0) return;



  await window.api.addTimeToTask(activeTaskId, seconds);
  setTasks((prev) =>
    prev.map((t) =>
      t.id === activeTaskId
        ? {
            ...t,
            timeSpent: (t.timeSpent ?? 0) + seconds,
            lastWorkedAt: new Date().toISOString(),
          }
        : t
    )
  );
};

  const {
    phase,
    secondsLeft,
    isPaused,
    completedSessions,
    start,
    pause,
    reset,
    stopAndSave,
  } = useTimer({
  settings: timerSettings,
  playSound,
  onWorkSessionEnd: handleWorkSessionEnd,
  activeTaskId,
});

  useReminders(setTasks, timerSettings.notificationsEnabled);

  const addTask = async (
    projectId: string | null,
    name: string,
    priority: Priority,
    date: string
  ) => {
    const newTask: Task = {
      id: uid(),
      name,
      priority,
      date,
      done: false,
      completedAt: null,
      projectId,
      reminderTime: null,
      reminderFired: false,
      timeSpent: 0,
      lastWorkedAt: null,
    };
    await window.api.addTask(newTask);
    setTasks((prev) => [...prev, newTask]);
  };

  const addPersonalTaskToday = (name: string) => {
    addTask(null, name, 'Средний', todayStr());
  };



const startTask = (taskId: string) => {
  setActiveTaskId(taskId);
  start();
};

const stopTask = () => {
  stopAndSave();       // сохранит время
  setActiveTaskId(null); // открепит задачу
};




  const toggleTask = async (id: string) => {
  const task = tasks.find((t) => t.id === id);
  if (!task) return;
  const newDone = !task.done;
  const completedAt = newDone ? new Date().toISOString() : null;

  if (newDone && activeTaskId === id) {
    stopTask();
  }

  await window.api.toggleTask(id, newDone);
  setTasks((prev) =>
    prev.map((t) => (t.id === id ? { ...t, done: newDone, completedAt } : t))
  );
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
    reset();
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
          ? `linear-gradient(rgba(0,0,0,${
              timerSettings.backgroundDarkness / 100
            }), rgba(0,0,0,${
              timerSettings.backgroundDarkness / 100
            })), url(${timerSettings.backgroundImage})`
          : undefined,
        backgroundColor: 'var(--bg)',
        backgroundSize: 'cover',
        backgroundPosition: 'center',
        backgroundAttachment: 'fixed',
      }}
    >
      {isFullscreen ? (
        <TimerScreen
  phase={phase}
  secondsLeft={secondsLeft}
  isPaused={isPaused}
  completedSessions={completedSessions}
  settings={timerSettings}
  onPause={pause}
  onStart={start}
  onReset={reset}
  onClose={handleCloseFullscreen}
  onToggleFullscreen={toggleFullscreen}
  activeTaskName={
    activeTaskId
      ? tasks.find((t) => t.id === activeTaskId)?.name ?? null
      : null
  }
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
    onSetReminder={setReminder}
    onDeleteTask={deleteTask}
    phase={phase}
    secondsLeft={secondsLeft}
    isPaused={isPaused}
    completedSessions={completedSessions}
    settings={timerSettings}
    onStart={start}
    onPause={pause}
    onReset={reset}
    onToggleFullscreen={toggleFullscreen}
    activeTaskId={activeTaskId}
    onStartTask={startTask}
    onStopTask={stopTask}
    allTasks={tasks}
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
    activeTaskId={activeTaskId}
    onStartTask={startTask}
    onStopTask={stopTask}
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
              {page === 'statistics' && (
                <StatisticsPage tasks={tasks} projects={projects} />
              )}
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