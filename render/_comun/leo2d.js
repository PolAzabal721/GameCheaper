// Motor de las historias 2D de Pillao («La web de Leo»): estilo plano vectorial, 1080×1920, determinista por tiempo.
// Cada parte define window.HISTORIA = { parte, titulo, siguiente, musica, ESC: [{ f, s, sfx }], S: { escena(k, D, ctx) } }
// y carga este archivo. Aquí: tiempos (con la voz de voz.json si existe), piezas de dibujo, subtítulos, grano, final y sonido.
// Efectos de píxel: hojas de pixelfx (MIT, patch-gg/pixelfx) en pixelfx/.
(function () {
const H = window.HISTORIA;
// ---------- tiempos ----------
const peso = (w) => Math.max(1, w.replace(/[^\wáéíóúñü]/gi, "").length / 4.2) + (/[.,…:?!»]$/.test(w) ? .5 : 0);
const durFrase = (f) => Math.max(1.9, .45 + f.split(" ").reduce((a, w) => a + peso(w), 0) * .25);
let VOZ = null;
if (!/sinvoz/.test(location.search)) try { const x = new XMLHttpRequest(); x.open("GET", "voz.json", false); x.send(); if (x.status == 200) VOZ = JSON.parse(x.responseText).d; } catch (e) {}
let t = 0; const TRAMOS = window.TRAMOS = [];
H.ESC.forEach((e, i) => { const d = VOZ && VOZ[i] ? VOZ[i] + .12 : (e.d || durFrase(e.f)); TRAMOS.push({ ...e, t0: t, t1: t + d }); t += d + .05; });
const FIN_T = t + .25; window.FIN_T = FIN_T;
window.DUR = Math.round((FIN_T + 2.3) * 30) / 30;
const T = window.T = Object.fromEntries(TRAMOS.map((e) => [e.s, e]));
window.SFX = [];
for (const e of TRAMOS) for (const [dt, nom, vol] of (e.sfx || [])) window.SFX.push([e.t0 + (dt < 0 ? (e.t1 - e.t0) + dt : dt), nom, vol ?? .8]);
window.SFX.push([FIN_T, "golpe", .8]);
window.MUSICA = H.musica || "m-misterio";
window.MUSICA_FIN = H.musicaFin ? H.musicaFin(T) : FIN_T;

// ---------- utilidades ----------
const L = window.L = {};
L.cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
L.eo = (x) => 1 - Math.pow(1 - L.cl(x), 3);
L.eio = (x) => { x = L.cl(x); return x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
L.back = (x) => { x = L.cl(x); const c = 1.70158 * 1.2; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };
L.lerp = (a, b, k) => a + (b - a) * k;
L.rnd = (s) => { const x = Math.sin(s * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
L.fmtN = (n) => Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".");
L.eur = (n) => n.toFixed(2).replace(".", ",") + " €";
const P = L.P = { noche: "#0b1026", pared: "#151d45", pared2: "#1b2558", suelo: "#0f1536", luna: "#fff1c9", cian: "#49e0ff", amar: "#ffd23f", coral: "#ff5a4e", menta: "#2ee6a8",
  piel: "#f2b58b", piel2: "#de9a72", sudadera: "#ff7a3d", sudadera2: "#e0622a", pelo: "#2a1b3d", madera: "#3a2a5e", cama: "#3c4fb8", sabana: "#e9ecff", nieve: "#eef6ff", hielo: "#a9e4ff", agua: "#2f7bff", bicho: "#1c1238" };
let gid = 0; const uid = () => "g" + (gid++);
L.glow = (x, y, r, col, a = .5) => { const id = uid(); return `<defs><radialGradient id="${id}"><stop offset="0" stop-color="${col}" stop-opacity="${a}"/><stop offset="1" stop-color="${col}" stop-opacity="0"/></radialGradient></defs><circle cx="${x}" cy="${y}" r="${r}" fill="url(#${id})"/>`; };
L.cam = (cx, cy, z, sx = 540, sy = 960, rot = 0) => `translate(${sx},${sy}) rotate(${rot}) scale(${z}) translate(${-cx},${-cy})`;
L.sacudida = (k, f = 1, vel = 70) => [Math.sin(k * vel) * 14 * f, Math.cos(k * vel * .87) * 8 * f];

// ---------- efectos de píxel (pixelfx) ----------
const FX = {};
L.fx = (nom, x, y, esc, tl, alpha = 1) => {
  if (!FX[nom]) { try { const r = new XMLHttpRequest(); r.open("GET", "pixelfx/" + nom + ".json", false); r.send(); FX[nom] = JSON.parse(r.responseText).meta.pixelfx; } catch (e) { return ""; } }
  const m = FX[nom], n = Math.floor(tl * m.fps); if (tl < 0 || (!m.loop && n >= m.frames)) return "";
  const i = m.loop ? n % m.frames : n, [w, h] = m.frameSize, cx = (i % m.columns) * w, cy = Math.floor(i / m.columns) * h;
  return `<div style="position:absolute;left:${x - m.pivot[0] * esc}px;top:${y - m.pivot[1] * esc}px;width:${w}px;height:${h}px;transform:scale(${esc});transform-origin:0 0;background:url(pixelfx/${nom}.png) -${cx}px -${cy}px;image-rendering:pixelated;opacity:${alpha};mix-blend-mode:screen;pointer-events:none"></div>`;
};

// ---------- piezas ----------
L.monitor = (x, y, w, h, contenido, brillo = 1, marco = "#0a0e22") => `<g transform="translate(${x},${y})">
  <rect x="${-w / 2 - 22}" y="${-h / 2 - 22}" width="${w + 44}" height="${h + 44}" rx="26" fill="${marco}"/>
  <rect x="${-w / 2}" y="${-h / 2}" width="${w}" height="${h}" rx="10" fill="#08142e"/>
  <rect x="${-w / 2}" y="${-h / 2}" width="${w}" height="${h}" rx="10" fill="${P.cian}" opacity="${.07 * brillo}"/>
  <svg x="${-w / 2}" y="${-h / 2}" width="${w}" height="${h}" overflow="hidden"><g transform="translate(${w / 2},${h / 2})">${contenido}</g></svg>
  <rect x="-34" y="${h / 2 + 22}" width="68" height="70" fill="${marco}"/><rect x="-120" y="${h / 2 + 88}" width="240" height="22" rx="11" fill="${marco}"/></g>`;
L.torre = (x, y, s = 1, o = {}) => {
  const r = o.resp || 0, sx = 1 + r * .07, sy = 1 + r * .05, luz = o.luz || P.menta, sac = o.sac || 0;
  const leds = [0, 1, 2].map((i) => `<circle cx="${-40 + i * 40}" cy="-150" r="11" fill="${luz}"/><circle cx="${-40 + i * 40}" cy="-150" r="28" fill="${luz}" opacity=".25"/>`).join("");
  const hielo = o.hielo ? `<rect x="-150" y="-300" width="300" height="320" rx="30" fill="${P.hielo}" opacity="${.55 * o.hielo}"/><path d="M-130 -280 L -40 -290 L -90 -200Z M60 -270 L 130 -250 L 110 -170Z" fill="#fff" opacity="${.6 * o.hielo}"/>` : "";
  return `<g transform="translate(${x + sac},${y}) scale(${s * sx},${s * sy})">
    <rect x="-120" y="-260" width="240" height="260" rx="22" fill="#2b3470"/><rect x="-120" y="-260" width="240" height="40" rx="18" fill="#36418a"/>
    ${leds}${[0, 1, 2, 3].map((i) => `<rect x="-80" y="${-100 + i * 22}" width="160" height="9" rx="4.5" fill="#1a2152"/>`).join("")}${hielo}</g>`;
};
L.cables = (x, y, k, mueve = 0) => [0, 1, 2].map((i) => { const a = Math.sin(k * 3 + i) * 30 * mueve; return `<path d="M${x - 90 + i * 60} ${y} C ${x - 150 + i * 40} ${y + 60 + a}, ${x - 260 + i * 30} ${y + 20 - a}, ${x - 320 + i * 20} ${y + 90}" stroke="${["#ff5a4e", "#49e0ff", "#ffd23f"][i]}" stroke-width="10" fill="none" stroke-linecap="round" opacity=".85"/>`; }).join("");
// Leo: cara = normal | susto | miedo | sonrisa | asombro ; mira = -1..1 ; brazos = mesa | arriba | cara | cadera
L.leo = (x, y, s, o = {}) => {
  const k = o.k || 0, mira = o.mira || 0, cara = o.cara || "normal", resp = Math.sin(k * 2.2) * 4, parpa = o.parpa ?? ((k % 3.3) < .11 ? 1 : 0);
  const ojoR = cara === "susto" || cara === "asombro" ? 20 : 15, ojoH = ojoR * (1 - parpa), mx = mira * 26;
  const ceja = { normal: [0, 0], susto: [-16, 8], miedo: [-6, -14], sonrisa: [-4, 0], asombro: [-18, 0] }[cara] || [0, 0];
  const boca = { normal: `<path d="M-22 -88 Q 0 -78 22 -88" stroke="#1a1030" stroke-width="8" fill="none" stroke-linecap="round"/>`,
    susto: `<ellipse cx="0" cy="-82" rx="20" ry="26" fill="#1a1030"/><ellipse cx="0" cy="-72" rx="12" ry="9" fill="#ff8fa3"/>`,
    asombro: `<ellipse cx="0" cy="-84" rx="13" ry="16" fill="#1a1030"/>`,
    miedo: `<path d="M-26 -80 q 7 -10 13 0 q 7 10 13 0 q 7 -10 13 0 q 7 10 13 0" stroke="#1a1030" stroke-width="7" fill="none" stroke-linecap="round"/>`,
    sonrisa: `<path d="M-30 -94 Q 0 -58 30 -94Z" fill="#1a1030"/><path d="M-20 -84 Q 0 -70 20 -84" fill="#ff8fa3"/>` }[cara];
  const br = o.brazos || "mesa", ROPA = o.ropa || P.sudadera, ROPA2 = o.ropa2 || P.sudadera2, PELO = o.pelo || P.pelo;
  const brazo = (lado) => { const sg = lado; let ang = { mesa: 14, arriba: -150, cara: -120, cadera: 40 }[br] * sg; if (br === "arriba") ang += Math.sin(k * 14 + lado) * 10;
    return `<g transform="translate(${sg * 112},0) rotate(${ang})"><rect x="-26" y="0" width="52" height="${br === "cara" ? 140 : 170}" rx="26" fill="${ROPA2}"/><circle cx="0" cy="${br === "cara" ? 150 : 178}" r="28" fill="${P.piel}"/></g>`; };
  return `<g transform="translate(${x},${y + resp * .3}) scale(${s})">
    ${o.silla === false ? "" : `<rect x="-150" y="-60" width="300" height="250" rx="40" fill="#2b2f5e"/>`}
    <path d="M-125 250 Q -130 -10 -60 -40 L 60 -40 Q 130 -10 125 250Z" fill="${ROPA}"/>
    <path d="M-70 -40 Q 0 30 70 -40" stroke="${ROPA2}" stroke-width="14" fill="none"/>
    <path d="M-12 0 L -18 80 M12 0 L 18 80" stroke="#fff" stroke-width="7" stroke-linecap="round" opacity=".8"/>
    ${o.silla === false ? "" : `<rect x="-170" y="230" width="340" height="44" rx="22" fill="#363b75"/><rect x="-12" y="274" width="24" height="110" fill="#2b2f5e"/><rect x="-110" y="374" width="220" height="20" rx="10" fill="#2b2f5e"/>`}
    ${br !== "cara" ? brazo(-1) + brazo(1) : ""}
    <g transform="translate(${mira * 24},${resp}) rotate(${mira * 7 + (o.ladeo || 0)})">
      <ellipse cx="-108" cy="-140" rx="20" ry="28" fill="${P.piel2}"/><ellipse cx="108" cy="-140" rx="20" ry="28" fill="${P.piel2}"/>
      ${o.pelolargo ? `<path d="M-120 -170 Q -150 40 -95 60 L 95 60 Q 150 40 120 -170Z" fill="${PELO}"/>` : ""}
      <circle cx="0" cy="-150" r="110" fill="${P.piel}"/>
      <path d="M-114 -160 Q -112 -282 0 -272 Q 118 -286 116 -150 Q 80 -222 20 -214 Q 40 -250 -10 -236 Q -60 -232 -114 -160Z" fill="${PELO}"/>
      <circle cx="-62" cy="-108" r="18" fill="#ff8f8f" opacity=".35"/><circle cx="62" cy="-108" r="18" fill="#ff8f8f" opacity=".35"/>
      <rect x="${-60 + mx}" y="${-196 + ceja[0]}" width="44" height="10" rx="5" fill="${PELO}" transform="rotate(${ceja[1]} ${-38 + mx} -190)"/>
      <rect x="${16 + mx}" y="${-196 + ceja[0]}" width="44" height="10" rx="5" fill="${PELO}" transform="rotate(${-ceja[1]} ${38 + mx} -190)"/>
      <ellipse cx="${-38 + mx}" cy="-145" rx="${ojoR * .85}" ry="${ojoH}" fill="#1a1030"/><ellipse cx="${38 + mx}" cy="-145" rx="${ojoR * .85}" ry="${ojoH}" fill="#1a1030"/>
      ${parpa < .5 ? `<circle cx="${-33 + mx}" cy="-151" r="5" fill="#fff"/><circle cx="${43 + mx}" cy="-151" r="5" fill="#fff"/>` : ""}
      <g transform="translate(${mx * .6},0)">${boca}</g>
      ${o.sudor ? `<path d="M96 -205 q 20 36 0 52 q -20 -16 0 -52z" fill="#9fe8ff" transform="translate(0,${(o.sudor % 1) * 50})" opacity="${L.cl(1.3 - (o.sudor % 1))}"/>` : ""}
    </g>
    ${br === "cara" ? `<g transform="translate(${mira * 24},0)"><circle cx="-60" cy="-96" r="34" fill="${P.piel}"/><circle cx="60" cy="-96" r="34" fill="${P.piel}"/></g>` : ""}
  </g>`;
};
L.carta = (x, y, s, o = {}) => { const k = o.k || 0, brillo = o.brillo || 0, rot = o.rot || 0, c = o.color || "#7b4dff";
  return `<g transform="translate(${x},${y}) rotate(${rot}) scale(${s})">${brillo ? L.glow(0, 0, 420, P.amar, .45 * brillo) : ""}
    <rect x="-150" y="-210" width="300" height="420" rx="22" fill="#f6d36b"/><rect x="-134" y="-194" width="268" height="388" rx="14" fill="${c}"/>
    <rect x="-118" y="-170" width="236" height="200" rx="10" fill="#1b1640"/>${o.dibujo || `<circle cx="0" cy="-70" r="60" fill="${P.amar}" opacity=".9"/>`}
    <rect x="-118" y="50" width="236" height="22" rx="8" fill="#fff" opacity=".85"/><rect x="-118" y="86" width="170" height="14" rx="7" fill="#fff" opacity=".5"/><rect x="-118" y="110" width="200" height="14" rx="7" fill="#fff" opacity=".5"/>
    ${brillo ? `<path d="M-150 ${-210 + ((k * 300) % 620)} l 300 -160 v 60 l -300 160z" fill="#fff" opacity=".35"/>` : ""}
    ${o.ojo !== undefined ? `<g transform="translate(0,-70)"><ellipse rx="26" ry="${26 * (1 - o.ojo)}" fill="#fff"/><circle r="12" fill="#1a1030" opacity="${1 - o.ojo}"/>${o.ojo > .5 ? `<path d="M-26 0 Q 0 14 26 0" stroke="#fff" stroke-width="7" fill="none" stroke-linecap="round"/>` : ""}</g>` : ""}</g>`; };
L.dragon = (x, y, s, o = {}) => { const k = o.k || 0, ala = Math.sin(k * 7) * 18, boca = o.boca || 0;
  return `<g transform="translate(${x},${y}) scale(${s})">
    <g transform="rotate(${-20 - ala} -40 -40)"><path d="M-40 -40 L -260 -190 L -210 -60 L -280 -40 L -150 20Z" fill="#5b2fd6"/></g>
    <g transform="rotate(${20 + ala} 40 -40)"><path d="M40 -40 L 260 -190 L 210 -60 L 280 -40 L 150 20Z" fill="#5b2fd6"/></g>
    <path d="M60 120 Q 220 160 230 60 Q 240 0 200 -10" stroke="#7b4dff" stroke-width="40" fill="none" stroke-linecap="round"/>
    <ellipse cx="0" cy="40" rx="120" ry="130" fill="#7b4dff"/><ellipse cx="0" cy="70" rx="70" ry="90" fill="#c9b6ff"/>
    <g transform="translate(0,-110)"><ellipse rx="110" ry="90" fill="#7b4dff"/><path d="M-60 -70 l -20 -60 l 50 40Z M60 -70 l 20 -60 l -50 40Z" fill="${P.amar}"/>
      <ellipse cx="-40" cy="-10" rx="22" ry="26" fill="#fff"/><ellipse cx="40" cy="-10" rx="22" ry="26" fill="#fff"/><circle cx="-36" cy="-6" r="11" fill="#1a1030"/><circle cx="44" cy="-6" r="11" fill="#1a1030"/>
      <path d="M-50 40 Q 0 ${50 + 50 * boca} 50 40" stroke="#1a1030" stroke-width="10" fill="${boca > .2 ? "#3a0d24" : "none"}" stroke-linecap="round"/></g>
    ${boca > .5 ? `<g transform="translate(0,-60)">${[...Array(6)].map((_, i) => `<circle cx="${(i - 2.5) * 30}" cy="${-40 - ((k * 300 + i * 50) % 300)}" r="${18 + (i % 3) * 8}" fill="${["#ff7a3d", P.amar, P.coral][i % 3]}" opacity=".85"/>`).join("")}</g>` : ""}</g>`; };
L.bloque = (x, y, w, h, col, o = {}) => { const n = Math.max(1, Math.round(w / 60));
  return `<g transform="translate(${x},${y}) rotate(${o.rot || 0})"><rect x="${-w / 2}" y="${-h / 2}" width="${w}" height="${h}" rx="6" fill="${col}"/><rect x="${-w / 2}" y="${h / 2 - 10}" width="${w}" height="10" fill="#000" opacity=".15"/>
    ${[...Array(n)].map((_, i) => `<rect x="${-w / 2 + (i + .5) * w / n - 16}" y="${-h / 2 - 14}" width="32" height="16" rx="5" fill="${col}"/><rect x="${-w / 2 + (i + .5) * w / n - 16}" y="${-h / 2 - 14}" width="32" height="5" rx="2" fill="#fff" opacity=".3"/>`).join("")}</g>`; };
// Figura de bloques: un robotito cuadrado (diseño propio)
L.figura = (x, y, s, o = {}) => { const k = o.k || 0, c = o.color || P.coral, paso = Math.sin(k * 10) * (o.anda ? 14 : 0);
  return `<g transform="translate(${x},${y + Math.abs(paso) * -.4}) scale(${s})">
    <rect x="-50" y="60" width="40" height="${80 + paso}" rx="8" fill="#2b2f5e"/><rect x="10" y="60" width="40" height="${80 - paso}" rx="8" fill="#2b2f5e"/>
    <rect x="-70" y="-60" width="140" height="130" rx="16" fill="${c}"/><rect x="-100" y="-50" width="34" height="100" rx="14" fill="${c}" transform="rotate(${o.saluda ? -140 + Math.sin(k * 12) * 20 : paso} -83 -45)"/><rect x="66" y="-50" width="34" height="100" rx="14" fill="${c}" transform="rotate(${-paso} 83 -45)"/>
    <rect x="-60" y="-170" width="120" height="110" rx="20" fill="#ffe08a"/><rect x="-20" y="-195" width="40" height="28" rx="8" fill="#ffe08a"/>
    <circle cx="-24" cy="-120" r="10" fill="#1a1030"/><circle cx="24" cy="-120" r="10" fill="#1a1030"/><path d="M-22 -88 Q 0 -72 22 -88" stroke="#1a1030" stroke-width="7" fill="none" stroke-linecap="round"/></g>`; };
// El bicho de debajo de la cama: una mancha de cables con ojos amarillos y dientes
L.bicho = (x, y, s, o = {}) => {
  const k = o.k || 0, boca = o.boca ?? .2, ojos = o.ojos ?? 1, feliz = o.feliz || 0, tamb = Math.sin(k * 3) * 6;
  const tent = [...Array(9)].map((_, i) => { const a = -Math.PI * .95 + i * Math.PI * .95 / 4 + Math.sin(k * 2.5 + i) * .15, r = 230 + Math.sin(k * 3 + i * 2) * 20;
    return `<path d="M0 0 Q ${Math.cos(a) * r * .6} ${Math.sin(a) * r * .6 + 40} ${Math.cos(a) * r} ${Math.sin(a) * r}" stroke="${["#ff5a4e", "#49e0ff", "#ffd23f", "#2ee6a8"][i % 4]}" stroke-width="16" fill="none" stroke-linecap="round" opacity=".9"/>`; }).join("");
  const dientes = [...Array(7)].map((_, i) => `<path d="M${-120 + i * 40} 20 l 20 ${30 * boca + 8} l 20 ${-30 * boca - 8}Z" fill="#fff"/>`).join("");
  return `<g transform="translate(${x},${y + tamb}) scale(${s})">${tent}
    <path d="M-230 60 Q -260 -200 0 -230 Q 260 -200 230 60 Q 120 120 0 100 Q -120 120 -230 60Z" fill="${P.bicho}"/>
    <path d="M-200 30 Q -220 -170 0 -195" stroke="#3a2a6e" stroke-width="14" fill="none" opacity=".7"/>
    ${[-1, 1].map((sg) => `<g transform="translate(${sg * 85},-90)"><ellipse rx="62" ry="${54 * ojos}" fill="${P.amar}"/><ellipse cx="${(o.mira || 0) * 16}" rx="${14 + 6 * feliz}" ry="${46 * ojos}" fill="#120600"/>${feliz ? `<path d="M-60 10 Q 0 -40 60 10" stroke="${P.bicho}" stroke-width="30" fill="none"/>` : ""}</g>`).join("")}
    <g transform="translate(0,${-10})"><path d="M-140 10 Q 0 ${10 + 170 * boca} 140 10 Q 0 ${30 + 60 * boca} -140 10Z" fill="#05020d"/>${dientes}</g>
    ${L.glow(-85, -90, 140, P.amar, .25 * ojos)}${L.glow(85, -90, 140, P.amar, .25 * ojos)}</g>`;
};
L.pinguino = (x, y, s, o = {}) => {
  const k = o.k || 0, b = Math.sin(k * 6) * 6;
  return `<g transform="translate(${x},${y + b}) scale(${s}) rotate(${Math.sin(k * 3) * 4})">
    <ellipse cx="0" cy="0" rx="150" ry="190" fill="#1b2040"/><ellipse cx="0" cy="30" rx="105" ry="150" fill="#fff"/>
    <ellipse cx="-150" cy="10" rx="34" ry="100" fill="#1b2040" transform="rotate(${20 + Math.sin(k * 8) * 15} -150 -60)"/><ellipse cx="150" cy="10" rx="34" ry="100" fill="#1b2040" transform="rotate(${-20 - Math.sin(k * 8) * 15} 150 -60)"/>
    <circle cx="-42" cy="-90" r="20" fill="#1a1030"/><circle cx="42" cy="-90" r="20" fill="#1a1030"/><circle cx="-36" cy="-96" r="6" fill="#fff"/><circle cx="48" cy="-96" r="6" fill="#fff"/>
    <path d="M-34 -52 L 0 -20 L 34 -52Z" fill="${P.amar}"/>
    <ellipse cx="-60" cy="185" rx="60" ry="22" fill="${P.amar}"/><ellipse cx="60" cy="185" rx="60" ry="22" fill="${P.amar}"/>
    <path d="M-120 -150 Q 0 -260 120 -150 L 130 -130 L -130 -130Z" fill="${P.coral}"/><rect x="-10" y="-160" width="160" height="26" rx="13" fill="${P.coral}"/>
    ${o.paquete ? `<g transform="translate(0,90) rotate(-4)"><rect x="-110" y="-70" width="220" height="140" rx="10" fill="#c98a4b"/><rect x="-14" y="-70" width="28" height="140" fill="#e6b47a"/></g>` : ""}
  </g>`;
};
L.movil = (x, y, s, contenido) => `<g transform="translate(${x},${y}) scale(${s})"><rect x="-150" y="-300" width="300" height="600" rx="44" fill="#0a0e22"/><rect x="-130" y="-270" width="260" height="540" rx="26" fill="#f2f4ff"/><svg x="-130" y="-270" width="260" height="540" overflow="hidden"><g transform="translate(130,270)">${contenido}</g></svg></g>`;
L.particulas = (k, n, x, y, w, h, col = "#fff", vel = 40, sem = 0) => [...Array(n)].map((_, i) => { const j = i + sem, yy = y + ((L.rnd(j) * h + k * vel * (.5 + L.rnd(j + 9))) % h), xx = x + L.rnd(j + 3) * w + Math.sin(k + j) * 12; return `<circle cx="${xx}" cy="${yy}" r="${2 + L.rnd(j + 5) * 4}" fill="${col}" opacity="${.15 + L.rnd(j + 2) * .45}"/>`; }).join("");
// Nieve en tres profundidades (cerca, grande y rápida; lejos, pequeña y lenta), con viento
L.nieve = (k, n = 80, viento = 60, x = 0, y = 0, w = 1080, h = 1920) => [...Array(n)].map((_, i) => { const z = .3 + L.rnd(i + 11) * .9, yy = y + ((L.rnd(i) * h + k * (60 + 160 * z)) % h), xx = x + ((L.rnd(i + 4) * w + k * viento * z + Math.sin(k * 1.5 + i) * 20 * z) % w + w) % w;
  return `<circle cx="${xx}" cy="${yy}" r="${2 + z * 9}" fill="${P.nieve}" opacity="${.35 + z * .55}"/>`; }).join("");
L.escarcha = (w, h, a) => { if (a <= 0) return ""; const ramas = [...Array(26)].map((_, i) => { const bx = L.rnd(i) > .5 ? (L.rnd(i + 1) > .5 ? -w / 2 : w / 2) : -w / 2 + L.rnd(i + 2) * w, by = L.rnd(i) > .5 ? -h / 2 + L.rnd(i + 3) * h : (L.rnd(i + 4) > .5 ? -h / 2 : h / 2), ang = Math.atan2(-by, -bx) + (L.rnd(i + 5) - .5), len = 60 + L.rnd(i + 6) * 160 * a;
  return `<path d="M${bx} ${by} l ${Math.cos(ang) * len} ${Math.sin(ang) * len} M${bx + Math.cos(ang) * len * .5} ${by + Math.sin(ang) * len * .5} l ${Math.cos(ang + .7) * len * .35} ${Math.sin(ang + .7) * len * .35}" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity="${.7 * a}"/>`; }).join("");
  return `<rect x="${-w / 2}" y="${-h / 2}" width="${w}" height="${h}" fill="${P.hielo}" opacity="${.35 * a}"/>${ramas}`; };
L.agua = (k, nivel, w = 1080) => nivel <= 0 ? "" : `<path d="M0 ${1920 - nivel} ${[...Array(13)].map((_, i) => `Q ${i * 90 + 45} ${1920 - nivel + Math.sin(k * 4 + i) * 14} ${(i + 1) * 90} ${1920 - nivel}`).join(" ")} L ${w} 1920 L 0 1920Z" fill="${P.agua}" opacity=".75"/>`;
// El cuarto de Leo (coordenadas del mundo: 1080×1920; la cámara se aplica fuera)
L.cuarto = (k, o = {}) => {
  const parp = o.parpadeo ? (L.rnd(Math.floor(k * 14)) > .55 ? .25 : 1) : 1, apag = o.apagado || 0;
  const ventana = o.ventana || ((kk) => `<circle cx="40" cy="-40" r="78" fill="${P.luna}"/><circle cx="74" cy="-64" r="70" fill="#0c1233"/>${[...Array(9)].map((_, i) => `<circle cx="${-150 + L.rnd(i) * 300}" cy="${-180 + L.rnd(i + 7) * 360}" r="${2 + L.rnd(i + 3) * 3}" fill="#fff" opacity="${.4 + .6 * Math.abs(Math.sin(kk * 2 + i))}"/>`).join("")}`);
  return `<rect width="1080" height="1920" fill="${P.pared}"/>
  <rect y="1380" width="1080" height="540" fill="${P.suelo}"/>
  <rect x="80" y="1560" width="420" height="80" rx="40" fill="#1a2250"/>
  <rect x="60" y="300" width="230" height="16" rx="8" fill="${P.madera}"/>${[0, 1, 2, 3].map((i) => `<rect x="${80 + i * 46}" y="${230 + (i % 2) * 14}" width="34" height="${70 - (i % 2) * 14}" rx="4" fill="${[P.coral, P.cian, P.amar, P.menta][i]}" opacity=".8"/>`).join("")}
  <g transform="translate(760,420)"><svg x="-170" y="-200" width="340" height="400" overflow="hidden"><rect width="340" height="400" fill="#0c1233"/><g transform="translate(170,200)">${ventana(k)}</g></svg>
    <rect x="-8" y="-200" width="16" height="400" fill="${P.pared2}"/><rect x="-170" y="-8" width="340" height="16" fill="${P.pared2}"/><rect x="-190" y="190" width="380" height="24" rx="10" fill="${P.pared2}"/></g>
  ${L.glow(330, 830, 520, P.cian, .22 * parp * (1 - apag))}
  <rect x="40" y="1020" width="600" height="34" rx="12" fill="${P.madera}"/><rect x="80" y="1054" width="30" height="330" fill="${P.madera}"/><rect x="570" y="1054" width="30" height="330" fill="${P.madera}"/>
  ${L.monitor(330, 830, 380, 240, o.pantalla ? o.pantalla(k) : `<rect x="-150" y="-80" width="300" height="34" rx="17" fill="#13254f"/><rect x="-150" y="-20" width="200" height="16" rx="8" fill="#1d3b73"/><rect x="-150" y="10" width="250" height="16" rx="8" fill="#1d3b73"/><rect x="-150" y="40" width="170" height="16" rx="8" fill="#1d3b73"/>`, parp * (1 - apag))}
  <rect x="${L.lerp(160, 175, .5 + .5 * Math.sin(k))}" y="1000" width="110" height="20" rx="6" fill="#0a0e22"/>
  <rect x="560" y="1200" width="520" height="150" rx="20" fill="${P.cama}"/><rect x="560" y="1160" width="520" height="70" rx="26" fill="${P.sabana}"/><rect x="900" y="1120" width="150" height="70" rx="30" fill="#fff"/>
  <rect x="560" y="1350" width="520" height="110" fill="#070a1c"/>
  <rect x="580" y="1350" width="22" height="120" fill="${P.madera}"/><rect x="1040" y="1350" width="22" height="120" fill="${P.madera}"/>
  ${o.sinTorre ? "" : L.torre(800, 1455, .55, o.torre || {})}
  ${o.sinTorre ? "" : L.cables(720, 1440, k, o.cables || 0)}
  ${apag ? `<rect width="1080" height="1920" fill="#02030a" opacity="${.88 * apag}"/>` : ""}`;
};
L.tarjeta = (x, y, w, h, html, a = 1) => `<g transform="translate(${x},${y}) scale(${a})"><rect x="${-w / 2}" y="${-h / 2}" width="${w}" height="${h}" rx="30" fill="#fff"/>${html}</g>`;
L.texto = (x, y, txt, tam, col = "#fff", o = {}) => `<text x="${x}" y="${y}" text-anchor="${o.ancla || "middle"}" font-family="${o.fuente || "ID"}" font-size="${tam}" fill="${col}" ${o.borde === false ? "" : `stroke="#000" stroke-width="${o.borde || tam * .08}" paint-order="stroke"`} ${o.extra || ""}>${txt}</text>`;
L.svg = (inner, fondo = P.noche) => `<svg width="1080" height="1920" style="position:absolute;inset:0"><rect width="1080" height="1920" fill="${fondo}"/>${inner}</svg>`;

// ---------- subtítulos palabra a palabra (grupos de 3, palabra clave entre *asteriscos* en amarillo) ----------
function subtitulo(tt) {
  const e = TRAMOS.find((x) => tt >= x.t0 && tt < x.t1 + .05); if (!e || e.sinSub) return "";
  const pal = e.f.split(" "), pesos = pal.map(peso), tot = pesos.reduce((a, b) => a + b, 0), dur = e.t1 - e.t0;
  let acc = 0; const ini = pesos.map((p) => { const r = acc; acc += p; return e.t0 + r / tot * dur * .95; });
  let i = 0; while (i + 1 < pal.length && tt >= ini[i + 1]) i++;
  let clave = false; const marca = pal.map((w) => { if (w.startsWith("*") || w.startsWith("«*") || w.startsWith("¿*")) clave = true; const k = clave; if (/\*[.,…:?!»]*$/.test(w)) clave = false; return k; });
  const g0 = Math.floor(i / 3) * 3, grupo = pal.slice(g0, g0 + 3);
  const html = grupo.map((w, j) => `<span class="${marca[g0 + j] ? "k" : ""}" style="opacity:${g0 + j <= i ? 1 : 0}">${w.replace(/\*/g, "")}</span>`).join(" ");
  const pop = 1 + .08 * (1 - L.cl((tt - ini[i]) / .12));
  return `<div class="sub" style="top:${e.subY || 1010}px;transform:scale(${pop})">${html}</div>`;
}
function fin(k) {
  const a = L.back(k / .45);
  return L.svg(`${L.glow(540, 960, 760, P.coral, .18)}
    ${L.texto(540, 860, H.continua || "CONTINUARÁ", 96, "#fff", { borde: false, extra: `opacity="${L.eo(k / .3)}"` })}
    <g transform="translate(540,1060) scale(${a})">${L.texto(0, 0, H.siguiente, H.siguiente.length > 7 ? 150 : 210, P.amar, { borde: 14 })}</g>
    ${L.texto(540, 1200, H.titulo, 46, "#c9d2ff", { borde: false, fuente: "IB", extra: `opacity="${L.eo((k - .25) / .4)}"` })}
    ${L.texto(540, 1620, H.web || "pillaojuegos.com", 38, "#8fa3ff", { borde: false, fuente: "IB", extra: `opacity="${L.eo((k - .4) / .4)}"` })}`);
}
// ---------- grano ----------
const gc = document.getElementById("grano").getContext("2d"), gimg = gc.createImageData(540, 960);
function grano(f) { const d = gimg.data; let s = f * 9301 + 49297; for (let i = 0; i < d.length; i += 4) { s = (s * 1103515245 + 12345) & 0x7fffffff; const v = s & 255; d[i] = d[i + 1] = d[i + 2] = v; d[i + 3] = 255; } gc.putImageData(gimg, 0, 0); }

window.render = window.renderAt = (tt) => {
  gid = 0; let html;
  if (tt >= FIN_T) html = fin(tt - FIN_T);
  else { const e = TRAMOS.find((x) => tt < x.t1 + .05) || TRAMOS[TRAMOS.length - 1]; html = H.S[e.s](Math.max(0, tt - e.t0), e.t1 - e.t0, { tt, e }) + subtitulo(tt); }
  document.getElementById("v").innerHTML = html; grano(Math.floor(tt * 30));
};
window.__ready = true;
if (!/grabar/.test(location.search)) { const t0 = performance.now(); const loop = () => { render(((performance.now() - t0) / 1000) % DUR); requestAnimationFrame(loop); }; loop(); }
})();
