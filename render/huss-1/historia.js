// La web de Leo · «El espíritu del HUSS» · Parte 1: Las 3:00
window.HISTORIA = {
  titulo: "El espíritu del HUSS · 1/3", siguiente: "PARTE 2", musica: "m-misterio",
  musicaFin: (T) => T.dentro.t0 + .2,
  ESC: [
    { s: "reloj", subY: 1500, f: "Nunca abras Pillao a las *tres de la mañana*.", sfx: [[0, "latido", 1], [.9, "huss", 1]] },
    { s: "abre", subY: 1660, f: "Leo lo hizo… y desde la pantalla se oyó: *HUSS*.", sfx: [[0, "tecla", .4], [-1.9, "huss", 1.2]] },
    { s: "cursor", subY: 1500, f: "Con cada HUSS, el cursor se movía *solo*.", sfx: [[.1, "huss", 1.1], [-1.9, "huss", 1.1]] },
    { s: "precios", subY: 1560, f: "Los precios empezaron a *bajar*… cada vez que sonaba.", sfx: [[0, "huss", 1.1], [.9, "monedas", .4], [2, "huss", 1.1], [2.9, "monedas", .4]] },
    { s: "carrito", subY: 1560, f: "Y su carrito se llenó de juegos *sin tocar nada*.", sfx: [[0, "huss", 1.1], [.6, "ding", .5], [1.1, "ding", .5], [1.6, "ding", .5]] },
    { s: "webcam", subY: 1560, f: "Entonces se encendió *la webcam*.", sfx: [[.2, "encender", .7], [.5, "latido", 1]] },
    { s: "dentro", subY: 1620, f: "Y en la pantalla, detrás de Leo, ponía: «*Ya estoy dentro*».", sfx: [[.4, "tecla", .4], [-2.1, "huss", 1.6], [-.3, "golpe", 1]] },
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
S.reloj = (k, D) => { const { eo, P, svg, glow, texto, sacudida } = L(); const z = 1 + eo(k / D) * .15, [dx, dy] = sacudida(k, k > .9 && k < 1.6 ? .6 : 0);
  const parp = Math.floor(k * 2) % 2 ? 1 : .35;
  return svg(`<g transform="translate(${540 + dx},${800 + dy}) scale(${z})">${glow(0, 0, 520, P.coral, .35)}<rect x="-420" y="-200" width="840" height="400" rx="50" fill="#06040f"/><rect x="-420" y="-200" width="840" height="400" rx="50" fill="none" stroke="#2a1b3d" stroke-width="16"/>
    ${texto(0, 110, "3:00", 330, P.coral, { borde: false, extra: `opacity="${.6 + .4 * parp}"` })}</g>
    ${texto(540, 330, "NO ABRAS PILLAO", 92, "#fff", { borde: 10 })}${huss(k, .9, 540, 1240, 140)}`, "#05030b"); };
S.abre = (k, D) => { const { eo, lerp, P, cuarto, leo, cam, svg } = L(); const t = D - 1.9, sal = k > t ? 1 : 0;
  return svg(`<g transform="${cam(lerp(360, 330, eo(k / D)), lerp(1000, 900, eo(k / D)), lerp(1.3, 1.7, eo(k / D)), 540, 880)}">${cuarto(k, { parpadeo: sal, pantalla: (kk) => `<text x="0" y="20" text-anchor="middle" font-family="ID" font-size="58" fill="${P.amar}">pillao</text>` })}${leo(330, 1180, .9, { k, cara: sal ? "susto" : "normal", mira: sal ? -.4 : 0 })}</g>${huss(k, t, 540, 430, 150)}`, P.suelo); };
const pantallaWeb = (contenido) => (k) => L().monitor(540, 820, 940, 680, `<rect x="-470" y="-340" width="940" height="70" fill="#13254f"/><text x="-430" y="-292" font-family="ID" font-size="40" fill="${L().P.amar}">pillao</text>${contenido(k)}`);
const cursor = (x, y, s = 1) => `<path transform="translate(${x},${y}) scale(${s})" d="M0 0 L0 70 L18 54 L32 86 L46 80 L32 48 L56 48Z" fill="#fff" stroke="#000" stroke-width="5"/>`;
S.cursor = (k, D) => { const { eo, lerp, P, svg, glow } = L(); const a = eo((k - .2) / 1.3), b = eo((k - (D - 1.9)) / 1.2);
  const x = lerp(lerp(-250, 220, a), -300, b), y = lerp(lerp(-120, 60, a), 180, b) + Math.sin(k * 9) * 10;
  return svg(`${pantallaWeb((kk) => `${[0, 1, 2].map((i) => `<rect x="${-400 + i * 280}" y="-220" width="240" height="320" rx="18" fill="#1d3b73"/><rect x="${-380 + i * 280}" y="40" width="160" height="24" rx="12" fill="${P.menta}"/>`).join("")}${glow(x, y, 140, MORADO, .5)}${cursor(x, y, 1.3)}`)(k)}
    <g transform="translate(540,1420)"><rect x="-140" y="-60" width="280" height="140" rx="70" fill="#1a2250"/><circle cx="0" cy="-20" r="10" fill="#555c8c"/></g>
    ${huss(k, .1, 540, 300, 130, 6)}${huss(k, D - 1.9, 540, 300, 130, -6)}`, "#090d22"); };
S.precios = (k, D) => { const { P, svg, texto, glow } = L(); const juegos = [["Aventura espacial", 39.99], ["Carreras 2027", 59.99], ["Granja feliz", 24.99], ["Fútbol total", 69.99]];
  const paso = (k > 0 ? 1 : 0) + (k > 2 ? 1 : 0), f = (v) => (v * [1, .45, .08][Math.min(2, paso)]).toFixed(2).replace(".", ",");
  const filas = juegos.map(([n, p], i) => `<g transform="translate(0,${-170 + i * 120})"><rect x="-430" y="-48" width="860" height="96" rx="18" fill="#13254f"/><text x="-400" y="14" font-family="IB" font-size="40" fill="#dfe6ff">${n}</text>
    <text x="400" y="18" text-anchor="end" font-family="ID" font-size="54" fill="${paso ? MORADO : P.menta}">${f(p)} €</text></g>`).join("");
  return svg(`${pantallaWeb(() => filas + glow(0, 0, 500, MORADO, .12 * paso))(k)}${huss(k, 0, 540, 320, 130, -6)}${huss(k, 2, 540, 320, 130, 6)}`, "#090d22"); };
S.carrito = (k, D) => { const { eo, back, P, svg, texto, glow } = L(); const n = [.6, 1.1, 1.6, 2.1, 2.5].filter((t) => k > t).length;
  const cajas = [...Array(n)].map((_, i) => `<rect x="${-150 + (i % 3) * 100}" y="${-40 - Math.floor(i / 3) * 90}" width="86" height="110" rx="10" fill="${[P.coral, P.cian, P.amar, P.menta, MORADO][i]}" stroke="#000" stroke-width="5"/>`).join("");
  return svg(`${glow(540, 900, 600, MORADO, .25)}<g transform="translate(540,960) scale(1.6)">${cajas}<path d="M-260 -60 L -200 -60 L -160 120 L 180 120 L 220 0 L -180 0" stroke="#fff" stroke-width="22" fill="none" stroke-linejoin="round" stroke-linecap="round"/><circle cx="-130" cy="170" r="30" fill="#fff"/><circle cx="150" cy="170" r="30" fill="#fff"/></g>
    ${texto(540, 470, `CARRITO (${n})`, 110, P.amar, { borde: 10 })}${huss(k, 0, 540, 1440, 130, 6)}`, "#090d22"); };
const camVista = (k, conEsp, aEsp) => { const { P, leo, glow } = L();
  return `<rect x="-470" y="-340" width="940" height="680" fill="#141830"/><rect x="-470" y="80" width="940" height="260" fill="#0e1124"/>${conEsp ? espiritu(160, -10, 1.15, k, aEsp) : ""}<g transform="translate(-160,0)">${leo(0, 300, 1.35, { k, silla: false, cara: "normal" })}</g>
    <circle cx="-420" cy="-290" r="14" fill="${P.coral}" opacity="${Math.floor(k * 2) % 2 ? 1 : .3}"/><text x="-395" y="-278" font-family="ID" font-size="34" fill="#fff">REC</text><rect x="-470" y="-340" width="940" height="680" fill="#000" opacity=".18"/>`; };
S.webcam = (k, D) => { const { eo, P, svg, glow, lerp } = L(); const enc = eo((k - .2) / .4);
  return svg(`<g transform="translate(540,900) scale(${lerp(1, 1.08, eo(k / D))}) translate(-540,-900)">${L().monitor(540, 900, 940, 680, enc ? camVista(k, false) : "", enc)}<rect x="500" y="520" width="80" height="34" rx="17" fill="#0a0e22"/><circle cx="540" cy="537" r="10" fill="${enc ? P.menta : "#333"}"/>${enc ? glow(540, 537, 50, P.menta, .7) : ""}</g>`, "#05070f"); };
S.dentro = (k, D) => { const { eo, lerp, P, svg, texto, sacudida, glow } = L(); const tE = D - 2.1, ap = eo((k - tE) / .5), [dx, dy] = sacudida(k, k > D - .4 ? 1.2 : 0);
  const letras = "YA ESTOY DENTRO", nl = Math.min(letras.length, Math.floor(Math.max(0, k - .3) * 9));
  return svg(`<g transform="translate(${540 + dx},${900 + dy}) scale(${lerp(1, 1.25, eo((k - tE) / 2))}) translate(-540,-900)">${L().monitor(540, 900, 940, 680, camVista(k, true, ap) + `<text x="0" y="-220" text-anchor="middle" font-family="MONO" font-size="64" fill="${MORADO}" stroke="#000" stroke-width="6" paint-order="stroke">${letras.slice(0, nl)}${Math.floor(k * 3) % 2 ? "_" : ""}</text>`)}</g>
    ${huss(k, tE, 540, 360, 150, -4)}${k > D - .4 ? `<rect width="1080" height="1920" fill="${MORADO}" opacity="${.35 * (1 - (k - D + .4) / .4)}"/>` : ""}`, "#05070f"); };
})();
