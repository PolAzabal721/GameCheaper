// Prepara una copia de index.html «instrumentada» para el comprobador (cloudflare/comprobar.mjs): la portada funciona igual,
// pero deja a mano lo que pinta para compararlo con el motor del Worker.
//   window.__T   → f(), poner(k, v), subs(tj, sw), pintar(), resto() (¿falta el resto del catálogo?), vivo() (búsqueda en vivo)
//   window.__ULT → lo último pintado: ids [id, nota] en orden, n (resultados), nOf (ofertas), par (¿son «parecidos»?)
//   window.__DEST → ids de los chollos destacados de la última vez que se pintaron
// Uso: node cloudflare/instrumentar.mjs <index.html de salida>   (se sirve junto a precios.json y precios-resto.json)
import { readFileSync, writeFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), ".."), [SAL] = process.argv.slice(2);
let h = readFileSync(join(RAIZ, "index.html"), "utf8");
function despues(ancla, extra, desde) {
  const i0 = desde ? h.indexOf(desde) : 0; if (i0 < 0) throw new Error("No encuentro: " + desde);
  const i = h.indexOf(ancla, i0); if (i < 0) throw new Error("No encuentro: " + ancla);
  h = h.slice(0, i + ancla.length) + extra + h.slice(i + ancla.length);
}
despues(".sort(function (a, b) { return b.dto - a.dto; }).slice(0, 10);", "\n    window.__DEST = xs.map(function (r) { return r.j.id; });", "function pintarDestacados(");
despues("var nOf = SRV_R ? SRV_R.nOf : filas.reduce(function (s, r) { return s + r.ofs.length; }, 0);",
  "\n    window.__ULT = { ids: filas.map(function (r) { return [r.j.id, r.nota]; }), n: nTot, nOf: nOf, par: hayParecidos };");
despues("function cambio() { guardarFiltros(); mostrar = PAGINA; pintar(); }",
  "\n  window.__T = { f: function () { return f; }, poner: function (k, v) { f[k] = v; }, subs: function (a, b) { TJ_SUB = a; SW_SUB = b; }," +
  " pintar: function () { pintar(); }, resto: function () { return restoPendiente; }, vivo: function () { return vivo; } };");
writeFileSync(SAL, h); console.log("index.html instrumentado en", SAL);
