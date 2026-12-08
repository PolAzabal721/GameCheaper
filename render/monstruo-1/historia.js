// La web de Leo · «El monstruo de debajo de la cama» · Parte 1: Un millón de visitas
window.HISTORIA = {
  titulo: "El monstruo de debajo de la cama · 1/3", siguiente: "PARTE 2", musica: "m-misterio",
  musicaFin: (T) => T.resultado.t0 + (T.resultado.t1 - T.resultado.t0) * .55,
  ESC: [
    { s: "contador", f: "A las tres de la mañana, la web de Leo recibió *un millón* de visitas.", sfx: [[0, "encender", .7], [1.4, "golpe", .9], [1.4, "subida", .4]] },
    { s: "mapa", f: "Todas de la *misma persona*.", sfx: [[0, "latido", 1]] },
    { s: "cuarto", f: "Leo compara precios de videojuegos desde su cuarto… con un ordenador viejo *debajo de la cama*.", sfx: [[0, "whoosh", .45], [-2.2, "whoosh2", .4]] },
    { s: "tiembla", f: "Entonces el ordenador empezó a *temblar*.", sfx: [[0, "fallo", .9], [.15, "rotura", .3], [.8, "fallo", .5]] },
    { s: "respira", f: "Y después… a *respirar*.", sfx: [[0, "latido", 1], [1.2, "latido", .8]] },
    { s: "busca", f: "En el buscador apareció una búsqueda nueva: ¿Dónde está más barato… *Leo*?", sfx: [...Array(12)].map((_, i) => [.3 + i * .32, "tecla", .45]) },
    { s: "resultado", f: "Un solo resultado: Debajo de tu cama. *Recogida inmediata*.", sfx: [[0, "ding", .6], [-1.85, "golpe", 1]] },
  ],
};
(function () {
const S = HISTORIA.S = {};
const L = () => window.L;
S.contador = (k, D) => { const { eo, cl, fmtN, P, glow, monitor, texto, svg, particulas, rnd } = L();
  const p = eo(k / 1.4), n = 120000 + 880000 * Math.pow(p, 1.6), golpe = k > 1.4 ? Math.max(0, 1 - (k - 1.4) * 3) : 0;
  const z = 1 + k * .03 + golpe * .06, sx = golpe * Math.sin(k * 90) * 14;
  const barras = [...Array(14)].map((_, i) => { const hh = i < 13 ? 30 + rnd(i) * 60 : 40 + 380 * p; return `<rect x="${-300 + i * 44}" y="${180 - hh}" width="30" height="${hh}" rx="6" fill="${i == 13 ? P.coral : "#2a5b9a"}"/>`; }).join("");
  return svg(`<g transform="translate(${540 + sx},960) scale(${z}) translate(-540,-960)">${glow(540, 1300, 800, P.cian, .25)}
    ${monitor(540, 1460, 760, 460, `<g transform="translate(0,40)">${barras}</g><text x="-330" y="-170" font-family="MONO" font-size="40" fill="${P.cian}">VISITAS · EN DIRECTO</text>`)}
    ${texto(540, 300, "● 03:07", 64, P.coral, { fuente: "MONO", borde: false, extra: `opacity="${.6 + .4 * Math.round((k * 2) % 1)}"` })}
    ${glow(540, 500, 420, P.amar, .18 + golpe * .2)}
    ${texto(540, 560, fmtN(n), 165 + golpe * 22, P.amar, { borde: 12 })}${texto(540, 660, "VISITAS", 64, "#fff")}
    ${particulas(k, 30, 0, 700, 1080, 600, P.cian, 60)}</g>`); };
S.mapa = (k, D) => { const { eo, back, P, glow, texto, svg, rnd } = L();
  const z = 1 + eo(k / D) * .9, lat = .5 + .5 * Math.sin(k * 9);
  const pts = [...Array(70)].map((_, i) => `<circle cx="${80 + rnd(i) * 920}" cy="${560 + rnd(i + 40) * 620}" r="9" fill="#26336e"/>`).join("");
  const lineas = [...Array(14)].map((_, i) => { const a = i / 14 * Math.PI * 2, r = 380 * eo(k / .5); return `<line x1="560" y1="860" x2="${560 + Math.cos(a) * r}" y2="${860 + Math.sin(a) * r * .6}" stroke="${P.coral}" stroke-width="3" opacity=".35"/>`; }).join("");
  return svg(`<g transform="translate(560,860) scale(${z}) translate(-560,-860)">
      <path d="M140 640 Q 300 520 460 600 T 760 560 Q 940 600 980 760 Q 900 900 760 880 Q 600 1000 420 940 Q 240 1000 160 880 Q 80 760 140 640Z" fill="#18225a"/>${pts}${lineas}
      ${glow(560, 860, 200, P.coral, .5)}<circle cx="560" cy="860" r="${70 + lat * 40}" fill="${P.coral}" opacity=".22"/><circle cx="560" cy="860" r="34" fill="${P.coral}"/></g>
    <g transform="translate(540,400) scale(${back(k / .4)})">${texto(0, 30, "×1.000.000", 150, P.coral, { borde: 12 })}</g>
    ${texto(540, 1500, "MISMA IP · MISMA HORA", 44, "#8fa3ff", { fuente: "MONO", borde: false })}`); };
S.cuarto = (k, D) => { const { eo, lerp, P, cuarto, leo, particulas, cam, svg } = L();
  const q = eo((k - D * .45) / (D * .35)), z = lerp(1.45, 1.75, q) + k * .01;
  return svg(`<g transform="${cam(lerp(380, 790, q), lerp(1060, 1240, q), z, 540, lerp(820, 640, q))}">${cuarto(k, { cables: .3 })}
    ${leo(330, 1180, .9, { k, mira: q > .5 ? .6 : 0, cara: q > .7 ? "asombro" : "normal" })}${particulas(k, 24, 120, 600, 460, 500, P.cian, 12)}</g>`, P.suelo); };
S.tiembla = (k, D) => { const { P, cuarto, particulas, cam, svg, sacudida, fx } = L();
  const s = Math.sin(k * 75) * 16 * (1 - k / D * .4), [dx, dy] = sacudida(k, .8);
  return svg(`<g transform="translate(${dx},${dy}) ${cam(800, 1380, 2.2 + k * .05, 540, 780)}">${cuarto(k, { torre: { sac: s, luz: P.amar }, cables: 1, parpadeo: 1 })}
    ${particulas(k, 40, 560, 1250, 520, 260, "#c9d2ff", 140)}</g>`, P.suelo) + fx("spark-arc", 330, 760, 3.2, k * 1.3, .9) + fx("spark-arc", 760, 640, 2.4, k * 1.1 + .7, .7); };
S.respira = (k, D) => { const { eo, lerp, P, cuarto, leo, glow, cam, svg } = L();
  const r = Math.sin(k * 2.6) * .5 + .5, z = lerp(1.15, 1.5, eo(k / D));
  return svg(`<g transform="${cam(700, 1400, z, 540, 1430)}">${cuarto(k, { torre: { resp: r, luz: P.coral }, cables: .6 })}
    ${leo(330, 1180, .9, { k, mira: 1, cara: "miedo", sudor: k * .8 })}${glow(800, 1380, 300 + r * 60, P.coral, .25 + r * .15)}</g>`, P.suelo); };
S.busca = (k, D) => { const { cl, P, monitor, particulas, svg } = L();
  const txt = "¿Dónde está más barato… Leo?", n = Math.floor(cl((k - .25) / (D * .78)) * txt.length), cursor = (k * 2.2) % 1 < .5 ? "|" : "";
  return svg(`<g transform="translate(540,760) scale(${1 + k * .02}) translate(-540,-760)">${monitor(540, 700, 920, 620, `<rect x="-400" y="-60" width="800" height="120" rx="60" fill="#fff"/><circle cx="-340" cy="0" r="22" fill="none" stroke="#8a94c7" stroke-width="7"/>
      <text x="-300" y="16" font-family="IB" font-size="42" fill="#11183a">${txt.slice(0, n)}<tspan fill="${P.coral}">${cursor}</tspan></text>
      <text x="-400" y="-150" font-family="ID" font-size="44" fill="${P.cian}">BÚSQUEDA NUEVA</text>`)}</g>${particulas(k, 20, 0, 1100, 1080, 700, P.cian, 25)}`); };
S.resultado = (k, D) => { const { back, eo, P, monitor, glow, svg } = L();
  const cambio = D * .55;
  if (k < cambio) { const a = back(k / .5);
    return svg(monitor(540, 700, 920, 620, `<g transform="scale(${a})"><rect x="-400" y="-210" width="800" height="400" rx="30" fill="#fff"/>
      <text x="-350" y="-130" font-family="IB" font-size="34" fill="#8a94c7">1 RESULTADO</text><text x="-350" y="-50" font-family="ID" font-size="66" fill="#11183a">Debajo de tu cama</text>
      <rect x="-350" y="10" width="420" height="70" rx="35" fill="${P.menta}"/><text x="-140" y="58" text-anchor="middle" font-family="ID" font-size="38" fill="#06301f">RECOGIDA INMEDIATA</text>
      <text x="-350" y="160" font-family="ID" font-size="72" fill="${P.coral}">GRATIS</text></g>`)); }
  const q = k - cambio, ojo = eo((q - .5) / .35), tiem = q > 1.4 ? Math.sin(q * 80) * 6 : 0;
  return svg(`<g transform="translate(${tiem},0)"><rect x="0" y="560" width="1080" height="120" fill="${P.cama}" opacity=".5"/>
    ${[-1, 1].map((sg) => `<g transform="translate(${540 + sg * 170},830)">${glow(0, 0, 260, P.amar, .3 * ojo)}<ellipse rx="110" ry="${70 * ojo}" fill="${P.amar}"/><ellipse rx="${16 + 10 * (1 - ojo)}" ry="${60 * ojo}" fill="#120600"/></g>`).join("")}</g>`, "#030510"); };
})();
