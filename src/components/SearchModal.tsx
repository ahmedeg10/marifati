'use client';

import { useDeferredValue, useEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { CornerDownLeft, Search, X } from 'lucide-react';
import Modal from '@/components/Modal';
import SearchResultItem, { queryTokens } from '@/components/SearchResultItem';
import { useStudyStore } from '@/context/StudyStoreContext';
import { getDisplayTitle } from '@/lib/text';
import type { NoteNode, SearchResult } from '@/types';

/** البحث العام (Ctrl+K): عناوين، وسوم، أوصاف، ومحتوى كل المذكرات، مع تنقل بالأسهم و Enter. */
export default function SearchModal() {
  const { searchOpen, setSearchOpen } = useStudyStore();
  if (!searchOpen) return null;
  return <SearchModalInner onClose={() => setSearchOpen(false)} />;
}

function SearchModalInner({ onClose }: { onClose: () => void }) {
  const { search, nodes, getPath, goToFolder, goToNote } = useStudyStore();
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const deferred = useDeferredValue(query);
  const listRef = useRef<HTMLDivElement>(null);

  const trimmed = deferred.trim();
  const tokens = useMemo(() => queryTokens(trimmed), [trimmed]);

  const items: SearchResult[] = useMemo(() => {
    if (trimmed) return search(trimmed, null, 40);
    // بدون استعلام: آخر المذكرات تعديلًا
    return nodes
      .filter((n): n is NoteNode => n.type === 'note')
      .sort((a, b) => b.updatedAt - a.updatedAt)
      .slice(0, 6)
      .map((node) => ({
        node,
        score: 0,
        matchedIn: [],
        snippet: '',
        path: getPath(node.parentId).map((p) => getDisplayTitle(p)),
      }));
  }, [trimmed, search, nodes, getPath]);

  useEffect(() => {
    setActiveIndex(0);
  }, [trimmed]);

  useEffect(() => {
    const el = listRef.current?.querySelector<HTMLElement>(`[data-index="${activeIndex}"]`);
    el?.scrollIntoView?.({ block: 'nearest' });
  }, [activeIndex, items]);

  const select = (result: SearchResult) => {
    onClose();
    if (result.node.type === 'folder') goToFolder(result.node.id);
    else goToNote(result.node.id);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.nativeEvent.isComposing) return;
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      if (items.length) setActiveIndex((i) => (i + 1) % items.length);
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      if (items.length) setActiveIndex((i) => (i - 1 + items.length) % items.length);
    } else if (event.key === 'Enter') {
      event.preventDefault();
      const picked = items[activeIndex];
      if (picked) select(picked);
    }
  };

  return (
    <Modal title="بحث في كل المساحة" onClose={onClose} hideHeader topAligned panelClassName="!max-w-2xl">
      <div className="flex items-center gap-2 border-b border-line px-4">
        <Search size={20} className="shrink-0 text-ink-faint" aria-hidden />
        <input
          dir="auto"
          data-autofocus
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={onKeyDown}
          placeholder="ابحث في الأقسام والمذكرات والوسوم…"
          aria-label="بحث"
          role="combobox"
          aria-expanded="true"
          aria-controls="search-results"
          aria-activedescendant={items[activeIndex] ? `search-item-${activeIndex}` : undefined}
          autoComplete="off"
          enterKeyHint="search"
          className="min-h-[56px] flex-1 bg-transparent py-3 text-lg outline-none placeholder:text-ink-faint"
        />
        <button type="button" className="icon-btn -me-2" onClick={onClose} aria-label="إغلاق البحث">
          <X size={20} />
        </button>
      </div>

      <div
        id="search-results"
        ref={listRef}
        role="listbox"
        aria-label="نتائج البحث"
        className="max-h-[60dvh] overflow-y-auto p-2"
      >
        {!trimmed && items.length > 0 && (
          <p className="px-3 pb-1 pt-2 text-xs font-semibold text-ink-faint">آخر المذكرات</p>
        )}
        {trimmed && items.length === 0 && (
          <div className="px-4 py-12 text-center">
            <p className="text-ink-soft">لا توجد نتائج لـ «{trimmed}»</p>
            <p className="mt-1 text-sm text-ink-faint">جرّب كلمة أقصر أو غيّر الإملاء (الهمزات والتشكيل لا تؤثر).</p>
          </div>
        )}
        {items.map((result, i) => (
          <div key={result.node.id} data-index={i}>
            <SearchResultItem
              id={`search-item-${i}`}
              result={result}
              tokens={tokens}
              active={i === activeIndex}
              onSelect={select}
              onHover={() => setActiveIndex(i)}
            />
          </div>
        ))}
        {!trimmed && items.length === 0 && (
          <p className="px-4 py-12 text-center text-ink-faint">لا توجد مذكرات بعد.</p>
        )}
      </div>

      <div className="hidden items-center gap-4 border-t border-line px-4 py-2.5 text-xs text-ink-faint sm:flex">
        <span className="inline-flex items-center gap-1.5">
          <kbd className="kbd">↑</kbd>
          <kbd className="kbd">↓</kbd> للتنقل
        </span>
        <span className="inline-flex items-center gap-1.5">
          <kbd className="kbd">
            <CornerDownLeft size={12} aria-hidden />
          </kbd>{' '}
          للفتح
        </span>
        <span className="inline-flex items-center gap-1.5">
          <kbd className="kbd">Esc</kbd> للإغلاق
        </span>
      </div>
    </Modal>
  );
}
