// La web de Leo · «La partida del abuelo» · Parte 1 (motor 2D + capa pro)
window.HISTORIA = {
  titulo: "La partida del abuelo · 1/3", siguiente: "PARTE 2", musica: "m-misterio",
  gancho: "NO *CARGAR*", ganchoHasta: 2.6, ganchoTam: 150,
  fin: { arriba: "CONTINUARÁ", grande: "PARTE 2", abajo: "¿Quién es el niño?" },
  ESC: [
    { s: "tarjeta", f: "El abuelo de Leo dejó una partida guardada que pone: *NO CARGAR*.", sfx: [[0, "latido", 1], [1.2, "latido", 1], [2.4, "latido", 1]] },
    { s: "consola", f: "Leo encontró la consola en Pillao, por *doce euros*.", corte: "barrido", sfx: [[.3, "tecla", .4], [1.4, "monedas", .6], [1.6, "ding", .6]] },
    { s: "carga", f: "La encendió… y pulsó *CARGAR*.", sfx: [[.1, "encendido", .7], [1.1, "tecla", .7], [1.3, "subida", .5]] },
    { s: "casa", f: "La partida era una casa *igual que la suya*… en 1998.", sfx: [[.2, "brillo", .5]] },
    { s: "nino", f: "Y dentro jugaba un niño *idéntico a Leo*.", sfx: [[.3, "latido", 1], [1.4, "latido", 1]] },
    { s: "escribe", f: "El niño miró a la pantalla y escribió: *«No deberías haberla cargado»*.", sfx: [[.3, "fallo", .6], [1, "tecla", .3], [1.3, "tecla", .3], [1.6, "tecla", .3], [1.9, "tecla", .3], [2.2, "tecla", .3]] },
    { s: "apaga", f: "Y la tele se apagó *sola*.", sfx: [[.4, "golpe", .9], [-.8, "latido", 1.3]] },
  ],
};
(function () {
const S = HISTORIA.S = {};
const L = () => window.L;
const COL_LEO = { g: "#ff7a3d", G: "#e0622a", h: "#2a1b3d", H: "#2a1b3d", y: "#ffffff", b: "#2b3470", n: "#f4f4fb" };
const ROJO = "#ff3b4e";

// Tele de tubo (diseño propio). contenido en coordenadas de pantalla (centro 0,0; 640×480). apagado: 0..1 (efecto de apagado)
const tele = (x, y, s, k, contenido, o = {}) => { const { glow } = L(), ap = o.apagado || 0;
  const sx = ap < .5 ? 1 : Math.max(.004, 1 - (ap - .5) * 2), sy = ap < .5 ? Math.max(.006, 1 - ap * 2) : .006, luz = ap >= 1 ? 0 : 1;
  return `<g transform="translate(${x},${y}) scale(${s})">${luz ? glow(0, 0, 700, o.tinte || "#7fb6ff", .25) : ""}
    <rect x="-420" y="-330" width="840" height="660" rx="60" fill="#4a3424"/><rect x="-400" y="-310" width="800" height="620" rx="50" fill="#5c4230"/>
    <rect x="-360" y="-280" width="720" height="560" rx="70" fill="#0a0a12"/>
    <svg x="-330" y="-250" width="660" height="500" overflow="hidden"><g transform="translate(330,250)"><g transform="scale(${sx},${sy})">
      <rect x="-330" y="-250" width="660" height="500" fill="#000"/>${luz ? contenido : ""}
      ${[...Array(60)].map((_, i) => `<rect x="-330" y="${-250 + i * 8.4}" width="660" height="3" fill="#000" opacity=".22"/>`).join("")}
      <rect x="-330" y="${-250 + ((k * 220) % 520)}" width="660" height="22" fill="#fff" opacity=".05"/></g>
      ${ap > 0 && ap < 1 ? `<ellipse cx="0" cy="0" rx="${330 * sx}" ry="${14}" fill="#fff" opacity="${1 - ap * .6}"/>` : ""}</g></svg>
    <rect x="-360" y="-280" width="720" height="560" rx="70" fill="none" stroke="#000" stroke-width="10" opacity=".5"/>
    <path d="M-300 -240 Q 0 -270 300 -240" stroke="#fff" stroke-width="16" opacity=".07" fill="none"/>
    <rect x="-180" y="330" width="360" height="40" rx="12" fill="#3a281c"/></g>`; };
const pixTexto = (x, y, txt, tam, col = "#fff") => L().texto(x, y, txt, tam, col, { fuente: "MONO", borde: tam * .14 });
// la casa de Leo en píxel (para el juego) y en dibujo (para la vida real): misma forma, mismos colores
const casaPix = (x, y, tam) => L().pix(["......rrrr......", ".....rrrrrr.....", "....rrrrrrrr....", "...rrrrrrrrrr...", "..rrrrrrrrrrrr..", ".kwwwwwwwwwwwwk.", ".kwbbwwwwwwbbwk.", ".kwbbwwnnwwbbwk.", ".kwwwwwnnwwwwwk.", ".kwwwwwnnwwwwwk.", "gggggggggggggggg"], x, y, tam, { w: "#e9d9b8", n: "#7a3e1d", b: "#49e0ff" });
const casaVec = (x, y, s) => `<g transform="translate(${x},${y}) scale(${s})"><path d="M-250 -170 L 0 -330 L 250 -170Z" fill="#e04a3a"/><rect x="-220" y="-170" width="440" height="270" fill="#e9d9b8"/>
  <rect x="-180" y="-120" width="90" height="80" rx="6" fill="#49e0ff"/><rect x="90" y="-120" width="90" height="80" rx="6" fill="#49e0ff"/><rect x="-45" y="-30" width="90" height="130" rx="6" fill="#7a3e1d"/><rect x="-300" y="100" width="600" height="30" fill="#3fbf4f"/></g>`;

S.tarjeta = (k, D) => { const { svg, glow, particulas, sacudida, texto, viñeta, lerp, eo } = L();
  const [dx, dy] = sacudida(k, .35 + .25 * Math.abs(Math.sin(k * 2.5)), 55);
  const vigas = [...Array(5)].map((_, i) => `<path d="M${-100 + i * 300} 0 L ${200 + i * 200} 1920" stroke="#2a1a12" stroke-width="60" opacity=".55"/>`).join("");
  return svg(`<rect width="1080" height="1920" fill="#160e0b"/>${vigas}<rect y="1250" width="1080" height="670" fill="#24160f"/>${[...Array(8)].map((_, i) => `<rect x="0" y="${1260 + i * 80}" width="1080" height="6" fill="#160e0b"/>`).join("")}
    <path d="M1080 120 L 200 1300 L 900 1350Z" fill="#fff3c4" opacity=".08"/>${glow(540, 900, 520, "#fff3c4", .2)}${particulas(k, 70, 100, 300, 900, 1000, "#fff3c4", 12)}
    <g transform="translate(${540 + dx},${930 + dy}) rotate(${-6 + dx * .3}) scale(${lerp(1.05, 1.15, eo(k / D))})">
      <rect x="-210" y="-280" width="420" height="560" rx="30" fill="#3a3f55"/><rect x="-190" y="-260" width="380" height="520" rx="22" fill="#4a5068"/>
      ${[...Array(9)].map((_, i) => `<rect x="${-170 + i * 40}" y="180" width="24" height="60" rx="4" fill="#ffd23f"/>`).join("")}
      <rect x="-160" y="-220" width="320" height="330" rx="10" fill="#f4ecd8" transform="rotate(2)"/>
      <g transform="rotate(-4)">${texto(0, -110, "NO", 120, ROJO, { borde: false, fuente: "ID" })}${texto(0, 20, "CARGAR", 92, ROJO, { borde: false, fuente: "ID" })}</g>
      <path d="M-120 60 Q 0 80 120 50" stroke="${ROJO}" stroke-width="10" fill="none" stroke-linecap="round"/>
      <rect x="-210" y="-280" width="420" height="560" rx="30" fill="#c9b08a" opacity=".18"/></g>${viñeta(.75)}`, "#160e0b"); };

S.consola = (k, D) => { const { svg, texto, back, entre, trozos, P, glow, viñeta } = L();
  const r = back(entre(k, .1, .5)), sello = back(entre(k, 1.3, 1.6));
  const consola = `<g transform="translate(0,-120)"><rect x="-230" y="-90" width="460" height="180" rx="24" fill="#b9bccb"/><rect x="-230" y="-90" width="460" height="40" rx="20" fill="#d2d5e2"/><circle cx="-150" cy="10" r="26" fill="#8a90b8"/><rect x="40" y="-10" width="140" height="30" rx="8" fill="#5a5f7a"/><circle cx="150" cy="60" r="10" fill="${ROJO}"/>
    <g transform="translate(310,40)"><rect x="-70" y="-40" width="140" height="80" rx="30" fill="#8a90b8"/><circle cx="-30" cy="0" r="10" fill="#3a3f55"/><circle cx="30" cy="0" r="10" fill="${ROJO}"/></g></g>`;
  return svg(`<rect width="1080" height="1920" fill="#08102e"/><rect width="1080" height="190" fill="#0b1338"/>${texto(80, 125, "pillao", 84, P.amar, { borde: false, ancla: "start" })}
    <g transform="translate(540,800) scale(${r})"><rect x="-420" y="-380" width="840" height="760" rx="40" fill="#13254f"/>${glow(0, -120, 360, "#fff", .08)}${consola}
      ${texto(0, 160, "Consola de 1998", 64, "#fff", { borde: false })}${texto(0, 240, "Comparada en 36 tiendas", 40, "#8fa3ff", { borde: false, fuente: "IB" })}</g>
    <g transform="translate(760,1200) rotate(-10) scale(${sello})"><rect x="-200" y="-80" width="400" height="160" rx="30" fill="${P.menta}" stroke="#000" stroke-width="10"/>${texto(0, 36, "12,00 €", 104, "#04261a", { borde: false })}</g>
    ${trozos(k - 1.4, { x: 760, y: 1190, n: 16, cols: [P.amar, "#ffe08a"], suelo: 1250, fuerza: 1000, tam: 30 })}${viñeta(.5)}`, "#08102e"); };

const menu = (k, sel, carga) => { const flecha = Math.floor(k * 4) % 2 ? "▶" : " ";
  return `<rect x="-330" y="-250" width="660" height="500" fill="#101a6b"/>${pixTexto(0, -170, "PARTIDA DEL ABUELO", 40, "#ffd23f")}
    ${pixTexto(-40, -60, (sel === 0 ? flecha : " ") + " CARGAR", 56, sel === 0 ? "#fff" : "#8a90b8")}${pixTexto(-40, 40, (sel === 1 ? flecha : " ") + " NO CARGAR", 56, sel === 1 ? "#fff" : "#8a90b8")}
    ${carga > 0 ? `<rect x="-250" y="130" width="500" height="50" fill="#000"/><rect x="-245" y="135" width="${490 * carga}" height="40" fill="#3fbf4f"/>${pixTexto(0, 230, "CARGANDO...", 34, "#fff")}` : `${pixTexto(0, 200, "GUARDADO: 13/11/1998", 30, "#8a90b8")}`}`; };
S.carga = (k, D) => { const { svg, capas, chico, entre, eo, viñeta, filtros, lerp } = L();
  const sel = k < .9 ? 1 : 0, carga = entre(k, 1.2, D);
  return svg(filtros() + capas([
    { z: .3, svg: `<rect width="1080" height="1920" fill="#120c1c"/><rect y="1250" width="1080" height="670" fill="#1b1228"/>` },
    { z: .9, svg: tele(540, 820, 1.08, k, menu(k, sel, carga), { apagado: k < .3 ? 1 - k / .3 * 1 : 0 }) },
    { z: 1, svg: chico(900, 1500, 1, { k, pose: "quieto", cara: "asombro", mira: -.9, sombra: false }) },
  ], 540, 900, lerp(1, 1.08, eo(k / D))) + viñeta(.6), "#120c1c"); };

const pueblo = (k, nino) => { const { npc } = L();
  return `<rect x="-330" y="-250" width="660" height="500" fill="#6fd0ff"/><rect x="-330" y="90" width="660" height="160" fill="#3fbf4f"/>${casaPix(-60, 100, 22)}
    ${pixTexto(230, -190, "1998", 46, "#fff")}${nino ? `<g transform="translate(0,0)">${npc(170 + Math.sin(k * 1.5) * 40, 215, 15, { k, col: COL_LEO, sombra: false })}</g>` : ""}`; };
S.casa = (k, D) => { const { svg, entre, eo, viñeta, texto, lerp } = L();
  // arriba la partida (píxel) y abajo la casa de Leo de verdad: son la misma
  const a = eo(entre(k, .3, .9));
  return svg(`<rect width="1080" height="1920" fill="#120c1c"/>${tele(540, 600, .78, k, pueblo(k, false))}
    <g opacity="${a}" transform="translate(0,${lerp(60, 0, a)})"><rect x="140" y="930" width="800" height="330" rx="26" fill="#1c2a5e"/><defs><linearGradient id="cie3" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2a3a8a"/><stop offset="1" stop-color="#6f7bd8"/></linearGradient></defs><rect x="150" y="940" width="780" height="310" rx="20" fill="url(#cie3)"/>${casaVec(540, 1180, .7)}${texto(830, 1000, "HOY", 46, "#fff", { borde: 6 })}</g>
    ${texto(540, 900, "=", 120, "#ffd23f", { borde: 12, extra: `opacity="${eo(entre(k, .9, 1.2))}"` })}${viñeta(.6)}`, "#120c1c"); };

S.nino = (k, D) => { const { svg, capas, chico, viñeta, filtros, lerp, eo, entre } = L();
  return svg(filtros() + capas([
    { z: .3, svg: `<rect width="1080" height="1920" fill="#120c1c"/>` },
    { z: .9, svg: tele(600, 760, 1.12, k, pueblo(k, true)) },
    { z: 1, svg: chico(150, 1600, 1.25, { k, pose: "manosCara", cara: "asombro", mira: .8, sombra: false }) },
  ], 560, 900, lerp(1.05, 1.15, eo(entre(k, 0, D)))) + viñeta(.6), "#120c1c"); };

const dialogo = (k, txt, n) => `<rect x="-320" y="40" width="640" height="200" fill="#000"/><rect x="-310" y="50" width="620" height="180" fill="none" stroke="#fff" stroke-width="6"/>
  ${pixTexto(0, 125, txt.slice(0, n).split("|")[0], 50, "#fff")}${pixTexto(0, 200, (txt.slice(0, n).split("|")[1] || ""), 50, ROJO)}`;
S.escribe = (k, D) => { const { svg, npc, entre, viñeta, sacudida, glow } = L();
  const txt = "NO DEBERÍAS|HABERLA CARGADO", n = Math.floor(entre(k, .9, D - .3) * txt.length), [dx, dy] = sacudida(k, Math.floor(k * 7) % 5 === 0 ? .4 : 0);
  const cara = `<rect x="-330" y="-250" width="660" height="500" fill="#3a0a14"/>${npc(0, 30, 15, { k, col: { ...COL_LEO, k: "#000" }, quieto: true, sombra: false })}${dialogo(k, txt, n)}`;
  return svg(`<rect width="1080" height="1920" fill="#0b0508"/>${glow(540, 800, 760, ROJO, .2 + .1 * Math.sin(k * 9))}<g transform="translate(${dx},${dy})">${tele(540, 800, 1.18, k, cara, { tinte: ROJO })}</g>${viñeta(.75)}`, "#0b0508"); };

S.apaga = (k, D, ctx) => { const { svg, entre, viñeta, glow } = L();
  // la tele se apaga sola (raya y punto)… y en la oscuridad se abren dos ojos rojos
  const ap = entre(k, .35, .85), ojos = entre(k, D - .9, D - .6), parp = (k % 2.2) > 2.1 ? .1 : 1;
  const negro = `<rect x="-330" y="-250" width="660" height="500" fill="#000"/>`;
  return svg(`<rect width="1080" height="1920" fill="#050306"/>${tele(540, 800, 1.18, k, `<rect x="-330" y="-250" width="660" height="500" fill="#3a0a14"/>`, { apagado: ap })}
    ${ojos > 0 ? `<g opacity="${ojos}">${glow(470, 760, 120, ROJO, .6)}${glow(610, 760, 120, ROJO, .6)}<ellipse cx="470" cy="760" rx="34" ry="${20 * parp}" fill="${ROJO}"/><ellipse cx="610" cy="760" rx="34" ry="${20 * parp}" fill="${ROJO}"/></g>` : ""}${viñeta(.85)}`, "#050306"); };
})();
