// Comparador de bloqueadores de anuncios en /sin-anuncios/ (sale de data/adguard.json; de momento solo AdGuard, de Admitad).
// Idea: una web partida en dos que arrastras (con anuncios / sin anuncios) y una calculadora de dos preguntas
// (cuántos dispositivos y cuánto tiempo) que da UN precio, no cuatro tarjetas iguales. Todo el texto sale ya en el HTML
// (los 4 resultados están pintados y solo se enseña uno) para que la traducción de cada país lo coja entero.
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const dolar = (n) => "$" + new Intl.NumberFormat("es-ES", { minimumFractionDigits: Number.isInteger(n) ? 0 : 2, maximumFractionDigits: 2 }).format(n);
const r2 = (n) => Math.round(n * 100) / 100;

// Enlace de afiliado que abre directamente la página de precios (Admitad: destino en «ulp»)
export const enlaceAdguard = (ag) => ag.afiliado ? ag.afiliado + "?ulp=" + encodeURIComponent(ag.web) : ag.web;

export function cuerpoSinAnuncios(ag, raiz = "../") {
  const url = enlaceAdguard(ag);
  const plan = (d, vida) => ag.planes.find((p) => p.disp === d && !!p.vida === vida);
  const desde = r2(plan(3, false).total / 12);
  const res = (d, vida) => {
    const p = plan(d, vida); if (!p) return "";
    const calc = vida ? "Pagas una vez y no se renueva: compensa frente al plan anual a partir del tercer año"
      : d === 3 ? `Sale a ${dolar(r2(p.total / 12))} al mes` : `Sale a ${dolar(r2(p.total / 12 / d))} al mes por dispositivo`;
    return `<div class="sa-res" data-d="${d}" data-t="${vida ? "v" : "1"}"${d === 3 && !vida ? "" : " hidden"}>
<span class="sa-plan">${esc(p.nombre)} · ${vida ? "Para siempre" : "1 año"}</span>
<div class="sa-pr"><strong>${dolar(p.total)}</strong><small>${vida ? "una vez" : "/año"}</small></div>
<span class="sa-calc">${calc}</span>
<ul class="sa-trae"><li>Anuncios y pop-ups en el navegador y en las apps</li><li>Anuncios de YouTube</li><li>Rastreadores y webs peligrosas</li>${d === 9 ? "<li>Control parental</li>" : ""}<li>${d} dispositivos: Windows, Mac, Android e iPhone</li></ul>
<a class="sa-ir" href="${esc(url)}" target="_blank" rel="sponsored noopener" data-t="adguard-${esc(p.id)}">Ver en AdGuard ↗</a></div>`;
  };
  const preguntas = [
    ["¿AdGuard quita los anuncios de YouTube?", "Sí. En el navegador y también en la app de YouTube del móvil Android y de Android TV."],
    ["¿Qué diferencia hay entre Personal y Familia?", "Lo que bloquean es lo mismo. Personal vale para 3 dispositivos y Familia para 9, con control parental."],
    ["¿Merece la pena el plan para siempre?", "Si lo vas a usar más de tres años, sí: pagas una vez y no se renueva."],
    ["¿Por qué un bloqueador de pago y no una extensión gratis?", "Las extensiones gratis solo funcionan en el navegador del ordenador. AdGuard bloquea también dentro de las apps y los juegos del móvil."],
    ["¿Por qué los precios están en dólares?", "Porque AdGuard cobra en dólares. Tu banco lo pasa a tu moneda al pagar, y algunos cobran una pequeña comisión por el cambio."],
  ];
  const cuerpo = `<style>
body{overflow-x:clip}main.wrap{gap:0}main [hidden]{display:none!important}
.sa-hero{display:grid;gap:26px;padding:8px 0 34px;align-items:center}
@media(min-width:900px){.sa-hero{grid-template-columns:1fr 1.05fr;gap:48px;padding:24px 0 48px}}
.sa-hero h1{font-family:var(--f-display,"Bricolage Grotesque"),Figtree,sans-serif;font-weight:800;font-size:clamp(34px,5.6vw,58px);line-height:1;letter-spacing:-1.4px;margin:0 0 16px;text-wrap:balance}
.sa-lead{font-size:17.5px;color:var(--muted);margin:0 0 22px;max-width:46ch}
.sa-desde{display:flex;align-items:baseline;gap:10px;margin:0 0 20px;flex-wrap:wrap}.sa-desde strong{font-family:var(--f-display,"Bricolage Grotesque"),sans-serif;font-weight:800;font-size:44px;line-height:1;font-variant-numeric:tabular-nums}.sa-desde span{color:var(--muted)}
.sa-cta,.sa-ir{display:inline-flex;align-items:center;justify-content:center;min-height:50px;padding:0 24px;border-radius:14px;background:var(--accent);color:#fff;font-weight:800;font-size:16.5px;text-decoration:none;transition:transform .12s,filter .2s}
:root[data-theme="dark"] .sa-cta,:root[data-theme="dark"] .sa-ir{color:#0e1120}@media (prefers-color-scheme:dark){:root:not([data-theme="light"]) .sa-cta,:root:not([data-theme="light"]) .sa-ir{color:#0e1120}}
.sa-cta:hover,.sa-ir:hover{filter:brightness(1.08)}.sa-cta:active,.sa-ir:active{transform:scale(.97)}
.sa-cta:focus-visible,.sa-ir:focus-visible,.sa-seg button:focus-visible,.sa-split input:focus-visible~.sa-mango{outline:3px solid var(--tag);outline-offset:3px}
.sa-so{display:block;margin-top:10px;font-size:13px;color:var(--muted)}
.sa-split{position:relative;border-radius:20px;overflow:hidden;border:1px solid var(--line);background:#f4f5f9;aspect-ratio:4/3.1;user-select:none;touch-action:pan-y;box-shadow:0 30px 60px -34px rgba(0,0,0,.6)}
.sa-pag{position:absolute;inset:0;padding:16px;display:grid;grid-template-rows:auto auto 1fr;gap:10px;color:#1b2033;background:#f4f5f9}
.sa-pag .nv{display:flex;align-items:center;gap:8px}.sa-pag .nv b{font:800 15px Figtree,system-ui,sans-serif}.sa-pag .nv i{flex:1;height:8px;border-radius:9px;background:#dfe2ec}
.sa-pag .tt{margin:0;font:800 19px/1.15 Figtree,system-ui,sans-serif}
.sa-pag .cu{display:grid;grid-template-columns:1.6fr 1fr;gap:10px;align-content:start}
.sa-pag .tx{display:grid;gap:7px;align-content:start}.sa-pag .tx span{height:8px;border-radius:9px;background:#d6d9e5}.sa-pag .ft{height:78px;border-radius:10px;background:linear-gradient(135deg,#8fa0ff,#5d6bd8)}
.sa-ad{border-radius:10px;background:repeating-linear-gradient(-45deg,#ff6b5e,#ff6b5e 9px,#ff8a7f 9px,#ff8a7f 18px);color:#fff;font:800 11.5px/1.15 Figtree,system-ui,sans-serif;display:grid;place-items:center;text-align:center;padding:6px}
.sa-ad.lat{min-height:150px}.sa-ad.ban{height:42px}.sa-ad.pop{position:absolute;left:18%;right:18%;top:40%;height:92px;box-shadow:0 12px 30px rgba(0,0,0,.35);font-size:14px}
.sa-limpia{clip-path:inset(0 0 0 var(--x,50%))}
.sa-hueco{border-radius:10px;border:2px dashed #b9e5cf;background:#eefaf4;display:grid;place-items:center;text-align:center;color:#17784a;font:700 12px/1.2 Figtree,system-ui,sans-serif;min-height:150px}
.sa-raya{position:absolute;top:0;bottom:0;left:var(--x,50%);width:3px;margin-left:-1.5px;background:#fff;box-shadow:0 0 0 1px rgba(0,0,0,.12);pointer-events:none}
.sa-mango{position:absolute;top:50%;left:var(--x,50%);width:46px;height:46px;margin:-23px;border-radius:50%;background:#fff;color:#141a2e;display:grid;place-items:center;box-shadow:0 6px 18px rgba(0,0,0,.3);pointer-events:none}
.sa-split input{position:absolute;inset:0;width:100%;height:100%;opacity:0;cursor:ew-resize;margin:0}
.sa-eti{position:absolute;bottom:12px;font:800 12px Figtree,system-ui,sans-serif;padding:4px 9px;border-radius:99px;pointer-events:none}.sa-eti.l{left:12px;background:#e5484d;color:#fff}.sa-eti.r{right:12px;background:#34d399;color:#06281b}
.sa-pista{font-size:13px;color:var(--muted);margin:10px 2px 0}
.sa-conf{background:var(--surface);border:1px solid var(--line);border-radius:22px;padding:22px;display:grid;gap:22px;scroll-margin-top:90px}
@media(min-width:900px){.sa-conf{grid-template-columns:1fr 1fr;padding:30px;gap:40px}}
.sa-h2{font-family:var(--f-display,"Bricolage Grotesque"),sans-serif;font-weight:800;font-size:clamp(26px,3.6vw,36px);line-height:1.05;letter-spacing:-.6px;margin:0 0 8px}
.sa-i{color:var(--muted);margin:0 0 18px}
.sa-preg{margin:0 0 16px}.sa-preg b{display:block;font-size:14px;margin-bottom:8px}
.sa-seg{display:inline-grid;grid-auto-flow:column;background:var(--bg);border:1px solid var(--line);border-radius:14px;padding:4px;gap:4px}
.sa-seg button{border:0;background:none;color:var(--muted);font:700 15px Figtree,system-ui,sans-serif;padding:10px 16px;border-radius:10px;cursor:pointer;text-align:left;transition:background-color .2s,color .2s}
.sa-seg button small{display:block;font-weight:500;font-size:12px}
.sa-seg button[aria-pressed=true]{background:var(--surface-2);color:var(--ink);box-shadow:inset 0 0 0 1.5px var(--accent)}
.sa-res{background:var(--bg);border:1px solid var(--line);border-radius:18px;padding:22px;display:flex;flex-direction:column;gap:14px}
.sa-plan{font-weight:700;color:var(--muted);font-size:14.5px}
.sa-pr{display:flex;align-items:baseline;gap:8px}.sa-pr strong{font-family:var(--f-display,"Bricolage Grotesque"),sans-serif;font-weight:800;font-size:56px;line-height:1;letter-spacing:-1px;font-variant-numeric:tabular-nums}.sa-pr small{color:var(--muted);font-weight:600;font-size:16px}
.sa-calc{font-size:14px;color:var(--good);font-weight:700;margin-top:-6px}
.sa-trae{list-style:none;margin:0;padding:0;display:grid;gap:7px;font-size:14.5px}.sa-trae li{position:relative;padding-left:27px}
.sa-trae li::before{content:"";position:absolute;left:0;top:3px;width:18px;height:18px;border-radius:50%;background:var(--good)}
.sa-trae li::after{content:"";position:absolute;left:6px;top:7px;width:5px;height:8px;border:solid #fff;border-width:0 2.2px 2.2px 0;transform:rotate(45deg)}
.sa-ir{width:100%}
.sa-vs{margin:46px 0 0}.sa-vs .sa-h2{margin-bottom:16px}
.sa-tabla{width:100%;border-collapse:separate;border-spacing:0;font-size:15px;background:var(--surface);border:1px solid var(--line);border-radius:18px;overflow:hidden}
.sa-tabla th,.sa-tabla td{padding:13px 16px;text-align:left;border-bottom:1px solid var(--line)}.sa-tabla tr:last-child td,.sa-tabla tr:last-child th{border-bottom:0}
.sa-tabla th,.sa-tabla td{background:none;text-transform:none;letter-spacing:0;font-family:inherit}.sa-tabla tbody th{font-size:15px;font-weight:600;color:var(--ink)}.sa-tabla thead th{font-size:13.5px;color:var(--muted);font-weight:700}.sa-tabla td{text-align:center;width:24%;font-weight:800}
@media(max-width:560px){.sa-tabla{table-layout:fixed;font-size:14px}.sa-tabla th,.sa-tabla td{padding:11px 8px}.sa-tabla thead th{font-size:12.5px}.sa-tabla tbody th{font-size:14px;width:50%}.sa-tabla td{width:25%}}.sa-tabla th,.sa-tabla td{display:table-cell!important}.sa-tabla .si{color:var(--good)}.sa-tabla .no{color:#e5484d}
.sa-vpn{margin:30px 0 0;display:flex;gap:14px;align-items:center;background:var(--surface);border:1px solid var(--line);border-radius:18px;padding:16px 18px;text-decoration:none;color:var(--ink)}
.sa-vpn svg{flex:none}.sa-vpn b{display:block}.sa-vpn span span{color:var(--muted);font-size:14px}.sa-vpn em{margin-left:auto;font-style:normal;color:var(--accent);font-weight:800;white-space:nowrap}
@media(max-width:560px){.sa-vpn{flex-wrap:wrap}.sa-vpn em{margin-left:52px}}
.vp-faq{margin:46px 0 0;max-width:760px}.vp-faq details{border-bottom:1px solid var(--line);padding:14px 0}.vp-faq summary{cursor:pointer;font-weight:700;font-size:16.5px}.vp-faq p{color:var(--muted);margin:8px 0 0}
.sa-nota{color:var(--muted);font-size:12.5px;margin:30px 0 30px}
@media (prefers-reduced-motion:reduce){.sa-hero *,.sa-conf *{transition:none!important}}
</style>
<section class="sa-hero">
<div>
<h1>Quita los anuncios de todo, también de YouTube y de las apps</h1>
<p class="sa-lead">AdGuard bloquea anuncios, pop-ups y rastreadores en el ordenador, el móvil y la tele. Te decimos qué plan te sale más barato según cuántos dispositivos tengas.</p>
<div class="sa-desde"><strong>${dolar(desde)}</strong><span>al mes, 3 dispositivos</span></div>
<a class="sa-cta" href="#elegir">Calcular mi plan</a>
<span class="sa-so">Windows, Mac, Android, iPhone y Android TV</span>
</div>
<div>
<div class="sa-split" id="sa-split" style="--x:50%">
<div class="sa-pag" aria-hidden="true"><div class="nv"><b>Noticias Gaming</b><i></i></div><p class="tt">GTA VI bate récords en su primera semana</p><div class="cu"><div class="tx"><span></span><span style="width:90%"></span><span style="width:95%"></span><span style="width:70%"></span><div class="sa-ad ban">ANUNCIO</div><span style="width:85%"></span><span style="width:60%"></span></div><div class="sa-ad lat">ANUNCIO<br>¡GANA UN MÓVIL!</div></div><div class="sa-ad pop">¡OFERTA! ÚLTIMAS UNIDADES</div></div>
<div class="sa-pag sa-limpia" aria-hidden="true"><div class="nv"><b>Noticias Gaming</b><i></i></div><p class="tt">GTA VI bate récords en su primera semana</p><div class="cu"><div class="tx"><span></span><span style="width:90%"></span><span style="width:95%"></span><span style="width:70%"></span><div class="ft"></div><span style="width:85%"></span><span style="width:60%"></span></div><div class="sa-hueco">3 anuncios<br>bloqueados</div></div></div>
<span class="sa-eti l">Sin AdGuard</span><span class="sa-eti r">Con AdGuard</span>
<span class="sa-raya"></span><input type="range" min="0" max="100" value="50" aria-label="Compara la misma web con y sin anuncios"><span class="sa-mango" aria-hidden="true"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="m9 6-6 6 6 6M15 6l6 6-6 6"/></svg></span>
</div>
<p class="sa-pista">Arrastra para ver la misma web con y sin anuncios.</p>
</div>
</section>
<section class="sa-conf" id="elegir">
<div>
<h2 class="sa-h2">¿Qué plan te conviene?</h2>
<p class="sa-i">Contesta dos preguntas y te decimos el precio.</p>
<div class="sa-preg"><b>¿Cuántos dispositivos?</b><div class="sa-seg" data-k="d" role="group" aria-label="¿Cuántos dispositivos?"><button type="button" aria-pressed="true" data-v="3">Hasta 3<small>móvil, ordenador y tablet</small></button><button type="button" aria-pressed="false" data-v="9">Hasta 9<small>toda la familia</small></button></div></div>
<div class="sa-preg"><b>¿Cuánto tiempo?</b><div class="sa-seg" data-k="t" role="group" aria-label="¿Cuánto tiempo?"><button type="button" aria-pressed="true" data-v="1">1 año<small>se renueva</small></button><button type="button" aria-pressed="false" data-v="v">Para siempre<small>pagas una vez</small></button></div></div>
</div>
<div aria-live="polite">${res(3, false)}${res(9, false)}${res(3, true)}${res(9, true)}</div>
</section>
<section class="sa-vs"><h2 class="sa-h2">¿Y no me vale uno gratis?</h2>
<table class="sa-tabla"><thead><tr><th scope="col">Lo que bloquea</th><th scope="col">Extensión gratis</th><th scope="col">AdGuard</th></tr></thead><tbody>
<tr><th scope="row">Anuncios en las webs</th><td class="si">Sí</td><td class="si">Sí</td></tr>
<tr><th scope="row">Anuncios dentro de apps y juegos del móvil</th><td class="no">No</td><td class="si">Sí</td></tr>
<tr><th scope="row">App de YouTube en el móvil y la tele</th><td class="no">No</td><td class="si">Sí</td></tr>
<tr><th scope="row">Un solo pago para todos tus dispositivos</th><td class="no">No</td><td class="si">Sí</td></tr>
<tr><th scope="row">Control parental</th><td class="no">No</td><td class="si">Familia</td></tr>
</tbody></table></section>
<a class="sa-vpn" href="${raiz}vpn/#adguardvpn"><svg width="38" height="38" viewBox="0 0 40 40" aria-hidden="true"><path d="M20 3 6 9v10c0 9 6 15 14 18 8-3 14-9 14-18V9z" fill="none" stroke="currentColor" stroke-width="2"/><path d="m14 20 4 4 8-9" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg><span><b>¿También quieres VPN?</b><span>AdGuard VPN también bloquea anuncios. Compárala con las demás VPN.</span></span><em>Comparar VPN</em></a>
<section class="vp-faq"><h2 class="sa-h2">Preguntas</h2>${preguntas.map(([q, a]) => `<details><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join("")}</section>
<p class="sa-nota">Precios de la web de AdGuard, que cobra en dólares (comprobados el ${esc(String(ag.comprobado).split("-").reverse().join("/"))}). Si compras desde estos enlaces, AdGuard nos da una comisión y a ti no te cuesta más.</p>
<script>
(function(){
var s=document.getElementById("sa-split"),r=s.querySelector("input");r.addEventListener("input",function(){s.style.setProperty("--x",r.value+"%")});
var est={d:"3",t:"1"};
[].forEach.call(document.querySelectorAll(".sa-seg"),function(g){g.addEventListener("click",function(e){var b=e.target.closest("button");if(!b)return;
[].forEach.call(g.querySelectorAll("button"),function(x){x.setAttribute("aria-pressed",x===b)});est[g.dataset.k]=b.dataset.v;
[].forEach.call(document.querySelectorAll(".sa-res"),function(x){x.hidden=!(x.dataset.d===est.d&&x.dataset.t===est.t)})})});
})();
</script>`;
  const jsonld = { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: preguntas.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })) };
  return { cuerpo, jsonld, desde: dolar(desde) };
}
