// Imagen para compartir (Open Graph, 1200x630) de la portada y las páginas sueltas de cada país: og-<país>.jpg en la raíz.
// Se hace a mano una vez (no en cada publicación): node scripts/og.mjs  (necesita sharp; usa las letras Archivo Black y Fira Sans del sistema)
import { createRequire } from "node:module";
import { writeFileSync } from "node:fs";
const require = createRequire(import.meta.url);
let sharp; try { sharp = require("sharp"); } catch { sharp = require("/opt/npm-tools/node_modules/sharp"); }

const T = {
  es: ["Compara precios", "de videojuegos", "Claves, juegos en disco, DLC y tarjetas regalo.", "Encuentra siempre el más barato."],
  "es-419": ["Compara precios", "de videojuegos", "Claves, DLC y tarjetas de regalo.", "Encuentra siempre el más barato."],
  en: ["Compare video", "game prices", "Keys, DLC and gift cards.", "Always find the cheapest deal."],
  de: ["Videospiel-Preise", "vergleichen", "Keys, DLC und Geschenkkarten.", "Finde immer das günstigste Angebot."],
  fr: ["Comparez les prix", "des jeux vidéo", "Clés, DLC et cartes cadeaux.", "Trouvez toujours le moins cher."],
  it: ["Confronta i prezzi", "dei videogiochi", "Chiavi, DLC e carte regalo.", "Trova sempre il prezzo più basso."],
  nl: ["Vergelijk prijzen", "van videogames", "Keys, DLC en cadeaukaarten.", "Vind altijd de laagste prijs."],
  pt: ["Compara preços", "de videojogos", "Chaves, DLC e cartões-presente.", "Encontra sempre o mais barato."],
  "pt-BR": ["Compare preços", "de games", "Chaves, DLC e gift cards.", "Encontre sempre o mais barato."],
};
// país → [textos, tres precios de ejemplo de la misma clave en tres tiendas, de más caro a más barato]
const eur = (a) => a.map((n) => n.toFixed(2).replace(".", ",") + " €");
const PAISES = {
  es: ["es", eur([69.99, 41.5, 23.99])], de: ["de", eur([69.99, 41.5, 23.99])], fr: ["fr", eur([69.99, 41.5, 23.99])],
  it: ["it", eur([69.99, 41.5, 23.99])], pt: ["pt", eur([69.99, 41.5, 23.99])], be: ["fr", eur([69.99, 41.5, 23.99])],
  nl: ["nl", eur([69.99, 41.5, 23.99])], uk: ["en", ["£59.99", "£35.49", "£20.49"]], us: ["en", ["$69.99", "$41.50", "$23.99"]],
  latam: ["es-419", ["US$69.99", "US$41.50", "US$23.99"]], ve: ["es-419", ["US$69.99", "US$41.50", "US$23.99"]],
  py: ["es-419", ["US$69.99", "US$41.50", "US$23.99"]], mx: ["es-419", ["$1,399", "$829", "$479"]],
  ar: ["es-419", ["$69.999", "$41.499", "$23.999"]], cl: ["es-419", ["$64.990", "$38.490", "$21.990"]],
  co: ["es-419", ["$279.900", "$165.900", "$95.900"]], pe: ["es-419", ["S/ 259,90", "S/ 153,90", "S/ 88,90"]],
  br: ["pt-BR", ["R$ 349,90", "R$ 207,50", "R$ 119,90"]],
};
const x = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");

function svg([h1, h2, s1, s2], precios) {
  const filas = precios.map((p, i) => {
    const y = 150 + i * 118, barato = i === 2;
    return `<g transform="translate(720 ${y})">
      <rect width="400" height="92" rx="18" fill="${barato ? "#ffffff" : "#232946"}"/>
      <rect x="24" y="22" width="44" height="48" rx="10" fill="${barato ? "#e4e8ff" : "#2f3657"}"/>
      <rect x="86" y="30" width="${[150, 110, 100][i]}" height="12" rx="6" fill="${barato ? "#c9cfe8" : "#3a4268"}"/>
      <rect x="86" y="52" width="${[90, 70, 80][i]}" height="10" rx="5" fill="${barato ? "#dde1ef" : "#323a5e"}"/>
      ${barato
        ? `<rect x="212" y="20" width="172" height="52" rx="12" fill="#ffd23f"/><text x="298" y="56" text-anchor="middle" font-family="Archivo Black" font-size="${p.length > 8 ? 22 : 26}" fill="#1d1600">${x(p)}</text>`
        : `<text x="376" y="57" text-anchor="end" font-family="Fira Sans" font-weight="600" font-size="26" fill="#8a91b4" text-decoration="line-through">${x(p)}</text>`}
    </g>`;
  }).join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <rect width="1200" height="630" fill="#161a2c"/>
  <circle cx="1060" cy="560" r="260" fill="#1c2140"/>
  <g transform="translate(72 70)">
    <rect width="64" height="64" rx="14" fill="#ffd23f"/>
    <text x="32" y="47" text-anchor="middle" font-family="Archivo Black" font-size="40" fill="#1d1600">€</text>
    <text x="84" y="44" font-family="Archivo Black" font-size="34" fill="#ffffff">Pillao Juegos</text>
  </g>
  <text font-family="Archivo Black" font-size="62" fill="#ffffff"><tspan x="72" y="270">${x(h1)}</tspan><tspan x="72" y="346">${x(h2)}</tspan></text>
  <text font-family="Fira Sans" font-size="30" fill="#b9bfdc"><tspan x="72" y="430">${x(s1)}</tspan><tspan x="72" y="472">${x(s2)}</tspan></text>
  <text x="72" y="560" font-family="Fira Sans" font-weight="600" font-size="28" fill="#ffd23f">pillaojuegos.com</text>
  ${filas}
</svg>`;
}

for (const [pais, [idioma, precios]] of Object.entries(PAISES)) {
  const buf = await sharp(Buffer.from(svg(T[idioma], precios))).jpeg({ quality: 86, mozjpeg: true }).toBuffer();
  writeFileSync(new URL(`../og-${pais}.jpg`, import.meta.url), buf);
  console.log(`og-${pais}.jpg`, Math.round(buf.length / 1024), "KB");
}
