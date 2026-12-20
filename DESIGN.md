# DokoJava Mobile 設計書

対象教材: 『スッキリわかるJava入門 第4版』（インプレス、中山清喬・国本大悟 著）  
対象端末: iPhone 15（Safari / ホーム画面追加PWA）＋ PCブラウザ  
実装想定: Vite + React + TypeScript + Tailwind CSS + `vite-plugin-pwa`

---

## 1. システム構成と設計判断

### 1.1 全体構成
サーバーを自前構築しない **フロントエンド完結型 PWA** とする。学習データ・保存コードは端末の `localStorage` に保存し、Javaのコンパイル・実行のみ公開HTTPS APIを呼び出す。

```text
[iPhone 15 Safari / PWA]
   │
   ├─ UI / エディタ / 章進捗 / 虎の巻（ローカル動作・オフライン閲覧可）
   ├─ localStorage（保存コード・進捗・自作課題・設定）
   │
   └─ HTTPS fetch (実行時のみ)
        ├─ [第一候補] Judge0 CE (https://ce.judge0.com, JDK 17.0.6, id=91)
        └─ [フォールバック] Wandbox (https://wandbox.org/api/compile.json)
```

### 1.2 採用技術と判断理由
| 項目 | 選定 | 理由 |
| --- | --- | --- |
| ビルド / UI | Vite + React + TypeScript | 型安全で拡張しやすく、静的サイトとして無料ホスティング可能 |
| スタイル | Tailwind CSS | モバイルファーストの余白・ダークモード・レスポンシブ実装が速い |
| PWA | `vite-plugin-pwa` | manifest / icon / Service Worker を自動生成でき、iPhoneホーム画面追加に対応 |
| Java実行 | Judge0 CE + Wandbox | APIキー不要・CORS対応。Piston公開APIは2026年2月以降ホワイトリスト制のため不採用 |
| 状態保存 | `localStorage` + JSON入出力 | ログイン不要で即利用でき、バックアップと別端末移行が可能 |

---

## 2. データモデル設計（`src/types/models.ts`）

```ts
export type ThemeMode = 'light' | 'dark';
export type EngineMode = 'auto' | 'judge0' | 'wandbox';
export type ChapterPart = 'intro' | 'part1' | 'part2' | 'part3';
export type ProgressStatus = 'todo' | 'doing' | 'done';

export interface AppSettings {
  theme: ThemeMode;
  fontSize: 12 | 14 | 16;
  tabSize: 2 | 4;
  engine: EngineMode;
}

export interface ChapterDefinition {
  id: number;                 // 0〜18
  part: ChapterPart;
  partLabel: string;          // '導入' | '第Ⅰ部' | '第Ⅱ部' | '第Ⅲ部'
  title: string;              // 公式目次名
  summary: string;            // 学習要点（1行）
  starterTitle?: string;
  starterCode?: string;
  starterStdin?: string;
  challenge?: string;         // 演習課題（任意）
}

export interface SavedSnippet {
  id: string;
  title: string;
  chapterId: number;
  code: string;
  stdin: string;
  updatedAt: string;          // ISO 8601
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
  schemaVersion: 1;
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
  output: string;             // 標準出力またはエラー原文
  rawError: string;           // 虎の巻解析用の生エラー文字列
  elapsedLabel: string;       // 例: "0.42s"
  compatTransformed?: boolean; // Wandbox互換置換を行った場合 true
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
```

### 永続化・マイグレーション方針（`src/services/storage.ts`）
- キー名: `dokojava_v1_state`
- `loadState()`: JSONパース失敗・ストレージ不可・型崩れ時は安全に `createDefaultState()` を返す。
- `saveState()`: 入力デバウンス（300ms程度）で保存し、`QuotaExceededError` 等は無言クラッシュさせずトースト通知する。
- `exportStateAsJson()`: `PersistedState` を整形JSONでダウンロード（ファイル名 `dokojava-backup-YYYY-MM-DD.json`）。
- `importStateFromJson(text)`: `schemaVersion` と必須配列・型を検証してから上書きする。不正JSONなら既存データを壊さずエラー表示する。

