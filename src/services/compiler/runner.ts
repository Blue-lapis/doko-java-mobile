import type { CompilerResult, EngineMode } from '../../types/models';
import { judge0Engine } from './judge0';
import { EngineUnavailableError, ExecutionCancelledError, type ExecutionRequest } from './types';
import { wandboxEngine } from './wandbox';

export { ExecutionCancelledError };

function networkErrorResult(engine: 'judge0' | 'wandbox', detail: string): CompilerResult {
  return {
    engineUsed: engine,
    engineLabel: engine === 'judge0' ? judge0Engine.label : wandboxEngine.label,
    statusType: 'network_error',
    statusLabel: '通信エラー',
    output: detail,
    rawError: '',
    elapsedLabel: '-',
  };
}

const RETRY_HINT =
  '電波の良い場所で再度「実行」を押すか、設定で実行環境を切り替えてお試しください。';

/**
 * 実行窓口。
 * auto: Judge0 → （通信・HTTP・ポーリングのタイムアウト時のみ）Wandbox。
 * コンパイルエラーや実行時エラーではフォールバックしない。
 * ユーザーによる中止は ExecutionCancelledError として呼び出し側へ伝える。
 */
export async function runJava(
  req: ExecutionRequest,
  mode: EngineMode,
  signal?: AbortSignal,
): Promise<CompilerResult> {
  if (mode === 'judge0' || mode === 'wandbox') {
    const engine = mode === 'judge0' ? judge0Engine : wandboxEngine;
    try {
      return await engine.run(req, signal);
    } catch (e) {
      if (e instanceof ExecutionCancelledError) throw e;
      const msg = e instanceof Error ? e.message : String(e);
      return networkErrorResult(mode, `${engine.label} で実行できませんでした。\n原因: ${msg}\n\n${RETRY_HINT}`);
    }
  }

  let judge0Msg = '';
  try {
    return await judge0Engine.run(req, signal);
  } catch (e) {
    if (e instanceof ExecutionCancelledError) throw e;
    if (!(e instanceof EngineUnavailableError)) throw e;
    judge0Msg = e.message;
  }
  try {
    const result = await wandboxEngine.run(req, signal);
    return { ...result, fallbackNote: `Judge0 が利用できなかったため Wandbox で実行しました（${judge0Msg}）` };
  } catch (e) {
    if (e instanceof ExecutionCancelledError) throw e;
    const msg = e instanceof Error ? e.message : String(e);
    return networkErrorResult(
      'wandbox',
      `Judge0・Wandbox のどちらでも実行できませんでした。\n・Judge0: ${judge0Msg}\n・Wandbox: ${msg}\n\n${RETRY_HINT}`,
    );
  }
}
