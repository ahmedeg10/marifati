'use client';

import { FilePlus, FolderPlus } from 'lucide-react';
import Modal from '@/components/Modal';
import { useStudyStore } from '@/context/StudyStoreContext';
import { useStudyActions } from '@/hooks/useStudyActions';
import { getDisplayTitle } from '@/lib/text';

/** ورقة الإضافة السريعة (زر + العائم على الجوال): قسم أو مذكرة بلمسة واحدة. */
export default function QuickAddSheet({ parentId }: { parentId: string | null }) {
  const { getPath, closeDialog } = useStudyStore();
  const { newFolder, newNote } = useStudyActions();
  const where = parentId ? getPath(parentId).map((n) => getDisplayTitle(n)).join(' / ') : 'الرئيسية';

  return (
    <Modal title="إضافة جديدة" onClose={closeDialog}>
      <div className="space-y-3 p-5">
        <p dir="auto" className="truncate text-sm text-ink-soft">
          في: {where}
        </p>
        <button
          type="button"
          data-autofocus
          className="flex min-h-[72px] w-full items-center gap-4 rounded-2xl border border-line bg-canvas px-4 text-start transition-colors hover:bg-muted"
          onClick={() => {
            closeDialog();
            newNote(parentId);
          }}
        >
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-soft text-brand">
            <FilePlus size={22} aria-hidden />
          </span>
          <span>
            <span className="block font-semibold">مذكرة جديدة</span>
            <span className="block text-sm text-ink-soft">اكتب شرحًا أو ملخصًا بتنسيق Markdown</span>
          </span>
        </button>
        <button
          type="button"
          className="flex min-h-[72px] w-full items-center gap-4 rounded-2xl border border-line bg-canvas px-4 text-start transition-colors hover:bg-muted"
          onClick={() => newFolder(parentId)}
        >
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-soft text-brand">
            <FolderPlus size={22} aria-hidden />
          </span>
          <span>
            <span className="block font-semibold">قسم جديد</span>
            <span className="block text-sm text-ink-soft">مادة، كتاب، كورس… ويمكن تعشيشه بلا حدود</span>
          </span>
        </button>
      </div>
    </Modal>
  );
}
