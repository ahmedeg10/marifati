'use client';

import { FileText } from 'lucide-react';
import { FOLDER_COLORS } from '@/lib/constants';
import { getDisplayTitle, normalizeText } from '@/lib/text';
import type { SearchResult } from '@/types';

export function queryTokens(query: string): string[] {
  return normalizeText(query).split(/\s+/).filter(Boolean);
}

/**
 * يلوّن الكلمات المطابقة. التلوين آمن فقط عندما لا يغيّر التطبيع طول النص
 * (أي بدون تشكيل/حروف مركّبة)؛ وإلا يُعرض النص كما هو بدل تلوين خاطئ.
 */
export function Highlight({ text, tokens }: { text: string; tokens: readonly string[] }) {
  if (!text || tokens.length === 0) return <>{text}</>;
  const normalized = normalizeText(text);
  if (normalized.length !== text.length) return <>{text}</>;

  const ranges: Array<[number, number]> = [];
  for (const token of tokens) {
    let from = 0;
    for (;;) {
      const at = normalized.indexOf(token, from);
      if (at === -1) break;
      ranges.push([at, at + token.length]);
      from = at + token.length;
    }
  }
  if (ranges.length === 0) return <>{text}</>;

  ranges.sort((a, b) => a[0] - b[0]);
  const merged: Array<[number, number]> = [];
  for (const range of ranges) {
    const last = merged[merged.length - 1];
    if (last && range[0] <= last[1]) last[1] = Math.max(last[1], range[1]);
    else merged.push([range[0], range[1]]);
  }

  const parts: React.ReactNode[] = [];
  let cursor = 0;
  merged.forEach(([from, to], i) => {
    if (from > cursor) parts.push(text.slice(cursor, from));
    parts.push(
      <mark key={i} className="rounded bg-brand/20 px-0.5 text-inherit">
        {text.slice(from, to)}
      </mark>,
    );
    cursor = to;
  });
  if (cursor < text.length) parts.push(text.slice(cursor));
  return <>{parts}</>;
}

interface SearchResultItemProps {
  result: SearchResult;
  tokens: readonly string[];
  active?: boolean;
  /** يُحذف أول n عنصرًا من المسار (للبحث داخل قسم) */
  trimPath?: number;
  onSelect: (result: SearchResult) => void;
  onHover?: () => void;
  id?: string;
}

export default function SearchResultItem({
  result,
  tokens,
  active = false,
  trimPath = 0,
  onSelect,
  onHover,
  id,
}: SearchResultItemProps) {
  const { node } = result;
  const title = getDisplayTitle(node);
  const path = result.path.slice(trimPath).join(' / ');
  const tile =
    node.type === 'folder' ? (
      <span
        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-xl"
        style={{ backgroundColor: `${FOLDER_COLORS[node.color].hex}22` }}
        aria-hidden
      >
        {node.icon}
      </span>
    ) : (
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-muted text-ink-soft" aria-hidden>
        <FileText size={19} />
      </span>
    );

  return (
    <button
      type="button"
      id={id}
      role="option"
      aria-selected={active}
      onClick={() => onSelect(result)}
      onMouseMove={onHover}
      className={`flex min-h-[56px] w-full items-start gap-3 rounded-xl px-3 py-2.5 text-start transition-colors ${
        active ? 'bg-brand-soft' : 'hover:bg-muted'
      }`}
    >
      {tile}
      <span className="min-w-0 flex-1">
        <span dir="auto" className="block truncate text-[0.95rem] font-medium">
          <Highlight text={title} tokens={tokens} />
        </span>
        {path && (
          <span dir="auto" className="block truncate text-xs text-ink-faint">
            {path}
          </span>
        )}
        {result.snippet && (
          <span dir="auto" className="mt-0.5 line-clamp-2 block text-[0.82rem] leading-6 text-ink-soft">
            <Highlight text={result.snippet} tokens={tokens} />
          </span>
        )}
      </span>
    </button>
  );
}
