// Imagen de cada tarjeta regalo para Google (datos estructurados) y al compartir: el MISMO dibujo que hace la portada
// (index.html, tarjetaArte: marca, importe, colores e icono), pasado a una imagen cuadrada de 800×800.
// - claveTarjeta(j): «tj:<huella del dibujo>» (o null si no es una tarjeta sin foto). Misma tarjeta → misma clave → una sola imagen.
// - svgTarjeta(j): el dibujo en SVG (lo pasa a WebP scripts/fotos.mjs con sharp y lo sube a img.pillaojuegos.com).
// Si cambia el dibujo de la portada, cambia la huella y la imagen se rehace sola en la próxima publicación.
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import vm from "node:vm";
import { extraerPiezas } from "../cloudflare/extraer.mjs";

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), "..");
let arte = null;
function cargar() {
  if (arte) return arte;
  const src = extraerPiezas(readFileSync(join(RAIZ, "index.html"), "utf8"), ["esc", "TJ_ICONO", "TJ_FAMILIAS", "TJ_MARCAS", "TJ_RESERVA", "tarjetaArte"]);
  const ctx = vm.createContext({});
  vm.runInContext(src + "\nthis.tarjetaArte = tarjetaArte; this.TJ_ICONO = TJ_ICONO;", ctx);
  return (arte = ctx);
}
const des = (s) => String(s).replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, "&");
const x = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

// Lo que dibuja la portada, sacado de su HTML: colores, cabecera, icono, importe y unidad
function partes(j) {
  const h = cargar().tarjetaArte({ ...j, titulo: j.titulo || "" }, "");
  const col = /linear-gradient\(135deg,([^,]+),([^)]+)\)/.exec(h);
  const ico = /tj-con-([a-z]+)/.exec(h);
  const cab = /<span class="tj-cab">([^<]*)<\/span>/.exec(h);
  const val = /<span class="tj-val[^"]*"><b>([^<]*)<\/b>(?:<small>([^<]*)<\/small>)?/.exec(h);
  if (!col || !val) return null;
  return { c0: col[1].trim(), c1: col[2].trim(), ico: ico ? ico[1] : "chip", cab: cab ? des(cab[1]) : "", val: des(val[1]), uni: val[2] ? des(val[2]) : "" };
}
// La cabecera en una o dos líneas (como la portada, que la corta a dos)
function lineas(t, max) {
  const w = t.split(/\s+/), out = [""];
  for (const p of w) { const l = out[out.length - 1]; if ((l + " " + p).trim().length > max && l) { if (out.length === 2) { out[1] += "…"; break; } out.push(p); } else out[out.length - 1] = (l + " " + p).trim(); }
  return out.filter(Boolean);
}
export function svgTarjeta(j) {
  if (!j || j.tipo !== "tarjeta") return null;
  const p = partes(j); if (!p) return null;
  const icoSvg = cargar().TJ_ICONO[p.ico] || cargar().TJ_ICONO.chip;
  const vb = (/viewBox="([^"]+)"/.exec(icoSvg) || [, "0 0 24 24"])[1].split(/\s+/).map(Number);
  const dentro = icoSvg.replace(/^<svg[^>]*>/, "").replace(/<\/svg>$/, ""), attrs = (/^<svg([^>]*)>/.exec(icoSvg) || [, ""])[1].replace(/viewBox="[^"]*"/, "");
  const grande = p.ico === "tiburon", esquina = p.ico === "moneda" || p.ico === "calendario";
  const iw = grande ? 520 : esquina ? 200 : 150, ih = iw * vb[3] / vb[2];
  const ix = grande ? 800 - iw - 40 : esquina ? 800 - iw - 72 : 64, iy = grande ? 300 - ih / 2 : esquina ? 250 : 64 + 2 * 66 + 24;
  const cab = lineas(p.cab, 18), largo = p.val.length > 7;
  const fv = largo ? 120 : 160, yv = p.uni ? 650 : 700;
  const sombra = 'filter="url(#s)"';
  return `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="800" viewBox="0 0 800 800">
<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${x(p.c0)}"/><stop offset="1" stop-color="${x(p.c1)}"/></linearGradient>
<filter id="s" x="-5%" y="-5%" width="110%" height="120%"><feDropShadow dx="0" dy="4" stdDeviation="4" flood-color="#000" flood-opacity=".25"/></filter></defs>
<rect width="800" height="800" fill="url(#g)"/>
<circle cx="${800 * 0.97}" cy="${800 * 0.075}" r="300" fill="#fff" fill-opacity=".12"/>
<g transform="translate(${ix} ${iy}) scale(${iw / vb[2]})"${attrs}>${dentro}</g>
<text font-family="DejaVu Sans" font-weight="bold" font-size="66" fill="#fff" ${sombra}>${cab.map((l, i) => `<tspan x="64" y="${120 + i * 78}">${x(l)}</tspan>`).join("")}</text>
<text x="64" y="${yv}" font-family="DejaVu Sans" font-weight="bold" font-size="${fv}" letter-spacing="-2" fill="#fff" ${sombra}>${x(p.val)}</text>
${p.uni ? `<text x="64" y="${yv + 80}" font-family="DejaVu Sans" font-weight="bold" font-size="56" fill="#fff" fill-opacity=".9" ${sombra}>${x(p.uni)}</text>` : ""}
</svg>`;
}
const CLAVES = new Map();
export function claveTarjeta(j) {
  if (!j || j.tipo !== "tarjeta" || j.img || j.cov) return null;
  let s; try { s = svgTarjeta(j); } catch { return null; } if (!s) return null;
  let k = CLAVES.get(s); if (!k) { k = "tj:" + createHash("sha1").update(s).digest("hex").slice(0, 16); CLAVES.set(s, k); }
  return k;
}
export function svgDeClave(k) { for (const [s, c] of CLAVES) if (c === k) return s; return null; }
