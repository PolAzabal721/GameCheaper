// GOG por Admitad (feeds/gog-<país>.json, de scripts/gog_catalogo.py): su catálogo entero con el precio de ese país y nuestro enlace.
// Va con la misma tienda que ya teníamos («itad-gog», oficial) para no duplicarla: cuando hay catálogo propio, lo que llegaba
// de GOG por IsThereAnyDeal se salta. Fuera bandas sonoras, artbooks y extras (no son juegos).
const EXTRA = /\b(soundtracks?|ost|original sound ?track|artbook|art ?book|wallpapers?|goodies|making of|digital comic|manual|audiobook)\b/i;
export const gogNombre = (n) => String(n || "").replace(/[™®©]/g, "").replace(/\s+/g, " ").trim();
export function gogFilas(filas) {
  const out = [];
  for (const x of filas || []) {
    if (!(x.p > 0) || !x.n || EXTRA.test(x.n)) continue;
    const nombre = gogNombre(x.n); if (!nombre) continue;
    out.push({ nombre, tipo: x.t === "dlc" ? "dlc" : "juego", precio: x.p, regular: x.r > x.p ? x.r : undefined, url: x.u, img: x.img, rk: x.rk });
  }
  return out;
}
