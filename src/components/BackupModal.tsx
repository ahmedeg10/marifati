'use client';

import { useMemo, useRef, useState, type ChangeEvent } from 'react';
import { AlertTriangle, CheckCircle2, Download, FileJson, RotateCcw, Trash2, Upload } from 'lucide-react';
import Modal from '@/components/Modal';
import { useStudyStore } from '@/context/StudyStoreContext';
import {
  buildBackupFilename,
  buildBackupJson,
  downloadTextFile,
  parseBackup,
  readFileAsText,
  readKey,
  writeKey,
  type ParsedBackup,
} from '@/lib/storage';
import { formatDate } from '@/lib/text';
import type { ImportMode } from '@/types';

const LAST_BACKUP_KEY = 'marifati:last-backup:v1';
const STORAGE_BUDGET_BYTES = 5 * 1024 * 1024; // حصة localStorage التقريبية في أغلب المتصفحات
const MAX_FILE_BYTES = 25 * 1024 * 1024;
const RESET_WORD = 'حذف';

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

type Message = { kind: 'success' | 'error'; text: string };

export default function BackupModal() {
  const { backupOpen, setBackupOpen } = useStudyStore();
  if (!backupOpen) return null;
  return <BackupModalInner onClose={() => setBackupOpen(false)} />;
}

