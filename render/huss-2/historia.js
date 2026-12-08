// La web de Leo · «El espíritu del HUSS» · Parte 2: Poseído
window.HISTORIA = {
  titulo: "El espíritu del HUSS · 2/3", siguiente: "PARTE 3", musica: "m-misterio",
  musicaFin: (T) => T.reto.t0 + .2,
  ESC: [
    { s: "ojos", subY: 1600, f: "Desde esa noche, Leo ya no era *Leo*.", sfx: [[0, "latido", 1], [.6, "huss", 1.2]] },
    { s: "habla", subY: 1650, f: "Cada vez que hablaba, se le escapaba un *HUSS*.", sfx: [[.4, "huss", 1.1], [2.2, "huss", 1.1]] },
    { s: "compra", subY: 1560, f: "Y sus manos compraban juegos *a precio de risa*.", sfx: [[0, "huss", 1], [.8, "tecla", .5], [1.3, "ding", .6], [2, "tecla", .5], [2.4, "ding", .6]] },
    { s: "paquetes", subY: 1640, f: "En una sola noche llegaron *cien paquetes*.", sfx: [...Array(8)].map((_, i) => [.3 + i * .3, "golpe", .5]) },
    { s: "espejo", subY: 1640, f: "Leo se miró al espejo… y su reflejo *sonreía*.", sfx: [[.3, "latido", 1], [-1.9, "huss", 1.3]] },
    { s: "reto", subY: 1620, f: "Y escribió: «Si quieres echarme, encuentra *el juego más barato de internet*… antes de las tres».", sfx: [[.3, "tecla", .4], [-2.2, "huss", 1.6], [-.3, "golpe", 1]] },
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
S.ojos = (k, D) => { const { eo, lerp, P, svg, glow, sacudida } = L(); const z = lerp(1.3, 2.1, eo(k / D)), [dx, dy] = sacudida(k, k > .6 && k < 1.4 ? .5 : 0);
  return svg(`${glow(540, 800, 700, MORADO, .25)}<g transform="translate(${540 + dx},${900 + dy}) scale(${z}) translate(-540,-900)">${leoP(540, 1120, 1.4, k, { silla: false })}</g>${huss(k, .6, 540, 330, 150, -6)}`, "#07040f"); };
S.habla = (k, D) => { const { back, P, svg, glow, cuarto, cam } = L(); const b1 = k > .4 && k < 2.1 ? back((k - .4) / .3) : 0, b2 = k > 2.2 ? back((k - 2.2) / .3) : 0;
  return svg(`<g transform="${cam(330, 1000, 1.6, 540, 1000)}">${cuarto(k, { parpadeo: 1 })}</g>${leoP(540, 1350, 1.25, k, { silla: false, cara: "sonrisa" })}
    ${b1 ? bocadillo(540, 420, "Hola… HUSS", b1) : ""}${b2 ? bocadillo(540, 420, "¿Qué HUSS pasa?", b2) : ""}`, P.suelo); };
S.compra = (k, D) => { const { P, svg, glow, back } = L(); const c1 = k > .8, c2 = k > 2;
  const fila = (i, n, p, ok) => `<g transform="translate(0,${-150 + i * 170})"><rect x="-430" y="-70" width="860" height="140" rx="20" fill="#13254f"/><text x="-400" y="-8" font-family="IB" font-size="40" fill="#dfe6ff">${n}</text><text x="-400" y="44" font-family="ID" font-size="48" fill="${MORADO}">${p}</text>
    <rect x="150" y="-42" width="250" height="84" rx="42" fill="${ok ? P.menta : P.amar}"/><text x="275" y="16" text-anchor="middle" font-family="ID" font-size="38" fill="#0b1026">${ok ? "COMPRADO" : "COMPRAR"}</text></g>`;
  const cx = c2 ? 275 : c1 ? 275 : 0, cy = c2 ? 20 : c1 ? -150 : 200;
  return svg(`${pantallaWeb(() => fila(0, "Carreras 2027", "0,99 €", c1) + fila(1, "Fútbol total", "0,49 €", c2) + fila(2, "Aventura espacial", "0,20 €", false) + glow(cx, cy, 120, MORADO, .6) + cursor(cx, cy, 1.2))(k)}${huss(k, 0, 540, 320, 130, 6)}`, "#090d22"); };
S.paquetes = (k, D) => { const { P, svg, cuarto, cam, back, sacudida } = L(); const n = Math.min(24, Math.floor(Math.max(0, k - .3) * 9)), [dx, dy] = sacudida(k, n && n < 24 ? .3 : 0);
  const cajas = [...Array(n)].map((_, i) => { const c = i % 6, f = Math.floor(i / 6); return `<g transform="translate(${130 + c * 165 + (f % 2) * 40},${1500 - f * 120})"><rect x="-75" y="-60" width="150" height="120" rx="8" fill="#c8894e" stroke="#000" stroke-width="5"/><rect x="-12" y="-60" width="24" height="120" fill="#e9c07d"/></g>`; }).join("");
  return svg(`<g transform="translate(${dx},${dy})">${cuarto(k, {})}${cajas}</g>${L().texto(540, 640, `${Math.round(n * 100 / 24)} PAQUETES`, 110, P.amar, { borde: 10 })}`, P.suelo); };
S.espejo = (k, D) => { const { eo, P, svg, glow, leo } = L(); const t = D - 1.9, g = eo((k - t) / .4);
  return svg(`<rect x="200" y="300" width="680" height="1100" rx="340" fill="#2a1b3d"/><rect x="230" y="330" width="620" height="1040" rx="310" fill="#1a2348"/>${glow(540, 800, 400, MORADO, .3 * g)}
    <svg x="230" y="330" width="620" height="1040" overflow="hidden"><g transform="translate(-230,-330)">${g > .5 ? leoP(540, 1150, 1.3, k, { silla: false, cara: "sonrisa" }) : leo(540, 1150, 1.3, { k, silla: false })}${espiritu(720, 620, .9, k, g)}</g></svg>
    <path d="M300 420 l 60 -40 M760 1240 l 40 -50" stroke="#fff" stroke-width="10" opacity=".25" stroke-linecap="round"/>${huss(k, t, 540, 1540, 140, -4)}`, "#07040f"); };
S.reto = (k, D) => { const { eo, P, svg, sacudida, texto } = L(); const tE = D - 2.2, [dx, dy] = sacudida(k, k > D - .4 ? 1.2 : 0);
  const msg = ["SI QUIERES ECHARME,", "ENCUENTRA EL JUEGO", "MÁS BARATO DE INTERNET", "ANTES DE LAS 3:00"], tot = msg.join("").length; let quedan = Math.floor(Math.max(0, k - .3) * 22);
  const lineas = msg.map((m, i) => { const v = m.slice(0, Math.max(0, quedan)); quedan -= m.length; return `<text x="0" y="${-220 + i * 90}" text-anchor="middle" font-family="MONO" font-size="56" fill="${i == 3 ? P.coral : MORADO}">${v}</text>`; }).join("");
  return svg(`<g transform="translate(${540 + dx},${860 + dy}) scale(${1 + eo((k - tE) / 2) * .2}) translate(-540,-860)">${L().monitor(540, 860, 940, 680, `<rect x="-470" y="-340" width="940" height="680" fill="#05030b"/>${espiritu(0, 250, .6, k, eo((k - tE) / .5) * .9)}${lineas}`)}</g>
    ${huss(k, tE, 540, 330, 150, 5)}${k > D - .4 ? `<rect width="1080" height="1920" fill="${MORADO}" opacity="${.35 * (1 - (k - D + .4) / .4)}"/>` : ""}`, "#05070f"); };
})();
