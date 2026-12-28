# tori

2 つのアプリが入っている。

- `payment-check/` — 入金確認システム(Next.js 14 App Router + TypeScript + Tailwind 3)。現在の開発対象
- `tsundokudo/` — 読書記録アプリ(Expo / React Native)

## フロントエンド作業の決まり(payment-check)

画面・コンポーネント・CSS を新規作成または修正するときは、毎回この順で行う。

1. **先に読む**: `/DESIGN.md` と `payment-check/design-tokens.json`。手順は Skill `frontend-design`。
2. **トークンだけで実装する**: 間隔・角丸・文字サイズ・コンポーネントのサイズ・色を勝手に決めない。任意値 `[...]` と `style={{}}` の寸法は禁止。
3. **完了後に実画面で確認する**: `npm run lint:design` → 開発サーバー起動 → `npm run check:visual` → スクリーンショット(375 / 768 / 1440px)を開いて、揃え方・余白・視覚的な階層・モバイル対応を確認する。
4. **問題は確認を求めず直す**: lint 0 件・機械検出 0 件・目視で問題なしになるまで繰り返す。

`payment-check/src` を編集すると、フックがトークン lint を自動で実行する(`.claude/settings.json`)。

tsundokudo は DESIGN.md の対象外。payment-check のトークンを持ち込まない。

## コマンド(payment-check/ で実行)

```bash
npm run dev            # 開発サーバー
npm run lint:design    # Design Token lint
npm run check:visual   # スクリーンショット + 実測(要: 開発サーバー、Playwright)
npx tsc --noEmit -p .  # 型チェック
```
