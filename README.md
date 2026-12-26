# Фокус (tracker-focus)

Настольный трекер продуктивности: задачи, проекты с совместным доступом, Pomodoro-таймер,
напоминания, вложения, статистика. Electron, React, TypeScript, SQLite.

## Что нужно

- Node.js 22.13 или новее (`node -v`).
- Для Windows, если при установке падает сборка `better-sqlite3` или `bcrypt`:
  Python и Visual Studio Build Tools с компонентом «Разработка классических приложений на C++».

## Установка и запуск

Все команды выполняются в корне проекта.

    npm install
    npm run build
    npm run electron

После изменения кода достаточно повторить `npm run build` и `npm run electron`.

## Сборка установщика

    npm run build
    npm run dist:win     # Windows: установщик и portable .exe
    npm run dist:mac     # macOS (запускать на Mac)

Результат появляется в папке `dist`.

## Тесты

    npm test
    npm test -- --reporter=verbose     # с названиями всех тестов

Ожидаемый результат: `Test Files 7 passed`, `Tests 43 passed`.
Предупреждение `SQLite is an experimental feature` ошибкой не является.

| Файл в `tests/` | Что проверяет |
|---|---|
| auth.test.ts | регистрация и вход |
| tasks.test.ts | задачи, учёт времени, напоминания, очередь синхронизации |
| projects.test.ts | проекты, роли, приглашения, вложения |
| migration.test.ts | обновление базы старого формата |
| streak.test.ts | серия дней подряд |
| useTimer.test.ts | Pomodoro-таймер |
| useReminders.test.ts | срабатывание напоминаний |

