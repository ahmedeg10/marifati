import type { MatchField, SearchResult, TreeNode } from '@/types';
import { cleanMarkdownLine, getDisplayTitle, normalizeText } from '@/lib/text';
import { compareNodes, getDescendantIds, getPath, type TreeIndex } from '@/lib/tree';

/* ============================================================
 * بحث فوري داخل الذاكرة.
 * - كل الكلمات يجب أن تظهر (AND) في العنوان/الوسوم/الوصف/المحتوى.
 * - النص المطبَّع يُخزَّن مؤقتًا لكل عنصر (WeakMap) فيُعاد حسابه
 *   فقط للعنصر الذي تغيّر.
 * ============================================================ */

interface SearchDoc {
  title: string;
  description: string;
  tags: string;
  content: string;
}

const docCache = new WeakMap<TreeNode, SearchDoc>();

function getDoc(node: TreeNode): SearchDoc {
  let doc = docCache.get(node);
  if (!doc) {
    doc =
      node.type === 'folder'
        ? {
            title: normalizeText(node.title),
            description: normalizeText(node.description),
            tags: '',
            content: '',
          }
        : {
            title: normalizeText(node.title),
            description: '',
            tags: normalizeText(node.tags.join(' ')),
            content: normalizeText(node.content),
          };
    docCache.set(node, doc);
  }
  return doc;
}

const SNIPPET_LENGTH = 150;

function buildSnippet(content: string, tokens: readonly string[]): string {
  const lines = content.split('\n');
  for (const token of tokens) {
    for (const line of lines) {
      const position = normalizeText(line).indexOf(token);
      if (position === -1) continue;
      const cleaned = cleanMarkdownLine(line);
      if (!cleaned) continue;
      if (cleaned.length <= SNIPPET_LENGTH) return cleaned;
      const start = Math.max(0, Math.min(position, cleaned.length - SNIPPET_LENGTH) - 40);
      const end = start + SNIPPET_LENGTH;
      return `${start > 0 ? '…' : ''}${cleaned.slice(start, end).trim()}${end < cleaned.length ? '…' : ''}`;
    }
  }
  return '';
}

export interface SearchOptions {
  /** إن وُجد: البحث داخل هذا القسم وكل ما يتفرع منه فقط */
  scopeFolderId?: string | null;
  limit?: number;
}

export function searchNodes(
  index: TreeIndex,
  query: string,
  options: SearchOptions = {},
): SearchResult[] {
  const tokens = normalizeText(query).split(/\s+/).filter(Boolean);
  if (tokens.length === 0) return [];

  const limit = options.limit ?? 60;
  const scope = options.scopeFolderId
    ? new Set(getDescendantIds(index, options.scopeFolderId))
    : null;

  const matches: Array<{ node: TreeNode; score: number; matchedIn: MatchField[] }> = [];

  for (const node of index.byId.values()) {
    if (scope && !scope.has(node.id)) continue;
    const doc = getDoc(node);
    const matchedIn = new Set<MatchField>();
    let score = 0;
    let matchesAll = true;

    for (const token of tokens) {
      let tokenScore = 0;
      if (doc.title.includes(token)) {
        tokenScore += doc.title.startsWith(token) ? 14 : 10;
        matchedIn.add('title');
      }
      if (doc.tags.includes(token)) {
        tokenScore += 6;
        matchedIn.add('tags');
      }
      if (doc.description.includes(token)) {
        tokenScore += 3;
        matchedIn.add('description');
      }
      if (doc.content.includes(token)) {
        tokenScore += 1;
        matchedIn.add('content');
      }
      if (tokenScore === 0) {
        matchesAll = false;
        break;
      }
      score += tokenScore;
    }

    if (!matchesAll) continue;
    if (node.type === 'note' && node.isPinned) score += 0.5;
    matches.push({ node, score, matchedIn: Array.from(matchedIn) });
  }

  matches.sort((a, b) => b.score - a.score || compareNodes(a.node, b.node));

  return matches.slice(0, limit).map((match) => ({
    node: match.node,
    score: match.score,
    matchedIn: match.matchedIn,
    path: getPath(index, match.node.parentId).map((ancestor) => getDisplayTitle(ancestor)),
    snippet:
      match.node.type === 'note' && match.matchedIn.includes('content')
        ? buildSnippet(match.node.content, tokens)
        : '',
  }));
}
