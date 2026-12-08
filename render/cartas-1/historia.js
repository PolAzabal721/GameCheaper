// Pillao Cartas · «La carta que guiñó un ojo» · Parte 1: Una entre un millón
window.HISTORIA = {
  titulo: "La carta que guiñó un ojo · 1/3", siguiente: "PARTE 2", musica: "m-fantasia", web: "pillaocartas.com",
  musicaFin: (T) => T.guino.t0 + .6,
  ESC: [
    { s: "brilla", subY: 1560, f: "Solo una carta entre un millón *brilla así*.", sfx: [[0, "brillo", .8], [.6, "golpe", .5]] },
    { s: "nora", f: "Nora compara precios de cartas desde su cuarto. Esa noche abrió un sobre de *un euro*.", sfx: [[-1.6, "sobre", .7]] },
    { s: "sobre", subY: 1560, f: "Dentro había una carta que nadie había visto *nunca*.", sfx: [[.2, "sobre", .7], [.7, "brillo", .9]] },
    { s: "precio", f: "En su web, el precio empezó a subir solo: cien… mil… *diez mil euros*.", sfx: [...Array(8)].map((_, i) => [.3 + i * .4, "monedas", .3]).concat([[-1, "golpe", .8]]) },
    { s: "guino", subY: 1560, f: "Entonces la carta abrió un ojo… y *le guiñó*.", sfx: [[0, "latido", 1], [-1, "ding", .7]] },
  ],
};
(function () {
const S = HISTORIA.S = {};
const L = () => window.L;
const NORA = { ropa: "#14b8a6", ropa2: "#0f8f82", pelo: "#5a2d1a", pelolargo: true };
const rayos = (cx, cy, k, a = 1) => [...Array(14)].map((_, i) => { const g = i / 14 * 360 + k * 20; return `<path d="M${cx} ${cy} l ${Math.cos(g * Math.PI / 180) * 900} ${Math.sin(g * Math.PI / 180) * 900} l ${Math.cos((g + 6) * Math.PI / 180) * 900 - Math.cos(g * Math.PI / 180) * 900} ${Math.sin((g + 6) * Math.PI / 180) * 900 - Math.sin(g * Math.PI / 180) * 900}Z" fill="#ffd23f" opacity="${.08 * a}"/>`; }).join("");
const dibujoDragon = `<g transform="translate(0,-60) scale(.38)">${""}</g>`;
S.brilla = (k, D) => { const { eo, back, P, carta, texto, svg, dragon } = L();
  return svg(`${rayos(540, 820, k)}<g transform="translate(540,820) scale(${1.4 + k * .05})">${carta(0, 0, 1, { k, brillo: 1, rot: Math.sin(k * 1.5) * 4, dibujo: `<g transform="translate(0,-60) scale(.34)">${dragon(0, 0, 1, { k })}</g>` })}</g>
    ${texto(540, 330, "1 ENTRE", 90, "#fff")}${texto(540, 460, "1.000.000", 160, P.amar, { borde: 12 })}`, "#120d2e"); };
S.nora = (k, D) => { const { eo, lerp, back, P, cuarto, leo, cam, svg, carta } = L();
  const q = eo((k - D * .55) / (D * .3));
  return svg(`<g transform="${cam(lerp(380, 340, q), lerp(1060, 1010, q), lerp(1.4, 1.8, q), 540, 820)}">${cuarto(k, { sinTorre: true })}${leo(330, 1180, .9, { k, ...NORA, cara: q > .5 ? "sonrisa" : "normal" })}
    <g transform="translate(330,1215) rotate(-8) scale(${back((k - D * .45) / .4)})"><rect x="-60" y="-80" width="120" height="160" rx="10" fill="#ff5a4e"/><rect x="-60" y="-80" width="120" height="30" rx="8" fill="#ffd23f"/><text x="0" y="20" text-anchor="middle" font-family="ID" font-size="40" fill="#fff">1 €</text></g></g>`, P.suelo); };
S.sobre = (k, D) => { const { eo, lerp, back, P, carta, svg, dragon, fx } = L();
  const abre = eo((k - .2) / .5), sube = eo((k - .6) / .8);
  return svg(`${rayos(540, 900, k, sube)}<g transform="translate(540,${lerp(1100, 820, sube)}) scale(${lerp(.6, 1.35, sube)})">${carta(0, 0, 1, { k, brillo: sube, dibujo: `<g transform="translate(0,-60) scale(.34)">${dragon(0, 0, 1, { k })}</g>` })}</g>
    <g transform="translate(540,1250)"><rect x="-220" y="-150" width="440" height="300" rx="16" fill="#ff5a4e"/><g transform="translate(-220,-150) rotate(${-150 * abre})"><rect x="0" y="-60" width="440" height="60" rx="10" fill="#ffd23f"/></g></g>`, "#120d2e") + fx("snowflake-burst", 540, 980, 5, k - .6, .7); };
S.precio = (k, D) => { const { eo, cl, P, monitor, svg, glow, rnd } = L();
  const p = Math.pow(eo(k / (D * .85)), 2.4), v = 1 + p * 9999, pts = [...Array(30)].map((_, i) => { const x = -380 + i * 26, y = 160 - Math.pow(i / 29, 3) * 330 * p - rnd(i) * 10; return `${x},${y}`; }).join(" ");
  const fmt = v >= 1000 ? L().fmtN(v) : v.toFixed(2).replace(".", ",");
  return svg(`${glow(540, 760, 700, P.menta, .2 + .2 * p)}${monitor(540, 760, 920, 640, `<text x="-400" y="-250" font-family="ID" font-size="42" fill="${P.cian}">CARTA SIN NOMBRE · PRECIO</text>
    <polyline points="${pts}" fill="none" stroke="${P.menta}" stroke-width="10" stroke-linejoin="round"/><text x="380" y="-150" text-anchor="end" font-family="ID" font-size="110" fill="${P.menta}">${fmt} €</text>`)}`, "#120d2e"); };
S.guino = (k, D) => { const { eo, P, carta, svg, dragon, glow } = L();
  const ab = eo((k - .4) / .5), gu = k > D - 1 ? Math.min(1, (k - (D - 1)) * 5) * (k < D - .5 ? 1 : 0) : 0;
  return svg(`${glow(540, 860, 700, P.amar, .3)}<g transform="translate(540,860) scale(${2 + k * .08})">${carta(0, 0, 1, { k, brillo: .4, dibujo: `<g transform="translate(0,-60) scale(.34)" opacity="${1 - ab}">${dragon(0, 0, 1, { k })}</g>`, ojo: ab > 0 ? 1 - ab + gu : undefined })}</g>`, "#05030f"); };
})();
