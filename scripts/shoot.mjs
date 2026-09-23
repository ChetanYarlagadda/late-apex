// Screenshot pages of the running app for visual verification.
// usage: node scripts/shoot.mjs <baseUrl> <outDir> [path ...]
import { chromium } from "playwright"; // npm i -D playwright && npx playwright install chromium
const [base, out, ...paths] = process.argv.slice(2);
const browser = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
const page = await browser.newPage({ viewport: { width: 1400, height: 900 }, deviceScaleFactor: 1 });
const errors = [];
page.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));
page.on("console", (m) => { if (m.type() === "error") errors.push(`console: ${m.text().slice(0, 300)}`); });
for (const p of paths) {
  const name = p.replace(/[^a-z0-9]+/gi, "_").replace(/^_+|_+$/g, "") || "home";
  await page.goto(base + p, { waitUntil: "load", timeout: 60000 });
  await page.waitForTimeout(2500);
  await page.screenshot({ path: `${out}/${name}.png`, fullPage: false, timeout: 120000 });
  if (process.env.FULL) await page.screenshot({ path: `${out}/${name}_full.png`, fullPage: true, timeout: 120000 });
  console.log("shot", p);
}
console.log(errors.length ? errors.join("\n") : "no page errors");
await browser.close();
