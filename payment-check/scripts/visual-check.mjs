#!/usr/bin/env node
// ビジュアルチェック: 主要画面を 3 つの画面幅でレンダリングし、スクリーンショットを保存しつつ
// 「トークン外の実測値」「横スクロール」「小さすぎる操作対象」「左端の不揃い」を機械的に検出する。
// 使い方は /DESIGN.md の「ビジュアルチェック手順」を参照。
//
//   npm run dev            # 別プロセスで起動しておく
//   npm run check:visual   # BASE_URL=http://localhost:3000 が既定
//
// オプション: --out <dir>  --only <name,name>  --no-fail (違反があっても exit 0)
import { createRequire } from "node:module";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, "..");
const tokens = JSON.parse(readFileSync(join(root, "design-tokens.json"), "utf8"));

const args = process.argv.slice(2);
const arg = (name, fallback) => {
  const i = args.indexOf(name);
  return i >= 0 ? args[i + 1] : fallback;
};
const BASE_URL = process.env.BASE_URL ?? "http://localhost:3000";
const OUT = resolve(root, arg("--out", ".design-check"));
const ONLY = arg("--only", "")?.split(",").filter(Boolean) ?? [];
const NO_FAIL = args.includes("--no-fail");

let chromium;
try {
  ({ chromium } = createRequire(import.meta.url)("playwright"));
} catch {
  console.error(
    "playwright が見つかりません。`npm i -D playwright && npx playwright install chromium` を実行してください。"
  );
  process.exit(2);
}

const toPx = (v) =>
  v.endsWith("rem") ? parseFloat(v) * 16 : v === "9999px" ? 9999 : parseFloat(v);
const allowed = {
  fontSize: Object.values(tokens.fontSize).map(([size]) => toPx(size)),
  spacing: Object.values(tokens.spacing).map(toPx),
  radius: Object.values(tokens.borderRadius).map(toPx),
  controlHeight: Object.values(tokens.controlHeight).map(toPx),
};

// 幅は DESIGN.md のブレークポイント (md=672 / lg=1056) の各帯を 1 つずつ踏む
const VIEWPORTS = [
  { name: "mobile", width: 375, height: 812 },
  { name: "tablet", width: 768, height: 1024 },
  { name: "desktop", width: 1440, height: 900 },
];

const HQ = { email: "hq@example.test", password: "demo1234" };
const STAFF = { email: "store-st001@example.test", password: "demo1234" };
const FIRST = { email: "first-login@example.test", password: "demo1234" };

// touch: スマホが主利用の画面。操作対象 44px 以上を要求する
const PAGES = [
  { name: "login", path: "/login", user: null, touch: true },
  { name: "change-password", path: "/change-password", user: FIRST, touch: true },
  { name: "store-report", path: "/store", user: STAFF, touch: true },
  { name: "dashboard", path: "/dashboard", user: HQ },
  { name: "grid", path: "/grid?month=2026-04", user: HQ },
  {
    name: "grid-detail",
    path: "/grid?month=2026-04",
    user: HQ,
    // 行クリックで詳細シートを開いた状態
    prepare: async (page) => {
      await page.locator("tbody tr.cursor-pointer").first().click();
      await page.getByText("本部レビュー", { exact: true }).waitFor();
    },
  },
  { name: "import-mf", path: "/import/mf", user: HQ },
  { name: "history", path: "/history", user: HQ },
  { name: "master-stores", path: "/master/stores", user: HQ },
  { name: "master-users", path: "/master/users", user: HQ },
];

