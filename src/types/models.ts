export const SCHEMA_VERSION = 1 as const;

export type ThemeMode = 'light' | 'dark';
export type EngineMode = 'auto' | 'judge0' | 'wandbox';
export type ChapterPart = 'intro' | 'part1' | 'part2' | 'part3';
export type ProgressStatus = 'todo' | 'doing' | 'done';
export type FontSize = 12 | 14 | 16;
export type TabSize = 2 | 4;
export type TabId = 'editor' | 'chapters' | 'guide' | 'settings';

export interface AppSettings {
  theme: ThemeMode;
  fontSize: FontSize;
  tabSize: TabSize;
  engine: EngineMode;
}

export interface ChapterDefinition {
  id: number; // 0〜18
  part: ChapterPart;
  partLabel: string; // '導入' | '第Ⅰ部' | '第Ⅱ部' | '第Ⅲ部'
  title: string; // 公式目次名
  summary: string; // 学習要点（1行）
  starterTitle?: string;
  starterCode?: string;
  starterStdin?: string;
  challenge?: string; // 演習課題（任意）
}

export interface SavedSnippet {
  id: string;
  title: string;
  chapterId: number;
  code: string;
  stdin: string;
  updatedAt: string; // ISO 8601
}

export interface CustomChapterItem {
  id: string;
  chapterId: number;
  title: string;
  note: string;
  code: string;
  stdin: string;
}

export interface PersistedState {
  schemaVersion: typeof SCHEMA_VERSION;
  settings: AppSettings;
  progress: Record<number, ProgressStatus>;
  snippets: SavedSnippet[];
  customItems: CustomChapterItem[];
  activeChapterId: number;
  activeTitle: string;
  activeCode: string;
  activeStdin: string;
}

export type ExecutionStatusType =
  | 'ok'
  | 'compile_error'
  | 'runtime_error'
  | 'timeout'
  | 'network_error';

export interface CompilerResult {
  engineUsed: 'judge0' | 'wandbox';
  engineLabel: string;
  statusType: ExecutionStatusType;
  statusLabel: string;
  output: string; // 標準出力またはエラー原文
  rawError: string; // 虎の巻解析用の生エラー文字列
  elapsedLabel: string; // 例: "0.42s"
  compatTransformed?: boolean; // Wandbox互換置換を行った場合 true
  fallbackNote?: string; // 自動フォールバックした場合の説明
}

export interface ErrorGuideEntry {
  id: string;
  pattern: RegExp;
  title: string;
  jp: string;
  cause: string;
  fix: string;
}

export interface MatchedErrorHint extends ErrorGuideEntry {
  lineNumber: number | null;
}
