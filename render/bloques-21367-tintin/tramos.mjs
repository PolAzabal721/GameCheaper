// Con la voz ya grabada (voz.json), saca cuándo empieza cada frase y cuánto dura el vídeo → tramos.json (lo lee escena3d.py)
import { chromium } from "playwright";
import { writeFileSync } from "fs";
const b = await chromium.launch(); const p = await b.newPage();
await p.goto("http://localhost:8744/index.html?grabar=1&capa=1");
await p.waitForFunction(() => window.TRAMOS && window.DUR, null, { timeout: 60000 });
const t = await p.evaluate(() => ({ t0: TRAMOS.map((e) => e.t0), dur: DUR }));
await b.close();
writeFileSync("tramos.json", JSON.stringify(t)); console.log(t);
