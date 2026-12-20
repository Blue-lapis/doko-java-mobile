import {
  type Ref,
  useCallback,
  useImperativeHandle,
  useLayoutEffect,
  useMemo,
  useRef,
} from 'react';
import type { FontSize, TabSize } from '../../types/models';

export interface CodeEditorHandle {
  /** カーソル位置（選択範囲）に文字列を挿入する。'\t' はインデント幅のスペースに変換 */
  insert: (text: string) => void;
  /** 指定行（1始まり）を選択してスクロールする */
  focusLine: (line: number) => void;
  focus: () => void;
}

interface Props {
  ref?: Ref<CodeEditorHandle>;
  value: string;
  onChange: (value: string) => void;
  fontSize: FontSize;
  tabSize: TabSize;
  errorLine: number | null;
  onFocusChange?: (focused: boolean) => void;
}

/**
 * 行番号ガター付きのコード入力欄。
 * 学習目的のため、自動補完・自動修正・自動整形は一切行わない。
 */
export function CodeEditor({ ref, value, onChange, fontSize, tabSize, errorLine, onFocusChange }: Props) {
  const taRef = useRef<HTMLTextAreaElement>(null);
  const gutterInner = useRef<HTMLDivElement>(null);
  const pendingCaret = useRef<number | null>(null);
  const lineHeight = Math.round(fontSize * 1.6);
  const lineCount = useMemo(() => value.split('\n').length, [value]);

  useLayoutEffect(() => {
    const ta = taRef.current;
    if (ta && pendingCaret.current !== null) {
      ta.setSelectionRange(pendingCaret.current, pendingCaret.current);
      pendingCaret.current = null;
    }
  }, [value]);

  const insert = useCallback(
    (raw: string) => {
      const ta = taRef.current;
      if (!ta) return;
      const text = raw === '\t' ? ' '.repeat(tabSize) : raw;
      const current = ta.value;
      const start = ta.selectionStart ?? current.length;
      const end = ta.selectionEnd ?? start;
      pendingCaret.current = start + text.length;
      if (document.activeElement !== ta) ta.focus({ preventScroll: true });
      onChange(current.slice(0, start) + text + current.slice(end));
    },
    [onChange, tabSize],
  );

  useImperativeHandle(
    ref,
    () => ({
      insert,
      focus: () => taRef.current?.focus({ preventScroll: true }),
      focusLine: (line: number) => {
        const ta = taRef.current;
        if (!ta) return;
        const lines = ta.value.split('\n');
        const idx = Math.min(Math.max(line, 1), lines.length) - 1;
        let start = 0;
        for (let i = 0; i < idx; i++) start += (lines[i]?.length ?? 0) + 1;
        const end = start + (lines[idx]?.length ?? 0);
        ta.focus({ preventScroll: true });
        ta.setSelectionRange(start, end);
        ta.scrollTop = Math.max(0, (idx - 2) * lineHeight);
        ta.scrollIntoView({ block: 'center', behavior: 'smooth' });
      },
    }),
    [insert, lineHeight],
  );

  const syncScroll = () => {
    const ta = taRef.current;
    if (ta && gutterInner.current) {
      gutterInner.current.style.transform = `translateY(${-ta.scrollTop}px)`;
    }
  };

  const textStyle = { fontSize: `${fontSize}px`, lineHeight: `${lineHeight}px` };

  return (
    <div className="relative flex h-[46dvh] min-h-[220px] overflow-hidden rounded-xl border border-slate-300 bg-white md:h-[52vh] dark:border-slate-700 dark:bg-slate-900">
      <div
        className="w-10 shrink-0 select-none overflow-hidden border-r border-slate-200 bg-slate-50 py-2 text-right font-mono text-slate-400 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-500"
        aria-hidden="true"
      >
        <div ref={gutterInner} style={textStyle}>
          {Array.from({ length: lineCount }, (_, i) => (
            <div
              key={i}
              className={`pr-2 ${
                errorLine === i + 1 ? 'bg-rose-100 font-bold text-rose-600 dark:bg-rose-950 dark:text-rose-300' : ''
              }`}
            >
              {i + 1}
            </div>
          ))}
        </div>
      </div>
      <textarea
        ref={taRef}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onScroll={syncScroll}
        onFocus={() => onFocusChange?.(true)}
        onBlur={() => onFocusChange?.(false)}
        onKeyDown={(e) => {
          if (e.key === 'Tab' && !e.shiftKey && !e.altKey && !e.ctrlKey && !e.metaKey) {
            e.preventDefault();
            insert('\t');
          }
        }}
        autoComplete="off"
        autoCorrect="off"
        autoCapitalize="off"
        spellCheck={false}
        wrap="off"
        aria-label="Javaコード入力欄"
        style={{ ...textStyle, tabSize }}
        className="min-w-0 flex-1 resize-none overflow-auto whitespace-pre bg-transparent px-3 py-2 font-mono text-slate-800 outline-none dark:text-slate-100"
      />
    </div>
  );
}
