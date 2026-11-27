# Jurassic Park: Pixel Management

非公開・個人用の非公式ファンゲーム。PCブラウザ向けの真上視点2Dドット絵経営シミュレーション。

## 開発順序
1. Jurassic Park — 未開発のイスラ・ヌブラル島から建設
2. Site B — 研究・孵化・育成・輸送
3. Jurassic World — 大規模観光リゾート
4. Reconstruction — 廃墟の修復・再開園

## 現状
`main` には48×36タイルの旧ゲーム（`public/index.html`）と、Cloudflare Workers/D1でのログイン・ユーザー別セーブのソース（`src/worker.js`）があります。自動デプロイの稼働状況はこのリポジトリのソース確認だけでは未確定です。

固定予定地での新ゲームは、`development/fixed-park` の独立試作として開発しています。旧ゲームと新ゲームのセーブは連動させません。

## 運用方針
main は旧ゲーム側の保護対象、development/fixed-park は固定マップ開発版。秘密情報やユーザーのセーブデータをGitに入れない。公開環境にもアクセス制限を設ける。映画の設定を優先し、ゲーム独自の数値と区別する。

## 開発ブランチの動作確認（v0.4.4／2026-11-27）
- `development/fixed-park` の `prototypes/fixed-park.html` は**本番に未適用**のローカル試作です。PCブラウザでHTMLを開くと固定予定地の開拓・工事日数・設備の試験運用、16区画の表示と台帳、独立ローカル保存を確認できます。
- 区画のソースは `data/paddocks_manual_v41_20261127.json`。16区域すべて閉鎖未確認のため、生体搬入・区画運用はまだできません。元フェンス・道路・ゲート・本番クラウド保存は未変更です。
- 確認用テスト：`node --test tests/campaign_v044.test.mjs`。変更点・未解決点：`docs/CAMPAIGN_V044.md`。
