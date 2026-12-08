// Motor de la portada en el Worker: decide qué juegos salen con unos filtros y una búsqueda, igual que pintar() de index.html.
// Usa el núcleo copiado tal cual de index.html (nucleo.js) y el índice compacto de cloudflare/indice.mjs.
import { crearNucleo } from "./nucleo.js";

// ---------- Índice compacto ----------
const TIPOS_ARR = { Uint8Array, Int16Array, Uint16Array, Int32Array, Uint32Array, Float64Array };
export function abrirIndice(buf) {
  const u8 = new Uint8Array(buf), dv = new DataView(buf);
  const lc = dv.getUint32(0, true), cab = JSON.parse(new TextDecoder().decode(u8.subarray(4, 4 + lc)));
  let pos = 4 + lc; const C = {}, T = {};
  for (const [nombre, tipo, n] of cab.columnas) {
    if (pos % 8) pos += 8 - (pos % 8);
    const A = TIPOS_ARR[tipo]; C[nombre] = new A(buf, pos, n); pos += n * A.BYTES_PER_ELEMENT;
  }
  for (const [nombre, largo] of cab.textos) {
    const s = new TextDecoder().decode(u8.subarray(pos, pos + largo)); pos += largo;
    const ini = new Uint32Array(cab.nJ + 1); let k = 1;
    for (let i = 0; i < s.length; i++) if (s.charCodeAt(i) === 10) ini[k++] = i + 1;
    ini[cab.nJ] = s.length + 1;
    T[nombre] = { s, ini };
  }
  const texto = (nombre, n) => { const t = T[nombre]; return t.s.slice(t.ini[n], t.ini[n + 1] - 1); };
  const tiendaPorId = {}; cab.tiendas.forEach((id, i) => { tiendaPorId[id] = { id, tipo: cab.tipoTienda[i] }; });
  const platsDe = new Map();   // las mismas listas de plataformas se reutilizan (no un array nuevo por juego)
  return { cab, C, texto, tiendaPorId, platsDe, nJ: cab.nJ };
}

// Juego ligero (lo justo para decidir si sale y en qué orden), igual que el objeto de la web tras validar()
function juegoBase(I, n) {
  const C = I.C, fl = C.flags[n], cab = I.cab;
  const a = C.pl[n], b = C.pl[n + 1]; let clave = ""; for (let i = a; i < b; i++) clave += C.plv[i] + ",";
  let plats = I.platsDe.get(clave); if (!plats) { plats = []; for (let i = a; i < b; i++) plats.push(cab.plats[C.plv[i]]); I.platsDe.set(clave, plats); }
  const j = { _n: n, id: I.texto("id", n), titulo: I.texto("titulo", n), tipo: cab.tipos[C.tipo[n]], plataformas: plats.slice() };
  if (C.pop[n] >= 0) j.pop = C.pop[n];
  if (!(fl & 32)) j.pvp = C.pvp[n];
  const l = I.texto("lanz", n); if (l) j.lanzamiento = l;
  const m = I.texto("marca", n); if (m) j.marca = m;
  if (fl & 1) j.reserva = true; if (fl & 2) j.sorpresa = true; if (fl & 4) j.valor = true;
  j._srv = !!(fl & 16); j._img1 = !!(fl & 8);
  return j;
}
function conOfertas(I, j) {
  const C = I.C, cab = I.cab, a = C.of[j._n], b = C.of[j._n + 1], ofs = new Array(b - a);
  for (let k = a; k < b; k++) {
    const fl = C.ofl[k], o = { tienda: cab.tiendas[C.ot[k]], plataforma: C.op[k] < 0 ? undefined : cab.plats[C.op[k]], formato: fl & 1 ? "fisico" : "digital", estado: fl & 2 ? "usado" : "nuevo", stock: !!(fl & 4), precio: C.oprecio[k], envio: C.oenvio[k] };
    if (fl & 8) o.imp = true;
    if (!(fl & 32)) o.regular = C.oregular[k];
    const cal = cab.cals[C.ocal[k]]; if (cal) o.calidad = cal;
    ofs[k - a] = o;
  }
  j.ofertas = ofs; return j;
}

