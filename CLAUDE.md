# CLAUDE.md — DokoJava Mobile

## プロジェクト概要
iPhone 15 の Safari（ホーム画面追加・PWA対応）で、スキマ時間に Java コードを書いて実行・エラー確認できる学習用 Web アプリ。
教材は『スッキリわかるJava入門 第4版』（インプレス、第0章〜第18章）に準拠する。

## 技術スタック
- Vite + React + TypeScript（strict mode）
- Tailwind CSS
- `vite-plugin-pwa`（iOS Safari ホーム画面追加・オフライン時のUI表示対応）
- 永続化: `localStorage`（必ず `try/catch` で保護）＋ JSON エクスポート／インポート
- デプロイ先想定: Cloudflare Pages または GitHub Pages（HTTPS必須）

## 重要方針（実装時に必ず守ること）
1. **IDE補完に頼らない訓練用エディタ**
   - エディタ `<textarea>` には `autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false"` を必ず指定する。
   - 自動補完・構文自動修正・コード整形ボタンは入れない。
   - iPhone入力の負担だけを減らす「ワンタップ記号アシストバー」を実装する。
2. **Java実行API（バックエンド不要・APIキー不要）**
   - 公開 Piston API（`emkc.org`）は2026年2月以降ホワイトリスト制のため**使用禁止**。
   - 第一候補: **Judge0 CE**（`https://ce.judge0.com`, `language_id: 91` = OpenJDK 17.0.6）。
     - `wait=true` は無効のため、POSTで `token` を取得し `GET /submissions/{token}?base64_encoded=true` を最大15回（1秒間隔）ポーリングし、`status.id > 2` で完了判定する。
     - 日本語を含むコードで `base64_encoded=false` は UTF-8 変換エラーになるため、送受信とも Base64（UTF-8）を使う。
   - フォールバック: **Wandbox**（`https://wandbox.org/api/compile.json`）。
     - コンパイラ一覧 `GET https://wandbox.org/api/list.json` から最新の Java を動的選択し、取得失敗時は `openjdk-jdk-22+36` を使う。
     - 日本語出力の文字化け防止のため `runtime-option-raw` に `-Dstdout.encoding=UTF-8` 等を付ける。
     - Wandbox は `prog.java` 相当でコンパイルされるため、送信ペイロード作成時のみ先頭の `public class Main` を `class Main` に置換する（エディタ上の元コードは書き換えない）。
3. **ブラウザ互換・安全実装**
   - `alert()` / `confirm()` / `prompt()` は使用禁止。すべてアプリ内モーダル／トーストで代替する。
   - すべての `fetch` にタイムアウト（AbortController）と `try/catch` を入れ、失敗時は日本語で原因と再試行案内を出す。
   - `localStorage` 読み書きはすべて `try/catch` でラップし、スキーマ不一致時はデフォルト値へ安全にフォールバックする。
4. **見た目・操作感**
   - デフォルトは **ライトテーマ**（ダークモード切替あり）。
   - iPhone 15 のセーフエリア（`env(safe-area-inset-top)`, `env(safe-area-inset-bottom)`）に対応する。
   - 画面下部タブバー（モバイル）／上部ナビ（PC幅）の4画面構成: エディタ / 学習章 / 虎の巻 / 設定。
5. **拡張しやすい教材データ**
   - 章マスタ（第0章〜第18章）と標準サンプルコードは `src/data/chapters.ts` に分離する。
   - 新しい章の演習問題やサンプルコードを追加するとき、UIコンポーネントを修正せずデータ追記だけで反映される構造を保つ。

## ディレクトリ構成（目標）
```text
src/
  types/models.ts          # すべての型定義・スキーマバージョン
  data/
    chapters.ts            # スッキリわかるJava第4版 全19章の定義・初期演習
    errorGuide.ts          # よくあるjavac/実行時エラーの日本語解説ルール
    symbols.ts             # iPhone用記号アシストバー定義
  services/
    storage.ts             # localStorage読み書き・移行・JSON入出力
    compiler/
      types.ts             # CompilerResult / ExecutionEngine 型
      judge0.ts            # Judge0 CE (JDK 17) クライアント
      wandbox.ts           # Wandbox (OpenJDK) クライアント
      runner.ts            # autoフォールバック統合窓口
    errorParser.ts         # エラー文解析・行番号抽出・虎の巻マッチ
  hooks/
    useAppState.ts         # 状態管理と自動保存
  components/
    Layout/                # ヘッダ、下部タブバー、モーダル、トースト
    Editor/                # 行番号ガター、コード入力欄、記号バー、stdin、出力コンソール
    Chapters/              # 進捗バー、部フィルタ、章カード、自作課題追加モーダル
    Guide/                 # 虎の巻検索・一覧
    Settings/              # テーマ・文字サイズ・実行環境・iPhone追加手順・バックアップ
  App.tsx
  main.tsx
```

## 開発・検証コマンド
- `npm run dev` — ローカル開発サーバー起動
- `npm run build` — 型チェック＋本番ビルド
- `npm run typecheck`（設定した場合 `tsc --noEmit`）— TypeScript検証

## 実装順
詳細設計は `DESIGN.md` を参照し、Phase 1（MVP）→ Phase 2（PWA化・iPhone検証）→ Phase 3（第7〜18章コンテンツ拡充）の順で実装すること。
