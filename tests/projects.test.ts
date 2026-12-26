import fs from 'fs';
import path from 'path';
import { beforeEach, describe, expect, it } from 'vitest';
import { makeProject, makeTask, openTestDb } from './helpers/testDb';

describe('Проекты и совместный доступ', () => {
  let db: Awaited<ReturnType<typeof openTestDb>>['db'];
  let dir: string;
  let guestId: string;

  const loginOwner = () => db.loginUser('owner@mail.ru', 'password123');
  const loginGuest = () => db.loginUser('guest@mail.ru', 'password123');

  // Есть два пользователя; владелец вошёл в систему и создал проект с задачей.
  beforeEach(async () => {
    ({ db, dir } = await openTestDb());
    guestId = (await db.registerUser('guest@mail.ru', 'password123')).user!.id;
    await db.registerUser('owner@mail.ru', 'password123');
    db.addProject(makeProject());
    db.addTask(makeTask({ projectId: 'p1' }));
  });

  it('назначает создателю роль owner', () => {
    expect(db.getProjects()).toMatchObject([{ id: 'p1', role: 'owner' }]);
  });

  it('скрывает проект от неприглашённого пользователя', async () => {
    await loginGuest();

    expect(db.getProjects()).toEqual([]);
    expect(db.getTasks()).toEqual([]);
    expect(db.getProjectMembers('p1')).toEqual([]);
  });

  it('позволяет редактору видеть и изменять задачи проекта', async () => {
    expect(db.inviteProjectMember('p1', 'Guest@Mail.ru', 'editor').success).toBe(true);
    await loginGuest();

    expect(db.getProjects()).toMatchObject([{ id: 'p1', role: 'editor' }]);
    db.toggleTask('t1', true);
    expect(db.getTask('t1')?.done).toBe(true);
  });

  it('позволяет наблюдателю только смотреть', async () => {
    db.inviteProjectMember('p1', 'guest@mail.ru', 'viewer');
    await loginGuest();

    db.toggleTask('t1', true);
    db.deleteTask('t1');

    expect(db.getTask('t1')?.done).toBe(false);
    expect(() => db.addTask(makeTask({ id: 't2', projectId: 'p1' }))).toThrow();
  });

  it('разрешает приглашать только владельцу', async () => {
    db.inviteProjectMember('p1', 'guest@mail.ru', 'editor');
    await loginGuest();

    expect(db.inviteProjectMember('p1', 'owner@mail.ru', 'viewer').success).toBe(false);
  });

  it('отклоняет приглашение себя и незарегистрированного email', () => {
    expect(db.inviteProjectMember('p1', 'owner@mail.ru', 'editor').error)
      .toBe('Нельзя пригласить самого себя');
    expect(db.inviteProjectMember('p1', 'nobody@mail.ru', 'editor').error)
      .toBe('Пользователь с таким email не найден');
  });

  it('обновляет роль при повторном приглашении, не создавая дубликат', () => {
    db.inviteProjectMember('p1', 'guest@mail.ru', 'viewer');
    db.inviteProjectMember('p1', 'guest@mail.ru', 'editor');

    expect(db.getProjectMembers('p1').map((m) => m.role)).toEqual(['owner', 'editor']);
  });

  it('закрывает доступ после исключения участника', async () => {
    db.inviteProjectMember('p1', 'guest@mail.ru', 'editor');
    db.removeProjectMember('p1', guestId);
    await loginGuest();

    expect(db.getProjects()).toEqual([]);
  });

  it('не даёт участнику удалить чужой проект', async () => {
    db.inviteProjectMember('p1', 'guest@mail.ru', 'editor');
    await loginGuest();
    db.deleteProject('p1');
    await loginOwner();

    expect(db.getProjects()).toHaveLength(1);
  });

  it('удаляет проект вместе с задачами и файлами', () => {
    const source = path.join(dir, 'plan.txt');
    fs.writeFileSync(source, 'план');
    const [file] = db.addAttachments('p1', null, [source]);
    const stored = db.openAttachment(file.id)!;

    db.deleteProject('p1');

    expect(db.getProjects()).toEqual([]);
    expect(db.getTasks()).toEqual([]);
    expect(fs.existsSync(stored)).toBe(false);
  });

  it('прикрепляет файл к задаче и удаляет его', () => {
    const source = path.join(dir, 'note.txt');
    fs.writeFileSync(source, '12345');

    const [file] = db.addAttachments(null, 't1', [source]);
    expect(db.getAttachments(null, 't1')).toMatchObject([{ name: 'note.txt', size: 5 }]);
    const stored = db.openAttachment(file.id)!;

    db.deleteAttachment(file.id);
    expect(db.getAttachments(null, 't1')).toEqual([]);
    expect(fs.existsSync(stored)).toBe(false);
  });

  it('не даёт постороннему прикреплять и читать файлы', async () => {
    await loginGuest();

    expect(() => db.addAttachments('p1', null, [])).toThrow('Нет доступа');
    expect(db.getAttachments('p1', null)).toEqual([]);
  });
});
