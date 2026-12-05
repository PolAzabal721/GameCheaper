// Graba la capa de subtítulos, precio y cierre (index.html?capa=1) en PNG con transparencia, a 30 fps.
import { chromium } from "playwright";
import { mkdirSync } from "fs";
const FPS = 30; mkdirSync("capa", { recursive: true });
const b = await chromium.launch({ args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
const p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
await p.goto("http://localhost:8744/index.html?grabar=1&capa=1");
await p.waitForFunction(() => window.render && window.DUR && document.fonts.status == "loaded", null, { timeout: 60000 });
await p.waitForTimeout(2000);
const DUR = await p.evaluate(() => window.DUR); console.log("duración", DUR);
for (let i = 0; i < Math.round(DUR * FPS); i++) {
  await p.evaluate((t) => { window.render(t); return new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))); }, i / FPS);
  await p.screenshot({ path: "capa/c" + String(i).padStart(5, "0") + ".png", type: "png", omitBackground: true });
  if (i % 300 == 0) console.log("fotograma", i);
}
await b.close();
