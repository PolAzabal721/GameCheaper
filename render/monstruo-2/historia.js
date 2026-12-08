// La web de Leo · «El monstruo de debajo de la cama» · Parte 2: Se come los servidores
window.HISTORIA = {
  titulo: "El monstruo de debajo de la cama · 2/3", siguiente: "PARTE 3", musica: "m-misterio",
  musicaFin: (T) => T.ciudad.t0 + 1.4,
  ESC: [
    { s: "boca", subY: 1300, f: "Lo que vivía debajo de la cama de Leo tenía *hambre*.", sfx: [[0, "latido", 1], [.9, "golpe", .7]] },
    { s: "sale", f: "Salió despacio… hecho de *cables*.", sfx: [[0, "whoosh", .5], [.6, "fallo", .4]] },
    { s: "bocado", f: "Y de un bocado, se comió *el servidor*.", sfx: [[-1.3, "golpe", 1], [-1.25, "rotura", .7], [-1.2, "fallo", .6]] },
    { s: "precios", f: "La web de Leo se volvió loca: todos los juegos, a *cero euros*.", sfx: [[.3, "fallo", .5], ...[...Array(6)].map((_, i) => [.8 + i * .3, "monedas", .25])] },
    { s: "movil", f: "Le llegaron *diez mil* pedidos en un minuto.", sfx: [...Array(10)].map((_, i) => [.1 + i * .22, "ding", .35]) },
    { s: "eructo", subY: 1480, f: "El monstruo soltó un eructo…", sfx: [[.2, "motor", .6], [.5, "fallo", .8]] },
    { s: "ciudad", f: "y se apagaron todas las luces *de la ciudad*.", sfx: [...Array(5)].map((_, i) => [.35 + i * .28, "golpe", .45]) },
  ],
};
(function () {
const S = HISTORIA.S = {};
const L = () => window.L;
S.boca = (k, D) => { const { eo, lerp, P, bicho, glow, texto, svg, sacudida } = L();
  const z = lerp(1.25, 1.55, eo(k / D)), boca = .15 + .85 * eo((k - .5) / 1), [dx, dy] = sacudida(k, k > .9 ? .4 : 0);
  return svg(`<rect y="0" width="1080" height="330" fill="${P.cama}" opacity=".55"/><rect y="300" width="1080" height="40" fill="#2a3a90" opacity=".6"/>
    <g transform="translate(${540 + dx},${700 + dy}) scale(${z})">${bicho(0, 0, 1.4, { k, boca, ojos: 1 })}</g>
    ${glow(540, 1500, 700, P.amar, .08)}${texto(540, 1560, "¿QUÉ COME?", 120, P.amar, { borde: 12, extra: `opacity="${eo(k / .25)}"` })}`, "#030510"); };
S.sale = (k, D) => { const { eo, lerp, P, cuarto, leo, bicho, cam, svg } = L();
  const sube = eo(k / D);
  return svg(`<g transform="${cam(700, 1250, 1.45, 540, 820)}">${cuarto(k, { cables: 1, torre: { luz: P.coral } })}
    ${leo(330, 1180, .9, { k, mira: 1, cara: "susto", sudor: k })}
    <g opacity="${.2 + .8 * sube}">${bicho(820, lerp(1560, 1330, sube), .6, { k, boca: .25, ojos: 1, mira: -1 })}</g></g>`, P.suelo); };
S.bocado = (k, D) => { const { eo, cl, lerp, P, torre, bicho, glow, svg, sacudida, fx } = L();
  const ab = eo(k / (D * .45)), cierra = k > D - 1.3, boca = cierra ? Math.max(0, 1 - (k - (D - 1.3)) * 6) : ab, [dx, dy] = sacudida(k, cierra ? Math.max(0, 1 - (k - (D - 1.3)) * 1.5) : 0, 80);
  const torreVis = !cierra || k - (D - 1.3) < .12;
  return svg(`<g transform="translate(${dx},${dy})">${glow(540, 1000, 700, P.amar, .1)}
    ${torreVis ? torre(540, lerp(1350, 1150, cl(k / (D - 1.3))), 1.1, { luz: P.coral, sac: Math.sin(k * 60) * 6 }) : ""}
    ${bicho(540, 760, 1.5, { k, boca, ojos: cierra ? .35 : 1 })}</g>`, "#05030f") + (cierra ? fx("plasma-explosion", 540, 980, 5, k - (D - 1.3)) : ""); };
S.precios = (k, D) => { const { eo, cl, back, P, monitor, svg, fx, rnd } = L();
  const juegos = [["Aventura espacial", 59.99], ["Carreras 2027", 39.99], ["Granja feliz", 19.99], ["Zombis de oficina", 29.99], ["Fútbol total", 69.99]];
  const filas = juegos.map(([n, p], i) => { const q = eo((k - .7 - i * .18) / .9), v = p * (1 - q), cero = q >= 1;
    return `<g transform="translate(0,${-200 + i * 100})"><rect x="-400" y="-40" width="800" height="80" rx="16" fill="${cero ? "#2a0f1d" : "#13254f"}"/><text x="-370" y="14" font-family="IB" font-size="38" fill="#dfe6ff">${n}</text>
      <text x="370" y="16" text-anchor="end" font-family="ID" font-size="46" fill="${cero ? P.coral : P.menta}" transform="${cero ? `translate(${(rnd(Math.floor(k * 20) + i) - .5) * 8},0)` : ""}">${v.toFixed(2).replace(".", ",")} €</text></g>`; }).join("");
  return svg(`<g transform="translate(540,760) scale(${1 + k * .02}) translate(-540,-760)">${monitor(540, 720, 920, 680, `<text x="-400" y="-270" font-family="ID" font-size="44" fill="${P.cian}">TODOS LOS JUEGOS</text>${filas}`)}</g>`) + fx("glitch-wipe", 540, 760, 3.4, k - .25, .55); };
S.movil = (k, D) => { const { eo, back, P, movil, svg, glow, texto, fmtN } = L();
  const n = Math.floor(Math.min(10000, Math.pow(eo(k / (D * .85)), 2) * 10000)), notas = Math.min(7, Math.floor(k / .22));
  const tarjetas = [...Array(notas)].map((_, i) => `<g transform="translate(0,${200 - i * 70}) scale(${back((k - i * .22) / .3)})"><rect x="-115" y="-30" width="230" height="60" rx="14" fill="#fff" stroke="#dde2ff" stroke-width="3"/><circle cx="-85" cy="0" r="16" fill="${P.coral}"/><text x="-60" y="-2" font-family="IB" font-size="18" fill="#11183a">Nuevo pedido</text><text x="-60" y="20" font-family="IB" font-size="15" fill="#8a94c7">Juego · 0,00 €</text></g>`).join("");
  const sac = Math.sin(k * 70) * 6 * (k > .3);
  return svg(`${glow(540, 1000, 600, P.coral, .14)}<g transform="translate(${sac},0)">${movil(540, 1150, 1.35, tarjetas)}</g>
    ${texto(540, 420, fmtN(n), 170, P.coral, { borde: 12 })}${texto(540, 520, "PEDIDOS", 64, "#fff")}`); };
S.eructo = (k, D) => { const { eo, P, bicho, svg, sacudida, fx, glow } = L();
  const boca = eo((k - .1) / .3) * (k < D - .3 ? 1 : .5), [dx, dy] = sacudida(k, k > .4 ? .6 : 0, 60);
  return svg(`<g transform="translate(${dx},${dy})">${glow(540, 820, 600, P.menta, .12 * eo((k - .4) / .3))}${bicho(540, 820, 1.6, { k, boca, ojos: .6, feliz: 1 })}</g>`, "#05030f") + fx("emp-blast", 540, 1000, 6, k - .35, .9); };
S.ciudad = (k, D) => { const { P, svg, rnd, glow, eo } = L();
  const edif = [...Array(11)].map((_, i) => { const x = i * 100 - 10, h = 400 + rnd(i) * 700, w = 90 + rnd(i + 2) * 30;
    const ven = [...Array(Math.floor(h / 70))].flatMap((_, f) => [0, 1].map((c) => { const id = i * 40 + f * 2 + c, apagada = k > .35 + (i % 6) * .28 + rnd(id) * .15;
      return `<rect x="${x + 18 + c * 38}" y="${1920 - h + 40 + f * 70}" width="24" height="36" rx="4" fill="${apagada ? "#0a0d1e" : P.amar}" opacity="${apagada ? 1 : .55 + rnd(id + 1) * .45}"/>`; })).join("");
    return `<rect x="${x}" y="${1920 - h}" width="${w}" height="${h}" fill="#141a3d"/>${ven}`; }).join("");
  const negro = eo((k - (D - .5)) / .35);
  return svg(`${glow(540, 1500, 900, P.amar, .2 * (1 - eo((k - .3) / 1.8)))}<circle cx="820" cy="320" r="70" fill="${P.luna}" opacity="${1 - negro}"/>${edif}<rect width="1080" height="1920" fill="#000" opacity="${negro}"/>`, "#070a1c"); };
})();
