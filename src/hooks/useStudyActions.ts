'use client';

import { useCallback } from 'react';
import { useStudyStore } from '@/context/StudyStoreContext';

/** إجراءات الإنشاء المشتركة بين الشريط الجانبي وعرض القسم وزر + العائم. */
export function useStudyActions() {
  const { createNote, goToNote, openDialog } = useStudyStore();

  /** ينشئ مذكرة فارغة داخل قسم (null = الجذر) ويفتحها في وضع التعديل. */
  const newNote = useCallback(
    (parentId: string | null): string => {
      const id = createNote({ parentId });
      goToNote(id);
      return id;
    },
    [createNote, goToNote],
  );

  /** يفتح نافذة إنشاء قسم جديد داخل قسم (null = الجذر). */
  const newFolder = useCallback(
    (parentId: string | null) => openDialog({ type: 'folder-form', mode: 'create', parentId }),
    [openDialog],
  );

  return { newNote, newFolder };
}
