/* ============================================================
 * دوال نقية لتعديل نص Markdown داخل محرر <textarea>
 * كل دالة تأخذ (النص، بداية التحديد، نهاية التحديد) وتُرجع النص الجديد + التحديد الجديد.
 * ============================================================ */

export interface EditResult {
  text: string;
  selStart: number;
  selEnd: number;
}

export type EditOp = (text: string, start: number, end: number) => EditResult;

interface LineRange {
  lineStart: number;
  lineEnd: number;
}

function lineRange(text: string, start: number, end: number): LineRange {
  // تحديد ينتهي بسطر جديد لا يشمل السطر التالي
  const effectiveEnd = end > start && text[end - 1] === '\n' ? end - 1 : end;
  const lineStart = start <= 0 ? 0 : text.lastIndexOf('\n', start - 1) + 1;
  const newline = text.indexOf('\n', effectiveEnd);
  return { lineStart, lineEnd: newline === -1 ? text.length : newline };
}

function transformLines(
  text: string,
  start: number,
  end: number,
  fn: (line: string, index: number) => string,
): EditResult {
  const { lineStart, lineEnd } = lineRange(text, start, end);
  const block = text.slice(lineStart, lineEnd);
  const lines = block.split('\n');
  const mapped = lines.map(fn);
  const nextBlock = mapped.join('\n');
  const totalDelta = nextBlock.length - block.length;
  const firstDelta = mapped[0].length - lines[0].length;
  const selStart = Math.max(lineStart, start + firstDelta);
  const selEnd = Math.max(selStart, end + totalDelta);
  return {
    text: text.slice(0, lineStart) + nextBlock + text.slice(lineEnd),
    selStart,
    selEnd,
  };
}

/* ---------------- تنسيق مضمّن: **bold** و `code` ... ---------------- */

export function wrapSelection(
  text: string,
  start: number,
  end: number,
  before: string,
  after: string = before,
  placeholder = '',
): EditResult {
  const selected = text.slice(start, end);

  // إن كان التحديد محاطًا بالعلامات فعلًا → أزلها (تبديل)
  if (
    selected &&
    start >= before.length &&
    text.slice(start - before.length, start) === before &&
    text.slice(end, end + after.length) === after
  ) {
    const from = start - before.length;
    return {
      text: text.slice(0, from) + selected + text.slice(end + after.length),
      selStart: from,
      selEnd: from + selected.length,
    };
  }

  const inner = selected || placeholder;
  return {
    text: text.slice(0, start) + before + inner + after + text.slice(end),
    selStart: start + before.length,
    selEnd: start + before.length + inner.length,
  };
}

export const toggleBold: EditOp = (t, s, e) => wrapSelection(t, s, e, '**', '**', 'نص مهم');
export const toggleItalic: EditOp = (t, s, e) => wrapSelection(t, s, e, '*', '*', 'نص مائل');
export const toggleInlineCode: EditOp = (t, s, e) => wrapSelection(t, s, e, '`', '`', 'code');

/* ---------------- العناوين ---------------- */

const HEADING_RE = /^\s*#{1,6}\s+/;

export function toggleHeading(text: string, start: number, end: number, level: 1 | 2 | 3): EditResult {
  const prefix = `${'#'.repeat(level)} `;
  const { lineStart, lineEnd } = lineRange(text, start, end);
  const lines = text.slice(lineStart, lineEnd).split('\n');
  const multi = lines.length > 1;
  const targets = lines.filter((l) => !multi || l.trim() !== '');
  const alreadyThisLevel = targets.length > 0 && targets.every((l) => l.startsWith(prefix));

  return transformLines(text, start, end, (line) => {
    if (multi && line.trim() === '') return line;
    const body = line.replace(HEADING_RE, '');
    return alreadyThisLevel ? body : prefix + body;
  });
}

/* ---------------- القوائم والاقتباس ---------------- */

export type PrefixKind = 'ul' | 'ol' | 'quote' | 'task';

const TASK_RE = /^(\s*)[-*+]\s+\[[ xX]\]\s+/;
const UL_RE = /^(\s*)[-*+]\s+(?!\[[ xX]\]\s)/;
const OL_RE = /^(\s*)\d+[.)]\s+/;
const QUOTE_RE = /^(\s*)>\s?/;
const LIST_FAMILY = [TASK_RE, UL_RE, OL_RE];