---

## 3. Java実行エンジン設計（`src/services/compiler/`）

### 3.1 Judge0 CE クライアント（`judge0.ts`）
- エンドポイント: `https://ce.judge0.com`
- **送信**
  - `POST /submissions?base64_encoded=false`
  - Header: `Content-Type: application/json`
  - Body: `{ "source_code": code, "language_id": 91, "stdin": stdin }`
  - `language_id: 91` = OpenJDK 17.0.6（Java SE 17 Silver 対策と一致）
  - **実装時の補足（2026-12 実測）**: `base64_encoded=false` では日本語を含むソースで `some attributes for this submission cannot be converted to UTF-8` が返るため、実装では POST・GET とも `base64_encoded=true` とし、`source_code` / `stdin` / 出力を UTF-8 ⇔ Base64 変換して扱う。
- **ポーリング**（`wait=true` は無効のため必須）
  - 返却された `token` に対して `GET /submissions/{token}?base64_encoded=false` を1秒間隔・最大15回実行。
  - `status.id <= 2`（1: In Queue, 2: Processing）なら継続、`> 2` で終了。
  - 各 `fetch` に `AbortController` でタイムアウト（10秒）を設定。
- **ステータス変換**
  - `3` (Accepted) → `ok` / `output = stdout || "(出力なし)"`
  - `6` (Compilation Error) → `compile_error` / `output = compile_output || stderr`
  - `5` (Time Limit Exceeded) → `timeout`
  - `7〜12` / その他 → `runtime_error` / `output = [stdout, stderr, message].filter(Boolean).join("\n")`

### 3.2 Wandbox クライアント（`wandbox.ts`）
- **コンパイラ解決**
  - 初回のみ `GET https://wandbox.org/api/list.json` から `language === 'Java'` の最新版名を取得してメモリキャッシュ。
  - 取得失敗時は `'openjdk-jdk-22+36'` を使用。
- **互換変換**
  - 送信前だけ `code.replace(/\bpublic\s+class\s+Main\b/, 'class Main')` を適用（元コードは不変）。
  - 置換した場合は `compatTransformed: true` を返し、結果欄に小さく注記する。
- **実行**
  - `POST https://wandbox.org/api/compile.json`
  - Body: `{ "code": transformedCode, "compiler": compilerName, "stdin": stdin, "runtime-option-raw": "-Dstdout.encoding=UTF-8\n-Dstderr.encoding=UTF-8\n-Dstdin.encoding=UTF-8" }`
  - **実装時の補足（2026-12 実測）**: JVM の標準出力が ASCII のため、オプションなしでは日本語出力が `?????` に化ける。上記 `runtime-option-raw` で UTF-8 に固定する。
- **判定**
  - `compiler_error?.trim()` が非空 → `compile_error`
  - `String(status) === '0'` → `ok`
  - それ以外 → `runtime_error`

### 3.3 自動フォールバック（`runner.ts`）
- `engine === 'judge0'`: Judge0のみ実行
- `engine === 'wandbox'`: Wandboxのみ実行
- `engine === 'auto'`:
  1. Judge0を実行
  2. ネットワーク例外／HTTPエラー／ポーリングタイムアウト時のみ Wandbox へ自動切替（**コンパイルエラーや実行時エラーではフォールバックしない**）
  3. 両方失敗した場合は `network_error` として原因と再試行案内を返す。

### 3.4 複数クラス問題の扱い
第6章以降の複数クラス練習では、ブラウザ実行環境の制約上、メインクラスを `public class Main` とし、補助クラスは `public` を外して同じエディタ内に記述する方式を案内する。将来的に複数ファイルタブ対応を行う場合は、`Main.java` 以外のクラスを結合して単一ペイロード化する前処理を追加する。