/** ページ内で実行する計測。トークン外の値と配置の問題を集める */
function measure({ allowed, touch, viewportWidth }) {
  const near = (list, v) => list.some((a) => Math.abs(a - v) < 0.51);
  const issues = [];
  const seen = new Set();
  const describe = (el) => {
    const cls = (el.getAttribute("class") ?? "").trim().split(/\s+/).slice(0, 6).join(".");
    const text = (el.textContent ?? "").trim().replace(/\s+/g, " ").slice(0, 24);
    return `${el.tagName.toLowerCase()}${cls ? "." + cls : ""}${text ? ` "${text}"` : ""}`;
  };
  const add = (rule, el, detail) => {
    const key = `${rule}|${detail}|${describe(el)}`;
    if (seen.has(key)) return;
    seen.add(key);
    issues.push({ rule, detail, el: describe(el) });
  };

  const visible = (el) => {
    const r = el.getBoundingClientRect();
    if (r.width === 0 || r.height === 0) return false;
    const s = getComputedStyle(el);
    return s.visibility !== "hidden" && s.display !== "none";
  };

  for (const el of document.body.querySelectorAll("*")) {
    if (!visible(el)) continue;
    // Next.js の開発用オーバーレイなど、アプリ外の要素は対象外
    if (el.closest("nextjs-portal, [data-nextjs-toast], script, style")) continue;
    const s = getComputedStyle(el);
    const tag = el.tagName.toLowerCase();

    const hasOwnText = [...el.childNodes].some(
      (n) => n.nodeType === 3 && n.textContent.trim() !== ""
    );
    if (hasOwnText || ["input", "select", "textarea", "button"].includes(tag)) {
      const fs = parseFloat(s.fontSize);
      if (!near(allowed.fontSize, fs)) add("font-size", el, `${fs}px`);
    }

    // チェックボックス等はブラウザ既定の描画なので余白・角丸の検査から外す
    const native = tag === "input" && ["checkbox", "radio", "file"].includes(el.type);
    if (!native) {
      for (const prop of ["paddingTop", "paddingRight", "paddingBottom", "paddingLeft", "rowGap", "columnGap"]) {
        const v = parseFloat(s[prop]);
        if (Number.isFinite(v) && v !== 0 && !near(allowed.spacing, v)) {
          add("spacing", el, `${prop}=${v}px`);
        }
      }
      for (const prop of ["borderTopLeftRadius", "borderTopRightRadius", "borderBottomRightRadius", "borderBottomLeftRadius"]) {
        const raw = s[prop];
        if (raw.includes("%")) continue;
        const v = parseFloat(raw);
        if (Number.isFinite(v) && v !== 0 && v < 1000 && !near(allowed.radius, v)) {
          add("radius", el, `${v}px`);
        }
      }
    }

    // 操作対象の高さ: トークンの control 高さ以外は不可 (textarea と一覧行内リンクは除く)
    const isControl =
      tag === "button" || tag === "select" || (tag === "input" && !native) ||
      (tag === "a" && /(^|\s)(btn|link)/.test(el.className));
    if (isControl) {
      const h = Math.round(el.getBoundingClientRect().height);
      // テキストリンク (.link) とバッジ内の小さな × は高さ規則の対象外。ただしタッチ画面の 44px は全員に適用
      const free = el.classList.contains("link") || el.closest(".badge");
      if (!free && !allowed.controlHeight.includes(h)) add("control-height", el, `${h}px`);
      if (touch && viewportWidth < 672 && h < 44) add("touch-target", el, `${h}px < 44px`);
    }
  }

  const doc = document.documentElement;
  if (doc.scrollWidth > doc.clientWidth + 1) {
    issues.push({
      rule: "horizontal-overflow",
      detail: `ページ幅 ${doc.scrollWidth}px > 画面幅 ${doc.clientWidth}px`,
      el: "html",
    });
  }

  // 左端の揃い: main 直下のブロックは同じ左端から始まる
  const main = document.querySelector("main");
  if (main) {
    const lefts = new Map();
    const container = main.children.length === 1 ? main.children[0] : main;
    for (const child of container.children) {
      if (!visible(child) || getComputedStyle(child).position === "fixed") continue;
      const x = Math.round(child.getBoundingClientRect().left);
      lefts.set(x, (lefts.get(x) ?? 0) + 1);
    }
    if (lefts.size > 1 && getComputedStyle(container).alignItems !== "center") {
      issues.push({
        rule: "left-edge",
        detail: `main 直下の左端が不揃い: ${[...lefts.keys()].join("px, ")}px`,
        el: "main",
      });
    }
  }
  return issues;
}

async function login(context, user) {
  const res = await context.request.post(`${BASE_URL}/api/auth/login`, {
    data: { email: user.email, password: user.password, remember: false },
  });
  if (!res.ok()) throw new Error(`ログイン失敗: ${user.email} (${res.status()})`);
}

const browser = await chromium.launch();
const report = [];
mkdirSync(OUT, { recursive: true });

try {
  for (const vp of VIEWPORTS) {
    for (const pageDef of PAGES) {
      if (ONLY.length && !ONLY.includes(pageDef.name)) continue;
      const context = await browser.newContext({
        viewport: { width: vp.width, height: vp.height },
        deviceScaleFactor: Number(process.env.SCALE ?? 1),
        locale: "ja-JP",
      });
      try {
        if (pageDef.user) await login(context, pageDef.user);
        const page = await context.newPage();
        await page.goto(BASE_URL + pageDef.path, { waitUntil: "networkidle" });
        if (pageDef.prepare) await pageDef.prepare(page);
        const file = join(OUT, `${pageDef.name}-${vp.name}.png`);
        await page.screenshot({ path: file, fullPage: true });
        const issues = await page.evaluate(measure, {
          allowed,
          touch: !!pageDef.touch,
          viewportWidth: vp.width,
        });
        report.push({ page: pageDef.name, viewport: vp.name, width: vp.width, file, issues });
      } catch (e) {
        report.push({
          page: pageDef.name,
          viewport: vp.name,
          width: vp.width,
          issues: [{ rule: "render-error", detail: String(e.message ?? e), el: "-" }],
        });
      } finally {
        await context.close();
      }
    }
  }
} finally {
  await browser.close();
}

writeFileSync(join(OUT, "report.json"), JSON.stringify(report, null, 2));

let total = 0;
for (const r of report) {
  if (r.issues.length === 0) continue;
  total += r.issues.length;
  console.log(`\n■ ${r.page} @ ${r.viewport} (${r.width}px) — ${r.issues.length} 件`);
  for (const i of r.issues.slice(0, 8)) console.log(`  [${i.rule}] ${i.detail}  ← ${i.el}`);
  if (r.issues.length > 8) console.log(`  … 他 ${r.issues.length - 8} 件 (report.json 参照)`);
}
console.log(
  `\n${report.length} 画面を撮影 → ${OUT}\n機械検出: ${total} 件` +
    (total === 0 ? "。次はスクリーンショットを目視で確認すること (DESIGN.md §9)。" : "")
);
process.exit(total > 0 && !NO_FAIL ? 1 : 0);
