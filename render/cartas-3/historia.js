// Pillao Cartas · «La carta que guiñó un ojo» · Parte 3: ¿Cuánto valgo de verdad?
window.HISTORIA = {
  titulo: "La carta que guiñó un ojo · 3/3", continua: "FIN…", siguiente: "¿O NO?", musica: "m-fantasia", web: "pillaocartas.com",
  musicaFin: (T) => T.final.t0 + .3,
  ESC: [
    { s: "ciudad", subY: 1550, f: "El dragón voló hasta la tienda de cartas *más grande de la ciudad*.", sfx: [[0, "whoosh", .7]] },
    { s: "tienda", subY: 1600, f: "Se plantó en el escaparate y preguntó: «¿Cuánto valgo *de verdad*?»", sfx: [[.2, "golpe", .5]] },
    { s: "compara", subY: 1620, f: "Nora lo buscó en su web… y salía en otra tienda a *cincuenta céntimos*.", sfx: [...Array(5)].map((_, i) => [.3 + i * .3, "tecla", .4]).concat([[-1.2, "ding", .7]]) },
    { s: "encoge", subY: 1600, f: "El dragón se puso rojo de vergüenza… y *volvió a su carta*.", sfx: [[.3, "fallo", .4], [-1, "brillo", .7]] },
    { s: "final", subY: 1600, f: "Esa noche, Nora abrió otro sobre… y *brillaban dos*.", sfx: [[0, "sobre", .6], [-1.2, "brillo", 1], [-1.1, "golpe", .8]] },
  ],
};
(function () {
const S = HISTORIA.S = {};
const L = () => window.L;
const NORA = { ropa: "#14b8a6", ropa2: "#0f8f82", pelo: "#5a2d1a", pelolargo: true };
const edificios = (k) => { const { rnd, P } = L(); return [...Array(10)].map((_, i) => { const x = i * 110 - 20, h = 360 + rnd(i) * 600; return `<rect x="${x}" y="${1920 - h}" width="104" height="${h}" fill="#1a1f4a"/>${[...Array(Math.floor(h / 80))].map((_, f) => `<rect x="${x + 20}" y="${1920 - h + 30 + f * 80}" width="22" height="34" fill="${P.amar}" opacity="${rnd(i * 30 + f) > .5 ? .6 : .1}"/><rect x="${x + 60}" y="${1920 - h + 30 + f * 80}" width="22" height="34" fill="${P.amar}" opacity="${rnd(i * 31 + f) > .5 ? .6 : .1}"/>`).join("")}`; }).join(""); };
S.ciudad = (k, D) => { const { eo, lerp, P, dragon, svg, texto } = L();
  const q = eo(k / D);
  return svg(`<circle cx="760" cy="420" r="120" fill="${P.luna}"/>${edificios(k)}<g transform="translate(${lerp(150, 900, q)},${lerp(900, 640, q) + Math.sin(k * 3) * 30}) scale(.75) rotate(-10)">${dragon(0, 0, 1, { k })}</g>${texto(540, 260, "¿ADÓNDE VA?", 110, P.amar, { borde: 10 })}`, "#0b1026"); };
S.tienda = (k, D) => { const { back, P, dragon, svg, glow, texto } = L();
  return svg(`<rect x="90" y="820" width="900" height="900" fill="#2b2f5e"/><rect x="140" y="1060" width="800" height="560" rx="10" fill="#0e1a40"/>${glow(540, 1300, 500, P.amar, .3)}
    <rect x="120" y="760" width="840" height="150" rx="20" fill="${P.coral}"/>${texto(540, 865, "CARTAS", 100, "#fff", { borde: false })}
    ${[0, 1, 2, 3, 4].map((i) => `<rect x="${200 + i * 140}" y="1240" width="110" height="150" rx="8" fill="${["#7b4dff", "#14b8a6", "#ff5a4e", "#2f7bff", P.amar][i]}"/>`).join("")}
    <g transform="translate(540,560) scale(${.8 * back(k / .4)})">${dragon(0, 0, 1, { k, boca: .3 + .3 * Math.abs(Math.sin(k * 8)) })}</g>`, "#0b1026"); };
S.compara = (k, D) => { const { eo, back, P, movil, svg, glow, leo } = L();
  const gana = k > D - 1.2;
  const fila = (n, p, i, ok) => `<g transform="translate(0,${-120 + i * 90}) scale(${back((k - .4 - i * .35) / .35)})"><rect x="-120" y="-34" width="240" height="68" rx="14" fill="${ok ? P.menta : "#eef0ff"}"/><text x="-104" y="8" font-family="IB" font-size="20" fill="#11183a">${n}</text><text x="104" y="10" text-anchor="end" font-family="ID" font-size="26" fill="#11183a">${p}</text></g>`;
  return svg(`${glow(540, 900, 600, P.menta, .2)}${movil(540, 900, 1.6, `<text x="-110" y="-210" font-family="ID" font-size="22" fill="#7b4dff">pillaocartas.com</text>${fila("Tienda A", "10.000 €", 0)}${fila("Tienda B", "2.500 €", 1)}${fila("Tienda C", "0,50 €", 2, gana)}`)}`, "#0b1026"); };
S.encoge = (k, D) => { const { eo, lerp, P, dragon, carta, svg, fx } = L();
  const q = eo((k - .4) / (D * .7)), rojo = eo(k / .6);
  return svg(`${carta(540, 1150, 1, { k, brillo: q })}<g transform="translate(540,${lerp(650, 1100, q)}) scale(${lerp(1, .15, q)})" opacity="${1 - eo((q - .85) / .15)}">${dragon(0, 0, 1, { k })}<ellipse cx="-50" cy="-80" rx="34" ry="18" fill="${P.coral}" opacity="${.8 * rojo}"/><ellipse cx="50" cy="-80" rx="34" ry="18" fill="${P.coral}" opacity="${.8 * rojo}"/></g>`, "#120d2e") + fx("snowflake-burst", 540, 1150, 4, k - (D - 1), .8); };
S.final = (k, D) => { const { eo, P, carta, svg, glow, leo, cam, cuarto } = L();
  const brilla = eo((k - (D - 1.2)) / .4);
  return svg(`<g transform="${cam(380, 1050, 1.5, 540, 900)}">${cuarto(k, { sinTorre: true })}${leo(330, 1180, .9, { k, ...NORA, cara: brilla > .5 ? "susto" : "sonrisa" })}</g>
    ${brilla > 0 ? `<rect width="1080" height="1920" fill="#05030f" opacity="${.75 * brilla}"/>${carta(360, 1250, .9 * brilla, { k, brillo: 1, rot: -8, ojo: 0 })}${carta(720, 1250, .9 * brilla, { k, brillo: 1, rot: 8, color: "#ff5a4e", ojo: 0 })}` : ""}`, P.suelo); };
})();
