# GitHub Pages 公開準備（2026-11-28 JST）

## 準備済み
- 公開専用ブランチ `gh-pages` を追加済み。**リポジトリ全体ではなく、`index.html`と空の`.nojekyll`だけ**をブランチ先端のGitツリーに保存。
- `index.html` は `development/fixed-park/prototypes/fixed-park.html` の**v0.6-playtest**と一致。画像アトラス・JavaScript・CSSはHTML内に含まれ、外部の静的画像ファイルは要求しない。
- `main`・`development/fixed-park`・本番Workers/D1・既存セーブを変更せず、公開URLの有効化はまだ実施していない。

## 確認した制限
- リポジトリ `sora1189/jurassic-park-management-fanmade` は現在 **Private**。
- GitHub FreeでGitHub Pagesを使用するには**Publicリポジトリ**が必要。GitHub Pro等ではPrivateリポジトリもPages公開できるが、**公開されるWebサイト自体は通常一般にアクセス可能**。
- 連携済みGitHub操作には**Pagesの設定変更・リポジトリの可視性変更・新規リポジトリ作成**機能が含まれていないため、公開元の選択と有効化はアカウント所有者による操作が必要。
- **既存開発リポジトリ全体をPublicにすることは推奨しない**（すべての履歴とコードが公開される）。GitHub Freeなら、`index.html`だけの別のPublicリポジトリを作る方が安全。

## GitHub Proなどで今のPrivateリポジトリから公開する場合
1. `https://github.com/sora1189/jurassic-park-management-fanmade/settings/pages` を開く。
2. **Build and deployment → Source → Deploy from a branch** を選択。
3. **Branch = gh-pages、Folder = /(root)** を選んで **Save**。
4. 公開できたら GitHub の Pages設定に `Visit site` が表示される。標準URLの想定は `https://sora1189.github.io/jurassic-park-management-fanmade/`。実際の公開成功を確認するまで「稼働中」とは書かない。
5. HTTPSが有効になっているか、スマートフォン・PCで読込・アイコン・セーブを確認する。

## GitHub Freeで公開する場合
1. **新しいPublicリポジトリ**を作成（例：`jurassic-park-playtest-pages`）。
2. `gh-pages/index.html` と `.nojekyll` の**2ファイルだけ**を新リポジトリのルートへアップロード。元のプライベートリポジトリやWorkers/D1のデータはコピーしない。
3. 新リポジトリの Settings → Pages から **Deploy from a branch → main / (root)** で公開。
4. URLは `https://sora1189.github.io/jurassic-park-playtest-pages/` の形式（新リポジトリ名次第）。正式なURLはPagesの設定画面で確認。

## セーブと公開素材の注意
- 公開版は**ブラウザのlocalStorageで保存**。現在のアカウント・パスワード・Cloudflare D1によるユーザー別クラウドセーブ機能は組み込まれていない。端末やブラウザが違うと進捗を自動共有しない。
- 公開ページのソース（HTML、画像アトラス、恐竜アイコン）はアクセスした人が保存できる。ゲームは**非公式ファン作品**で、権利者の許可を得た公式配布物ではないことを明示し、第三者素材の公開許諾を確認する。
- `gh-pages` ブランチは今回手動で生成したスナップショット。後続の`development/fixed-park`更新は**自動反映されない**。新バージョンを公開するには再同期が必要。
- Pagesは静的ホスティングで、GitHub Pages自体に独立のアカウント／DBサーバー処理はない。

## 現時点の結果
`gh-pages` に `index.html`（v0.6-playtest）と `.nojekyll`が存在することとJavaScript構文を確認した。**Pages設定は未有効化、外部URLの公開成功は未確認**。

GitHub公式ドキュメント：
- https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site
- https://docs.github.com/en/pages/getting-started-with-github-pages/creating-a-github-pages-site
