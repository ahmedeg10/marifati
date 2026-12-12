import {
  DATA_VERSION,
  DEFAULT_FOLDER_COLOR,
  DEFAULT_FOLDER_ICON,
  DEFAULT_FOLDER_TITLE,
  DEFAULT_NOTE_TITLE,
  DEFAULT_SETTINGS,
  MAX_DESCRIPTION_LENGTH,
  MAX_IMPORT_NODES,
  MAX_TAGS,
  MAX_TAG_LENGTH,
  MAX_TITLE_LENGTH,
  STORAGE_KEYS,
  isFolderColor,
  isReaderFontSize,
  isReaderLineHeight,
  isThemeId,
} from '@/lib/constants';
import type { AppSettings, BackupFile, PersistedData, TreeNode } from '@/types';

/* ============================================================
 * طبقة localStorage الآمنة (try/catch + اكتشاف امتلاء المساحة)
 * ============================================================ */

export type WriteResult =
  | { ok: true }
  | { ok: false; reason: 'quota' | 'unavailable' | 'unknown' };

function isQuotaError(error: unknown): boolean {
  if (typeof DOMException === 'undefined' || !(error instanceof DOMException)) return false;
  return (
    error.name === 'QuotaExceededError' ||
    error.name === 'NS_ERROR_DOM_QUOTA_REACHED' ||
    error.code === 22 ||
    error.code === 1014
  );
}

export function isStorageAvailable(): boolean {
  try {
    const probe = '__marifati_probe__';
    window.localStorage.setItem(probe, '1');
    window.localStorage.removeItem(probe);
    return true;
  } catch {
    return false;
  }
}

