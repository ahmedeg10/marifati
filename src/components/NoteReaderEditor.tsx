'use client';

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
} from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Clock,
  Maximize2,
  Minimize2,
  Pencil,
  Pin,
  PinOff,
} from 'lucide-react';
import EditorToolbar from '@/components/EditorToolbar';
import MarkdownView from '@/components/MarkdownView';
import NodeMenu from '@/components/NodeMenu';
import ReaderControls from '@/components/ReaderControls';
import TagsEditor from '@/components/TagsEditor';
import { useStudyStore } from '@/context/StudyStoreContext';
import { DEFAULT_NOTE_TITLE, READER_FONT_SIZES, READER_LINE_HEIGHTS } from '@/lib/constants';
import { toggleBold, toggleTaskAt, type EditOp } from '@/lib/markdown';
import { countWords, formatDate, formatRelativeTime, getDisplayTitle, readingMinutes } from '@/lib/text';
import type { NoteNode } from '@/types';

type Mode = 'read' | 'edit';

/**
 * قارئ المذكرة + المحرر:
 *  - وضع القراءة / وضع التعديل / وضع التركيز (ملء الشاشة بلا شريط جانبي)
 *  - ضوابط الطباعة: حجم الخط وتباعد الأسطر
 *  - محرر Markdown بشريط تنسيق (H1/H2/H3، عريض، قوائم، صندوق ملاحظة، جدول، كود)
 * يُركَّب بمفتاح key={note.id} فتُعاد تهيئة الحالة لكل مذكرة.
 */
