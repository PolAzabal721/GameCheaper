// Vuelve a calcular las huellas de los scripts de la política de seguridad (CSP) de una página ya generada, igual que
// proteger() de scripts/paginas.mjs. Hace falta cuando se cambia el código de la portada después de generarla (prototipos).
// Uso: node cloudflare/csp.mjs <archivo.html>…
import { readFileSync, writeFileSync } from "node:fs"; import { createHash } from "node:crypto";
for (const f of process.argv.slice(2)) {
  const html = readFileSync(f, "utf8");
  const huellas = [...html.matchAll(/<script(?![^>]*\bsrc=)(?![^>]*type="application\/(?:ld\+)?json")[^>]*>([\s\S]*?)<\/script>/g)]
    .map((m) => `'sha256-${createHash("sha256").update(m[1], "utf8").digest("base64")}'`);
  const nuevo = html.replace(/(<meta http-equiv="Content-Security-Policy" content="[^"]*?)script-src 'self'[^;"]*/, `$1script-src 'self' ${huellas.join(" ")}`);
  if (nuevo === html) console.log("Sin CSP que cambiar: " + f); else writeFileSync(f, nuevo);
}
