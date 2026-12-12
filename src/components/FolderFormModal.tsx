'use client';

import { useState, type FormEvent } from 'react';
import { Check } from 'lucide-react';
import Modal from '@/components/Modal';
import { useStudyStore } from '@/context/StudyStoreContext';
import {
  DEFAULT_FOLDER_COLOR,
  DEFAULT_FOLDER_ICON,
  EMOJI_CHOICES,
  FOLDER_COLORS,
  FOLDER_COLOR_IDS,
  MAX_DESCRIPTION_LENGTH,
  MAX_TITLE_LENGTH,
} from '@/lib/constants';
import { getDisplayTitle } from '@/lib/text';
import type { FolderColor } from '@/types';

type Props =
  | { mode: 'create'; parentId: string | null }
  | { mode: 'edit'; folderId: string };

/** أول رمز إيموجي كامل من نص (يدعم الرموز المركّبة عبر Intl.Segmenter عند توفره). */
function firstEmoji(value: string): string {
  const text = value.trim();
  if (!text) return '';
  try {
    const segmenter = new Intl.Segmenter(undefined, { granularity: 'grapheme' });
    for (const part of segmenter.segment(text)) return part.segment;
  } catch {
    /* احتياطي أدناه */
  }
  return Array.from(text)[0] ?? '';
}

export default function FolderFormModal(props: Props) {
  const { getNode, getPath, createFolder, updateFolder, closeDialog } = useStudyStore();
  const editing = props.mode === 'edit' ? getNode(props.folderId) : undefined;
  const existing = editing && editing.type === 'folder' ? editing : null;
  const parentId = props.mode === 'create' ? props.parentId : null;

  const [title, setTitle] = useState(existing?.title ?? '');
  const [description, setDescription] = useState(existing?.description ?? '');
  const [icon, setIcon] = useState(existing?.icon ?? DEFAULT_FOLDER_ICON);
  const [color, setColor] = useState<FolderColor>(existing?.color ?? DEFAULT_FOLDER_COLOR);

  if (props.mode === 'edit' && !existing) {
    // القسم حُذف أثناء فتح النافذة
    queueMicrotask(closeDialog);
    return null;
  }

  const canSubmit = title.trim().length > 0;
  const hex = FOLDER_COLORS[color].hex;
  const location = parentId ? getPath(parentId).map((n) => getDisplayTitle(n)).join(' / ') : 'الرئيسية';

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (!canSubmit) return;
    if (props.mode === 'edit' && existing) {
      updateFolder(existing.id, { title, description, icon, color });
    } else {
      createFolder({ parentId, title, description, icon, color });
    }
    closeDialog();
  };

  return (
    <Modal title={props.mode === 'edit' ? 'تعديل القسم' : 'قسم جديد'} onClose={closeDialog}>
      <form onSubmit={onSubmit} className="space-y-5 p-5">
        {/* معاينة */}
        <div className="flex items-center gap-3 rounded-2xl border border-line bg-canvas p-3">
          <span
            className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl text-2xl"
            style={{ backgroundColor: `${hex}22`, boxShadow: `inset 0 0 0 1px ${hex}33` }}
            aria-hidden
          >
            {icon || DEFAULT_FOLDER_ICON}
          </span>
          <div className="min-w-0">
            <p dir="auto" className="truncate font-semibold">
              {title.trim() || 'اسم القسم'}
            </p>
            {props.mode === 'create' && (
              <p dir="auto" className="truncate text-xs text-ink-faint">
                سيُنشأ داخل: {location}
              </p>
            )}
          </div>
        </div>

        <div>
          <label htmlFor="folder-title" className="mb-1.5 block text-sm font-medium">
            اسم القسم
          </label>
          <input
            id="folder-title"
            dir="auto"
            data-autofocus
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            maxLength={MAX_TITLE_LENGTH}
            placeholder="مثال: السنة الأولى، تلخيص كتب، Vocabulary…"
            className="input"
            autoComplete="off"
            required
          />
        </div>

        <div>
          <label htmlFor="folder-desc" className="mb-1.5 block text-sm font-medium">
            وصف مختصر <span className="font-normal text-ink-faint">(اختياري)</span>
          </label>
          <textarea
            id="folder-desc"
            dir="auto"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            maxLength={MAX_DESCRIPTION_LENGTH}
            rows={2}
            placeholder="ما الذي سيحتويه هذا القسم؟"
            className="textarea"
          />
        </div>

        <fieldset>
          <legend className="mb-2 text-sm font-medium">الأيقونة</legend>
          <div className="grid grid-cols-8 gap-1 sm:grid-cols-10" role="radiogroup" aria-label="اختر أيقونة">
            {EMOJI_CHOICES.map((emoji) => (
              <button
                key={emoji}
                type="button"
                role="radio"
                aria-checked={icon === emoji}
                aria-label={`أيقونة ${emoji}`}
                onClick={() => setIcon(emoji)}
                className={`flex h-11 items-center justify-center rounded-xl text-xl transition-colors ${
                  icon === emoji ? 'bg-brand-soft ring-2 ring-brand' : 'hover:bg-muted'
                }`}
              >
                {emoji}
              </button>
            ))}
          </div>
          <div className="mt-2 flex items-center gap-2">
            <label htmlFor="folder-emoji" className="shrink-0 text-xs text-ink-soft">
              أو اكتب إيموجي:
            </label>
            <input
              id="folder-emoji"
              value=""
              onChange={(e) => {
                const picked = firstEmoji(e.target.value);
                if (picked) setIcon(picked);
              }}
              placeholder="😀"
              aria-label="إيموجي مخصص"
              className="input !w-24 text-center"
              autoComplete="off"
            />
          </div>
        </fieldset>

        <fieldset>
          <legend className="mb-2 text-sm font-medium">اللون</legend>
          <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="اختر لونًا">
            {FOLDER_COLOR_IDS.map((id) => (
              <button
                key={id}
                type="button"
                role="radio"
                aria-checked={color === id}
                aria-label={FOLDER_COLORS[id].label}
                title={FOLDER_COLORS[id].label}
                onClick={() => setColor(id)}
                className="flex h-11 w-11 items-center justify-center rounded-full ring-offset-2 ring-offset-card transition-shadow"
                style={{
                  backgroundColor: FOLDER_COLORS[id].hex,
                  boxShadow: color === id ? `0 0 0 2px rgb(var(--card)), 0 0 0 4px ${FOLDER_COLORS[id].hex}` : undefined,
                }}
              >
                {color === id && <Check size={18} className="text-white" aria-hidden />}
              </button>
            ))}
          </div>
        </fieldset>

        <div className="flex flex-col-reverse gap-2 pt-1 sm:flex-row sm:justify-end">
          <button type="button" className="btn btn-outline" onClick={closeDialog}>
            إلغاء
          </button>
          <button type="submit" className="btn btn-primary" disabled={!canSubmit}>
            {props.mode === 'edit' ? 'حفظ التعديلات' : 'إنشاء القسم'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
