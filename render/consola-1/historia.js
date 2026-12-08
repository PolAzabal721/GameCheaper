// La web de Leo · «Mi consola tiene hambre» · Parte 1 (motor 2D + capa pro)
window.HISTORIA = {
  titulo: "Mi consola tiene hambre · 1/3", siguiente: "PARTE 2", musica: "m-juguete",
  gancho: "MI CONSOLA *COME* COSAS", ganchoHasta: 2.6,
  fin: { arriba: "CONTINUARÁ", grande: "PARTE 2", abajo: "¿Se comerá al gato?" },
  ESC: [
    { s: "bocado", f: "La consola de Leo se ha comido *el mando de la tele*.", sfx: [[.3, "whoosh", .7], [.75, "golpe", .9], [.8, "piezas", .6]] },
    { s: "come", f: "Luego, un calcetín. Luego, *el móvil*.", sfx: [[.2, "whoosh", .6], [.55, "golpe", .7], [-1.3, "whoosh", .6], [-.95, "golpe", .8]] },
    { s: "eructa", f: "Y a cambio, eructaba *juegos*.", sfx: [[.25, "fallo", .8], [.3, "whoosh2", .6], [.9, "cartas", .5]] },
    { s: "calma", f: "Leo vio que solo se calmaba con un juego *al precio más bajo*.", corte: "barrido", sfx: [[.4, "tecla", .4], [-1.2, "ding", .8]] },
    { s: "ronronea", f: "Lo compró en Pillao, se lo dio… y la consola *ronroneó*.", sfx: [[.4, "whoosh", .5], [.8, "golpe", .5], [1.2, "brillo", .6]] },
    { s: "noche", f: "Pero esa noche, la consola *creció*.", corte: "fundido", sfx: [[.2, "latido", 1], [.9, "piezas", .6], [1.4, "latido", 1.1]] },
    { s: "gato", f: "Y empezó a mirar *al gato*.", sfx: [[.4, "latido", 1.2], [-.6, "golpe", 1]] },
  ],
};
(function () {
const S = HISTORIA.S = {};
const L = () => window.L;
const AZUL = "#49e0ff", ROJO = "#ff3b4e";

// La consola con boca (diseño propio): o.boca 0..1, o.mira -1..1, o.feliz, o.malo, o.k
const consola = (x, y, s, o = {}) => { const { glow } = L(), k = o.k || 0, b = o.boca || 0, mira = (o.mira || 0) * 30, col = o.malo ? ROJO : AZUL;
  const dientes = [...Array(9)].map((_, i) => `<path d="M${-200 + i * 50} -10 l 25 ${30 * b + 4} l 25 ${-30 * b - 4}Z" fill="#fff"/><path d="M${-200 + i * 50} ${10 + 150 * b} l 25 ${-30 * b - 4} l 25 ${30 * b + 4}Z" fill="#fff"/>`).join("");
  const ojo = (ox) => o.feliz ? `<path d="M${ox - 30} -150 q 30 -36 60 0" stroke="${col}" stroke-width="16" fill="none" stroke-linecap="round"/>` : `<ellipse cx="${ox + mira}" cy="-150" rx="${o.malo ? 34 : 26}" ry="${o.malo ? 18 : 26}" fill="${col}"/>`;
  return `<g transform="translate(${x},${y}) scale(${s})">${glow(0, -150, 300, col, .3)}
    <ellipse cx="0" cy="${160 * b + 110}" rx="300" ry="30" fill="#000" opacity=".35"/>
    <rect x="-290" y="-260" width="580" height="${380 + 150 * b}" rx="40" fill="#e9ecff"/><rect x="-290" y="-260" width="580" height="60" rx="30" fill="#ffffff"/>
    <rect x="-270" y="${80 + 150 * b}" width="540" height="30" rx="12" fill="#c9cde8"/>
    ${ojo(-90)}${ojo(90)}${o.malo ? `<path d="M-140 -200 L -40 -175 M140 -200 L 40 -175" stroke="#1a1030" stroke-width="16" stroke-linecap="round"/>` : ""}
    <g transform="translate(0,-40)"><rect x="-220" y="-14" width="440" height="${28 + 150 * b}" rx="${14 + 30 * b}" fill="#05020d"/>${b > .05 ? dientes : ""}${b > .3 ? `<ellipse cx="0" cy="${60 + 100 * b}" rx="${120 * b}" ry="${40 * b}" fill="#ff8fa3"/>` : ""}</g>
    <circle cx="230" cy="70" r="14" fill="${col}" opacity="${.5 + .5 * Math.sin(k * 6)}"/></g>`; };
const mando = (x, y, s, r) => `<g transform="translate(${x},${y}) rotate(${r}) scale(${s})"><rect x="-50" y="-150" width="100" height="300" rx="40" fill="#1a1d2e"/><circle cx="0" cy="-100" r="18" fill="${ROJO}"/>${[0, 1, 2].map((i) => `<circle cx="-22" cy="${-40 + i * 50}" r="12" fill="#8a90b8"/><circle cx="22" cy="${-40 + i * 50}" r="12" fill="#8a90b8"/>`).join("")}</g>`;
const calcetin = (x, y, s, r) => `<g transform="translate(${x},${y}) rotate(${r}) scale(${s})"><path d="M-50 -140 L 50 -140 L 50 40 Q 50 110 -30 110 L -120 110 Q -160 110 -160 70 Q -160 30 -100 30 L -50 30Z" fill="#ffd23f"/>${[0, 1, 2].map((i) => `<rect x="-50" y="${-120 + i * 50}" width="100" height="18" fill="${ROJO}"/>`).join("")}</g>`;
const disco = (x, y, s, r, col) => `<g transform="translate(${x},${y}) rotate(${r}) scale(${s})"><rect x="-90" y="-120" width="180" height="240" rx="12" fill="#0a0e22"/><rect x="-80" y="-110" width="160" height="220" rx="8" fill="${col}"/><circle cx="0" cy="-10" r="44" fill="#fff" opacity=".3"/></g>`;
const gato = (x, y, s, k, despierto) => `<g transform="translate(${x},${y}) scale(${s})">
  <path d="M150 20 Q 260 ${-40 + Math.sin(k * 3) * 20} 220 -120" stroke="#8a90b8" stroke-width="34" fill="none" stroke-linecap="round"/>
  <ellipse cx="0" cy="0" rx="190" ry="${110 + Math.sin(k * 2) * 6}" fill="#8a90b8"/><ellipse cx="-40" cy="30" rx="110" ry="60" fill="#b9bdd8"/>
  <g transform="translate(-150,-70)"><circle r="95" fill="#8a90b8"/><path d="M-80 -40 L -60 -130 L -10 -80Z M80 -40 L 60 -130 L 10 -80Z" fill="#8a90b8"/><path d="M-60 -60 L -54 -110 L -26 -80Z M60 -60 L 54 -110 L 26 -80Z" fill="#ff8fa3"/>
    ${despierto ? `<ellipse cx="-34" cy="-6" rx="24" ry="30" fill="#ffd23f"/><ellipse cx="34" cy="-6" rx="24" ry="30" fill="#ffd23f"/><ellipse cx="-34" cy="-6" rx="7" ry="26" fill="#1a1030"/><ellipse cx="34" cy="-6" rx="7" ry="26" fill="#1a1030"/>`
      : `<path d="M-56 -4 q 22 16 44 0 M12 -4 q 22 16 44 0" stroke="#1a1030" stroke-width="8" fill="none" stroke-linecap="round"/>`}
    <path d="M-10 30 L 10 30 L 0 42Z" fill="#ff8fa3"/><path d="M-90 30 h -60 M-90 46 h -56 M90 30 h 60 M90 46 h 56" stroke="#e9ecff" stroke-width="4"/></g>
  ${despierto ? "" : L().texto(-60, -230 - (k * 40) % 60, "z", 60 + (k * 40) % 30, "#c9d2ff", { borde: false, extra: `opacity="${1 - ((k * 40) % 60) / 60}"` })}</g>`;
const salon = (k, noche = 0) => `<rect width="1080" height="1920" fill="${noche ? "#0a0d22" : "#2a3470"}"/><rect y="1250" width="1080" height="670" fill="${noche ? "#0c1030" : "#1b2350"}"/><rect y="1240" width="1080" height="18" fill="#0a0e22"/>
  <rect x="80" y="1060" width="920" height="190" rx="16" fill="#3a2a5e"/><rect x="80" y="1040" width="920" height="40" rx="14" fill="#4a3a72"/>`;
// objeto que vuela hacia la boca (absorbido en espiral) entre t0 y t0+dur
const absorbe = (k, t0, dur, x0, y0, xb, yb, dibuja) => { const q = (k - t0) / dur; if (q < 0) return dibuja(x0, y0, 1, 0); if (q > 1) return "";
  const e = q * q, x = L().lerp(x0, xb, e) + Math.sin(q * 9) * 80 * (1 - q), y = L().lerp(y0, yb, e) - Math.sin(q * Math.PI) * 160; return dibuja(x, y, 1 - q * .7, q * 720); };

S.bocado = (k, D) => { const { svg, capas, viñeta, filtros, trozos, sacudida, entre, eo, lerp, lineasVel } = L();
  const b = k < .3 ? entre(k, 0, .3) : k < .75 ? 1 : Math.max(0, 1 - (k - .75) / .15) + (k > 1.2 ? .15 * Math.abs(Math.sin(k * 6)) : 0), [dx, dy] = sacudida(k, k > .75 && k < 1 ? 1 : 0);
  return svg(filtros() + capas([
    { z: .3, svg: salon(k) },
    { z: 1, svg: `<g transform="translate(${dx},${dy})">${consola(540, 900, 1.15, { k, boca: b, mira: -.3 })}</g>` + absorbe(k, .25, .5, 860, 1180, 540, 870, (x, y, s, r) => mando(x, y, s, r - 30)) + trozos(k - .78, { x: 540, y: 900, n: 10, cols: ["#1a1d2e", "#8a90b8", ROJO], suelo: 1250, fuerza: 700, tam: 22 }) + (k > .25 && k < .8 ? `<g opacity=".5">${lineasVel(540, 870, k, { r0: 300 })}</g>` : "") },
  ], 540, 960, lerp(1.08, 1, eo(k / D))) + viñeta(.5), "#2a3470"); };

S.come = (k, D) => { const { svg, capas, viñeta, filtros, entre, movil, sacudida, muelle } = L();
  const t2 = D - 1.4, b = (k > .1 && k < .6) || (k > t2 - .15 && k < t2 + .45) ? 1 : 0, crece = 1.05 + .08 * muelle(entre(k, .6, 1.1)) + .08 * muelle(entre(k, t2 + .45, t2 + .95)), [dx, dy] = sacudida(k, b ? .4 : 0);
  return svg(filtros() + capas([
    { z: .3, svg: salon(k) },
    { z: 1, svg: `<g transform="translate(${dx},${dy})">${consola(540, 900, crece, { k, boca: b, mira: k < t2 - .5 ? -.6 : .6 })}</g>` + absorbe(k, .15, .45, 180, 1150, 540, 870, (x, y, s, r) => calcetin(x, y, s, r)) + absorbe(k, t2, .45, 880, 1120, 540, 870, (x, y, s, r) => `<g transform="rotate(${r} ${x} ${y})">${movil(x, y, .45 * s, `<rect x="-130" y="-270" width="260" height="540" fill="#13254f"/>`)}</g>`) },
  ], 540, 960, 1.02) + viñeta(.5), "#2a3470"); };

S.eructa = (k, D) => { const { svg, capas, viñeta, filtros, trozos, texto, back, entre, onda, sacudida } = L();
  const b = k > .2 && k < .9 ? 1 : .1, [dx, dy] = sacudida(k, k > .2 && k < .5 ? 1.2 : 0), g = 2600;
  const discos = [ROJO, "#2ee6a8", "#ffd23f", "#7b4dff", "#ff7a3d"].map((c, i) => { const t = k - .25 - i * .08; if (t < 0) return ""; const vx = (i - 2) * 420, vy = -1500 + i * 60;
    let x = 540 + vx * t, y = 870 + vy * t + g * t * t / 2; if (y > 1230) y = 1230; return disco(x, y, .8, t * 500 * (i % 2 ? 1 : -1) * (y >= 1230 ? 0 : 1) + (i - 2) * 12, c); }).join("");
  return svg(filtros() + capas([
    { z: .3, svg: salon(k) },
    { z: 1, svg: `<g transform="translate(${dx},${dy})">${consola(540, 900, 1.2, { k, boca: b })}</g>${onda(540, 870, k - .25, { col: "#ffd23f", r: 500 })}${discos}
      <g transform="translate(540,460) rotate(-6) scale(${back(entre(k, .2, .45))})">${texto(0, 0, "¡BUUURP!", 140, "#ffd23f", { borde: 16 })}</g>` },
  ], 540, 960, 1.02) + viñeta(.5), "#2a3470"); };

S.calma = (k, D) => { const { svg, texto, back, entre, P, viñeta, eur } = L();
  const tiendas = [["Tienda A", 24.99], ["Tienda B", 19.49], ["Tienda C", 14.99], ["Tienda D", 9.95]];
  const gana = back(entre(k, D - 1.3, D - .9));
  return svg(`<rect width="1080" height="1920" fill="#08102e"/><rect width="1080" height="190" fill="#0b1338"/>${texto(80, 125, "pillao", 84, P.amar, { borde: false, ancla: "start" })}${texto(1000, 120, "Comparando 36 tiendas", 40, "#8fa3ff", { borde: false, fuente: "IB", ancla: "end" })}
    ${tiendas.map(([t, p], i) => { const a = back(entre(k, .1 + i * .25, .35 + i * .25)), ok = i === 3;
      return `<g transform="translate(540,${520 + i * 170}) scale(${a * (ok ? 1 + .06 * gana : 1)})"><rect x="-430" y="-66" width="860" height="132" rx="24" fill="${ok && gana > .2 ? P.menta : "#13254f"}" ${ok && gana > .2 ? 'stroke="#000" stroke-width="8"' : ""}/>${texto(-390, 18, t, 52, ok && gana > .2 ? "#04261a" : "#dfe6ff", { borde: false, ancla: "start" })}${texto(390, 22, eur(p), 64, ok && gana > .2 ? "#04261a" : "#dfe6ff", { borde: false, ancla: "end" })}</g>`; }).join("")}
    <g transform="translate(540,1220) scale(${gana})">${texto(0, 0, "EL MÁS BARATO", 72, P.menta, { borde: 10 })}</g>${viñeta(.45)}`, "#08102e"); };

S.ronronea = (k, D) => { const { svg, capas, chico, viñeta, filtros, entre, lerp, eo, ciclo, mezclaPose, brillos, texto } = L();
  const anda = entre(k, 0, .5), x = lerp(1150, 860, eo(anda)), da = entre(k, .5, .9), feliz = k > 1.1, vib = feliz ? Math.sin(k * 60) * 4 : 0;
  const pose = anda < 1 ? ciclo(k, 1.6) : mezclaPose("quieto", "senala", da);
  const dq = (k - .55) / .35, discoX = lerp(760, 540, Math.min(1, Math.max(0, dq))), discoY = lerp(980, 870, Math.min(1, Math.max(0, dq))) - Math.sin(Math.min(1, Math.max(0, dq)) * Math.PI) * 120;
  return svg(filtros() + capas([
    { z: .3, svg: salon(k) },
    { z: 1, svg: `<g transform="translate(${vib},0)">${consola(480, 900, 1.05, { k, boca: k > .5 && k < .95 ? .7 : 0, feliz, mira: .6 })}</g>${dq < 1 ? disco(discoX, discoY, .6, dq * 360, "#2ee6a8") : ""}
      ${chico(x, 1250, .62, { k, pose, cara: feliz ? "sonrisa" : "normal", mira: -.7, lado: -1 })}
      ${feliz ? brillos(k, 10, 200, 500, 560, 400, "#ff8fa3") + texto(480, 470, "rrrrr", 70, "#ff8fa3", { borde: 8, extra: `opacity="${entre(k, 1.1, 1.3)}"` }) : ""}` },
  ], 560, 960, 1.04) + viñeta(.5), "#2a3470"); };

S.noche = (k, D) => { const { svg, capas, viñeta, filtros, entre, eo, muelle, sacudida, glow } = L();
  // de noche: la consola crece a golpes (cada «latido») y la luz se vuelve roja
  const s = 1 + .25 * muelle(entre(k, .2, .7), 5, 1.5) + .35 * muelle(entre(k, 1.4, 1.9), 5, 1.5), [dx, dy] = sacudida(k, (k > .2 && k < .4) || (k > 1.4 && k < 1.6) ? 1 : 0);
  return svg(filtros() + capas([
    { z: .3, svg: salon(k, 1) + `<g transform="translate(860,380)"><circle r="90" fill="#fff1c9"/><circle cx="34" cy="-24" r="80" fill="#0a0d22"/></g>` },
    { z: 1, svg: `<g transform="translate(${dx},${dy})">${consola(540, 980, s, { k, boca: .15, malo: k > 1.4, mira: 0 })}</g>` },
  ], 540, 960, 1.02 + .05 * eo(entre(k, 0, D))) + `<rect width="1080" height="1920" fill="#000" opacity=".35"/>` + viñeta(.8), "#0a0d22"); };

S.gato = (k, D, ctx) => { const { svg, capas, viñeta, filtros, entre, eo, lerp, sacudida } = L();
  const desp = k > D - .7, b = lerp(.1, .55, eo(entre(k, .3, D - .6))) + (desp ? .3 : 0), [dx, dy] = sacudida(k, desp && k < D - .4 ? 1 : 0);
  return svg(filtros() + capas([
    { z: .3, svg: salon(k, 1) },
    { z: .85, svg: `<g transform="translate(${dx},${dy})">${consola(330, 1000, 1.6, { k, boca: b, malo: true, mira: .9 })}</g>` },
    { z: 1, svg: `<ellipse cx="820" cy="1290" rx="260" ry="50" fill="#5a2a4a"/>${gato(860, 1210, .9, k, desp)}` },
  ], 600, 1000, lerp(1, 1.18, eo(entre(k, 0, D)))) + `<rect width="1080" height="1920" fill="#000" opacity=".3"/>` + viñeta(.8), "#0a0d22"); };
})();
