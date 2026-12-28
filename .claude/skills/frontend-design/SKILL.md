---
name: frontend-design
description: payment-check のフロントエンド(画面・コンポーネント・CSS)を新規作成・修正するときに必ず使う。DESIGN.md のデザインガイドラインと Design Tokens に従って実装し、完了後に実画面をレンダリングしてスクリーンショットで揃え方・余白・視覚的な階層・モバイル対応を確認し、問題を自動で直すまでの手順。「画面を作って」「UI を直して」「レイアウトが崩れている」「デザインを確認して」「スマホ対応」などの依頼や、payment-check/src 配下の .tsx / .css を編集する作業で使う。
---

# frontend-design

payment-check の画面を作る・直すときの手順。**実装の前に読み、実装の後に実画面で確認する**。この 2 つを省かない。

## 1. 実装の前に読む

1. `/DESIGN.md` を読む(全体。特に §4 間隔、§5 文字と階層、§6 コンポーネント、§8 レスポンシブ)。
2. `payment-check/design-tokens.json` で使える値を確認する。
3. `payment-check/src/app/globals.css` の共通クラス(`btn-primary` `btn-outline` `btn-sm` `btn-lg` `input` `input-sm` `input-lg` `label` `helper` `link` `icon-btn` `badge` `card` `th` `td` `num`)を確認し、**既存のクラスで作れないかを先に考える**。
4. 似た既存画面を 1 つ開いて、構成(見出し → ツールバー → カード)をそろえる。

## 2. 実装の決まり

- 間隔・サイズ・角丸・文字サイズ・太さ・影・色・ブレークポイントは**トークンにあるものだけ**。任意値 `[...]`、`style={{}}` の寸法、`leading-*` `tracking-*` は使わない。
- ブレークポイントは `md:`(672px)`lg:`(1056px)`xlg:` `max:` のみ。`sm:` `xl:` `2xl:` は存在しない。スマホ幅から書く。
- 操作対象の高さは 32 / 40 / 48px のどれか。スマホ主体の画面(ログイン、パスワード変更、店舗報告)は 48px(`btn-lg` `input-lg`)。
- 見出しは h1 `text-title font-semibold`、h2 `text-body-lg font-semibold`、h3 `text-body font-semibold`。
- 数値の列は `num`(右揃え・等幅数字)。表は `th` / `td`、カードに入れて `overflow-x-auto`。
- 色は役割で選ぶ(DESIGN.md §7)。新しい色相を足さない。
- トークンが足りないと感じたら、画面に値を書かず DESIGN.md §11 の手順でトークンを足す(まず既存の値で表せないか確認する)。

Tailwind はトークン外のクラスを生成しないので、間違ったクラスは**エラーにならずスタイルだけ消える**。必ず次の lint で確かめる。

## 3. 実装の後に確認する

`payment-check/` で実行する。

```bash
npm run lint:design
```

違反が 0 になるまで直す。次に実画面を確認する。

```bash
# 開発サーバーが動いていなければ起動する(自分で起動したものは最後に止める)
PORT=3100 npm run dev

# 別のシェルで
BASE_URL=http://localhost:3100 npm run check:visual -- --only <直した画面名>
```

- 画面名は `scripts/visual-check.mjs` の `PAGES`(login / change-password / store-report / dashboard / grid / grid-detail / import-mf / history / master-stores / master-users)。共通クラスやレイアウトを変えたときは `--only` を付けず全画面を確認する。
- 新しい画面を作ったら `PAGES` に追加してから実行する。
- `tailwind.config.ts` や `design-tokens.json` を変えたら開発サーバーを再起動する(古い設定のまま 500 エラーになる)。
- 開発サーバーの起動中に `next build` を実行しない(`.next` が上書きされて全画面が 500 になり、検出件数が偽になる)。ビルド確認はサーバーを止めてから行い、再開時は `.next` を消して起動し直す。
- Playwright が無い環境では `npm i -D playwright && npx playwright install chromium`。

出力は `payment-check/.design-check/` の `<画面>-<幅>.png`(375 / 768 / 1440px)と `report.json`。

## 4. スクリーンショットを見る

機械検出が 0 件でも終わりではない。**3 つの幅のスクリーンショットを必ず開いて**、次を確認する。

| 観点 | 確認すること |
| --- | --- |
| 揃え方 | 左端が一直線か。数値が右揃えか。同じ行の要素の上下中央が合っているか |
| 余白 | まとまりの内側 < 外側か。詰まりすぎ・空きすぎがないか |
| 視覚的な階層 | 最初に目が行く場所が正しいか。見出しの段階が正しいか |
| モバイル(375px) | 1 文字ずつの折り返し、見切れ、ページの横スクロール、押しにくい小さなボタンがないか |
| 状態 | 空の状態、長い文字、エラー表示で崩れないか |

## 5. 直して繰り返す

問題を見つけたら、ユーザーに確認を求めず直し、3 に戻る。**lint 0 件・機械検出 0 件・目視で問題なし**になったら完了。

最後に `npx tsc --noEmit -p .` を通し、報告には次を含める: 確認した画面と幅、検出件数、目視で見つけて直した点、確認できなかった点(あれば)。
