#!/usr/bin/env node
// Design Token lint: design-tokens.json に無い間隔・サイズ・角丸・フォントサイズ等の指定を検出する。
// Tailwind 側はトークン外のクラスを生成しない (= 無言でスタイルが消える) ため、必ずこの lint で検出する。
//
//   node scripts/check-design-tokens.mjs            # src/ 全体
//   node scripts/check-design-tokens.mjs a.tsx b.tsx # 指定ファイルのみ
//   node scripts/check-design-tokens.mjs --hook      # Claude Code の PostToolUse hook 用 (stdin の JSON からファイルを取る)
//
// 意図的な例外は、その行か直前の行に `design-lint-ignore: 理由` と書く。
import { readFileSync, readdirSync, statSync } from "node:fs";
import { dirname, extname, join, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, "..");
const tokens = JSON.parse(readFileSync(join(root, "design-tokens.json"), "utf8"));

const spacingKeys = new Set(Object.keys(tokens.spacing));
const sizeKeys = new Set([...spacingKeys, ...Object.keys(tokens.sizing)]);
const sizeKeywords = new Set(["auto", "full", "screen", "min", "max", "fit", "svh", "dvh", "lvh"]);
const containerKeys = new Set(Object.keys(tokens.container));
const fontSizeKeys = Object.keys(tokens.fontSize);
const radiusKeys = new Set(Object.keys(tokens.borderRadius));
const shadowKeys = new Set(Object.keys(tokens.boxShadow));
const weightKeys = new Set(Object.keys(tokens.fontWeight));
const screenKeys = new Set(Object.keys(tokens.screens));
const palettes = new Set(tokens.palettes);

const list = (set) => [...set].join(" / ");
const FRACTION = /^\d+\/\d+$/;
const TW_FONT_SIZES = /^(xs|sm|base|lg|xl|[2-9]xl)$/;
const TW_SCREENS = new Set(["sm", "md", "lg", "xl", "2xl"]);
const TW_WEIGHTS = /^(thin|extralight|light|normal|medium|semibold|bold|extrabold|black)$/;
const TW_PALETTES = new Set(
  "slate gray zinc neutral stone red orange amber yellow lime green emerald teal cyan sky blue indigo violet purple fuchsia pink rose".split(" ")
);

const SPACING_RE =
  /^(px|py|pt|pr|pb|pl|ps|pe|p|mx|my|mt|mr|mb|ml|ms|me|m|gap-x|gap-y|gap|space-x|space-y|inset-x|inset-y|inset|top|right|bottom|left|translate-x|translate-y|scroll-[mp][trblxy]?)-(.+)$/;
const SIZE_RE = /^(w|h|min-w|min-h|max-w|max-h|size|basis)-(.+)$/;
const RADIUS_RE = /^rounded(?:-(?:t|r|b|l|s|e|tl|tr|br|bl|ss|se|ee|es))?(?:-(.+))?$/;
const COLOR_RE =
  /^(?:bg|text|border|border-[trblxy]|ring|ring-offset|divide|outline|fill|stroke|from|via|to|decoration|accent|placeholder|caret|shadow)-([a-z]+)-(?:50|[1-9]00|950)(?:\/\d+)?$/;

/** 1 クラス (variant を外した後) を検査し、違反メッセージを返す */
function checkUtility(cls) {
  if (/^[a-z][a-z0-9-]*-\[.*\]$/.test(cls)) {
    return "任意値 [...] は禁止。design-tokens.json のトークンを使う";
  }
  let m;
  if ((m = SPACING_RE.exec(cls))) {
    const v = m[2];
    if (spacingKeys.has(v) || v === "auto" || v === "full" || FRACTION.test(v)) return null;
    return `間隔 "${v}" はトークン外。使えるのは ${list(spacingKeys)}`;
  }
  if ((m = SIZE_RE.exec(cls))) {
    const v = m[2];
    if (sizeKeys.has(v) || sizeKeywords.has(v) || FRACTION.test(v)) return null;
    if (m[1] === "max-w" && (containerKeys.has(v) || v === "none")) return null;
    return `サイズ "${v}" はトークン外。使えるのは ${list(sizeKeys)}${
      m[1] === "max-w" ? ` / ${list(containerKeys)}` : ""
    }`;
  }
  if ((m = /^text-(.+)$/.exec(cls)) && TW_FONT_SIZES.test(m[1])) {
    return `フォントサイズ "text-${m[1]}" は禁止。使えるのは ${fontSizeKeys.map((k) => "text-" + k).join(" / ")}`;
  }
  if ((m = RADIUS_RE.exec(cls))) {
    const v = m[1] ?? "(無指定)";
    if (radiusKeys.has(v)) return null;
    return `角丸 "${v}" はトークン外。使えるのは ${[...radiusKeys].map((k) => "rounded-" + k).join(" / ")}`;
  }
  if ((m = /^shadow(?:-(.+))?$/.exec(cls))) {
    const v = m[1] ?? "(無指定)";
    if (shadowKeys.has(v) || COLOR_RE.test(cls)) return null;
    return `影 "${v}" はトークン外。使えるのは ${[...shadowKeys].map((k) => "shadow-" + k).join(" / ")}`;
  }
  if ((m = /^font-(.+)$/.exec(cls)) && TW_WEIGHTS.test(m[1]) && !weightKeys.has(m[1])) {
    return `フォントウェイト "${m[1]}" はトークン外。使えるのは ${[...weightKeys].map((k) => "font-" + k).join(" / ")}`;
  }
  if (/^(leading|tracking)-/.test(cls)) {
    return "行間・字間の個別指定は禁止 (行間は text-* トークンに含まれる)";
  }
  if ((m = COLOR_RE.exec(cls)) && TW_PALETTES.has(m[1]) && !palettes.has(m[1])) {
    return `色 "${m[1]}" はパレット外。使えるのは ${list(palettes)} (役割は DESIGN.md §7)`;
  }
  return null;
}

