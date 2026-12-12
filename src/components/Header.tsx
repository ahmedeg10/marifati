'use client';

import { ArrowRight, DatabaseBackup, Menu, PanelRightClose, PanelRightOpen, Search } from 'lucide-react';
import Breadcrumbs from '@/components/Breadcrumbs';
import SaveIndicator from '@/components/SaveIndicator';
import ThemeSwitcher from '@/components/ThemeSwitcher';
import { useStudyStore } from '@/context/StudyStoreContext';
import { APP_NAME } from '@/lib/constants';

/**
 * الشريط العلوي. على الجوال: صف أدوات + صف مسار مستقل (دائمًا ظاهر).
 * على الحاسوب: كل شيء في صف واحد.
 */
export default function Header() {
  const { route, goUp, setDrawerOpen, setSearchOpen, setBackupOpen, settings, updateSettings } = useStudyStore();
  const collapsed = settings.sidebarCollapsed;

  return (
    <header className="relative z-30 shrink-0 border-b border-line bg-canvas/90 pt-safe backdrop-blur ps-safe pe-safe">
      <div className="flex min-h-14 items-center gap-1 px-2 sm:px-4">
        <button
          type="button"
          className="icon-btn md:hidden"
          onClick={() => setDrawerOpen(true)}
          aria-label="فتح القائمة الجانبية"
        >
          <Menu size={22} />
        </button>

        <button
          type="button"
          className="icon-btn hidden md:inline-flex"
          onClick={() => updateSettings({ sidebarCollapsed: !collapsed })}
          aria-label={collapsed ? 'إظهار الشريط الجانبي' : 'إخفاء الشريط الجانبي'}
          aria-pressed={!collapsed}
        >
          {collapsed ? <PanelRightOpen size={20} /> : <PanelRightClose size={20} />}
        </button>

        {route.kind !== 'home' && (
          <button type="button" className="icon-btn" onClick={goUp} aria-label="رجوع للمستوى الأعلى">
            <ArrowRight size={20} />
          </button>
        )}

        <span className="px-1 text-base font-bold tracking-tight md:hidden">{APP_NAME}</span>

        <div className="mx-2 hidden min-w-0 flex-1 md:block">
          <Breadcrumbs />
        </div>
        <div className="flex-1 md:hidden" />

        <SaveIndicator />

        <button
          type="button"
          onClick={() => setSearchOpen(true)}
          className="hidden h-11 min-w-[11rem] items-center gap-2 rounded-xl border border-line bg-card px-3 text-sm text-ink-faint transition-colors hover:border-brand/40 hover:text-ink-soft lg:flex"
          aria-label="بحث في كل المساحة"
        >
          <Search size={17} aria-hidden />
          <span className="flex-1 text-start">بحث…</span>
          <kbd className="kbd">Ctrl K</kbd>
        </button>
        <button
          type="button"
          className="icon-btn lg:hidden"
          onClick={() => setSearchOpen(true)}
          aria-label="بحث في كل المساحة"
        >
          <Search size={20} />
        </button>

        <ThemeSwitcher />

        <button
          type="button"
          className="icon-btn"
          onClick={() => setBackupOpen(true)}
          aria-label="النسخ الاحتياطي"
          title="النسخ الاحتياطي"
        >
          <DatabaseBackup size={20} />
        </button>
      </div>

      <div className="border-t border-line/60 px-3 md:hidden">
        <Breadcrumbs />
      </div>
    </header>
  );
}
