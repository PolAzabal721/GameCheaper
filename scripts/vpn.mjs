// Comparador de VPN (pillaojuegos.com/vpn/): sale de data/vpn.json, que se rellena a mano.
// Para añadir una VPN basta con añadir su bloque en data/vpn.json: la página, la pestaña de la portada y el apartado VPN de Software se montan solos.
// Los enlaces de afiliado salen de config/admitad-enlaces.json (por el nombre del programa); si no está, se usa la web de la VPN.

const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const dolar = (n) => "$" + new Intl.NumberFormat("es-ES", { minimumFractionDigits: Number.isInteger(n) ? 0 : 2, maximumFractionDigits: 2 }).format(n);

// Precio por mes de un plan, redondeado como lo enseñan las tiendas
export const porMes = (p) => Math.round((p.total / p.meses) * 100) / 100;

// El plan que toca según la duración elegida: «mes» (1 mes), «anio» (12 meses) o «largo» (el más barato por mes)
export function planDe(v, dur) {
  if (dur === "mes") return v.planes.find((p) => p.meses === 1) || null;
  if (dur === "anio") return v.planes.find((p) => p.meses === 12) || null;
  return [...v.planes].sort((a, b) => porMes(a) - porMes(b) || b.meses - a.meses)[0];
}
export function textoPlan(p) {
  if (!p) return "No lo vende";
  const dur = p.meses === 1 ? "Mes a mes" : p.meses === 12 ? "1 año" : p.meses + " meses";
  return (p.nombre ? p.nombre + " · " : "") + dur + (p.meses > 1 ? " por " + dolar(p.total) : "") + (p.nota ? " (" + p.nota + ")" : "") + (p.confirmar ? " · a confirmar" : "");
}

// Enlace de afiliado de Admitad por el nombre del programa
export function enlaceVpn(v, enlaces) {
  const n = String(v.admitad || v.nombre).toLowerCase();
  for (const [nombre, x] of Object.entries(enlaces || {})) if (x && x.url && x.estado !== "declined" && nombre.toLowerCase().includes(n)) return x.url;
  return v.web;
}

