// La web de Leo · «La tienda 37» · Parte 1 (motor 2D + capa pro)
window.HISTORIA = {
  titulo: "La tienda 37 · 1/3", siguiente: "PARTE 2", musica: "m-misterio",
  gancho: "LA TIENDA Nº *37*", ganchoHasta: 2.6, ganchoTam: 130,
  fin: { arriba: "CONTINUARÁ", grande: "PARTE 2", abajo: "¿Quién lleva la tienda 37?" },
  ESC: [
    { s: "lista", f: "En Pillao ha aparecido una tienda *que no existe*.", sfx: [[0, "latido", 1], [.2, "tecla", .4], [1.6, "fallo", .7]] },
    { s: "vende", f: "Vende juegos que *nunca salieron*.", sfx: [[.1, "whoosh", .5], [.6, "brillo", .4]] },
    { s: "precio", f: "Y todos cuestan *cero euros*.", sfx: [[.2, "monedas", .5], [.6, "monedas", .4], [1, "ding", .6]] },
    { s: "compra", f: "Leo compró uno… y a los cinco minutos *llamaron a la puerta*.", corte: "barrido", sfx: [[.4, "tecla", .6], [-1.6, "golpe", .9], [-1.2, "golpe", .9], [-.8, "golpe", .9]] },
    { s: "caja", f: "En el felpudo había una caja *sin remitente*.", sfx: [[.1, "latido", .9], [1.2, "latido", .9]] },
    { s: "disco", f: "Dentro, un juego que se llamaba *«LEO»*.", sfx: [[.2, "sobre", .8], [.5, "brillo", .8], [.6, "subida", .6]] },
    { s: "mira", f: "Lo puso… y en la pantalla salía *él mismo*, mirándole.", corte: "fundido", sfx: [[.2, "encender", .6], [-1.4, "latido", 1.2], [-.4, "golpe", 1]] },
  ],
};
(function () {
const S = HISTORIA.S = {};
const L = () => window.L;
const ROJO = "#ff3b4e";
// 36 tiendas de mentira (diseño propio: un color y unas iniciales) + la 37
const TIENDAS = [...Array(36)].map((_, i) => ({ c: ["#ff7a3d", "#49e0ff", "#ffd23f", "#2ee6a8", "#7b4dff", "#ff5a8a"][i % 6], n: "ABCDEFGHIJKLMNOPRSTUVWXYZ"[i % 25] + "abcdefghijklmnoprstu"[(i * 7) % 20] }));
const fila = (i, y, ok, col, txt) => { const { texto } = L();
  return `<g transform="translate(0,${y})"><rect x="-430" y="-62" width="860" height="124" rx="24" fill="${ok ? "#13254f" : "#2a0b1a"}" ${ok ? "" : `stroke="${ROJO}" stroke-width="8"`}/>
    <rect x="-400" y="-40" width="80" height="80" rx="20" fill="${col}"/>${texto(-360, 18, txt, 40, "#1a1030", { borde: false })}
    ${texto(-290, 16, ok ? "Tienda " + (i + 1) : "Tienda 37", 48, ok ? "#dfe6ff" : ROJO, { borde: false, ancla: "start" })}
    ${texto(400, 16, ok ? "✓" : "???", 48, ok ? "#2ee6a8" : ROJO, { borde: false, ancla: "end" })}</g>`; };
const cabecera = (txt) => { const { texto, P } = L(); return `<rect x="0" y="0" width="1080" height="190" fill="#0b1338"/>${texto(80, 125, "pillao", 84, P.amar, { borde: false, ancla: "start" })}${texto(1000, 120, txt, 40, "#8fa3ff", { borde: false, fuente: "IB", ancla: "end" })}`; };

S.lista = (k, D) => { const { svg, eo, entre, glow, sacudida, viñeta, texto } = L();
  // la lista baja deprisa y frena justo en la 37, que parpadea en rojo
  const desp = eo(entre(k, 0, 1.4)) * (34 * 140 - 160), parp = k > 1.4 ? (Math.floor(k * 6) % 2 ? 1 : .55) : 1, [dx, dy] = sacudida(k, k > 1.55 && k < 1.8 ? .8 : 0);
  const filas = TIENDAS.map((t, i) => { const y = 560 + i * 140 - desp; return y > 540 && y < 1260 ? fila(i, y, true, t.c, t.n) : ""; }).join("");
  const y37 = 560 + 36 * 140 - desp;
  return svg(`<rect width="1080" height="1920" fill="#08102e"/><g transform="translate(${540 + dx},${dy})">${filas}${y37 < 1260 && y37 > 540 ? `<g opacity="${parp}">${glow(0, y37, 520, ROJO, .35)}${fila(36, y37, false, "#05020d", "Ø")}</g>` : ""}</g>
    <rect y="1290" width="1080" height="630" fill="#08102e"/><rect y="0" width="1080" height="470" fill="#08102e"/><defs><linearGradient id="fun" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#08102e" stop-opacity="1"/><stop offset="1" stop-color="#08102e" stop-opacity="0"/></linearGradient></defs><rect y="470" width="1080" height="120" fill="url(#fun)"/>
    ${cabecera("Comparando 36 tiendas")}${viñeta(.5)}`, "#08102e"); };

const caja = (x, y, s, titulo, col, k, o = {}) => { const { texto, glow } = L(), g = Math.floor(k * 9 + x) % 7 === 0 ? 8 : 0;
  return `<g transform="translate(${x + g},${y}) scale(${s}) rotate(${o.rot || 0})">${glow(0, 0, 260, col, .3)}<rect x="-140" y="-190" width="280" height="380" rx="16" fill="#0a0e22"/><rect x="-126" y="-176" width="252" height="352" rx="10" fill="${col}"/>
    <circle cx="0" cy="-40" r="80" fill="#fff" opacity=".25"/>${texto(0, 120, titulo, 34, "#fff", { borde: 6, fuente: "IB" })}
    <g transform="rotate(-18)"><rect x="-150" y="-36" width="300" height="72" rx="8" fill="none" stroke="${ROJO}" stroke-width="10"/>${texto(0, 18, "CANCELADO", 46, ROJO, { borde: false })}</g></g>`; };
S.vende = (k, D) => { const { svg, capas, eo, entre, back, viñeta, filtros, particulas, P } = L();
  const t = (i) => back(entre(k, .1 + i * .18, .5 + i * .18));
  return svg(filtros() + capas([
    { z: .3, svg: `<rect width="1080" height="1920" fill="#120a26"/>${particulas(k, 40, 0, 300, 1080, 1000, "#c9b6ff", 30)}` },
    { z: .8, svg: `<rect x="40" y="1190" width="1000" height="34" rx="10" fill="#3a2a5e"/><rect x="40" y="780" width="1000" height="34" rx="10" fill="#3a2a5e"/>` },
    { z: 1, svg: [["Gato Galáctico 3", "#7b4dff", 230, 600], ["Pingüino Kart", "#2ee6a8", 540, 600, -4], ["Ciudad Sin Nombre", "#ff7a3d", 850, 600, 3], ["Dragón Granjero", "#49e0ff", 380, 1010, 2], ["Robots del Lunes", "#ff5a8a", 700, 1010, -3]].map(([n, c, x, y, r], i) => `<g transform="translate(${x},${y}) scale(${t(i)}) translate(${-x},${-y})">${caja(x, y, .95, n, c, k, { rot: r || 0 })}</g>`).join("") },
  ], 540, 900, 1 + eo(k / D) * .08) + viñeta(.6), "#120a26"); };

S.precio = (k, D) => { const { svg, texto, back, entre, glow, trozos, viñeta, P, eo } = L();
  const precios = [59.99, 69.99, 39.99, 49.99];
  const etiquetas = precios.map((p, i) => { const vuelta = entre(k, .2 + i * .2, .45 + i * .2), y = 520 + i * 200, cero = vuelta > .5;
    return `<g transform="translate(540,${y}) scale(1,${Math.abs(Math.cos(vuelta * Math.PI))})"><rect x="-330" y="-76" width="660" height="152" rx="30" fill="${cero ? P.menta : "#13254f"}" stroke="#000" stroke-width="8"/>${texto(0, 32, cero ? "0,00 €" : L().eur(p), 96, cero ? "#04261a" : "#dfe6ff", { borde: false })}</g>`; }).join("");
  return svg(`<rect width="1080" height="1920" fill="#08102e"/>${glow(540, 820, 700, P.menta, .2 * eo(entre(k, .8, 1.2)))}${etiquetas}${trozos(k - 1, { x: 540, y: 900, n: 18, cols: [P.amar, "#ffe08a"], suelo: 1250, fuerza: 1100, tam: 34 })}${viñeta(.55)}`, "#08102e"); };

S.compra = (k, D) => { const { svg, cuarto, leo, cam, lerp, eo, entre, sacudida, texto, P, glow } = L();
  const pulsa = k > .4, llama = Math.max(0, k - (D - 1.6)), [dx, dy] = sacudida(k, [0, .4, .8].some((t) => llama > t && llama < t + .15) ? .9 : 0);
  const pantalla = (kk) => pulsa ? `<rect x="-190" y="-120" width="380" height="240" fill="#0b1338"/>${texto(0, -20, "COMPRADO", 56, P.menta, { borde: false })}${texto(0, 50, "Tienda 37 · 0,00 €", 30, ROJO, { borde: false, fuente: "IB" })}` : `<rect x="-190" y="-120" width="380" height="240" fill="#0b1338"/><rect x="-120" y="-30" width="240" height="70" rx="35" fill="${ROJO}"/>${texto(0, 18, "COMPRAR", 38, "#fff", { borde: false })}`;
  const z = llama > 0 ? lerp(1.7, 1.25, eo(llama / .4)) : 1.7, cx = llama > 0 ? lerp(330, 540, eo(llama / .4)) : 330;
  return svg(`<g transform="translate(${dx},${dy})"><g transform="${cam(cx, lerp(900, 980, eo(llama / .4)), z, 540, 880)}">${cuarto(k, { pantalla })}${leo(330, 1180, .9, { k, cara: llama > 0 ? "susto" : "sonrisa", mira: llama > 0 ? .9 : 0 })}</g></g>
    ${llama > 0 ? `<g transform="translate(900,620) scale(${L().back(llama / .2)})">${texto(0, 0, "TOC", 120, "#fff", { borde: 14 })}${texto(0, 120, "TOC", 120, "#fff", { borde: 14, extra: `opacity="${llama > .4 ? 1 : 0}"` })}${texto(0, 240, "TOC", 120, "#fff", { borde: 14, extra: `opacity="${llama > .8 ? 1 : 0}"` })}</g>` : ""}`, P.suelo); };

const paquete = (x, y, s, abre = 0, k = 0) => { const { glow, P } = L();
  return `<g transform="translate(${x},${y}) scale(${s})">${abre ? glow(0, -160, 520 * abre, "#fff3c4", .6 * abre) : ""}
    <rect x="-200" y="-170" width="400" height="170" rx="10" fill="#c98a4b"/><rect x="-200" y="-170" width="400" height="20" fill="#a86d34"/><rect x="-20" y="-170" width="40" height="170" fill="#e6b47a"/>
    <g transform="rotate(${-110 * abre} -200 -170)"><rect x="-210" y="-190" width="210" height="30" rx="6" fill="#d89a5a"/></g><g transform="rotate(${110 * abre} 200 -170)"><rect x="0" y="-190" width="210" height="30" rx="6" fill="#d89a5a"/></g>
    ${abre ? [...Array(7)].map((_, i) => { const a = -Math.PI / 2 + (i - 3) * .22; return `<path d="M0 -180 L ${Math.cos(a - .05) * 900} ${-180 + Math.sin(a - .05) * 900} L ${Math.cos(a + .05) * 900} ${-180 + Math.sin(a + .05) * 900}Z" fill="#fff3c4" opacity="${.18 * abre}"/>`; }).join("") : ""}</g>`; };
S.caja = (k, D) => { const { svg, capas, chico, lerp, eo, entre, ciclo, mezclaPose, viñeta, filtros, particulas } = L();
  const anda = entre(k, .3, 1.6), x = lerp(1250, 760, eo(anda)), pose = anda < 1 ? ciclo(k, 1.4, .8) : mezclaPose("quieto", "agachado", entre(k, 1.7, 2.1));
  const puerta = `<rect width="1080" height="1920" fill="#0b0f26"/>${particulas(k, 60, 0, 200, 1080, 1100, "#8fa3ff", 10)}<rect x="200" y="380" width="680" height="880" rx="14" fill="#3a2a5e"/><rect x="230" y="410" width="620" height="850" fill="#1a1238"/>
    <rect x="300" y="470" width="220" height="330" rx="10" fill="#241a4a"/><rect x="560" y="470" width="220" height="330" rx="10" fill="#241a4a"/><circle cx="790" cy="860" r="22" fill="#ffd23f"/><rect y="1250" width="1080" height="670" fill="#141a3e"/><rect x="300" y="1220" width="480" height="40" rx="12" fill="#6b4a2b"/>`;
  return svg(filtros() + capas([
    { z: .3, svg: puerta },
    { z: .9, svg: paquete(540, 1240, .9, 0, k) + `<rect x="420" y="1120" width="240" height="40" rx="6" fill="#fff" opacity=".85"/><path d="M440 1140 h 200" stroke="#c9cde8" stroke-width="8" stroke-dasharray="20 12"/>` },
    { z: 1, svg: chico(x, 1250, .7, { k, pose, cara: "miedo", mira: -.6, lado: -1 }) },
  ], 540, 1000, 1.05 + eo(k / D) * .1) + `<rect width="1080" height="1920" fill="#000" opacity="${.15 + .1 * Math.sin(k * 2)}"/>` + viñeta(.7), "#0b0f26"); };

const portadaLeo = (k) => { const { texto, npc } = L();
  return `<rect x="-170" y="-230" width="340" height="460" rx="16" fill="#0a0e22"/><rect x="-156" y="-216" width="312" height="432" rx="10" fill="#ff7a3d"/>
    <rect x="-156" y="60" width="312" height="156" fill="#1a1238"/>${npc(0, 40, 13, { k, col: { g: "#ff7a3d", G: "#e0622a", h: "#2a1b3d", H: "#2a1b3d", y: "#fff", b: "#2b3470", n: "#f4f4fb" }, sombra: false })}
    ${texto(0, 160, "LEO", 96, "#fff", { borde: 10 })}`; };
S.disco = (k, D) => { const { svg, eo, entre, back, viñeta, brillos, lerp } = L();
  const abre = eo(entre(k, .1, .6)), sube = back(entre(k, .5, 1.1));
  return svg(`<rect width="1080" height="1920" fill="#0b0f26"/>${paquete(540, 1300, 1.3, abre, k)}
    <g transform="translate(540,${lerp(1260, 760, sube)}) scale(${.5 + .7 * sube}) rotate(${(1 - sube) * 20 + Math.sin(k * 2) * 2})">${portadaLeo(k)}</g>${brillos(k, 14, 200, 400, 680, 700)}${viñeta(.6)}`, "#0b0f26"); };

S.mira = (k, D) => { const { svg, cuarto, leo, cam, lerp, eo, entre, P, sacudida, glow } = L();
  // primer plano de la pantalla: en ella, Leo de espaldas en su cuarto… que se gira despacio y sonríe a cámara
  const gira = eo(entre(k, .7, D - .6)), sonrie = k > D - .5, [dx, dy] = sacudida(k, k > D - .5 && k < D - .25 ? 1 : 0);
  const mini = (kk) => `<rect x="-200" y="-130" width="400" height="260" fill="#151d45"/><rect x="-200" y="70" width="400" height="60" fill="#0f1536"/>
    <g transform="scale(.5)">${leo(0, 130, 1, { k: kk, cara: sonrie ? "sonrisa" : "normal", mira: lerp(-1, 0, gira), parpa: 0, silla: false })}</g>
    ${sonrie ? `<rect x="-200" y="-130" width="400" height="260" fill="#ff3b4e" opacity="${.12 + .08 * Math.sin(kk * 30)}"/>` : ""}
    <rect x="-200" y="${-130 + ((kk * 160) % 260)}" width="400" height="6" fill="#fff" opacity=".08"/>`;
  const z = lerp(2.3, 3.1, eo(entre(k, 0, D)));
  return svg(`<g transform="translate(${dx},${dy})"><g transform="${cam(330, 830, z, 540, 760)}">${cuarto(k, { pantalla: mini, parpadeo: sonrie })}</g></g>${sonrie ? glow(540, 760, 700, "#ff3b4e", .25) : ""}`, P.suelo); };
})();
