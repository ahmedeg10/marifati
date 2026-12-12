'use client';

import { AlertTriangle, Check, Loader2 } from 'lucide-react';
import { useStudyStore } from '@/context/StudyStoreContext';

/** مؤشر الحفظ التلقائي. عند الفشل يصبح زرًا لإعادة المحاولة. */
export default function SaveIndicator() {
  const { saveStatus, saveError, retrySave } = useStudyStore();

  if (saveStatus === 'error') {
    return (
      <button
        type="button"
        onClick={retrySave}
        title={saveError ?? 'تعذّر الحفظ'}
        className="btn btn-danger-soft !px-3 text-sm"
      >
        <AlertTriangle size={16} aria-hidden />
        <span className="hidden sm:inline">تعذّر الحفظ — أعد المحاولة</span>
        <span className="sr-only sm:hidden">تعذّر الحفظ</span>
      </button>
    );
  }

  return (
    <span
      role="status"
      aria-live="polite"
      className="inline-flex h-11 items-center gap-1.5 px-2 text-xs text-ink-faint"
    >
      {saveStatus === 'saving' && (
        <>
          <Loader2 size={15} className="animate-spin" aria-hidden />
          <span className="hidden sm:inline">جارٍ الحفظ…</span>
          <span className="sr-only sm:hidden">جارٍ الحفظ</span>
        </>
      )}
      {saveStatus === 'saved' && (
        <>
          <Check size={15} aria-hidden />
          <span className="hidden sm:inline">تم الحفظ</span>
          <span className="sr-only sm:hidden">تم الحفظ</span>
        </>
      )}
    </span>
  );
}