export function readKey(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

export function writeKey(key: string, value: string): WriteResult {
  try {
    window.localStorage.setItem(key, value);
    return { ok: true };
  } catch (error) {
    if (isQuotaError(error)) return { ok: false, reason: 'quota' };
    if (typeof DOMException !== 'undefined' && error instanceof DOMException && error.name === 'SecurityError') {
      return { ok: false, reason: 'unavailable' };
    }
    return { ok: false, reason: 'unknown' };
  }
}

/* ============================================================
 * تنظيف وتحقق البيانات (عند التحميل والاستيراد)
 * ============================================================ */

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function asString(value: unknown, max: number): string {
  return typeof value === 'string' ? value.slice(0, max) : '';
}

function asTimestamp(value: unknown, fallback: number): number {
  if (typeof value === 'number' && Number.isFinite(value) && value > 0) return Math.floor(value);
  if (typeof value === 'string') {
    const parsed = Date.parse(value);
    if (!Number.isNaN(parsed)) return parsed;
  }
  return fallback;
}

/** وسوم نظيفة: بدون #، بدون تكرار، بحد أقصى للعدد والطول. */
export function cleanTags(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  const out: string[] = [];
  for (const item of value) {
    if (typeof item !== 'string') continue;
    const tag = item.replace(/^#+/, '').trim().slice(0, MAX_TAG_LENGTH);
    if (tag && !out.includes(tag)) out.push(tag);
    if (out.length >= MAX_TAGS) break;
  }
  return out;
}

function sanitizeNode(raw: unknown): TreeNode | null {
  if (!isRecord(raw)) return null;

  const id =
    typeof raw.id === 'string' ? raw.id.trim() : typeof raw.id === 'number' ? String(raw.id) : '';
  if (!id) return null;
  if (raw.type !== 'folder' && raw.type !== 'note') return null;

  const now = Date.now();
  const createdAt = asTimestamp(raw.createdAt, now);
  const updatedAt = asTimestamp(raw.updatedAt, createdAt);
  const parentId =
    typeof raw.parentId === 'string' && raw.parentId.trim() ? raw.parentId.trim() : null;
  const title = asString(raw.title, MAX_TITLE_LENGTH).replace(/[\r\n]+/g, ' ').trim();

  if (raw.type === 'folder') {
    return {
      id,
      parentId,
      type: 'folder',
      title: title || DEFAULT_FOLDER_TITLE,
      description: asString(raw.description, MAX_DESCRIPTION_LENGTH).trim(),
      icon: asString(raw.icon, 16).trim() || DEFAULT_FOLDER_ICON,
      color: isFolderColor(raw.color) ? raw.color : DEFAULT_FOLDER_COLOR,
      createdAt,
      updatedAt,
    };
  }

  return {
    id,
    parentId,
    type: 'note',
    title: title || DEFAULT_NOTE_TITLE,
    content: typeof raw.content === 'string' ? raw.content : '',
    tags: cleanTags(raw.tags),
    isPinned: raw.isPinned === true,
    createdAt,
    updatedAt,
  };
}

/**
 * يُنظّف مصفوفة عناصر مجهولة المصدر ويضمن سلامة الشجرة:
 *  1) حذف العناصر غير الصالحة والمكررة،
 *  2) الأب يجب أن يكون موجودًا وقسمًا، وإلا يصبح العنصر في الجذر،
 *  3) كسر أي حلقة (A داخل B داخل A).
 *
 * مع { repairTree: false } تُنفَّذ الخطوة 1 فقط (تحقق الشكل). يُستخدم عند قراءة
 * ملف نسخة احتياطية قبل دمجه، لأن أب العنصر قد يكون موجودًا في بياناتك الحالية
 * وليس داخل الملف؛ إصلاح الشجرة يتم بعد الدمج.
 */
export function sanitizeNodes(
  rawNodes: readonly unknown[],
  options: { repairTree?: boolean } = {},
): { nodes: TreeNode[]; skipped: number } {
  const byId = new Map<string, TreeNode>();
  let skipped = 0;

  for (const raw of rawNodes) {
    const node = sanitizeNode(raw);
    if (!node || byId.has(node.id)) {
      skipped += 1;
      continue;
    }
    byId.set(node.id, node);
  }

  if (options.repairTree === false) return { nodes: Array.from(byId.values()), skipped };

  for (const node of byId.values()) {
    if (node.parentId === null) continue;
    const parent = byId.get(node.parentId);
    if (!parent || parent.type !== 'folder' || parent.id === node.id) node.parentId = null;
  }

  const limit = byId.size + 1;
  for (const start of byId.values()) {
    let current = start.parentId ? byId.get(start.parentId) : undefined;
    let steps = 0;
    while (current && steps <= limit) {
      if (current.id === start.id) {
        start.parentId = null;
        break;
      }
      current = current.parentId ? byId.get(current.parentId) : undefined;
      steps += 1;
    }
  }

  return { nodes: Array.from(byId.values()), skipped };
}

/** دمج بيانات واردة مع الحالية: الأحدث (updatedAt) يفوز عند تطابق id. */
export function mergeNodes(current: readonly TreeNode[], incoming: readonly TreeNode[]): TreeNode[] {
  const map = new Map<string, TreeNode>();
  for (const node of current) map.set(node.id, node);
  for (const node of incoming) {
    const existing = map.get(node.id);
    if (!existing || node.updatedAt > existing.updatedAt) map.set(node.id, node);
  }
  return sanitizeNodes(Array.from(map.values())).nodes;
}

/* ============================================================
 * تحميل/حفظ البيانات
 * ============================================================ */

export type LoadResult =
  | { status: 'ok'; nodes: TreeNode[] }
  | { status: 'empty' }
  | { status: 'corrupt'; raw: string };

export function extractRawNodes(parsed: unknown): unknown[] | null {
  if (Array.isArray(parsed)) return parsed;
  if (isRecord(parsed) && Array.isArray(parsed.nodes)) return parsed.nodes;
  return null;
}

export function loadStoredNodes(): LoadResult {
  const raw = readKey(STORAGE_KEYS.data);
  if (raw === null) return { status: 'empty' };
  try {
    const rawNodes = extractRawNodes(JSON.parse(raw) as unknown);
    if (!rawNodes) return { status: 'corrupt', raw };
    return { status: 'ok', nodes: sanitizeNodes(rawNodes).nodes };
  } catch {
    return { status: 'corrupt', raw };
  }
}

export function saveNodes(nodes: readonly TreeNode[]): WriteResult {
  const payload: PersistedData = { version: DATA_VERSION, nodes: [...nodes] };
  return writeKey(STORAGE_KEYS.data, JSON.stringify(payload));
}

/* ---------------- الإعدادات ---------------- */

export function loadSettings(): AppSettings | null {
  const raw = readKey(STORAGE_KEYS.settings);
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (!isRecord(parsed)) return null;
    return {
      theme: isThemeId(parsed.theme) ? parsed.theme : DEFAULT_SETTINGS.theme,
      readerFontSize: isReaderFontSize(parsed.readerFontSize)
        ? parsed.readerFontSize
        : DEFAULT_SETTINGS.readerFontSize,
      readerLineHeight: isReaderLineHeight(parsed.readerLineHeight)
        ? parsed.readerLineHeight
        : DEFAULT_SETTINGS.readerLineHeight,
      sidebarCollapsed: parsed.sidebarCollapsed === true,
      expandedFolderIds: Array.isArray(parsed.expandedFolderIds)
        ? parsed.expandedFolderIds.filter((x): x is string => typeof x === 'string').slice(0, 2000)
        : [],
      lastHash:
        typeof parsed.lastHash === 'string' && parsed.lastHash.length < 300 ? parsed.lastHash : '',
    };
  } catch {
    return null;
  }
}

export function saveSettings(settings: AppSettings): void {
  writeKey(STORAGE_KEYS.settings, JSON.stringify(settings));
}

/* ============================================================
 * النسخ الاحتياطي (تصدير / استيراد JSON)
 * ============================================================ */

export function buildBackupJson(nodes: readonly TreeNode[]): string {
  const backup: BackupFile = {
    app: 'marifati',
    version: DATA_VERSION,
    exportedAt: new Date().toISOString(),
    nodes: [...nodes],
  };
  return JSON.stringify(backup, null, 2);
}

export function buildBackupFilename(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `marifati-backup-${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}.json`;
}

export type ParsedBackup =
  | { ok: true; nodes: TreeNode[]; skipped: number }
  | { ok: false; error: string };

export function parseBackup(json: string): ParsedBackup {
  let parsed: unknown;
  try {
    parsed = JSON.parse(json.replace(/^\uFEFF/, ''));
  } catch {
    return { ok: false, error: 'الملف ليس بصيغة JSON صحيحة.' };
  }
  const rawNodes = extractRawNodes(parsed);
  if (!rawNodes) {
    return { ok: false, error: 'لم يتم العثور على أقسام أو مذكرات داخل هذا الملف.' };
  }
  if (rawNodes.length > MAX_IMPORT_NODES) {
    return { ok: false, error: 'عدد العناصر في الملف كبير جدًا.' };
  }
  const { nodes, skipped } = sanitizeNodes(rawNodes, { repairTree: false });
  if (nodes.length === 0) {
    return { ok: false, error: 'الملف لا يحتوي على أقسام أو مذكرات صالحة.' };
  }
  return { ok: true, nodes, skipped };
}

/** تنزيل نص كملف (يعمل على المتصفحات والـ PWA). */
export function downloadTextFile(
  filename: string,
  text: string,
  mime = 'application/json;charset=utf-8',
): void {
  const blob = new Blob([text], { type: mime });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  anchor.rel = 'noopener';
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
}

export function readFileAsText(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : '');
    reader.onerror = () => reject(new Error('تعذّرت قراءة الملف.'));
    reader.readAsText(file, 'utf-8');
  });
}
