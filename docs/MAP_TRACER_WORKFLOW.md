# Isla Nublar 手動トレース編集ワークフロー
更新: 2026-11-26 JST

## 目的
元の Jurassic Field Guide 地図を下敷きに、ユーザー自身が道路・フェンスの正確な折れ線とゲートの位置を入力する。これまでの自動・手動推測によるグレー線の混同を避ける。

## 現時点
独立したローカルHTML編集ツール「InGen Map Tracer」を別途配布済み。ブラウザの1画面で編集でき、画像はユーザー提供スクリーンショットを同梱した個人用版。作業はブラウザ内のローカル保存のみ。本番サイトとD1は変更しない。編集成果はユーザーがJSON出力してChatGPTへ渡す。

## トレース分類とJSONのtype
- `road_dirt_brown`: 茶色の未舗装管理道路
- `road_dirt_gray`: 灰色の未舗装・作業道路
- `tour_route`: 見学ツアールート
- `fence_outer_blue`: 青い主区画フェンス
- `fence_inner_gray`: 灰色の区分フェンス
- `gate`: ゲート（点、少なくとも1座標）

灰色の線を一括してフェンスとしない。迷う部分は一旦別の線として描き、名前に「要確認」を付けておく。用途が確定したら選択モードで線種を変更できる。

## 操作
- 「線を描く」を選択し、地図の点を順に左クリック。Enterで確定。多角形を閉じるには3点以上を置いて「多角形を閉じる」。
- 右ドラッグでパン、ホイールでズーム、全体表示でリセット。
- 「選択・頂点編集」で既存の線を選び、頂点をドラッグ。Alt+クリックで線の途中に頂点を挿入。
- Ctrl+Zで操作を戻し、Ctrl+Yでやり直す。
- 「座標JSONを保存」で `isla_nublar_traced_paths.json` をダウンロードし、会話に添付。画像プレビューPNGも出力可能。
- 同じブラウザでは自動保存されるが、履歴消去・別PCへの移行に備えてJSONの保存は必須。

## 出力フォーマット
```json
{
 "schema":"ingen-map-trace/v1",
 "reference":{"url":"https://lucca2951.wixsite.com/jurassic-field-guide/jurassic-park","width":938,"height":952},
 "coordinateSystem":"image-pixels (origin top-left)",
 "segments":[{"id":"tr-0001","type":"fence_outer_blue","points":[{"x":530.1,"y":320.7},{"x":556.2,"y":333.8}],"name":"T-REX区画南側","closed":false}]
}
```

## 次の実装ステップ
受領したJSONを検証し、参照地図と重ねて線の分類・接続点を確認する。誤差調整後に `data/field_guide_1993.json` の元の仮トレースを置き換える。道路グラフとフェンスの線分IDを作成し、建設・運行・電力・修理を設計する。原地図はファン制作資料であり、公式確定配置と区別する。
