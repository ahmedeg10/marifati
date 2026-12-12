import { DEFAULT_FOLDER_TITLE, DEFAULT_NOTE_TITLE } from '@/lib/constants';
import type { TreeNode } from '@/types';

/* ============================================================
 * تطبيع النص العربي للبحث
 * يُطبَّق على النص والاستعلام معًا، فلا يهم اختلاف الهمزات
 * أو التشكيل أو التاء المربوطة أو الأرقام الهندية.
 * ============================================================ */

const DIACRITICS = /[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06DC\u06DF-\u06E8\u06EA-\u06ED]/g;
const TATWEEL = /\u0640/g;

export function normalizeText(input: string): string {
  if (!input) return '';
  return input
    .normalize('NFKC')
    .replace(DIACRITICS, '')
    .replace(TATWEEL, '')
    .replace(/[\u0622\u0623\u0625\u0671]/g, '\u0627') // آأإٱ -> ا
    .replace(/\u0649/g, '\u064A') // ى -> ي
    .replace(/\u0629/g, '\u0647') // ة -> ه
    .replace(/\u0624/g, '\u0648') // ؤ -> و
    .replace(/\u0626/g, '\u064A') // ئ -> ي
    .replace(/[\u0660-\u0669]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/[\u06F0-\u06F9]/g, (d) => String(d.charCodeAt(0) - 0x06f0))
    .toLowerCase();
}

/* ============================================================
 * Markdown -> نص عادي (للمعاينات والمقتطفات)
 * ============================================================ */

export function cleanMarkdownLine(line: string): string {
  return line
    .replace(/^\s{0,3}(#{1,6}|>+|[-*+]|\d+[.)])\s+/, '')
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/[*_`~]/g, '')
    .replace(/\|/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/** معاينة قصيرة لبطاقة المذكرة: تتجاوز العناوين والجداول وكتل الكود. */
export function makePreview(markdown: string, maxLength = 140): string {
  const lines = markdown.replace(/```[\s\S]*?```/g, ' ').split('\n');
  const parts: string[] = [];
  let total = 0;
  for (const line of lines) {
    if (/^\s*#{1,6}\s/.test(line)) continue;
    if (/^\s*(\||[-*_]{3,}\s*$)/.test(line)) continue;
    const cleaned = cleanMarkdownLine(line);
    if (!cleaned) continue;
    parts.push(cleaned);
    total += cleaned.length;
    if (total >= maxLength) break;
  }
  const chars = Array.from(parts.join(' '));
  return chars.length > maxLength ? chars.slice(0, maxLength).join('').trimEnd() + '…' : chars.join('');
}

export function countWords(markdown: string): number {
  const text = markdown.replace(/```[\s\S]*?```/g, ' ').replace(/[#>*_`~|\-]/g, ' ');
  const words = text.split(/\s+/).filter(Boolean);
  return words.length;
}

/** زمن القراءة التقريبي بالدقائق (≈ 180 كلمة/دقيقة لمحتوى دراسي). 0 إن كانت المذكرة فارغة. */
export function readingMinutes(markdown: string): number {
  const words = countWords(markdown);
  return words === 0 ? 0 : Math.max(1, Math.ceil(words / 180));
}

/* ============================================================
 * عناوين العرض
 * ============================================================ */

export function getDisplayTitle(node: Pick<TreeNode, 'type' | 'title'>): string {
  const title = node.title.trim();
  if (title) return title;
  return node.type === 'folder' ? DEFAULT_FOLDER_TITLE : DEFAULT_NOTE_TITLE;
}

/* ============================================================
 * التواريخ (أرقام لاتينية لتتناسق مع الأكواد والمصطلحات الإنجليزية)
 * ============================================================ */

export function formatDate(timestamp: number): string {
  try {
    return new Intl.DateTimeFormat('ar-EG-u-nu-latn', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    }).format(new Date(timestamp));
  } catch {
    return new Date(timestamp).toLocaleDateString();
  }
}

export function formatRelativeTime(timestamp: number): string {
  try {
    const seconds = Math.round((Date.now() - timestamp) / 1000);
    if (seconds < 45) return 'الآن';
    const rtf = new Intl.RelativeTimeFormat('ar-EG-u-nu-latn', { numeric: 'auto' });
    const minutes = Math.round(seconds / 60);
    if (minutes < 60) return rtf.format(-minutes, 'minute');
    const hours = Math.round(minutes / 60);
    if (hours < 24) return rtf.format(-hours, 'hour');
    const days = Math.round(hours / 24);
    if (days < 7) return rtf.format(-days, 'day');
    return formatDate(timestamp);
  } catch {
    return formatDate(timestamp);
  }
}

/* ============================================================
 * جموع العربية للأعداد
 * ============================================================ */

interface PluralForms {
  zero: string;
  one: string;
  two: string;
  few: string;
  many: string;
}

export function pluralAr(count: number, forms: PluralForms): string {
  if (count === 0) return forms.zero;
  if (count === 1) return forms.one;
  if (count === 2) return forms.two;
  if (count <= 10) return `${count} ${forms.few}`;
  return `${count} ${forms.many}`;
}

export const FOLDER_COUNT_FORMS: PluralForms = {
  zero: 'لا أقسام',
  one: 'قسم واحد',
  two: 'قسمان',
  few: 'أقسام',
  many: 'قسمًا',
};

export const NOTE_COUNT_FORMS: PluralForms = {
  zero: 'لا مذكرات',
  one: 'مذكرة واحدة',
  two: 'مذكرتان',
  few: 'مذكرات',
  many: 'مذكرة',
};

export const formatFolderCount = (count: number): string => pluralAr(count, FOLDER_COUNT_FORMS);
export const formatNoteCount = (count: number): string => pluralAr(count, NOTE_COUNT_FORMS);
