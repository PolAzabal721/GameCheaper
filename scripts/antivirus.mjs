// Comparador de antivirus en /antivirus/ (sale de data/antivirus.json, que hace scripts/antivirus_feed.py con los catálogos de las tiendas).
// Idea: un escáner. La cabecera pasa un haz por tus archivos y los marca limpios; cada plan lleva su banner animado (banners.js)
// y al cambiar dispositivos o años las tarjetas se recolocan y los precios cuentan hasta el nuevo valor (como en /vpn/).
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const eur = (n) => new Intl.NumberFormat("es-ES", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(n) + " €";
// «2026-12-09» → «9 de diciembre de 2026» (la traducción la pasa a la forma de cada idioma)
const fechaLarga = (d) => { const x = /^(\d{4})-(\d\d)-(\d\d)/.exec(String(d || "")); return x ? `${+x[3]} de ${["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"][+x[2] - 1]} de ${x[1]}` : String(d || ""); };
export const TRAE = { antivirus: "Antivirus", firewall: "Cortafuegos", ransom: "Anti-ransomware", vpn: "VPN", pass: "Gestor de contraseñas", parental: "Control parental", identidad: "Protección de identidad" };

export function cuerpoAntivirus(av, raiz = "../") {
  const minimo = Math.min(...av.planes.flatMap((p) => p.ofertas.filter((o) => o.d === 1 && o.a === 1).map((o) => o.p)));
  const marcas = new Set(av.planes.map((p) => p.marca)).size;
  const tiendas = new Set(av.planes.flatMap((p) => p.ofertas.map((o) => o.t))).size;
  const datos = JSON.stringify({ planes: av.planes, tiendas: av.tiendas, trae: TRAE }).replace(/</g, "\\u003c");
  const docs = [30, 130, 230, 330, 430].map((x, i) => `<rect class="doc" x="${x}" y="22" width="70" height="84" rx="9"/><line class="lin" x1="${x + 14}" y1="44" x2="${x + 56}" y2="44"/><line class="lin" x1="${x + 14}" y1="58" x2="${x + 48}" y2="58"/><line class="lin" x1="${x + 14}" y1="72" x2="${x + 52}" y2="72"/><g class="ok" style="animation-delay:${(i * 0.42).toFixed(2)}s"><circle cx="${x + 60}" cy="98" r="12"/><path d="m${x + 54} 98 4 4 8-8"/></g>`).join("");
  const cuerpo = `<style>
body{overflow-x:clip}main.wrap{gap:0}main [hidden]{display:none!important}
.av-hero{margin:-24px calc(50% - 50vw) 0;padding:34px max(16px,calc(50vw - 450px)) 30px;background:#0f1428;color:#fff;position:relative;overflow:hidden}
.av-hero::after{content:"";position:absolute;inset:auto 0 0;height:28px;background:linear-gradient(transparent,var(--bg))}
.av-hero h1{font-family:"Bricolage Grotesque",Figtree,sans-serif;font-size:clamp(32px,6.4vw,54px);line-height:1.02;letter-spacing:-1.2px;margin:0 0 12px;max-width:640px;text-wrap:balance}
.av-hero h1 em{font-style:normal;color:var(--tag)}
.av-hero p{margin:0 0 18px;color:#c4cae0;font-size:16.5px;max-width:560px}
.av-datos{display:flex;flex-wrap:wrap;gap:8px}.av-datos span{border:1px solid #2b3354;background:#171e38;border-radius:99px;padding:6px 12px;font-size:13.5px;color:#dfe3f2}.av-datos b{color:var(--tag)}
.av-scan{position:relative;z-index:1;display:block;width:100%;max-width:560px;height:auto;margin-top:18px}
.av-scan .doc{fill:#171e38;stroke:#2b3354;stroke-width:1.5}.av-scan .lin{stroke:#3a4470;stroke-width:3;stroke-linecap:round}
.av-scan .ok circle{fill:#22c55e}.av-scan .ok path{fill:none;stroke:#fff;stroke-width:3;stroke-linecap:round;stroke-linejoin:round}
.av-scan .ok{opacity:0;transform-box:fill-box;transform-origin:center;animation:av-ok 4.2s cubic-bezier(.23,1,.32,1) infinite}
@keyframes av-ok{0%,8%{opacity:0;transform:scale(.5)}16%,86%{opacity:1;transform:scale(1)}100%{opacity:0;transform:scale(1)}}
.av-scan .haz{animation:av-haz 4.2s cubic-bezier(.77,0,.175,1) infinite}@keyframes av-haz{0%{transform:translateX(-70px)}62%,100%{transform:translateX(560px)}}
.av-ctl{position:sticky;top:0;z-index:5;background:var(--bg);padding:12px 0 10px;display:grid;gap:10px;border-bottom:1px solid var(--line)}
.av-fila{display:flex;align-items:center;gap:10px;flex-wrap:wrap}.av-fila>b{font-size:13.5px;color:var(--muted);min-width:96px}
.av-seg{position:relative;display:inline-flex;background:var(--surface);border:1px solid var(--line);border-radius:99px;padding:3px}
.av-seg i{position:absolute;top:3px;bottom:3px;left:0;border-radius:99px;background:var(--ink);transition:transform .28s cubic-bezier(.23,1,.32,1),width .28s cubic-bezier(.23,1,.32,1)}
.av-seg button{position:relative;border:0;background:none;font:700 14px Figtree,sans-serif;color:var(--muted);padding:7px 14px;border-radius:99px;cursor:pointer;transition:color .2s}
.av-seg button[aria-pressed=true]{color:var(--surface)}
.av-chips{display:flex;gap:6px;overflow-x:auto;scrollbar-width:none}
.av-chips button{flex:none;border:1px solid var(--line);background:var(--surface);color:var(--ink);font:600 13.5px Figtree,sans-serif;padding:7px 12px;border-radius:99px;cursor:pointer;transition:background-color .2s,border-color .2s,color .2s,transform .12s}
.av-chips button:active{transform:scale(.96)}
.av-chips button[aria-pressed=true]{border-color:var(--accent);color:var(--accent);background:color-mix(in srgb,var(--accent) 10%,var(--surface))}
.av-cuenta{margin:16px 0 10px;color:var(--muted);font-size:14px}
.av-lista{display:grid;gap:14px;padding:0;margin:0 0 30px;list-style:none}
@media(min-width:700px){.av-lista{grid-template-columns:repeat(auto-fill,minmax(300px,1fr))}}
.av-card{background:var(--surface);border:1px solid var(--line);border-radius:18px;padding:0 0 16px;display:flex;flex-direction:column;gap:12px;position:relative;overflow:hidden}
.av-card>*:not(.av-ban){margin:0 16px}
.av-card.primera{border-color:var(--ink)}
.av-card.vista{animation:av-marca 1.6s ease-out}@keyframes av-marca{0%,40%{box-shadow:0 0 0 3px var(--accent)}100%{box-shadow:0 0 0 0 transparent}}
.av-ban{position:relative;aspect-ratio:460/215;overflow:hidden}
.av-cinta{position:absolute;top:10px;right:10px;z-index:2;background:var(--tag);color:var(--tag-ink);font-weight:800;font-size:12.5px;padding:3px 9px;border-radius:7px}
.av-nom{font:800 19px/1.15 "Bricolage Grotesque",sans-serif;margin:0}.av-sub{color:var(--muted);font-size:13.5px}
.av-precio{display:flex;align-items:baseline;gap:8px;flex-wrap:wrap}.av-precio strong{font:800 34px/1 "Bricolage Grotesque",sans-serif;letter-spacing:-.5px;font-variant-numeric:tabular-nums}
.av-precio small{color:var(--muted);font-size:13.5px}
.av-ahorro{display:grid;gap:4px}.av-ahorro span{height:6px;border-radius:99px;background:var(--surface-2);overflow:hidden}
.av-ahorro span::before{content:"";display:block;height:100%;width:var(--a);background:linear-gradient(90deg,var(--good),#3ccf8e);border-radius:inherit;transform-origin:left;animation:av-barra .8s cubic-bezier(.23,1,.32,1) both}
@keyframes av-barra{from{transform:scaleX(0)}}.av-ahorro small{color:var(--good);font-weight:700;font-size:12.5px}
.av-trae{display:flex;flex-wrap:wrap;gap:6px}.av-trae span{font-size:12.5px;font-weight:600;padding:4px 9px;border-radius:8px;background:var(--surface-2);color:var(--ink)}
.av-trae span.no{color:var(--muted);text-decoration:line-through;opacity:.6}
.av-tiendas{border-top:1px solid var(--line);padding-top:10px;display:grid;gap:8px}
.av-t{display:flex;align-items:center;gap:10px;font-size:14px}.av-t span{flex:1}.av-t b{font-variant-numeric:tabular-nums}
.av-t i{color:var(--good);font-size:12px;font-weight:800;font-style:normal;margin-left:6px}
.av-ir{display:flex;align-items:center;justify-content:center;min-height:44px;border-radius:12px;background:var(--accent);color:#fff;font-weight:800;text-decoration:none;position:relative;overflow:hidden}
.av-ir::after{content:"";position:absolute;inset:0;background:linear-gradient(100deg,transparent 30%,rgba(255,255,255,.35) 50%,transparent 70%);transform:translateX(-100%)}
@media (hover:hover){.av-ir:hover::after{transform:translateX(100%);transition:transform .6s ease}}
:root[data-theme="dark"] .av-ir{color:#0e1120}@media (prefers-color-scheme:dark){:root:not([data-theme="light"]) .av-ir{color:#0e1120}}
.av-rev{opacity:0;transform:translateY(14px);transition:opacity .45s cubic-bezier(.23,1,.32,1),transform .45s cubic-bezier(.23,1,.32,1)}.av-rev.dentro{opacity:1;transform:none}
.av-nota{color:var(--muted);font-size:12.5px;margin:0 0 28px}
@media (prefers-reduced-motion:reduce){*,*::before,*::after{animation:none!important;transition:none!important}.av-rev{opacity:1;transform:none}.av-scan .ok{opacity:1}}
</style>
<section class="av-hero">
<h1>Compara antivirus y <em>paga lo justo</em></h1>
<p>Elige cuántos dispositivos y cuántos años. Te enseñamos lo que cuesta cada plan en cada tienda y lo que trae.</p>
<div class="av-datos"><span>Desde <b>${eur(minimo)}</b>/año</span><span>${av.planes.length} planes de ${marcas} marcas</span><span>${tiendas} tiendas</span></div>
<svg class="av-scan" viewBox="0 0 560 120" aria-hidden="true"><defs><linearGradient id="av-hz" x1="0" x2="1"><stop offset="0" stop-color="#5b6cff" stop-opacity="0"/><stop offset=".8" stop-color="#5b6cff" stop-opacity=".55"/><stop offset="1" stop-color="#9fb0ff" stop-opacity=".9"/></linearGradient></defs>${docs}<rect class="haz" x="0" y="6" width="60" height="108" rx="6" fill="url(#av-hz)"/></svg>
</section>
<div class="av-ctl">
<div class="av-fila"><b>Dispositivos</b><div class="av-seg" id="av-disp"><i></i><button data-v="1" aria-pressed="true">1</button><button data-v="3" aria-pressed="false">3</button><button data-v="5" aria-pressed="false">5</button><button data-v="10" aria-pressed="false">10</button></div></div>
<div class="av-fila"><b>Años</b><div class="av-seg" id="av-anos"><i></i><button data-v="1" aria-pressed="true">1 año</button><button data-v="2" aria-pressed="false">2 años</button><button data-v="3" aria-pressed="false">3 años</button></div></div>
<div class="av-chips" id="av-quiero"><button data-k="vpn" aria-pressed="false">Con VPN</button><button data-k="pass" aria-pressed="false">Con gestor de contraseñas</button><button data-k="parental" aria-pressed="false">Con control parental</button><button data-k="identidad" aria-pressed="false">Con protección de identidad</button></div>
</div>
<p class="av-cuenta" id="av-cuenta" aria-live="polite"></p>
<ul class="av-lista" id="av-lista"></ul>
<p class="av-nota">Precios de ${Object.values(av.tiendas).map(esc).join(" y ")}, actualizados el ${esc(fechaLarga(av.actualizado))}. Lo que trae cada plan sale de la ficha de la tienda. Pillao no vende licencias: el precio válido es siempre el de cada tienda.</p>
<script src="${raiz}banners.js"></script>
<script>
var AV=${datos};
(function(){
var QUIETO=window.matchMedia&&matchMedia("(prefers-reduced-motion: reduce)").matches;
function e2(n){return n.toLocaleString("es-ES",{minimumFractionDigits:2,maximumFractionDigits:2})+" €"}
function esc(s){return String(s).replace(/[&<>"]/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]})}
var est={d:1,a:1,q:{}},previo={};
function contar(el,a,b){if(QUIETO||a===b||a==null){el.textContent=e2(b);return}var t0=null;function paso(t){t0=t0||t;var k=Math.min(1,(t-t0)/450),e=1-Math.pow(1-k,3);el.textContent=e2(a+(b-a)*e);if(k<1)requestAnimationFrame(paso)}requestAnimationFrame(paso)}
function pastilla(id){var s=document.getElementById(id),b=s.querySelector("[aria-pressed=true]"),i=s.querySelector("i");i.style.width=b.offsetWidth+"px";i.style.transform="translateX("+b.offsetLeft+"px)"}
var io="IntersectionObserver" in window&&!QUIETO?new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add("dentro");io.unobserve(e.target)}})},{rootMargin:"0px 0px -40px"}):null;
function pinta(){
  var lista=document.getElementById("av-lista"),antes={};
  [].forEach.call(lista.children,function(el){if(el.dataset.id)antes[el.dataset.id]=el.getBoundingClientRect()});
  var filas=[];
  AV.planes.forEach(function(p){
    var ofs=p.ofertas.filter(function(o){return o.d===est.d&&o.a===est.a});if(!ofs.length)return;
    for(var k in est.q)if(est.q[k]&&p.trae.indexOf(k)<0)return;
    var por={};ofs.forEach(function(o){if(!por[o.t]||o.p<por[o.t].p)por[o.t]=o});
    var ts=Object.keys(por).map(function(t){return por[t]}).sort(function(a,b){return a.p-b.p});
    filas.push({p:p,ts:ts,min:ts[0].p});
  });
  filas.sort(function(a,b){return a.min-b.min});
  var caro=filas.length?filas[filas.length-1].min:0;
  document.getElementById("av-cuenta").textContent=filas.length+(filas.length===1?" plan":" planes")+" para "+est.d+(est.d>1?" dispositivos":" dispositivo")+" y "+est.a+(est.a>1?" años":" año");
  lista.innerHTML=filas.map(function(f,i){
    var sub=f.p.plan.replace(f.p.marca,"").trim(),ah=caro>f.min?Math.round((1-f.min/caro)*100):0;
    var ban=window.pillaoBanner?pillaoBanner({id:f.p.id,nombre:f.p.marca,colores:f.p.colores,frase:sub},"antivirus"):"";
    var tr=Object.keys(AV.trae).map(function(k){return f.p.trae.indexOf(k)>=0?"<span>"+AV.trae[k]+"</span>":""}).join("");
    var tiendas=f.ts.map(function(o,j){return '<div class="av-t"><span>'+esc(AV.tiendas[o.t]||o.t)+(j===0&&f.ts.length>1?"<i>Más barato</i>":"")+"</span><b>"+e2(o.p)+"</b></div>"}).join("");
    return '<li class="av-card av-rev'+(i===0?" primera":"")+'" data-id="'+esc(f.p.id)+'" id="'+esc(f.p.id)+'">'+(ban?'<div class="av-ban">'+ban+"</div>":"")+(i===0?'<span class="av-cinta">El más barato</span>':"")+
      '<div><p class="av-nom">'+esc(f.p.plan)+'</p><span class="av-sub">'+est.d+(est.d>1?" dispositivos":" dispositivo")+" · "+est.a+(est.a>1?" años":" año")+"</span></div>"+
      '<div class="av-precio"><strong data-p="'+f.min+'">'+e2(f.min)+"</strong><small>"+e2(f.min/est.a)+"/año"+(est.d>1?" · "+e2(f.min/est.a/est.d)+" por dispositivo":"")+"</small></div>"+
      (ah>=5?'<div class="av-ahorro"><span style="--a:'+ah+'%"></span><small>'+ah+" % menos que el plan más caro de la lista</small></div>":"")+
      '<div class="av-trae">'+tr+'</div><div class="av-tiendas">'+tiendas+"</div>"+
      '<a class="av-ir" href="'+esc(f.ts[0].u)+'" rel="sponsored noopener" target="_blank">Ver oferta en '+esc(AV.tiendas[f.ts[0].t]||f.ts[0].t)+" ↗</a></li>";
  }).join("")||'<li class="av-card"><p class="av-nom">No hay planes con estos filtros</p><span class="av-sub">Prueba con otro número de dispositivos o de años, o quita algún filtro.</span></li>';
  [].forEach.call(lista.children,function(el){
    var id=el.dataset.id;if(!id)return;var s=el.querySelector("[data-p]");contar(s,previo[id],+s.dataset.p);previo[id]=+s.dataset.p;
    var r=antes[id];if(r&&!QUIETO){el.classList.add("dentro");var n=el.getBoundingClientRect();el.animate([{transform:"translate("+(r.left-n.left)+"px,"+(r.top-n.top)+"px)"},{transform:"none"}],{duration:380,easing:"cubic-bezier(.77,0,.175,1)"})}
    else if(io)io.observe(el);else el.classList.add("dentro");
  });
  if(window.pillaoBannersVivos)pillaoBannersVivos(lista);
}
function seg(id,k){var s=document.getElementById(id);s.addEventListener("click",function(e){var b=e.target.closest("button");if(!b)return;[].forEach.call(s.querySelectorAll("button"),function(x){x.setAttribute("aria-pressed",x===b)});pastilla(id);est[k]=+b.dataset.v;pinta()});pastilla(id)}
seg("av-disp","d");seg("av-anos","a");addEventListener("resize",function(){pastilla("av-disp");pastilla("av-anos")});
document.getElementById("av-quiero").addEventListener("click",function(e){var b=e.target.closest("button");if(!b)return;var on=b.getAttribute("aria-pressed")!=="true";b.setAttribute("aria-pressed",on);est.q[b.dataset.k]=on;pinta()});
pinta();
if(location.hash){var el=document.getElementById(decodeURIComponent(location.hash.slice(1)));if(el){el.classList.add("dentro","vista");el.scrollIntoView({block:"center"})}}
})();
</script>`;
  const jsonld = { "@context": "https://schema.org", "@type": "ItemList", name: "Comparador de antivirus", itemListElement: av.planes.slice(0, 30).map((p, i) => ({ "@type": "ListItem", position: i + 1, name: p.plan })) };
  return { cuerpo, jsonld, desde: eur(minimo) };
}
