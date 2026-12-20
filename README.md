# DokoJava Mobile

iPhone 15 の Safari（ホーム画面追加 PWA）で、スキマ時間に Java を書いて実行・エラー確認できる学習用 Web アプリです。
『スッキリわかるJava入門 第4版』（第0章〜第18章）の章立てに沿って進捗を管理できます（非公式の学習補助アプリです）。

- 公開URL: https://<GitHubユーザー名>.github.io/doko-java-mobile/
- Java 実行: Judge0 CE（OpenJDK 17）→ 失敗時は Wandbox（OpenJDK）へ自動フォールバック
- データ保存: 端末の localStorage（JSON 書き出し／読み込み対応）

## 開発

```bash
npm install
npm run dev        # 開発サーバー
npm run typecheck  # TypeScript 検証
npm run build      # 型チェック＋本番ビルド（dist/）
```

`main` ブランチへの push で GitHub Actions（`.github/workflows/deploy.yml`）が GitHub Pages へデプロイします。

設計の詳細は [DESIGN.md](./DESIGN.md)、実装方針は [CLAUDE.md](./CLAUDE.md) を参照してください。
