// La web de Leo · «El espíritu del HUSS» · Parte 3: Un céntimo
window.HISTORIA = {
  titulo: "El espíritu del HUSS · 3/3", continua: "FIN… ¿O NO?", siguiente: "EL VOLCÁN", musica: "m-misterio",
  musicaFin: (T) => T.movil.t1 + .2,
  ESC: [
    { s: "reloj", subY: 1500, f: "Quedaban *tres minutos* para las tres.", sfx: [[0, "reloj", .8], [1.2, "latido", 1]] },
    { s: "busca", subY: 1560, f: "Leo buscó en Pillao, comparando *todas las tiendas*.", sfx: [...Array(6)].map((_, i) => [.2 + i * .25, "tecla", .4]) },
    { s: "encuentra", subY: 1560, f: "Y lo encontró: un juego a *un céntimo*.", sfx: [[.5, "ding", .8], [.6, "brillo", .8]] },
    { s: "grito", subY: 1640, f: "El espíritu gritó… y el juego *se lo tragó*.", sfx: [[0, "huss", 1.6], [.4, "whoosh2", .8], [1.2, "whoosh", .7], [-.5, "golpe", .8]] },
    { s: "calma", subY: 1640, f: "A las tres en punto, todo estaba *en calma*.", sfx: [[.3, "brillo", .5]] },
    { s: "movil", subY: 1620, f: "Hasta que su móvil se encendió… y sonó *HUSS*.", sfx: [[.4, "encender", .7], [-2, "huss", 1.6], [-.2, "golpe", 1]] },
  ],
};
(function () {
const S = HISTORIA.S = {};
const L = () => window.L;
const MORADO = "#9b5cff", MORADO2 = "#5a22c9";
// El espíritu: humo morado ondulante con ojos que brillan
const espiritu = (x, y, s, k, a = 1) => { const ola = (i) => Math.sin(k * 4 + i) * 18;
  return `<g transform="translate(${x},${y}) scale(${s})" opacity="${a}">${L().glow(0, -40, 260, MORADO, .55)}
    <path d="M-120 60 Q -150 -150 0 -190 Q 150 -150 120 60 ${[...Array(6)].map((_, i) => `Q ${100 - i * 40} ${120 + ola(i)} ${80 - i * 40} ${60 + ola(i + 2) * .5}`).join(" ")} Z" fill="${MORADO2}" opacity=".85"/>
    <path d="M-80 20 Q -100 -120 0 -150 Q 100 -120 80 20Z" fill="${MORADO}" opacity=".6"/>
    <ellipse cx="-42" cy="-70" rx="22" ry="${14 + Math.abs(Math.sin(k * 2)) * 6}" fill="#eaffff"/><ellipse cx="42" cy="-70" rx="22" ry="${14 + Math.abs(Math.sin(k * 2)) * 6}" fill="#eaffff"/>
    ${L().glow(-42, -70, 50, "#bff", .7)}${L().glow(42, -70, 50, "#bff", .7)}
    <path d="M-40 0 Q 0 ${30 + ola(1) * .5} 40 0" stroke="#1a0b3a" stroke-width="12" fill="none" stroke-linecap="round"/></g>`; };
// Rótulo «HUSS» que estalla y se va
const huss = (k, t0, x, y, tam = 150, rot = -8) => { const q = k - t0; if (q < 0 || q > 1.9) return ""; const e = L().back(Math.min(1, q / .25)), a = q > 1.4 ? 1 - (q - 1.4) / .5 : 1;
  return `<g transform="translate(${x + Math.sin(q * 40) * 6 * (1 - Math.min(1, q))},${y}) rotate(${rot}) scale(${e})" opacity="${a}">${L().texto(0, 0, "HUSS HUSS", tam, MORADO, { borde: tam * .1 })}</g>`; };
const pantallaWeb = (contenido) => (k) => L().monitor(540, 820, 940, 680, `<rect x="-470" y="-340" width="940" height="70" fill="#13254f"/><text x="-430" y="-292" font-family="ID" font-size="40" fill="${L().P.amar}">pillao</text>${contenido(k)}`);
const cursor = (x, y, s = 1) => `<path transform="translate(${x},${y}) scale(${s})" d="M0 0 L0 70 L18 54 L32 86 L46 80 L32 48 L56 48Z" fill="#fff" stroke="#000" stroke-width="5"/>`;

// Leo poseído: ojos morados brillando
const leoP = (x, y, s, k, o = {}) => { const { leo, glow } = L(); const ex = x + (o.mira || 0) * 24 * s, ey = y - 158 * s;
  return leo(x, y, s, { k, cara: o.cara || "normal", mira: o.mira || 0, silla: o.silla, brazos: o.brazos }) + `<circle cx="${ex - 40 * s}" cy="${ey}" r="${16 * s}" fill="#d9c2ff"/><circle cx="${ex + 40 * s}" cy="${ey}" r="${16 * s}" fill="#d9c2ff"/>` + glow(ex - 40 * s, ey, 60 * s, MORADO, .9) + glow(ex + 40 * s, ey, 60 * s, MORADO, .9); };
const bocadillo = (x, y, txt, a = 1) => `<g transform="translate(${x},${y}) scale(${a})"><rect x="-300" y="-80" width="600" height="160" rx="50" fill="#fff" stroke="#000" stroke-width="8"/><path d="M-60 76 L -110 150 L 10 76Z" fill="#fff" stroke="#000" stroke-width="8"/><rect x="-70" y="60" width="90" height="20" fill="#fff"/>${L().texto(0, 26, txt, 70, "#1a1030", { borde: false })}</g>`;

const reloj = (k, txt, col) => { const { P, glow, texto } = L(); return `${glow(0, 0, 500, col, .3)}<rect x="-420" y="-200" width="840" height="400" rx="50" fill="#06040f" stroke="#2a1b3d" stroke-width="16"/>${texto(0, 110, txt, 330, col, { borde: false })}`; };
S.reloj = (k, D) => { const { eo, P, svg, sacudida } = L(); const [dx, dy] = sacudida(k, .15);
  return svg(`<g transform="translate(${540 + dx},${800 + dy}) scale(${1 + eo(k / D) * .2})">${reloj(k, k < D * .5 ? "2:57" : "2:58", P.coral)}</g>`, "#05030b"); };
S.busca = (k, D) => { const { P, svg, glow, eo } = L(); const tiendas = ["Tienda A", "Tienda B", "Tienda C", "Tienda D", "Tienda E"], pre = [19.99, 7.49, 3.2, 0.99, 0.01];
  const n = Math.min(5, Math.floor(k * 2.2) + 1);
  const filas = tiendas.slice(0, n).map((t, i) => `<g transform="translate(0,${-190 + i * 110})"><rect x="-430" y="-44" width="860" height="88" rx="16" fill="${i == 4 ? "#16402f" : "#13254f"}"/><text x="-400" y="14" font-family="IB" font-size="40" fill="#dfe6ff">${t}</text><text x="400" y="16" text-anchor="end" font-family="ID" font-size="50" fill="${i == 4 ? P.menta : "#dfe6ff"}">${pre[i].toFixed(2).replace(".", ",")} €</text></g>`).join("");
  return svg(`${pantallaWeb(() => `<rect x="-430" y="-280" width="860" height="56" rx="28" fill="#fff"/><text x="-400" y="-240" font-family="IB" font-size="34" fill="#555">juego más barato</text>` + filas)(k)}${L().texto(540, 330, "COMPARANDO…", 100, P.amar, { borde: 10 })}`, "#090d22"); };
S.encuentra = (k, D) => { const { back, P, svg, glow, texto } = L(); const a = back(Math.min(1, Math.max(0, (k - .4) / .4)));
  return svg(`${glow(540, 860, 600, P.menta, .4 * a)}<g transform="translate(540,860) scale(${a})">${texto(0, 90, "0,01 €", 300, P.menta, { borde: 22 })}</g>${texto(540, 470, "EL MÁS BARATO", 100, "#fff", { borde: 10 })}`, "#06101a"); };
S.grito = (k, D) => { const { eo, P, svg, glow, sacudida, texto } = L(); const q = eo(Math.max(0, k - .6) / (D - 1)), [dx, dy] = sacudida(k, 1 - q * .5);
  const esp = espiritu(540 + dx, lerp(700, 1250, q), lerp(1.8, .05, q), k * 3, 1 - q * .3);
  return svg(`${[...Array(10)].map((_, i) => `<path d="M540 1300 Q ${540 + Math.cos(i + k * 6) * 500} ${1300 + Math.sin(i + k * 6) * 500} ${540 + Math.cos(i * .63 + k * 3) * 900} ${1300 + Math.sin(i * .63 + k * 3) * 900}" stroke="${MORADO}" stroke-width="10" fill="none" opacity=".35"/>`).join("")}
    <g transform="translate(540,1300)"><rect x="-150" y="-190" width="300" height="380" rx="20" fill="#13254f" stroke="#fff" stroke-width="10"/>${texto(0, 20, "0,01 €", 70, P.menta, { borde: false })}</g>${glow(540, 1300, 300, MORADO, .6)}${esp}${huss(k, 0, 540, 300, 160, -6)}`, "#07040f"); };
const lerp = (a, b, t) => a + (b - a) * t;
S.calma = (k, D) => { const { eo, P, cuarto, leo, cam, svg } = L();
  return svg(`<g transform="${cam(420, 1000, lerp(1.25, 1.4, eo(k / D)), 540, 900)}">${cuarto(k, { pantalla: () => `<text x="0" y="25" text-anchor="middle" font-family="ID" font-size="80" fill="${P.menta}">3:00</text>` })}${leo(330, 1180, .9, { k, cara: "sonrisa" })}</g>`, P.suelo); };
S.movil = (k, D) => { const { eo, P, svg, glow, sacudida, movil } = L(); const tE = D - 2, enc = k > .4, [dx, dy] = sacudida(k, k > tE ? .8 : 0);
  return svg(`${enc ? glow(540, 900, 600, MORADO, .35) : ""}<g transform="translate(${dx},${dy})">${movil(540, 900, 1.7, enc ? `<rect x="-130" y="-270" width="260" height="540" fill="#05030b"/>${espiritu(0, 60, .55, k, eo((k - tE) / .4))}<text x="0" y="-150" text-anchor="middle" font-family="ID" font-size="36" fill="${MORADO}">1 mensaje</text>` : `<rect x="-130" y="-270" width="260" height="540" fill="#05060c"/>`)}</g>
    ${huss(k, tE, 540, 330, 160, 5)}${k > D - .2 ? `<rect width="1080" height="1920" fill="${MORADO}" opacity=".35"/>` : ""}`, "#05030b"); };
})();
