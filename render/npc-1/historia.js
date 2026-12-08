// La web de Leo · «El NPC de mi cocina» · Parte 1 (motor 2D + capa pro)
window.HISTORIA = {
  titulo: "El NPC de mi cocina · 1/3", siguiente: "PARTE 2", musica: "m-retro",
  gancho: "HAY UN *NPC* EN SU COCINA", ganchoHasta: 2.6,
  fin: { arriba: "CONTINUARÁ", grande: "PARTE 2", abajo: "¿Qué le pasa a Leo dentro?" },
  ESC: [
    { s: "cocina", f: "Esta mañana había un *NPC* en la cocina de Leo.", sfx: [[0, "encendido", .5], [.55, "whoosh", .35], [1.75, "whoosh", .35], [2.15, "rotura", .9]] },
    { s: "bucle", f: "Y solo sabía decir: *«¡Bonito día para una aventura!»*", sfx: [[.25, "tecla", .5], [1.35, "tecla", .5], [2.45, "tecla", .5]] },
    { s: "busca", f: "Leo buscó la frase en Pillao… y salió *Aldea Verde 2*.", corte: "barrido", sfx: [[.2, "tecla", .35], [.5, "tecla", .35], [.8, "tecla", .35], [-1.2, "ding", .7]] },
    { s: "llora", f: "Al verlo, el NPC lloró: *«Mis amigos siguen dentro»*.", sfx: [[.3, "fallo", .35]] },
    { s: "salen", f: "Entonces, del monitor salió una *gallina*… y un herrero.", sfx: [[.35, "golpe", .9], [.4, "brillo", .6], [-1.1, "golpe", .9], [-1.05, "brillo", .6]] },
    { s: "tiembla", f: "Y la pantalla empezó a *temblar*.", sfx: [[0, "latido", 1], [.3, "motor", .5], [.9, "rotura", .6]] },
    { s: "mano", f: "Una mano gigante metió a Leo *dentro del juego*.", sfx: [[.1, "whoosh2", .9], [.9, "golpe", 1], [1.2, "subida", .8], [-0.3, "encender", .7]] },
  ],
};
(function () {
const S = HISTORIA.S = {};
const L = () => window.L;
const VERDE = "#3fbf4f", CIELO1 = "#ff9a6b", CIELO2 = "#ffd27a";
// Leo en píxel (el mismo sprite del NPC con su sudadera naranja)
const COL_LEO = { g: "#ff7a3d", G: "#e0622a", h: "#2a1b3d", H: "#2a1b3d", y: "#ffffff", b: "#2b3470", n: "#f4f4fb" };

// ---------- fondos ----------
const cocina = (k, o = {}) => { const { P, glow } = L();
  const sol = `<g transform="translate(800,560)"><svg x="-200" y="-200" width="400" height="400" overflow="hidden">
      <defs><linearGradient id="cie" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6f7bd8"/><stop offset=".6" stop-color="${CIELO1}"/><stop offset="1" stop-color="${CIELO2}"/></linearGradient></defs>
      <rect width="400" height="400" fill="url(#cie)"/><circle cx="200" cy="${330 - Math.min(40, k * 6)}" r="90" fill="#fff3c4"/>
      <path d="M0 330 Q 100 290 200 320 T 400 300 L 400 400 L 0 400Z" fill="#2a3470"/><path d="M0 360 Q 120 330 240 360 T 400 350 L 400 400 L 0 400Z" fill="#1c2558"/></svg>
    <rect x="-8" y="-200" width="16" height="400" fill="#e9ecff"/><rect x="-200" y="-8" width="400" height="16" fill="#e9ecff"/><rect x="-216" y="-216" width="432" height="432" rx="14" fill="none" stroke="#e9ecff" stroke-width="20"/><rect x="-236" y="210" width="472" height="26" rx="10" fill="#c9cde8"/></g>`;
  const azulejos = [...Array(9)].map((_, i) => [...Array(4)].map((__, j) => `<rect x="${i * 60}" y="${760 + j * 60}" width="56" height="56" rx="6" fill="#e9ecff" opacity="${(i + j) % 2 ? .1 : .16}"/>`).join("")).join("");
  return `<rect width="1080" height="1920" fill="#2f3f8f"/>${glow(800, 560, 620, CIELO1, .35)}${sol}${azulejos}
    <rect y="1250" width="1080" height="670" fill="#1b2350"/>${[...Array(10)].map((_, i) => `<path d="M${i * 120 - 200} 1920 L ${i * 120 + 40} 1250" stroke="#2a3470" stroke-width="6"/>`).join("")}
    <rect y="1240" width="1080" height="18" fill="#141a3e"/>`; };
const mostrador = (k, tostada) => { const { P } = L();
  return `<rect x="-20" y="990" width="470" height="260" rx="10" fill="#e9ecff"/><rect x="-20" y="970" width="490" height="40" rx="14" fill="#c9cde8"/>
    <rect x="20" y="1040" width="190" height="180" rx="12" fill="#d8dcf2"/><rect x="230" y="1040" width="190" height="180" rx="12" fill="#d8dcf2"/><circle cx="190" cy="1130" r="10" fill="#8a90b8"/><circle cx="250" cy="1130" r="10" fill="#8a90b8"/>
    ${tostada}<g transform="translate(250,975)"><rect x="-110" y="-120" width="220" height="130" rx="40" fill="#ff5a4e"/><rect x="-70" y="-128" width="50" height="14" rx="7" fill="#1a1030"/><rect x="20" y="-128" width="50" height="14" rx="7" fill="#1a1030"/><rect x="80" y="-70" width="40" height="18" rx="9" fill="#ffd23f"/><path d="M-90 -100 Q 0 -112 90 -100" stroke="#fff" stroke-width="8" opacity=".4" fill="none"/></g>`; };
// Tostada de píxel que salta en bucle de la tostadora (el «bucle» del NPC)
const tostada = (k, per = 1.2) => { const q = (k % per) / per, y = 860 - Math.sin(q * Math.PI) * 330, rot = q * 360;
  return `<g transform="translate(${250 + Math.sin(q * Math.PI) * 30},${y}) rotate(${rot})" shape-rendering="crispEdges"><rect x="-36" y="-40" width="72" height="80" fill="#c98a4b"/><rect x="-28" y="-32" width="56" height="64" fill="#f2c98b"/><rect x="-16" y="-20" width="12" height="12" fill="#c98a4b"/></g>`; };

// ---------- escenas ----------
S.cocina = (k, D) => { const { svg, capas, chico, npc, eo, lerp, entre, ciclo, mezclaPose, trozos, viñeta, filtros } = L();
  const anda = entre(k, .35, 1.35), x = lerp(1300, 820, eo(anda)), para = entre(k, 1.35, 1.6);
  const pose = anda < 1 ? ciclo(k, 1.8) : mezclaPose("quieto", "susto", para);
  // la taza cae de la mano a 1.55 s y se rompe al tocar el suelo
  const tc = k - 1.55, ty = 860 + 2600 * tc * tc / 2, rota = tc > 0 && ty >= 1250;
  const taza = tc < 0 ? "" : rota ? trozos(k - 1.55 - Math.sqrt(2 * 390 / 2600), { x: 720, y: 1245, suelo: 1250, n: 12, cols: ["#fff", "#49e0ff", "#e9ecff"], fuerza: 900, abre: 160, tam: 26 })
    : `<g transform="translate(${720 - tc * 60},${ty}) rotate(${tc * 400})"><rect x="-34" y="-40" width="68" height="76" rx="12" fill="#fff"/><rect x="-34" y="-40" width="68" height="18" rx="9" fill="#49e0ff"/><path d="M34 -20 q 30 0 30 22 q 0 22 -30 22" stroke="#fff" stroke-width="12" fill="none"/></g>`;
  const z = lerp(1.0, 1.12, eo(k / Math.max(D, 3)));
  return svg(filtros() + capas([
    { z: .25, svg: cocina(k) },
    { z: .9, svg: mostrador(k, tostada(k)) + npc(530, 1250, 24, { k }) },
    { z: 1, svg: chico(x, 1250, .78, { k, pose, cara: para > .3 ? "susto" : "normal", mira: -.6 }) + taza },
  ], 560, 1000, z) + viñeta(.5), "#2f3f8f"); };

S.bucle = (k, D) => { const { svg, capas, chico, npc, bocadillo, back, viñeta, filtros, entre } = L();
  const n = Math.floor(k / 1.1), q = (k % 1.1) / 1.1, aparece = back(q / .18);
  const ojo = Math.floor(k * 8) % 4 === 0 ? 1 : 0;   // a Leo le da un tic en el ojo
  return svg(filtros() + capas([
    { z: .2, svg: cocina(k), blur: 8 },
    { z: .8, svg: npc(560, 1250, 40, { k }) },
    { z: 1, svg: `<g transform="translate(0,${n % 2 ? 6 : 0})">${bocadillo(560, 520, "¡Bonito día para una aventura!", { pixel: true, tam: 46, a: aparece })}</g>
      ${L().texto(940, 380, "x" + (n + 1), 90, "#ffd23f", { borde: 12, extra: `opacity="${n ? 1 : 0}"` })}
      ${chico(120, 1500, 1.05, { k, pose: "manosCara", cara: "enfado", parpa: ojo, mira: .7, sombra: false })}` },
  ], 540, 960, 1.02 + k * .01) + viñeta(.55), "#2f3f8f"); };

const pantallaPillao = (k, D) => { const { P, texto, back, eo, entre, pix } = L();
  const frase = "bonito día para una aventura", n = Math.floor(entre(k, .15, 1.1) * frase.length), r = back(entre(k, D - 1.4, D - 1));
  const portada = `<rect x="-300" y="-170" width="600" height="340" rx="18" fill="#2a8a3a"/><rect x="-300" y="40" width="600" height="130" fill="#3fbf4f"/>
    <g shape-rendering="crispEdges"><rect x="-220" y="-60" width="150" height="110" fill="#c98a4b"/><path d="M-240 -60 L -145 -140 L -50 -60Z" fill="#e04a3a"/><rect x="-170" y="0" width="40" height="50" fill="#7a3e1d"/>
    <rect x="60" y="-90" width="40" height="140" fill="#7a3e1d"/><rect x="20" y="-160" width="120" height="100" fill="#2a8a3a"/><rect x="190" y="-40" width="110" height="90" fill="#c98a4b"/><path d="M175 -40 L 245 -100 L 315 -40Z" fill="#3b6fd8"/></g>
    ${texto(0, -110, "ALDEA VERDE 2", 64, "#ffd23f", { fuente: "MONO", borde: 10 })}`;
  return `<rect x="-380" y="-560" width="760" height="1120" rx="30" fill="#0b1338"/><rect x="-380" y="-560" width="760" height="120" rx="30" fill="#13254f"/>
    ${texto(-330, -478, "pillao", 64, P.amar, { borde: false, ancla: "start" })}
    <rect x="-330" y="-400" width="660" height="96" rx="48" fill="#fff"/><circle cx="-280" cy="-352" r="20" fill="none" stroke="#8a90b8" stroke-width="7"/>
    ${texto(-240, -334, frase.slice(0, n) + (Math.floor(k * 3) % 2 && n < frase.length ? "|" : ""), 38, "#1a1030", { borde: false, fuente: "IB", ancla: "start" })}
    <g transform="translate(0,-20) scale(${r})">${portada}<rect x="-300" y="190" width="600" height="190" rx="18" fill="#13254f"/>
      ${texto(-270, 270, "Aldea Verde 2", 58, "#fff", { borde: false, ancla: "start" })}${texto(-270, 340, "Coincidencia: 100 %", 40, P.menta, { borde: false, fuente: "IB", ancla: "start" })}</g>`; };
S.busca = (k, D) => { const { svg, capas, npc, chico, viñeta, filtros, lerp, eo } = L();
  return svg(filtros() + capas([
    { z: .2, svg: cocina(k), blur: 14 },
    { z: 1, svg: `<g transform="translate(540,${lerp(860, 820, eo(k / D))}) scale(.95)">${pantallaPillao(k, D)}</g>` },
    { z: 1, svg: npc(930, 1460 - Math.min(1, k / .6) * 230, 22, { k, sombra: false }) },
  ], 540, 960, 1) + viñeta(.6), "#2f3f8f"); };

S.llora = (k, D) => { const { svg, capas, npc, trozos, viñeta, filtros, pix, texto, osc } = L();
  // lágrimas de píxel que caen y rebotan en el suelo
  const lagrimas = [0, 1, 2, 3, 4].map((i) => trozos((k - .3 - i * .45) % 2.2, { x: 560 + (i % 2 ? 60 : -60), y: 640, suelo: 1250, n: 3, sem: i * 7, pixel: true, cols: ["#7fd6ff", "#49e0ff"], fuerza: 300, ang: 90, abre: 60, tam: 22, g: 2400 })).join("");
  // en la portada, los aldeanos golpean el cristal desde dentro
  const amigos = [-160, 0, 160].map((dx, i) => `<g transform="translate(${dx},${40 + (Math.floor(k * 6 + i) % 2) * -10})">${L().npc(0, 0, 8, { k: k + i * .3, sombra: false })}</g>`).join("");
  return svg(filtros() + capas([
    { z: .2, svg: cocina(k), blur: 8 },
    { z: .85, svg: npc(560, 1250, 44, { k, quieto: true, col: { s: "#f2b58b" } }) + lagrimas },
    { z: 1, svg: `<g transform="translate(${270 + osc(k, .4, 8)},1080) rotate(-8)"><rect x="-190" y="-150" width="380" height="290" rx="22" fill="#0b1338"/><rect x="-170" y="-130" width="340" height="250" rx="12" fill="#2a8a3a"/><rect x="-170" y="40" width="340" height="80" fill="#3fbf4f"/>${amigos}${texto(0, -80, "ALDEA VERDE 2", 34, "#ffd23f", { fuente: "MONO", borde: 6 })}</g>` },
  ], 540, 960, 1.04) + viñeta(.6), "#2f3f8f"); };

// el cuarto de Leo con el monitor grande
const monitorGrande = (k, brillo, contenido, sac = [0, 0]) => { const { monitor, glow } = L();
  return `${glow(540 + sac[0], 760 + sac[1], 620, VERDE, .35 * brillo)}<g transform="translate(${sac[0]},${sac[1]})">${monitor(540, 760, 720, 470, contenido, 1 + 2 * brillo)}</g>`; };
const cuartoAncho = (k) => `<rect width="1080" height="1920" fill="#151d45"/><rect y="1250" width="1080" height="670" fill="#0f1536"/><rect y="1240" width="1080" height="18" fill="#0a0e22"/>
  <rect x="140" y="1070" width="800" height="34" rx="12" fill="#3a2a5e"/><rect x="180" y="1104" width="30" height="146" fill="#3a2a5e"/><rect x="870" y="1104" width="30" height="146" fill="#3a2a5e"/>`;
const juegoDentro = (k) => `<rect x="-360" y="-235" width="720" height="470" fill="#6fd06f"/><rect x="-360" y="80" width="720" height="155" fill="#3fbf4f"/>
  <g shape-rendering="crispEdges"><rect x="-300" y="-60" width="130" height="100" fill="#c98a4b"/><path d="M-318 -60 L -235 -130 L -152 -60Z" fill="#e04a3a"/><rect x="150" y="-110" width="36" height="150" fill="#7a3e1d"/><rect x="110" y="-180" width="116" height="90" fill="#2a8a3a"/></g>`;
S.salen = (k, D) => { const { svg, capas, chico, pix, onda, trozos, lineasVel, sacudida, entre, eo, back, viñeta, filtros, GALLINA, HERRERO, mezclaPose } = L();
  const t1 = .35, t2 = D - 1.1, sal1 = k - t1, sal2 = k - t2;
  const sac = sacudida(k, (sal1 > 0 && sal1 < .3 ? 1 : 0) + (sal2 > 0 && sal2 < .3 ? 1 : 0));
  // la gallina sale disparada, cae y corretea a saltitos
  const gx = sal1 < 0 ? 540 : 540 - Math.min(1, sal1 / .6) * 300 + (sal1 > .6 ? Math.sin((sal1 - .6) * 3) * 160 : 0);
  const gy = sal1 < 0 ? 760 : sal1 < .6 ? 760 - Math.sin(sal1 / .6 * Math.PI) * 300 + (sal1 / .6) * 490 : 1250 - Math.abs(Math.sin(sal1 * 9)) * 60;
  const gallina = sal1 < 0 ? "" : pix(GALLINA, gx, gy, 30, null);
  const hx = 540 + Math.min(1, Math.max(0, sal2) / .5) * 200, hy = sal2 < 0 ? 760 : sal2 < .5 ? 760 - Math.sin(sal2 / .5 * Math.PI) * 220 + (sal2 / .5) * 490 : 1250;
  const herrero = sal2 < 0 ? "" : pix(HERRERO, hx, hy, 20, null);
  return svg(filtros() + capas([
    { z: .3, svg: cuartoAncho(k) },
    { z: .8, svg: monitorGrande(k, .5 + .5 * Math.abs(Math.sin(k * 3)), juegoDentro(k), sac) + onda(540, 760, sal1, { col: VERDE }) + onda(540, 760, sal2, { col: VERDE }) + trozos(sal1, { x: 540, y: 760, n: 16, pixel: true, cols: ["#3fbf4f", "#ffd23f", "#fff"], suelo: 1250, fuerza: 1200 }) + trozos(sal2, { x: 540, y: 760, n: 16, sem: 40, pixel: true, cols: ["#3fbf4f", "#ffd23f", "#fff"], suelo: 1250, fuerza: 1200 }) },
    { z: 1, svg: gallina + herrero + chico(850, 1250, .62, { k, pose: mezclaPose("quieto", "susto", entre(k, t1, t1 + .2)), cara: k > t1 ? "asombro" : "normal", mira: -.8 }) },
  ], 540, 900, 1.05) + (sal1 > 0 && sal1 < .4 ? `<g opacity="${1 - sal1 / .4}">${lineasVel(540, 760, k)}</g>` : "") + viñeta(.55), "#151d45"); };

S.tiembla = (k, D) => { const { svg, capas, chico, sacudida, trozos, lineasVel, glow, viñeta, filtros, ciclo, entre, lerp, eo } = L();
  const f = .4 + entre(k, 0, D) * 1.4, sac = sacudida(k, f, 60);
  const rayos = [...Array(7)].map((_, i) => { const a = -Math.PI / 2 + (i - 3) * .32 + Math.sin(k * 5 + i) * .05; return `<path d="M540 760 L ${540 + Math.cos(a) * 1400} ${760 + Math.sin(a) * 1400} L ${540 + Math.cos(a + .06) * 1400} ${760 + Math.sin(a + .06) * 1400}Z" fill="#c9ffc9" opacity="${.12 + .1 * Math.sin(k * 20 + i)}"/>`; }).join("");
  const grietas = `<path d="M540 760 l -90 -60 l -40 -90 M540 760 l 120 -40 l 70 -110 M540 760 l 60 110 l -30 80 M540 760 l -140 70" stroke="#e9ffe9" stroke-width="10" fill="none" opacity="${entre(k, .6, 1)}" stroke-linecap="round"/>`;
  const libros = trozos(k - .9, { x: 300, y: 520, n: 6, cols: ["#ff5a4e", "#49e0ff", "#ffd23f", "#2ee6a8"], suelo: 1250, fuerza: 500, ang: -60, tam: 60 });
  const x = lerp(780, 900, eo(entre(k, 0, D)));
  return svg(filtros() + rayos + capas([
    { z: .3, svg: cuartoAncho(k) + `<rect x="220" y="520" width="230" height="16" rx="8" fill="#3a2a5e"/>` },
    { z: .85, svg: monitorGrande(k, 1, juegoDentro(k) + `<rect x="-360" y="-235" width="720" height="470" fill="#fff" opacity="${.2 + .2 * Math.sin(k * 25)}"/>`, sac) + grietas + libros },
    { z: 1, svg: chico(x, 1250, .62, { k, pose: { ...ciclo(k, 1.2, .7), hI: 120, cI: 40, hD: -120, cD: -40 }, lado: -1, cara: "miedo", mira: .6, sudor: k * 1.5 }) },
  ], 540, 900, 1.05 + entre(k, 0, D) * .08) + `<g opacity=".5">${lineasVel(540, 760, k, { r0: 500, a: .3 })}</g>` + viñeta(.65), "#151d45"); };

S.mano = (k, D, ctx) => { const { svg, capas, chico, pix, MANO, trozos, glow, sacudida, entre, eo, back, lerp, viñeta, filtros, npc, bocadillo, onda } = L();
  // 0–0.9 la mano sale y crece · 0.9 agarra · 0.9–1.8 tira de Leo, que se deshace en píxeles hacia la pantalla · luego Leo en píxel dentro
  const sale = eo(entre(k, 0, .9)), tira = entre(k, .95, 1.9), dentro = k > 1.9;
  const sac = sacudida(k, k > .85 && k < 1.2 ? 1.3 : .3);
  const mx = lerp(540, 900, sale), my = lerp(760, 820, sale), ms = lerp(4, 30, sale);
  const mano = tira > 0 ? `<g transform="translate(${lerp(900, 540, eo(tira))},${lerp(820, 760, eo(tira))}) scale(${lerp(1, .15, eo(tira))})">${pix(MANO, 0, 220, 30, null)}</g>` : pix(MANO, mx, my + ms * 6, ms, null);
  const leoX = lerp(850, 540, eo(tira)), leoY = lerp(1250, 900, eo(tira)), leoS = lerp(.62, .05, eo(tira));
  const leo = dentro ? "" : chico(leoX, leoY, leoS, { k, pose: k > .9 ? "susto" : "quieto", cara: k > .7 ? "susto" : "asombro", mira: -.8, estira: 1 + tira * .5, sombra: tira < .1 });
  // chorro de píxeles en espiral hacia la pantalla mientras tira
  const chorro = tira > 0 && tira < 1.2 ? [...Array(40)].map((_, i) => { const q = (tira * 1.6 + i / 40) % 1, a = i * 2.4 + q * 6, r = (1 - q) * 420;
    return `<rect x="${540 + Math.cos(a) * r + (leoX - 540) * (1 - q)}" y="${760 + Math.sin(a) * r * .6 + (leoY - 300 - 760) * (1 - q)}" width="${18 * (1 - q) + 6}" height="${18 * (1 - q) + 6}" fill="${["#ff7a3d", "#2b3470", "#f2b58b", "#2a1b3d"][i % 4]}" opacity="${1 - q * .5}"/>`; }).join("") : "";
  const leoPix = dentro ? `${npc(540, 900 - Math.abs(Math.sin(k * 7)) * 30, 12, { k, col: COL_LEO, sombra: false })}${bocadillo(540, 620, "¡SOCORRO!", { pixel: true, tam: 34, a: back(entre(k, 2.0, 2.3)) })}` : "";
  return svg(filtros() + capas([
    { z: .3, svg: cuartoAncho(k) },
    { z: .85, svg: glow(540, 760, 700, VERDE, .3 + .3 * tira) + `<g transform="translate(${sac[0]},${sac[1]})">${L().monitor(540, 760, 720, 470, juegoDentro(k) + (dentro ? `<g transform="translate(-540,-760)">${leoPix}</g>` : ""), 2)}</g>` },
    { z: 1, svg: leo + mano + chorro + onda(540, 760, k - 1.9, { col: VERDE, r: 600 }) },
  ], 540, 860, 1.05 + .1 * eo(entre(k, 0, .9)) - .05 * eo(tira)) + viñeta(.6), "#151d45"); };
})();