export default function NoteReaderEditor({ note }: { note: NoteNode }) {
  const {
    updateNote,
    togglePin,
    settings,
    focusMode,
    setFocusMode,
    getNode,
    getChildren,
    goToFolder,
    goToNote,
  } = useStudyStore();

  // مذكرة جديدة وفارغة تُفتح مباشرة للتعديل مع تركيز على العنوان
  const [isFresh] = useState(() => note.content.trim() === '');
  const [mode, setMode] = useState<Mode>(() => (note.content.trim() === '' ? 'edit' : 'read'));

  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const pendingSelection = useRef<[number, number] | null>(null);

  /* ---------- طباعة القراءة ---------- */
  const proseStyle = useMemo(() => {
    const size = READER_FONT_SIZES.find((s) => s.id === settings.readerFontSize)?.size ?? '1.0625rem';
    const leading = READER_LINE_HEIGHTS.find((l) => l.id === settings.readerLineHeight)?.value ?? 1.8;
    return { '--reader-size': size, '--reader-leading': String(leading) } as CSSProperties;
  }, [settings.readerFontSize, settings.readerLineHeight]);

  /* ---------- معلومات المذكرة ---------- */
  const parentNode = note.parentId ? getNode(note.parentId) : undefined;
  const parentFolder = parentNode && parentNode.type === 'folder' ? parentNode : null;
  const words = useMemo(() => countWords(note.content), [note.content]);
  const minutes = useMemo(() => readingMinutes(note.content), [note.content]);
  const startsWithH1 = /^\s*#\s+\S/.test(note.content);
  const title = getDisplayTitle(note);

  const siblings = getChildren(note.parentId).filter((n): n is NoteNode => n.type === 'note');
  const position = siblings.findIndex((n) => n.id === note.id);
  const prevNote = position > 0 ? siblings[position - 1] : null;
  const nextNote = position >= 0 && position < siblings.length - 1 ? siblings[position + 1] : null;

  /* ---------- Esc يخرج من وضع التركيز ---------- */
  useEffect(() => {
    if (!focusMode) return;
    const onKey = (event: globalThis.KeyboardEvent) => {
      if (event.key === 'Escape' && !document.querySelector('[data-modal="true"]')) setFocusMode(false);
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [focusMode, setFocusMode]);

  /* ---------- المحرر: تمدّد تلقائي + استعادة التحديد بعد التنسيق ---------- */
  useLayoutEffect(() => {
    const el = textareaRef.current;
    if (!el || mode !== 'edit') return;
    el.style.height = 'auto';
    el.style.height = `${el.scrollHeight}px`;
  }, [note.content, mode]);

  useLayoutEffect(() => {
    const el = textareaRef.current;
    const selection = pendingSelection.current;
    if (!el || !selection) return;
    pendingSelection.current = null;
    el.focus({ preventScroll: true });
    el.setSelectionRange(selection[0], selection[1]);
  }, [note.content]);

  const applyEdit = useCallback(
    (op: EditOp) => {
      const el = textareaRef.current;
      if (!el) return;
      const result = op(note.content, el.selectionStart, el.selectionEnd);
      if (result.text === note.content) {
        el.focus({ preventScroll: true });
        el.setSelectionRange(result.selStart, result.selEnd);
        return;
      }
      pendingSelection.current = [result.selStart, result.selEnd];
      updateNote(note.id, { content: result.text });
    },
    [note.content, note.id, updateNote],
  );

  const onEditorKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if ((event.ctrlKey || event.metaKey) && !event.altKey && (event.code === 'KeyB' || event.key === 'b')) {
      event.preventDefault();
      applyEdit(toggleBold);
    }
  };

  /* ---------- تبديل مهمة ☑ من وضع القراءة ---------- */
  const onToggleTask = useCallback(
    (offset: number) => {
      const next = toggleTaskAt(note.content, offset);
      if (next !== null) updateNote(note.id, { content: next });
    },
    [note.content, note.id, updateNote],
  );

  const switchMode = (next: Mode) => {
    setMode(next);
  };

  /* ---------- الأجزاء المشتركة ---------- */
  const modeToggle = (
    <div role="group" aria-label="وضع العرض" className="inline-flex rounded-xl border border-line bg-card p-0.5">
      {(
        [
          { id: 'read', short: 'قراءة', full: 'وضع القراءة', icon: BookOpen },
          { id: 'edit', short: 'تعديل', full: 'وضع التعديل', icon: Pencil },
        ] as const
      ).map((item) => {
        const active = mode === item.id;
        const Icon = item.icon;
        return (
          <button
            key={item.id}
            type="button"
            aria-pressed={active}
            onClick={() => switchMode(item.id)}
            className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-[0.65rem] px-3 text-sm font-medium transition-colors ${
              active ? 'bg-brand text-brand-fg' : 'text-ink-soft hover:text-ink'
            }`}
          >
            <Icon size={16} aria-hidden />
            <span className="sm:hidden">{item.short}</span>
            <span className="hidden sm:inline">{item.full}</span>
          </button>
        );
      })}
    </div>
  );

  return (
    <div className="flex min-h-full flex-col">
      {/* ================= الشريط العلوي (يبقى ظاهرًا أثناء التمرير) ================= */}
      <div
        className={`sticky top-0 z-20 border-b border-line/70 bg-canvas/90 backdrop-blur ${
          focusMode ? 'pt-safe' : ''
        }`}
      >
        <div className="mx-auto flex max-w-content items-center gap-1.5 px-3 py-1.5 sm:px-6">
          {modeToggle}
          <div className="flex-1" />

          {mode === 'read' && <ReaderControls />}

          <button
            type="button"
            className={`icon-btn ${note.isPinned ? 'icon-btn-active' : ''}`}
            onClick={() => togglePin(note.id)}
            aria-pressed={note.isPinned}
            aria-label={note.isPinned ? 'إلغاء تثبيت المذكرة' : 'تثبيت المذكرة'}
            title={note.isPinned ? 'إلغاء التثبيت' : 'تثبيت في أعلى القسم'}
          >
            {note.isPinned ? <PinOff size={19} /> : <Pin size={19} />}
          </button>

          <button
            type="button"
            className={`${focusMode ? 'btn btn-soft' : 'icon-btn'}`}
            onClick={() => setFocusMode(!focusMode)}
            aria-pressed={focusMode}
            aria-label={focusMode ? 'إنهاء وضع التركيز' : 'وضع التركيز'}
            title={focusMode ? 'إنهاء وضع التركيز (Esc)' : 'وضع التركيز: ملء الشاشة بلا مشتتات'}
          >
            {focusMode ? <Minimize2 size={18} /> : <Maximize2 size={19} />}
            {focusMode && <span className="text-sm">إنهاء التركيز</span>}
          </button>

          {!focusMode && <NodeMenu nodeId={note.id} />}
        </div>

        {mode === 'edit' && (
          <div className="border-t border-line/60">
            <div className="mx-auto max-w-content px-2 sm:px-5">
              <EditorToolbar onApply={applyEdit} />
            </div>
          </div>
        )}
      </div>

      {/* ================= المحتوى ================= */}
      <div className="mx-auto w-full max-w-reader flex-1 px-4 pb-24 pt-8 sm:px-6 sm:pt-12">
        {mode === 'read' ? (
          <article>
            {/* شريط المعلومات */}
            <div className="mb-6 flex flex-wrap items-center gap-x-3 gap-y-2 text-sm text-ink-soft">
              {parentFolder && (
                <button
                  type="button"
                  dir="auto"
                  onClick={() => goToFolder(parentFolder.id)}
                  className="chip min-h-[44px] px-3 hover:bg-line md:min-h-[32px]"
                >
                  {parentFolder.icon} {getDisplayTitle(parentFolder)}
                </button>
              )}
              <span className="inline-flex items-center gap-1" title={`أُنشئت ${formatDate(note.createdAt)}`}>
                <Clock size={14} aria-hidden /> آخر تعديل {formatRelativeTime(note.updatedAt)}
              </span>
              {minutes > 0 && (
                <span>
                  {minutes} د قراءة · {words} كلمة
                </span>
              )}
            </div>

            {!startsWithH1 && (
              <h1 dir="auto" className="mb-6 text-3xl font-bold leading-tight sm:text-4xl">
                {title}
              </h1>
            )}

            {note.content.trim() === '' ? (
              <div className="surface px-6 py-12 text-center">
                <p className="text-ink-soft">هذه المذكرة فارغة بعد.</p>
                <button type="button" className="btn btn-primary mt-4" onClick={() => switchMode('edit')}>
                  <Pencil size={17} aria-hidden /> ابدأ الكتابة
                </button>
              </div>
            ) : (
              <MarkdownView content={note.content} style={proseStyle} onToggleTask={onToggleTask} />
            )}

            {note.tags.length > 0 && (
              <div className="mt-10 flex flex-wrap gap-2 border-t border-line pt-6">
                {note.tags.map((tag) => (
                  <span key={tag} dir="auto" className="chip">
                    #{tag}
                  </span>
                ))}
              </div>
            )}

            {(prevNote || nextNote) && (
              <nav aria-label="التنقل بين مذكرات القسم" className="mt-10 grid gap-3 sm:grid-cols-2">
                {prevNote ? (
                  <button
                    type="button"
                    onClick={() => goToNote(prevNote.id)}
                    className="surface flex min-h-[64px] items-center gap-3 px-4 py-3 text-start transition-colors hover:bg-muted"
                  >
                    <ArrowRight size={18} className="shrink-0 text-ink-faint" aria-hidden />
                    <span className="min-w-0">
                      <span className="block text-xs text-ink-faint">السابقة</span>
                      <span dir="auto" className="block truncate text-[0.95rem] font-medium">
                        {getDisplayTitle(prevNote)}
                      </span>
                    </span>
                  </button>
                ) : (
                  <span />
                )}
                {nextNote && (
                  <button
                    type="button"
                    onClick={() => goToNote(nextNote.id)}
                    className="surface flex min-h-[64px] items-center justify-between gap-3 px-4 py-3 text-start transition-colors hover:bg-muted"
                  >
                    <span className="min-w-0">
                      <span className="block text-xs text-ink-faint">التالية</span>
                      <span dir="auto" className="block truncate text-[0.95rem] font-medium">
                        {getDisplayTitle(nextNote)}
                      </span>
                    </span>
                    <ArrowLeft size={18} className="shrink-0 text-ink-faint" aria-hidden />
                  </button>
                )}
              </nav>
            )}
          </article>
        ) : (
          <div className="space-y-4">
            <input
              dir="auto"
              value={note.title}
              onChange={(e) => updateNote(note.id, { title: e.target.value })}
              onFocus={(e) => {
                if (e.currentTarget.value === DEFAULT_NOTE_TITLE) e.currentTarget.select();
              }}
              onBlur={(e) => {
                const trimmed = e.currentTarget.value.trim();
                if (trimmed !== note.title) updateNote(note.id, { title: trimmed || DEFAULT_NOTE_TITLE });
              }}
              autoFocus={isFresh}
              maxLength={200}
              placeholder="عنوان المذكرة"
              aria-label="عنوان المذكرة"
              className="w-full border-0 border-b border-transparent bg-transparent py-2 text-2xl font-bold outline-none transition-colors placeholder:text-ink-faint focus:border-line sm:text-3xl"
            />

            <TagsEditor tags={note.tags} onChange={(tags) => updateNote(note.id, { tags })} />

            <textarea
              ref={textareaRef}
              dir="auto"
              value={note.content}
              onChange={(e) => updateNote(note.id, { content: e.target.value })}
              onKeyDown={onEditorKeyDown}
              placeholder={'اكتب شرحك هنا بتنسيق Markdown…\n\nمثال:  ## عنوان فرعي   أو   - نقطة   أو   **نص عريض**'}
              aria-label="محتوى المذكرة (Markdown)"
              className="textarea min-h-[58dvh] resize-none !leading-[2] sm:!px-5"
              spellCheck
            />
            <p className="text-xs text-ink-faint">
              {words} كلمة · يُحفظ تلقائيًا أثناء الكتابة · انتقل إلى «وضع القراءة» لترى النتيجة.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
