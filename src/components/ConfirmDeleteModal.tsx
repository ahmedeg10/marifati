'use client';

import { AlertTriangle, FileText, Folder } from 'lucide-react';
import Modal from '@/components/Modal';
import { useStudyStore } from '@/context/StudyStoreContext';
import { getDisplayTitle } from '@/lib/text';

/** تأكيد الحذف. حذف القسم تتابعي، ويعرض العدد الدقيق للعناصر المتداخلة التي ستُحذف. */
export default function ConfirmDeleteModal({ nodeId }: { nodeId: string }) {
  const { getNode, getCounts, deleteNode, closeDialog, setBackupOpen } = useStudyStore();
  const node = getNode(nodeId);

  if (!node) {
    queueMicrotask(closeDialog);
    return null;
  }

  const title = getDisplayTitle(node);
  const nested = node.type === 'folder' ? getCounts(node.id) : { folders: 0, notes: 0, total: 0 };

  const confirm = () => {
    deleteNode(node.id);
    closeDialog();
  };

  return (
    <Modal title={node.type === 'folder' ? 'حذف القسم' : 'حذف المذكرة'} onClose={closeDialog}>
      <div className="space-y-5 p-5">
        <div className="flex items-start gap-3">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-danger-soft text-danger">
            <AlertTriangle size={22} aria-hidden />
          </span>
          <div className="min-w-0">
            <p className="leading-7">
              {node.type === 'folder' ? 'سيتم حذف القسم ' : 'سيتم حذف المذكرة '}
              <strong dir="auto" className="font-semibold">
                «{title}»
              </strong>{' '}
              نهائيًا
              {node.type === 'folder' && nested.total > 0 ? ' مع كل ما بداخله.' : '.'}
            </p>
            <p className="mt-1 text-sm text-ink-soft">لا يمكن التراجع عن هذا الإجراء.</p>
          </div>
        </div>

        {node.type === 'folder' &&
          (nested.total > 0 ? (
            <div>
              <p className="mb-2 text-sm font-medium">العناصر المتداخلة التي ستُحذف معه:</p>
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-2xl border border-line bg-canvas p-4 text-center" data-testid="nested-folders">
                  <Folder size={20} className="mx-auto text-ink-faint" aria-hidden />
                  <p className="mt-1 text-2xl font-bold">{nested.folders}</p>
                  <p className="text-xs text-ink-soft">{nested.folders === 1 ? 'قسم فرعي' : 'أقسام فرعية'}</p>
                </div>
                <div className="rounded-2xl border border-line bg-canvas p-4 text-center" data-testid="nested-notes">
                  <FileText size={20} className="mx-auto text-ink-faint" aria-hidden />
                  <p className="mt-1 text-2xl font-bold">{nested.notes}</p>
                  <p className="text-xs text-ink-soft">{nested.notes === 1 ? 'مذكرة' : 'مذكرات'}</p>
                </div>
              </div>
            </div>
          ) : (
            <p className="rounded-2xl border border-line bg-canvas p-3 text-sm text-ink-soft">
              هذا القسم فارغ، لن يُحذف أي شيء آخر.
            </p>
          ))}

        <button
          type="button"
          className="text-sm text-brand underline underline-offset-4"
          onClick={() => {
            closeDialog();
            setBackupOpen(true);
          }}
        >
          تصدير نسخة احتياطية أولًا
        </button>

        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <button type="button" className="btn btn-outline" data-autofocus onClick={closeDialog}>
            إلغاء
          </button>
          <button type="button" className="btn btn-danger" onClick={confirm}>
            حذف نهائيًا
          </button>
        </div>
      </div>
    </Modal>
  );
}
