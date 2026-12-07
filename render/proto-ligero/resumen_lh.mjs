import { readFileSync, existsSync } from "node:fs";
const med = (a) => { const s = a.filter((x) => x != null).sort((x, y) => x - y); return s[Math.floor(s.length / 2)]; };
for (const v of ["A", "B"]) {
  const rs = [1, 2, 3].map((i) => `lh-${v}-${i}.json`).filter(existsSync).map((f) => JSON.parse(readFileSync(f, "utf8")));
  if (!rs.length) { console.log(v, "sin datos"); continue; }
  const au = (k) => med(rs.map((r) => r.audits[k]?.numericValue));
  const peso = med(rs.map((r) => r.audits["total-byte-weight"]?.numericValue));
  const items = rs[0].audits["network-requests"]?.details?.items || [];
  const prec = items.filter((x) => /precios/.test(x.url)).map((x) => `${x.url.split("/").pop()} ${(x.transferSize / 1024).toFixed(0)} KB`).join(", ");
  console.log(`${v === "A" ? "ACTUAL (A)" : "LIGERA (B)"}: nota ${Math.round(med(rs.map((r) => r.categories.performance.score)) * 100)}/100 · FCP ${(au("first-contentful-paint") / 1000).toFixed(1)} s · LCP ${(au("largest-contentful-paint") / 1000).toFixed(1)} s · TBT ${Math.round(au("total-blocking-time"))} ms · CLS ${au("cumulative-layout-shift").toFixed(3)} · Speed Index ${(au("speed-index") / 1000).toFixed(1)} s · peso ${(peso / 1048576).toFixed(2)} MB · ${prec}`);
}
