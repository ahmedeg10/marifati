'use client';

import { useEffect, useId, useRef, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';

const FOCUSABLE =
  'a[href],button:not([disabled]),textarea:not([disabled]),input:not([disabled]),select:not([disabled]),[tabindex]:not([tabindex="-1"])';

// نوافذ متداخلة: Escape يغلق الأحدث فقط، وقفل التمرير يُحرَّر عند إغلاق آخر نافذة
const openStack: symbol[] = [];
let scrollLocks = 0;
let savedOverflow = '';

interface ModalProps {
  /** يُستخدم كعنوان ظاهر، أو كـ aria-label إن أُخفي الرأس */
  title: string;
  onClose: () => void;
  children: ReactNode;
  hideHeader?: boolean;
  /** على الشاشات الكبيرة: تظهر النافذة قرب أعلى الصفحة (مناسب للبحث) */
  topAligned?: boolean;
  panelClassName?: string;
}

export default function Modal({
  title,
  onClose,
  children,
  hideHeader = false,
  topAligned = false,
  panelClassName = '',
}: ModalProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const closeRef = useRef(onClose);

  useEffect(() => {
    closeRef.current = onClose;
  });

  useEffect(() => {
    const token = Symbol('modal');
    openStack.push(token);
    const previouslyFocused = document.activeElement as HTMLElement | null;

    scrollLocks += 1;
    if (scrollLocks === 1) {
      savedOverflow = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
    }

    const panel = panelRef.current;
    const initial =
      panel?.querySelector<HTMLElement>('[data-autofocus]') ??
      panel?.querySelector<HTMLElement>(FOCUSABLE) ??
      panel;
    initial?.focus({ preventScroll: true });

    const onKeyDown = (event: KeyboardEvent) => {
      if (openStack[openStack.length - 1] !== token) return;
      if (event.key === 'Escape') {
        event.preventDefault();
        closeRef.current();
        return;
      }
      if (event.key !== 'Tab' || !panel) return;
      const focusables = Array.from(panel.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(
        (el) => !el.hasAttribute('disabled') && el.getClientRects().length > 0,
      );
      if (focusables.length === 0) {
        event.preventDefault();
        panel.focus();
        return;
      }
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      const active = document.activeElement;
      if (event.shiftKey && (active === first || active === panel)) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && active === last) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener('keydown', onKeyDown);

    return () => {
      document.removeEventListener('keydown', onKeyDown);
      const at = openStack.indexOf(token);
      if (at !== -1) openStack.splice(at, 1);
      scrollLocks -= 1;
      if (scrollLocks === 0) document.body.style.overflow = savedOverflow;
      previouslyFocused?.focus?.({ preventScroll: true });
    };
  }, []);

  return createPortal(
    <div
      className={`modal-backdrop animate-fade-in ${topAligned ? 'sm:items-start sm:pt-[10vh]' : ''}`}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={hideHeader ? undefined : titleId}
        aria-label={hideHeader ? title : undefined}
        tabIndex={-1}
        data-modal="true"
        className={`modal-panel animate-slide-up focus:outline-none sm:animate-scale-in ${panelClassName}`}
      >
        {!hideHeader && (
          <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-2">
            <h2 id={titleId} className="text-lg font-semibold">
              {title}
            </h2>
            <button type="button" className="icon-btn -me-2" onClick={onClose} aria-label="إغلاق">
              <X size={20} />
            </button>
          </div>
        )}
        {children}
      </div>
    </div>,
    document.body,
  );
}
