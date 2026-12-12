'use client';

import { useRef, useState } from 'react';
import { Type } from 'lucide-react';
import { useStudyStore } from '@/context/StudyStoreContext';
import { useDismiss } from '@/hooks/useDismiss';
import { READER_FONT_SIZES, READER_LINE_HEIGHTS } from '@/lib/constants';

/** تحكم طباعة القراءة: حجم الخط (4 مستويات) وتباعد الأسطر. */
export default function ReaderControls() {
  const { settings, updateSettings } = useStudyStore();
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);
  useDismiss(wrapRef, open, () => setOpen(false));

  return (
    <div ref={wrapRef} className="relative">
      <button
        type="button"
        className={`icon-btn ${open ? 'icon-btn-active' : ''}`}
        onClick={() => setOpen((v) => !v)}
        aria-label="إعدادات القراءة: حجم الخط وتباعد الأسطر"
        aria-haspopup="dialog"
        aria-expanded={open}
        title="حجم الخط وتباعد الأسطر"
      >
        <Type size={20} />
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="إعدادات القراءة"
          className="surface absolute end-0 top-full z-30 mt-2 w-[18.5rem] animate-scale-in p-4 shadow-lift"
        >
          <p className="mb-2 text-xs font-semibold text-ink-soft">حجم الخط</p>
          <div className="grid grid-cols-4 gap-1.5" role="group" aria-label="حجم الخط">
            {READER_FONT_SIZES.map((item) => {
              const active = settings.readerFontSize === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => updateSettings({ readerFontSize: item.id })}
                  className={`flex min-h-[48px] flex-col items-center justify-center rounded-xl border px-1 text-[0.72rem] leading-tight transition-colors ${
                    active
                      ? 'border-brand bg-brand-soft font-semibold text-brand'
                      : 'border-line text-ink-soft hover:bg-muted'
                  }`}
                >
                  <span style={{ fontSize: item.id === 'small' ? 14 : item.id === 'medium' ? 17 : item.id === 'large' ? 20 : 24 }} aria-hidden>
                    أ
                  </span>
                  {item.label}
                </button>
              );
            })}
          </div>

          <p className="mb-2 mt-4 text-xs font-semibold text-ink-soft">تباعد الأسطر</p>
          <div className="grid grid-cols-2 gap-1.5" role="group" aria-label="تباعد الأسطر">
            {READER_LINE_HEIGHTS.map((item) => {
              const active = settings.readerLineHeight === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => updateSettings({ readerLineHeight: item.id })}
                  className={`min-h-[44px] rounded-xl border px-2 text-sm transition-colors ${
                    active
                      ? 'border-brand bg-brand-soft font-semibold text-brand'
                      : 'border-line text-ink-soft hover:bg-muted'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