---

## 4. エラー解析・虎の巻設計（`src/data/errorGuide.ts`, `src/services/errorParser.ts`）

### 4.1 収録する基本ルール（最低12項目）
1. `';' expected` — セミコロン抜け／全角混入
2. `cannot find symbol` — 宣言漏れ・スペルミス・import漏れ
3. `incompatible types` — 型の不一致
4. `non-static ... cannot be referenced from a static context` — static文脈からの参照エラー
5. `should be declared in a file named` — publicクラス名とファイル名不一致
6. `unclosed string literal` — `"` 閉じ忘れ／全角引用符混入
7. `reached end of file while parsing` — `}` 不足
8. `variable ... might not have been initialized` — ローカル変数未初期化
9. `illegal character` — 全角スペース・全角記号混入
10. `ArrayIndexOutOfBoundsException` — 配列添え字の範囲外
11. `NullPointerException` — null参照
12. `InputMismatchException` / `NoSuchElementException` — `Scanner` 入力形式・数不足

### 4.2 行番号抽出ロジック
`/:(\d+):\s*(?:error|エラー)/` で該当行番号を抽出し、該当エラーカードに「`12行目付近`」バッジを表示する。

---

## 5. 公式目次マスタ（『スッキリわかるJava入門 第4版』全19章）

| 部 | 章 | タイトル | 初期状態（Phase 1） |
| --- | --- | --- | --- |
| 導入 | 第0章 | Javaをはじめよう | サンプル＋課題あり |
| 第Ⅰ部 | 第1章 | プログラムの書き方 | サンプル＋課題あり |
| 第Ⅰ部 | 第2章 | 式と演算子 | サンプル（Scanner）＋課題あり |
| 第Ⅰ部 | 第3章 | 条件分岐と繰り返し | サンプル＋課題あり |
| 第Ⅰ部 | 第4章 | 配列 | サンプル＋課題あり |
| 第Ⅰ部 | 第5章 | メソッド | サンプル＋課題あり |
| 第Ⅰ部 | 第6章 | 複数クラスを用いた開発 | サンプル（1ファイル形式）＋課題あり |
| 第Ⅱ部 | 第7章 | オブジェクト指向をはじめよう | 拡張枠（自作追加可） |
| 第Ⅱ部 | 第8章 | インスタンスとクラス | 拡張枠（自作追加可） |
| 第Ⅱ部 | 第9章 | さまざまなクラス機構 | 拡張枠（自作追加可） |
| 第Ⅱ部 | 第10章 | 継承 | 拡張枠（自作追加可） |
| 第Ⅱ部 | 第11章 | 高度な継承 | 拡張枠（自作追加可） |
| 第Ⅱ部 | 第12章 | 多態性 | 拡張枠（自作追加可） |
| 第Ⅱ部 | 第13章 | カプセル化 | 拡張枠（自作追加可） |
| 第Ⅲ部 | 第14章 | Javaを支える標準クラス | 拡張枠（自作追加可） |
| 第Ⅲ部 | 第15章 | 文字列と日付の扱い | 拡張枠（自作追加可） |
| 第Ⅲ部 | 第16章 | コレクション | 拡張枠（自作追加可） |
| 第Ⅲ部 | 第17章 | 例外 | 拡張枠（自作追加可） |
| 第Ⅲ部 | 第18章 | まだまだ広がるJavaの世界 | 拡張枠（自作追加可） |

---

## 6. UI / UX 設計（モバイルファースト）

### 6.1 画面構成（4タブ）
- モバイル（`< md`）: 下部固定タブバー（`padding-bottom: env(safe-area-inset-bottom)`）。
- PC（`>= md`）: ヘッダ内の上部ナビゲーション。
- カラー: デフォルトはライトテーマ（白・スレート背景＋ティール `#0f766e` アクセント）。ダーク切替対応。

