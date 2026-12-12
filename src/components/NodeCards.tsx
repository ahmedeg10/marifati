'use client';

import { memo, useMemo } from 'react';
import { Clock, FileText, Pin } from 'lucide-react';
import NodeMenu from '@/components/NodeMenu';
import { useStudyStore } from '@/context/StudyStoreContext';
import { FOLDER_COLORS } from '@/lib/constants';
import {
  formatFolderCount,
  formatNoteCount,
  formatRelativeTime,
  getDisplayTitle,
  makePreview,
  readingMinutes,
} from '@/lib/text';
import type { FolderNode, NoteNode } from '@/types';

/** بطاقة قسم: أيقونة ملوّنة بلمسة خفيفة + وصف + عدد العناصر المتداخلة. */
export const FolderCard = memo(function FolderCard({ folder }: { folder: FolderNode }) {
  const { goToFolder, getCounts } = useStudyStore();
  const counts = getCounts(folder.id);
  const hex = FOLDER_COLORS[folder.color].hex;
  const title = getDisplayTitle(folder);

  return (
    <div className="surface group relative p-5 transition duration-200 hover:-translate-y-0.5 hover:shadow-lift">
      <button
        type="button"
        onClick={() => goToFolder(folder.id)}
        className="block w-full rounded-xl text-start"
        aria-label={`فتح القسم ${title}`}
      >
        <span
          className="flex h-12 w-12 items-center justify-center rounded-2xl text-2xl"
          style={{ backgroundColor: `${hex}22`, boxShadow: `inset 0 0 0 1px ${hex}33` }}
          aria-hidden
        >
          {folder.icon}
        </span>
        <span dir="auto" className="mt-4 line-clamp-2 block text-lg font-semibold leading-snug">
          {title}
        </span>
        {folder.description && (
          <span dir="auto" className="mt-1.5 line-clamp-2 block text-sm leading-6 text-ink-soft">
            {folder.description}
          </span>
        )}
        <span className="mt-4 flex flex-wrap gap-2">
          <span className="chip">{formatFolderCount(counts.folders)}</span>
          <span className="chip">{formatNoteCount(counts.notes)}</span>
        </span>
      </button>
      <NodeMenu nodeId={folder.id} className="absolute end-2 top-2" />
    </div>
  );
});

interface NoteCardProps {
  note: NoteNode;
  /** مسار يظهر فوق العنوان (في نتائج البحث والمذكرات الأخيرة) */
  trail?: string;
}

/** بطاقة مذكرة: عنوان + معاينة + وسوم + وقت التعديل ومدة القراءة. */
export const NoteCard = memo(function NoteCard({ note, trail }: NoteCardProps) {
  const { goToNote } = useStudyStore();
  const preview = useMemo(() => makePreview(note.content, 170), [note.content]);
  const minutes = useMemo(() => readingMinutes(note.content), [note.content]);
  const title = getDisplayTitle(note);

  return (
    <div className="surface group relative p-5 transition duration-200 hover:-translate-y-0.5 hover:shadow-lift">
      <button
        type="button"
        onClick={() => goToNote(note.id)}
        className="block w-full rounded-xl text-start"
        aria-label={`فتح المذكرة ${title}`}
      >
        <span className="flex items-center gap-2 pe-12 text-xs text-ink-faint">
          <FileText size={15} aria-hidden />
          {note.isPinned && <Pin size={13} className="text-brand" aria-label="مثبّتة" />}
          {trail && (
            <span dir="auto" className="truncate">
              {trail}
            </span>
          )}
        </span>
        <span dir="auto" className="mt-3 line-clamp-2 block text-lg font-semibold leading-snug">
          {title}
        </span>
        {preview ? (
          <span dir="auto" className="mt-1.5 line-clamp-3 block text-sm leading-7 text-ink-soft">
            {preview}
          </span>
        ) : (
          <span className="mt-1.5 block text-sm text-ink-faint">مذكرة فارغة — افتحها وابدأ الكتابة</span>
        )}
        {note.tags.length > 0 && (
          <span className="mt-3 flex flex-wrap gap-1.5">
            {note.tags.slice(0, 3).map((tag) => (
              <span key={tag} dir="auto" className="chip">
                #{tag}
              </span>
            ))}
            {note.tags.length > 3 && <span className="chip">+{note.tags.length - 3}</span>}
          </span>
        )}
        <span className="mt-4 flex items-center gap-3 text-xs text-ink-faint">
          <span className="inline-flex items-center gap-1">
            <Clock size={13} aria-hidden />
            {formatRelativeTime(note.updatedAt)}
          </span>
          {minutes > 0 && <span>{minutes} د قراءة</span>}
        </span>
      </button>
      <NodeMenu nodeId={note.id} className="absolute end-2 top-2" />
    </div>
  );
});
