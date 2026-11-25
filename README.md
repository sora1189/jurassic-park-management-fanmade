# Jurassic Park: Pixel Management

非公開・個人用の非公式ファンゲーム。PCブラウザ向けの真上視点2Dドット絵経営シミュレーション。

## 開発順序
1. Jurassic Park — 未開発のイスラ・ヌブラル島から建設
2. Site B — 研究・孵化・育成・輸送
3. Jurassic World — 大規模観光リゾート
4. Reconstruction — 廃墟の修復・再開園

## 現状
v0.2 HTML試作を移行予定。Cloudflare Workers/D1、ユーザー名・パスワード認証、ユーザー別セーブ、自動デプロイは未実装。Firebase試作は移行元として扱う。

## 運用方針
main は安定版、develop は開発版。秘密情報やユーザーのセーブデータをGitに入れない。公開環境にもアクセス制限を設ける。映画の設定を優先し、ゲーム独自の数値と区別する。
