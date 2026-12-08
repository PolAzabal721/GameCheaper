// La web de Leo · «La gran nevada» · Parte 3: El paquete
window.HISTORIA = {
  titulo: "La gran nevada · 3/3", continua: "PRÓXIMA HISTORIA", siguiente: "EL VOLCÁN", musica: "m-fantasia",
  musicaFin: (T) => T.proxima.t1 + .2,
  ESC: [
    { s: "pum", subY: 1500, f: "El agua tocó la regleta y… *¡PUM!*", sfx: [[-.9, "golpe", 1], [-.85, "rotura", .7], [-.8, "fallo", 1]] },
    { s: "seco", subY: 1350, f: "Cuando Leo abrió los ojos, todo estaba *seco*.", sfx: [[.4, "brillo", .5]] },
    { s: "caja", subY: 1550, f: "El pingüino le dio el paquete: una caja *gigante*.", sfx: [[.3, "golpe", .6], [.35, "sobre", .5]] },
    { s: "abre", subY: 1600, f: "Dentro había un ordenador nuevo. *Enorme*.", sfx: [[.2, "sobre", .6], [.6, "brillo", .8], [.7, "aplausos", .25]] },
    { s: "nota", subY: 1550, f: "Con una nota: «Para que tu web *nunca se congele*.»", sfx: [[0, "sobre", .5]] },
    { s: "enchufa", f: "Leo lo encendió… y fuera, dejó de nevar.", sfx: [[.2, "encendido", .8]] },
    { s: "proxima", subY: 1500, f: "Y en la pantalla apareció: «Próxima entrega… *el volcán*.»", sfx: [[0, "tecla", .4], [-1, "golpe", .9]] },
  ],
};
(function () {
const S = HISTORIA.S = {};
const L = () => window.L;
const torreGrande = (x, y, s, k, luz) => { const { P, glow } = L(); return `<g transform="translate(${x},${y}) scale(${s})">${glow(0, -260, 420, P.amar, .35)}
  <rect x="-170" y="-560" width="340" height="560" rx="30" fill="#2a2f66"/><rect x="-170" y="-560" width="340" height="60" rx="26" fill="${P.amar}"/>
  ${[...Array(6)].map((_, i) => `<rect x="-120" y="${-460 + i * 60}" width="240" height="30" rx="15" fill="${[P.coral, P.cian, P.menta, P.amar, "#c48bff", P.coral][i]}" opacity="${.55 + .45 * Math.abs(Math.sin(k * 3 + i))}"/>`).join("")}</g>`; };
S.pum = (k, D) => { const { eo, P, svg, agua, glow, fx, sacudida, texto, back } = L();
  const ex = D - .9, f = k > ex ? Math.max(0, 1 - (k - ex) * 2.5) : 0, [dx, dy] = sacudida(k, k > ex ? f : .2, 90);
  return svg(`<g transform="translate(${dx},${dy})">${glow(540, 1250, 500, P.amar, .25)}<g transform="translate(540,1300)"><rect x="-380" y="-70" width="760" height="140" rx="40" fill="#e8ecf8"/></g>${agua(k, 620 + k * 40)}</g>
    ${k > ex ? `<rect width="1080" height="1920" fill="#fff" opacity="${f}"/>` : ""}
    ${k > ex ? `<g transform="translate(540,620) scale(${back((k - ex) / .3)})">${texto(0, 0, "¡PUM!", 260, P.amar, { borde: 18 })}</g>` : texto(540, 620, "¡CUIDADO!", 120, P.coral, { borde: 12 })}`, P.pared)
    + fx("spark-arc", 540, 1260, 3.4, k * 1.5, .9) + (k > ex ? fx("plasma-explosion", 540, 1280, 6, k - ex) : ""); };
S.seco = (k, D) => { const { eo, lerp, P, cuarto, leo, cam, svg } = L();
  const ojos = eo((k - .2) / .6);
  return svg(`<g transform="${cam(420, 1000, lerp(1.7, 1.35, eo(k / D)), 540, 860)}">${cuarto(k, { sinTorre: true })}${leo(330, 1180, .9, { k, parpa: 1 - ojos, cara: ojos > .9 ? "asombro" : "normal", mira: Math.sin(k * 2) * .8 })}</g>
    <rect width="1080" height="1920" fill="#fff" opacity="${.8 * (1 - eo(k / .5))}"/>`, P.suelo); };
S.caja = (k, D) => { const { eo, back, P, pinguino, svg, glow, lerp } = L();
  const c = back((k - .2) / .45);
  return svg(`${glow(540, 1100, 600, P.amar, .15)}${pinguino(800, 1250, .9, { k })}
    <g transform="translate(${lerp(760, 430, eo((k - .2) / .5))},${1200}) scale(${c})"><rect x="-260" y="-260" width="520" height="520" rx="18" fill="#c98a4b"/><rect x="-36" y="-260" width="72" height="520" fill="#e6b47a"/><rect x="-260" y="-36" width="520" height="72" fill="#e6b47a" opacity=".6"/>
      <text x="0" y="-120" text-anchor="middle" font-family="ID" font-size="54" fill="#7a4a1f">FRÁGIL</text></g>`, "#141d48"); };
S.abre = (k, D) => { const { eo, lerp, P, svg, glow, fx } = L();
  const sube = eo((k - .4) / 1.1), tapa = eo(k / .5);
  return svg(`${glow(540, 1100, 700, P.amar, .35 * sube)}${torreGrande(540, lerp(1500, 1250, sube), lerp(.6, 1.15, sube), k)}
    <g transform="translate(540,1500)"><rect x="-300" y="-120" width="600" height="300" rx="18" fill="#c98a4b"/><g transform="translate(-300,-120) rotate(${-110 * tapa})"><rect x="0" y="-20" width="300" height="20" fill="#e6b47a"/></g><g transform="translate(300,-120) rotate(${110 * tapa})"><rect x="-300" y="-20" width="300" height="20" fill="#e6b47a"/></g></g>`, "#141d48") + fx("snowflake-burst", 540, 1150, 5, k - .5, .9); };
S.nota = (k, D) => { const { back, P, svg, glow } = L();
  return svg(`${glow(540, 800, 600, P.amar, .2)}<g transform="translate(540,820) rotate(${-4 + Math.sin(k) * 2}) scale(${back(k / .4)})"><rect x="-400" y="-300" width="800" height="600" rx="16" fill="#fffbe9"/>
    ${[0, 1, 2, 3, 4].map((i) => `<line x1="-340" x2="340" y1="${-150 + i * 90}" y2="${-150 + i * 90}" stroke="#e8dfc0" stroke-width="4"/>`).join("")}
    <text x="0" y="-60" text-anchor="middle" font-family="ID" font-size="66" fill="#1b2040">Para que tu web</text><text x="0" y="40" text-anchor="middle" font-family="ID" font-size="66" fill="${P.coral}">nunca se congele.</text>
    <text x="250" y="200" text-anchor="end" font-family="IB" font-size="46" fill="#5a6290">— El pingüino</text></g>`, "#141d48"); };
S.enchufa = (k, D) => { const { eo, lerp, P, cuarto, leo, cam, svg } = L();
  const deja = eo((k - .8) / 1.2), ventana = (kk) => `<rect x="-170" y="-200" width="340" height="400" fill="${deja > .5 ? "#0c1233" : "#1b2a5c"}"/>${L().nieve(kk, Math.round(40 * (1 - deja)), 80, -170, -200, 340, 400)}<circle cx="40" cy="-40" r="78" fill="${P.luna}" opacity="${deja}"/>`;
  return svg(`<g transform="${cam(560, 1060, lerp(1.25, 1.12, eo(k / D)), 540, 880)}">${cuarto(k, { sinTorre: true, ventana })}${torreGrande(820, 1470, .42, k)}${leo(330, 1180, .9, { k, cara: "sonrisa", mira: .5 })}</g>`, P.suelo); };
S.proxima = (k, D) => { const { eo, cl, P, monitor, svg, glow } = L();
  const txt = "Próxima entrega… el volcán", n = Math.floor(cl((k - .3) / (D * .6)) * txt.length), rojo = eo((k - D * .75) / .5);
  return svg(`${glow(540, 760, 800, P.coral, .4 * rojo)}${monitor(540, 760, 920, 560, `<text x="-400" y="-160" font-family="ID" font-size="44" fill="${P.cian}">MENSAJE NUEVO</text><text x="-400" y="10" font-family="ID" font-size="62" fill="#fff">${txt.slice(0, n)}<tspan fill="${P.coral}">${(k * 2.2) % 1 < .5 ? "|" : ""}</tspan></text>`)}
    <path d="M0 1920 L 300 1520 L 380 1560 L 460 1480 L 1080 1920Z" fill="#3a1a2e" opacity="${rojo}"/><path d="M380 1560 q 40 -${60 + 40 * rojo} 80 -80" stroke="${P.coral}" stroke-width="16" fill="none" opacity="${rojo}"/>`, "#141d48"); };
})();