// ---------- Consulta: lo mismo que pintar() de index.html ----------
// p: { f, TJ_SUB, SW_SUB, vivo: [títulos que ya trae la búsqueda en vivo], desde, cuantos }
export function consultar(I, p) {
  const f = p.f, ahora = new Date();
  const HOY = ahora.toISOString().slice(0, 10), HACE_30 = new Date(ahora - 30 * 86400000).toISOString().slice(0, 10);
  const N = crearNucleo({ f, tiendaPorId: I.tiendaPorId, datos: null, REGION: I.cab.region, PAIS: I.cab.pais, HOY, HACE_30, TJ_SUB: p.TJ_SUB, SW_SUB: p.SW_SUB });
  const TJ_SUB = p.TJ_SUB || "", SW_SUB = p.SW_SUB || "";
  const qTxt = (f.q || "").trim(), q = N.norm(qTxt);
  const palabras = q.split(/\s+/).filter(Boolean);
  const porFecha = f.orden === "recientes" ? N.esReciente : f.orden === "proximos" ? N.esProximo : f.orden === "premiados" ? function (j) { return !!N.premio(j); } : f.orden === "skins" ? function (j) { return j.tipo === "skins"; } : f.orden === "sorpresa" ? function (j) { return !!j.sorpresa; } : null;
  const esDelTipo = function (j) {
    const tipoJ = (j.tipo === "edicion" ? "juego" : j.tipo) || "juego";
    if (f.orden === "skins") return j.tipo === "skins";
    if (f.tipo === "tarjeta" && TJ_SUB && tipoJ === "tarjeta" && N.claseTj(j) !== TJ_SUB) return false;
    if (f.tipo === "software" && SW_SUB && tipoJ === "software" && N.claseSw(j) !== SW_SUB) return false;
    return !f.tipo || f.tipo === "todos" || f.tipo === "edicion" || tipoJ === f.tipo;
  };
  const vistos = {}; (p.vivo || []).forEach((t) => { vistos[N.norm(t)] = 1; });
  let filas = [];
  for (let n = 0; n < I.nJ; n++) {
    const j = juegoBase(I, n);
    if (!esDelTipo(j)) continue;
    let nota = 1;
    if (palabras.length) { j._idx = I.texto("idx", n).split(" "); j._nb = I.texto("nb", n); nota = N.notaBusq(qTxt, j); }
    if (!nota) continue;
    if (porFecha && !porFecha(j)) continue;
    if (vistos[N.norm(j.titulo)]) continue;
    const r = N.fila(conOfertas(I, j)); if (r) { r.nota = nota; filas.push(r); }
  }
  const TIPO_ORDEN = { juego: 0, edicion: 1, dlc: 2, tarjeta: 3 };
  let hayParecidos = false;
  if (!filas.length && palabras.length && !porFecha && !p.vivoCargando) {
    const todos = []; for (let n = 0; n < I.nJ; n++) { const j = juegoBase(I, n); j._idx = I.texto("idx", n).split(" "); j._nb = I.texto("nb", n); todos.push(j); }
    N.parecidos(qTxt, todos).forEach(function (x) {
      const j = x[1]; if (!esDelTipo(j)) return;
      const r = N.fila(conOfertas(I, j)); if (r) { r.nota = x[0]; filas.push(r); }
    });
    filas.sort(function (a, b) { return b.nota - a.nota || (TIPO_ORDEN[a.j.tipo] || 0) - (TIPO_ORDEN[b.j.tipo] || 0) || (a.j.pop || 99999) - (b.j.pop || 99999); });
    filas = filas.slice(0, 12);
    hayParecidos = filas.length > 0;
  }
  const fijo = !palabras.length && f.orden === "populares" && ahora < new Date("2027-01-01T00:00:00+01:00") ? "grand-theft-auto-vi" : "";
  if (!hayParecidos) filas.sort(function (a, b) {
    if (fijo && (a.j.id === fijo) !== (b.j.id === fijo)) return a.j.id === fijo ? -1 : 1;
    if (!!b.j._vivo - !!a.j._vivo) return !!b.j._vivo - !!a.j._vivo;
    if (palabras.length && f.orden === "populares") return (b.nota || 0) - (a.nota || 0) || (TIPO_ORDEN[a.j.tipo] || 0) - (TIPO_ORDEN[b.j.tipo] || 0) || (a.j.pop || 99999) - (b.j.pop || 99999);
    if (f.orden === "recientes") return (b.j.lanzamiento || "").localeCompare(a.j.lanzamiento || "") || (a.j.pop || 99999) - (b.j.pop || 99999);
    if (f.orden === "proximos") return (a.j.lanzamiento || "9999").localeCompare(b.j.lanzamiento || "9999") || (a.j.pop || 99999) - (b.j.pop || 99999);
    if (f.orden === "descuento") return b.dto - a.dto;
    if (f.orden === "premiados") return N.puntosPremio(b.j) - N.puntosPremio(a.j) || (TIPO_ORDEN[a.j.tipo] || 0) - (TIPO_ORDEN[b.j.tipo] || 0) || (a.j.pop || 99999) - (b.j.pop || 99999);
    if (f.orden === "barato") return N.total(a.mejor) - N.total(b.mejor);
    return (a.j.pop || 99999) - (b.j.pop || 99999);
  });
  // Destacados (la tira de chollos): mismo filtro que pintarDestacados()
  let dest = [];
  if (!qTxt && f.orden === "populares" && filas.length) {
    const usado = f.estado === "usado", tipoF = f.tipo === "dlc" || f.tipo === "tarjeta" || f.tipo === "software" ? f.tipo : "juego";
    const popMax = tipoF === "juego" && !usado ? 600 : 4000, dtoMin = tipoF === "tarjeta" ? 3 : tipoF === "juego" && !usado ? 50 : 25;
    dest = filas.filter(function (r) {
      const tt = (I.tiendaPorId[r.mejor.tienda] || {}).tipo, tipoJ = (r.j.tipo === "edicion" ? "juego" : r.j.tipo) || "juego";
      if (tt === "marketplace" || (tt === "particulares" && !usado)) return false;
      if ((r.mejor.estado === "usado") !== usado && f.estado !== "todos") return false;
      if (f.estado === "todos" && r.mejor.estado === "usado") return false;
      return tipoJ === tipoF && (tipoF === "software" || (r.j.pop || 99999) <= popMax) && r.dto >= dtoMin && (r.j._img1 || (tipoF === "tarjeta" && r.j.marca));
    }).sort(function (a, b) { return b.dto - a.dto; }).slice(0, 10);
  }
  const desde = p.desde || 0, cuantos = p.cuantos || 30;
  return {
    n: filas.length, nOf: filas.reduce(function (s, r) { return s + r.ofs.length; }, 0), parecidos: hayParecidos,
    ids: filas.slice(desde, desde + cuantos).map(function (r) { return [r.j.id, r.nota]; }),
    dest: dest.map(function (r) { return r.j.id; }),
  };
}
