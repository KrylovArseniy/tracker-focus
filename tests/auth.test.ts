import { beforeEach, describe, expect, it } from 'vitest';
import { openTestDb } from './helpers/testDb';

describe('Регистрация и вход', () => {
  let db: Awaited<ReturnType<typeof openTestDb>>['db'];

  beforeEach(async () => {
    ({ db } = await openTestDb());
  });

  it('регистрирует пользователя, нормализует email и открывает сессию', async () => {
    const result = await db.registerUser('  Ivan@Mail.RU ', 'password123');

    expect(result.success).toBe(true);
    expect(result.user?.email).toBe('ivan@mail.ru');
    expect(db.getSession()?.user_id).toBe(result.user?.id);
  });

  it('отклоняет некорректный email', async () => {
    const result = await db.registerUser('не-почта', 'password123');

    expect(result).toEqual({ success: false, error: 'Введите корректный email' });
  });

  it('отклоняет пароль короче 8 символов и принимает ровно 8', async () => {
    expect((await db.registerUser('a@mail.ru', '1234567')).success).toBe(false);
    expect((await db.registerUser('a@mail.ru', '12345678')).success).toBe(true);
  });

  it('не даёт зарегистрировать один email дважды', async () => {
    await db.registerUser('a@mail.ru', 'password123');
    const second = await db.registerUser('A@MAIL.RU', 'password456');

    expect(second.success).toBe(false);
    expect(second.error).toContain('уже существует');
  });

  it('впускает с верным паролем', async () => {
    await db.registerUser('a@mail.ru', 'password123');
    db.clearSession();

    expect((await db.loginUser('a@mail.ru', 'password123')).success).toBe(true);
    expect(db.getSession()?.user_email).toBe('a@mail.ru');
  });

  it('не впускает с неверным паролем и не создаёт сессию', async () => {
    await db.registerUser('a@mail.ru', 'password123');
    db.clearSession();

    expect((await db.loginUser('a@mail.ru', 'wrong-password')).success).toBe(false);
    expect(db.getSession()).toBeUndefined();
  });
});
