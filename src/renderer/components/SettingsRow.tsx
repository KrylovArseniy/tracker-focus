import React from 'react';

interface Props {
  label: string;
  hint?: string;
  control: React.ReactNode;
}

export const SettingsRow: React.FC<Props> = ({ label, hint, control }) => (
  <div
    className="flex items-center justify-between px-6 py-5 border-b last:border-b-0"
    style={{ borderColor: 'var(--line-soft)' }}
  >
    <div>
      <div className="text-[14px]" style={{ color: 'var(--text)' }}>
        {label}
      </div>
      {hint && (
        <div className="text-[12px] mt-0.5" style={{ color: 'var(--text-faint)' }}>
          {hint}
        </div>
      )}
    </div>
    {control}
  </div>
);