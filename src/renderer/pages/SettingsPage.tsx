import React, { useRef } from 'react';
import { Upload, Trash2 } from 'lucide-react';
import { PageHeader } from '../components/PageHeader';
import { SettingsRow } from '../components/SettingsRow';
import { Toggle } from '../components/Toggle';
import type { TimerSettings } from '../types';

interface Props {
  timerSettings: TimerSettings;
  setTimerSettings: (s: TimerSettings) => void;
  playSound: (name: string) => void;
  onLogout: () => void;
  userEmail: string;
}

export const SettingsPage: React.FC<Props> = ({
  timerSettings,
  setTimerSettings,
  playSound,
  onLogout,
  userEmail,
}) => {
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
      setTimerSettings({
        ...timerSettings,
        backgroundImage: reader.result as string,
      });
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  return (
    <div>
      <PageHeader
        title="Настройки"
        subtitle="Персонализируй приложение под себя"
      />

      {/* ВНЕШНИЙ ВИД */}
      <div
        className="mb-6"
        style={{
          background: 'var(--panel)',
          border: '1px solid var(--line)',
          borderRadius: 4,
        }}
      >
        <div
          className="px-6 py-3 border-b text-[12px]"
          style={{ borderColor: 'var(--line)', color: 'var(--text-faint)' }}
        >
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
                  onClick={() =>
                    setTimerSettings({ ...timerSettings, backgroundImage: null })
                  }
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
          <div
            className="px-6 py-5 border-b"
            style={{ borderColor: 'var(--line-soft)' }}
          >
            <div className="flex items-center justify-between mb-3">
              <span className="text-[14px]" style={{ color: 'var(--text)' }}>
                Затемнение
              </span>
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
                setTimerSettings({
                  ...timerSettings,
                  backgroundDarkness: Number(e.target.value),
                })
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
      <div
        className="mb-6"
        style={{
          background: 'var(--panel)',
          border: '1px solid var(--line)',
          borderRadius: 4,
        }}
      >
        <div
          className="px-6 py-3 border-b text-[12px]"
          style={{ borderColor: 'var(--line)', color: 'var(--text-faint)' }}
        >
          Схема работы
        </div>
        {presets.map((preset) => {
          const active =
            timerSettings.workMinutes === preset.work &&
            timerSettings.breakMinutes === preset.break;
          return (
            <SettingsRow
              key={preset.label}
              label={preset.label}
              hint={`${preset.work} мин работы / ${preset.break} мин отдыха`}
              control={
                <button
                  onClick={() =>
                    setTimerSettings({
                      ...timerSettings,
                      workMinutes: preset.work,
                      breakMinutes: preset.break,
                    })
                  }
                  className="px-4 py-1.5 text-[12px]"
                  style={{
                    background: active ? 'var(--amber)' : 'transparent',
                    color: active ? '#16130a' : 'var(--text-dim)',
                    border: `1px solid ${
                      active ? 'var(--amber)' : 'var(--line)'
                    }`,
                    borderRadius: 3,
                  }}
                >
                  {active ? 'Выбрано' : 'Выбрать'}
                </button>
              }
            />
          );
        })}
        <div
          className="flex items-center justify-between px-6 py-5"
          style={{ borderTop: '1px solid var(--line-soft)' }}
        >
          <div>
            <div className="text-[14px]" style={{ color: 'var(--text)' }}>
              Своя схема
            </div>
            <div className="text-[12px] mt-0.5" style={{ color: 'var(--text-faint)' }}>
              Настрой под себя
            </div>
          </div>
          <div className="flex items-center gap-2">
            <input
              type="number"
              min={1}
              max={120}
              value={timerSettings.workMinutes}
              onChange={(e) =>
                setTimerSettings({
                  ...timerSettings,
                  workMinutes: Math.max(1, Number(e.target.value)),
                })
              }
              className="w-16 px-2 py-1 text-center font-mono text-[13px]"
              style={{
                background: 'var(--bg)',
                border: '1px solid var(--line)',
                borderRadius: 3,
                color: 'var(--text)',
              }}
            />
            <span className="text-[12px]" style={{ color: 'var(--text-faint)' }}>
              /
            </span>
            <input
              type="number"
              min={1}
              max={60}
              value={timerSettings.breakMinutes}
              onChange={(e) =>
                setTimerSettings({
                  ...timerSettings,
                  breakMinutes: Math.max(1, Number(e.target.value)),
                })
              }
              className="w-16 px-2 py-1 text-center font-mono text-[13px]"
              style={{
                background: 'var(--bg)',
                border: '1px solid var(--line)',
                borderRadius: 3,
                color: 'var(--text)',
              }}
            />
          </div>
        </div>
      </div>

      {/* ЗВУКИ */}
      <div
        className="mb-6"
        style={{
          background: 'var(--panel)',
          border: '1px solid var(--line)',
          borderRadius: 4,
        }}
      >
        <div
          className="px-6 py-3 border-b text-[12px]"
          style={{ borderColor: 'var(--line)', color: 'var(--text-faint)' }}
        >
          Звуки
        </div>

        <SettingsRow
          label="Начало работы"
          hint="Играет, когда перерыв закончился"
          control={
            <div className="flex items-center gap-2">
              <select
                value={timerSettings.workSound}
                onChange={(e) =>
                  setTimerSettings({ ...timerSettings, workSound: e.target.value })
                }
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
                  <option key={s.value} value={s.value}>
                    {s.label}
                  </option>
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
                onChange={(e) =>
                  setTimerSettings({ ...timerSettings, breakSound: e.target.value })
                }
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
                  <option key={s.value} value={s.value}>
                    {s.label}
                  </option>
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
      <div
        style={{
          background: 'var(--panel)',
          border: '1px solid var(--line)',
          borderRadius: 4,
        }}
      >
        <div
          className="px-6 py-3 border-b text-[12px]"
          style={{ borderColor: 'var(--line)', color: 'var(--text-faint)' }}
        >
          Уведомления
        </div>

        <SettingsRow
          label="Системные уведомления"
          hint="Всплывающие окна при завершении сессии и напоминаниях"
          control={
            <button
              onClick={() =>
                setTimerSettings({
                  ...timerSettings,
                  notificationsEnabled: !timerSettings.notificationsEnabled,
                })
              }
              style={{
                background: 'transparent',
                border: 'none',
                cursor: 'pointer',
                padding: 0,
              }}
            >
              <Toggle on={timerSettings.notificationsEnabled} />
            </button>
          }
        />

        <SettingsRow
          label="Напоминать о приоритетных задачах"
          control={<Toggle on={true} />}
        />
        <SettingsRow
          label="Еженедельный отчёт"
          hint="Каждое воскресенье в 19:00"
          control={<Toggle on={false} />}
        />
      </div>

      <div
        className="mt-6"
        style={{
          background: 'var(--panel)',
          border: '1px solid var(--line)',
          borderRadius: 4,
        }}
      >
        <div
          className="px-6 py-3 border-b text-[12px]"
          style={{ borderColor: 'var(--line)', color: 'var(--text-faint)' }}
        >
          Аккаунт
        </div>
        <div className="flex items-center justify-between px-6 py-5">
          <div>
            <div className="text-[14px]" style={{ color: 'var(--text)' }}>
              Вы вошли как
            </div>
            <div className="text-[12px] mt-0.5" style={{ color: 'var(--text-faint)' }}>
              {userEmail}
            </div>
          </div>
          <button
            onClick={onLogout}
            className="px-4 py-2 text-[12px] rounded transition-colors hover:bg-red-500/10"
            style={{
              color: 'var(--red)',
              border: '1px solid var(--line)',
              background: 'transparent',
            }}
          >
            Выйти
          </button>
        </div>
      </div>
    </div>
  );
};