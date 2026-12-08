// Capa «pro» del motor de historias 2D (se carga DESPUÉS de leo2d.js; las historias antiguas no la usan).
// Añade: Leo de cuerpo entero articulado (andar, correr, saltar, susto…), personajes de píxel, física de trozos,
// líneas de velocidad, ondas de impacto, humo, cortes con golpe o barrido entre escenas, texto de gancho desde el
// fotograma 1, subtítulos siempre a la misma altura (zona segura) y un final corto encima de la última escena.
// Opciones nuevas en window.HISTORIA: gancho (texto en pantalla, *clave* en amarillo), ganchoHasta (s), subY,
// fin: { arriba, grande, abajo }, y en cada escena: corte = "golpe" | "barrido" | "fundido" | "nada".
(function () {
const H = window.HISTORIA, L = window.L, P = L.P, TRAMOS = window.TRAMOS, FIN_T = window.FIN_T;
const COLA = H.cola ?? 1.6;                      // segundos del final (antes 2.3 s de cartel quieto)
window.DUR = Math.round((FIN_T + COLA) * 30) / 30;

// ---------- utilidades ----------
L.osc = (k, f = 1, a = 1, fase = 0) => Math.sin(k * f * Math.PI * 2 + fase) * a;
L.paso = (k, fps = 6) => Math.floor(k * fps);                       // animación «a saltos» (retro)
L.muelle = (x, amort = 6, frec = 3) => { x = Math.max(0, x); return 1 - Math.exp(-amort * x) * Math.cos(frec * Math.PI * 2 * x); };
L.entre = (k, a, b) => L.cl((k - a) / (b - a));

// ---------- Leo de cuerpo entero ----------
// Origen en los pies (y = suelo). Tamaño a escala 1: unos 760 px de alto. o.k, o.cara, o.mira, o.pose (nombre o ángulos),
// o.giro (-1 de espaldas… 1 de frente, por ahora solo espejo: o.lado = -1), o.estira (aplastar/estirar), o.ropa, o.pelo, o.pijama
const POSES = {
  quieto: { hI: 8, cI: 6, hD: -8, cD: -6, pI: 2, rI: 0, pD: -2, rD: 0, tronco: 0 },
  brazosArriba: { hI: 160, cI: 10, hD: -160, cD: -10, pI: 6, rI: 0, pD: -6, rD: 0, tronco: 0 },
  susto: { hI: 120, cI: 50, hD: -120, cD: -50, pI: 12, rI: 6, pD: -12, rD: -6, tronco: -6 },
  senala: { hI: 10, cI: 6, hD: -95, cD: 0, pI: 4, rI: 0, pD: -4, rD: 0, tronco: 0 },
  manosCara: { hI: 150, cI: 120, hD: -150, cD: -120, pI: 4, rI: 0, pD: -4, rD: 0, tronco: 4 },
  agachado: { hI: 40, cI: 60, hD: -40, cD: -60, pI: 60, rI: -100, pD: -60, rD: 100, tronco: 14 },
};
L.ciclo = (k, vel = 1.6, amp = 1) => { const f = k * vel * Math.PI * 2, s = Math.sin(f), c = Math.cos(f);
  return { hI: -34 * s * amp, cI: -24 - 14 * amp, hD: 34 * s * amp, cD: 24 + 14 * amp, pI: 30 * s * amp, rI: Math.max(0, -c) * -50 * amp, pD: -30 * s * amp, rD: Math.max(0, c) * -50 * amp,
    tronco: 4 * amp, bote: Math.abs(s) * 18 * amp }; };
L.correr = (k, vel = 2.6) => ({ ...L.ciclo(k, vel, 1.7), tronco: 14 });
const mezclaPose = (a, b, t) => { const r = {}; for (const x in a) r[x] = L.lerp(a[x] || 0, (b[x] ?? a[x]) || 0, t); return r; };
L.mezclaPose = (a, b, t) => mezclaPose(typeof a === "string" ? POSES[a] : a, typeof b === "string" ? POSES[b] : b, L.eio(t));
const cabeza = (o) => {
  const k = o.k || 0, mira = o.mira || 0, cara = o.cara || "normal", parpa = o.parpa ?? ((k % 3.1) < .1 ? 1 : 0), PELO = o.pelo || P.pelo;
  const ojoR = cara === "susto" || cara === "asombro" ? 21 : 15, ojoH = ojoR * (1 - parpa), mx = mira * 26;
  const ceja = { normal: [0, 0], susto: [-18, 8], miedo: [-6, -14], sonrisa: [-4, 0], asombro: [-20, 0], enfado: [6, 16], llanto: [-8, -16] }[cara] || [0, 0];
  const boca = { normal: `<path d="M-22 -88 Q 0 -78 22 -88" stroke="#1a1030" stroke-width="8" fill="none" stroke-linecap="round"/>`,
    susto: `<ellipse cx="0" cy="-80" rx="22" ry="${26 + Math.abs(L.osc(k, 3, 3))}" fill="#1a1030"/><ellipse cx="0" cy="-68" rx="13" ry="9" fill="#ff8fa3"/>`,
    asombro: `<ellipse cx="0" cy="-84" rx="13" ry="16" fill="#1a1030"/>`,
    miedo: `<path d="M-26 -80 q 7 -10 13 0 q 7 10 13 0 q 7 -10 13 0 q 7 10 13 0" stroke="#1a1030" stroke-width="7" fill="none" stroke-linecap="round"/>`,
    sonrisa: `<path d="M-30 -94 Q 0 -58 30 -94Z" fill="#1a1030"/><path d="M-20 -84 Q 0 -70 20 -84" fill="#ff8fa3"/>`,
    enfado: `<path d="M-22 -78 Q 0 -92 22 -78" stroke="#1a1030" stroke-width="8" fill="none" stroke-linecap="round"/>`,
    llanto: `<path d="M-26 -76 Q 0 -100 26 -76" stroke="#1a1030" stroke-width="8" fill="none" stroke-linecap="round"/>` }[cara] || "";
  return `<ellipse cx="-108" cy="-140" rx="20" ry="28" fill="${P.piel2}"/><ellipse cx="108" cy="-140" rx="20" ry="28" fill="${P.piel2}"/>
    <circle cx="0" cy="-150" r="110" fill="${P.piel}"/><path d="M-80 -70 Q 0 -30 80 -70 Q 60 -40 0 -38 Q -60 -40 -80 -70Z" fill="${P.piel2}" opacity=".35"/>
    <path d="M-114 -160 Q -112 -282 0 -272 Q 118 -286 116 -150 Q 80 -222 20 -214 Q 40 -250 -10 -236 Q -60 -232 -114 -160Z" fill="${PELO}"/>
    <circle cx="-62" cy="-108" r="18" fill="#ff8f8f" opacity=".35"/><circle cx="62" cy="-108" r="18" fill="#ff8f8f" opacity=".35"/>
    <rect x="${-60 + mx}" y="${-196 + ceja[0]}" width="44" height="10" rx="5" fill="${PELO}" transform="rotate(${ceja[1]} ${-38 + mx} -190)"/>
    <rect x="${16 + mx}" y="${-196 + ceja[0]}" width="44" height="10" rx="5" fill="${PELO}" transform="rotate(${-ceja[1]} ${38 + mx} -190)"/>
    <ellipse cx="${-38 + mx}" cy="-145" rx="${ojoR * .85}" ry="${ojoH}" fill="#1a1030"/><ellipse cx="${38 + mx}" cy="-145" rx="${ojoR * .85}" ry="${ojoH}" fill="#1a1030"/>
    ${parpa < .5 ? `<circle cx="${-33 + mx}" cy="-151" r="5" fill="#fff"/><circle cx="${43 + mx}" cy="-151" r="5" fill="#fff"/>` : ""}
    <g transform="translate(${mx * .6},0)">${boca}</g>
    ${cara === "llanto" ? [-1, 1].map((sg) => `<path d="M${sg * 38 + mx} -128 q 10 ${20 + (k * 120) % 60} 0 ${30 + (k * 120) % 60} q -10 -10 0 ${-30 - (k * 120) % 60}" fill="#7fd6ff" opacity=".85"/>`).join("") : ""}
    ${o.sudor ? `<path d="M96 -205 q 20 36 0 52 q -20 -16 0 -52z" fill="#9fe8ff" transform="translate(0,${(o.sudor % 1) * 50})" opacity="${L.cl(1.3 - (o.sudor % 1))}"/>` : ""}`;
};
L.chico = (x, y, s, o = {}) => {
  const k = o.k || 0, q = typeof o.pose === "string" ? POSES[o.pose] : (o.pose || POSES.quieto), est = o.estira || 1, lado = o.lado || 1;
  const ROPA = o.ropa || P.sudadera, ROPA2 = o.ropa2 || P.sudadera2, PANT = o.pant || "#2b3470", resp = L.osc(k, .35, 3), bote = q.bote || 0;
  const pierna = (sg, cad, rod) => `<g transform="translate(${sg * 46},-250) rotate(${cad})"><rect x="-30" y="-10" width="60" height="140" rx="28" fill="${PANT}"/>
      <g transform="translate(0,120) rotate(${rod})"><rect x="-27" y="-6" width="54" height="128" rx="26" fill="${PANT}"/><path d="M-34 108 Q -36 140 0 142 Q 58 144 62 122 Q 60 104 30 104 L -34 104Z" fill="#f4f4fb"/><rect x="-34" y="130" width="96" height="14" rx="7" fill="#c9cde8"/></g></g>`;
  const brazo = (sg, hom, codo) => `<g transform="translate(${sg * 112},-470) rotate(${hom})"><rect x="-27" y="-10" width="54" height="128" rx="26" fill="${ROPA2}"/>
      <g transform="translate(0,112) rotate(${codo})"><rect x="-25" y="-8" width="50" height="112" rx="24" fill="${ROPA}"/><circle cx="0" cy="112" r="29" fill="${P.piel}"/></g></g>`;
  return `<g transform="translate(${x},${y - bote * s}) scale(${s * lado},${s}) scale(${1 / Math.sqrt(est)},${est})">
    ${o.sombra === false ? "" : `<ellipse cx="0" cy="${bote + 4}" rx="${170 - bote * 2}" ry="26" fill="#000" opacity=".28"/>`}
    <g transform="rotate(${q.tronco || 0} 0 -250)">
      ${brazo(1, -(q.hD || 0) - 180 + 180, -(q.cD || 0))}${pierna(1, -(q.pD || 0), -(q.rD || 0))}
      ${pierna(-1, -(q.pI || 0), -(q.rI || 0))}
      <path d="M-128 -250 Q -136 -470 -60 -500 L 60 -500 Q 136 -470 128 -250 Q 0 -226 -128 -250Z" fill="${ROPA}"/>
      <path d="M-70 -500 Q 0 -430 70 -500" stroke="${ROPA2}" stroke-width="14" fill="none"/>
      <path d="M-12 -460 L -18 -380 M12 -460 L 18 -380" stroke="#fff" stroke-width="7" stroke-linecap="round" opacity=".8"/>
      <rect x="-70" y="-360" width="140" height="70" rx="30" fill="${ROPA2}" opacity=".55"/>
      ${brazo(-1, -(q.hI || 0), -(q.cI || 0))}
      <g transform="translate(${(o.mira || 0) * 20},${-470 + resp}) rotate(${(o.mira || 0) * 6 + (o.ladeo || 0)}) scale(.92)">${cabeza(o)}</g>
    </g></g>`;
};

// ---------- personaje de píxel (NPC de RPG, diseño propio) ----------
// Mapa de caracteres → colores; cada píxel mide «tam». Animación a 2 fotogramas como en los juegos antiguos.
const PIX = {
  ".": null, k: "#1a1030", s: "#f2b58b", S: "#c98a62", h: "#7a3e1d", H: "#a85a2a", g: "#3fbf4f", G: "#2a8a3a", y: "#ffd23f", w: "#ffffff", b: "#3b6fd8", B: "#2a4ea0", r: "#e04a3a", n: "#6b4a2b", o: "#ff9a3d", e: "#c9cde8", E: "#8a90b8", p: "#ff8fa3",
};
const NPC_A = [
  "....kkkkkk....", "...khhhhhhk...", "..khhHHHHhhk..", "..kssssssssk..", "..kskksskksk..", "..ksssssssk...", "...kssppssk...", "....kssssk....",
  "...kggggggk...", "..kgGggggGgk..", ".kgkgggggggkgk", ".ksk.gyyg.ksk.", "..k.kggggk.k..", "....kbbbbk....", "....kb..bk....", "....kn..nk....", "...kkn..nkk...",
];
const NPC_B = NPC_A.slice(0, 13).concat(["....kbbbbk....", "...kb....bk...", "...kn....nk...", "..kkn....nkk.."]);
const pintaPix = (mapa, tam, col) => mapa.map((fila, j) => [...fila].map((c, i) => (col && col[c] !== undefined ? col[c] : PIX[c]) ? `<rect x="${i * tam}" y="${j * tam}" width="${tam + .6}" height="${tam + .6}" fill="${(col && col[c]) || PIX[c]}"/>` : "").join("")).join("");
L.pix = (mapa, x, y, tam, col) => `<g transform="translate(${x - mapa[0].length * tam / 2},${y - mapa.length * tam})" shape-rendering="crispEdges">${pintaPix(mapa, tam, col)}</g>`;
L.npc = (x, y, tam, o = {}) => { const f = L.paso(o.k || 0, o.fps || 4) % 2, m = o.quieto ? NPC_A : (f ? NPC_B : NPC_A), bote = f ? -tam : 0;
  return `<g transform="translate(0,${bote})">${o.sombra === false ? "" : `<ellipse cx="${x}" cy="${y - bote}" rx="${tam * 6}" ry="${tam * 1.2}" fill="#000" opacity=".25"/>`}${L.pix(m, x, y, tam, o.col)}</g>`; };
L.GALLINA = ["...rr...", "..kwwk..", ".kwwkwk.", ".kwwwwwoo", "kwwwwwwk.", "kwwwwwwk.", ".kwwwwk..", "..k..k...", "..y..y..."];
L.HERRERO = ["...kkkk...", "..kssssk..", "..kskksk..", "..knnnnk..", ".knnnnnnk.", "kEEeeeeEEk", "kEkeeeekEk", "ks.eeee.sk", "...kbbk...", "...kbbk...", "..kk..kk.."];
L.MANO = ["....kk.kk.kk...", "...kssksskssk..", "...kssksskssk..", ".kkkssssssssk..", "kssksssssssssk.", "ksssssssssssk..", ".ksssssssssk...", "..kssssssssk...", "...kssssssk....", "...kSSSSSSk....", "...kSSSSSSk...."];

// ---------- efectos ----------
// Trozos con física (gravedad, rebote en el suelo y giro). piezas: n, x, y (origen), suelo, colores, fuerza
L.trozos = (k, o = {}) => { const n = o.n || 14, g = o.g || 2600, suelo = o.suelo ?? 1500, cols = o.cols || [P.amar, P.coral, P.cian];
  return [...Array(n)].map((_, i) => { const r = L.rnd(i + (o.sem || 0)), ang = (o.ang ?? -90) + (L.rnd(i + 7 + (o.sem || 0)) - .5) * (o.abre ?? 140), v = (o.fuerza || 1300) * (.5 + r);
    const vx = Math.cos(ang * Math.PI / 180) * v, vy = Math.sin(ang * Math.PI / 180) * v; let t = Math.max(0, k), x = o.x + vx * t, y = o.y + vy * t + g * t * t / 2;
    if (y > suelo) { const tc = (-vy + Math.sqrt(Math.max(0, vy * vy + 2 * g * (suelo - o.y)))) / g, dt = t - tc, vy2 = -(vy + g * tc) * .35; x = o.x + vx * tc + vx * .4 * dt; y = Math.min(suelo, suelo + vy2 * dt + g * dt * dt / 2); }
    const tam = (o.tam || 22) * (.6 + L.rnd(i + 3)), rot = (L.rnd(i + 5) - .5) * 900 * t, a = o.dura ? L.cl(1 - (t - o.dura + .3) / .3) : 1;
    return o.pixel ? `<rect x="${x - tam / 2}" y="${y - tam / 2}" width="${tam}" height="${tam}" fill="${cols[i % cols.length]}" opacity="${a}"/>`
      : `<rect x="${-tam / 2}" y="${-tam / 3}" width="${tam}" height="${tam * .66}" rx="${tam * .15}" fill="${cols[i % cols.length]}" opacity="${a}" transform="translate(${x},${y}) rotate(${rot})"/>`; }).join(""); };
L.lineasVel = (cx, cy, k, o = {}) => { const n = o.n || 22, r0 = o.r0 || 380, col = o.col || "#fff";
  return [...Array(n)].map((_, i) => { const a = i / n * Math.PI * 2 + L.rnd(i) * .2, r = r0 + ((k * 2200 + L.rnd(i + 2) * 900) % 900), l = 120 + L.rnd(i + 4) * 220;
    return `<path d="M${cx + Math.cos(a) * r} ${cy + Math.sin(a) * r} L ${cx + Math.cos(a) * (r + l)} ${cy + Math.sin(a) * (r + l)}" stroke="${col}" stroke-width="${4 + L.rnd(i + 6) * 8}" stroke-linecap="round" opacity="${o.a ?? .55}"/>`; }).join(""); };
L.onda = (x, y, k, o = {}) => { if (k < 0 || k > (o.dura || .6)) return ""; const e = L.eo(k / (o.dura || .6));
  return `<circle cx="${x}" cy="${y}" r="${(o.r || 380) * e}" fill="none" stroke="${o.col || "#fff"}" stroke-width="${(o.grosor || 40) * (1 - e) + 2}" opacity="${1 - e}"/>`; };
L.humo = (x, y, k, o = {}) => { if (k < 0) return ""; const n = o.n || 9, col = o.col || "#e9ecff", dura = o.dura || 1.2;
  return [...Array(n)].map((_, i) => { const a = i / n * Math.PI * 2, e = L.eo(k / dura), r = (o.r || 160) * e * (.7 + L.rnd(i) * .6);
    return `<circle cx="${x + Math.cos(a) * r}" cy="${y + Math.sin(a) * r * .55 - e * 40}" r="${(o.tam || 70) * (.5 + e) * (.7 + L.rnd(i + 3) * .5)}" fill="${col}" opacity="${.85 * (1 - e)}"/>`; }).join(""); };
L.brillos = (k, n, x, y, w, h, col = P.amar) => [...Array(n)].map((_, i) => { const tw = Math.abs(Math.sin(k * 3 + i * 1.7)), xx = x + L.rnd(i) * w, yy = y + L.rnd(i + 9) * h, r = 8 + tw * 16;
  return `<path d="M${xx} ${yy - r} L ${xx + r * .25} ${yy - r * .25} L ${xx + r} ${yy} L ${xx + r * .25} ${yy + r * .25} L ${xx} ${yy + r} L ${xx - r * .25} ${yy + r * .25} L ${xx - r} ${yy} L ${xx - r * .25} ${yy - r * .25}Z" fill="${col}" opacity="${.3 + .7 * tw}"/>`; }).join("");
L.bocadillo = (x, y, txt, o = {}) => { const tam = o.tam || 54, w = Math.max(220, txt.length * tam * .56 + 70), h = tam * 1.9, pix = o.pixel;
  return `<g transform="translate(${x},${y}) scale(${o.a ?? 1})">${pix ? `<rect x="${-w / 2 - 8}" y="${-h / 2 - 8}" width="${w + 16}" height="${h + 16}" fill="#1a1030"/><rect x="${-w / 2}" y="${-h / 2}" width="${w}" height="${h}" fill="#fff"/><path d="M-20 ${h / 2} h 40 l -30 40z" fill="#1a1030"/>`
    : `<rect x="${-w / 2}" y="${-h / 2}" width="${w}" height="${h}" rx="${h / 2}" fill="#fff" stroke="#000" stroke-width="8"/><path d="M-30 ${h / 2 - 4} l 10 50 l 40 -50z" fill="#fff" stroke="#000" stroke-width="8" stroke-linejoin="round"/><rect x="-34" y="${h / 2 - 14}" width="62" height="14" fill="#fff"/>`}
    ${L.texto(0, tam * .36, txt, tam, "#1a1030", { borde: false, fuente: pix ? "MONO" : "ID" })}</g>`; };
// Capas con paralaje: [{ z (0 lejos … 1 primer plano), svg }], cámara (cx, cy, zoom)
L.capas = (capas, cx, cy, zoom = 1) => capas.map((c) => { const z = c.z ?? 1, f = .35 + .65 * z, zz = 1 + (zoom - 1) * f;
  return `<g transform="translate(540,960) scale(${zz}) translate(${-540 - (cx - 540) * f},${-960 - (cy - 960) * f})" ${c.blur ? `filter="url(#desenfoque${c.blur})"` : ""}>${c.svg}</g>`; }).join("");
L.filtros = () => `<defs>${[4, 8, 14].map((b) => `<filter id="desenfoque${b}" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="${b}"/></filter>`).join("")}</defs>`;
L.viñeta = (a = .55) => `<defs><radialGradient id="vin"><stop offset=".55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity="${a}"/></radialGradient></defs><rect width="1080" height="1920" fill="url(#vin)"/>`;

// ---------- subtítulos (altura fija, en grupos de 3 palabras) ----------
const peso = (w) => Math.max(1, w.replace(/[^\wáéíóúñü]/gi, "").length / 4.2) + (/[.,…:?!»]$/.test(w) ? .5 : 0);
const SUB_Y = H.subY || 1330;
function subtitulo(tt) {
  const e = TRAMOS.find((x) => tt >= x.t0 && tt < x.t1 + .05); if (!e || e.sinSub) return "";
  const pal = e.f.split(" "), pesos = pal.map(peso), tot = pesos.reduce((a, b) => a + b, 0), dur = e.t1 - e.t0;
  let acc = 0; const ini = pesos.map((p) => { const r = acc; acc += p; return e.t0 + r / tot * dur * .95; });
  let i = 0; while (i + 1 < pal.length && tt >= ini[i + 1]) i++;
  let clave = false; const marca = pal.map((w) => { if (/^[«¿¡"]*\*/.test(w)) clave = true; const k = clave; if (/\*[.,…:?!»"]*$/.test(w)) clave = false; return k; });
  const g0 = Math.floor(i / 3) * 3, grupo = pal.slice(g0, g0 + 3);
  const html = grupo.map((w, j) => `<span class="${marca[g0 + j] ? "k" : ""}" style="opacity:${g0 + j <= i ? 1 : 0}">${w.replace(/\*/g, "")}</span>`).join(" ");
  const pop = 1 + .1 * (1 - L.cl((tt - ini[i]) / .12));
  return `<div class="sub" style="top:${SUB_Y}px;transform:scale(${pop})">${html}</div>`;
}
// Texto del gancho, visible desde el primer fotograma (arriba, dentro de la zona segura)
function gancho(tt) {
  if (!H.gancho || tt > (H.ganchoHasta || 2.4) + .25) return "";
  const a = 1 - L.cl((tt - (H.ganchoHasta || 2.4)) / .25), sac = tt < .5 ? L.osc(tt, 9, 6 * (1 - tt / .5)) : 0;
  const partes = H.gancho.split(/(\*[^*]+\*)/).filter(Boolean).map((p) => p.startsWith("*") ? `<span style="color:#ffd23f">${p.slice(1, -1)}</span>` : p).join("");
  return `<div style="position:absolute;left:60px;right:60px;top:${H.ganchoY || 250}px;text-align:center;font:900 ${H.ganchoTam || 104}px/1.02 'ID';letter-spacing:-.02em;color:#fff;-webkit-text-stroke:16px #000;paint-order:stroke fill;text-shadow:0 10px 0 rgba(0,0,0,.4);opacity:${a};transform:rotate(${sac * .3}deg) translateX(${sac}px)">${partes}</div>`;
}
// Cortes entre escenas
function corte(html, e, k) {
  const tipo = e.corte || (e === TRAMOS[0] ? "nada" : "golpe");
  if (tipo === "golpe" && k < .25) { const q = 1 - L.eo(k / .25); return `<div style="position:absolute;inset:0;transform:scale(${1 + .09 * q})">${html}</div><div style="position:absolute;inset:0;background:#fff;opacity:${.32 * L.cl(1 - k / .07)}"></div>`; }
  if (tipo === "barrido" && k < .3) { const q = 1 - L.eo(k / .3); return `<div style="position:absolute;inset:0;transform:translateX(${q * 420}px);filter:blur(${q * 18}px)">${html}</div>`; }
  if (tipo === "fundido" && k < .35) return `<div style="position:absolute;inset:0">${html}</div><div style="position:absolute;inset:0;background:#000;opacity:${1 - L.eo(k / .35)}"></div>`;
  return html;
}
// Final corto: la última escena sigue moviéndose, se oscurece y entra «CONTINUARÁ · PARTE N»
function fin(tt) {
  const e = TRAMOS[TRAMOS.length - 1], k = tt - FIN_T, F = H.fin || {};
  const escena = H.S[e.s](tt - e.t0, e.t1 - e.t0, { tt, e, final: k });
  const a = L.back(k / .35), grande = F.grande || H.siguiente || "PARTE 2";
  return escena + `<div style="position:absolute;inset:0;background:radial-gradient(circle at 50% 55%, rgba(5,3,15,.55), rgba(5,3,15,.88));opacity:${L.eo(k / .25)}"></div>`
    + L.svg(`${L.texto(540, 830, F.arriba || "CONTINUARÁ", 92, "#fff", { borde: 12, extra: `opacity="${L.eo(k / .2)}"` })}
      <g transform="translate(540,1010) scale(${a})">${L.texto(0, 0, grande, grande.length > 8 ? 150 : 200, P.amar, { borde: 16 })}</g>
      ${L.texto(540, 1130, F.abajo || "pillaojuegos.com", 52, "#fff", { borde: 8, fuente: "IB", extra: `opacity="${L.eo((k - .3) / .3)}"` })}`, "transparent");
}
// Grano
const gc = document.getElementById("grano").getContext("2d"), gimg = gc.createImageData(540, 960);
function grano(f) { const d = gimg.data; let s = f * 9301 + 49297; for (let i = 0; i < d.length; i += 4) { s = (s * 1103515245 + 12345) & 0x7fffffff; const v = s & 255; d[i] = d[i + 1] = d[i + 2] = v; d[i + 3] = 255; } gc.putImageData(gimg, 0, 0); }

window.render = window.renderAt = (tt) => {
  let html;
  if (tt >= FIN_T) html = fin(tt);
  else { const e = TRAMOS.find((x) => tt < x.t1 + .05) || TRAMOS[TRAMOS.length - 1], k = Math.max(0, tt - e.t0); html = corte(H.S[e.s](k, e.t1 - e.t0, { tt, e }), e, k) + subtitulo(tt) + gancho(tt); }
  document.getElementById("v").innerHTML = html; grano(Math.floor(tt * 30));
};
})();
