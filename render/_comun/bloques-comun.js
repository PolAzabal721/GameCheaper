// Piezas comunes de «La ciudad de bloques» (Pillao Bloques): Bruno y la ciudad de bloques. Se carga desde historia.js.
window.BRUNO = { ropa: "#f59e0b", ropa2: "#d97706", pelo: "#3b2414" };
window.ciudadBloques = (x, y, s, k, luces = 0) => { const L = window.L, cols = ["#ff5a4e", "#2f7bff", "#ffd23f", "#2ee6a8", "#c48bff"];
  const torres = [[-260, 5], [-150, 8], [-40, 4], [70, 10], [180, 6], [280, 3]];
  return `<g transform="translate(${x},${y}) scale(${s})">${torres.map(([tx, n], i) => [...Array(n)].map((_, f) => L.bloque(tx, -f * 52 - 26, 100, 52, cols[(i + f) % 5]) + (luces ? `<rect x="${tx - 14}" y="${-f * 52 - 36}" width="28" height="20" rx="4" fill="${L.P.amar}" opacity="${luces * (L.rnd(i * 10 + f) > .35 ? .95 : .15)}"/>` : "")).join("")).join("")}
    ${luces ? L.glow(0, -200, 420, L.P.amar, .25 * luces) : ""}</g>`; };
