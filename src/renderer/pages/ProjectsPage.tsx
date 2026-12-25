import React, { useEffect, useState } from 'react';
import { Plus, Check, Clock, X, Play, Paperclip, Users } from 'lucide-react';
import { PageHeader } from '../components/PageHeader';
import { PRIORITY_COLOR } from '../constants';
import { todayStr } from '../utils/date';
import type {
  Task,
  Project,
  Priority,
  Attachment,
  ProjectMember,
  ProjectMemberRole,
} from '../types';

interface Props {
  projects: Project[];
  tasks: Task[];
  onAddProject: (name: string, filePaths: string[]) => Promise<void>;
  onAddTask: (
    projectId: string,
    name: string,
    priority: Priority,
    date: string,
    filePaths: string[]
  ) => Promise<void>;
  onToggleTask: (id: string) => void;
  onDeleteTask: (id: string) => void;
  onDeleteProject: (id: string) => void;
  activeTaskId: string | null;
  onStartTask: (id: string) => void;
  onStopTask: () => void;
}

export const ProjectsPage: React.FC<Props> = ({
  projects,
  tasks,
  onAddProject,
  onAddTask,
  onToggleTask,
  onDeleteTask,
  onDeleteProject,
  activeTaskId, onStartTask,
}) => {
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(null);
  const [isAddingProject, setIsAddingProject] = useState(false);
  const [newProjectName, setNewProjectName] = useState('');
  const [projectSubmissionError, setProjectSubmissionError] = useState<string | null>(null);

  const [isAddingTask, setIsAddingTask] = useState(false);
  const [newTaskName, setNewTaskName] = useState('');
  const [taskSubmissionError, setTaskSubmissionError] = useState<string | null>(null);
  const [newTaskPriority, setNewTaskPriority] = useState<Priority>('Средний');
  const [newTaskDate, setNewTaskDate] = useState(todayStr());
  const [projectFiles, setProjectFiles] = useState<string[]>([]);
  const [taskFiles, setTaskFiles] = useState<string[]>([]);
  const [projectAttachments, setProjectAttachments] = useState<Attachment[]>([]);
  const [taskAttachments, setTaskAttachments] = useState<Record<string, Attachment[]>>({});
  const [members, setMembers] = useState<ProjectMember[]>([]);
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState<Exclude<ProjectMemberRole, 'owner'>>('editor');
  const [inviteError, setInviteError] = useState('');

  useEffect(() => {
    if (!selectedProjectId) return;
    void window.api.getAttachments(selectedProjectId, null).then(setProjectAttachments);
    void window.api.getProjectMembers(selectedProjectId).then(setMembers);
    void Promise.all(
      tasks
        .filter((task) => task.projectId === selectedProjectId)
        .map(async (task) => [
          task.id,
          await window.api.getAttachments(null, task.id),
        ] as const),
    ).then((entries) => {
      setTaskAttachments(Object.fromEntries(entries));
    });
  }, [selectedProjectId, tasks]);

  const submitProject = async () => {
    if (!newProjectName.trim()) return;
    setProjectSubmissionError(null);
    try {
      await onAddProject(newProjectName.trim(), projectFiles);
      setNewProjectName('');
      setProjectFiles([]);
      setIsAddingProject(false);
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      console.error('Не удалось создать проект:', error);
      setProjectSubmissionError(message);
    }
  };

  const submitTask = async () => {
    if (!selectedProjectId || !newTaskName.trim()) return;
    setTaskSubmissionError(null);
    try {
      await onAddTask(
        selectedProjectId,
        newTaskName.trim(),
        newTaskPriority,
        newTaskDate,
        taskFiles,
      );
      setNewTaskName('');
      setNewTaskPriority('Средний');
      setNewTaskDate(todayStr());
      setTaskFiles([]);
      setIsAddingTask(false);
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      console.error('Не удалось создать задачу проекта:', error);
      setTaskSubmissionError(message);
    }
  };

  if (selectedProjectId) {
    const project = projects.find((p) => p.id === selectedProjectId);
    if (!project) {
      setSelectedProjectId(null);
      return null;
    }
    const projectTasks = tasks.filter((t) => t.projectId === project.id);

    return (
      <div>
        <PageHeader
          title={project.title}
          subtitle={`Задач в проекте: ${projectTasks.length}, выполнено: ${
            projectTasks.filter((t) => t.done).length
          }`}
          centered={true}
          action={
            <div className="flex items-center gap-3">
              <button
                onClick={() => setSelectedProjectId(null)}
                className="px-4 py-2.5 text-[13px]"
                style={{
                  background: 'transparent',
                  color: 'var(--text-dim)',
                  border: '1px solid var(--line)',
                  borderRadius: 3,
                }}
              >
                ← К проектам
              </button>
              <button
                onClick={() => setIsAddingTask(true)}
                className="flex items-center gap-2 px-8 py-3 text-[15px] font-semibold"
                style={{
                  background: 'var(--amber)',
                  color: '#16130a',
                  borderRadius: 4,
                }}
              >
                <Plus size={18} /> Задача
              </button>
            </div>
          }
        />

        <div
          className="mb-4 p-4 grid grid-cols-1 md:grid-cols-2 gap-4"
          style={{
            background: 'var(--panel)',
            border: '1px solid var(--line)',
            borderRadius: 4,
          }}
        >
          <div>
            <div className="flex items-center justify-between mb-3">
              <span className="flex items-center gap-2 text-[13px] font-medium">
                <Paperclip size={14} /> Файлы проекта
              </span>
              <button
                onClick={async () => {
                  const paths = await window.api.selectAttachments();
                  if (paths.length) {
                    await window.api.addAttachments(project.id, null, paths);
                    setProjectAttachments(await window.api.getAttachments(project.id, null));
                  }
                }}
                className="px-3 py-1.5 text-[12px]"
                style={{ border: '1px solid var(--line)', borderRadius: 3 }}
              >
                Прикрепить
              </button>
            </div>
            {projectAttachments.length === 0 && (
              <div className="text-[12px]" style={{ color: 'var(--text-faint)' }}>
                Файлов пока нет
              </div>
            )}
            {projectAttachments.map((attachment) => (
              <div
                key={attachment.id}
                className="flex items-center justify-between py-1.5 text-[12px]"
              >
                <button
                  onClick={() => window.api.openAttachment(attachment.id)}
                  className="truncate text-left"
                  style={{ color: 'var(--text)' }}
                >
                  {attachment.name}
                </button>
                <button
                  onClick={async () => {
                    await window.api.deleteAttachment(attachment.id);
                    setProjectAttachments(await window.api.getAttachments(project.id, null));
                  }}
                  style={{ color: 'var(--text-faint)' }}
                  title="Удалить файл"
                >
                  <X size={12} />
                </button>
              </div>
            ))}
          </div>

          <div>
            <div className="flex items-center gap-2 mb-3 text-[13px] font-medium">
              <Users size={14} /> Участники
            </div>
            {project.role === 'owner' ? (
              <div className="flex flex-wrap gap-2 mb-3">
                <input
                  type="email"
                  value={inviteEmail}
                  onChange={(e) => setInviteEmail(e.target.value)}
                  placeholder="email пользователя"
                  className="flex-1 min-w-[180px] px-2 py-1.5 text-[12px]"
                  style={{
                    background: 'var(--bg)',
                    color: 'var(--text)',
                    border: '1px solid var(--line)',
                    borderRadius: 3,
                  }}
                />
                <select
                  value={inviteRole}
                  onChange={(e) =>
                    setInviteRole(e.target.value as Exclude<ProjectMemberRole, 'owner'>)
                  }
                  className="px-2 py-1.5 text-[12px]"
                  style={{
                    background: 'var(--bg)',
                    color: 'var(--text)',
                    border: '1px solid var(--line)',
                    borderRadius: 3,
                  }}
                >
                  <option value="editor">Редактор</option>
                  <option value="viewer">Наблюдатель</option>
                </select>
                <button
                  onClick={async () => {
                    setInviteError('');
                    const result = await window.api.inviteProjectMember(
                      project.id,
                      inviteEmail,
                      inviteRole,
                    );
                    if (!result.success) {
                      setInviteError(result.error ?? 'Не удалось добавить пользователя');
                      return;
                    }
                    setInviteEmail('');
                    setMembers(await window.api.getProjectMembers(project.id));
                  }}
                  className="px-3 py-1.5 text-[12px]"
                  style={{
                    background: 'var(--amber)',
                    color: '#16130a',
                    borderRadius: 3,
                  }}
                >
                  Пригласить
                </button>
              </div>
            ) : null}
            {inviteError && (
              <div className="mb-2 text-[12px]" style={{ color: 'var(--red)' }}>
                {inviteError}
              </div>
            )}
            {members.map((member) => (
              <div
                key={member.id}
                className="flex items-center justify-between py-1.5 text-[12px]"
              >
                <span>
                  {member.email} · {member.role === 'owner' ? 'владелец' : member.role === 'editor' ? 'редактор' : 'наблюдатель'}
                </span>
                {project.role === 'owner' && member.role !== 'owner' && (
                  <button
                    onClick={async () => {
                      await window.api.removeProjectMember(project.id, member.id);
                      setMembers(await window.api.getProjectMembers(project.id));
                    }}
                    style={{ color: 'var(--text-faint)' }}
                  >
                    <X size={12} />
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>

        {isAddingTask && (
          <div
            className="mb-4 p-4"
            style={{
              background: 'var(--panel)',
              border: '1px solid var(--line)',
              borderRadius: 4,
            }}
          >
            {taskSubmissionError && (
              <div role="alert" className="text-[13px]" style={{ color: 'var(--red)' }}>
                Не удалось создать задачу: {taskSubmissionError}
              </div>
            )}
            <div className="flex flex-col gap-3">
              <input
                type="text"
                value={newTaskName}
                onChange={(e) => {
                  setNewTaskName(e.target.value);
                  setTaskSubmissionError(null);
                }}
                placeholder="Название задачи..."
                autoFocus
                className="w-full bg-transparent outline-none text-[14px] pb-2 border-b"
                style={{ color: 'var(--text)', borderColor: 'var(--line)' }}
              />
              <div className="flex items-center gap-3 flex-wrap">
                <div className="flex items-center gap-2">
                  <span className="text-[12px]" style={{ color: 'var(--text-faint)' }}>
                    Приоритет:
                  </span>
                  <select
                    value={newTaskPriority}
                    onChange={(e) => setNewTaskPriority(e.target.value as Priority)}
                    className="px-2 py-1 text-[12px] outline-none"
                    style={{
                      background: 'var(--bg)',
                      color: 'var(--text)',
                      border: '1px solid var(--line)',
                      borderRadius: 3,
                    }}
                  >
                    <option value="Высокий">Высокий</option>
                    <option value="Средний">Средний</option>
                    <option value="Низкий">Низкий</option>
                  </select>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-[12px]" style={{ color: 'var(--text-faint)' }}>
                    Дата:
                  </span>
                  <input
                    type="date"
                    value={newTaskDate}
                    onChange={(e) => setNewTaskDate(e.target.value)}
                    className="px-2 py-1 font-mono text-[12px]"
                    style={{
                      background: 'var(--bg)',
                      color: 'var(--text)',
                      border: '1px solid var(--line)',
                      borderRadius: 3,
                    }}
                  />
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    const paths = await window.api.selectAttachments();
                    setTaskFiles((current) => [...current, ...paths]);
                  }}
                  className="flex items-center gap-1.5 px-3 py-1 text-[12px]"
                  style={{
                    color: 'var(--text-dim)',
                    border: '1px solid var(--line)',
                    borderRadius: 3,
                  }}
                >
                  <Paperclip size={12} />
                  Файлы{taskFiles.length ? ` (${taskFiles.length})` : ''}
                </button>
              </div>
              <div className="flex gap-3">
                <button
                  onClick={submitTask}
                  className="px-4 py-2 text-[13px] font-semibold"
                  style={{
                    background: 'var(--amber)',
                    color: '#16130a',
                    borderRadius: 3,
                  }}
                >
                  Добавить
                </button>
                <button
                  onClick={() => {
                    setIsAddingTask(false);
                    setNewTaskName('');
                  }}
                  className="px-4 py-2 text-[13px]"
                  style={{ color: 'var(--text-dim)' }}
                >
                  Отмена
                </button>
              </div>
            </div>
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
            className="px-6 py-4 border-b text-[13px] font-medium"
            style={{ borderColor: 'var(--line)', color: 'var(--text-dim)' }}
          >
            Задачи проекта
          </div>
          {projectTasks.length === 0 && (
            <div
              className="px-6 py-12 text-center text-[13px]"
              style={{ color: 'var(--text-faint)' }}
            >
              В проекте пока нет задач
            </div>
          )}
          {projectTasks.map((task) => (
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
                    className="text-[11px] font-mono"
                    style={{ color: 'var(--text-faint)' }}
                  >
                    📅 {task.date}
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
                <div className="flex items-center gap-4 text-[12px]">
                  <button
                    onClick={async () => {
                      const paths = await window.api.selectAttachments();
                      if (paths.length) {
                        await window.api.addAttachments(null, task.id, paths);
                        const attachments = await window.api.getAttachments(null, task.id);
                        setTaskAttachments((current) => ({
                          ...current,
                          [task.id]: attachments,
                        }));
                      } else if (taskAttachments[task.id]?.[0]) {
                        await window.api.openAttachment(taskAttachments[task.id][0].id);
                      }
                    }}
                    className="flex items-center gap-1"
                    style={{ color: 'var(--text-faint)' }}
                    title={
                      taskAttachments[task.id]?.length
                        ? `Файлы задачи: ${taskAttachments[task.id].length}`
                        : 'Прикрепить файлы к задаче'
                    }
                  >
                    <Paperclip size={12} />
                    {!!taskAttachments[task.id]?.length && (
                      <span>{taskAttachments[task.id].length}</span>
                    )}
                  </button>
                    <button
  onClick={() => onStartTask(task.id)}
  className="flex items-center gap-1.5 px-2 py-1"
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
</button>
                  <span style={{ color: PRIORITY_COLOR[task.priority] }}>
                    {task.priority}
                  </span>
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
        subtitle={`${projects.length} проектов · ${
          tasks.filter((t) => t.projectId).length
        } задач`}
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
          className="mb-4 p-4 flex flex-wrap items-center gap-3"
          style={{
            background: 'var(--panel)',
            border: '1px solid var(--line)',
            borderRadius: 4,
          }}
        >
          {projectSubmissionError && (
            <div role="alert" className="basis-full text-[13px]" style={{ color: 'var(--red)' }}>
              Не удалось создать проект: {projectSubmissionError}
            </div>
          )}
          <input
            type="text"
            value={newProjectName}
            onChange={(e) => {
              setNewProjectName(e.target.value);
              setProjectSubmissionError(null);
            }}
            onKeyDown={(e) => e.key === 'Enter' && submitProject()}
            placeholder="Название проекта..."
            autoFocus
            className="flex-1 bg-transparent outline-none text-[14px]"
            style={{ color: 'var(--text)' }}
          />
          <button
            type="button"
            onClick={async () => {
              const paths = await window.api.selectAttachments();
              setProjectFiles((current) => [...current, ...paths]);
            }}
            className="flex items-center gap-1.5 px-3 py-2 text-[12px]"
            style={{
              color: 'var(--text-dim)',
              border: '1px solid var(--line)',
              borderRadius: 3,
            }}
          >
            <Paperclip size={13} /> Файлы{projectFiles.length ? ` (${projectFiles.length})` : ''}
          </button>
          <button
            onClick={submitProject}
            className="px-4 py-2 text-[13px] font-semibold"
            style={{ background: 'var(--amber)', color: '#16130a', borderRadius: 3 }}
          >
            Создать
          </button>
          <button
            onClick={() => {
              setIsAddingProject(false);
              setNewProjectName('');
            }}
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
          style={{
            background: 'var(--panel)',
            border: '1px solid var(--line)',
            borderRadius: 4,
            color: 'var(--text-faint)',
          }}
        >
          Проектов пока нет. Создай первый!
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {projects.map((p) => {
          const projectTasks = tasks.filter((t) => t.projectId === p.id);
          const doneCount = projectTasks.filter((t) => t.done).length;
          const pct =
            projectTasks.length === 0
              ? 0
              : Math.round((doneCount / projectTasks.length) * 100);
          return (
            <div
              key={p.id}
              className="p-6 cursor-pointer transition-colors"
              style={{
                background: 'var(--panel)',
                border: '1px solid var(--line)',
                borderRadius: 4,
              }}
              onClick={() => setSelectedProjectId(p.id)}
            >
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-3">
                  <div
                    style={{
                      width: 12,
                      height: 12,
                      borderRadius: 3,
                      background: p.color,
                    }}
                  />
                  <h3
                    className="text-[15px] font-medium"
                    style={{ color: 'var(--text)' }}
                  >
                    {p.title}
                  </h3>
                </div>
                <div className="flex items-center gap-3">
                  <span
                    className="font-mono text-[12px]"
                    style={{ color: 'var(--text-faint)' }}
                  >
                    {doneCount}/{projectTasks.length}
                  </span>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onDeleteProject(p.id);
                    }}
                    style={{ color: 'var(--text-faint)' }}
                  >
                    <X size={14} />
                  </button>
                </div>
              </div>
              <div style={{ height: 3, background: 'var(--line)', borderRadius: 2 }}>
                <div
                  style={{
                    width: `${pct}%`,
                    height: '100%',
                    background: p.color,
                    borderRadius: 2,
                  }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};