'use client';

import { useMemo, useState } from 'react';
import { Home, Search } from 'lucide-react';
import Modal from '@/components/Modal';
import { useStudyStore } from '@/context/StudyStoreContext';
import { getDisplayTitle, normalizeText } from '@/lib/text';
import type { FolderNode } from '@/types';

interface Option {
  folder: FolderNode;
  depth: number;
}

/** نقل قسم أو مذكرة إلى قسم آخر. يستثني العنصر نفسه وكل ما بداخله لمنع الحلقات. */
export default function MoveModal({ nodeId }: { nodeId: string }) {
  const { getNode, getChildren, getDescendantIds, moveNode, closeDialog } = useStudyStore();
  const node = getNode(nodeId);
  const [filter, setFilter] = useState('');
  const [error, setError] = useState('');

  const options = useMemo(() => {
    if (!node) return [];
    const blocked = new Set<string>(node.type === 'folder' ? [node.id, ...getDescendantIds(node.id)] : []);
    const out: Option[] = [];
    const walk = (parentId: string | null, depth: number) => {
      for (const child of getChildren(parentId)) {
        if (child.type !== 'folder' || blocked.has(child.id)) continue;
        out.push({ folder: child, depth });
        walk(child.id, depth + 1);
      }
    };
    walk(null, 0);
    return out;
  }, [node, getChildren, getDescendantIds]);

  if (!node) {
    queueMicrotask(closeDialog);
    return null;
  }

  const query = normalizeText(filter.trim());
  const visible = query
    ? options.filter((o) => normalizeText(o.folder.title).includes(query))
    : options;

  const move = (target: string | null) => {
    if (target === node.parentId) return;
    if (moveNode(node.id, target)) closeDialog();
    else setError('تعذّر النقل إلى هذا المكان.');
  };

  const rowClass =
    'flex min-h-[48px] w-full items-center gap-2 rounded-xl px-3 text-start text-[0.95rem] transition-colors enabled:hover:bg-muted disabled:opacity-50';

  return (
    <Modal title={`نقل «${getDisplayTitle(node)}»`} onClose={closeDialog}>
      <div className="space-y-3 p-4">
        <div className="relative">
          <Search size={18} className="pointer-events-none absolute start-3.5 top-1/2 -translate-y-1/2 text-ink-faint" aria-hidden />
          <input
            dir="auto"
            data-autofocus
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            placeholder="ابحث عن قسم…"
            aria-label="ابحث عن قسم"
            className="input !ps-10"
            autoComplete="off"
          />
        </div>

        {error && (
          <p role="alert" className="text-sm text-danger">
            {error}
          </p>
        )}

        <div className="max-h-[50dvh] overflow-y-auto rounded-2xl border border-line p-1.5" role="list" aria-label="الأقسام المتاحة">
          {!query && (
            <button
              type="button"
              role="listitem"
              className={rowClass}
              disabled={node.parentId === null}
              onClick={() => move(null)}
            >
              <Home size={17} aria-hidden /> الرئيسية (المستوى الأعلى)
              {node.parentId === null && <span className="ms-auto text-xs text-ink-faint">المكان الحالي</span>}
            </button>
          )}
          {visible.map(({ folder, depth }) => {
            const current = folder.id === node.parentId;
            return (
              <button
                key={folder.id}
                type="button"
                role="listitem"
                className={rowClass}
                style={{ paddingInlineStart: `${0.75 + (query ? 0 : Math.min(depth, 6) * 1)}rem` }}
                disabled={current}
                onClick={() => move(folder.id)}
              >
                <span aria-hidden>{folder.icon}</span>
                <span dir="auto" className="truncate">
                  {getDisplayTitle(folder)}
                </span>
                {current && <span className="ms-auto shrink-0 text-xs text-ink-faint">المكان الحالي</span>}
              </button>
            );
          })}
          {visible.length === 0 && query && (
            <p className="px-3 py-6 text-center text-sm text-ink-faint">لا توجد أقسام مطابقة.</p>
          )}
        </div>

        <div className="flex justify-end">
          <button type="button" className="btn btn-outline" onClick={closeDialog}>
            إلغاء
          </button>
        </div>
      </div>
    </Modal>
  );
}
