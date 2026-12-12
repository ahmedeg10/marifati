'use client';

import ConfirmDeleteModal from '@/components/ConfirmDeleteModal';
import FolderFormModal from '@/components/FolderFormModal';
import MoveModal from '@/components/MoveModal';
import QuickAddSheet from '@/components/QuickAddSheet';
import { useStudyStore } from '@/context/StudyStoreContext';

/** يعرض النافذة المفتوحة حاليًا (الحالة مركزية في الـ Store). المفتاح يعيد تهيئة النموذج عند تغيّر الهدف. */
export default function DialogHost() {
  const { dialog } = useStudyStore();
  if (!dialog) return null;

  switch (dialog.type) {
    case 'folder-form':
      return dialog.mode === 'create' ? (
        <FolderFormModal key={`create:${dialog.parentId ?? 'root'}`} mode="create" parentId={dialog.parentId} />
      ) : (
        <FolderFormModal key={`edit:${dialog.folderId}`} mode="edit" folderId={dialog.folderId} />
      );
    case 'confirm-delete':
      return <ConfirmDeleteModal key={dialog.nodeId} nodeId={dialog.nodeId} />;
    case 'move':
      return <MoveModal key={dialog.nodeId} nodeId={dialog.nodeId} />;
    case 'quick-add':
      return <QuickAddSheet key={dialog.parentId ?? 'root'} parentId={dialog.parentId} />;
    default:
      return null;
  }
}