function BackupModalInner({ onClose }: { onClose: () => void }) {
  const { nodes, totals, exportBackup, importBackup, restoreStarterContent, resetAll } = useStudyStore();
  const fileInput = useRef<HTMLInputElement>(null);

  const [message, setMessage] = useState<Message | null>(null);
  const [lastBackup, setLastBackup] = useState<string | null>(() => readKey(LAST_BACKUP_KEY));

  const [picked, setPicked] = useState<{ name: string; text: string; parsed: ParsedBackup } | null>(null);
  const [mode, setMode] = useState<ImportMode>('merge');
  const [confirmReplace, setConfirmReplace] = useState(false);

  const [confirmRestore, setConfirmRestore] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const [resetText, setResetText] = useState('');

  const usedBytes = useMemo(() => buildBackupJson(nodes).length * 2, [nodes]);
  const usedPercent = Math.min(100, Math.round((usedBytes / STORAGE_BUDGET_BYTES) * 100));

  /* ---------- تصدير ---------- */
  const onExport = () => {
    try {
      downloadTextFile(buildBackupFilename(), exportBackup());
      const stamp = String(Date.now());
      writeKey(LAST_BACKUP_KEY, stamp);
      setLastBackup(stamp);
      setMessage({ kind: 'success', text: 'تم إنشاء ملف النسخة الاحتياطية. احفظه في مكان آمن (Drive أو البريد).' });
    } catch {
      setMessage({ kind: 'error', text: 'تعذّر إنشاء الملف. حاول مرة أخرى.' });
    }
  };

  /* ---------- اختيار ملف للاستيراد ---------- */
  const onPickFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    setMessage(null);
    setConfirmReplace(false);
    if (file.size > MAX_FILE_BYTES) {
      setPicked(null);
      setMessage({ kind: 'error', text: 'الملف كبير جدًا (الحد 25 ميغابايت).' });
      return;
    }
    try {
      const text = await readFileAsText(file);
      const parsed = parseBackup(text);
      if (!parsed.ok) {
        setPicked(null);
        setMessage({ kind: 'error', text: parsed.error });
        return;
      }
      setPicked({ name: file.name, text, parsed });
    } catch {
      setPicked(null);
      setMessage({ kind: 'error', text: 'تعذّرت قراءة الملف.' });
    }
  };

  const onImport = () => {
    if (!picked) return;
    if (mode === 'replace' && !confirmReplace) return;
    const result = importBackup(picked.text, mode);
    setPicked(null);
    setConfirmReplace(false);
    if (!result.ok) {
      setMessage({ kind: 'error', text: result.error });
      return;
    }
    const base = `تم الاستيراد: ${result.folders} قسم و${result.notes} مذكرة${
      result.skipped > 0 ? ` (تم تجاهل ${result.skipped} عنصرًا غير صالح)` : ''
    }.`;
    setMessage(
      result.persisted
        ? { kind: 'success', text: base }
        : { kind: 'error', text: `${base} لكن تعذّر الحفظ في المتصفح (المساحة ممتلئة)؛ صدّر نسخة الآن.` },
    );
  };

  const previewCounts = useMemo(() => {
    if (!picked || !picked.parsed.ok) return null;
    let folders = 0;
    let notes = 0;
    for (const n of picked.parsed.nodes) {
      if (n.type === 'folder') folders += 1;
      else notes += 1;
    }
    return { folders, notes };
  }, [picked]);

  return (
    <Modal title="النسخ الاحتياطي والاستعادة" onClose={onClose} panelClassName="!max-w-xl">
      <div className="space-y-6 p-5">
        {message && (
          <div
            role={message.kind === 'error' ? 'alert' : 'status'}
            className={`flex items-start gap-2.5 rounded-2xl p-3.5 text-sm leading-6 ${
              message.kind === 'error' ? 'bg-danger-soft text-danger' : 'bg-brand-soft text-brand'
            }`}
          >
            {message.kind === 'error' ? (
              <AlertTriangle size={18} className="mt-0.5 shrink-0" aria-hidden />
            ) : (
              <CheckCircle2 size={18} className="mt-0.5 shrink-0" aria-hidden />
            )}
            <p>{message.text}</p>
          </div>
        )}

        {/* ---------- التصدير ---------- */}
        <section aria-labelledby="backup-export">
          <h3 id="backup-export" className="mb-1 font-semibold">
            تصدير نسخة احتياطية
          </h3>
          <p className="mb-3 text-sm leading-6 text-ink-soft">
            بياناتك محفوظة داخل هذا المتصفح فقط. الملف يحوي {totals.notes} مذكرة و{totals.folders} قسمًا، ويمكنك
            استيراده على أي جهاز آخر.
          </p>
          <button type="button" className="btn btn-primary w-full sm:w-auto" onClick={onExport}>
            <Download size={18} aria-hidden /> تصدير JSON
          </button>
          <p className="mt-2 text-xs text-ink-faint">
            {lastBackup && Number.isFinite(Number(lastBackup))
              ? `آخر نسخة: ${formatDate(Number(lastBackup))}`
              : 'لم تُصدّر نسخة احتياطية من هذا الجهاز بعد.'}
          </p>

          <div className="mt-4">
            <div className="mb-1 flex justify-between text-xs text-ink-faint">
              <span>مساحة التخزين المستخدمة</span>
              <span dir="ltr">
                {formatBytes(usedBytes)} / ~5 MB
              </span>
            </div>
            <div
              className="h-2 overflow-hidden rounded-full bg-muted"
              role="progressbar"
              aria-valuenow={usedPercent}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label="نسبة المساحة المستخدمة"
            >
              <div
                className={`h-full rounded-full ${usedPercent > 70 ? 'bg-danger' : 'bg-brand'}`}
                style={{ width: `${Math.max(usedPercent, 1)}%` }}
              />
            </div>
            {usedPercent > 70 && (
              <p className="mt-1.5 text-xs text-danger">اقتربت من الحد الأقصى؛ صدّر نسخة واحذف ما لا تحتاجه.</p>
            )}
          </div>
        </section>

        <hr className="border-line" />

        {/* ---------- الاستيراد ---------- */}
        <section aria-labelledby="backup-import">
          <h3 id="backup-import" className="mb-1 font-semibold">
            استيراد من ملف
          </h3>
          <p className="mb-3 text-sm leading-6 text-ink-soft">اختر ملف JSON سبق أن صدّرته من «معرفتي».</p>

          <input
            ref={fileInput}
            type="file"
            accept="application/json,.json"
            className="sr-only"
            onChange={onPickFile}
            aria-label="اختيار ملف النسخة الاحتياطية"
            tabIndex={-1}
          />
          <button type="button" className="btn btn-outline w-full sm:w-auto" onClick={() => fileInput.current?.click()}>
            <Upload size={18} aria-hidden /> اختيار ملف…
          </button>

          {picked && previewCounts && (
            <div className="mt-4 space-y-4 rounded-2xl border border-line bg-canvas p-4">
              <p className="flex items-center gap-2 text-sm font-medium">
                <FileJson size={18} className="text-ink-faint" aria-hidden />
                <span dir="ltr" className="truncate">
                  {picked.name}
                </span>
              </p>
              <p className="text-sm text-ink-soft">
                يحتوي على {previewCounts.folders} قسم و{previewCounts.notes} مذكرة
                {picked.parsed.ok && picked.parsed.skipped > 0 ? ` (وسيُتجاهل ${picked.parsed.skipped} عنصر غير صالح)` : ''}.
              </p>

              <div role="radiogroup" aria-label="طريقة الاستيراد" className="space-y-2">
                {(
                  [
                    { id: 'merge', title: 'دمج مع بياناتي', hint: 'يُبقي كل ما لديك، وعند تطابق العنصر يفوز الأحدث تعديلًا.' },
                    { id: 'replace', title: 'استبدال كل شيء', hint: 'يمسح بياناتك الحالية ويضع محتوى الملف مكانها.' },
                  ] as const
                ).map((option) => (
                  <label
                    key={option.id}
                    className={`flex min-h-[56px] cursor-pointer items-start gap-3 rounded-xl border p-3 transition-colors ${
                      mode === option.id ? 'border-brand bg-brand-soft' : 'border-line hover:bg-muted'
                    }`}
                  >
                    <input
                      type="radio"
                      name="import-mode"
                      checked={mode === option.id}
                      onChange={() => {
                        setMode(option.id);
                        setConfirmReplace(false);
                      }}
                      className="mt-1 h-4 w-4 accent-[rgb(var(--brand))]"
                    />
                    <span>
                      <span className="block text-sm font-medium">{option.title}</span>
                      <span className="block text-xs leading-5 text-ink-soft">{option.hint}</span>
                    </span>
                  </label>
                ))}
              </div>

              {mode === 'replace' && (
                <label className="flex min-h-[44px] cursor-pointer items-start gap-3 rounded-xl bg-danger-soft p-3 text-sm text-danger">
                  <input
                    type="checkbox"
                    checked={confirmReplace}
                    onChange={(e) => setConfirmReplace(e.target.checked)}
                    className="mt-0.5 h-4 w-4 accent-[rgb(var(--danger))]"
                  />
                  <span>أفهم أن بياناتي الحالية ستُستبدل بالكامل (يُنصح بتصدير نسخة منها أولًا).</span>
                </label>
              )}

              <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                <button type="button" className="btn btn-outline" onClick={() => setPicked(null)}>
                  إلغاء
                </button>
                <button
                  type="button"
                  className={`btn ${mode === 'replace' ? 'btn-danger' : 'btn-primary'}`}
                  disabled={mode === 'replace' && !confirmReplace}
                  onClick={onImport}
                >
                  استيراد الآن
                </button>
              </div>
            </div>
          )}
        </section>

        <hr className="border-line" />

        {/* ---------- المحتوى التجريبي / المسح ---------- */}
        <section aria-labelledby="backup-data" className="space-y-4">
          <h3 id="backup-data" className="font-semibold">
            إدارة البيانات
          </h3>

          <div className="rounded-2xl border border-line p-4">
            <p className="text-sm font-medium">استعادة المحتوى التجريبي</p>
            <p className="mt-1 text-xs leading-5 text-ink-soft">
              يعيد إضافة الأمثلة (نظم المعلومات، البرمجة، العادات الذرية…) دون المساس ببقية بياناتك. أي تعديل أجريته على
              الأمثلة نفسها سيُستبدل.
            </p>
            {confirmRestore ? (
              <div className="mt-3 flex flex-wrap gap-2">
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => {
                    restoreStarterContent();
                    setConfirmRestore(false);
                    setMessage({ kind: 'success', text: 'تمت استعادة المحتوى التجريبي.' });
                  }}
                >
                  تأكيد الاستعادة
                </button>
                <button type="button" className="btn btn-outline" onClick={() => setConfirmRestore(false)}>
                  إلغاء
                </button>
              </div>
            ) : (
              <button type="button" className="btn btn-outline mt-3" onClick={() => setConfirmRestore(true)}>
                <RotateCcw size={17} aria-hidden /> استعادة المحتوى التجريبي
              </button>
            )}
          </div>

          <div className="rounded-2xl border border-danger/30 p-4">
            <p className="text-sm font-medium text-danger">مسح كل البيانات</p>
            <p className="mt-1 text-xs leading-5 text-ink-soft">يحذف كل الأقسام والمذكرات من هذا المتصفح نهائيًا.</p>
            {confirmReset ? (
              <div className="mt-3 space-y-3">
                <label htmlFor="reset-confirm" className="block text-xs text-ink-soft">
                  اكتب كلمة «{RESET_WORD}» للتأكيد:
                </label>
                <input
                  id="reset-confirm"
                  dir="auto"
                  value={resetText}
                  onChange={(e) => setResetText(e.target.value)}
                  className="input"
                  autoComplete="off"
                />
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    className="btn btn-danger"
                    disabled={resetText.trim() !== RESET_WORD}
                    onClick={() => {
                      resetAll();
                      setConfirmReset(false);
                      setResetText('');
                      setMessage({ kind: 'success', text: 'تم مسح كل البيانات.' });
                    }}
                  >
                    <Trash2 size={17} aria-hidden /> مسح نهائيًا
                  </button>
                  <button
                    type="button"
                    className="btn btn-outline"
                    onClick={() => {
                      setConfirmReset(false);
                      setResetText('');
                    }}
                  >
                    إلغاء
                  </button>
                </div>
              </div>
            ) : (
              <button type="button" className="btn btn-danger-soft mt-3" onClick={() => setConfirmReset(true)}>
                <Trash2 size={17} aria-hidden /> مسح كل البيانات…
              </button>
            )}
          </div>
        </section>
      </div>
    </Modal>
  );
}