1. **エディタ画面**
   - 上段バー: 章バッジ、現在のスニペット名（タップで保存一覧モーダル）、保存・コピー・新規ボタン。
   - 実行バー: 実行環境切替（自動 / Judge0 JDK 17 / Wandbox）、実行ボタン（ローディング表示・多重実行防止）。
   - 記号アシストバー（横スクロール）: `{ } ; ( ) " ' = < > [ ] && || != -> + - Tab`。
   - 本体: 左に行番号ガター（スクロール同期）＋右にコード入力 `<textarea>`（`overflow-x: auto`, `white-space: pre`, 補完すべてOFF）。
   - 折りたたみ式 `stdin` 欄（入力値がある場合は「入力あり」バッジ）。
   - 結果コンソール: 状態バッジ、実行時間／エンジン名、出力原文、該当エラーがあるときのみ表示する「虎の巻ヒント」カード。
2. **学習章画面**
   - 全体進捗バー（完了章数 / 19章・%）＋「＋課題・メモ追加」ボタン。
   - 部フィルタ（すべて / 第0章 / 第Ⅰ部 / 第Ⅱ部 / 第Ⅲ部）＋キーワード検索。
   - 各章カード: 進捗トグル（未着手 → 学習中 → 完了）、標準課題の「エディタで開く」、自作項目の追加・読込・削除。
3. **虎の巻画面**
   - 英語エラー文・日本語でのキーワード検索＋カード一覧。
4. **設定画面**
   - 外観テーマ、文字サイズ（12/14/16px）、インデント幅（2/4スペース）、デフォルト実行環境。
   - iPhone 15 Safari での「ホーム画面に追加」手順。
   - JSON書き出し／読み込み／初期化（確認モーダル経由）。

---

## 7. PWA 設定要点（`vite.config.ts`）
- `display: 'standalone'`
- `orientation: 'portrait'`（任意、横向きでも崩れないレイアウトは維持）
- `theme_color: '#0f766e'`, `background_color: '#f8fafc'`
- `icons`: 192×192 / 512×512 PNG、`apple-touch-icon` 180×180 PNG を `public/` に配置。
- Service Worker のキャッシュ対象はアプリの静的アセットのみとし、`ce.judge0.com` と `wandbox.org` のAPI通信は常に `NetworkOnly`（キャッシュしない）。

---

## 8. 実装フェーズ計画

### Phase 1: MVP（まずは iPhone で実行・学習できる状態）
- Vite + React + TS + Tailwind の初期構築
- `models.ts`, `storage.ts`, `chapters.ts`, `errorGuide.ts` の実装
- `judge0.ts`, `wandbox.ts`, `runner.ts` の実装（ポーリング・フォールバック・タイムアウト検証）
- 4画面UI（エディタ、学習章、虎の巻、設定）＋記号バー＋自動虎の巻ヒント

### Phase 2: PWA化・公開・iPhone実機検証
- `vite-plugin-pwa` とアイコン類の設定
- GitHub Pages または Cloudflare Pages へデプロイ
- iPhone 15 Safari でホーム画面追加し、以下の実機チェックを実施:
  - 記号ボタン連続タップでカーソル位置がずれないか
  - ソフトウェアキーボード表示時に下部ボタンが隠れないか
  - `Scanner`（stdinあり）とコンパイルエラー（`;`抜け・全角スペース）が期待通り表示されるか
  - Judge0 → Wandbox のフォールバックが機能するか

### Phase 3: 学習効率向上（任意拡張）
- 第7章〜第18章の標準サンプルコード・演習問題を `src/data/chapters.ts` に順次追記
- エラー箇所の行番号タップで該当行へスクロール／フォーカス移動
- 複数ファイルタブ（第6章・オブジェクト指向用）→ 実行時に単一ファイルへ自動結合
- 学習ログ（日別実行回数・完了日）の追加（Java Silver 1Z0-825-JPN 対策向け）
