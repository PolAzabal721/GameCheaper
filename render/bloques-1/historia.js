// Pillao Bloques · «La ciudad de bloques» · Parte 1: Se encendió sola
document.write('<script src="bloques-comun.js"><\/script>');
window.HISTORIA = {
  titulo: "La ciudad de bloques · 1/3", siguiente: "PARTE 2", musica: "m-juguete", web: "pillaobloques.com",
  musicaFin: (T) => T.figura.t0 + .5,
  ESC: [
    { s: "piezas", subY: 1600, f: "Bruno montó una ciudad de bloques de *diez mil piezas*.", sfx: [...Array(8)].map((_, i) => [.1 + i * .22, "piezas", .4]) },
    { s: "cuarto", f: "La montó comparando precios en su web… *pieza a pieza*.", sfx: [[0, "tecla", .4], [.5, "tecla", .4]] },
    { s: "noche", subY: 1600, f: "Pero a las tres de la mañana, la ciudad *se encendió sola*.", sfx: [[.6, "encender", .8], [.9, "brillo", .5]] },
    { s: "pieza", subY: 1600, f: "Una pieza se movió. Luego otra… y *otra más*.", sfx: [[.4, "piezas", .7], [1.2, "piezas", .7], [2, "piezas", .8]] },
    { s: "figura", subY: 1600, f: "Y un muñeco de bloques se levantó… y *saludó*.", sfx: [[.2, "piezas", .8], [-1.2, "latido", 1], [-1, "ding", .6]] },
  ],
};
(function () {
const S = HISTORIA.S = {};
const L = () => window.L;
S.piezas = (k, D) => { const { eo, back, P, svg, texto, glow } = L();
  return svg(`${glow(540, 1100, 700, P.amar, .18)}<g transform="translate(0,${(1 - eo(k / .8)) * 120})">${ciudadBloques(540, 1350, 1.5, k, .6)}</g>${texto(540, 380, "10.000", 200, P.amar, { borde: 14 })}${texto(540, 490, "PIEZAS", 90, "#fff")}`, "#141d48"); };
S.cuarto = (k, D) => { const { eo, lerp, P, cuarto, leo, cam, svg } = L();
  return svg(`<g transform="${cam(lerp(420, 560, eo(k / D)), 1020, lerp(1.35, 1.6, eo(k / D)), 540, 860)}">${cuarto(k, { sinTorre: true })}${leo(250, 1180, .85, { k, ...BRUNO, mira: .8, cara: "sonrisa" })}${ciudadBloques(500, 1018, .55, k)}</g>`, P.suelo); };
S.noche = (k, D) => { const { eo, P, svg, glow } = L();
  const luz = eo((k - .6) / .5);
  return svg(`${ciudadBloques(540, 1350, 1.5, k, luz)}<rect width="1080" height="1920" fill="#000" opacity="${.35 * (1 - luz)}"/>`, "#070a1c"); };
S.pieza = (k, D) => { const { eo, back, P, svg, bloque } = L();
  const m = [.4, 1.2, 2].map((t) => eo((k - t) / .45));
  return svg(`${ciudadBloques(540, 1500, 1.5, k, 1)}${bloque(300 + 160 * m[0], 1100 - 60 * m[0], 160, 80, P.coral, { rot: 20 * Math.sin(m[0] * 3) })}${bloque(780 - 140 * m[1], 1150 - 120 * m[1], 160, 80, "#2f7bff", { rot: -15 * Math.sin(m[1] * 3) })}${bloque(540, 980 - 140 * m[2], 160, 80, P.menta, { rot: 360 * m[2] })}`, "#070a1c"); };
S.figura = (k, D) => { const { eo, back, P, svg, figura, glow } = L();
  const sube = back((k - .2) / .6), saluda = k > D - 1.4;
  return svg(`${ciudadBloques(540, 1650, 1.5, k, 1)}${glow(540, 1000, 500, P.amar, .3)}<g transform="translate(540,${1180}) scale(${2.2 * sube})">${figura(0, 0, 1, { k, color: P.coral, saluda })}</g>`, "#070a1c"); };
})();
