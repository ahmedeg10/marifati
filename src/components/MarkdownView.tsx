'use client';

import {
  Children,
  Component,
  createContext,
  isValidElement,
  memo,
  useContext,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactElement,
  type ReactNode,
} from 'react';
import ReactMarkdown, { type Components } from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { Check, Copy } from 'lucide-react';
import { copyText } from '@/lib/clipboard';

/* ============================================================
 * عرض Markdown:
 *  - dir="auto" على الفقرات والعناوين والقوائم والجداول ليتحدد اتجاه كل منها من محتواه
 *  - كتل الكود دائمًا LTR مع زر «نسخ الكود»
 *  - مربعات المهام قابلة للتبديل مباشرة من وضع القراءة
 * ============================================================ */

const TaskOffsetContext = createContext<number | null>(null);
const ToggleTaskContext = createContext<((offset: number) => void) | null>(null);

function nodeToText(node: ReactNode): string {
  if (node === null || node === undefined || typeof node === 'boolean') return '';
  if (typeof node === 'string' || typeof node === 'number') return String(node);
  if (Array.isArray(node)) return node.map(nodeToText).join('');
  if (isValidElement(node)) return nodeToText((node.props as { children?: ReactNode }).children);
  return '';
}

function CopyCodeButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );

  const onCopy = async () => {
    const ok = await copyText(text);
    if (!ok) return;
    setCopied(true);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setCopied(false), 1800);
  };

  return (
    <button type="button" className="code-copy-btn" onClick={onCopy} aria-live="polite">
      {copied ? <Check size={15} aria-hidden /> : <Copy size={15} aria-hidden />}
      <span>{copied ? 'تم النسخ' : 'نسخ الكود'}</span>
    </button>
  );
}

function CodeBlock({ children }: { children?: ReactNode }) {
  const codeElement = Children.toArray(children).find(isValidElement) as
    | ReactElement<{ className?: string; children?: ReactNode }>
    | undefined;
  const className = codeElement?.props.className ?? '';
  const language = /language-([\w+#-]+)/.exec(className)?.[1] ?? '';
  const code = nodeToText(codeElement ? codeElement.props.children : children).replace(/\n$/, '');

  return (
    <div className="code-block" dir="ltr">
      <div className="code-block-bar">
        <span className="code-lang">{language || 'code'}</span>
        <CopyCodeButton text={code} />
      </div>
      <pre>
        <code className={className}>{code}</code>
      </pre>
    </div>
  );
}

function TaskCheckbox({ checked }: { checked: boolean }) {
  const offset = useContext(TaskOffsetContext);
  const toggle = useContext(ToggleTaskContext);
  const interactive = offset !== null && toggle !== null;
  return (
    <label className="task-hit">
      <input
        type="checkbox"
        checked={checked}
        disabled={!interactive}
        aria-label="تبديل حالة المهمة"
        onChange={() => {
          if (offset !== null && toggle) toggle(offset);
        }}
      />
    </label>
  );
}

const components: Components = {
  h1: ({ node: _n, ...props }) => <h1 dir="auto" {...props} />,
  h2: ({ node: _n, ...props }) => <h2 dir="auto" {...props} />,
  h3: ({ node: _n, ...props }) => <h3 dir="auto" {...props} />,
  h4: ({ node: _n, ...props }) => <h4 dir="auto" {...props} />,
  h5: ({ node: _n, ...props }) => <h5 dir="auto" {...props} />,
  h6: ({ node: _n, ...props }) => <h6 dir="auto" {...props} />,
  p: ({ node: _n, ...props }) => <p dir="auto" {...props} />,
  ul: ({ node: _n, ...props }) => <ul dir="auto" {...props} />,
  ol: ({ node: _n, ...props }) => <ol dir="auto" {...props} />,
  blockquote: ({ node: _n, ...props }) => <blockquote dir="auto" {...props} />,
  th: ({ node: _n, ...props }) => <th dir="auto" {...props} />,
  td: ({ node: _n, ...props }) => <td dir="auto" {...props} />,
  li: ({ node, className, children, ...props }) => {
    const isTask = typeof className === 'string' && className.includes('task-list-item');
    const offset = node?.position?.start.offset;
    return (
      <li dir="auto" className={className} {...props}>
        {isTask && typeof offset === 'number' ? (
          <TaskOffsetContext.Provider value={offset}>{children}</TaskOffsetContext.Provider>
        ) : (
          children
        )}
      </li>
    );
  },
  input: ({ node: _n, type, checked, disabled, ...props }) =>
    type === 'checkbox' ? (
      <TaskCheckbox checked={Boolean(checked)} />
    ) : (
      <input type={type} checked={checked} disabled={disabled} {...props} />
    ),
  pre: ({ node: _n, children }) => <CodeBlock>{children}</CodeBlock>,
  table: ({ node: _n, children }) => (
    <div className="table-wrap">
      <table>{children}</table>
    </div>
  ),
  a: ({ node: _n, children, ...props }) => (
    <a {...props} target="_blank" rel="noopener noreferrer">
      {children}
    </a>
  ),
  img: ({ node: _n, alt, ...props }) => <img loading="lazy" alt={alt ?? ''} {...props} />,
};

const remarkPlugins = [remarkGfm];

/** إن فشل عرض Markdown لأي سبب، يُعرض النص الخام بدل أن تنهار الصفحة. */
class MarkdownBoundary extends Component<{ raw: string; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidUpdate(prev: { raw: string }) {
    if (this.state.failed && prev.raw !== this.props.raw) this.setState({ failed: false });
  }
  render() {
    if (this.state.failed) {
      return (
        <pre dir="auto" className="whitespace-pre-wrap text-sm text-ink-soft">
          {this.props.raw}
        </pre>
      );
    }
    return this.props.children;
  }
}

interface MarkdownViewProps {
  content: string;
  onToggleTask?: (offset: number) => void;
  className?: string;
  style?: CSSProperties;
}

function MarkdownViewBase({ content, onToggleTask, className = '', style }: MarkdownViewProps) {
  return (
    <div className={`note-prose ${className}`} style={style}>
      <MarkdownBoundary raw={content}>
        <ToggleTaskContext.Provider value={onToggleTask ?? null}>
          <ReactMarkdown remarkPlugins={remarkPlugins} components={components}>
            {content}
          </ReactMarkdown>
        </ToggleTaskContext.Provider>
      </MarkdownBoundary>
    </div>
  );
}

const MarkdownView = memo(MarkdownViewBase);
export default MarkdownView;
