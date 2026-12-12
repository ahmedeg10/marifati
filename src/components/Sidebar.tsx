'use client';

import { useEffect } from 'react';
import { ChevronDown, ChevronLeft, DatabaseBackup, FilePlus, FileText, FolderPlus, Home, X } from 'lucide-react';
import { useStudyStore } from '@/context/StudyStoreContext';
import { useStudyActions } from '@/hooks/useStudyActions';
import { APP_ICON_DATA_URI, APP_NAME } from '@/lib/constants';
import { formatFolderCount, formatNoteCount, getDisplayTitle } from '@/lib/text';
import type { TreeNode } from '@/types';

const MAX_VISUAL_DEPTH = 7;

function TreeRow({ node, depth }: { node: TreeNode; depth: number }) {
  const { getChildren, getCounts, expandedIds, toggleFolderExpanded, route, goToFolder, goToNote } = useStudyStore();
  const indent = Math.min(depth, MAX_VISUAL_DEPTH) * 14;
  const title = getDisplayTitle(node);

  if (node.type === 'note') {
    const active = route.kind === 'note' && route.id === node.id;
    return (
      <li>
        <button
          type="button"
          onClick={() => goToNote(node.id)}
          aria-current={active ? 'page' : undefined}
          style={{ paddingInlineStart: indent + 38 }}
          className={`flex min-h-[44px] w-full items-center gap-2 rounded-xl pe-3 text-start text-[0.9rem] transition-colors md:min-h-[38px] ${
            active ? 'bg-brand-soft font-medium text-brand' : 'text-ink-soft hover:bg-muted hover:text-ink'
          }`}
        >
          <FileText size={15} className="shrink-0" aria-hidden />
          <span dir="auto" className="truncate">
            {title}
          </span>
        </button>
      </li>
    );
  }

  const kids = getChildren(node.id);
  const expanded = expandedIds.has(node.id);
  const counts = getCounts(node.id);
  const active = route.kind === 'folder' && route.id === node.id;

  return (
    <li>
      <div
        style={{ paddingInlineStart: indent }}
        className={`flex min-h-[44px] items-center rounded-xl transition-colors md:min-h-[38px] ${
          active ? 'bg-brand-soft text-brand' : 'hover:bg-muted'
        }`}
      >
        <button
          type="button"
          onClick={() => toggleFolderExpanded(node.id)}
          disabled={kids.length === 0}
          aria-label={expanded ? `طيّ ${title}` : `توسيع ${title}`}
          aria-expanded={kids.length > 0 ? expanded : undefined}
          className="flex h-11 w-11 shrink-0 items-center justify-center text-ink-faint disabled:opacity-0 md:h-9 md:w-8"
        >
          {expanded ? <ChevronDown size={16} aria-hidden /> : <ChevronLeft size={16} aria-hidden />}
        </button>
        <button
          type="button"
          onClick={() => goToFolder(node.id)}
          aria-current={active ? 'page' : undefined}
          className={`flex min-h-[44px] min-w-0 flex-1 items-center gap-2 pe-3 text-start text-[0.93rem] md:min-h-[38px] ${
            active ? 'font-semibold' : 'text-ink'
          }`}
        >
          <span aria-hidden className="shrink-0 text-base leading-none">
            {node.icon}
          </span>
          <span dir="auto" className="min-w-0 flex-1 truncate">
            {title}
          </span>
          {counts.notes > 0 && (
            <span
              className="shrink-0 rounded-full bg-muted px-2 py-0.5 text-[0.7rem] text-ink-soft"
              title={`${formatNoteCount(counts.notes)} داخل هذا القسم`}
            >
              {counts.notes}
            </span>
          )}
        </button>
      </div>
      {expanded && kids.length > 0 && (
        <ul>
          {kids.map((child) => (
            <TreeRow key={child.id} node={child} depth={depth + 1} />
          ))}
        </ul>
      )}
    </li>
  );
}

