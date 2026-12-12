import type { DescendantCounts, Route, TreeNode } from '@/types';

/* ============================================================
 * فهرس الشجرة: byId + children (مرتّبة) — يُبنى مرة لكل تغيير في البيانات
 * ============================================================ */

export interface TreeIndex {
  byId: Map<string, TreeNode>;
  /** المفتاح null = الجذر. الأقسام أولًا ثم المذكرات (المثبّتة أولًا). */
  children: Map<string | null, TreeNode[]>;
}

const EMPTY_NODES: readonly TreeNode[] = [];

export const EMPTY_COUNTS: DescendantCounts = { folders: 0, notes: 0, total: 0 };

export function generateId(prefix: 'f' | 'n'): string {
  let random: string;
  try {
    random =
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID().replace(/-/g, '').slice(0, 10)
        : Math.random().toString(36).slice(2, 12);
  } catch {
    random = Math.random().toString(36).slice(2, 12);
  }
  return `${prefix}_${Date.now().toString(36)}${random}`;
}

export function compareNodes(a: TreeNode, b: TreeNode): number {
  if (a.type !== b.type) return a.type === 'folder' ? -1 : 1;
  if (a.type === 'note' && b.type === 'note' && a.isPinned !== b.isPinned) {
    return a.isPinned ? -1 : 1;
  }
  if (a.createdAt !== b.createdAt) return a.createdAt - b.createdAt;
  return a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
}

export function buildIndex(nodes: readonly TreeNode[]): TreeIndex {
  const byId = new Map<string, TreeNode>();
  const children = new Map<string | null, TreeNode[]>();

  for (const node of nodes) byId.set(node.id, node);

  for (const node of nodes) {
    // عنصر أبوه مفقود يُعامَل كجذر (حماية دفاعية)
    const key = node.parentId !== null && byId.has(node.parentId) ? node.parentId : null;
    const list = children.get(key);
    if (list) list.push(node);
    else children.set(key, [node]);
  }

  for (const list of children.values()) list.sort(compareNodes);
  return { byId, children };
}

export function getChildren(index: TreeIndex, parentId: string | null): readonly TreeNode[] {
  return index.children.get(parentId) ?? EMPTY_NODES;
}

/** المسار من أعلى سلف حتى العنصر نفسه (يشمله). آمن ضد الحلقات. */
export function getPath(index: TreeIndex, id: string | null): TreeNode[] {
  const path: TreeNode[] = [];
  const seen = new Set<string>();
  let current = id ? index.byId.get(id) : undefined;
  while (current && !seen.has(current.id)) {
    seen.add(current.id);
    path.push(current);
    current = current.parentId ? index.byId.get(current.parentId) : undefined;
  }
  return path.reverse();
}

/** كل الأحفاد (أقسام + مذكرات) دون العنصر نفسه. */
export function getDescendantIds(index: TreeIndex, id: string): string[] {
  const out: string[] = [];
  const seen = new Set<string>([id]);
  const stack: TreeNode[] = [...getChildren(index, id)];
  while (stack.length > 0) {
    const node = stack.pop() as TreeNode;
    if (seen.has(node.id)) continue;
    seen.add(node.id);
    out.push(node.id);
    if (node.type === 'folder') stack.push(...getChildren(index, node.id));
  }
  return out;
}

/** هل candidateId هو ancestorId نفسه أو يقع داخله؟ (يمنع نقل قسم داخل نفسه) */
export function isSelfOrDescendant(
  index: TreeIndex,
  ancestorId: string,
  candidateId: string,
): boolean {
  const seen = new Set<string>();
  let current = index.byId.get(candidateId);
  while (current && !seen.has(current.id)) {
    if (current.id === ancestorId) return true;
    seen.add(current.id);
    current = current.parentId ? index.byId.get(current.parentId) : undefined;
  }
  return false;
}

/** عدد الأقسام والمذكرات المتداخلة داخل كل قسم (دون القسم نفسه). */
export function computeCounts(index: TreeIndex): Map<string, DescendantCounts> {
  const result = new Map<string, DescendantCounts>();

  const visit = (id: string, stack: Set<string>): DescendantCounts => {
    const cached = result.get(id);
    if (cached) return cached;
    const counts: DescendantCounts = { folders: 0, notes: 0, total: 0 };
    if (stack.has(id)) return counts; // حماية من الحلقات
    stack.add(id);
    for (const child of getChildren(index, id)) {
      if (child.type === 'folder') {
        const sub = visit(child.id, stack);
        counts.folders += 1 + sub.folders;
        counts.notes += sub.notes;
      } else {
        counts.notes += 1;
      }
    }
    stack.delete(id);
    counts.total = counts.folders + counts.notes;
    result.set(id, counts);
    return counts;
  };

  for (const node of index.byId.values()) {
    if (node.type === 'folder') visit(node.id, new Set());
  }
  return result;
}

/* ============================================================
 * التوجيه عبر الـ hash:  #/  |  #/f/<id>  |  #/n/<id>
 * يجعل زر الرجوع في الجوال يعمل كما يتوقع المستخدم.
 * ============================================================ */

export const HOME_ROUTE: Route = { kind: 'home' };

export function routeToHash(route: Route): string {
  if (route.kind === 'home') return '#/';
  return `#/${route.kind === 'folder' ? 'f' : 'n'}/${encodeURIComponent(route.id)}`;
}

export function parseHash(hash: string): Route {
  const match = /^#\/(f|n)\/(.+)$/.exec(hash);
  if (!match) return HOME_ROUTE;
  let id: string;
  try {
    id = decodeURIComponent(match[2]);
  } catch {
    return HOME_ROUTE;
  }
  if (!id) return HOME_ROUTE;
  return match[1] === 'f' ? { kind: 'folder', id } : { kind: 'note', id };
}

/** "" و "#" يعنيان الرئيسية */
export function normalizeHash(hash: string): string {
  return hash === '' || hash === '#' ? '#/' : hash;
}

export function routesEqual(a: Route, b: Route): boolean {
  return a.kind === b.kind && (a.kind === 'home' || (b.kind !== 'home' && a.id === b.id));
}

/** يصحّح المسار إن أشار إلى عنصر محذوف أو بنوع خاطئ. يُرجع نفس الكائن إن كان سليمًا. */
export function resolveRoute(raw: Route, index: TreeIndex): Route {
  if (raw.kind === 'home') return raw;
  const node = index.byId.get(raw.id);
  if (!node) return HOME_ROUTE;
  if (node.type === 'folder') return raw.kind === 'folder' ? raw : { kind: 'folder', id: node.id };
  return raw.kind === 'note' ? raw : { kind: 'note', id: node.id };
}
