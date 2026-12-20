import type { CompilerResult } from '../../types/models';

export interface ExecutionRequest {
  code: string;
  stdin: string;
}

export interface ExecutionEngine {
  id: 'judge0' | 'wandbox';
  label: string;
  run(req: ExecutionRequest, signal?: AbortSignal): Promise<CompilerResult>;
}

/** ネットワーク・HTTP・ポーリングタイムアウトなど「実行環境側」の失敗。自動フォールバックの対象。 */
export class EngineUnavailableError extends Error {
  readonly engine: 'judge0' | 'wandbox';
  constructor(engine: 'judge0' | 'wandbox', message: string) {
    super(message);
    this.name = 'EngineUnavailableError';
    this.engine = engine;
  }
}

/** ユーザー操作による中断 */
export class ExecutionCancelledError extends Error {
  constructor() {
    super('実行を中止しました。');
    this.name = 'ExecutionCancelledError';
  }
}

export interface FetchJsonOptions {
  method?: 'GET' | 'POST';
  body?: unknown;
  timeoutMs: number;
  signal?: AbortSignal;
}

/**
 * タイムアウト（AbortController）付き fetch。
 * 失敗時は日本語メッセージの EngineUnavailableError / ExecutionCancelledError を投げる。
 */
export async function fetchJson<T>(
  engine: 'judge0' | 'wandbox',
  url: string,
  opts: FetchJsonOptions,
): Promise<T> {
  const controller = new AbortController();
  let timedOut = false;
  const timer = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, opts.timeoutMs);
  const onOuterAbort = () => controller.abort();
  opts.signal?.addEventListener('abort', onOuterAbort);
  try {
    if (opts.signal?.aborted) throw new ExecutionCancelledError();
    const res = await fetch(url, {
      method: opts.method ?? 'GET',
      headers: opts.body !== undefined ? { 'Content-Type': 'application/json' } : undefined,
      body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
      signal: controller.signal,
    });
    if (!res.ok) {
      let detail = '';
      try {
        detail = (await res.text()).slice(0, 200);
      } catch {
        /* 本文が読めなくても無視 */
      }
      const hint =
        res.status === 429
          ? '（リクエストが多すぎます。少し時間をおいてください）'
          : res.status >= 500
            ? '（サーバー側の一時的な障害の可能性があります）'
            : '';
      throw new EngineUnavailableError(
        engine,
        `HTTP ${res.status} ${hint}${detail ? `: ${detail}` : ''}`,
      );
    }
    try {
      return (await res.json()) as T;
    } catch {
      throw new EngineUnavailableError(engine, '応答を JSON として解釈できませんでした。');
    }
  } catch (e) {
    if (e instanceof EngineUnavailableError || e instanceof ExecutionCancelledError) throw e;
    if (opts.signal?.aborted) throw new ExecutionCancelledError();
    if (timedOut) {
      throw new EngineUnavailableError(
        engine,
        `${Math.round(opts.timeoutMs / 1000)}秒以内に応答がありませんでした（タイムアウト）。`,
      );
    }
    throw new EngineUnavailableError(
      engine,
      '通信できませんでした。電波状況やオフラインになっていないかを確認してください。',
    );
  } finally {
    clearTimeout(timer);
    opts.signal?.removeEventListener('abort', onOuterAbort);
  }
}

export function sleep(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(new ExecutionCancelledError());
      return;
    }
    const t = setTimeout(() => {
      signal?.removeEventListener('abort', onAbort);
      resolve();
    }, ms);
    const onAbort = () => {
      clearTimeout(t);
      reject(new ExecutionCancelledError());
    };
    signal?.addEventListener('abort', onAbort, { once: true });
  });
}

export function formatElapsed(ms: number): string {
  return `${(ms / 1000).toFixed(2)}s`;
}