/** محتوى الشريط الجانبي: يُستخدم في الحاسوب وفي درج الجوال. */
export function SidebarContent() {
  const { route, goHome, getChildren, totals, currentFolderId, setBackupOpen } = useStudyStore();
  const { newFolder, newNote } = useStudyActions();
  const roots = getChildren(null);
  const homeActive = route.kind === 'home';

  return (
    <div className="flex h-full min-h-0 flex-col pt-safe">
      <div className="flex items-center gap-3 px-4 pb-3 pt-4">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={APP_ICON_DATA_URI} alt="" width={34} height={34} className="rounded-[10px]" />
        <div className="min-w-0">
          <p className="text-lg font-bold leading-tight">{APP_NAME}</p>
          <p className="truncate text-xs text-ink-faint">
            {formatNoteCount(totals.notes)} · {formatFolderCount(totals.folders)}
          </p>
        </div>
      </div>

      <div className="flex gap-2 px-3 pb-3">
        <button type="button" className="btn btn-soft flex-1 !px-3" onClick={() => newFolder(currentFolderId)}>
          <FolderPlus size={17} aria-hidden /> قسم
        </button>
        <button type="button" className="btn btn-soft flex-1 !px-3" onClick={() => newNote(currentFolderId)}>
          <FilePlus size={17} aria-hidden /> مذكرة
        </button>
      </div>

      <nav aria-label="شجرة الأقسام والمذكرات" className="min-h-0 flex-1 overflow-y-auto px-2 pb-4">
        <button
          type="button"
          onClick={goHome}
          aria-current={homeActive ? 'page' : undefined}
          className={`mb-1 flex min-h-[44px] w-full items-center gap-2 rounded-xl px-3 text-start text-[0.93rem] transition-colors md:min-h-[38px] ${
            homeActive ? 'bg-brand-soft font-semibold text-brand' : 'text-ink hover:bg-muted'
          }`}
        >
          <Home size={17} aria-hidden /> الرئيسية
        </button>

        {roots.length === 0 ? (
          <p className="px-3 py-6 text-center text-sm leading-7 text-ink-faint">
            لا توجد أقسام بعد. ابدأ بإنشاء قسم جديد.
          </p>
        ) : (
          <ul>
            {roots.map((node) => (
              <TreeRow key={node.id} node={node} depth={0} />
            ))}
          </ul>
        )}
      </nav>

      <div className="border-t border-line p-2 pb-safe">
        <button
          type="button"
          onClick={() => setBackupOpen(true)}
          className="flex min-h-[44px] w-full items-center gap-2 rounded-xl px-3 text-start text-sm text-ink-soft transition-colors hover:bg-muted hover:text-ink"
        >
          <DatabaseBackup size={17} aria-hidden /> النسخ الاحتياطي والاستعادة
        </button>
      </div>
    </div>
  );
}

/** درج الشريط الجانبي على الجوال (ينزلق من اليمين في RTL). */
export function MobileDrawer() {
  const { setDrawerOpen } = useStudyStore();

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !document.querySelector('[data-modal="true"]')) setDrawerOpen(false);
    };
    document.addEventListener('keydown', onKey);
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = previous;
    };
  }, [setDrawerOpen]);

  return (
    <div className="fixed inset-0 z-50 md:hidden">
      <div
        className="absolute inset-0 animate-fade-in bg-black/45"
        onClick={() => setDrawerOpen(false)}
        aria-hidden
      />
      <aside
        role="dialog"
        aria-modal="true"
        aria-label="القائمة الجانبية"
        className="absolute inset-y-0 start-0 w-[88%] max-w-sm animate-drawer-in border-e border-line bg-card shadow-sheet"
      >
        <button
          type="button"
          className="icon-btn absolute end-2 top-2 z-10 mt-safe-top"
          onClick={() => setDrawerOpen(false)}
          aria-label="إغلاق القائمة"
        >
          <X size={20} />
        </button>
        <SidebarContent />
      </aside>
    </div>
  );
}
