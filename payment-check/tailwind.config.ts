import type { Config } from "tailwindcss";
import tokens from "./design-tokens.json";

// 寸法系のスケールは extend ではなく「上書き」する。
// design-tokens.json に無い値のクラス (p-5, text-lg, rounded-xl など) はそもそも生成されない。
// ルールと根拠は /DESIGN.md、検出は scripts/check-design-tokens.mjs。
const fontSize = Object.fromEntries(
  Object.entries(tokens.fontSize).map(([name, [size, lineHeight]]) => [
    name,
    [size, { lineHeight }] as [string, { lineHeight: string }],
  ])
);

const sizing = { ...tokens.spacing, ...tokens.sizing };

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    screens: tokens.screens,
    spacing: tokens.spacing,
    fontSize,
    fontWeight: tokens.fontWeight,
    borderRadius: tokens.borderRadius,
    boxShadow: tokens.boxShadow,
    maxWidth: {
      none: "none",
      full: "100%",
      ...tokens.sizing,
      ...tokens.container,
    },
    extend: {
      width: sizing,
      height: sizing,
      minWidth: sizing,
      minHeight: sizing,
      maxHeight: sizing,
    },
  },
  plugins: [],
};

export default config;
