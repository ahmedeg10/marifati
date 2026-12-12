'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { createStarterData } from '@/data/starterData';
import {
  DEFAULT_FOLDER_COLOR,
  DEFAULT_FOLDER_ICON,
  DEFAULT_FOLDER_TITLE,
  DEFAULT_NOTE_TITLE,
  DEFAULT_SETTINGS,
  MAX_DESCRIPTION_LENGTH,
  MAX_TITLE_LENGTH,
  SAVE_DEBOUNCE_MS,
  STORAGE_KEYS,
  THEMES,
  isFolderColor,
  isThemeId,
} from '@/lib/constants';
import { searchNodes } from '@/lib/search';
import {
  buildBackupJson,
  cleanTags,
  isStorageAvailable,
  loadSettings,
  loadStoredNodes,
  mergeNodes,
  parseBackup,
  sanitizeNodes,
  saveNodes,
  saveSettings,
  writeKey,
  type WriteResult,
} from '@/lib/storage';
import {
  EMPTY_COUNTS,
  HOME_ROUTE,
  buildIndex,
  computeCounts,
  generateId,
  getChildren as getChildrenOf,
  getDescendantIds as getDescendantIdsOf,
  getPath as getPathOf,
  isSelfOrDescendant,
  normalizeHash,
  parseHash,
  resolveRoute,
  routeToHash,
  routesEqual,
  type TreeIndex,
} from '@/lib/tree';
import type {
  AppSettings,
  BootNotice,
  DeleteSummary,
  DescendantCounts,
  DialogState,
  FolderNode,
  FolderPatch,
  ImportMode,
  ImportResult,
  NewFolderInput,
  NewNoteInput,
  NoteNode,
  NotePatch,
  Route,
  SaveStatus,
  SearchResult,
  ThemeId,
  TreeNode,
} from '@/types';

/* ============================================================
 * واجهة الـ Store
 * ============================================================ */

export interface StudyStoreValue {
  /* --- دورة الحياة (امنع الـ Hydration errors بعرض Skeleton حتى isMounted) --- */
  isMounted: boolean;
  bootNotice: BootNotice | null;
  dismissBootNotice: () => void;
  saveStatus: SaveStatus;
  saveError: string | null;
  /** حفظ فوري (مثلًا بعد فشل الحفظ بسبب امتلاء المساحة) */
  retrySave: () => void;

  /* --- البيانات --- */
  nodes: readonly TreeNode[];
  index: TreeIndex;
  /** إجمالي الأقسام والمذكرات في كل المساحة */
  totals: DescendantCounts;
  getNode: (id: string) => TreeNode | undefined;
  /** أبناء قسم (null = الجذر): الأقسام أولًا ثم المذكرات (المثبّتة أولًا) */
  getChildren: (parentId: string | null) => readonly TreeNode[];
  /** المسار من الجذر حتى العنصر (يشمله) */
  getPath: (id: string | null) => TreeNode[];
  /** عدد العناصر المتداخلة داخل قسم (null = كل المساحة) */
  getCounts: (folderId: string | null) => DescendantCounts;
  getDescendantIds: (id: string) => string[];
  /** بحث عام، أو داخل قسم محدد (يشمل كل ما يتفرع منه) */
  search: (query: string, scopeFolderId?: string | null, limit?: number) => SearchResult[];

  /* --- التعديل --- */
  createFolder: (input: NewFolderInput) => string;
  createNote: (input: NewNoteInput) => string;
  updateFolder: (id: string, patch: FolderPatch) => void;
  updateNote: (id: string, patch: NotePatch) => void;
  togglePin: (id: string) => void;
  /** نقل عنصر لقسم آخر (null = الجذر). يُرجع false إن كان النقل غير مسموح. */
  moveNode: (id: string, newParentId: string | null) => boolean;
  /** حذف تتابعي (Cascade). يُرجع عدد ما حُذف فعليًا بما فيه العنصر نفسه. */
  deleteNode: (id: string) => DeleteSummary;

