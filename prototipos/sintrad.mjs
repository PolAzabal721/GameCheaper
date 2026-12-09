import { chromium } from "playwright";
const b = await chromium.launch(); const out = new Set();
for (const u of ["https://pillaojuegos.com/vpn/", "https://pillaojuegos.com/antivirus/", "https://pillaojuegos.com/?tab=vpn", "https://pillaojuegos.com/"]) {
  const c = await b.newContext({ locale: "en-US", userAgent: "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36" }); const p = await c.newPage();
  await p.goto(u); await p.waitForTimeout(5000);
  await p.evaluate(() => { document.querySelectorAll('[data-tab],[role=tab],button').forEach((x) => { if (/VPN|Antivirus/i.test(x.textContent || "") && x.textContent.length < 30) x.click(); }); });
  await p.waitForTimeout(2500);
  const s = await p.evaluate(() => [...(window.PILLAO_SIN_TRAD || [])]); s.forEach((x) => out.add(x)); await c.close();
}
console.log(JSON.stringify([...out], null, 0)); await b.close();
