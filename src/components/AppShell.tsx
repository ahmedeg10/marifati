'use client';

import { useEffect, useRef } from 'react';
import { AlertTriangle, Plus, X } from 'lucide-react';
import BackupModal from '@/components/BackupModal';
import DialogHost from '@/components/DialogHost';
import FolderView from '@/components/FolderView';
import Header from '@/components/Header';
import NoteReaderEditor from '@/components/NoteReaderEditor';
import SearchModal from '@/components/SearchModal';
import { MobileDrawer, SidebarContent } from '@/components/Sidebar';
import { useStudyStore } from '@/context/StudyStoreContext';
import { APP_NAME } from '@/lib/constants';
import { getDisplayTitle } from '@/lib/text';

function BootNoticeBanner() {
  const { bootNotice, dismissBootNotice } = useStudyStore();
  if (!bootNotice) return null;
  return (
    <div
      role="status"
      className="mx-auto mt-4 flex w-[calc(100%-2rem)] max-w-content items-start gap-3 rounded-2xl border border-danger/30 bg-danger-soft p-3.5 text-sm leading-6 text-danger sm:w-[calc(100%-4rem)]"
    >
      <AlertTriangle size={18} className="mt-1 shrink-0" aria-hidden />
      <p className="flex-1">{bootNotice.message}</p>
      <button type="button" className="icon-btn -m-2 !text-danger" onClick={dismissBootNotice} aria-label="إخفاء التنبيه">
        <X size={18} />
      </button>
    </div>
  );
}

/** هيكل التطبيق: شريط جانبي (حاسوب) + درج (جوال) + ترويسة + منطقة المحتوى + زر + العائم. */
export default function AppShell() {
  const {
    route,
    activeNote,
    currentFolder,
    currentFolderId,
    focusMode,
    setFocusMode,
    settings,
    drawerOpen,
    openDialog,
  } = useStudyStore();

  const mainRef = useRef<HTMLElement>(null);
  const routeKey = route.kind === 'home' ? 'home' : `${route.kind}:${route.id}`;

  // ابدأ من أعلى الصفحة عند كل تنقل
  useEffect(() => {
    mainRef.current?.scrollTo?.({ top: 0 });
  }, [routeKey]);

  // وضع التركيز خاص بالمذكرات فقط
  useEffect(() => {
    if (focusMode && route.kind !== 'note') setFocusMode(false);
  }, [focusMode, route.kind, setFocusMode]);

  // عنوان التبويب
  const pageTitle = activeNote ? getDisplayTitle(activeNote) : currentFolder ? getDisplayTitle(currentFolder) : null;
  useEffect(() => {
    document.title = pageTitle ? `${pageTitle} | ${APP_NAME}` : `${APP_NAME} — مساحة الدراسة والمعرفة`;
  }, [pageTitle]);

  // وضع التركيز: ملء شاشة المتصفح عندما يدعمه (اختياري؛ الواجهة تعمل بدونه كما في iOS)
  const focusRef = useRef(focusMode);
  const enteredFullscreen = useRef(false);
  useEffect(() => {
    focusRef.current = focusMode;
    if (!focusMode) {
      if (enteredFullscreen.current && document.fullscreenElement) {
        document.exitFullscreen?.().catch(() => undefined);
      }
      enteredFullscreen.current = false;
      return;
    }
    const root = document.documentElement;
    if (typeof root.requestFullscreen === 'function' && !document.fullscreenElement) {
      root
        .requestFullscreen()
        .then(() => {
          if (focusRef.current) enteredFullscreen.current = true;
          else document.exitFullscreen?.().catch(() => undefined);
        })
        .catch(() => undefined);
    }
  }, [focusMode]);

  useEffect(() => {
    const onChange = () => {
      if (!document.fullscreenElement && enteredFullscreen.current) {
        enteredFullscreen.current = false;
        setFocusMode(false); // خرج المستخدم من ملء الشاشة بـ Esc
      }
    };
    document.addEventListener('fullscreenchange', onChange);
    return () => document.removeEventListener('fullscreenchange', onChange);
  }, [setFocusMode]);

  const showChrome = !focusMode;
  const folderIdForView = route.kind === 'folder' ? route.id : null;

  return (
    <div className="flex h-dvh w-full overflow-hidden bg-canvas text-ink">
      {showChrome && !settings.sidebarCollapsed && (
        <aside
          aria-label="الشريط الجانبي"
          className="hidden w-72 shrink-0 border-e border-line bg-card md:flex md:flex-col lg:w-80"
        >
          <SidebarContent />
        </aside>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        {showChrome && <Header />}

        <main
          ref={mainRef}
          id="main"
          tabIndex={-1}
          className="min-h-0 flex-1 overflow-y-auto overscroll-contain pe-safe ps-safe focus:outline-none"
        >
          <BootNoticeBanner />
          <div key={routeKey} className="animate-fade-in">
            {route.kind === 'note' && activeNote ? (
              <NoteReaderEditor key={activeNote.id} note={activeNote} />
            ) : (
              <FolderView key={routeKey} folderId={folderIdForView} />
            )}
          </div>
        </main>
      </div>

      {/* زر + العائم أسفل اليسار للإبهام (جوال فقط، ويُخفى داخل المذكرات كي لا يغطي النص) */}
      {showChrome && route.kind !== 'note' && (
        <button
          type="button"
          className="fab md:hidden"
          onClick={() => openDialog({ type: 'quick-add', parentId: currentFolderId })}
          aria-label="إضافة قسم أو مذكرة"
        >
          <Plus size={26} aria-hidden />
        </button>
      )}

      {showChrome && drawerOpen && <MobileDrawer />}

      <SearchModal />
      <BackupModal />
      <DialogHost />
    </div>
  );
}
