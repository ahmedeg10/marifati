/* ============================================================
 * الأنواع الأساسية لتطبيق «معرفتي»
 * شجرة تكرارية: كل عنصر له parentId (null = الجذر)
 * ============================================================ */

export type NodeType = 'folder' | 'note';

export type FolderColor =
  | 'slate'
  | 'indigo'
  | 'emerald'
  | 'amber'
  | 'rose'
  | 'sky'
  | 'violet'
  | 'teal';

/** حقول مشتركة بين القسم والمذكرة. الأوقات بالميلي ثانية (Date.now()). */
interface BaseNode {
  id: string;
  parentId: string | null;
  title: string;
  createdAt: number;
  updatedAt: number;
}

/** قسم / مجلد: يمكن أن يحتوي أقسامًا فرعية و/أو مذكرات بلا حد للعمق. */
export interface FolderNode extends BaseNode {
  type: 'folder';
  description: string;
  /** Emoji واحد */
  icon: string;
  color: FolderColor;
}

/** مذكرة / شرح: محتوى Markdown. */
export interface NoteNode extends BaseNode {
  type: 'note';
  content: string;
  tags: string[];
  isPinned: boolean;
}

export type TreeNode = FolderNode | NoteNode;

/* ---------------- الإعدادات ---------------- */

export type ThemeId = 'light' | 'sepia' | 'dark';
export type ReaderFontSize = 'small' | 'medium' | 'large' | 'xlarge';
export type ReaderLineHeight = 'normal' | 'relaxed';

export interface AppSettings {
  theme: ThemeId;
  readerFontSize: ReaderFontSize;
  readerLineHeight: ReaderLineHeight;
  sidebarCollapsed: boolean;
  /** أقسام مفتوحة في الشجرة الجانبية */
  expandedFolderIds: string[];
  /** آخر موضع زاره المستخدم (مثل "#/n/abc") ليُستأنف عند فتح التطبيق */
  lastHash: string;
}

/* ---------------- التنقل ---------------- */

export type Route =
  | { kind: 'home' }
  | { kind: 'folder'; id: string }
  | { kind: 'note'; id: string };

/* ---------------- النوافذ المنبثقة المركزية ---------------- */

export type DialogState =
  | { type: 'folder-form'; mode: 'create'; parentId: string | null }
  | { type: 'folder-form'; mode: 'edit'; folderId: string }
  | { type: 'move'; nodeId: string }
  | { type: 'confirm-delete'; nodeId: string }
  | { type: 'quick-add'; parentId: string | null };

/* ---------------- مدخلات التعديل ---------------- */

export interface NewFolderInput {
  parentId: string | null;
  title: string;
  description?: string;
  icon?: string;
  color?: FolderColor;
}

export interface NewNoteInput {
  parentId: string | null;
  title?: string;
  content?: string;
  tags?: string[];
}

export type FolderPatch = Partial<Pick<FolderNode, 'title' | 'description' | 'icon' | 'color'>>;
export type NotePatch = Partial<Pick<NoteNode, 'title' | 'content' | 'tags' | 'isPinned'>>;

/* ---------------- نتائج ومؤشرات ---------------- */

export interface DescendantCounts {
  folders: number;
  notes: number;
  total: number;
}

export interface DeleteSummary {
  folders: number;
  notes: number;
}

export type SaveStatus = 'idle' | 'saving' | 'saved' | 'error';

export interface BootNotice {
  kind: 'storage-unavailable' | 'data-recovered';
  message: string;
}

/* ---------------- البحث ---------------- */

export type MatchField = 'title' | 'tags' | 'description' | 'content';

export interface SearchResult {
  node: TreeNode;
  score: number;
  matchedIn: MatchField[];
  /** سطر من المحتوى يحتوي الكلمة المطلوبة (فارغ إن لم يوجد) */
  snippet: string;
  /** عناوين الأقسام الأب من الجذر حتى القسم المباشر */
  path: string[];
}

/* ---------------- النسخ الاحتياطي ---------------- */

export interface PersistedData {
  version: number;
  nodes: TreeNode[];
}

export interface BackupFile {
  app: 'marifati';
  version: number;
  exportedAt: string;
  nodes: TreeNode[];
}

export type ImportMode = 'merge' | 'replace';

export type ImportResult =
  | {
      ok: true;
      mode: ImportMode;
      folders: number;
      notes: number;
      skipped: number;
      /** false إذا فشل الحفظ في التخزين المحلي بعد الاستيراد */
      persisted: boolean;
    }
  | { ok: false; error: string };
