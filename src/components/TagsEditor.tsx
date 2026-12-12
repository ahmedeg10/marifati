'use client';

import { useState } from 'react';
import { Hash, X } from 'lucide-react';

interface TagsEditorProps {
  tags: string[];
  onChange: (tags: string[]) => void;
}

/** إدخال الوسوم: Enter أو فاصلة (، ,) لإضافة وسم، وBackspace على حقل فارغ لحذف الأخير. */
export default function TagsEditor({ tags, onChange }: TagsEditorProps) {
  const [draft, setDraft] = useState('');

  const commit = (raw: string) => {
    const tag = raw.replace(/^#+/, '').trim();
    if (tag && !tags.includes(tag)) onChange([...tags, tag]);
    setDraft('');
  };

  return (
    <div className="flex flex-wrap items-center gap-2" aria-label="الوسوم">
      {tags.map((tag) => (
        <span key={tag} className="chip !py-1.5 !text-[0.8rem]">
          <Hash size={12} aria-hidden />
          <span dir="auto">{tag}</span>
          <button
            type="button"
            onClick={() => onChange(tags.filter((t) => t !== tag))}
            aria-label={`حذف الوسم ${tag}`}
            className="relative -me-1 inline-flex h-6 w-6 items-center justify-center rounded-full hover:bg-line after:absolute after:-inset-2.5 after:content-['']"
          >
            <X size={13} />
          </button>
        </span>
      ))}
      <input
        dir="auto"
        value={draft}
        onChange={(e) => {
          const value = e.target.value;
          // الفاصلة (الإنجليزية أو العربية) تُنهي الوسم
          if (/[,،]/.test(value)) {
            value
              .split(/[,،]/)
              .slice(0, -1)
              .forEach((part) => part.trim() && commit(part));
            setDraft(value.split(/[,،]/).pop() ?? '');
          } else {
            setDraft(value);
          }
        }}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && !e.nativeEvent.isComposing) {
            e.preventDefault();
            commit(draft);
          } else if (e.key === 'Backspace' && draft === '' && tags.length > 0) {
            onChange(tags.slice(0, -1));
          }
        }}
        onBlur={() => draft.trim() && commit(draft)}
        placeholder={tags.length === 0 ? 'أضف وسمًا ثم اضغط Enter…' : 'وسم جديد…'}
        aria-label="إضافة وسم"
        maxLength={40}
        className="min-h-[44px] min-w-[8rem] flex-1 bg-transparent px-1 text-base text-ink outline-none placeholder:text-ink-faint"
      />
    </div>
  );
}
