import { ERROR_GUIDE } from '../data/errorGuide';
import type { MatchedErrorHint } from '../types/models';

const COMPILE_LINE_RE = /:(\d+):\s*(?:error|エラー)/;
const RUNTIME_LINE_RE = /\((?:Main|prog)\.java:(\d+)\)/;

/** エラー文から該当行番号（1始まり）を抽出する */
export function extractLineNumber(text: string): number | null {
  const m = text.match(COMPILE_LINE_RE) ?? text.match(RUNTIME_LINE_RE);
  if (!m?.[1]) return null;
  const n = Number(m[1]);
  return Number.isFinite(n) && n > 0 ? n : null;
}

/** 生エラー文字列から虎の巻ヒントを抽出する（重複なし・最大3件） */
export function matchErrorHints(rawError: string, max = 3): MatchedErrorHint[] {
  if (!rawError.trim()) return [];
  const hints: MatchedErrorHint[] = [];
  for (const entry of ERROR_GUIDE) {
    const m = rawError.match(entry.pattern);
    if (!m || m.index === undefined) continue;
    // マッチ位置より前にある最後の「:行番号: error」を優先して対応付ける
    const before = rawError.slice(0, m.index + m[0].length);
    const lines = [...before.matchAll(/:(\d+):\s*(?:error|エラー)/g)];
    const last = lines.at(-1);
    const lineNumber = last?.[1] ? Number(last[1]) : extractLineNumber(rawError);
    hints.push({ ...entry, lineNumber });
    if (hints.length >= max) break;
  }
  return hints;
}

/** 虎の巻のキーワード検索（英語エラー文・日本語の両方） */
export function searchGuide(query: string) {
  const q = query.trim().toLowerCase();
  if (!q) return ERROR_GUIDE;
  return ERROR_GUIDE.filter((e) =>
    [e.title, e.jp, e.cause, e.fix, e.id].some((t) => t.toLowerCase().includes(q)),
  );
}
