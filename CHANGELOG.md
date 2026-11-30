# Changelog

## Unreleased — development/fixed-park (2026-11-27 現在)

**最新実装は v0.7.1-map（ゲームロジックはv0.6-playtest）。** 詳細な実装・安全性・引継ぎ情報は [最新開発進捗](docs/PROJECT_PROGRESS_20261127.md) を参照。

### v0.7.1-map — 完成建物アイコンだけ表示／地図の大画面化（2026-11-30）
- 地図の固定施設アイコンは`stage===2`でのみ描画。建設前・整地中・工事中のアイコン表示とクリック対象化を禁止。
- 恐竜区画の予定種マーカーや道路・フェンスの点検マーカーは維持。未完成施設は建設・施設管理画面から選択可能。
- 左50%を縦長島マップ、右50%を施設詳細に変更。地図表示・編集操作は初期状態で折りたたむ。
- 既存セーブ・アイコン位置JSON・地図原データ・13画面・ゲームロジックは維持。
- 模擬DOMで未建設→整地→完成の表示切替、クリック判定、日数進行と旧セーブ復元を確認。
- 開発版・公開用`gh-pages/index.html`を同期。仕様：[MAP_COMPLETED_ICONS_V071.md](docs/MAP_COMPLETED_ICONS_V071.md)、テスト：[map_completed_icons_v071.test.mjs](tests/map_completed_icons_v071.test.mjs)。

### v0.7-ui-phase1 — 青いInGen管制室と全13画面
- ユーザー送付の13枚のブルーの管理システム画面を参考に、縦型左サイドメニュー、上部DAY/状態、下部運営指標、13画面の青い金属フレームを追加。
- 全画面に現在のローカルキャンペーンのデータを接続。既存の工事・研究・採用・発注・仮導入・試験開園・事故対応・デモバックアップを各画面から操作可能にした。
- 安全未認証の16区画と未実装の給水・車両移動・正式キャンペーンは、参考画像にある架空の数値で埋めず未実装と表示。
- 旧施設台帳・接続点検・道路ネットワークなど8画面の機能も内部に維持。元地図、セーブ、アイコン表示座標に変更なし。
- ブランチ`development/fixed-park`のゲーム本体と、`gh-pages/index.html`を同じバージョンに同期。
- [実装仕様](docs/CONSOLE_13_SCREENS_V07.md)、[テスト](tests/console_13_screens_v07.test.mjs)。実ブラウザ表示と性能負荷の完全検証は別途必要。
- **次：Phase 2 建設・施設・物流・電力の本格ゲームロジック接続**。

### v0.6-ui1 — InGen管制室風の画面全体UI更新
- ユーザー添付のスクリーンショットに基づき、タイトル・資金／日付／電力の表示、金属調タブ、表示対象ツール、島マップの枠、右側の詳細カードを変更。
- 使用頻度の低い補助柵・保留接続・ゲート案の表示切替を「詳細表示・検証」に集約。機能とチェックの初期値は保持。
- 施設と飼育区画を選択すると、分類・状態チップとアイコン・完成イメージ・建設／座標操作を表示する。
- ゲームのセーブ、建設、運用、アイコン位置、マップ原データはそのまま。
- `development/fixed-park/prototypes/fixed-park.html`と`gh-pages/index.html`を同版へ更新。オンラインアクセス成功は未確認。
- 仕様：[INGEN_CONSOLE_UI_V061.md](docs/INGEN_CONSOLE_UI_V061.md)。テスト：`tests/ui_ingen_console_v061.test.mjs`。

### v0.6-playtest — Chapter 1 統合試遊ループ（初期実装）
- 物流（発注、2日輸送、飼料／交換部品／建設資材）、職員4職種（採用・日給・修理）、研究（遺伝子・獣医療・耐候性）、恐竜の仮導入・健康・給餌、来園者・チケット収入、条件固定の嵐と内部妨害、応急対応を追加。
- 「運営・試遊」タブに6つの画面を追加。日数進行で在庫・飼育・研究・入園収入・維持費を一括更新。研究成果は健康回復とイベント損傷量に影響。
- 通常モードでは未閉鎖の16飼育区画への生体導入は不可。**明示的な仮飼育デモモード**でのみシミュレーション可能。元フェンス・ゲート座標と閉鎖認証は改変しない。
- **デモ用パークを準備**でDAY25からすぐ試せる。別キーへのセーブバックアップ／復元を追加。旧形式のキャンペーンセーブとアイコン位置設定は保持。
- 建設開始の2段階目から補給した資材を消費。建設初期段階と既存資金システムの互換を維持。
- 新機能の証跡：[`INTEGRATED_PLAYTEST_V06.md`](docs/INTEGRATED_PLAYTEST_V06.md)、[`integrated_playtest_v06.test.mjs`](tests/integrated_playtest_v06.test.mjs)。実ブラウザの全操作・FPS測定とNode一括検証はまだ未実施。
- **Site B、Jurassic World、Reconstructionの専用マップ／ゲーム本体は未完成**。今後の全工程：[MASTER_BUILD_PLAN_20261128.md](docs/MASTER_BUILD_PLAN_20261128.md)。

