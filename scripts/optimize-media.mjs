// 生成 WebP 缩略图 / 大图，并把尺寸写回 dist/works.js（可重复运行）
// 用法：.tools/node/bin/node scripts/optimize-media.mjs
import { createRequire } from "node:module";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const require = createRequire(path.join(root, ".tools/package.json"));
const sharp = require("sharp");

const dist = path.join(root, "dist");
const outDir = path.join(dist, "media/web");
fs.mkdirSync(outDir, { recursive: true });

const ctx = { window: {} };
vm.runInNewContext(fs.readFileSync(path.join(dist, "works.js"), "utf8"), ctx);
const works = ctx.window.portfolioWorks;

async function variant(src, name, longSide, quality) {
  const file = `media/web/${name}.webp`;
  const info = await sharp(path.join(dist, src))
    .rotate()
    .resize({ width: longSide, height: longSide, fit: "inside", withoutEnlargement: true })
    .webp({ quality, effort: 6 })
    .toFile(path.join(dist, file));
  return { file, width: info.width, height: info.height };
}

for (const work of works.photo) {
  const base = path.basename(work.asset, path.extname(work.asset));
  const thumb = await variant(work.asset, `${base}-720`, 720, 72);
  const full = await variant(work.asset, `${base}-2000`, 2000, 82);
  Object.assign(work, { thumb: thumb.file, full: full.file, w: full.width, h: full.height, tw: thumb.width, th: thumb.height });
}

for (const work of works.video) {
  const base = path.basename(work.poster, path.extname(work.poster));
  const p = await variant(work.poster, `${base}-960`, 960, 75);
  Object.assign(work, { posterWeb: p.file, pw: p.width, ph: p.height });
}

// AI 工作台截图：卡片预览图 + 全屏大图
const aiSources = [
  ["media/ai-football-1.png", "ai-football-1"],
  ["media/ai-football-2.jpg", "ai-football-2"],
  ["media/ai-offerpilot-1.png", "ai-offerpilot-1"]
];
for (const [src, name] of aiSources) {
  if (!fs.existsSync(path.join(dist, src))) continue;
  const thumb = await variant(src, `${name}-1160`, 1160, 82);
  const full = await variant(src, `${name}-2000`, 2000, 88);
  console.log(name, { thumb, full });
}

fs.writeFileSync(path.join(dist, "works.js"), "window.portfolioWorks = " + JSON.stringify(works, null, 2) + ";\n");

const total = fs.readdirSync(outDir).reduce((s, f) => s + fs.statSync(path.join(outDir, f)).size, 0);
console.log(`done: ${fs.readdirSync(outDir).length} files, ${(total / 1024 / 1024).toFixed(1)} MB`);
