'use client';

import { useRef, useState } from 'react';
import { BookOpen, Check, Moon, Sun } from 'lucide-react';
import { useStudyStore } from '@/context/StudyStoreContext';
import { useDismiss } from '@/hooks/useDismiss';
import { THEMES } from '@/lib/constants';
import type { ThemeId } from '@/types';

const THEME_ICONS: Record<ThemeId, typeof Sun> = { light: Sun, sepia: BookOpen, dark: Moon };

export default function ThemeSwitcher() {
  const { settings, setTheme } = useStudyStore();
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);
  useDismiss(wrapRef, open, () => setOpen(false));

  const ActiveIcon = THEME_ICONS[settings.theme];

  return (
    <div ref={wrapRef} className="relative">
      <button
        type="button"
        className={`icon-btn ${open ? 'icon-btn-active' : ''}`}
        onClick={() => setOpen((v) => !v)}
        aria-label="تغيير سمة الألوان"
        aria-haspopup="menu"
        aria-expanded={open}
      >
        <ActiveIcon size={20} />
      </button>

      {open && (
        <div
          role="menu"
          aria-label="سمات الألوان"
          className="surface absolute end-0 top-full z-30 mt-2 w-64 animate-scale-in p-1.5 shadow-lift"
        >
          {THEMES.map((theme) => {
            const Icon = THEME_ICONS[theme.id];
            const active = settings.theme === theme.id;
            return (
              <button
                key={theme.id}
                type="button"
                role="menuitemradio"
                aria-checked={active}
                onClick={() => {
                  setTheme(theme.id);
                  setOpen(false);
                }}
                className={`flex min-h-[48px] w-full items-center gap-3 rounded-xl px-3 text-start transition-colors hover:bg-muted ${
                  active ? 'bg-brand-soft' : ''
                }`}
              >
                <Icon size={18} className={active ? 'text-brand' : 'text-ink-soft'} aria-hidden />
                <span className="min-w-0 flex-1">
                  <span className="block text-[0.95rem] font-medium">{theme.label}</span>
                  <span className="block text-xs text-ink-faint">{theme.hint}</span>
                </span>
                {active && <Check size={16} className="text-brand" aria-hidden />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