export function cuerpoVpn(vpn, enlaces, raiz = "../") {
  const vs = vpn.vpns.map((v) => ({ ...v, url: enlaceVpn(v, enlaces) }));
  const fecha = new Date(vpn.comprobado + "T12:00:00").toLocaleDateString("es-ES", { day: "numeric", month: "long" });
  const largo = vs.map((v) => ({ v, p: planDe(v, "largo") })).sort((a, b) => porMes(a.p) - porMes(b.p));
  const min = porMes(largo[0].p);
  const datosCliente = vs.map((v) => ({ id: v.id, usos: v.usos, planes: v.planes, nombre: v.nombre }));

  const tarjeta = ({ v, p }) => `<article class="vp-t" data-id="${esc(v.id)}">
<div class="vp-cab"><span class="vp-ini" style="background:${esc(v.colores[0])};color:${esc(v.colores[1])}">${esc(v.ini)}</span>
<div class="vp-nom"><div class="vp-insig"><span class="vp-b vp-barata"${porMes(p) === min ? "" : " hidden"}>La más barata</span><span class="vp-b vp-encaja" hidden>Encaja con lo que buscas</span></div>
<h2>${esc(v.nombre)}</h2><span class="vp-plan">${esc(textoPlan(p))}</span></div>
<div class="vp-precio"><b>${dolar(porMes(p))}</b><small>al mes</small></div></div>
<ul class="vp-pros">${v.pros.map((x) => `<li>${esc(x)}</li>`).join("")}<li class="vp-contra">${esc(v.contra)}</li></ul>
<a class="vp-ir" href="${esc(v.url)}" target="_blank" rel="sponsored noopener" data-t="vpn-${esc(v.id)}">Ver oferta en ${esc(v.nombre)} ↗</a></article>`;

  // Tabla: en verde la que gana en cada fila (la más alta, o las que lo tienen)
  const celda = (f, v) => { const d = (v.datos || {})[f.k] || { v: null }; return d.t || (d.v === null || d.v === undefined ? "No lo dice" : d.v === true ? "Sí" : d.v === false ? "No" : String(d.v)); };
  const gana = (f) => {
    const vals = vs.map((v) => ((v.datos || {})[f.k] || {}).v);
    if (f.mejor === "si") return vals.map((x) => x === true);
    const nums = vals.filter((x) => typeof x === "number"); const m = Math.max(...nums);
    return vals.map((x) => nums.length > 1 && typeof x === "number" && x === m);
  };
  const filaPrecio = (dur, nombre) => { const ps = vs.map((v) => planDe(v, dur)); const m = Math.min(...ps.filter(Boolean).map(porMes));
    return `<tr data-fila="${dur}"><th scope="row">${nombre}</th>${ps.map((p) => `<td${p && porMes(p) === m ? ' class="gana"' : ""}>${p ? dolar(porMes(p)) + "<small>/mes</small>" : "No lo vende"}</td>`).join("")}</tr>`; };
  const tabla = `<div class="vp-tabla" style="--n:${vs.length}"><table><thead><tr><th scope="col">Lo que te ofrece</th>${vs.map((v) => `<th scope="col"><span class="vp-ini mini" style="background:${esc(v.colores[0])};color:${esc(v.colores[1])}">${esc(v.ini)}</span>${esc(v.nombre)}</th>`).join("")}</tr></thead><tbody>
${filaPrecio("largo", "Más barata por mes")}${filaPrecio("anio", "Con el plan de 1 año")}${filaPrecio("mes", "Mes a mes")}
${vpn.filas.map((f) => { const g = gana(f); return `<tr><th scope="row">${esc(f.nombre)}</th>${vs.map((v, i) => `<td${g[i] ? ' class="gana"' : ""}>${esc(celda(f, v))}</td>`).join("")}</tr>`; }).join("\n")}
<tr class="vp-fin"><th scope="row"></th>${vs.map((v) => `<td><a class="vp-ir mini" href="${esc(v.url)}" target="_blank" rel="sponsored noopener" data-t="vpn-${esc(v.id)}">Ver oferta ↗</a></td>`).join("")}</tr>
</tbody></table></div>`;

  const mejorPara = vpn.usos.map((u) => { const c = largo.filter(({ v }) => v.usos.includes(u.k)); return c.length ? { u, v: c[0].v } : null; }).filter(Boolean);

  const preguntas = [
    ["¿Una VPN baja el ping en los juegos?", "A veces. Si tu compañía manda el tráfico por un camino malo hasta el servidor del juego, una VPN con servidores para jugar puede acortarlo. Si ya juegas con buen ping, no lo mejora."],
    ["¿Qué plan me conviene?", "Si la vas a usar más de 4 o 5 meses, el anual o el más largo sale a menos de la mitad que pagar mes a mes."],
    ["¿Por qué los precios están en dólares?", "Porque estas VPN cobran en dólares. Tu banco lo pasa a euros al pagar, y algunos cobran una pequeña comisión por cambiar la moneda."],
    ["¿Es legal usar una VPN en España?", "Sí. Lo que no cambia es lo que hagas con ella: las normas de cada servicio (por ejemplo, de las plataformas de series) siguen valiendo."],
  ];

  const cuerpo = `<style>
.vp-h1{font-family:"Bricolage Grotesque",Figtree,sans-serif;font-size:clamp(26px,5vw,40px);line-height:1.08;margin:22px 0 8px;letter-spacing:-.5px}
.vp-intro{color:var(--muted);font-size:16px;margin:0 0 18px;max-width:640px}
.vp-ctl{display:flex;flex-wrap:wrap;gap:14px 24px;align-items:flex-end;margin-bottom:18px}.vp-ctl>div{display:flex;flex-direction:column;gap:7px}.vp-ctl label,.vp-lbl{font-weight:700;font-size:14px}
.vp-seg{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:4px;background:var(--surface);border:1px solid var(--line);border-radius:12px;padding:4px;min-width:300px}
.vp-seg button,.vp-usos button{font:inherit;cursor:pointer;color:var(--muted)}.vp-seg button{border:0;border-radius:9px;height:40px;font-weight:700;background:none}
.vp-seg button[aria-pressed=true]{background:var(--ink);color:var(--surface)}
.vp-usos{display:flex;flex-wrap:wrap;gap:6px}.vp-usos button{border:1px solid var(--line);background:var(--surface);border-radius:99px;padding:0 13px;height:38px;font-weight:600}
.vp-usos button[aria-pressed=true]{border-color:var(--accent);color:var(--accent);background:color-mix(in srgb,var(--accent) 12%,var(--surface))}
.vp-lista{display:grid;grid-template-columns:repeat(auto-fill,minmax(270px,1fr));gap:14px;margin-bottom:28px}
.vp-t{background:var(--surface);border:1px solid var(--line);border-radius:16px;padding:16px;display:flex;flex-direction:column;gap:14px}.vp-t.primera{border:2px solid var(--ink)}
.vp-cab{display:flex;gap:12px;align-items:flex-start}.vp-nom{flex:1;min-width:0}.vp-nom h2{font-family:"Bricolage Grotesque",Figtree,sans-serif;font-size:19px;margin:0}
.vp-ini{width:44px;height:44px;border-radius:12px;display:flex;align-items:center;justify-content:center;font-weight:800;flex:none}.vp-ini.mini{width:26px;height:26px;border-radius:7px;font-size:11px;display:inline-flex;margin-right:7px;vertical-align:middle}
.vp-insig{display:flex;flex-wrap:wrap;gap:5px}.vp-insig:has(.vp-b:not([hidden])){margin-bottom:5px}.vp-b{border-radius:6px;padding:2px 7px;font-size:12px;font-weight:700}.vp-barata{background:#dff3e8;color:#0e7340}.vp-encaja{background:#e4e8ff;color:#2741d6}
.vp-plan{font-size:13px;color:var(--muted)}.vp-precio{text-align:right;flex:none}.vp-precio b{display:block;background:var(--tag);color:var(--tag-ink);border-radius:8px;padding:5px 9px;font-size:19px;white-space:nowrap}.vp-precio small{font-size:12px;color:var(--muted)}
.vp-pros{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:6px;font-size:14px;flex:1}.vp-pros li{padding-left:22px;position:relative}.vp-pros li::before{content:"✓";position:absolute;left:2px;color:var(--good);font-weight:800}
.vp-pros .vp-contra{color:#a85400}.vp-pros .vp-contra::before{content:"!";color:#a85400;left:6px}
.vp-ir{display:flex;align-items:center;justify-content:center;min-height:46px;border-radius:12px;background:var(--accent);color:#fff;font-weight:700;text-decoration:none}.vp-ir.mini{min-height:40px;font-size:14px;padding:0 10px}
.vp-sub{font-family:"Bricolage Grotesque",Figtree,sans-serif;font-size:22px;margin:8px 0 12px}
.vp-tabla{background:var(--surface);border:1px solid var(--line);border-radius:16px;overflow-x:auto;margin-bottom:10px}.vp-tabla table{border-collapse:collapse;width:100%;min-width:${200 + vs.length * 150}px;font-size:14.5px}
.vp-tabla th,.vp-tabla td{padding:12px 14px;text-align:left;vertical-align:top;border-top:1px solid var(--line)}.vp-tabla thead th{border-top:0;background:var(--surface-2);font-size:15px;white-space:nowrap}
.vp-tabla tbody th{font-weight:600;color:var(--muted);position:sticky;left:0;background:var(--surface);min-width:140px}.vp-tabla td.gana{color:var(--good);font-weight:700;background:color-mix(in srgb,var(--good) 9%,var(--surface))}
.vp-tabla small{font-weight:500;color:var(--muted)}.vp-fin th,.vp-fin td{border-top:0}
.vp-nota{font-size:13px;color:var(--muted);margin:0 0 26px}
.vp-mejor{display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:12px;margin-bottom:28px}.vp-mejor div{background:var(--surface);border:1px solid var(--line);border-radius:14px;padding:14px}.vp-mejor span{font-size:13px;color:var(--muted)}.vp-mejor b{display:block;font-size:17px}
.vp-faq details{background:var(--surface);border:1px solid var(--line);border-radius:12px;padding:12px 14px;margin-bottom:8px}.vp-faq summary{font-weight:700;cursor:pointer}.vp-faq p{margin:8px 0 0;color:var(--muted)}
.vp-tabla th{text-transform:none;letter-spacing:normal}.vp-tabla td,.vp-tabla th{display:table-cell}
@media (max-width:600px){.vp-seg{min-width:0;width:100%}.vp-ctl>div{width:100%}
.vp-tabla{overflow:visible}.vp-tabla table,.vp-tabla thead,.vp-tabla tbody{display:block}.vp-tabla table{min-width:0;font-size:13.5px}.vp-tabla thead tr,.vp-tabla tbody tr{display:grid;grid-template-columns:repeat(var(--n),minmax(0,1fr))}
.vp-tabla thead th:first-child{display:none}.vp-tabla thead th{white-space:normal;padding:10px 8px;font-size:13.5px}.vp-tabla tbody th{grid-column:1/-1;position:static;min-width:0;padding:10px 10px 2px;border-top:1px solid var(--line);font-size:12.5px}
.vp-tabla td{border-top:0;padding:2px 8px 10px;display:block!important}.vp-tabla thead th:not(:first-child){display:block!important}.vp-tabla .vp-ini.mini{display:flex;margin:0 0 4px}.vp-fin th{display:none}.vp-mejor{grid-template-columns:1fr 1fr}}
</style>
<h1 class="vp-h1">Comparador de VPN: cuál te sale más barata</h1>
<p class="vp-intro">Precio real por mes según el plan, lo que trae cada una y para qué sirve mejor: jugar en otros servidores, ver series de otros países o saltar bloqueos.</p>
<div class="vp-ctl"><div><span class="vp-lbl" id="vp-dur-l">¿Cuánto tiempo la quieres?</span><div class="vp-seg" role="group" aria-labelledby="vp-dur-l">
<button type="button" data-dur="mes" aria-pressed="false">Mes a mes</button><button type="button" data-dur="anio" aria-pressed="false">1 año</button><button type="button" data-dur="largo" aria-pressed="true">Más largo</button></div></div>
<div><span class="vp-lbl" id="vp-uso-l">¿Para qué la quieres?</span><div class="vp-usos" role="group" aria-labelledby="vp-uso-l"><button type="button" data-uso="" aria-pressed="true">Todo</button>${vpn.usos.map((u) => `<button type="button" data-uso="${esc(u.k)}" aria-pressed="false">${esc(u.nombre)}</button>`).join("")}</div></div></div>
<div class="vp-lista" id="vp-lista">${largo.map((x, i) => tarjeta(x).replace('class="vp-t"', 'class="vp-t' + (i === 0 ? " primera" : "") + '"')).join("\n")}</div>
<h2 class="vp-sub">Todo lo que trae cada una</h2>
${tabla}
<p class="vp-nota">En verde, la que gana en cada fila. Cobran en dólares; precios de su web comprobados el ${fecha}. Si compras desde estos enlaces, la VPN nos da una comisión y a ti no te cuesta más.</p>
${mejorPara.length ? `<h2 class="vp-sub">La mejor según para qué</h2><div class="vp-mejor">${mejorPara.map(({ u, v }) => `<div><span>Para ${esc(u.nombre.toLowerCase())}</span><b>${esc(v.nombre)}</b></div>`).join("")}</div>` : ""}
<section class="vp-faq"><h2 class="vp-sub">Preguntas</h2>${preguntas.map(([q, a]) => `<details><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join("")}</section>
<script type="application/json" id="vp-datos">${JSON.stringify(datosCliente).replace(/</g, "\\u003c")}</script>
<script>(function(){var D=JSON.parse(document.getElementById("vp-datos").textContent),dur="largo",uso="";
function pm(p){return Math.round(p.total/p.meses*100)/100}
function plan(v){if(dur==="mes")return v.planes.filter(function(p){return p.meses===1})[0]||null;if(dur==="anio")return v.planes.filter(function(p){return p.meses===12})[0]||null;return v.planes.slice().sort(function(a,b){return pm(a)-pm(b)||b.meses-a.meses})[0]}
function usd(n){return "$"+n.toLocaleString("es-ES",{minimumFractionDigits:n%1?2:0,maximumFractionDigits:2})}
function txt(p){if(!p)return "No lo vende";var d=p.meses===1?"Mes a mes":p.meses===12?"1 año":p.meses+" meses";return (p.nombre?p.nombre+" · ":"")+d+(p.meses>1?" por "+usd(p.total):"")+(p.nota?" ("+p.nota+")":"")+(p.confirmar?" · a confirmar":"")}
function pintar(){var lista=document.getElementById("vp-lista"),xs=D.map(function(v){var p=plan(v);return{v:v,p:p,n:p?pm(p):1e9,e:!!uso&&v.usos.indexOf(uso)>=0}});
var min=Math.min.apply(null,xs.map(function(x){return x.n}));xs.sort(function(a,b){return(b.e-a.e)||(a.n-b.n)});
xs.forEach(function(x,i){var el=lista.querySelector('[data-id="'+x.v.id+'"]');el.querySelector(".vp-precio b").textContent=x.p?usd(x.n):"—";el.querySelector(".vp-plan").textContent=txt(x.p);
el.querySelector(".vp-barata").hidden=x.n!==min;el.querySelector(".vp-encaja").hidden=!x.e;el.classList.toggle("primera",i===0);lista.appendChild(el)});
[].forEach.call(document.querySelectorAll("[data-dur]"),function(b){b.setAttribute("aria-pressed",b.dataset.dur===dur)});
[].forEach.call(document.querySelectorAll("[data-uso]"),function(b){b.setAttribute("aria-pressed",b.dataset.uso===uso)})}
document.querySelector(".vp-ctl").addEventListener("click",function(e){var b=e.target.closest("button");if(!b)return;if(b.dataset.dur)dur=b.dataset.dur;else if(b.dataset.uso!==undefined)uso=b.dataset.uso;pintar()})})();</script>`;

  const jsonld = { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: preguntas.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })) };
  return { cuerpo, jsonld, desde: dolar(min) };
}
