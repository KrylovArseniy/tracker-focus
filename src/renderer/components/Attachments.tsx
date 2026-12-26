import React, { useCallback, useEffect, useState } from 'react';
import { FolderOpen, Paperclip, X } from 'lucide-react';
import type { Attachment } from '../types';

const report = (error: unknown) =>
  window.alert(error instanceof Error ? error.message : String(error));

interface ListProps {
  items: Attachment[];
  onChanged: () => void;
}

/** Список файлов: открыть, показать в папке, удалить. */
export const AttachmentList: React.FC<ListProps> = ({ items, onChanged }) => (
  <>
    {items.length === 0 && (
      <div className="text-[12px]" style={{ color: 'var(--text-faint)' }}>
        Файлов пока нет
      </div>
    )}
    {items.map((file) => (
      <div key={file.id} className="flex items-center gap-3 py-1.5 text-[12px]">
        <button
          onClick={async () => {
            if (!(await window.api.openAttachment(file.id))) report('Не удалось открыть файл');
          }}
          className="flex-1 truncate text-left underline"
          style={{ color: 'var(--text)' }}
          title="Открыть файл"
        >
          {file.name}
        </button>
        <button
          onClick={async () => {
            if (!(await window.api.revealAttachment(file.id))) report('Файл не найден на диске');
          }}
          style={{ color: 'var(--text-faint)' }}
          title="Показать в папке"
        >
          <FolderOpen size={14} />
        </button>
        <button
          onClick={async () => {
            await window.api.deleteAttachment(file.id).catch(report);
            onChanged();
          }}
          style={{ color: 'var(--text-faint)' }}
          title="Удалить файл"
        >
          <X size={12} />
        </button>
      </div>
    ))}
  </>
);

/** Скрепка в строке задачи: по клику открывает список её файлов. */
export const TaskFiles: React.FC<{ taskId: string }> = ({ taskId }) => {
  const [items, setItems] = useState<Attachment[]>([]);
  const [open, setOpen] = useState(false);

  const load = useCallback(() => {
    void window.api.getAttachments(null, taskId).then(setItems).catch(report);
  }, [taskId]);

  useEffect(load, [load]);

  const add = async () => {
    try {
      const paths = await window.api.selectAttachments();
      if (paths.length) await window.api.addAttachments(null, taskId, paths);
    } catch (error) {
      report(error);
    }
    load();
  };

  return (
    <div className="relative">
      <button
        onClick={() => setOpen(!open)}
        className="flex items-center gap-1"
        style={{ color: open ? 'var(--amber)' : 'var(--text-faint)' }}
        title="Файлы задачи"
      >
        <Paperclip size={14} />
        {items.length > 0 && <span className="text-[11px]">{items.length}</span>}
      </button>
      {open && (
        <div
          className="absolute right-0 z-20 mt-2 p-3 w-72"
          style={{ background: 'var(--bg)', border: '1px solid var(--line)', borderRadius: 3 }}
        >
          <AttachmentList items={items} onChanged={load} />
          <button onClick={add} className="mt-2 text-[12px]" style={{ color: 'var(--amber)' }}>
            + Прикрепить файл
          </button>
        </div>
      )}
    </div>
  );
};
