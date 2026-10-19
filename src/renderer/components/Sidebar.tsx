import React from 'react';
import { ChevronLeft, ChevronRight, Flame, Clock } from 'lucide-react';
import { NAV } from '../constants';
import type { PageKey } from '../types';

interface Props {
  page: PageKey;
  setPage: (page: PageKey) => void;
  collapsed: boolean;
  setCollapsed: (collapsed: boolean) => void;
  tasksToday: number;
  streak: number;
}

export const Sidebar: React.FC<Props> = ({
  page,
  setPage,
  collapsed,
  setCollapsed,
  tasksToday,
  streak,
}) => {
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
            style={{
              width: 26,
              height: 26,
              borderRadius: 3,
              border: '1.5px solid var(--amber)',
            }}
          >
            <div
              style={{
                width: 8,
                height: 8,
                borderRadius: '50%',
                background: 'var(--amber)',
              }}
            />
          </div>
          {!collapsed && (
            <span
              className="text-[15px] font-semibold tracking-tight"
              style={{ color: 'var(--text)' }}
            >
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
                  style={{
                    background: 'var(--amber)',
                    color: '#16130a',
                    borderRadius: 3,
                  }}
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
              <span
                className="flex items-center gap-1.5 text-[11px]"
                style={{ color: 'var(--text-faint)' }}
              >
                <Flame size={12} color="var(--amber)" /> Стрик
              </span>
              <span className="font-mono text-[12px]" style={{ color: 'var(--amber)' }}>
                {streak} дней
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span
                className="flex items-center gap-1.5 text-[11px]"
                style={{ color: 'var(--text-faint)' }}
              >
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