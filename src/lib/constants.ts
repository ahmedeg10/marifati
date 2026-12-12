import type {
  AppSettings,
  FolderColor,
  ReaderFontSize,
  ReaderLineHeight,
  ThemeId,
} from '@/types';

/* ---------------- هوية التطبيق ---------------- */

export const APP_NAME = 'معرفتي';
export const APP_FULL_NAME = 'معرفتي — مساحة الدراسة والمعرفة';
export const APP_TAGLINE =
  'مساحة هادئة لتنظيم دراستك: موادك الجامعية، ملخصات الكتب، مفردات الإنجليزية وكورسات البرمجة.';

/* ---------------- التخزين ---------------- */

export const STORAGE_KEYS = {
  data: 'marifati:data:v1',
  settings: 'marifati:settings:v1',
  corruptBackup: 'marifati:data:corrupt-backup',
} as const;

export const DATA_VERSION = 1;
export const SAVE_DEBOUNCE_MS = 600;

/* ---------------- حدود التحقق ---------------- */

export const MAX_TITLE_LENGTH = 200;
export const MAX_DESCRIPTION_LENGTH = 500;
export const MAX_TAGS = 20;
export const MAX_TAG_LENGTH = 40;
export const MAX_IMPORT_NODES = 20000;

/* ---------------- افتراضيات ---------------- */

export const DEFAULT_FOLDER_ICON = '📁';
export const DEFAULT_FOLDER_COLOR: FolderColor = 'indigo';
export const DEFAULT_FOLDER_TITLE = 'قسم جديد';
export const DEFAULT_NOTE_TITLE = 'مذكرة بدون عنوان';

/* ---------------- السمات الثلاث ---------------- */

export const THEMES: ReadonlyArray<{
  id: ThemeId;
  label: string;
  hint: string;
  /** لون شريط المتصفح (meta theme-color) */
  themeColor: string;
}> = [
  { id: 'light', label: 'نهاري هادئ', hint: 'خلفية فاتحة نظيفة', themeColor: '#FAFAFA' },
  { id: 'sepia', label: 'ورقي مريح للعين', hint: 'ألوان دافئة تشبه الورق', themeColor: '#F5F0E6' },
  { id: 'dark', label: 'ليلي عميق', hint: 'خلفية داكنة للقراءة الليلية', themeColor: '#0F1115' },
];

export const THEME_IDS: readonly ThemeId[] = ['light', 'sepia', 'dark'];

/* ---------------- ألوان الأقسام (لمسة خفيفة) ---------------- */

export const FOLDER_COLORS: Record<FolderColor, { label: string; hex: string }> = {
  slate: { label: 'رمادي', hex: '#64748B' },
  indigo: { label: 'نيلي', hex: '#6366F1' },
  emerald: { label: 'زمردي', hex: '#10B981' },
  amber: { label: 'عنبري', hex: '#F59E0B' },
  rose: { label: 'وردي', hex: '#F43F5E' },
  sky: { label: 'سماوي', hex: '#0EA5E9' },
  violet: { label: 'بنفسجي', hex: '#8B5CF6' },
  teal: { label: 'فيروزي', hex: '#14B8A6' },
};

export const FOLDER_COLOR_IDS = Object.keys(FOLDER_COLORS) as FolderColor[];

/* ---------------- منتقي الإيموجي ---------------- */

export const EMOJI_CHOICES: readonly string[] = [
  '📁', '📂', '🗂️', '🎓', '🏫', '📚', '📖', '📝', '📒', '✍️',
  '💻', '🖥️', '⌨️', '🧠', '🧮', '📊', '📈', '💼', '🏦', '🌐',
  '🔬', '⚙️', '🛠️', '🔐', '🗄️', '📡', '🧪', '🎯', '💡', '🧩',
  '🔤', '🗣️', '🎧', '📅', '🗓️', '⏳', '🔥', '⭐', '🚀', '🏆',
  '📌', '🌱', '🎨', '🧾', '📐', '🔎', '📋', '🧭', '☕', '🌙',
];

/* ---------------- طباعة القراءة ---------------- */

export const READER_FONT_SIZES: ReadonlyArray<{ id: ReaderFontSize; label: string; size: string }> = [
  { id: 'small', label: 'صغير', size: '0.95rem' },
  { id: 'medium', label: 'متوسط', size: '1.0625rem' },
  { id: 'large', label: 'كبير', size: '1.25rem' },
  { id: 'xlarge', label: 'كبير جداً', size: '1.5rem' },
];

export const READER_LINE_HEIGHTS: ReadonlyArray<{ id: ReaderLineHeight; label: string; value: number }> = [
  { id: 'normal', label: 'عادي', value: 1.8 },
  { id: 'relaxed', label: 'مريح', value: 2.2 },
];

/* ---------------- الإعدادات الافتراضية ---------------- */

export const DEFAULT_SETTINGS: AppSettings = {
  theme: 'light',
  readerFontSize: 'medium',
  readerLineHeight: 'normal',
  sidebarCollapsed: false,
  expandedFolderIds: [],
  lastHash: '',
};

/* ---------------- حُرّاس الأنواع (Type guards) ---------------- */

export function isThemeId(value: unknown): value is ThemeId {
  return typeof value === 'string' && (THEME_IDS as readonly string[]).includes(value);
}

export function isFolderColor(value: unknown): value is FolderColor {
  return typeof value === 'string' && Object.prototype.hasOwnProperty.call(FOLDER_COLORS, value);
}

export function isReaderFontSize(value: unknown): value is ReaderFontSize {
  return READER_FONT_SIZES.some((item) => item.id === value);
}

export function isReaderLineHeight(value: unknown): value is ReaderLineHeight {
  return READER_LINE_HEIGHTS.some((item) => item.id === value);
}

/* ---------------- أيقونة التطبيق (SVG مضمّن — صفر طلبات 404) ---------------- */

const ICON_DEFS =
  '<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1">' +
  '<stop offset="0" stop-color="#6366F1"/><stop offset="1" stop-color="#4338CA"/>' +
  '</linearGradient></defs>';

const ICON_GLYPH =
  '<path d="M256 148c-28-20-70-28-110-24v208c40-4 82 4 110 24 28-20 70-28 110-24V124c-40-4-82 4-110 24z" fill="#FFFFFF"/>' +
  '<path d="M256 148v208" stroke="#4338CA" stroke-width="12" stroke-linecap="round"/>';

export const APP_ICON_SVG =
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">${ICON_DEFS}` +
  `<rect width="512" height="512" rx="112" fill="url(#g)"/>${ICON_GLYPH}</svg>`;

/** نسخة full-bleed للأيقونات القابلة للقص (maskable) */
export const APP_ICON_MASKABLE_SVG =
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">${ICON_DEFS}` +
  `<rect width="512" height="512" fill="url(#g)"/>${ICON_GLYPH}</svg>`;

const toDataUri = (svg: string): string => `data:image/svg+xml,${encodeURIComponent(svg)}`;

export const APP_ICON_DATA_URI = toDataUri(APP_ICON_SVG);
export const APP_ICON_MASKABLE_DATA_URI = toDataUri(APP_ICON_MASKABLE_SVG);
