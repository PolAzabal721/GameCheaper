// Prueba: qué tiene Hacoo (Admitad) de LEGO y cartas, y SoftZone (Tradedoubler)
import { writeFileSync } from "node:fs";
const ID = process.env.ADMITAD_CLIENT_ID.trim(), SEC = process.env.ADMITAD_CLIENT_SECRET.trim();
const t = await (await fetch("https://api.admitad.com/token/", { method: "POST", headers: { Authorization: "Basic " + Buffer.from(ID + ":" + SEC).toString("base64"), "Content-Type": "application/x-www-form-urlencoded" },
  body: new URLSearchParams({ grant_type: "client_credentials", client_id: ID, scope: "advcampaigns_for_website websites" }) })).json();
if (!t.access_token) console.log("Sin token Admitad", JSON.stringify(t).slice(0, 200));
const H = { Authorization: "Bearer " + t.access_token };
const webs = (await (await fetch("https://api.admitad.com/websites/?limit=50", { headers: H })).json()).results || [];
for (const w of webs) {
  const d = await (await fetch(`https://api.admitad.com/advcampaigns/website/${w.id}/?limit=500`, { headers: H })).json();
  for (const c of d.results || []) if (/hacoo/i.test(c.name)) {
    console.log("HACOO en web", w.name, "estado", c.connection_status, "feeds:", JSON.stringify(c.feeds_info).slice(0, 600));
    for (const f of c.feeds_info || []) { const u = f.csv_link || f.xml_link; if (u) { const r = await fetch(u); const b = Buffer.from(await r.arrayBuffer()); writeFileSync(`hacoo-${w.id}.${f.csv_link ? "csv" : "xml"}`, b); console.log("descargado", b.length, "bytes", r.status); } }
  }
}
