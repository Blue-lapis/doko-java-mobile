import { useCallback, useRef, useState } from 'react';
import { ExecutionCancelledError, runJava } from '../services/compiler/runner';
import type { CompilerResult, EngineMode } from '../types/models';

export interface RunState {
  running: boolean;
  result: CompilerResult | null;
  /** 実行時のコード（結果とエディタ内容のずれを把握するため） */
  ranCode: string | null;
}

/** Java 実行の状態（タブを切り替えても結果を保持するため App 直下で使う） */
export function useRunner() {
  const [state, setState] = useState<RunState>({ running: false, result: null, ranCode: null });
  const controller = useRef<AbortController | null>(null);

  const run = useCallback(async (code: string, stdin: string, mode: EngineMode) => {
    if (controller.current) return; // 多重実行防止
    const ac = new AbortController();
    controller.current = ac;
    setState((s) => ({ ...s, running: true }));
    try {
      const result = await runJava({ code, stdin }, mode, ac.signal);
      setState({ running: false, result, ranCode: code });
    } catch (e) {
      if (e instanceof ExecutionCancelledError) {
        setState((s) => ({ ...s, running: false }));
      } else {
        const msg = e instanceof Error ? e.message : String(e);
        setState({
          running: false,
          ranCode: code,
          result: {
            engineUsed: mode === 'wandbox' ? 'wandbox' : 'judge0',
            engineLabel: '-',
            statusType: 'network_error',
            statusLabel: '予期しないエラー',
            output: `実行中に予期しないエラーが発生しました: ${msg}\nもう一度お試しください。`,
            rawError: '',
            elapsedLabel: '-',
          },
        });
      }
    } finally {
      controller.current = null;
    }
  }, []);

  const cancel = useCallback(() => {
    controller.current?.abort();
  }, []);

  const clear = useCallback(() => setState({ running: false, result: null, ranCode: null }), []);

  return { ...state, run, cancel, clear };
}
