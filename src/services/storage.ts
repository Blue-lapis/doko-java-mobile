import { BLANK_TEMPLATE, CHAPTERS } from '../data/chapters';
import {
  type AppSettings,
  type CustomChapterItem,
  type PersistedState,
  type ProgressStatus,
  SCHEMA_VERSION,
  type SavedSnippet,
} from '../types/models';

export const STORAGE_KEY = 'dokojava_v1_state';

export const DEFAULT_SETTINGS: AppSettings = {
  theme: 'light',
  fontSize: 14,
  tabSize: 4,
  engine: 'auto',
};

export function createDefaultState(): PersistedState {
  const first = CHAPTERS[0];
  return {
    schemaVersion: SCHEMA_VERSION,
    settings: { ...DEFAULT_SETTINGS },
    progress: {},
    snippets: [],
    customItems: [],
    activeChapterId: first?.id ?? 0,
    activeTitle: first?.starterTitle ?? '無題',
    activeCode: first?.starterCode ?? BLANK_TEMPLATE,
    activeStdin: first?.starterStdin ?? '',
  };
}

// ---- 検証ヘルパー（スキーマ不一致は安全にデフォルトへ） ----
const isObj = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);
const str = (v: unknown, d = ''): string => (typeof v === 'string' ? v : d);
const num = (v: unknown, d: number): number => (typeof v === 'number' && Number.isFinite(v) ? v : d);

function sanitizeSettings(v: unknown): AppSettings {
  const s = isObj(v) ? v : {};
  return {
    theme: s.theme === 'dark' ? 'dark' : 'light',
    fontSize: s.fontSize === 12 || s.fontSize === 16 ? s.fontSize : 14,
    tabSize: s.tabSize === 2 ? 2 : 4,
    engine: s.engine === 'judge0' || s.engine === 'wandbox' ? s.engine : 'auto',
  };
}

function sanitizeProgress(v: unknown): Record<number, ProgressStatus> {
  const out: Record<number, ProgressStatus> = {};
  if (!isObj(v)) return out;
  for (const [k, val] of Object.entries(v)) {
    const id = Number(k);
    if (Number.isInteger(id) && (val === 'todo' || val === 'doing' || val === 'done')) out[id] = val;
  }
  return out;
}

function sanitizeSnippet(v: unknown): SavedSnippet | null {
  if (!isObj(v) || typeof v.id !== 'string' || typeof v.code !== 'string') return null;
  return {
    id: v.id,
    title: str(v.title, '無題'),
    chapterId: num(v.chapterId, 0),
    code: v.code,
    stdin: str(v.stdin),
    updatedAt: str(v.updatedAt, new Date(0).toISOString()),
  };
}

function sanitizeCustom(v: unknown): CustomChapterItem | null {
  if (!isObj(v) || typeof v.id !== 'string') return null;
  return {
    id: v.id,
    chapterId: num(v.chapterId, 0),
    title: str(v.title, '無題'),
    note: str(v.note),
    code: str(v.code),
    stdin: str(v.stdin),
  };
}

/** 任意の値を PersistedState として検証する。strict=true の場合は不正なら null。 */
export function sanitizeState(raw: unknown, strict = false): PersistedState | null {
  const def = createDefaultState();
  if (!isObj(raw) || raw.schemaVersion !== SCHEMA_VERSION) return strict ? null : def;
  if (strict && (!Array.isArray(raw.snippets) || !Array.isArray(raw.customItems) || !isObj(raw.settings))) {
    return null;
  }
  const snippets = Array.isArray(raw.snippets)
    ? raw.snippets.map(sanitizeSnippet).filter((s): s is SavedSnippet => s !== null)
    : [];
  const customItems = Array.isArray(raw.customItems)
    ? raw.customItems.map(sanitizeCustom).filter((s): s is CustomChapterItem => s !== null)
    : [];
  return {
    schemaVersion: SCHEMA_VERSION,
    settings: sanitizeSettings(raw.settings),
    progress: sanitizeProgress(raw.progress),
    snippets,
    customItems,
    activeChapterId: num(raw.activeChapterId, def.activeChapterId),
    activeTitle: str(raw.activeTitle, def.activeTitle),
    activeCode: str(raw.activeCode, def.activeCode),
    activeStdin: str(raw.activeStdin, def.activeStdin),
  };
}

/** localStorage から読み込む。失敗・型崩れ時はデフォルト値。 */
export function loadState(): PersistedState {
  try {
    const text = window.localStorage.getItem(STORAGE_KEY);
    if (!text) return createDefaultState();
    return sanitizeState(JSON.parse(text)) ?? createDefaultState();
  } catch {
    return createDefaultState();
  }
}

export type SaveResult = { ok: true } | { ok: false; message: string };

export function saveState(state: PersistedState): SaveResult {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    return { ok: true };
  } catch (e) {
    const quota =
      e instanceof DOMException &&
      (e.name === 'QuotaExceededError' || e.name === 'NS_ERROR_DOM_QUOTA_REACHED');
    return {
      ok: false,
      message: quota
        ? '保存容量がいっぱいです。不要な保存コードを削除するか、JSONで書き出してから整理してください。'
        : '端末への保存に失敗しました（プライベートブラウズでは保存できないことがあります）。',
    };
  }
}

export function clearState(): SaveResult {
  try {
    window.localStorage.removeItem(STORAGE_KEY);
    return { ok: true };
  } catch {
    return { ok: false, message: '保存データを削除できませんでした。' };
  }
}

function todayStamp(): string {
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

/** 整形JSONとしてダウンロードさせる */
export function exportStateAsJson(state: PersistedState): SaveResult {
  try {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `dokojava-backup-${todayStamp()}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    return { ok: true };
  } catch {
    return { ok: false, message: 'JSONの書き出しに失敗しました。' };
  }
}

export type ImportResult = { ok: true; state: PersistedState } | { ok: false; message: string };

/** JSON文字列を検証して返す。不正なら既存データには触れずにエラーを返す。 */
export function importStateFromJson(text: string): ImportResult {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    return { ok: false, message: 'JSONとして読み込めませんでした。ファイルが壊れていないか確認してください。' };
  }
  if (!isObj(parsed) || parsed.schemaVersion !== SCHEMA_VERSION) {
    return { ok: false, message: 'DokoJava のバックアップ形式ではないか、対応していないバージョンです。' };
  }
  const state = sanitizeState(parsed, true);
  if (!state) return { ok: false, message: 'バックアップの必須項目（settings / snippets / customItems）が不足しています。' };
  return { ok: true, state };
}

export function newId(): string {
  try {
    if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return crypto.randomUUID();
  } catch {
    /* 非セキュアコンテキストなど */
  }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}