### v0.5a — 電力容量と日次経営会計
- 14施設の暫定消費電力と運用費・優先順位のプロファイルを追加。地熱発電所の試験運転ONで最大2,400kWを容量上割り当てる。
- 需要に対して供給できない施設は「電力不足・給電待機」。試験運転要求は残し、発電所復旧後に容量割当を再計算する。
- **経営・収支**タブを追加：翌日の予想収支、直近90日分の決算、運用・維持・本部管理費、DAY60までの開発支援$2,000/日を表示。観光売上は未実装のため$0。
- **管制**タブを試験配電モデルに更新。資金・運用・電力を既存の日数進行と連動し、旧v0.4.4セーブ形式を読み込める。
- 詳細：[ECONOMY_POWER_V05A.md](docs/ECONOMY_POWER_V05A.md)、テスト：`tests/economy_v05a.test.mjs`。出力JPG3枚とブラウザ確認ページは会話添付。
- 物理送電線、通信、物資輸送、フェンスやゲートの実運用はまだ実装していない。次：**v0.5b 物流・通信の基礎**。

### v0.4.8 — 開拓・建設と森林景観の連動
- 固定14施設の**地面だけ**を建設状態から再描画。未開拓→伐採・整地中→整地済み→建設中→完成後敷地を表現。
- 既存の2日整地・4日建設に同期。見た目だけを切り替える「開拓景観」チェックを追加し、資金・工事進捗・セーブ形式は変更しない。
- アイコンのみのマップと自由配置・独立JSON保存は維持。建物画像は詳細欄に残す。
- 14施設以外の16飼育区画は、物理閉鎖未確認のため区画全体の森林伐採をまだ行わない。
- 仕様書 `docs/LANDSCAPE_V048.md`、回帰テスト `tests/landscape_v048.test.mjs`。JPG3枚とHTMLは会話の添付で納品。
- **次のv0.5**：電力・通信・物流・財務。工事の見た目と経営状態を接続していく。

### v0.4.7f — 建物をマップから非表示・アイコン自由配置
- マップ上の施設画像を送付アイコン表示に一本化し、建物の完成イメージは詳細パネル専用とする。
- 施設14件・飼育区画16件のアイコン位置を左ドラッグ／X・Y入力で変更。施設の設置位置・区画ポリゴン・道路は変更しない。
- 配置専用localStorageを追加。変更した表示位置はブラウザ内に保存され、JSONの書出し・読込ができる。既存のゲーム進行セーブは影響なし。
- 回帰テストと仕様書：`tests/icon_placement_v047f.test.mjs`、`docs/ICON_PLACEMENT_V047F.md`。

### v0.4.7e — マップのアイコン統一・クリック詳細パネル
- ユーザー提供の施設・恐竜のアイコンを標準表示に統一。過去のアイコンへの切り替えボタン3つを削除。
- マップをクリックすると右側に大きなアイコン、施設の完成予想（仮ドット絵）、機能説明、建設・費用・前提条件、飼育種と閉鎖未確認状態を表示。
- 画像未提供のプロケラトサウルス／種未確認区画は代用画像を使用しない。保存互換性・元のトレースは維持。 [仕様](docs/ICON_DETAILS_V047E.md)。

