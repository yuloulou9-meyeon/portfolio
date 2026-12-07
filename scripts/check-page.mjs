// 本地截图 + 交互冒烟测试：.tools/node/bin/node scripts/check-page.mjs <outDir>
import { createRequire } from "node:module";
import path from "node:path";
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const require = createRequire(path.join(root, ".tools/package.json"));
const puppeteer = require("puppeteer-core");
const out = process.argv[2];
const url = "http://localhost:8765/portfolio-dark.html";

const browser = await puppeteer.launch({ executablePath: "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", headless: "new" });
const errors = [];
for (const [name, viewport] of [["desktop", { width: 1440, height: 900 }], ["mobile", { width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true }]]) {
  const page = await browser.newPage();
  page.on("pageerror", e => errors.push(`${name} pageerror: ${e.message}`));
  page.on("console", m => { if (m.type() === "error") errors.push(`${name} console: ${m.text()}`); });
  page.on("requestfailed", r => errors.push(`${name} failed: ${r.url()}`));
  await page.setViewport(viewport);
  await page.goto(url, { waitUntil: "networkidle0" });
  const sectionOrder = await page.$$eval("main .block", bs => bs.map(b => b.id));
  await page.screenshot({ path: `${out}/${name}-v2-top.png` });

  // 滚动到 AI + 联系区域，确保懒加载图片解码完成再截图
  await page.evaluate(() => document.querySelector("#ai").scrollIntoView());
  await new Promise(r => setTimeout(r, 900));
  await page.screenshot({ path: `${out}/${name}-v2-ai.png` });

  // 切换 Football AI Analyst 到第 2 张（球场核实）
  await page.click('[data-ai-tab="1"]');
  await new Promise(r => setTimeout(r, 500));
  await page.screenshot({ path: `${out}/${name}-v2-ai-tab2.png` });

  // 点击打开 AI 工作台全屏灯箱
  await page.click('#ai-gallery-football a:not([hidden])');
  await page.waitForSelector(".pswp--open", { timeout: 5000 });
  await new Promise(r => setTimeout(r, 600));
  await page.screenshot({ path: `${out}/${name}-v2-ai-lightbox.png` });
  await page.keyboard.press("Escape");
  await new Promise(r => setTimeout(r, 400));

  // 滚到底部联系方式截图
  await page.evaluate(() => document.querySelector("#contact").scrollIntoView());
  await new Promise(r => setTimeout(r, 300));
  await page.screenshot({ path: `${out}/${name}-v2-contact.png` });
  const contacts = await page.$$eval(".contact-list dd", dds => dds.map(d => d.innerText.trim()));

  console.log(name, { sectionOrder, contacts });
  await page.close();
}
await browser.close();
console.log(errors.length ? errors.join("\n") : "no errors");
