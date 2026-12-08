// Pillao Bloques · «La ciudad de bloques» · Parte 2: Un millón de piezas
document.write('<script src="bloques-comun.js"><\/script>');
window.HISTORIA = {
  titulo: "La ciudad de bloques · 2/3", siguiente: "PARTE 3", musica: "m-juguete", web: "pillaobloques.com",
  musicaFin: (T) => T.despega.t0 + 2,
  ESC: [
    { s: "teclado", subY: 1620, f: "Los muñecos de bloques encendieron el ordenador de Bruno.", sfx: [[0, "encender", .7], ...[...Array(6)].map((_, i) => [.5 + i * .25, "tecla", .45])] },
    { s: "pedido", f: "Buscaron las piezas más baratas en su web… y pidieron *un millón*.", sfx: [[.3, "tecla", .4], [-1, "ding", .8], [-.9, "monedas", .6]] },
    { s: "camion", subY: 1620, f: "A la mañana siguiente, un camión gigante *bloqueó la calle*.", sfx: [[0, "motor", .8], [1.2, "golpe", .6]] },
    { s: "construyen", f: "Y los muñecos montaron algo enorme en el cuarto: *un cohete*.", sfx: [...Array(10)].map((_, i) => [.1 + i * .25, "piezas", .5]) },
    { s: "despega", subY: 1620, f: "Antes de que Bruno pudiera pararlo… *tres, dos, uno*.", sfx: [[0, "reloj", .7], [-1.4, "cohete", 1]] },
  ],
};
(function () {
const S = HISTORIA.S = {};
const L = () => window.L;
S.teclado = (k, D) => { const { eo, back, P, svg, figura, monitor, glow, texto } = L();
  const teclas = [...Array(30)].map((_, i) => `<rect x="${120 + (i % 10) * 85}" y="${1300 + Math.floor(i / 10) * 80}" width="70" height="62" rx="10" fill="#1d2552"/>`).join("");
  return svg(`${glow(540, 600, 600, P.cian, .25)}${monitor(540, 600, 820, 480, `<text x="0" y="20" text-anchor="middle" font-family="ID" font-size="60" fill="${P.cian}" opacity="${eo(k / .5)}">pillaobloques.com</text>`)}
    <rect x="90" y="1270" width="900" height="290" rx="20" fill="#0f1536"/>${teclas}
    ${[0, 1, 2].map((i) => `<g transform="translate(${280 + i * 260},${1260 - Math.abs(Math.sin(k * 6 + i)) * 60}) scale(.55)">${figura(0, 0, 1, { k: k + i, color: ["#ff5a4e", "#2f7bff", "#2ee6a8"][i] })}</g>`).join("")}`, "#0b1026"); };
S.pedido = (k, D) => { const { eo, cl, back, P, svg, monitor, glow, fmtN } = L();
  const n = Math.pow(eo((k - .5) / (D * .7)), 2) * 1e6;
  return svg(`${glow(540, 760, 700, P.menta, .2)}${monitor(540, 760, 920, 640, `<text x="-400" y="-250" font-family="ID" font-size="42" fill="${P.cian}">TU PEDIDO</text>
    <rect x="-400" y="-180" width="800" height="120" rx="18" fill="#13254f"/><text x="-370" y="-108" font-family="IB" font-size="40" fill="#dfe6ff">Pieza 2×4 (la más barata)</text>
    <text x="0" y="90" text-anchor="middle" font-family="ID" font-size="130" fill="${P.amar}">× ${fmtN(n)}</text>
    <rect x="-200" y="170" width="400" height="90" rx="45" fill="${k > D - 1 ? P.menta : P.coral}"/><text x="0" y="230" text-anchor="middle" font-family="ID" font-size="44" fill="#fff">${k > D - 1 ? "¡PEDIDO!" : "COMPRAR"}</text>`)}`, "#0b1026"); };
S.camion = (k, D) => { const { eo, lerp, P, svg, rnd } = L();
  const x = lerp(1400, 470, eo(k / 1.4)), b = Math.sin(k * 30) * 3;
  return svg(`<rect y="1300" width="1080" height="620" fill="#3a3f63"/><rect y="1290" width="1080" height="20" fill="#e9ecff" opacity=".4"/>
    ${[...Array(6)].map((_, i) => `<rect x="${i * 190 - 40}" y="${700 - rnd(i) * 200}" width="170" height="${620 + rnd(i) * 200}" fill="#24306a"/>`).join("")}
    <g transform="translate(${x},${1180 + b})"><rect x="-420" y="-380" width="760" height="420" rx="20" fill="#e9ecff"/>
      ${[...Array(12)].map((_, i) => `<rect x="${-400 + (i % 4) * 185}" y="${-370 + Math.floor(i / 4) * 135}" width="170" height="120" rx="8" fill="#c98a4b"/><rect x="${-330 + (i % 4) * 185}" y="${-370 + Math.floor(i / 4) * 135}" width="30" height="120" fill="#e6b47a"/>`).join("")}
      <rect x="340" y="-260" width="220" height="300" rx="30" fill="${P.coral}"/><rect x="380" y="-220" width="150" height="110" rx="14" fill="#9fdcff"/>
      <circle cx="-260" cy="60" r="60" fill="#1a1030"/><circle cx="200" cy="60" r="60" fill="#1a1030"/><circle cx="450" cy="60" r="60" fill="#1a1030"/></g>`, "#87b6ff"); };
S.construyen = (k, D) => { const { eo, P, svg, bloque, figura, rnd } = L();
  const n = Math.floor(eo(k / (D * .9)) * 22), cols = ["#ff5a4e", "#2f7bff", "#ffd23f", "#2ee6a8", "#e9ecff"];
  const pos = [...Array(22)].map((_, i) => { const f = Math.floor(i / 2), lado = i % 2; return [480 + lado * 120, 1600 - f * 58]; });
  return svg(`<rect y="1640" width="1080" height="280" fill="${P.suelo}"/>${pos.slice(0, n).map(([x, y], i) => bloque(x, y, 120, 58, cols[i % 5])).join("")}
    ${n >= 22 ? `<path d="M420 1020 L 540 820 L 660 1020Z" fill="${P.coral}"/>` : ""}
    ${[0, 1, 2].map((i) => `<g transform="translate(${180 + i * 360 + Math.sin(k * 3 + i) * 40},1560) scale(.5)">${figura(0, 0, 1, { k: k + i, anda: true, color: ["#ff5a4e", "#2f7bff", "#2ee6a8"][i] })}</g>`).join("")}`, P.pared); };
S.despega = (k, D) => { const { eo, P, svg, bloque, texto, back, sacudida, fx, glow } = L();
  const cuenta = Math.min(3, Math.floor(k / ((D - 1.4) / 3))), num = ["3", "2", "1", "¡YA!"][cuenta], [dx, dy] = sacudida(k, k > D - 1.4 ? .8 : .1, 80), cols = ["#ff5a4e", "#2f7bff", "#ffd23f", "#2ee6a8", "#e9ecff"];
  const cohete = [...Array(22)].map((_, i) => bloque(480 + (i % 2) * 120, 1600 - Math.floor(i / 2) * 58, 120, 58, cols[i % 5])).join("") + `<path d="M420 1020 L 540 820 L 660 1020Z" fill="${P.coral}"/>`;
  return svg(`<g transform="translate(${dx},${dy})"><rect y="1640" width="1080" height="280" fill="${P.suelo}"/>${k > D - 1.4 ? glow(540, 1700, 500, "#ff7a3d", .6) : ""}${cohete}</g>
    <g transform="translate(540,500) scale(${back(((k % ((D - 1.4) / 3)) / .3))})">${texto(0, 0, num, 240, P.amar, { borde: 16 })}</g>`, P.pared) + (k > D - 1.4 ? fx("plasma-explosion", 540, 1700, 6, k - (D - 1.4)) : ""); };
})();