  /* --- النسخ الاحتياطي --- */
  exportBackup: () => string;
  importBackup: (json: string, mode: ImportMode) => ImportResult;
  /** يعيد إضافة/تحديث المحتوى التجريبي دون المساس ببقية بياناتك */
  restoreStarterContent: () => void;
  /** يمسح كل شيء */
  resetAll: () => void;

  /* --- التنقل (مبني على location.hash فيعمل زر الرجوع) --- */
  route: Route;
  currentFolderId: string | null;
  currentFolder: FolderNode | null;
  activeNote: NoteNode | null;
  /** من أعلى قسم حتى العنصر المفتوح (القسم أو المذكرة). الرئيسية تُضاف في الواجهة. */
  breadcrumbs: TreeNode[];
  navigate: (route: Route, options?: { replace?: boolean }) => void;
  goHome: () => void;
  goToFolder: (id: string | null) => void;
  goToNote: (id: string) => void;
  /** خطوة للأعلى: من مذكرة إلى قسمها، ومن قسم إلى القسم الأب أو الرئيسية */
  goUp: () => void;

  /* --- الإعدادات --- */
  settings: AppSettings;
  updateSettings: (patch: Partial<AppSettings>) => void;
  setTheme: (theme: ThemeId) => void;
  expandedIds: ReadonlySet<string>;
  toggleFolderExpanded: (id: string) => void;

  /* --- حالة الواجهة المشتركة --- */
  searchOpen: boolean;
  setSearchOpen: (open: boolean) => void;
  backupOpen: boolean;
  setBackupOpen: (open: boolean) => void;
  drawerOpen: boolean;
  setDrawerOpen: (open: boolean) => void;
  focusMode: boolean;
  setFocusMode: (open: boolean) => void;
  dialog: DialogState | null;
  openDialog: (dialog: DialogState) => void;
  closeDialog: () => void;
}

const StudyStoreContext = createContext<StudyStoreValue | null>(null);

export function useStudyStore(): StudyStoreValue {
  const value = useContext(StudyStoreContext);
  if (!value) throw new Error('useStudyStore must be used inside <StudyStoreProvider>');
  return value;
}

/* ============================================================
 * مساعدات داخلية
 * ============================================================ */

function describeWriteError(reason: Extract<WriteResult, { ok: false }>['reason']): string {
  switch (reason) {
    case 'quota':
      return 'مساحة التخزين في المتصفح ممتلئة. صدّر نسخة احتياطية الآن، ثم احذف ما لا تحتاجه.';
    case 'unavailable':
      return 'التخزين المحلي غير متاح في هذا المتصفح، فلن تُحفظ التغييرات.';
    default:
      return 'تعذّر حفظ التغييرات. حاول مجددًا أو صدّر نسخة احتياطية.';
  }
}

function cleanFolderTitle(value: string, fallback: string): string {
  return value.replace(/[\r\n]+/g, ' ').trim().slice(0, MAX_TITLE_LENGTH) || fallback;
}

function sameTags(a: readonly string[], b: readonly string[]): boolean {
  return a.length === b.length && a.every((tag, i) => tag === b[i]);
}

function validParentId(nodes: readonly TreeNode[], parentId: string | null): string | null {
  if (!parentId) return null;
  return nodes.some((n) => n.id === parentId && n.type === 'folder') ? parentId : null;
}

function readBootTheme(): ThemeId {
  const attr = document.documentElement.getAttribute('data-theme');
  return isThemeId(attr) ? attr : 'light';
}

function asFolder(node: TreeNode | undefined): FolderNode | null {
  return node && node.type === 'folder' ? node : null;
}

function asNote(node: TreeNode | undefined): NoteNode | null {
  return node && node.type === 'note' ? node : null;
}

/* ============================================================
 * Provider
 * ============================================================ */

