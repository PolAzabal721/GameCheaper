// Prueba: banners de Admitad de cada tienda a la que estamos unidos
import { writeFileSync } from "node:fs";
const ID = process.env.ADMITAD_CLIENT_ID.trim(), SEC = process.env.ADMITAD_CLIENT_SECRET.trim();
const t = await (await fetch("https://api.admitad.com/token/", { method: "POST", headers: { Authorization: "Basic " + Buffer.from(ID + ":" + SEC).toString("base64"), "Content-Type": "application/x-www-form-urlencoded" },
  body: new URLSearchParams({ grant_type: "client_credentials", client_id: ID, scope: "advcampaigns_for_website websites banners_for_website" }) })).json();
if (!t.access_token) { console.log("Sin token", JSON.stringify(t).slice(0, 300)); process.exit(1); }
const H = { Authorization: "Bearer " + t.access_token };
const webs = (await (await fetch("https://api.admitad.com/websites/?limit=50", { headers: H })).json()).results || [];
const out = [];
for (const w of webs) {
  const d = await (await fetch(`https://api.admitad.com/advcampaigns/website/${w.id}/?limit=500`, { headers: H })).json();
  for (const c of d.results || []) {
    if (c.connection_status !== "active") continue;
    const b = await (await fetch(`https://api.admitad.com/banners/${c.id}/website/${w.id}/?limit=500`, { headers: H })).json();
    const bs = (b.results || []).map((x) => ({ n: x.name, tipo: x.type, w: x.size_width, h: x.size_height, img: x.banner_image_url || x.image, html: undefined, link: x.direct_link || x.ref_link, desde: x.creation_date }));
    console.log(`${w.name} · ${c.name}: ${bs.length} banners`, JSON.stringify([...new Set(bs.map((x) => x.w + "x" + x.h))]).slice(0, 300), b.results ? "" : JSON.stringify(b).slice(0, 150));
    out.push({ web: w.name, tienda: c.name, banners: bs });
  }
}
writeFileSync("banners.json", JSON.stringify(out, null, 1));
