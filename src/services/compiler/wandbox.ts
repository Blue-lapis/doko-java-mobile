import type { CompilerResult } from '../../types/models';
import {
  type ExecutionEngine,
  type ExecutionRequest,
  fetchJson,
  formatElapsed,
} from './types';

const LIST_URL = 'https://wandbox.org/api/list.json';
const COMPILE_URL = 'https://wandbox.org/api/compile.json';
const FALLBACK_COMPILER = 'openjdk-jdk-22+36';
const LIST_TIMEOUT_MS = 8_000;
const COMPILE_TIMEOUT_MS = 30_000;

/*
 * 実測では Wandbox の JVM は標準出力が ASCII のため日本語が「?????」に化ける。
 * 実行時オプションで入出力を UTF-8 に固定する（DESIGN.md への追加対応）。
 */
const RUNTIME_OPTIONS = ['-Dstdout.encoding=UTF-8', '-Dstderr.encoding=UTF-8', '-Dstdin.encoding=UTF-8'];

interface WandboxCompilerInfo {
  name: string;
  language: string;
  version?: string;
}

interface WandboxResponse {
  status?: string | number;
  signal?: string;
  compiler_error?: string;
  compiler_message?: string;
  program_output?: string;
  program_error?: string;
  program_message?: string;
  error?: string;
}

let cachedCompiler: Promise<{ name: string; version: string }> | null = null;

function versionKey(v: string): number[] {
  return (v.match(/\d+/g) ?? []).map(Number);
}

function compareVersionDesc(a: string, b: string): number {
  const ka = versionKey(a);
  const kb = versionKey(b);
  for (let i = 0; i < Math.max(ka.length, kb.length); i++) {
    const d = (kb[i] ?? 0) - (ka[i] ?? 0);
    if (d !== 0) return d;
  }
  return 0;
}

/** list.json から最新の Java コンパイラを選ぶ（失敗時は固定値）。結果はメモリキャッシュ。 */
export function resolveWandboxCompiler(signal?: AbortSignal): Promise<{ name: string; version: string }> {
  if (!cachedCompiler) {
    cachedCompiler = (async () => {
      try {
        const list = await fetchJson<WandboxCompilerInfo[]>('wandbox', LIST_URL, {
          timeoutMs: LIST_TIMEOUT_MS,
          signal,
        });
        const javas = Array.isArray(list)
          ? list.filter((c) => c && c.language === 'Java' && typeof c.name === 'string')
          : [];
        javas.sort((a, b) => compareVersionDesc(a.version ?? a.name, b.version ?? b.name));
        const best = javas[0];
        if (best) return { name: best.name, version: best.version ?? best.name };
      } catch {
        /* 取得失敗時はフォールバック値を使う */
      }
      cachedCompiler = null; // 次回は再取得を試みる
      return { name: FALLBACK_COMPILER, version: 'jdk-22+36' };
    })();
  }
  return cachedCompiler;
}

/** Wandbox は prog.java としてコンパイルされるため、送信時だけ public class Main を外す */
export function toWandboxSource(code: string): { code: string; transformed: boolean } {
  const re = /\bpublic\s+class\s+Main\b/;
  if (!re.test(code)) return { code, transformed: false };
  return { code: code.replace(re, 'class Main'), transformed: true };
}

export const wandboxEngine: ExecutionEngine = {
  id: 'wandbox',
  label: 'Wandbox (OpenJDK)',
  async run(req: ExecutionRequest, signal?: AbortSignal): Promise<CompilerResult> {
    const started = performance.now();
    const compiler = await resolveWandboxCompiler(signal);
    const { code, transformed } = toWandboxSource(req.code);
    const res = await fetchJson<WandboxResponse>('wandbox', COMPILE_URL, {
      method: 'POST',
      body: {
        code,
        compiler: compiler.name,
        stdin: req.stdin,
        'runtime-option-raw': RUNTIME_OPTIONS.join('\n'),
      },
      timeoutMs: COMPILE_TIMEOUT_MS,
      signal,
    });
    const elapsedLabel = formatElapsed(performance.now() - started);
    const engineLabel = `Wandbox (OpenJDK ${compiler.version.replace(/^jdk-/, '')})`;
    const base = {
      engineUsed: 'wandbox' as const,
      engineLabel,
      elapsedLabel,
      compatTransformed: transformed,
    };

    const compileError = res.compiler_error?.trim() ?? '';
    if (compileError) {
      return { ...base, statusType: 'compile_error', statusLabel: 'コンパイルエラー', output: compileError, rawError: compileError };
    }
    const stdout = res.program_output ?? '';
    const stderr = res.program_error ?? '';
    if (String(res.status) === '0') {
      return { ...base, statusType: 'ok', statusLabel: '実行成功', output: stdout || '(出力なし)', rawError: stderr };
    }
    if (res.signal === 'Killed' || res.signal === 'SIGKILL' || /time ?limit/i.test(res.error ?? '')) {
      return {
        ...base,
        statusType: 'timeout',
        statusLabel: '時間切れ',
        output: [stdout, '⏱ 制限時間を超えました。無限ループになっていないか確認してください。'].filter(Boolean).join('\n'),
        rawError: stderr,
      };
    }
    const out = [stdout, stderr, res.error].filter(Boolean).join('\n');
    return {
      ...base,
      statusType: 'runtime_error',
      statusLabel: `実行時エラー（終了コード ${String(res.status ?? '?')}）`,
      output: out || '(出力なし)',
      rawError: stderr,
    };
  },
};
