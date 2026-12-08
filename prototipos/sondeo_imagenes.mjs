// Mide el peso de las fotos de juegos por tienda (host) y prueba versiones más pequeñas de la misma foto.
import { readFileSync } from "node:fs";
const d = JSON.parse(readFileSync(process.argv[2], "utf8")); const P = d.prefijos || [];
const larga = (u) => typeof u === "string" && u[0] === "~" ? (P[parseInt(u[1], 36)] || "") + u.slice(2) : u;
const STEAM = "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/";
const urls = []; for (const j of d.juegos) for (const v0 of [j.img, j.cov].flat()) { if (!v0 || typeof v0 !== "string") continue; let v = larga(v0); if (v.startsWith("sc:")) v = STEAM + v.slice(3); else if (v.startsWith("s:")) v = STEAM + v.slice(2) + "/header.jpg"; urls.push(v); }
const porHost = {}; for (const u of urls) { try { const h = new URL(u).host; (porHost[h] ||= []).push(u); } catch {} }
const hosts = Object.entries(porHost).sort((a, b) => b[1].length - a[1].length).slice(0, 16);
const H = { "accept": "image/avif,image/webp,image/apng,image/*,*/*;q=0.8", "user-agent": "Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Mobile Safari/537.36" };
async function peso(u) { try { const r = await fetch(u, { headers: H }); const b = await r.arrayBuffer(); return r.ok ? `${Math.round(b.byteLength / 1024)}KB ${r.headers.get("content-type")}` : `HTTP ${r.status}`; } catch (e) { return "fallo " + e.message.slice(0, 40); } }
const CAND = (u) => {
  const x = new URL(u), c = [];
  c.push(["cdn-cgi w460", `${x.origin}/cdn-cgi/image/w=460,q=80,f=auto${x.pathname}${x.search}`]);
  if (/[?&]w=\d+/.test(u)) c.push(["w=460", u.replace(/([?&]w=)\d+/, "$1460")]); else c.push(["?w=460", u + (x.search ? "&" : "?") + "w=460"]);
  if (/\d{3,4}x\d{3,4}/.test(u)) c.push(["NxM menor", u.replace(/(\d{3,4})x(\d{3,4})/, (m, a, b) => `${Math.round(a / 2)}x${Math.round(b / 2)}`)]);
  if (/image\d+w/.test(u)) c.push(["image250w", u.replace(/image\d+w/, "image250w")]);
  if (/media\.rawg\.io\/media\//.test(u)) c.push(["rawg 420", u.replace("/media/", "/media/resize/420/-/")]);
  if (/t_[a-z_0-9]+/.test(u)) c.push(["igdb t_screenshot_med", u.replace(/t_[a-z_0-9]+/, "t_screenshot_med")]);
  if (/upload\//.test(u)) c.push(["cloudinary w460", u.replace("upload/", "upload/w_460,f_auto,q_auto/")]);
  if (/s-microsoft/.test(u)) { const b = u.replace(/[?&]w=\d+/, ""); const s = b.includes("?") ? "&" : "?"; c.push(["ms w460 jpg", b + s + "w=460&format=jpg"], ["ms w460 jpg q70", b + s + "w=460&q=70&format=jpg"], ["ms w460 webp", b + s + "w=460&format=webp"]); }
  if (/\.png($|\?)/.test(u)) c.push(["png→jpg", u.replace(/\.png/, ".jpg")]);
  return c;
};
for (const [h, l] of hosts) {
  console.log(`\n== ${h}: ${l.length} fotos`);
  for (const u of l.filter((x) => /\.png|s-microsoft/.test(x)).slice(0, 4)) {
    console.log(`  original ${await peso(u)} · ${u.slice(0, 140)}`);
    for (const [n, c] of CAND(u)) console.log(`     ${n}: ${await peso(c)}`);
  }
}
