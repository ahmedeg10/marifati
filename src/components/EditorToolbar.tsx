'use client';

import {
  Bold,
  Code,
  FileCode2,
  Italic,
  Lightbulb,
  List,
  ListChecks,
  ListOrdered,
  Table,
  type LucideIcon,
} from 'lucide-react';
import type { EditOp } from '@/lib/markdown';
import {
  insertCallout,
  insertCodeBlock,
  insertTable,
  toggleBold,
  toggleHeading,
  toggleInlineCode,
  toggleItalic,
  toggleLinePrefix,
} from '@/lib/markdown';

interface ToolbarItem {
  id: string;
  label: string;
  op: EditOp;
  icon?: LucideIcon;
  text?: string;
}

const GROUPS: ToolbarItem[][] = [
  [
    { id: 'h1', label: 'عنوان رئيسي (H1)', text: 'H1', op: (t, s, e) => toggleHeading(t, s, e, 1) },
    { id: 'h2', label: 'عنوان فرعي (H2)', text: 'H2', op: (t, s, e) => toggleHeading(t, s, e, 2) },
    { id: 'h3', label: 'عنوان ثالث (H3)', text: 'H3', op: (t, s, e) => toggleHeading(t, s, e, 3) },
  ],
  [
    { id: 'bold', label: 'خط عريض (Ctrl+B)', icon: Bold, op: toggleBold },
    { id: 'italic', label: 'تمييز النص', icon: Italic, op: toggleItalic },
    { id: 'code', label: 'كود داخل السطر', icon: Code, op: toggleInlineCode },
  ],
  [
    { id: 'ul', label: 'قائمة نقطية', icon: List, op: (t, s, e) => toggleLinePrefix(t, s, e, 'ul') },
    { id: 'ol', label: 'قائمة رقمية', icon: ListOrdered, op: (t, s, e) => toggleLinePrefix(t, s, e, 'ol') },
    { id: 'task', label: 'قائمة مهام', icon: ListChecks, op: (t, s, e) => toggleLinePrefix(t, s, e, 'task') },
  ],
  [
    { id: 'callout', label: 'صندوق ملاحظة مهمة', icon: Lightbulb, op: insertCallout },
    { id: 'table', label: 'إدراج جدول', icon: Table, op: insertTable },
    { id: 'codeblock', label: 'كتلة كود', icon: FileCode2, op: insertCodeBlock },
  ],
];

interface EditorToolbarProps {
  onApply: (op: EditOp) => void;
}

/** شريط تنسيق Markdown. الأزرار لا تسحب التركيز من المحرر كي يبقى التحديد كما هو. */
export default function EditorToolbar({ onApply }: EditorToolbarProps) {
  return (
    <div
      role="toolbar"
      aria-label="أدوات التنسيق"
      className="no-scrollbar flex items-center gap-1 overflow-x-auto px-1 py-1"
    >
      {GROUPS.map((group, gi) => (
        <div key={gi} className="flex shrink-0 items-center gap-0.5 border-line pe-1 [&:not(:last-child)]:border-e [&:not(:last-child)]:me-1">
          {group.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                data-tool={item.id}
                title={item.label}
                aria-label={item.label}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => onApply(item.op)}
                className="icon-btn"
              >
                {Icon ? (
                  <Icon size={19} aria-hidden />
                ) : (
                  <span className="font-mono text-[0.85rem] font-bold" aria-hidden>
                    {item.text}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      ))}
    </div>
  );
}
