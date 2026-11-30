# Jurassic Park Management — Fanmade

非公式・個人利用を目的とした、1990年代のJurassic Parkを題材にする**固定マップ型・見下ろし2Dドット絵経営シミュレーション**。

## プレイ／開発の入口

- **ゲームを開く（GitHub Pages）:** https://sora1189.github.io/jurassic-park-management-fanmade/
- **公開版:** `gh-pages/index.html` / **v0.7.4-map**（2026-11-30）
- **開発版:** `development/research-unlocks-20261130/prototypes/fixed-park.html`
- **旧ゲーム・Cloudflareバックエンド:** `main/public/index.html`、`main/src/worker.js`
- **詳しい進捗／未実装／バックアップ／次工程:** [開発進捗・引き継ぎ記録（2026-11-30）](docs/DEVELOPMENT_STATUS_20261130.md)

> **セーブ方式に注意:** 現在のGitHub Pages版はブラウザの `localStorage` 保存。旧Cloudflare Workers/D1に認証・保存APIは実装されているが、**Pages版のアカウント連動・クラウド保存は未接続**です。既存のセーブデータを自動移行したわけではありません。

## 現在のゲーム設計

- Isla Nublarは**施設位置が固定**。研究で施設を解放すると「建設・開発」に表示され、所定の場所で整地・建設できる。
- 島の元地形、17本の描画用フェンス、道路34路線、ゲート21か所を維持する。
- 恐竜の飼育区画は16か所。種類未確定は07／09／12。
- **マップ用フェンスのつながり ≠ ゲーム内の飼育成立条件**。飼育は各区画の建設、耐久、電力、研究、職員、飼料、資金で管理。
- 青色のInGen産業コンソール風UIを使用し、経営・研究・施設・飼育・観光などをタブで切り替える。

## 開発順序

1. **Jurassic Park** — 未開発のイスラ・ヌブラル島から建設・運営（現在の最優先）
2. **Site B** — 研究、孵化、育成、輸送
3. **Jurassic World** — 大規模観光リゾート
4. **Reconstruction** — 廃墟になったパークの修復・再建

## 検証状況

v0.7.4のソース更新、JavaScript構文、区画データ・既存キーの保持は確認済み。**ブラウザ上での研究→建設→恐竜導入→開園の通しテストとPages版クラウドセーブは未完了**。完了と誤認しないこと。

## リポジトリ運用

`gh-pages` が公開ゲーム。 `main` は旧HTMLゲーム＋Workers/D1バックエンドと資料。機能改修は開発ブランチで検証し、`gh-pages` の更新前にバックアップを作る。秘密情報、個人のセーブデータ、権利処理の不明な第三者画像はコミットしない。
