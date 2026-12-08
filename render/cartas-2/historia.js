// Pillao Cartas · «La carta que guiñó un ojo» · Parte 2: El dragón sale de la carta
window.HISTORIA = {
  titulo: "La carta que guiñó un ojo · 2/3", siguiente: "PARTE 3", musica: "m-epica", web: "pillaocartas.com",
  musicaFin: (T) => T.ventana.t0 + .8,
  ESC: [
    { s: "sale", subY: 1600, f: "De la carta salió un *dragón*. Pequeño… pero un dragón.", sfx: [[0, "brillo", .9], [.3, "golpe", .7]] },
    { s: "estornuda", subY: 1600, f: "Estornudó, y todas las cartas de Nora *cobraron vida*.", sfx: [[.4, "golpe", .8], [.5, "cartas", .9]] },
    { s: "vuelan", f: "Volaban por el cuarto como un *huracán de papel*.", sfx: [[0, "whoosh", .7], [1, "whoosh2", .6]] },
    { s: "web", f: "Y en la web, todos los precios de cartas se volvieron *locos*.", sfx: [[.2, "fallo", .7], [.8, "monedas", .4]] },
    { s: "ventana", subY: 1550, f: "Entonces el dragón miró a Nora… y salió volando *por la ventana*.", sfx: [[-1.6, "rotura", 1], [-1.5, "whoosh", .8]] },
  ],
};
(function () {
const S = HISTORIA.S = {};
const L = () => window.L;
const NORA = { ropa: "#14b8a6", ropa2: "#0f8f82", pelo: "#5a2d1a", pelolargo: true };
const cartasVolando = (k, n, vel = 1) => { const { carta, rnd } = L(); return [...Array(n)].map((_, i) => { const a = k * vel * (1 + rnd(i)) + rnd(i + 3) * 6.28, r = 220 + rnd(i + 5) * 380, x = 540 + Math.cos(a) * r, y = 900 + Math.sin(a * 1.3) * r * .9;
  return carta(x, y, .32 + rnd(i + 8) * .2, { rot: a * 80, color: ["#7b4dff", "#ff5a4e", "#14b8a6", "#2f7bff"][i % 4] }); }).join(""); };
S.sale = (k, D) => { const { eo, back, lerp, P, carta, dragon, svg, glow, fx } = L();
  const sale = eo((k - .2) / .8);
  return svg(`${glow(540, 900, 700, P.amar, .3)}${carta(540, 1150, 1.2, { k, brillo: 1 - sale * .6 })}<g transform="translate(540,${lerp(1100, 720, sale)}) scale(${lerp(.2, 1.1, back((k - .2) / .8))})">${dragon(0, 0, 1, { k })}</g>`, "#120d2e") + fx("snowflake-burst", 540, 900, 5, k - .2, .8); };
S.estornuda = (k, D) => { const { eo, P, dragon, svg, glow, sacudida, fx } = L();
  const ach = k > .45, [dx, dy] = sacudida(k, ach ? Math.max(0, 1 - (k - .45) * 2) : 0);
  return svg(`<g transform="translate(${dx},${dy})">${glow(540, 800, 600, P.coral, ach ? .3 : .1)}<g transform="translate(540,820) scale(1.3) rotate(${ach ? 10 : -8})">${dragon(0, 0, 1, { k, boca: ach ? 1 : .1 })}</g>${ach ? cartasVolando(k - .45, 10, 2) : ""}</g>`, "#120d2e") + (ach ? fx("plasma-explosion", 540, 760, 4, k - .45, .7) : ""); };
S.vuelan = (k, D) => { const { P, cuarto, leo, cam, svg } = L();
  return svg(`<g transform="${cam(500, 1000, 1.15, 540, 900)}">${cuarto(k, { sinTorre: true })}${leo(330, 1180, .9, { k, ...NORA, cara: "susto", brazos: "arriba" })}</g>${cartasVolando(k, 22, 1.6)}`, P.suelo); };
S.web = (k, D) => { const { P, monitor, svg, rnd, glow } = L();
  const filas = [["Dragón dorado", 12], ["Hada del bosque", 4], ["Robot de fuego", 30], ["Gato astronauta", 8]].map(([n, p], i) => { const v = p * (1 + Math.sin(k * 9 + i * 2) * .9 + rnd(Math.floor(k * 8) + i) * 3);
    return `<g transform="translate(0,${-150 + i * 100})"><rect x="-400" y="-40" width="800" height="80" rx="16" fill="#13254f"/><text x="-370" y="14" font-family="IB" font-size="38" fill="#dfe6ff">${n}</text><text x="370" y="16" text-anchor="end" font-family="ID" font-size="46" fill="${Math.sin(k * 9 + i * 2) > 0 ? P.menta : P.coral}">${v.toFixed(2).replace(".", ",")} € ${Math.sin(k * 9 + i * 2) > 0 ? "▲" : "▼"}</text></g>`; }).join("");
  return svg(`${glow(540, 760, 700, P.coral, .15)}<g transform="translate(${Math.sin(k * 40) * 6},0)">${monitor(540, 760, 920, 640, `<text x="-400" y="-250" font-family="ID" font-size="42" fill="${P.cian}">PRECIOS DE CARTAS</text>${filas}`)}</g>`, "#120d2e"); };
S.ventana = (k, D) => { const { eo, lerp, P, dragon, svg, glow, rnd } = L();
  const va = eo((k - (D - 1.6)) / 1.2), roto = k > D - 1.6;
  const cristal = roto ? [...Array(16)].map((_, i) => { const q = k - (D - 1.6); return `<path d="M${540 + (rnd(i) - .5) * 300 + (rnd(i + 1) - .5) * 900 * q} ${700 + (rnd(i + 2) - .5) * 300 + q * q * 900} l 30 -10 l -10 40Z" fill="#cfe8ff" opacity=".8"/>`; }).join("") : "";
  return svg(`<g transform="translate(540,700)"><rect x="-260" y="-300" width="520" height="600" fill="#0c1233"/><circle cx="120" cy="-120" r="90" fill="${P.luna}"/>${roto ? "" : `<rect x="-260" y="-300" width="520" height="600" fill="#cfe8ff" opacity=".12"/>`}
    <rect x="-280" y="-320" width="560" height="640" fill="none" stroke="${P.pared2}" stroke-width="40"/></g>${cristal}
    <g transform="translate(${lerp(540, 820, va)},${lerp(1350, 420, va)}) scale(${lerp(1.2, .35, va)})">${dragon(0, 0, 1, { k, boca: .3 })}</g>`, P.pared); };
})();
