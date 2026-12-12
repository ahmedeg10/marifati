'use client';

import { useDeferredValue, useMemo, useState } from 'react';
import { DatabaseBackup, FilePlus, FolderPlus, Pencil, Search, Sparkles, X } from 'lucide-react';
import { FolderCard, NoteCard } from '@/components/NodeCards';
import NodeMenu from '@/components/NodeMenu';
import SearchResultItem, { queryTokens } from '@/components/SearchResultItem';
import { useStudyStore } from '@/context/StudyStoreContext';
import { useStudyActions } from '@/hooks/useStudyActions';
import { APP_TAGLINE, FOLDER_COLORS } from '@/lib/constants';
import { formatFolderCount, formatNoteCount, getDisplayTitle } from '@/lib/text';
import type { FolderNode, NoteNode, SearchResult } from '@/types';

/**
 * عرض الرئيسية (folderId = null) أو عرض أي قسم:
 * أقسام فرعية على شكل بطاقات في الأعلى، ثم المذكرات، مع بحث فوري داخل هذا القسم فقط (تكراريًا).
 */
export default function FolderView({ folderId }: { folderId: string | null }) {
  const store = useStudyStore();
  const { newFolder, newNote } = useStudyActions();
  const { getNode, getChildren, getCounts, getPath, search, goToFolder, goToNote, openDialog, nodes } = store;

  const [query, setQuery] = useState('');
  const deferredQuery = useDeferredValue(query);

  const folder = folderId ? (getNode(folderId) as FolderNode | undefined) ?? null : null;
  const children = getChildren(folderId);
  const subFolders = children.filter((n): n is FolderNode => n.type === 'folder');
  const notes = children.filter((n): n is NoteNode => n.type === 'note');
  const counts = getCounts(folderId);
  const isHome = folderId === null;

  const trimmed = deferredQuery.trim();
  const results = useMemo(
    () => (trimmed ? search(trimmed, folderId, 80) : []),
    [trimmed, folderId, search],
  );
  const tokens = useMemo(() => queryTokens(trimmed), [trimmed]);
  const trimPath = folderId ? getPath(folderId).length : 0;

  // «تابع من حيث توقفت»: آخر مذكرات عُدّلت (في الرئيسية فقط)
  const recent = useMemo(() => {
    if (!isHome) return [];
    return nodes
      .filter((n): n is NoteNode => n.type === 'note' && n.content.trim() !== '')
      .sort((a, b) => b.updatedAt - a.updatedAt)
      .slice(0, 3);
  }, [nodes, isHome]);

  const onSelect = (result: SearchResult) => {
    if (result.node.type === 'folder') goToFolder(result.node.id);
    else goToNote(result.node.id);
  };

  const isEmpty = subFolders.length === 0 && notes.length === 0;
  const hex = folder ? FOLDER_COLORS[folder.color].hex : '#6366F1';

  return (
    <div className="mx-auto w-full max-w-content px-4 pb-28 pt-6 sm:px-8 sm:pt-10 md:pb-16">
      {/* ---------- الترويسة ---------- */}
      <section className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex min-w-0 items-start gap-4">
          <span
            className="flex h-16 w-16 shrink-0 items-center justify-center rounded-3xl text-3xl"
            style={{ backgroundColor: `${hex}22`, boxShadow: `inset 0 0 0 1px ${hex}33` }}
            aria-hidden
          >
            {folder ? folder.icon : '🧭'}
          </span>
          <div className="min-w-0">
            <h1 dir="auto" className="text-2xl font-bold leading-tight sm:text-3xl">
              {folder ? getDisplayTitle(folder) : 'مساحة المعرفة'}
            </h1>
            <p dir="auto" className="mt-1.5 max-w-prose text-[0.95rem] leading-7 text-ink-soft">
              {folder ? folder.description || 'لا يوجد وصف لهذا القسم بعد.' : APP_TAGLINE}
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <span className="chip">{formatFolderCount(counts.folders)}</span>
              <span className="chip">{formatNoteCount(counts.notes)}</span>
            </div>
          </div>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-2">
          <button type="button" className="btn btn-primary" onClick={() => newNote(folderId)}>
            <FilePlus size={18} aria-hidden /> مذكرة جديدة
          </button>
          <button type="button" className="btn btn-outline" onClick={() => newFolder(folderId)}>
            <FolderPlus size={18} aria-hidden /> {isHome ? 'قسم جديد' : 'قسم فرعي'}
          </button>
          {folder && (
            <>
              <button
                type="button"
                className="icon-btn border border-line bg-card"
                onClick={() => openDialog({ type: 'folder-form', mode: 'edit', folderId: folder.id })}
                aria-label="تعديل القسم"
                title="تعديل القسم"
              >
                <Pencil size={18} />
              </button>
              <NodeMenu nodeId={folder.id} />
            </>
          )}
        </div>
      </section>

      {/* ---------- بحث داخل هذا القسم ---------- */}
      <div className="relative mt-8">
        <Search
          size={19}
          className="pointer-events-none absolute start-4 top-1/2 -translate-y-1/2 text-ink-faint"
          aria-hidden
        />
        <input
          type="search"
          dir="auto"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={isHome ? 'ابحث في كل شيء...' : 'ابحث داخل هذا القسم...'}
          aria-label={isHome ? 'ابحث في كل شيء' : 'ابحث داخل هذا القسم'}
          enterKeyHint="search"
          autoComplete="off"
          className="input !ps-12 !pe-12 [&::-webkit-search-cancel-button]:hidden"
        />
        {query && (
          <button
            type="button"
            onClick={() => setQuery('')}
            className="icon-btn absolute end-1 top-1/2 -translate-y-1/2"
            aria-label="مسح البحث"
          >
            <X size={18} />
          </button>
        )}
      </div>

      {/* ---------- نتائج البحث ---------- */}
      {trimmed ? (
        <section className="mt-6" aria-live="polite">
          <p className="mb-3 text-sm text-ink-soft">
            {results.length === 0
              ? 'لا توجد نتائج مطابقة.'
              : `${results.length} ${results.length === 1 ? 'نتيجة' : 'نتائج'} ${
                  isHome ? '' : 'داخل هذا القسم'
                }`}
          </p>
          {results.length > 0 && (
            <div role="listbox" aria-label="نتائج البحث" className="surface p-2">
              {results.map((result) => (
                <SearchResultItem
                  key={result.node.id}
                  result={result}
                  tokens={tokens}
                  trimPath={trimPath}
                  onSelect={onSelect}
                />
              ))}
            </div>
          )}
        </section>
      ) : (
        <>
          {/* ---------- تابع من حيث توقفت ---------- */}
          {recent.length > 0 && (
            <section className="mt-10">
              <h2 className="mb-4 flex items-center gap-2 text-sm font-semibold text-ink-soft">
                <Sparkles size={16} aria-hidden /> تابع من حيث توقفت
              </h2>
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {recent.map((note) => (
                  <NoteCard
                    key={note.id}
                    note={note}
                    trail={store
                      .getPath(note.parentId)
                      .map((p) => getDisplayTitle(p))
                      .join(' / ')}
                  />
                ))}
              </div>
            </section>
          )}

          {/* ---------- الأقسام ---------- */}
          {subFolders.length > 0 && (
            <section className="mt-10">
              <h2 className="mb-4 text-sm font-semibold text-ink-soft">
                {isHome ? 'الأقسام' : 'الأقسام الفرعية'}
              </h2>
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {subFolders.map((f) => (
                  <FolderCard key={f.id} folder={f} />
                ))}
              </div>
            </section>
          )}

          {/* ---------- المذكرات ---------- */}
          {notes.length > 0 && (
            <section className="mt-10">
              <h2 className="mb-4 text-sm font-semibold text-ink-soft">المذكرات</h2>
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {notes.map((n) => (
                  <NoteCard key={n.id} note={n} />
                ))}
              </div>
            </section>
          )}

          {/* ---------- حالة فارغة ---------- */}
          {isEmpty && (
            <section className="surface mt-10 flex flex-col items-center px-6 py-14 text-center">
              <span className="text-5xl" aria-hidden>
                {isHome ? '🌱' : '📭'}
              </span>
              <h2 className="mt-4 text-xl font-semibold">
                {isHome ? 'مساحتك فارغة' : 'هذا القسم فارغ'}
              </h2>
              <p className="mt-2 max-w-sm text-sm leading-7 text-ink-soft">
                {isHome
                  ? 'ابدأ بإنشاء أول قسم لموادك الدراسية، أو استعد المحتوى التجريبي لترى كيف تُنظَّم الأشياء.'
                  : 'أضف مذكرة جديدة أو قسمًا فرعيًا لتبدأ تنظيم هذا الموضوع.'}
              </p>
              <div className="mt-6 flex flex-wrap justify-center gap-2">
                <button type="button" className="btn btn-primary" onClick={() => newFolder(folderId)}>
                  <FolderPlus size={18} aria-hidden /> {isHome ? 'إنشاء أول قسم' : 'قسم فرعي'}
                </button>
                <button type="button" className="btn btn-outline" onClick={() => newNote(folderId)}>
                  <FilePlus size={18} aria-hidden /> مذكرة جديدة
                </button>
                {isHome && (
                  <button type="button" className="btn btn-soft" onClick={store.restoreStarterContent}>
                    <DatabaseBackup size={18} aria-hidden /> استعادة المحتوى التجريبي
                  </button>
                )}
              </div>
            </section>
          )}
        </>
      )}
    </div>
  );
}
