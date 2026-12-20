import { SYMBOL_KEYS } from '../../data/symbols';

interface Props {
  onInsert: (text: string) => void;
  /** キーボード表示中は画面下端からこの高さに固定表示する */
  floatingBottom: number | null;
}

/** iPhone 入力の負担を減らすワンタップ記号アシストバー（補完機能ではない） */
export function SymbolBar({ onInsert, floatingBottom }: Props) {
  const floating = floatingBottom !== null;
  return (
    <div
      className={
        floating
          ? 'fixed inset-x-0 z-40 border-t border-slate-200 bg-slate-100/95 pl-safe pr-safe backdrop-blur dark:border-slate-700 dark:bg-slate-900/95'
          : 'rounded-xl bg-slate-100 dark:bg-slate-800/70'
      }
      style={floating ? { bottom: floatingBottom } : undefined}
    >
      <div className="scrollbar-none flex gap-1.5 overflow-x-auto px-2 py-1.5" role="toolbar" aria-label="記号入力">
        {SYMBOL_KEYS.map((k) => (
          <button
            key={k.label}
            type="button"
            // フォーカスをエディタに残したまま入力するため、押下時のフォーカス移動を止める
            onMouseDown={(e) => e.preventDefault()}
            onPointerDown={(e) => e.preventDefault()}
            onClick={() => onInsert(k.insert)}
            aria-label={k.aria ?? `${k.label} を入力`}
            className="h-9 min-w-10 shrink-0 rounded-lg border border-slate-300 bg-white px-2.5 font-mono text-[15px] font-semibold text-slate-800 shadow-sm active:bg-teal-100 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100 dark:active:bg-teal-900"
          >
            {k.label}
          </button>
        ))}
      </div>
    </div>
  );
}
