'use client';

import { useRef, useState } from 'react';
import { FileText, FolderInput, FolderPlus, MoreVertical, Pencil, Pin, PinOff, Trash2 } from 'lucide-react';
import { useStudyStore } from '@/context/StudyStoreContext';
import { useDismiss } from '@/hooks/useDismiss';
import { useStudyActions } from '@/hooks/useStudyActions';

interface NodeMenuProps {
  nodeId: string;
  className?: string;
}

/** قائمة الإجراءات (⋮) لقسم أو مذكرة: تعديل / إضافة / تثبيت / نقل / حذف. */
export default function NodeMenu({ nodeId, className = '' }: NodeMenuProps) {
  const { getNode, togglePin, openDialog } = useStudyStore();
  const { newFolder, newNote } = useStudyActions();
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);
  useDismiss(wrapRef, open, () => setOpen(false));

  const node = getNode(nodeId);
  if (!node) return null;

  const run = (action: () => void) => () => {
    setOpen(false);
    action();
  };

  const itemClass =
    'flex min-h-[44px] w-full items-center gap-3 rounded-xl px-3 text-start text-[0.93rem] transition-colors hover:bg-muted';

  return (
    <div ref={wrapRef} className={className.includes('absolute') ? className : `relative ${className}`}>
      <button
        type="button"
        className={`icon-btn ${open ? 'icon-btn-active' : ''}`}
        onClick={() => setOpen((v) => !v)}
        aria-label="المزيد من الإجراءات"
        aria-haspopup="menu"
        aria-expanded={open}
      >
        <MoreVertical size={19} />
      </button>

      {open && (
        <div
          role="menu"
          className="surface absolute end-0 top-full z-30 mt-1 w-56 animate-scale-in p-1.5 shadow-lift"
        >
          {node.type === 'folder' ? (
            <>
              <button
                type="button"
                role="menuitem"
                className={itemClass}
                onClick={run(() => openDialog({ type: 'folder-form', mode: 'edit', folderId: node.id }))}
              >
                <Pencil size={17} aria-hidden /> تعديل القسم
              </button>
              <button type="button" role="menuitem" className={itemClass} onClick={run(() => newFolder(node.id))}>
                <FolderPlus size={17} aria-hidden /> قسم فرعي جديد
              </button>
              <button type="button" role="menuitem" className={itemClass} onClick={run(() => newNote(node.id))}>
                <FileText size={17} aria-hidden /> مذكرة جديدة هنا
              </button>
            </>
          ) : (
            <button type="button" role="menuitem" className={itemClass} onClick={run(() => togglePin(node.id))}>
              {node.isPinned ? <PinOff size={17} aria-hidden /> : <Pin size={17} aria-hidden />}
              {node.isPinned ? 'إلغاء التثبيت' : 'تثبيت في الأعلى'}
            </button>
          )}
          <button
            type="button"
            role="menuitem"
            className={itemClass}
            onClick={run(() => openDialog({ type: 'move', nodeId: node.id }))}
          >
            <FolderInput size={17} aria-hidden /> نقل إلى…
          </button>
          <div className="my-1 border-t border-line" />
          <button
            type="button"
            role="menuitem"
            className={`${itemClass} text-danger hover:bg-danger-soft`}
            onClick={run(() => openDialog({ type: 'confirm-delete', nodeId: node.id }))}
          >
            <Trash2 size={17} aria-hidden /> {node.type === 'folder' ? 'حذف القسم' : 'حذف المذكرة'}
          </button>
        </div>
      )}
    </div>
  );
}
