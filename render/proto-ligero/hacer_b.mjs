// B: primer archivo con solo lo que se ve al entrar (60 más populares + 30 de cada tipo) y los totales del catálogo entero
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
const a1 = JSON.parse(readFileSync("a1.json", "utf8")), a2 = JSON.parse(readFileSync("a2.json", "utf8"));
const todos = [...a1.juegos, ...a2.juegos];
const orden = [...todos].sort((x, y) => (x.pop || 99999) - (y.pop || 99999) || (y.ofertas || []).length - (x.ofertas || []).length);
const ids = new Set(orden.slice(0, 60).map((j) => j.id));
for (const t of ["software", "tarjeta", "dlc", "skins", "edicion"]) orden.filter((j) => j.tipo === t).slice(0, 30).forEach((j) => ids.add(j.id));
mkdirSync("A", { recursive: true }); mkdirSync("B", { recursive: true });
writeFileSync("A/precios.json", JSON.stringify(a1)); writeFileSync("A/precios-resto.json", JSON.stringify(a2));
writeFileSync("B/precios.json", JSON.stringify({ ...a1, juegos: todos.filter((j) => ids.has(j.id)) }));
writeFileSync("B/precios-resto.json", JSON.stringify({ ...a2, juegos: todos.filter((j) => !ids.has(j.id)) }));
console.log("claves de un juego:", Object.keys(a1.juegos[0]).join(","), "| A primero:", a1.juegos.length, "B primero:", ids.size, "total:", todos.length);
