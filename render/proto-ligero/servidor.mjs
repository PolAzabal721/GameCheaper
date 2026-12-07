// Sirve precios.json y precios-resto.json de la variante (con gzip, como la web real); lo demás lo trae de pillaojuegos.com
import http from "node:http"; import { readFileSync } from "node:fs"; import { gzipSync } from "node:zlib";
const [V, PORT] = process.argv.slice(2);
const cache = {};
http.createServer(async (req, res) => {
  const ruta = req.url.split("?")[0];
  if (ruta === "/precios.json" || ruta === "/precios-resto.json") {
    const gz = cache[ruta] ||= gzipSync(readFileSync(V + ruta));
    res.writeHead(200, { "content-type": "application/json", "content-encoding": "gzip", "cache-control": "no-cache" }); return res.end(gz);
  }
  try {
    const r = await fetch("https://pillaojuegos.com" + req.url, { headers: { "accept-encoding": "identity" } });
    const b = Buffer.from(await r.arrayBuffer());
    const h = { "content-type": r.headers.get("content-type") || "application/octet-stream", "cache-control": "max-age=600" };
    const comp = /text|javascript|json|svg/.test(h["content-type"]); 
    res.writeHead(r.status, comp ? { ...h, "content-encoding": "gzip" } : h); res.end(comp ? gzipSync(b) : b);
  } catch (e) { res.writeHead(502); res.end(String(e)); }
}).listen(+PORT);