function checkWord(word) {
  // "md:hover:bg-neutral-100" → variants=[md, hover], cls=bg-neutral-100
  const parts = word.split(":");
  if (parts.some((p) => p === "")) return null;
  const cls = parts.pop().replace(/^[!-]+/, "");
  for (const v of parts) {
    if (TW_SCREENS.has(v) && !screenKeys.has(v)) {
      return `ブレークポイント "${v}:" は存在しない。使えるのは ${[...screenKeys].map((k) => k + ":").join(" / ")}`;
    }
  }
  return checkUtility(cls);
}

function checkFile(file) {
  const ext = extname(file);
  const lines = readFileSync(file, "utf8").split("\n");
  const out = [];
  lines.forEach((line, i) => {
    const ignored =
      line.includes("design-lint-ignore") || (lines[i - 1] ?? "").includes("design-lint-ignore");
    if (ignored) return;
    const report = (what, msg) => out.push({ file, line: i + 1, what, msg });

    if (ext === ".tsx" && /\bstyle=\{\{/.test(line)) {
      report("style={{…}}", "インラインスタイルは禁止。トークンのクラスを使う");
    }
    if (ext === ".css") {
      const decl = /^\s*[a-z-]+\s*:\s*[^;]*\b\d*\.?\d+(px|rem|em)\b/.exec(line);
      if (decl && !line.includes("@apply")) {
        report(line.trim(), "CSS に生の寸法を書かない。@apply でトークンのクラスを使う");
      }
    }
    for (const word of line.split(/[\s"'`${}(),;<>=?]+/)) {
      if (!word || !/^[a-z!-]/.test(word)) continue;
      const msg = checkWord(word);
      if (msg) report(word, msg);
    }
  });
  return out;
}

function walk(dir) {
  const files = [];
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) files.push(...walk(p));
    else if ([".tsx", ".ts", ".css"].includes(extname(p))) files.push(p);
  }
  return files;
}

const isTarget = (file) =>
  resolve(file).startsWith(join(root, "src") + sep) &&
  [".tsx", ".ts", ".css"].includes(extname(file));

const args = process.argv.slice(2);
const hookMode = args.includes("--hook");
let files;
if (hookMode) {
  let payload = {};
  try {
    payload = JSON.parse(readFileSync(0, "utf8") || "{}");
  } catch {
    process.exit(0);
  }
  const f = payload?.tool_input?.file_path ?? payload?.tool_response?.filePath;
  files = f && isTarget(f) ? [resolve(f)] : [];
} else {
  const given = args.filter((a) => !a.startsWith("--"));
  files = given.length ? given.map((f) => resolve(f)).filter(isTarget) : walk(join(root, "src"));
}

const violations = files.flatMap(checkFile);
if (violations.length === 0) {
  if (!hookMode) console.log(`design tokens OK (${files.length} files)`);
  process.exit(0);
}

const log = hookMode ? console.error : console.log;
log(`Design Token 違反 ${violations.length} 件 (ルール: DESIGN.md / 値: payment-check/design-tokens.json)`);
for (const v of violations) {
  log(`  ${relative(root, v.file)}:${v.line}  ${v.what} — ${v.msg}`);
}
// exit 2: Claude Code の hook では stderr が Claude に返り、その場で修正を促す
process.exit(hookMode ? 2 : 1);
