// Pillao Bloques · «La ciudad de bloques» · Parte 3: La pieza más barata del universo
document.write('<script src="bloques-comun.js"><\/script>');
window.HISTORIA = {
  titulo: "La ciudad de bloques · 3/3", continua: "FIN…", siguiente: "¿O NO?", musica: "m-epica", web: "pillaobloques.com",
  musicaFin: (T) => T.vuelta.t0 + .3,
  ESC: [
    { s: "techo", subY: 1620, f: "El cohete atravesó el techo… con Bruno *dentro*.", sfx: [[0, "cohete", 1], [.3, "rotura", .8], [.4, "golpe", .8]] },
    { s: "espacio", subY: 1620, f: "Subieron tan alto que la ciudad parecía *una pieza diminuta*.", sfx: [[0, "whoosh", .6]] },
    { s: "luna", subY: 1620, f: "Aterrizaron en la luna, y los muñecos clavaron *una bandera*.", sfx: [[.3, "golpe", .7], [1.2, "piezas", .6]] },
    { s: "bandera", subY: 1620, f: "Ponía: «Aquí está la pieza más barata *del universo*».", sfx: [[0, "brillo", .7], [.4, "aplausos", .3]] },
    { s: "vuelta", subY: 1620, f: "Bruno despertó en su cama… pero en la mesa faltaba *una pieza*.", sfx: [[0, "encender", .4], [-1.1, "latido", 1]] },
  ],
};
(function () {
const S = HISTORIA.S = {};
const L = () => window.L;
const cohete = (x, y, s, k, fuego = 1) => { const { bloque, P, glow } = L(), cols = ["#ff5a4e", "#2f7bff", "#ffd23f", "#2ee6a8", "#e9ecff"];
  return `<g transform="translate(${x},${y}) scale(${s})">${fuego ? `${glow(0, 380, 260, "#ff7a3d", .6)}<path d="M-90 300 Q 0 ${520 + Math.sin(k * 30) * 40} 90 300Z" fill="#ff7a3d"/><path d="M-50 300 Q 0 ${430 + Math.sin(k * 40) * 30} 50 300Z" fill="${P.amar}"/>` : ""}
    ${[...Array(12)].map((_, i) => bloque(-60 + (i % 2) * 120, 270 - Math.floor(i / 2) * 58, 120, 58, cols[i % 5])).join("")}<path d="M-120 -100 L 0 -300 L 120 -100Z" fill="${P.coral}"/><circle cx="0" cy="60" r="44" fill="#9fdcff" stroke="#fff" stroke-width="10"/></g>`; };
const estrellas = (k, n = 60) => { const { rnd } = L(); return [...Array(n)].map((_, i) => `<circle cx="${rnd(i) * 1080}" cy="${(rnd(i + 5) * 1920 + k * 300 * (.3 + rnd(i + 2))) % 1920}" r="${1 + rnd(i + 3) * 4}" fill="#fff" opacity="${.3 + rnd(i + 4) * .7}"/>`).join(""); };
S.techo = (k, D) => { const { eo, lerp, P, svg, rnd, texto, back, sacudida } = L();
  const sube = eo(k / D), [dx, dy] = sacudida(k, Math.max(0, 1 - k), 90);
  const trozos = [...Array(20)].map((_, i) => { const a = rnd(i) * 6.28, v = 200 + rnd(i + 1) * 600; return L().bloque(540 + Math.cos(a) * v * k, 500 + Math.sin(a) * v * k * .5 + 700 * k * k, 70, 34, ["#e9ecff", "#c9cbe0", P.coral][i % 3], { rot: a * 100 * k }); }).join("");
  return svg(`<g transform="translate(${dx},${dy})"><rect y="0" width="1080" height="${lerp(520, 200, sube)}" fill="#24306a"/>${cohete(540, lerp(1200, 500, sube), 1.1, k)}${trozos}</g>${texto(540, 300, "¡DESPEGUE!", 140, P.amar, { borde: 12, extra: `opacity="${eo(k / .2)}"` })}`, "#0b1026"); };
S.espacio = (k, D) => { const { eo, lerp, P, svg } = L();
  return svg(`${estrellas(k)}<circle cx="540" cy="${lerp(1700, 2300, eo(k / D))}" r="520" fill="#2f7bff"/><path d="M200 ${lerp(1500, 2100, eo(k / D))} q 120 -60 220 0 q 80 40 160 -20" stroke="#2ee6a8" stroke-width="60" fill="none" opacity=".8"/>${cohete(540, 760, .85, k)}`, "#05071a"); };
S.luna = (k, D) => { const { eo, back, lerp, P, svg, figura } = L();
  const baja = eo(k / 1.2), clava = back((k - 1.3) / .5);
  return svg(`${estrellas(0)}<ellipse cx="540" cy="1720" rx="900" ry="380" fill="#c9cbe0"/>${[[260, 1600, 60], [780, 1660, 80], [520, 1800, 50]].map(([x, y, r]) => `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r * .4}" fill="#a9abc4"/>`).join("")}
    ${cohete(300, lerp(600, 1180, baja), .6, k, baja < 1 ? 1 : 0)}<g transform="translate(700,1420) scale(.8)">${figura(0, 0, 1, { k, color: P.menta, saluda: true })}</g>
    <g transform="translate(860,1500) scale(1,${clava})"><rect x="-6" y="-420" width="12" height="420" fill="#e9ecff"/><rect x="6" y="-420" width="200" height="120" fill="${P.coral}"/></g>`, "#05071a"); };
S.bandera = (k, D) => { const { back, P, svg, texto } = L();
  return svg(`${estrellas(0)}<ellipse cx="540" cy="1820" rx="900" ry="300" fill="#c9cbe0"/><g transform="translate(540,760) rotate(${Math.sin(k * 3) * 3}) scale(${back(k / .4)})"><rect x="-430" y="-200" width="40" height="760" fill="#e9ecff"/>
    <rect x="-390" y="-200" width="820" height="420" rx="10" fill="${P.coral}"/>${texto(20, -90, "AQUÍ ESTÁ", 60, "#fff", { borde: false })}${texto(20, 10, "LA PIEZA MÁS BARATA", 58, "#fff", { borde: false })}${texto(20, 110, "DEL UNIVERSO", 76, P.amar, { borde: false })}</g>`, "#05071a"); };
S.vuelta = (k, D) => { const { eo, P, cuarto, leo, cam, svg, glow } = L();
  const mira = eo((k - (D - 1.4)) / .4);
  return svg(`<g transform="${cam(520, 1050, 1.45, 540, 880)}">${cuarto(k, { sinTorre: true, ventana: () => `<rect x="-170" y="-200" width="340" height="400" fill="#87b6ff"/><circle cx="60" cy="-60" r="60" fill="#ffd23f"/>` })}${leo(250, 1180, .85, { k, ...BRUNO, cara: mira > .5 ? "susto" : "normal", mira: mira })}
    ${ciudadBloques(500, 1018, .55, k)}${mira > .3 ? `<rect x="514" y="1002" width="30" height="20" fill="#05030f"/>${glow(530, 1010, 80, P.amar, .6 * mira)}` : ""}</g>`, P.suelo); };
})();
