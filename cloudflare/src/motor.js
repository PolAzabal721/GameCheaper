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
  if (!filas.length && palabras.length && !porFecha && !p.vivoCargando && !p.hayVivoFilas) {
    // la lista se guarda con el índice: así parecidos() no rehace su tabla de palabras (VOCAB) en cada búsqueda (antes: unos 3,7 s)
    const todos = I._todos || (I._todos = (function () { const t = []; for (let n = 0; n < I.nJ; n++) { const j = juegoBase(I, n); j._idx = I.texto("idx", n).split(" "); j._nb = I.texto("nb", n); t.push(j); } return t; })());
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
    ids: (p.todos ? filas : filas.slice(desde, desde + cuantos)).map(function (r) { return [r.j.id, r.nota]; }),
    dest: dest.map(function (r) { return r.j.id; }),
  };
}

// Buscar juegos por la huella de su id o de su claveUnir (orden por huella, calculado una vez por instancia; sin mapas grandes)
function porHuella(I, col, h) {
  const k = "_ord_" + col, C = I.C;
  if (!I[k]) { const o = new Uint32Array(I.nJ); for (let i = 0; i < I.nJ; i++) o[i] = i; I[k] = o.sort((a, b) => C[col][a] - C[col][b]); }
  const o = I[k], out = []; let lo = 0, hi = o.length;
  while (lo < hi) { const m = (lo + hi) >> 1; if (C[col][o[m]] < h) lo = m + 1; else hi = m; }
  for (let i = lo; i < o.length && C[col][o[i]] === h; i++) out.push(o[i]);
  return out;
}
const fnv1 = (s) => { let h = 0x811c9dc5; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; } return h; };
export function nDeId(I, id) { return porHuella(I, "hid", fnv1(id)).find((n) => I.texto("id", n) === id); }
// Juegos del catálogo con la misma claveUnir que estos títulos (para unir la búsqueda en vivo igual que la portada)
export function idsDeClaves(I, claves) {
  const out = []; for (const c of claves) for (const n of porHuella(I, "hcu", fnv1(c))) out.push(I.texto("id", n));
  return [...new Set(out)];
}