export function toggleLinePrefix(text: string, start: number, end: number, kind: PrefixKind): EditResult {
  const marker = { ul: UL_RE, ol: OL_RE, quote: QUOTE_RE, task: TASK_RE }[kind];
  const { lineStart, lineEnd } = lineRange(text, start, end);
  const lines = text.slice(lineStart, lineEnd).split('\n');
  const multi = lines.length > 1;
  const targets = lines.filter((l) => !multi || l.trim() !== '');
  const allHaveMarker = targets.length > 0 && targets.every((l) => marker.test(l));
  let counter = 0;

  return transformLines(text, start, end, (line) => {
    if (multi && line.trim() === '') return line;
    if (allHaveMarker) return line.replace(marker, '$1');

    let body = line;
    if (kind !== 'quote') {
      const other = LIST_FAMILY.find((re) => re.test(body));
      if (other) body = body.replace(other, '$1');
    }
    counter += 1;
    const prefix =
      kind === 'ul' ? '- ' : kind === 'ol' ? `${counter}. ` : kind === 'quote' ? '> ' : '- [ ] ';
    const indent = /^\s*/.exec(body)?.[0] ?? '';
    return indent + prefix + body.slice(indent.length);
  });
}

/* ---------------- كتل مستقلة: ملاحظة / جدول / كود ---------------- */

function insertBlock(
  text: string,
  start: number,
  end: number,
  build: (selected: string) => { snippet: string; selFrom: number; selTo: number },
): EditResult {
  const { snippet, selFrom, selTo } = build(text.slice(start, end));
  const before = text.slice(0, start);
  const after = text.slice(end);
  const lead = before === '' ? '' : before.endsWith('\n\n') ? '' : before.endsWith('\n') ? '\n' : '\n\n';
  const trail = after === '' ? '\n' : after.startsWith('\n\n') ? '' : after.startsWith('\n') ? '\n' : '\n\n';
  const base = before.length + lead.length;
  return {
    text: before + lead + snippet + trail + after,
    selStart: base + selFrom,
    selEnd: base + selTo,
  };
}

export const CALLOUT_HEAD = '> 💡 **ملاحظة مهمة:** ';

export const insertCallout: EditOp = (text, start, end) =>
  insertBlock(text, start, end, (selected) => {
    const body = selected.trim()
      ? selected
          .trim()
          .split('\n')
          .map((line, i) => (i === 0 ? line : `> ${line}`))
          .join('\n')
      : 'اكتب ملاحظتك هنا';
    return { snippet: CALLOUT_HEAD + body, selFrom: CALLOUT_HEAD.length, selTo: CALLOUT_HEAD.length + body.length };
  });

// الجدول يُدرج بعد التحديد (لا يستبدله) كي لا يُمسح نص المستخدم
export const insertTable: EditOp = (text, _start, end) =>
  insertBlock(text, end, end, () => {
    const firstHeader = 'العنوان 1';
    const snippet = `| ${firstHeader} | العنوان 2 | العنوان 3 |\n|---|---|---|\n| خلية | خلية | خلية |`;
    return { snippet, selFrom: 2, selTo: 2 + firstHeader.length };
  });

export const insertCodeBlock: EditOp = (text, start, end) =>
  insertBlock(text, start, end, (selected) => {
    const inner = selected || 'code';
    return { snippet: '```\n' + inner + '\n```', selFrom: 4, selTo: 4 + inner.length };
  });

/* ---------------- تبديل مربعات المهام من وضع القراءة ---------------- */

/**
 * offset = بداية عنصر القائمة في النص الأصلي (من react-markdown).
 * يبدّل أول [ ] / [x] في سطر العنصر. يُرجع null إن لم يجد علامة.
 */
export function toggleTaskAt(content: string, offset: number): string | null {
  if (!Number.isInteger(offset) || offset < 0 || offset > content.length) return null;
  const match = /\[( |x|X)\]/.exec(content.slice(offset));
  if (!match) return null;
  const position = offset + match.index;
  const lineEnd = content.indexOf('\n', offset);
  if (lineEnd !== -1 && position > lineEnd) return null;
  const next = match[1] === ' ' ? 'x' : ' ';
  return content.slice(0, position + 1) + next + content.slice(position + 2);
}
