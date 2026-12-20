import type { CompilerResult } from '../../types/models';
import { base64ToUtf8, utf8ToBase64 } from './base64';
import {
  EngineUnavailableError,
  type ExecutionEngine,
  type ExecutionRequest,
  fetchJson,
  formatElapsed,
  sleep,
} from './types';

const BASE_URL = 'https://ce.judge0.com';
const LANGUAGE_ID = 91; // OpenJDK 17.0.6
const MAX_POLLS = 15;
const POLL_INTERVAL_MS = 1000;
const FETCH_TIMEOUT_MS = 10_000;
const LABEL = 'Judge0 CE (JDK 17)';

interface Judge0Submission {
  stdout: string | null;
  stderr: string | null;
  compile_output: string | null;
  message: string | null;
  time: string | null;
  status: { id: number; description: string };
}

/*
 * 注意: DESIGN.md では base64_encoded=false だったが、実測では日本語を含む
 * ソースで「cannot be converted to UTF-8」エラーが返るため、送受信とも Base64 を使う。
 */
export const judge0Engine: ExecutionEngine = {
  id: 'judge0',
  label: LABEL,
  async run(req: ExecutionRequest, signal?: AbortSignal): Promise<CompilerResult> {
    const started = performance.now();
    const created = await fetchJson<{ token?: string }>(
      'judge0',
      `${BASE_URL}/submissions?base64_encoded=true&wait=false`,
      {
        method: 'POST',
        body: {
          source_code: utf8ToBase64(req.code),
          language_id: LANGUAGE_ID,
          stdin: utf8ToBase64(req.stdin),
        },
        timeoutMs: FETCH_TIMEOUT_MS,
        signal,
      },
    );
    const token = created.token;
    if (!token) {
      throw new EngineUnavailableError('judge0', '実行トークンを取得できませんでした。');
    }

    const fields = 'status,stdout,stderr,compile_output,message,time';
    for (let i = 0; i < MAX_POLLS; i++) {
      await sleep(POLL_INTERVAL_MS, signal);
      const sub = await fetchJson<Judge0Submission>(
        'judge0',
        `${BASE_URL}/submissions/${encodeURIComponent(token)}?base64_encoded=true&fields=${fields}`,
        { timeoutMs: FETCH_TIMEOUT_MS, signal },
      );
      if (!sub.status || sub.status.id <= 2) continue; // 1: In Queue, 2: Processing
      return convert(sub, performance.now() - started);
    }
    throw new EngineUnavailableError(
      'judge0',
      `${MAX_POLLS}秒待っても実行が終わりませんでした（サーバー混雑の可能性）。`,
    );
  },
};

function convert(sub: Judge0Submission, elapsedMs: number): CompilerResult {
  const stdout = base64ToUtf8(sub.stdout);
  const stderr = base64ToUtf8(sub.stderr);
  const compileOutput = base64ToUtf8(sub.compile_output);
  const message = base64ToUtf8(sub.message);
  const elapsedLabel = sub.time ? `${Number(sub.time).toFixed(2)}s` : formatElapsed(elapsedMs);
  const base = { engineUsed: 'judge0' as const, engineLabel: LABEL, elapsedLabel };

  switch (sub.status.id) {
    case 3:
      return {
        ...base,
        statusType: 'ok',
        statusLabel: '実行成功',
        output: stdout || '(出力なし)',
        rawError: stderr,
      };
    case 6: {
      const out = compileOutput || stderr;
      return { ...base, statusType: 'compile_error', statusLabel: 'コンパイルエラー', output: out, rawError: out };
    }
    case 5: {
      const out = [stdout, '⏱ 制限時間を超えました。無限ループになっていないか確認してください。']
        .filter(Boolean)
        .join('\n');
      return { ...base, statusType: 'timeout', statusLabel: '時間切れ', output: out, rawError: stderr };
    }
    default: {
      const out = [stdout, stderr, message].filter(Boolean).join('\n');
      return {
        ...base,
        statusType: 'runtime_error',
        statusLabel: `実行時エラー（${sub.status.description}）`,
        output: out || sub.status.description,
        rawError: [stderr, message].filter(Boolean).join('\n'),
      };
    }
  }
}