export function StudyStoreProvider({ children }: { children: ReactNode }) {
  const [isMounted, setIsMounted] = useState(false);
  const [nodes, setNodes] = useState<TreeNode[]>([]);
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [rawRoute, setRawRoute] = useState<Route>(HOME_ROUTE);
  const [saveStatus, setSaveStatus] = useState<SaveStatus>('idle');
  const [saveError, setSaveError] = useState<string | null>(null);
  const [bootNotice, setBootNotice] = useState<BootNotice | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [backupOpen, setBackupOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [focusMode, setFocusMode] = useState(false);
  const [dialog, setDialog] = useState<DialogState | null>(null);

  /** المصدر الفوري للحقيقة: يتحدث بشكل متزامن قبل إعادة الرسم. */
  const nodesRef = useRef<TreeNode[]>([]);
  const dirtyRef = useRef(false);
  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const routeRef = useRef<Route>(HOME_ROUTE);

  /* ---------------- الحفظ المؤجّل (debounced) ---------------- */

  const persistNow = useCallback(() => {
    if (saveTimerRef.current !== null) {
      clearTimeout(saveTimerRef.current);
      saveTimerRef.current = null;
    }
    if (!dirtyRef.current) return;
    const result = saveNodes(nodesRef.current);
    if (result.ok) {
      dirtyRef.current = false;
      setSaveStatus('saved');
      setSaveError(null);
    } else {
      setSaveStatus('error');
      setSaveError(describeWriteError(result.reason));
    }
  }, []);

  const scheduleSave = useCallback(() => {
    dirtyRef.current = true;
    setSaveStatus('saving');
    if (saveTimerRef.current !== null) clearTimeout(saveTimerRef.current);
    saveTimerRef.current = setTimeout(persistNow, SAVE_DEBOUNCE_MS);
  }, [persistNow]);

  /** كل تعديل على البيانات يمر من هنا: تحديث فوري + جدولة حفظ. */
  const commit = useCallback(
    (updater: (prev: TreeNode[]) => TreeNode[]) => {
      const prev = nodesRef.current;
      const next = updater(prev);
      if (next === prev) return;
      nodesRef.current = next;
      setNodes(next);
      scheduleSave();
    },
    [scheduleSave],
  );

  /* ---------------- التحميل الأولي (بعد الـ mount فقط) ---------------- */

  useEffect(() => {
    let notice: BootNotice | null = null;
    let initialNodes: TreeNode[];

    if (!isStorageAvailable()) {
      initialNodes = createStarterData();
      notice = {
        kind: 'storage-unavailable',
        message:
          'التخزين المحلي غير متاح في هذا المتصفح (ربما بسبب التصفح الخاص). ستعمل المساحة مؤقتًا ولن تُحفظ التغييرات، فاستخدم «النسخ الاحتياطي» لحفظ عملك.',
      };
    } else {
      const loaded = loadStoredNodes();
      if (loaded.status === 'ok') {
        initialNodes = loaded.nodes;
      } else {
        if (loaded.status === 'corrupt') {
          const kept = writeKey(STORAGE_KEYS.corruptBackup, loaded.raw).ok;
          notice = {
            kind: 'data-recovered',
            message: kept
              ? 'تعذّرت قراءة البيانات المحفوظة فتمت استعادة المحتوى التجريبي. احتفظنا بنسخة من البيانات القديمة على جهازك.'
              : 'تعذّرت قراءة البيانات المحفوظة فتمت استعادة المحتوى التجريبي.',
          };
        }
        initialNodes = createStarterData();
        saveNodes(initialNodes);
      }
    }

    const initialSettings: AppSettings = loadSettings() ?? { ...DEFAULT_SETTINGS, theme: readBootTheme() };

    let initialRoute = parseHash(window.location.hash);
    const hasHash = normalizeHash(window.location.hash) !== '#/';
    if (!hasHash && initialSettings.lastHash) {
      const restored = parseHash(initialSettings.lastHash);
      if (restored.kind !== 'home') {
        initialRoute = restored;
        try {
          window.history.replaceState(null, '', initialSettings.lastHash);
        } catch {
          /* تجاهل */
        }
      }
    }

    nodesRef.current = initialNodes;
    setNodes(initialNodes);
    setSettings(initialSettings);
    setRawRoute(initialRoute);
    if (notice) setBootNotice(notice);
    setIsMounted(true);
  }, []);

  /* ---------------- تفريغ الحفظ عند مغادرة الصفحة ---------------- */

  useEffect(() => {
    const flush = () => persistNow();
    const onVisibility = () => {
      if (document.visibilityState === 'hidden') persistNow();
    };
    window.addEventListener('pagehide', flush);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.removeEventListener('pagehide', flush);
      document.removeEventListener('visibilitychange', onVisibility);
      persistNow();
    };
  }, [persistNow]);

  /* ---------------- مزامنة التبويبات: تبنّي تغييرات تبويب آخر إن لم يكن لدينا تغييرات غير محفوظة ---------------- */

  useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      if (event.key !== STORAGE_KEYS.data || event.newValue === null) return;
      if (dirtyRef.current) return;
      const loaded = loadStoredNodes();
      if (loaded.status === 'ok') {
        nodesRef.current = loaded.nodes;
        setNodes(loaded.nodes);
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  /* ---------------- مشتقات البيانات ---------------- */

  const index = useMemo(() => buildIndex(nodes), [nodes]);
  const counts = useMemo(() => computeCounts(index), [index]);
  const totals = useMemo<DescendantCounts>(() => {
    let folders = 0;
    let notes = 0;
    for (const node of nodes) {
      if (node.type === 'folder') folders += 1;
      else notes += 1;
    }
    return { folders, notes, total: folders + notes };
  }, [nodes]);

  /* ---------------- التنقل ---------------- */

  const route = useMemo(() => resolveRoute(rawRoute, index), [rawRoute, index]);

  useEffect(() => {
    routeRef.current = route;
  });

  // تصحيح الرابط إن أشار إلى عنصر محذوف
  useEffect(() => {
    if (!isMounted || route === rawRoute) return;
    setRawRoute(route);
    try {
      window.history.replaceState(null, '', routeToHash(route));
    } catch {
      /* تجاهل */
    }
  }, [route, rawRoute, isMounted]);

  // زر الرجوع/الأمام في المتصفح
  useEffect(() => {
    const onHashChange = () => {
      const next = parseHash(window.location.hash);
      setRawRoute((prev) => (routesEqual(prev, next) ? prev : next));
      setDrawerOpen(false);
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const navigate = useCallback((next: Route, options?: { replace?: boolean }) => {
    routeRef.current = next; // فوري: يضمن أن goUp() المتتالية تقرأ آخر موضع قبل إعادة الرسم
    setRawRoute((prev) => (routesEqual(prev, next) ? prev : next));
    setDrawerOpen(false);
    if (typeof window === 'undefined') return;
    const hash = routeToHash(next);
    if (normalizeHash(window.location.hash) === hash) return;
    if (options?.replace) {
      try {
        window.history.replaceState(null, '', hash);
      } catch {
        /* تجاهل */
      }
    } else {
      window.location.hash = hash;
    }
  }, []);

  const goHome = useCallback(() => navigate(HOME_ROUTE), [navigate]);

  const goToFolder = useCallback(
    (id: string | null) => navigate(id ? { kind: 'folder', id } : HOME_ROUTE),
    [navigate],
  );

  const goToNote = useCallback((id: string) => navigate({ kind: 'note', id }), [navigate]);

  const goUp = useCallback(() => {
    const current = routeRef.current;
    if (current.kind === 'home') return;
    const node = nodesRef.current.find((n) => n.id === current.id);
    const parentId = node?.parentId ?? null;
    navigate(parentId ? { kind: 'folder', id: parentId } : HOME_ROUTE);
  }, [navigate]);

  let currentFolderId: string | null = null;
  if (route.kind === 'folder') currentFolderId = route.id;
  else if (route.kind === 'note') currentFolderId = index.byId.get(route.id)?.parentId ?? null;

  const currentFolder = currentFolderId ? asFolder(index.byId.get(currentFolderId)) : null;
  const activeNote = route.kind === 'note' ? asNote(index.byId.get(route.id)) : null;

  const breadcrumbs = useMemo(
    () => (route.kind === 'home' ? [] : getPathOf(index, route.id)),
    [route, index],
  );

  /* ---------------- الإعدادات ---------------- */

  const updateSettings = useCallback((patch: Partial<AppSettings>) => {
    setSettings((prev) => ({ ...prev, ...patch }));
  }, []);

  const setTheme = useCallback((theme: ThemeId) => {
    setSettings((prev) => (prev.theme === theme ? prev : { ...prev, theme }));
  }, []);

  const toggleFolderExpanded = useCallback((id: string) => {
    setSettings((prev) => {
      const isOpen = prev.expandedFolderIds.includes(id);
      return {
        ...prev,
        expandedFolderIds: isOpen
          ? prev.expandedFolderIds.filter((x) => x !== id)
          : [...prev.expandedFolderIds, id],
      };
    });
  }, []);

  const expandedIds = useMemo<ReadonlySet<string>>(
    () => new Set(settings.expandedFolderIds),
    [settings.expandedFolderIds],
  );

  // حفظ الإعدادات
  useEffect(() => {
    if (!isMounted) return;
    saveSettings(settings);
  }, [settings, isMounted]);

  // تطبيق السمة على <html> وشريط المتصفح
  useEffect(() => {
    if (!isMounted) return;
    document.documentElement.setAttribute('data-theme', settings.theme);
    const color = THEMES.find((t) => t.id === settings.theme)?.themeColor ?? '#FAFAFA';
    let meta = document.querySelector('meta[name="theme-color"]');
    if (!meta) {
      meta = document.createElement('meta');
      meta.setAttribute('name', 'theme-color');
      document.head.appendChild(meta);
    }
    meta.setAttribute('content', color);
  }, [settings.theme, isMounted]);

  // تذكّر آخر موضع
  useEffect(() => {
    if (!isMounted) return;
    const hash = routeToHash(route);
    setSettings((prev) => (prev.lastHash === hash ? prev : { ...prev, lastHash: hash }));
  }, [route, isMounted]);

  // افتح الأقسام الأب تلقائيًا في الشجرة الجانبية عند الانتقال
  useEffect(() => {
    if (!isMounted || !currentFolderId) return;
    const ids = getPathOf(index, currentFolderId)
      .filter((n) => n.type === 'folder')
      .map((n) => n.id);
    setSettings((prev) => {
      const missing = ids.filter((id) => !prev.expandedFolderIds.includes(id));
      return missing.length > 0
        ? { ...prev, expandedFolderIds: [...prev.expandedFolderIds, ...missing] }
        : prev;
    });
    // عمدًا لا نضيف index: لا نريد إعادة فتح ما أغلقه المستخدم عند كل تعديل.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentFolderId, isMounted]);

  /* ---------------- اختصار Ctrl/Cmd + K ---------------- */

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const isK = event.code === 'KeyK' || (event.key || '').toLowerCase() === 'k';
      if (isK && (event.ctrlKey || event.metaKey) && !event.altKey && !event.shiftKey) {
        event.preventDefault();
        setSearchOpen((open) => !open);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  /* ---------------- القراءة ---------------- */

  const getNode = useCallback((id: string) => index.byId.get(id), [index]);
  const getChildren = useCallback((parentId: string | null) => getChildrenOf(index, parentId), [index]);
  const getPath = useCallback((id: string | null) => getPathOf(index, id), [index]);
  const getDescendantIds = useCallback((id: string) => getDescendantIdsOf(index, id), [index]);
  const getCounts = useCallback(
    (folderId: string | null): DescendantCounts =>
      folderId ? (counts.get(folderId) ?? EMPTY_COUNTS) : totals,
    [counts, totals],
  );
  const search = useCallback(
    (query: string, scopeFolderId: string | null = null, limit = 60): SearchResult[] =>
      searchNodes(index, query, { scopeFolderId, limit }),
    [index],
  );

  /* ---------------- التعديل ---------------- */

  const createFolder = useCallback(
    (input: NewFolderInput): string => {
      const now = Date.now();
      const id = generateId('f');
      const node: FolderNode = {
        id,
        parentId: validParentId(nodesRef.current, input.parentId),
        type: 'folder',
        title: cleanFolderTitle(input.title, DEFAULT_FOLDER_TITLE),
        description: (input.description ?? '').trim().slice(0, MAX_DESCRIPTION_LENGTH),
        icon: (input.icon ?? '').trim().slice(0, 16) || DEFAULT_FOLDER_ICON,
        color: isFolderColor(input.color) ? input.color : DEFAULT_FOLDER_COLOR,
        createdAt: now,
        updatedAt: now,
      };
      commit((prev) => [...prev, node]);
      return id;
    },
    [commit],
  );

  const createNote = useCallback(
    (input: NewNoteInput): string => {
      const now = Date.now();
      const id = generateId('n');
      const node: NoteNode = {
        id,
        parentId: validParentId(nodesRef.current, input.parentId),
        type: 'note',
        title: cleanFolderTitle(input.title ?? '', DEFAULT_NOTE_TITLE),
        content: input.content ?? '',
        tags: cleanTags(input.tags ?? []),
        isPinned: false,
        createdAt: now,
        updatedAt: now,
      };
      commit((prev) => [...prev, node]);
      return id;
    },
    [commit],
  );

  const updateFolder = useCallback(
    (id: string, patch: FolderPatch): void => {
      commit((prev) => {
        let changed = false;
        const next = prev.map((node): TreeNode => {
          if (node.id !== id || node.type !== 'folder') return node;
          const title =
            patch.title !== undefined ? cleanFolderTitle(patch.title, node.title) : node.title;
          const description =
            patch.description !== undefined
              ? patch.description.trim().slice(0, MAX_DESCRIPTION_LENGTH)
              : node.description;
          const icon =
            patch.icon !== undefined
              ? patch.icon.trim().slice(0, 16) || node.icon
              : node.icon;
          const color =
            patch.color !== undefined && isFolderColor(patch.color) ? patch.color : node.color;
          if (
            title === node.title &&
            description === node.description &&
            icon === node.icon &&
            color === node.color
          ) {
            return node;
          }
          changed = true;
          return { ...node, title, description, icon, color, updatedAt: Date.now() };
        });
        return changed ? next : prev;
      });
    },
    [commit],
  );

  const updateNote = useCallback(
    (id: string, patch: NotePatch): void => {
      commit((prev) => {
        let changed = false;
        const next = prev.map((node): TreeNode => {
          if (node.id !== id || node.type !== 'note') return node;
          // العنوان يُحفظ كما يكتبه المستخدم (دون trim) كي لا يقفز المؤشر أثناء الكتابة
          const title =
            patch.title !== undefined
              ? patch.title.replace(/[\r\n]+/g, ' ').slice(0, MAX_TITLE_LENGTH)
              : node.title;
          const content = patch.content !== undefined ? patch.content : node.content;
          const tags = patch.tags !== undefined ? cleanTags(patch.tags) : node.tags;
          const isPinned = patch.isPinned !== undefined ? patch.isPinned : node.isPinned;
          if (
            title === node.title &&
            content === node.content &&
            isPinned === node.isPinned &&
            sameTags(tags, node.tags)
          ) {
            return node;
          }
          changed = true;
          return { ...node, title, content, tags, isPinned, updatedAt: Date.now() };
        });
        return changed ? next : prev;
      });
    },
    [commit],
  );

  const togglePin = useCallback(
    (id: string): void => {
      const target = nodesRef.current.find((n) => n.id === id);
      if (target && target.type === 'note') updateNote(id, { isPinned: !target.isPinned });
    },
    [updateNote],
  );

  const moveNode = useCallback(
    (id: string, newParentId: string | null): boolean => {
      const idx = buildIndex(nodesRef.current);
      const target = idx.byId.get(id);
      if (!target || target.parentId === newParentId) return false;
      if (newParentId !== null) {
        const parent = idx.byId.get(newParentId);
        if (!parent || parent.type !== 'folder') return false;
        if (isSelfOrDescendant(idx, id, newParentId)) return false;
      }
      commit((prev) =>
        prev.map((node): TreeNode =>
          node.id === id ? { ...node, parentId: newParentId, updatedAt: Date.now() } : node,
        ),
      );
      return true;
    },
    [commit],
  );

  const deleteNode = useCallback(
    (id: string): DeleteSummary => {
      const idx = buildIndex(nodesRef.current);
      const target = idx.byId.get(id);
      if (!target) return { folders: 0, notes: 0 };

      const ids = new Set<string>([id, ...getDescendantIdsOf(idx, id)]);
      let folders = 0;
      let notes = 0;
      for (const removedId of ids) {
        const node = idx.byId.get(removedId);
        if (!node) continue;
        if (node.type === 'folder') folders += 1;
        else notes += 1;
      }

      commit((prev) => prev.filter((node) => !ids.has(node.id)));
      setSettings((prev) =>
        prev.expandedFolderIds.some((x) => ids.has(x))
          ? { ...prev, expandedFolderIds: prev.expandedFolderIds.filter((x) => !ids.has(x)) }
          : prev,
      );

      const current = routeRef.current;
      if (current.kind !== 'home' && ids.has(current.id)) {
        navigate(target.parentId ? { kind: 'folder', id: target.parentId } : HOME_ROUTE, {
          replace: true,
        });
      }
      return { folders, notes };
    },
    [commit, navigate],
  );

  /* ---------------- النسخ الاحتياطي ---------------- */

  const exportBackup = useCallback(() => buildBackupJson(nodesRef.current), []);

  const importBackup = useCallback(
    (json: string, mode: ImportMode): ImportResult => {
      const parsed = parseBackup(json);
      if (!parsed.ok) return parsed;

      // الشجرة تُصلَّح بعد الدمج/الاستبدال (الآباء المفقودون → الجذر، كسر الحلقات)
      const next =
        mode === 'replace' ? sanitizeNodes(parsed.nodes).nodes : mergeNodes(nodesRef.current, parsed.nodes);
      commit(() => next);
      persistNow();

      let folders = 0;
      let notes = 0;
      for (const node of parsed.nodes) {
        if (node.type === 'folder') folders += 1;
        else notes += 1;
      }
      return {
        ok: true,
        mode,
        folders,
        notes,
        skipped: parsed.skipped,
        persisted: !dirtyRef.current,
      };
    },
    [commit, persistNow],
  );

  const restoreStarterContent = useCallback((): void => {
    const starter = createStarterData();
    const starterIds = new Set(starter.map((node) => node.id));
    commit((prev) => sanitizeNodes([...prev.filter((n) => !starterIds.has(n.id)), ...starter]).nodes);
    persistNow();
    navigate(HOME_ROUTE);
  }, [commit, persistNow, navigate]);

  const resetAll = useCallback((): void => {
    commit(() => []);
    setSettings((prev) => ({ ...prev, expandedFolderIds: [] }));
    persistNow();
    navigate(HOME_ROUTE, { replace: true });
  }, [commit, persistNow, navigate]);

  const retrySave = useCallback(() => {
    dirtyRef.current = true;
    persistNow();
  }, [persistNow]);

  const dismissBootNotice = useCallback(() => setBootNotice(null), []);
  const openDialog = useCallback((next: DialogState) => setDialog(next), []);
  const closeDialog = useCallback(() => setDialog(null), []);

  /* ---------------- القيمة المشتركة ---------------- */

  const value: StudyStoreValue = {
    isMounted,
    bootNotice,
    dismissBootNotice,
    saveStatus,
    saveError,
    retrySave,

    nodes,
    index,
    totals,
    getNode,
    getChildren,
    getPath,
    getCounts,
    getDescendantIds,
    search,

    createFolder,
    createNote,
    updateFolder,
    updateNote,
    togglePin,
    moveNode,
    deleteNode,

    exportBackup,
    importBackup,
    restoreStarterContent,
    resetAll,

    route,
    currentFolderId,
    currentFolder,
    activeNote,
    breadcrumbs,
    navigate,
    goHome,
    goToFolder,
    goToNote,
    goUp,

    settings,
    updateSettings,
    setTheme,
    expandedIds,
    toggleFolderExpanded,

    searchOpen,
    setSearchOpen,
    backupOpen,
    setBackupOpen,
    drawerOpen,
    setDrawerOpen,
    focusMode,
    setFocusMode,
    dialog,
    openDialog,
    closeDialog,
  };

  return <StudyStoreContext.Provider value={value}>{children}</StudyStoreContext.Provider>;
}
