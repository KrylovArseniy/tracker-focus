import React from 'react';
import { AlertCircle } from 'lucide-react';

interface Props {
  isOpen: boolean;
  title: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  onConfirm: () => void;
  onCancel: () => void;
}

export const ConfirmModal: React.FC<Props> = ({
  isOpen,
  title,
  message,
  confirmText = 'Удалить',
  cancelText = 'Отмена',
  onConfirm,
  onCancel,
}) => {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 flex items-center justify-center z-[100]"
      style={{ background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(2px)' }}
      onClick={onCancel}
    >
      <div
        className="w-[400px] p-6 flex flex-col gap-4"
        style={{
          background: 'var(--panel)',
          border: '1px solid var(--line)',
          borderRadius: 6,
          boxShadow: '0 10px 30px rgba(0,0,0,0.5)',
        }}
        onClick={(e) => e.stopPropagation()} // Чтобы клик внутри не закрывал окно
      >
        <div className="flex items-center gap-3">
          <div
            className="flex items-center justify-center shrink-0"
            style={{ width: 32, height: 32, borderRadius: '50%', background: 'rgba(255,107,107,0.1)' }}
          >
            <AlertCircle size={18} color="var(--red)" />
          </div>
          <h3 className="text-[16px] font-semibold" style={{ color: 'var(--text)' }}>
            {title}
          </h3>
        </div>

        <p className="text-[13px] leading-relaxed" style={{ color: 'var(--text-dim)' }}>
          {message}
        </p>

        <div className="flex justify-end gap-3 mt-2">
          <button
            onClick={onCancel}
            className="px-4 py-2 text-[13px]"
            style={{
              background: 'transparent',
              color: 'var(--text-dim)',
              border: '1px solid var(--line)',
              borderRadius: 3,
            }}
          >
            {cancelText}
          </button>
          <button
            onClick={onConfirm}
            className="px-4 py-2 text-[13px] font-semibold"
            style={{
              background: 'var(--red)',
              color: '#fff',
              border: 'none',
              borderRadius: 3,
            }}
          >
            {confirmText}
          </button>
        </div>
      </div>
    </div>
  );
};