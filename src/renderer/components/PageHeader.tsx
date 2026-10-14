import React from 'react';

interface Props {
  title: string;
  subtitle: string;
  action?: React.ReactNode;
  centered?: boolean;
}

export const PageHeader: React.FC<Props> = ({ title, subtitle, action, centered = false }) => {
    if (centered){
        return (
      <div className="flex flex-col items-center text-center mb-8 gap-4">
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
    }
    return(
        <div className="flex items-end justify-between mb-8">
    <div>
      <h1
        className="text-[26px] font-semibold tracking-tight"
        style={{ color: 'var(--text)' }}
      >
        {title}
      </h1>
      <p className="text-[13px] mt-1" style={{ color: 'var(--text-dim)' }}>
        {subtitle}
      </p>
    </div>
    {action}
  </div>
    );
};