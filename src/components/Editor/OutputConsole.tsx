import { useMemo } from 'react';
import { matchErrorHints } from '../../services/errorParser';
import type { CompilerResult, ExecutionStatusType } from '../../types/models';

const STATUS_CLASS: Record<ExecutionStatusType, string> = {
  ok: 'bg-teal-100 text-teal-800 dark:bg-teal-900 dark:text-teal-200',
  compile_error: 'bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300',
  runtime_error: 'bg-orange-100 text-orange-700 dark:bg-orange-950 dark:text-orange-300',
  timeout: 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300',
  network_error: 'bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300',
};

interface Props {
  running: boolean;
  result: CompilerResult | null;
  stale: boolean;
  onJumpLine: (line: number) => void;
  onClear: () => void;
}

export function OutputConsole({ running, result, stale, onJumpLine, onClear }: Props) {
  const hints = useMemo(
    () => (result && result.statusType !== 'ok' ? matchErrorHints(result.rawError || result.output) : []),
    [result],
  );

  return (
    <section aria-label="実行結果" className="space-y-2">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-bold text-slate-700 dark:text-slate-200">実行結果</h2>
        {result && !running && (
          <button type="button" onClick={onClear} className="text-xs text-slate-500 underline dark:text-slate-400">
            クリア
          </button>
        )}
      </div>

      <div className="rounded-xl border border-slate-300 bg-slate-950 text-slate-100 dark:border-slate-700">
        {running ? (
          <div className="flex items-center gap-2 px-3 py-4 text-sm text-slate-300" role="status">
            <span className="h-4 w-4 animate-spin rounded-full border-2 border-teal-400 border-t-transparent" />
            コンパイル・実行中…（混雑時は十数秒かかることがあります）
          </div>
        ) : result ? (
          <>
            <div className="flex flex-wrap items-center gap-2 border-b border-slate-800 px-3 py-2 text-xs">
              <span className={`rounded-full px-2 py-0.5 font-bold ${STATUS_CLASS[result.statusType]}`}>
                {result.statusLabel}
              </span>
              <span className="text-slate-400">
                {result.engineLabel} ・ {result.elapsedLabel}
              </span>
              {stale && <span className="text-amber-300">（コード変更後の結果ではありません）</span>}
            </div>
            <pre className="max-h-[40dvh] overflow-auto px-3 py-2 font-mono text-[13px] leading-relaxed whitespace-pre-wrap break-words">
              {result.output}
            </pre>
            {(result.compatTransformed || result.fallbackNote) && (
              <div className="space-y-0.5 border-t border-slate-800 px-3 py-1.5 text-[11px] text-slate-400">
                {result.fallbackNote && <p>ℹ️ {result.fallbackNote}</p>}
                {result.compatTransformed && (
                  <p>ℹ️ Wandbox 互換のため、送信時のみ「public class Main」を「class Main」に置き換えました（エディタのコードは変更していません）。</p>
                )}
              </div>
            )}
          </>
        ) : (
          <p className="px-3 py-4 text-sm text-slate-400">「▶ 実行」を押すと、ここに結果が表示されます。</p>
        )}
      </div>

      {!running &&
        hints.map((h) => (
          <article
            key={h.id}
            className="rounded-xl border border-amber-300 bg-amber-50 p-3 text-sm dark:border-amber-800 dark:bg-amber-950/40"
          >
            <div className="mb-1 flex flex-wrap items-center gap-2">
              <span className="text-xs font-bold text-amber-700 dark:text-amber-300">🐯 虎の巻ヒント</span>
              {h.lineNumber !== null && (
                <button
                  type="button"
                  onClick={() => onJumpLine(h.lineNumber as number)}
                  className="rounded-full bg-rose-600 px-2 py-0.5 text-xs font-bold text-white"
                >
                  {h.lineNumber}行目付近へ移動
                </button>
              )}
            </div>
            <h3 className="font-bold text-slate-800 dark:text-slate-100">{h.jp}</h3>
            <p className="font-mono text-xs text-slate-500 dark:text-slate-400">{h.title}</p>
            <p className="mt-1.5 text-slate-700 dark:text-slate-300">
              <span className="font-semibold">原因: </span>
              {h.cause}
            </p>
            <p className="mt-1 text-slate-700 dark:text-slate-300">
              <span className="font-semibold">直し方: </span>
              {h.fix}
            </p>
          </article>
        ))}
    </section>
  );
}
