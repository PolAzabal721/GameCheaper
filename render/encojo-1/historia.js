// La web de Leo · «Cada rebaja me encoge» · Parte 1 (motor 2D + capa pro)
window.HISTORIA = {
  titulo: "Cada rebaja me encoge · 1/3", siguiente: "PARTE 2", musica: "m-juguete",
  gancho: "CADA REBAJA ME *ENCOGE*", ganchoHasta: 2.6,
  fin: { arriba: "CONTINUARÁ", grande: "PARTE 2", abajo: "¿Sobrevivirá al −90 %?" },
  ESC: [
    { s: "dedo", f: "Ayer Leo medía un metro setenta. Hoy, *nueve centímetros*.", sfx: [[.2, "whoosh", .5], [-1.4, "ding", .5]] },
    { s: "aviso", f: "Cada vez que un juego *baja de precio*…", corte: "barrido", sfx: [[.4, "ding", .8]] },
    { s: "pop", f: "…Leo *encoge* de golpe.", sfx: [[.25, "golpe", .7], [.85, "golpe", .7], [1.45, "golpe", .8], [.3, "brillo", .4], [.9, "brillo", .4], [1.5, "brillo", .4]] },
    { s: "lista", f: "Y esa noche, Pillao encontró *cincuenta ofertas*.", sfx: [[.2, "ding", .4], [.5, "ding", .4], [.8, "ding", .4], [1.1, "ding", .4], [1.4, "ding", .4], [1.7, "monedas", .5]] },
    { s: "aspiradora", f: "Entonces se encendió *la aspiradora*.", sfx: [[.1, "encendido", .8], [.3, "motor", .9]] },
    { s: "huye", f: "Leo corrió… y *saltó*.", sfx: [[0, "motor", .7], [-1, "whoosh2", .9]] },
    { s: "black", f: "Pero mañana empieza el *Black Friday*: menos noventa por ciento.", sfx: [[.1, "golpe", .9], [.5, "latido", 1.1], [1.6, "latido", 1.1], [-1, "golpe", 1]] },
  ],
};
(function () {
const S = HISTORIA.S = {};
const L = () => window.L;
const ROJO = "#ff3b4e";

// teclado gigante visto de frente desde la altura de Leo
const tecla = (x, y, w, h, txt) => `<g transform="translate(${x},${y})"><rect x="${-w / 2}" y="${-h / 2 + 18}" width="${w}" height="${h}" rx="26" fill="#0d1230"/><rect x="${-w / 2}" y="${-h / 2}" width="${w}" height="${h}" rx="26" fill="#2b3470"/><rect x="${-w / 2 + 14}" y="${-h / 2 + 10}" width="${w - 28}" height="${h - 34}" rx="18" fill="#36418a"/>${txt ? L().texto(0, 18, txt, 64, "#c9d2ff", { borde: false, fuente: "IB" }) : ""}</g>`;
const teclado = () => { const f1 = ["Q", "W", "E", "R", "T", "Y"], f2 = ["A", "S", "D", "F", "G", "H"];
  return `<rect x="-200" y="700" width="1480" height="700" rx="40" fill="#111633"/>${f1.map((t, i) => tecla(30 + i * 210, 820, 190, 170, t)).join("")}${f2.map((t, i) => tecla(90 + i * 210, 1010, 190, 170, t)).join("")}
    ${tecla(540, 1200, 900, 150, "")}`; };
const regla = (x, y, cm) => `<g transform="translate(${x},${y})"><rect x="-40" y="${-cm * 70 - 30}" width="80" height="${cm * 70 + 60}" rx="10" fill="#ffd23f"/>${[...Array(cm + 1)].map((_, i) => `<rect x="-40" y="${-i * 70}" width="${i % 5 ? 26 : 44}" height="6" fill="#1a1030"/>${L().texto(18, -i * 70 + 10, i, 26, "#1a1030", { borde: false, fuente: "IB" })}`).join("")}</g>`;

S.dedo = (k, D) => { const { svg, capas, chico, lerp, eo, entre, viñeta, filtros, glow, back } = L();
  // la cámara empieza pegada a Leo y se aleja hasta ver lo enorme que es todo
  const z = lerp(2.1, 1, eo(entre(k, .1, 1.8))), r = back(entre(k, D - 1.6, D - 1.2));
  return svg(filtros() + capas([
    { z: .2, svg: `<rect width="1080" height="1920" fill="#151d45"/>${glow(540, 400, 700, "#49e0ff", .25)}<rect x="-100" y="80" width="1280" height="560" rx="30" fill="#0a0e22"/><rect x="-60" y="120" width="1200" height="480" fill="#13254f"/>${L().texto(540, 420, "pillao", 200, "#ffd23f", { borde: false, extra: 'opacity=".5"' })}` },
    { z: .9, svg: teclado() },
    { z: 1, svg: chico(540, 1250, .62, { k, pose: "quieto", cara: k > 1.6 ? "asombro" : "normal", mira: .4 }) + `<g transform="translate(790,1250) scale(${r})">${regla(0, 0, 9)}</g>` },
  ], 540, 1050, z) + viñeta(.55), "#151d45"); };

S.aviso = (k, D) => { const { svg, cuarto, leo, cam, movil, texto, back, entre, P, glow } = L();
  const n = back(entre(k, .35, .7));
  const pantalla = `<rect x="-130" y="-270" width="260" height="540" fill="#0b1338"/><g transform="translate(0,-150) scale(${n * 1.05})"><rect x="-120" y="-60" width="240" height="120" rx="20" fill="#fff"/>${texto(-100, -20, "pillao", 30, P.amar, { borde: false, ancla: "start" })}${texto(-100, 20, "Baja de precio", 22, "#1a1030", { borde: false, fuente: "IB", ancla: "start" })}${texto(100, 40, "−20 %", 40, "#0e7340", { borde: false, ancla: "end" })}</g>`;
  return svg(`<g transform="${cam(380, 980, 1.35, 540, 900)}">${cuarto(k)}${leo(330, 1180, .9, { k, cara: "sonrisa", mira: .6, brazos: "mesa" })}</g>
    <g transform="translate(760,980) rotate(8)">${glow(0, 0, 400, P.amar, .3 * n)}${movil(0, 0, 1.15, pantalla)}</g>`, P.suelo); };

S.pop = (k, D) => { const { svg, capas, chico, humo, onda, viñeta, filtros, muelle } = L();
  // tres «pops»: en cada uno, Leo encoge con un rebote (muelle) y una nube de humo
  const tiempos = [.25, .85, 1.45], tams = [.8, .6, .42, .27];
  let n = 0; for (const t of tiempos) if (k > t) n++;
  const t0 = tiempos[n - 1] ?? 0, s = n ? tams[n - 1] + (tams[n] - tams[n - 1]) * muelle((k - t0) / .5, 7, 2.2) : tams[0];
  const humos = tiempos.map((t, i) => humo(540, 1235, k - t, { r: 260, tam: 40, n: 8, dura: .7, col: "#c9cde8" }) + onda(540, 1250 - tams[i + 1] * 380, k - t, { r: 420, col: "#ffd23f", grosor: 18 })).join("");
  const sudadera = n ? `<path d="M380 1250 Q 400 1180 470 1170 L 610 1170 Q 680 1180 700 1250Z" fill="#ff7a3d" opacity="${Math.min(1, n * .5)}"/>` : "";
  return svg(filtros() + capas([
    { z: .3, svg: `<g transform="translate(0,-130)">${L().cuarto(k)}</g>${L().glow(540, 900, 600, "#ffd23f", .12)}` },
    { z: 1, svg: sudadera + chico(540, 1250, s, { k, pose: n ? "susto" : "quieto", cara: n ? "susto" : "normal", estira: 1 + (n && k - t0 < .15 ? .25 : 0) }) + humos },
  ], 540, 1000, 1.02) + viñeta(.55), "#151d45"); };

S.lista = (k, D) => { const { svg, texto, back, entre, P, viñeta, chico, eo, fmtN } = L();
  const ofertas = [["Aventura espacial", 30], ["Carreras 2027", 50], ["Granja feliz", 75], ["Fútbol total", 40], ["Robots del lunes", 60]];
  const n = Math.round(eo(entre(k, .1, 1.9)) * 50);
  const filas = ofertas.map(([t, d], i) => { const a = back(entre(k, .15 + i * .3, .4 + i * .3));
    return `<g transform="translate(540,${560 + i * 140}) scale(${a},1)"><rect x="-420" y="-56" width="840" height="112" rx="22" fill="#13254f"/>${texto(-380, 14, t, 44, "#dfe6ff", { borde: false, ancla: "start" })}${texto(380, 18, "−" + d + " %", 54, P.menta, { borde: false, ancla: "end" })}</g>`; }).join("");
  return svg(`<rect width="1080" height="1920" fill="#08102e"/><rect width="1080" height="190" fill="#0b1338"/>${texto(80, 125, "pillao", 84, P.amar, { borde: false, ancla: "start" })}
    ${filas}
    <g transform="translate(880,1240)"><circle r="110" fill="${ROJO}"/>${texto(0, 28, n, 96, "#fff", { borde: false })}</g>${chico(220, 1250, .3 - n * .002, { k, pose: "susto", cara: "miedo", mira: .5 })}${viñeta(.45)}`, "#08102e"); };

// aspiradora robot gigante vista desde el suelo (diseño propio)
const aspiradora = (x, y, s, k, o = {}) => { const { glow } = L(), giro = k * 900;
  return `<g transform="translate(${x},${y}) scale(${s})">
    <ellipse cx="0" cy="20" rx="560" ry="70" fill="#000" opacity=".35"/>
    <rect x="-540" y="-230" width="1080" height="250" rx="120" fill="#8a90b8"/><rect x="-540" y="-250" width="1080" height="70" rx="35" fill="#c9cde8"/><path d="M-500 -170 Q 0 -200 500 -170" stroke="#fff" stroke-width="10" opacity=".35" fill="none"/>
    <rect x="-520" y="-120" width="1040" height="40" fill="#3a3f55"/>
    <circle cx="0" cy="-200" r="46" fill="${ROJO}"/>${glow(0, -200, 160, ROJO, .6 + .3 * Math.sin(k * 10))}
    <g transform="translate(470,0) rotate(${giro})">${[0, 60, 120, 180, 240, 300].map((a) => `<rect x="-6" y="-110" width="12" height="110" rx="6" fill="#8a90b8" transform="rotate(${a})"/>`).join("")}</g>
    <path d="M-540 -60 h 1080" stroke="#49e0ff" stroke-width="6" opacity=".4"/></g>`; };
S.aspiradora = (k, D) => { const { svg, capas, chico, lerp, eo, entre, viñeta, filtros, particulas, sacudida, mezclaPose } = L();
  const x = lerp(-600, 60, eo(entre(k, .2, D))), [dx, dy] = sacudida(k, .35, 40);
  return svg(filtros() + capas([
    { z: .3, svg: `<rect width="1080" height="1920" fill="#10142e"/><rect y="1250" width="1080" height="670" fill="#1b2147"/>${[...Array(9)].map((_, i) => `<rect x="${i * 140 - (k * 60) % 140}" y="1250" width="6" height="670" fill="#141a3e"/>`).join("")}` },
    { z: .9, svg: `<g transform="translate(${dx},${dy})">${aspiradora(x, 1250, 1, k)}</g>` + particulas(k, 30, 0, 1000, 600, 300, "#c9cde8", -200) },
    { z: 1, svg: chico(860, 1250, .5, { k, pose: mezclaPose("quieto", "susto", entre(k, .3, .6)), cara: k > .3 ? "susto" : "normal", mira: -.9 }) },
  ], 540, 1050, 1.05) + viñeta(.6), "#10142e"); };

S.huye = (k, D) => { const { svg, chico, correr, lerp, eo, entre, viñeta, lineasVel, sacudida } = L();
  // corre hacia la derecha con el suelo pasando a toda velocidad y salta al final (arco con gravedad)
  const tSal = D - 1, q = k - tSal, salto = q > 0 ? Math.max(0, 900 * q - 1600 * q * q) : 0, x = q > 0 ? 540 + q * 260 : 540;
  const [dx, dy] = sacudida(k, .3, 40);
  return svg(`<rect width="1080" height="1920" fill="#10142e"/><rect y="1250" width="1080" height="670" fill="#1b2147"/>
    ${[...Array(12)].map((_, i) => `<rect x="${((i * 140 - k * 1800) % 1680 + 1680) % 1680 - 300}" y="1250" width="10" height="670" fill="#141a3e"/>`).join("")}
    ${[...Array(10)].map((_, i) => `<rect x="${((i * 260 - k * 2600) % 2600 + 2600) % 2600 - 300}" y="${1100 + (i % 3) * 40}" width="200" height="8" rx="4" fill="#fff" opacity=".25"/>`).join("")}
    <g transform="translate(${dx},${dy})">${aspiradora(lerp(-300, -140, Math.sin(k * 2) * .5 + .5), 1250, .8, k)}</g>
    ${chico(x, 1250 - salto, .45, { k, pose: q > 0 ? { ...correr(k, 1), hI: 150, hD: -150, cI: 20, cD: -20 } : correr(k, 2.6), cara: "susto", mira: .8, estira: q > 0 && q < .15 ? 1.2 : 1 })}
    ${q > 0 ? `<g opacity=".6">${lineasVel(x, 1050 - salto, k, { r0: 260, n: 16 })}</g>` : ""}${viñeta(.6)}`, "#10142e"); };

S.black = (k, D, ctx) => { const { svg, texto, back, entre, glow, chico, viñeta, sacudida, muelle } = L();
  const a = back(entre(k, .05, .4)), late = 1 + .06 * Math.abs(Math.sin(k * 5)), cae = muelle(entre(k, 0, .8), 6, 1.6), [dx, dy] = sacudida(k, k > D - 1 && k < D - .7 ? 1 : 0);
  return svg(`<rect width="1080" height="1920" fill="#050508"/>${glow(540, 820, 760, ROJO, .3)}
    <g transform="translate(${540 + dx},${780 + dy}) scale(${a * late})"><rect x="-430" y="-330" width="860" height="560" rx="40" fill="#000" stroke="${ROJO}" stroke-width="14"/>
      ${texto(0, -170, "BLACK FRIDAY", 110, "#fff", { borde: false })}${texto(0, 110, "−90 %", 260, ROJO, { borde: 18 })}${texto(0, 190, "Mañana, en Pillao", 44, "#c9cde8", { borde: false, fuente: "IB" })}</g>
    ${chico(540, 1250, .22, { k, pose: "susto", cara: "susto", mira: 0, estira: 1 + (1 - cae) * .4 })}${viñeta(.7)}`, "#050508"); };
})();
