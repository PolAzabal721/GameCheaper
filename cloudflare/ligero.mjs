// Prototipo: crea precios-srv.json (los 100 más populares) junto a cada precios.json de una web ya generada, igual que hace
// scripts/paginas.mjs en esta rama. Hace falta porque la prueba usa la última web publicada desde main, que aún no lo trae.
// Uso: node cloudflare/ligero.mjs _site
import { readdirSync, readFileSync, writeFileSync, existsSync } from "node:fs"; import { join } from "node:path";
const SITE = process.argv[2]; let n = 0;
for (const d of ["", ...readdirSync(SITE, { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => e.name)]) {
  const f = join(SITE, d, "precios.json"); if (!existsSync(f)) continue;
  const x = JSON.parse(readFileSync(f, "utf8")); if (!x.resto) continue;
  const lig = new Set([...x.juegos].sort((a, b) => (a.pop || 99999) - (b.pop || 99999)).slice(0, 100).map((j) => j.id));
  writeFileSync(join(SITE, d, "precios-srv.json"), JSON.stringify({ ...x, juegos: x.juegos.filter((j) => lig.has(j.id)) }) + "\n"); n++;
}
console.log(`precios-srv.json creados: ${n}`);
