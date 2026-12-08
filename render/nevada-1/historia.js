// La web de Leo · «La gran nevada» · Parte 1: Precios congelados
window.HISTORIA = {
  titulo: "La gran nevada · 1/3", siguiente: "PARTE 2", musica: "m-misterio",
  musicaFin: (T) => T.toc.t0 + .3,
  ESC: [
    { s: "muro", subY: 1500, f: "Nevó tanto que la nieve tapó *la ventana* del cuarto de Leo.", sfx: [[0, "whoosh", .6], [1.2, "whoosh2", .5]] },
    { s: "web", f: "Pero Leo seguía con su web encendida, como cada noche.", sfx: [[0, "tecla", .4], [.5, "tecla", .4]] },
    { s: "cable", f: "Hasta que la nieve empezó a entrar… por el *cable de internet*.", sfx: [[.6, "fallo", .5], [1, "whoosh", .5]] },
    { s: "escarcha", f: "La pantalla se cubrió de escarcha y los precios se quedaron *congelados*.", sfx: [[.2, "brillo", .6], [1.4, "rotura", .25]] },
    { s: "cubito", subY: 1400, f: "El ordenador se convirtió en un *cubito de hielo*.", sfx: [[.3, "rotura", .5], [.35, "brillo", .7]] },
    { s: "toc", subY: 1640, f: "Y entonces, desde dentro del hielo… alguien *llamó*.", sfx: [[-1.6, "golpe", 1], [-1.2, "golpe", 1], [-.8, "golpe", 1]] },
  ],
};
(function () {
const S = HISTORIA.S = {};
const L = () => window.L;
// Ventana con la nieve subiendo (nivel 0..1)
const ventanaNieve = (nivel, viento = 120) => (k) => { const { P, nieve } = L(); const h = 400 * nivel;
  return `<rect x="-170" y="-200" width="340" height="400" fill="#1b2a5c"/>${nieve(k, 40, viento, -170, -200, 340, 400)}
    <path d="M-170 ${200 - h} ${[...Array(7)].map((_, i) => `Q ${-170 + i * 50 + 25} ${200 - h - 30 + (i % 2) * 40} ${-170 + (i + 1) * 50} ${200 - h}`).join(" ")} L 170 200 L -170 200Z" fill="${P.nieve}"/>`; };
S.muro = (k, D) => { const { eo, lerp, P, nieve, texto, svg, glow } = L();
  const nivel = .15 + .85 * eo(k / (D * .9)), z = lerp(2.1, 1.6, eo(k / D));
  return svg(`<g transform="translate(540,900) scale(${z}) translate(-760,-420)">${glow(760, 420, 300, P.hielo, .3)}
      <g transform="translate(760,420)"><svg x="-170" y="-200" width="340" height="400" overflow="hidden"><g transform="translate(170,200)">${ventanaNieve(nivel, 200)(k)}</g></svg>
      <rect x="-8" y="-200" width="16" height="400" fill="${P.pared2}"/><rect x="-170" y="-8" width="340" height="16" fill="${P.pared2}"/><rect x="-190" y="190" width="380" height="24" rx="10" fill="${P.pared2}"/>
      <rect x="-186" y="-216" width="372" height="432" rx="8" fill="none" stroke="${P.pared2}" stroke-width="16"/></g></g>
    ${nieve(k, 60, 220)}${texto(540, 360, "−21 °C", 170, P.hielo, { borde: 12 })}${texto(540, 450, "3 METROS DE NIEVE", 58, "#fff")}`, P.pared); };
S.web = (k, D) => { const { eo, lerp, P, cuarto, leo, cam, svg } = L();
  return svg(`<g transform="${cam(lerp(420, 520, eo(k / D)), 1000, lerp(1.4, 1.25, eo(k / D)), 540, 860)}">${cuarto(k, { ventana: ventanaNieve(1) })}${leo(330, 1180, .9, { k })}</g>`, P.suelo); };
S.cable = (k, D) => { const { eo, cl, P, svg, nieve, glow, sacudida } = L();
  const sale = eo((k - .5) / 1.2), [dx, dy] = sacudida(k, k > .6 ? .25 : 0);
  const copos = [...Array(70)].map((_, i) => { const t0 = (i / 70) * D, q = k - t0; if (q < 0 || k < .5) return ""; const x = 640 + q * (220 + (i % 7) * 40), y = 880 + q * q * 420 + Math.sin(q * 5 + i) * 30 - q * 120;
    return y > 1950 ? "" : `<circle cx="${x}" cy="${y}" r="${5 + (i % 5) * 3}" fill="${P.nieve}" opacity=".9"/>`; }).join("");
  return svg(`<g transform="translate(${dx},${dy})">
    <rect x="160" y="700" width="300" height="360" rx="30" fill="#d9deef"/><rect x="200" y="740" width="220" height="140" rx="18" fill="#b8c0dc"/><circle cx="260" cy="810" r="28" fill="#525b85"/><circle cx="360" cy="810" r="28" fill="#525b85"/>
    <path d="M360 810 C 520 820, 560 880, 660 880" stroke="#ffd23f" stroke-width="34" fill="none" stroke-linecap="round"/>
    <rect x="620" y="850" width="90" height="60" rx="10" fill="#e8b92e"/>${glow(700, 880, 260, P.hielo, .5 * sale)}
    ${copos}${L().escarcha ? "" : ""}</g>${nieve(k, 30, 40)}`, P.pared); };
S.escarcha = (k, D) => { const { eo, P, monitor, escarcha, svg, nieve } = L();
  const a = eo(k / (D * .8)), juegos = [["Aventura espacial", "24,99"], ["Carreras 2027", "17,49"], ["Granja feliz", "6,99"], ["Fútbol total", "34,95"]];
  const filas = juegos.map(([n, p], i) => `<g transform="translate(0,${-150 + i * 100})"><rect x="-400" y="-40" width="800" height="80" rx="16" fill="#13254f"/><text x="-370" y="14" font-family="IB" font-size="38" fill="#dfe6ff">${n}</text>
    <text x="370" y="16" text-anchor="end" font-family="ID" font-size="46" fill="${a > .6 ? P.hielo : P.menta}">${p} €</text>${a > .6 ? `<path d="M230 -28 l 30 -20 l 20 30 l 40 -12" stroke="#fff" stroke-width="5" fill="none" opacity=".8"/>` : ""}</g>`).join("");
  return svg(`<g transform="translate(540,760) scale(${1 + k * .02}) translate(-540,-760)">${monitor(540, 720, 920, 640, `<text x="-400" y="-250" font-family="ID" font-size="44" fill="${P.cian}">PRECIOS EN DIRECTO</text>${filas}${escarcha(920, 640, a)}`)}</g>${nieve(k, 40, 30)}`, P.pared); };
S.cubito = (k, D) => { const { eo, P, cuarto, cam, svg, fx, lerp } = L();
  return svg(`<g transform="${cam(800, 1360, lerp(1.9, 2.3, eo(k / D)), 540, 760)}">${cuarto(k, { ventana: ventanaNieve(1), torre: { luz: P.hielo, hielo: eo((k - .25) / .6) } })}</g>`, P.suelo) + fx("snowflake-burst", 540, 820, 4.5, k - .3, .9); };
S.toc = (k, D) => { const { eo, cl, P, torre, svg, glow, sacudida } = L();
  const golpes = [D - 1.6, D - 1.2, D - .8], g = golpes.reduce((a, t) => a + (k > t ? 1 : 0), 0), ult = golpes.filter((t) => k > t).pop() ?? -9, f = Math.max(0, 1 - (k - ult) * 4), [dx, dy] = sacudida(k, f, 90);
  const grietas = [`M-40 -200 l 30 60 l -20 40 l 40 50`, `M60 -120 l -30 50 l 30 30 l -10 60`, `M-90 -60 l 50 20 l -10 50 l 60 30 l 20 60`].slice(0, g).map((d) => `<path d="${d}" stroke="#fff" stroke-width="8" fill="none" stroke-linecap="round"/>`).join("");
  return svg(`<g transform="translate(${540 + dx},${1200 + dy}) scale(${1.9 + k * .03})">${glow(0, -130, 320, P.hielo, .35)}${torre(0, 0, 1, { luz: "#7fa9d6", hielo: 1 })}<g transform="translate(0,-60)">${grietas}</g></g>
    ${g ? L().texto(540, 520, "TOC ".repeat(g).trim(), 130, "#fff", { borde: 12 }) : ""}`, "#0c1438"); };
})();
