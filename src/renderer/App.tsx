import React, { useState, useEffect } from 'react';
import { Sidebar } from './components/Sidebar';
import { calculateStreak } from './utils/streak';
import { AuthPage } from './pages/AuthPage';
import { ConfirmModal } from './components';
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
  AuthUser,
} from './types';

const App: React.FC = () => {
  const [page, setPage] = useState<PageKey>('today');
  const [collapsed, setCollapsed] = useState<boolean>(false);

  // ============================================================
  // АВТОРИЗАЦИЯ
  // ============================================================
  const [currentUser, setCurrentUser] = useState<AuthUser | null>(null);
  const [isAuthChecking, setIsAuthChecking] = useState(true);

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
  const [taskToDelete, setTaskToDelete] = useState<string | null>(null);
  const [projectToDelete, setProjectToDelete] = useState<string | null>(null);

  // Загрузка данных (вызывается при входе и при старте, если сессия есть)
  const loadData = async () => {
    const loadedProjects = await window.api.getProjects();
    const loadedTasks = await window.api.getTasks();
    setProjects(loadedProjects);
    setTasks(loadedTasks);
  };

  // Проверка сессии при запуске приложения
  useEffect(() => {
    (async () => {
      try {
        const session = await window.api.checkAuth();
        if (session?.user_id && session.user_email) {
          setCurrentUser({ id: session.user_id, email: session.user_email });
          await loadData();
        }
      } catch (err) {
        console.error('Auth check error:', err);
      } finally {
        setIsAuthChecking(false);
      }
    })();
  }, []);

  const handleLogout = async () => {
    await window.api.logout();
    setCurrentUser(null);
    setProjects([]);
    setTasks([]);
    setPage('today');
  };

  const playSound = (soundName: string) => {
    if (soundName === 'none') return;
    const audio = new Audio(`./sounds/${soundName}.mp3`);
    audio.volume = 0.7;
    audio.play().catch(() => {});
  };

  const handleWorkSessionEnd = async (seconds: number) => {
    if (!activeTaskId) return;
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
    date: string,
    filePaths: string[] = []
  ) => {
    const newTask: Task = {
      id: uid(),
      title: name,
      priority,
      date,
      status: 'todo',
      done: false,
      completedAt: null,
      projectId,
      reminderTime: null,
      reminderFired: false,
      timeSpent: 0,
      lastWorkedAt: null,
    };
    await window.api.addTask(newTask);
    if (filePaths.length) {
      await window.api.addAttachments(projectId, newTask.id, filePaths);
    }
    setTasks((prev) => [...prev, newTask]);
  };

  const addPersonalTaskToday = (name: string, filePaths: string[] = []) => {
    return addTask(null, name, 'Средний', todayStr(), filePaths);
  };

  const startTask = (taskId: string) => {
    setActiveTaskId(taskId);
    start();
  };

  const startTaskAndNavigate = (taskId: string) => {
    startTask(taskId);
    setPage('today');
  };

  const stopTask = () => {
    stopAndSave();
    setActiveTaskId(null);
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
      prev.map((t) =>
        t.id === id
          ? { ...t, done: newDone, status: newDone ? 'done' : 'todo', completedAt }
          : t
      )
    );
  };

  const confirmDeleteTask = async () => {
    if (!taskToDelete) return;
    if (activeTaskId === taskToDelete) {
      stopTask();
    }
    await window.api.deleteTask(taskToDelete);
    setTasks((prev) => prev.filter((t) => t.id !== taskToDelete));
    setTaskToDelete(null);
  };

  const setReminder = async (id: string, time: string | null) => {
    await window.api.setReminder(id, time, false);
    setTasks((prev) =>
      prev.map((t) =>
        t.id === id ? { ...t, reminderTime: time, reminderFired: false } : t
      )
    );
  };

  const addProject = async (name: string, filePaths: string[] = []) => {
    if (!currentUser) return;
    const color = PROJECT_COLORS[projects.length % PROJECT_COLORS.length];
    const newProject: Project = {
      id: uid(),
      ownerId: currentUser.id,
      title: name,
      color,
    };
    await window.api.addProject(newProject);
    if (filePaths.length) {
      await window.api.addAttachments(newProject.id, null, filePaths);
    }
    setProjects((prev) => [...prev, newProject]);
  };

  const confirmDeleteProject = async () => {
    if (!projectToDelete) return;
    const activeTask = tasks.find((t) => t.id === activeTaskId);
    if (activeTask && activeTask.projectId === projectToDelete) {
      stopTask();
    }

    await window.api.deleteProject(projectToDelete);
    setProjects((prev) => prev.filter((p) => p.id !== projectToDelete));
    setTasks((prev) => prev.filter((t) => t.projectId !== projectToDelete));
    setProjectToDelete(null);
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

  // ============================================================
  // РЕНДЕР ЭКРАНА ЗАГРУЗКИ / АВТОРИЗАЦИИ
  // ============================================================
  if (isAuthChecking) {
    return <div className="h-screen w-screen bg-[#14161a]" />; // Пустой темный экран, пока проверяем токен
  }

  if (!currentUser) {
    return (
      <AuthPage
        onLogin={async (user) => {
          await loadData();
          setCurrentUser(user);
        }}
        onGuest={async () => {
          const userId = await window.api.getCurrentUserId();
          await loadData();
          setCurrentUser({ id: userId, email: 'Гость' });
        }}
      />
    );
  }

  // ============================================================
  // ОСНОВНОЙ ИНТЕРФЕЙС
  // ============================================================
  const todayTasks = tasks.filter((t) => t.date === todayStr());
  const todayActive = todayTasks.filter((t) => !t.done);
  const streak = calculateStreak(tasks);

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
              ? tasks.find((t) => t.id === activeTaskId)?.title ?? null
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
            streak={streak}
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
                  onDeleteTask={(id) => setTaskToDelete(id)}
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
                  onDeleteTask={(id) => setTaskToDelete(id)}
                  onDeleteProject={(id) => setProjectToDelete(id)}
                  activeTaskId={activeTaskId}
                  onStartTask={startTaskAndNavigate}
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
                  onLogout={handleLogout}
                  userEmail={currentUser.email}
                />
              )}
            </div>
          </div>
        </>
      )}

      <ConfirmModal
        isOpen={!!taskToDelete}
        title="Удалить задачу?"
        message="Вы уверены, что хотите удалить эту задачу? Всё потраченное на неё время будет потеряно. Это действие нельзя отменить."
        onConfirm={confirmDeleteTask}
        onCancel={() => setTaskToDelete(null)}
      />
      <ConfirmModal
        isOpen={!!projectToDelete}
        title="Удалить проект?"
        message="Удаление проекта удалит все задачи внутри него, включая статистику и затраченное время. Это действие нельзя отменить."
        onConfirm={confirmDeleteProject}
        onCancel={() => setProjectToDelete(null)}
      />
    </div>
  );
};

export default App;