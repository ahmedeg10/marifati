'use client';

import { useEffect, useRef, useState } from 'react';
import { ChevronLeft, Home, MoreHorizontal } from 'lucide-react';
import { useStudyStore } from '@/context/StudyStoreContext';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import { getDisplayTitle } from '@/lib/text';

/**
 * عند طول المسار يُطوى الوسط خلف زر «…» (الضغط عليه يُظهر المسار كاملًا):
 *  - الحاسوب: الرئيسية + «…» + آخر 3 مستويات
 *  - الجوال:  أيقونة الرئيسية + «…» + العنصر الحالي فقط (المستوى الأعلى متاح بسهم الرجوع في الترويسة)
 */
const TAIL_DESKTOP = 3;
const TAIL_NARROW = 1;

/** شريط المسار: الرئيسية / قسم / قسم فرعي / ... — كل عنصر قابل للضغط للرجوع لذلك المستوى. */
export default function Breadcrumbs() {
  const { breadcrumbs, goHome, goToFolder, route } = useStudyStore();
  const listRef = useRef<HTMLOListElement>(null);
  const narrow = useMediaQuery('(max-width: 639px)');
  const trailKey = breadcrumbs.map((n) => n.id).join('/');

  // الطيّ يُلغى تلقائيًا عند الانتقال لمسار آخر
  const [expandedFor, setExpandedFor] = useState('');
  const expanded = expandedFor === trailKey;
  const tail = narrow ? TAIL_NARROW : TAIL_DESKTOP;
  // على الحاسوب لا نطوي أقل من مستويين (فزر «…» بحجم عنصر عادي)
  const canCollapse = narrow ? breadcrumbs.length > tail : breadcrumbs.length > tail + 1;
  const hiddenCount = canCollapse && !expanded ? breadcrumbs.length - tail : 0;
  const visible = hiddenCount > 0 ? breadcrumbs.slice(hiddenCount) : breadcrumbs;
  const lastId = breadcrumbs[breadcrumbs.length - 1]?.id;

  // أبقِ العنصر الحالي ظاهرًا عندما يطول المسار على الشاشات الصغيرة
  useEffect(() => {
    const last = listRef.current?.lastElementChild as HTMLElement | null | undefined;
    last?.scrollIntoView?.({ inline: 'nearest', block: 'nearest' });
  }, [trailKey, expanded]);

  const atHome = route.kind === 'home';

  return (
    <nav aria-label="شريط المسار" className="min-w-0">
      <ol
        ref={listRef}
        className="no-scrollbar flex min-h-[44px] items-center gap-0.5 overflow-x-auto whitespace-nowrap text-sm"
      >
        <li className="flex shrink-0 items-center">
          {atHome ? (
            <span aria-current="page" className="inline-flex items-center gap-1.5 px-2 font-semibold text-ink">
              <Home size={16} aria-hidden />
              الرئيسية
            </span>
          ) : (
            <button
              type="button"
              onClick={goHome}
              aria-label="الرئيسية"
              className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-1.5 rounded-lg px-2 text-ink-soft transition-colors hover:bg-muted hover:text-ink"
            >
              <Home size={narrow ? 18 : 16} aria-hidden />
              <span className={narrow ? 'sr-only' : undefined}>الرئيسية</span>
            </button>
          )}
        </li>

        {hiddenCount > 0 && (
          <li className="flex shrink-0 items-center">
            <ChevronLeft size={16} className="shrink-0 text-ink-faint" aria-hidden />
            <button
              type="button"
              onClick={() => setExpandedFor(trailKey)}
              aria-label={`إظهار ${hiddenCount} مستويات مخفية من المسار`}
              title="إظهار المسار كاملًا"
              className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg text-ink-soft transition-colors hover:bg-muted hover:text-ink"
            >
              <MoreHorizontal size={18} aria-hidden />
            </button>
          </li>
        )}

        {visible.map((node) => {
          const isLast = node.id === lastId;
          const title = getDisplayTitle(node);
          return (
            <li key={node.id} className="flex shrink-0 items-center">
              <ChevronLeft size={16} className="shrink-0 text-ink-faint" aria-hidden />
              {isLast ? (
                <span
                  aria-current="page"
                  dir="auto"
                  className="max-w-[12rem] truncate px-2 font-semibold text-ink sm:max-w-[14rem]"
                  title={title}
                >
                  {node.type === 'folder' ? `${node.icon} ` : ''}
                  {title}
                </span>
              ) : (
                <button
                  type="button"
                  dir="auto"
                  onClick={() => goToFolder(node.id)}
                  title={title}
                  className="inline-flex min-h-[44px] max-w-[10rem] items-center truncate rounded-lg px-2 text-ink-soft transition-colors hover:bg-muted hover:text-ink"
                >
                  <span className="truncate">
                    {node.type === 'folder' ? `${node.icon} ` : ''}
                    {title}
                  </span>
                </button>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
