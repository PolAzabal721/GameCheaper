// Copia TAL CUAL de index.html las funciones y tablas que deciden qué sale en la portada (búsqueda, filtros, orden, destacados)
// y las junta en cloudflare/src/nucleo.js para el Worker. Así el Worker usa exactamente el mismo código que la web:
// si cambia index.html, al volver a publicar cambia también el Worker.
// Uso: node cloudflare/extraer.mjs  (lo hace el flujo de publicación antes de desplegar)
import { readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const AQUI = dirname(fileURLToPath(import.meta.url)), RAIZ = join(AQUI, "..");

// Lo que se copia (en este orden). Las «var» son tablas o estado; las «function», funciones.
export const PIEZAS = [
  "TIPOS", "AFILIADAS", "CALIDADES", "STEAM_IMG", "ROMANOS", "APODOS", "SOR_TEMAS", "cacheSor", "GOTY", "TGA_CAT", "TGA", "BAFTA", "DICE", "PREMIO_ALIAS", "PREMIO_DE",
  "total", "porPrecio", "subtipo", "calidadDe", "norm", "ofertasFiltradas", "nActivos", "fila", "filaC",
  "esProximo", "esReciente", "fotoMs", "urlsDe", "arteSorpresa", "mapaTitulos", "juegoDeSorpresa", "urlsImagen",
  "normBusq", "indiceBusq", "unaLetra", "notaPalabra", "QS_TXT", "notaBusq", "distancia", "pares", "dice", "VOCAB", "parecidos",
  "claseTj", "esServidor", "claseSw", "premiosDe", "premio", "puntosPremio", "claveTitulo", "COLA_T", "IDIOMAS_T", "EDICION_T", "claveUnir",
  // Preparación de los datos al cargarlos (la usa el constructor del índice, para que quede igual que en la web)
  "PAIS_INFO", "TASA_PAIS", "expandir", "unaUbisoft", "validar",
];

// Busca el final de una sentencia o bloque contando llaves, corchetes y paréntesis (y saltando textos y expresiones regulares)
function finDe(src, i, paraEnPuntoYComa) {
  let prof = 0, abierto = false;
  for (; i < src.length; i++) {
    const c = src[i];
    if (c === '"' || c === "'" || c === "`") { const q = c; i++; while (i < src.length && src[i] !== q) { if (src[i] === "\\") i++; i++; } continue; }
    if (c === "/" && src[i + 1] === "/") { while (i < src.length && src[i] !== "\n") i++; continue; }
    if (c === "/" && src[i + 1] === "*") { i = src.indexOf("*/", i + 2) + 1; continue; }
    if (c === "/") {   // ¿expresión regular? (después de un operador, coma, paréntesis o palabra clave)
      let k = i - 1; while (k >= 0 && /\s/.test(src[k])) k--;
      if (k < 0 || /[(,=:[!&|?{};+\-*%<>~^]/.test(src[k]) || /\b(return|typeof|case|in|of)$/.test(src.slice(Math.max(0, k - 6), k + 1))) {
        i++; let clase = false;
        while (i < src.length) { const d = src[i]; if (d === "\\") { i += 2; continue; } if (d === "[") clase = true; else if (d === "]") clase = false; else if (d === "/" && !clase) break; i++; }
        continue;
      }
    }
    if ("{[(".includes(c)) { prof++; abierto = true; }
    else if ("}])".includes(c)) { prof--; if (prof === 0 && abierto && !paraEnPuntoYComa) return i + 1; }
    else if (c === ";" && prof === 0 && paraEnPuntoYComa) return i + 1;
  }
  throw new Error("No encuentro el final");
}

export function extraer(html) { return extraerPiezas(html, PIEZAS); }
// Las funciones y tablas que se pidan, tal cual están en index.html (también las usa scripts/tarjetas_img.mjs)
export function extraerPiezas(html, piezas) {
  const src = html;
  const trozos = [];
  for (const nombre of piezas) {
    const fn = new RegExp("\\n {2}function " + nombre + "\\(").exec(src);
    const va = new RegExp("\\n {2}var " + nombre + " = ").exec(src);
    const m = fn || va; if (!m) throw new Error("No encuentro «" + nombre + "» en index.html");
    const desde = m.index + 1;
    // Funciones: desde la llave de su cuerpo hasta la que la cierra; tablas: hasta el «;» final
    const hasta = fn ? finDe(src, finDe(src, src.indexOf("(", desde), false), false) : finDe(src, desde, true);
    trozos.push(src.slice(desde, hasta).trim());
  }
  return trozos.join("\n");
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const html = await readFile(join(RAIZ, "index.html"), "utf8");
  const cuerpo = extraer(html);
  const salida = `// GENERADO por cloudflare/extraer.mjs a partir de index.html: NO EDITAR A MANO.
// Crea el núcleo de la portada con su estado propio (filtros f, tiendas, datos, región y país) para usarlo en el Worker.
export function crearNucleo(entorno) {
  var f = entorno.f, tiendaPorId = entorno.tiendaPorId, datos = entorno.datos, REGION = entorno.REGION, PAIS = entorno.PAIS;
  var HOY = entorno.HOY, HACE_30 = entorno.HACE_30, FIRMA_VER = 0, TJ_SUB = entorno.TJ_SUB || "", SW_SUB = entorno.SW_SUB || "";
${cuerpo.split("\n").map((l) => "  " + l).join("\n")}
  return { total: total, porPrecio: porPrecio, ofertasFiltradas: ofertasFiltradas, nActivos: nActivos, fila: fila, esProximo: esProximo, esReciente: esReciente,
    urlsImagen: urlsImagen, normBusq: normBusq, indiceBusq: indiceBusq, notaBusq: notaBusq, parecidos: parecidos, claseTj: claseTj, claseSw: claseSw,
    premio: premio, puntosPremio: puntosPremio, norm: norm, calidadDe: calidadDe, validar: validar, claveTitulo: claveTitulo, claveUnir: claveUnir,
    poner: function (k, v) { if (k === "f") f = v; else if (k === "datos") datos = v; else if (k === "tiendaPorId") tiendaPorId = v; else if (k === "TJ_SUB") TJ_SUB = v; else if (k === "SW_SUB") SW_SUB = v; else if (k === "FIRMA_VER") FIRMA_VER = v; } };
}
`;
  await writeFile(join(AQUI, "src", "nucleo.js"), salida);
  console.log(`Núcleo copiado de index.html: ${PIEZAS.length} piezas, ${cuerpo.length} caracteres`);
}