// ---------- Versión rápida (la que usa el Worker) ----------
// Hace las mismas cuentas que consultar() pero con números sobre el índice, sin crear un objeto por juego ni por oferta.
// Su equivalencia con consultar() (y por tanto con la portada) la comprueba cloudflare/comprobar.mjs con miles de combinaciones.
const AFIL = { nuuvem: 1, instantgaming: 1, yuplay: 1, g2a: 1, ggpick: 1, cjs: 1, todoconsolas: 1, toysrus: 1, gamivo: 1, kinguin: 1, gamersgate: 1, loaded: 1, mediamarkt: 1, xtralife: 1, pcbox: 1, voidu: 1, "itad-playsum": 1, driffle: 1, aussui: 1, ubisoft: 1, gamebillet: 1, dreamgame: 1 };
export function consultarRapido(I, p) {
  const f = p.f, C = I.C, cab = I.cab, ahora = new Date();
  const HOY = ahora.toISOString().slice(0, 10), HACE_30 = new Date(ahora - 30 * 86400000).toISOString().slice(0, 10);
  const N = crearNucleo({ f, tiendaPorId: I.tiendaPorId, datos: null, REGION: cab.region, PAIS: cab.pais, HOY, HACE_30, TJ_SUB: p.TJ_SUB, SW_SUB: p.SW_SUB });
  const TJ_SUB = p.TJ_SUB || "", SW_SUB = p.SW_SUB || "";
  const qTxt = (f.q || "").trim(), q = N.norm(qTxt), palabras = q.split(/\s+/).filter(Boolean);
  // Máscaras de esta consulta
  const nT = cab.tiendas.length, tOk = new Uint8Array(nT), afil = new Uint8Array(nT);
  for (let t = 0; t < nT; t++) {
    const id = cab.tiendas[t], tt = cab.tipoTienda[t];
    tOk[t] = f.fuera.indexOf(id) < 0 && !(tt === "revendedor" && f.revOff.indexOf(id) >= 0) && !(!f.mkt && tt === "marketplace") && !(!f.part && tt === "particulares") ? 1 : 0;
    afil[t] = AFIL[id] || 0;
  }
  const pOk = new Uint8Array(cab.plats.length); cab.plats.forEach((pl, i) => { pOk[i] = f.plats.indexOf(pl) >= 0 ? 1 : 0; });
  const iTarjeta = cab.plats.indexOf("Tarjeta regalo");
  const calOk = cab.cals.map((c) => !c || f.calOff.indexOf(c) < 0);
  const wantFmt = f.formato === "todos" ? -1 : f.formato === "fisico" ? 1 : 0, wantEst = f.estado === "todos" ? -1 : f.estado === "usado" ? 2 : 0;
  const tipoIdx = cab.tipos;
  const porFechaTipo = f.orden === "recientes" || f.orden === "proximos" || f.orden === "premiados" || f.orden === "skins" || f.orden === "sorpresa" ? f.orden : null;
  const vistos = {}; (p.vivo || []).forEach((t) => { vistos[N.norm(t)] = 1; });
  const hayVivo = (p.vivo || []).length > 0;
  const rows = [];   // [n, nota, mejor, nOfs, dto]
  // Juegos con precios de la búsqueda en vivo ya unidos en el navegador (unirOfertas): se calculan con sus ofertas, con el código de la web
  const ov = {}; for (const id in (p.ov || {})) { const n = nDeId(I, id); if (n !== undefined) ov[n] = p.ov[id]; }
  let nOfTotal = 0;
  for (let n = 0; n < I.nJ; n++) {
    const tipo = tipoIdx[C.tipo[n]], tipoJ = (tipo === "edicion" ? "juego" : tipo) || "juego";
    // esDelTipo
    if (f.orden === "skins") { if (tipo !== "skins") continue; }
    else {
      let jl = null;
      if (f.tipo === "tarjeta" && TJ_SUB && tipoJ === "tarjeta") { jl = { titulo: I.texto("titulo", n), marca: I.texto("marca", n) || undefined }; if (N.claseTj(jl) !== TJ_SUB) continue; }
      if (f.tipo === "software" && SW_SUB && tipoJ === "software") { jl = { titulo: I.texto("titulo", n), tipo, _srv: !!(C.flags[n] & 16) }; if (N.claseSw(jl) !== SW_SUB) continue; }
      if (!(!f.tipo || f.tipo === "todos" || f.tipo === "edicion" || tipoJ === f.tipo)) continue;
    }
    let nota = 1;
    if (palabras.length) { const j = { titulo: I.texto("titulo", n), _idx: I.texto("idx", n).split(" "), _nb: I.texto("nb", n) }; nota = N.notaBusq(qTxt, j); if (!nota) continue; }
    if (porFechaTipo) {
      const fl = C.flags[n], lz = I.texto("lanz", n);
      if (porFechaTipo === "recientes") { if (!(lz && lz <= HOY && lz >= HACE_30)) continue; }
      else if (porFechaTipo === "proximos") { if (!((fl & 1) || (lz && lz > HOY))) continue; }
      else if (porFechaTipo === "premiados") { if (C.prem[n] < 0) continue; }
      else if (porFechaTipo === "skins") { if (tipo !== "skins") continue; }
      else if (porFechaTipo === "sorpresa") { if (!(fl & 2)) continue; }
    }
    if (hayVivo && vistos[N.norm(I.texto("titulo", n))]) continue;
    if (ov[n]) {
      const j = juegoBase(I, n); j.plataformas = ov[n].plataformas.slice(); j.ofertas = ov[n].ofertas;
      const r = N.fila(j); if (!r) continue;
      nOfTotal += r.ofs.length;
      rows.push({ n, nota, mejorObj: r.mejor, cnt: r.ofs.length, dto: r.dto, tot: N.total(r.mejor), pop: C.pop[n] >= 0 ? C.pop[n] : undefined, tipo });
      continue;
    }
    // fila(): ofertas que pasan los filtros, la mejor (porPrecio, estable) y el descuento
    const a = C.of[n], b = C.of[n + 1];
    let cnt = 0, mejor = -1, mejorSt = 0, mejorC = 0, mejorAf = 0, maxTot = 0;
    for (let k = a; k < b; k++) {
      const tot = C.oprecio[k] + C.oenvio[k]; if (tot > maxTot) maxTot = tot;
      const fl = C.ofl[k];
      if (wantFmt >= 0 && (fl & 1) !== wantFmt) continue;
      if (wantEst >= 0 && (fl & 2) !== wantEst) continue;
      if (f.plats.length) {
        const op = C.op[k];
        if (op === iTarjeta && iTarjeta >= 0) { let ok = false; for (let i = C.pl[n]; i < C.pl[n + 1]; i++) if (pOk[C.plv[i]]) { ok = true; break; } if (!ok) continue; }
        else if (op < 0 || !pOk[op]) continue;
      }
      const t = C.ot[k];
      if (!tOk[t]) continue;
      if (!calOk[C.ocal[k]]) continue;
      if (!f.imp && (fl & 8)) continue;
      const st = fl & 4 ? 1 : 0;
      if (f.stock && !st) continue;
      if (f.pmax != null && tot > f.pmax) continue;
      cnt++;
      const c = Math.round(tot * 100), af = afil[t];
      // porPrecio: primero con stock, luego más barato (en céntimos), luego afiliada; empate: la que iba antes
      if (mejor < 0 || st > mejorSt || (st === mejorSt && (c < mejorC || (c === mejorC && af > mejorAf)))) { mejor = k; mejorSt = st; mejorC = c; mejorAf = af; }
    }
    if (!cnt) continue;
    const totM = C.oprecio[mejor] + C.oenvio[mejor];
    let ref = (C.flags[n] & 32) ? 0 : C.pvp[n]; if (!ref) ref = maxTot;
    if (ref > totM * 4) ref = 0;
    const dto = ref > 0 ? Math.max(0, Math.round((1 - totM / ref) * 100)) : 0;
    nOfTotal += cnt;
    rows.push({ n, nota, mejor, cnt, dto, tot: totM, pop: C.pop[n] >= 0 ? C.pop[n] : undefined, tipo });
  }
  // Sin resultados buscando: lo más parecido (raro): se hace con la versión completa
  if (!rows.length && palabras.length && !porFechaTipo && !p.vivoCargando && !p.hayVivoFilas) return consultar(I, p);
  const TIPO_ORDEN = { juego: 0, edicion: 1, dlc: 2, tarjeta: 3 };
  const P = (r) => r.pop || 99999;
  const fijoN = !palabras.length && f.orden === "populares" && ahora < new Date("2027-01-01T00:00:00+01:00") ? "grand-theft-auto-vi" : "";
  // El juego fijado (GTA VI): se busca su posición una sola vez por instancia
  if (fijoN && I._fijo === undefined) { I._fijo = -1; for (let n = 0; n < I.nJ; n++) if (I.texto("id", n) === fijoN) { I._fijo = n; break; } }
  const esFijo = (r) => r.n === I._fijo;
  const lanz = (r) => r._l === undefined ? (r._l = I.texto("lanz", r.n)) : r._l;
  const pts = (r) => C.prem[r.n] < 0 ? 0 : C.prem[r.n];
  rows.sort(function (a, b) {
    if (fijoN) { const fa = esFijo(a), fb = esFijo(b); if (fa !== fb) return fa ? -1 : 1; }
    if (palabras.length && f.orden === "populares") return (b.nota || 0) - (a.nota || 0) || (TIPO_ORDEN[a.tipo] || 0) - (TIPO_ORDEN[b.tipo] || 0) || P(a) - P(b);
    if (f.orden === "recientes") return (lanz(b) || "").localeCompare(lanz(a) || "") || P(a) - P(b);
    if (f.orden === "proximos") return (lanz(a) || "9999").localeCompare(lanz(b) || "9999") || P(a) - P(b);
    if (f.orden === "descuento") return b.dto - a.dto;
    if (f.orden === "premiados") return pts(b) - pts(a) || (TIPO_ORDEN[a.tipo] || 0) - (TIPO_ORDEN[b.tipo] || 0) || P(a) - P(b);
    if (f.orden === "barato") return a.tot - b.tot;
    return P(a) - P(b);
  });
  let dest = [];
  if (!qTxt && f.orden === "populares" && rows.length) {
    const usado = f.estado === "usado", tipoF = f.tipo === "dlc" || f.tipo === "tarjeta" || f.tipo === "software" ? f.tipo : "juego";
    const popMax = tipoF === "juego" && !usado ? 600 : 4000, dtoMin = tipoF === "tarjeta" ? 3 : tipoF === "juego" && !usado ? 50 : 25;
    dest = rows.filter(function (r) {
      const tt = r.mejorObj ? (I.tiendaPorId[r.mejorObj.tienda] || {}).tipo : cab.tipoTienda[C.ot[r.mejor]], tipoJ = (r.tipo === "edicion" ? "juego" : r.tipo) || "juego";
      const mUsado = r.mejorObj ? r.mejorObj.estado === "usado" : !!(C.ofl[r.mejor] & 2);
      if (tt === "marketplace" || (tt === "particulares" && !usado)) return false;
      if (mUsado !== usado && f.estado !== "todos") return false;
      if (f.estado === "todos" && mUsado) return false;
      return tipoJ === tipoF && (tipoF === "software" || P(r) <= popMax) && r.dto >= dtoMin && ((C.flags[r.n] & 8) || (tipoF === "tarjeta" && I.texto("marca", r.n)));
    }).sort(function (a, b) { return b.dto - a.dto; }).slice(0, 10);
  }
  const desde = p.desde || 0, cuantos = p.cuantos || 30;
  return {
    n: rows.length, nOf: nOfTotal, parecidos: false,
    ids: (p.todos ? rows : rows.slice(desde, desde + cuantos)).map((r) => [I.texto("id", r.n), r.nota]),
    dest: dest.map((r) => I.texto("id", r.n)),
  };
}
