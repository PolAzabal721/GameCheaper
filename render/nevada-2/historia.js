// La web de Leo · «La gran nevada» · Parte 2: El repartidor del hielo
window.HISTORIA = {
  titulo: "La gran nevada · 2/3", siguiente: "PARTE 3", musica: "m-juguete",
  musicaFin: (T) => T.regleta.t0 + .4,
  ESC: [
    { s: "pingu", subY: 1560, f: "Dentro del ordenador congelado había un *pingüino*.", sfx: [[0, "rotura", .8], [.1, "golpe", .7], [.5, "brillo", .6]] },
    { s: "gorra", subY: 1600, f: "Con gorra de repartidor y un *paquete* enorme.", sfx: [[.3, "sobre", .6]] },
    { s: "dice", subY: 1650, f: "«Traigo el juego más barato de *todo internet*», dijo.", sfx: [[0, "ding", .4]] },
    { s: "secador", subY: 700, f: "Leo intentó descongelarlo con el *secador*.", sfx: [[.2, "motor", .7]] },
    { s: "derrite", subY: 560, f: "Pero el hielo se derritió… *demasiado rápido*.", sfx: [[.3, "subida", .5]] },
    { s: "inunda", f: "Y el cuarto empezó a *inundarse*.", sfx: [[0, "whoosh2", .6], [.6, "subida", .5]] },
    { s: "regleta", subY: 1500, f: "Y la regleta seguía *enchufada*.", sfx: [[0, "latido", 1], [.4, "fallo", .7], [-1, "fallo", .9]] },
  ],
};
(function () {
const S = HISTORIA.S = {};
const L = () => window.L;
const burbuja = (x, y, w, h, txt, a, tam = 54) => `<g transform="translate(${x},${y}) scale(${a})"><rect x="${-w / 2}" y="${-h / 2}" width="${w}" height="${h}" rx="40" fill="#fff"/><path d="M-40 ${h / 2 - 2} l 30 70 l 40 -70Z" fill="#fff"/>
  ${txt.map((l, i) => `<text x="0" y="${-((txt.length - 1) * tam * .6) + i * tam * 1.2 + tam * .35}" text-anchor="middle" font-family="ID" font-size="${tam}" fill="#11183a">${l}</text>`).join("")}</g>`;
const trozos = (k, n = 14) => { const { P, rnd } = L(); return [...Array(n)].map((_, i) => { const a = rnd(i) * Math.PI * 2, v = 300 + rnd(i + 2) * 500, x = 540 + Math.cos(a) * v * k, y = 980 + Math.sin(a) * v * k + 900 * k * k, r = rnd(i + 5) * 360 * k;
  return `<rect x="${x - 30}" y="${y - 30}" width="${40 + rnd(i + 7) * 40}" height="${30 + rnd(i + 8) * 40}" fill="${P.hielo}" opacity=".85" transform="rotate(${r} ${x} ${y})"/>`; }).join(""); };
S.pingu = (k, D) => { const { eo, back, P, pinguino, glow, svg, nieve, fx } = L();
  return svg(`${glow(540, 960, 700, P.hielo, .35)}<g transform="translate(540,960) scale(${.6 + .5 * back(k / .5)})">${pinguino(0, 0, 1.6, { k })}</g>${trozos(Math.min(k, 1.2))}${nieve(k, 40, 30)}`, "#0c1438") + fx("snowflake-burst", 540, 1100, 5, k, .8); };
S.gorra = (k, D) => { const { eo, lerp, P, pinguino, glow, svg, nieve } = L();
  return svg(`${glow(540, 900, 600, P.coral, .12)}<g transform="translate(540,${lerp(980, 900, eo(k / D))}) scale(${lerp(1.5, 1.7, eo(k / D))})">${pinguino(0, 0, 1, { k, paquete: true })}</g>${nieve(k, 30, 30)}`, "#0c1438"); };
S.dice = (k, D) => { const { back, P, pinguino, svg } = L();
  return svg(`<g transform="translate(540,1180) scale(1.25)">${pinguino(0, 0, 1, { k, paquete: true })}</g>${burbuja(540, 470, 900, 330, ["Traigo el juego", "más barato de", "todo internet"], back(k / .35), 74)}`, "#0c1438"); };
S.secador = (k, D) => { const { eo, P, leo, torre, svg, glow, rnd, lerp } = L();
  const vapor = [...Array(18)].map((_, i) => { const q = (k * 1.3 + rnd(i)) % 1; return `<circle cx="${700 + q * 200 + Math.sin(q * 9 + i) * 30}" cy="${1050 - q * 520}" r="${24 + q * 60}" fill="#fff" opacity="${.35 * (1 - q)}"/>`; }).join("");
  const aire = [...Array(6)].map((_, i) => `<path d="M590 ${1330 + i * 22} q 50 ${Math.sin(k * 20 + i) * 16} 100 0 t 100 0" stroke="#fff" stroke-width="7" fill="none" opacity=".55"/>`).join("");
  return svg(`${glow(800, 1200, 460, P.hielo, .35)}<rect y="1500" width="1080" height="420" fill="${P.suelo}"/>
    ${torre(810, 1480, 1.5, { luz: "#7fa9d6", hielo: Math.max(.35, 1 - k / D * .7) })}
    ${leo(270, 1330, 1.15, { k, cara: "asombro", mira: 1, silla: false, brazos: "mesa" })}
    <g transform="translate(440,1400) rotate(-12)"><rect x="-30" y="-46" width="150" height="92" rx="34" fill="${P.coral}"/><rect x="-18" y="34" width="46" height="120" rx="18" fill="${P.coral}"/><rect x="115" y="-34" width="34" height="68" rx="9" fill="#2b2f5e"/></g>${aire}${vapor}`, P.pared); };
S.derrite = (k, D) => { const { eo, P, torre, svg, glow, agua, rnd } = L();
  const gotas = [...Array(22)].map((_, i) => { const q = (k * 1.6 + rnd(i)) % 1; return `<path d="M${380 + rnd(i + 1) * 320} ${1300 + q * 380} q 14 26 0 38 q -14 -12 0 -38z" fill="${P.hielo}"/>`; }).join("");
  return svg(`${glow(540, 1050, 520, P.hielo, .3)}${torre(540, 1300 + Math.sin(k * 50) * 3, 1.7, { luz: "#7fa9d6", hielo: Math.max(0, .6 - k / D * .8) })}${gotas}${agua(k, 80 + eo(k / D) * 380)}`, P.pared); };
S.inunda = (k, D) => { const { eo, lerp, P, cuarto, leo, agua, cam, svg, rnd } = L();
  const nivel = lerp(250, 760, eo(k / D)), cosas = [["#ffd23f", 0], ["#ff5a4e", 1], ["#2ee6a8", 2]].map(([c, i]) => `<rect x="${200 + i * 260 + Math.sin(k * 2 + i) * 30}" y="${1920 - nivel - 30 + Math.sin(k * 3 + i) * 10}" width="90" height="60" rx="10" fill="${c}" transform="rotate(${Math.sin(k * 2 + i) * 14} ${245 + i * 260} ${1920 - nivel})"/>`).join("");
  return svg(`<g transform="${cam(540, 1150, 1.05, 540, 900)}">${cuarto(k, { torre: { luz: P.cian } })}${leo(330, 1180 - Math.max(0, nivel - 600) * .4, .9, { k, cara: "susto", brazos: "arriba", silla: nivel < 600 })}${agua(k, nivel)}${cosas}</g>`, P.suelo); };
S.regleta = (k, D) => { const { eo, P, svg, agua, glow, fx, sacudida } = L();
  const nivel = 380 + eo(k / D) * 380, [dx, dy] = sacudida(k, k > D - 1 ? .7 : .15, 90);
  return svg(`<g transform="translate(${dx},${dy})">${glow(540, 1250, 500, P.amar, .2 + .2 * Math.abs(Math.sin(k * 12)))}
    <g transform="translate(540,1300)"><rect x="-380" y="-70" width="760" height="140" rx="40" fill="#e8ecf8"/>${[-240, -80, 80, 240].map((x, i) => `<g transform="translate(${x},0)"><rect x="-50" y="-44" width="100" height="88" rx="22" fill="#cfd5ea"/>${i < 3 ? `<rect x="-36" y="-36" width="72" height="72" rx="14" fill="${[P.coral, "#2b2f5e", P.cian][i]}"/><path d="M0 -36 C 0 -200, ${-200 + i * 160} -260, ${-260 + i * 200} -420" stroke="${[P.coral, "#2b2f5e", P.cian][i]}" stroke-width="22" fill="none"/>` : ""}</g>`).join("")}
      <circle cx="330" cy="0" r="16" fill="${P.coral}"/></g>${agua(k, nivel)}</g>`, P.pared) + fx("spark-arc", 500, 1260, 3, k * 1.4, .9) + fx("spark-arc", 700, 1240, 2.4, k * 1.2 + .5, .7); };
})();