### v0.4.7d — ユーザー提供画像27個を採用
- 恐竜12種類・施設14件・後日追加のラプトル隔離施設1件の画像を実際に切り出し、透過WebPアトラスを固定マップHTMLへ内蔵。
- 14施設と12飼育区画の表示へ反映。種類未確認3区画と画像のないプロケラトサウルスは既存マーカーを維持。スピノサウルスは素材のみ、まだ未割当。オレンジ色の隔離檻アイコンは保管のみで設置しない。
- 新旧表示切替を追加し、建設・セーブ・元地図の座標は変更しない。JPG全体・指定範囲拡大・比較3枚とHTMLギャラリー、素材ZIPを添付。
- 詳細：`docs/USER_SUPPLIED_ICONS_V047D.md`。

### v0.4.7c — 指定の東側飼育エリア表示・施設アイコン
- ユーザーが提供した512×548pxの飼育エリア画像を世界座標[379,134]〜[891,682]に概算対応させ、ワンボタンで表示。
- ファンサイト掲載の施設カテゴリーを参考に、14施設の独自ドット絵アイコンを実装。元画像を複製せず、旧建物スプライトにも切替可能。
- 全体図・指定範囲拡大・新旧比較のJPG3枚とHTMLギャラリーを会話添付。詳細：`docs/EAST_PADDOCK_ICONS_V047C.md`。

### v0.4.7b — 飼育エリア拡大・細線表示・映画参照の建物改良
- 16飼育区画から選択して自動拡大（最大10倍）、全体へ戻る操作。線幅25～100%調整とズーム連動の視覚的細線化。
- ビジターセンターの3円錐茅葺き屋根と曲面外壁、正面ゲートの木製大扉・門柱・炎の表現を強化。
- この節で次の要望としていた表示範囲プリセットと独自アイコンはv0.4.7cにて実装済み。

### v0.4.7 — 建物スプライト
- 固定14施設に建設段階別のドット絵、完成予想（表示専用）、旧版切替を追加。ゲーム状態・セーブの内容は変えない。

### v0.4.6 — 道路・フェンス・ゲートの装飾
- 管理道路29、ツアー道路5、主フェンス7、観察フェンス（灰＝白）10、ゲート21に高精細表示と旧版切替を追加。51道路接続候補は暫定表示、3接続は保留。

### v0.4.5 — 地形ドット絵
- 海岸・浅瀬・海・森林・山岳・河川の詳細描画。旧地形と比較可能。

### v0.4.4a — 元データを保持したマップ修正
- v0.4.3の道路6路線の補正をゲーム表示へ取り込み、元トレース17フェンス・34道路・21ゲートは保持。
- フェンス補助30件は未承認のまま、道路接続54候補のうち51表示・3保留。16区画の物理閉鎖は0件。ユーザーは配置の目視確認を了承。

### v0.4.4 — 固定区画と建設
- 手動v4.1の16飼育区画、建設・日数・資金・独立ローカルセーブを統合。
- **変更履歴上の補足**：この時点で予定地に含めたビジターセンター前ラプトル隔離檻は、その後ユーザー指示により**後日追加**へ変更し、現行v0.4.7bでは未配置。

### 検証の注意
- JavaScript構文とデータ整合、過去の簡易DOM/Canvas動作検査あり。
- **Node全テスト一括実行、実ブラウザ全操作・FPS測定、フェンス・ゲートの物理運用判定は未完了**。安全確定と混同しない。
- `main`・Workers/D1・クラウドセーブは変更対象外。

---

## Historical notes (pre-v0.4.4a)

- v0.4.4 (development/fixed-park): Imported 16 manually repaired paddock polygons and the separate visitor-center raptor holding pen; linked fixed-area construction stages, operations trial and isolated localStorage save/resume/reset. Original fences/roads/gates and main worker/D1 unchanged.
- Added a paddock review tab and safety guard so unconfirmed containment areas cannot enter operation; added smoke test and engineering notes.
- Private GitHub repository initialized.
- Added development roadmap and cloud architecture plan.

## v0.2.0 (local prototype; not yet deployed)
- Initial Isla Nublar construction prototype, seven film species, basic building and management.

- v0.4.4 (development/fixed-park): Imported 16 manually repaired paddock polygons and the separate visitor-center raptor holding pen; linked fixed-area construction stages, operations trial and isolated localStorage save/resume/reset. Original fences/roads/gates and main worker/D1 unchanged.
- Added a paddock review tab and safety guard so unconfirmed containment areas cannot enter operation; added smoke test and engineering notes.
- Private GitHub repository initialized.
- Added development roadmap and cloud architecture plan.

## v0.2.0 (local prototype; not yet deployed)
- Initial Isla Nublar construction prototype, seven film species, basic building and management.
