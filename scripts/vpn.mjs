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
  if (dur === "anio") return v.planes.find((p) => p.meses === 12) || v.planes.find((p) => p.anual) || null;
  return [...v.planes].sort((a, b) => porMes(a) - porMes(b) || b.meses - a.meses)[0];
}
export function textoPlan(p) {
  if (!p) return "No lo vende";
  const dur = p.meses === 1 ? "Mes a mes" : p.meses === 12 || p.anual ? "1 año" : p.meses + " meses";
  return (p.nombre ? p.nombre + " · " : "") + dur + (p.meses > 1 ? " por " + dolar(p.total) : "") + (p.nota ? " (" + p.nota + ")" : "") + (p.confirmar ? " · a confirmar" : "");
}

// Enlace de afiliado de Admitad por el nombre del programa
export function enlaceVpn(v, enlaces) {
  if (v.afiliado) return v.afiliado; // enlace de afiliado puesto a mano (Admitad no da gotolink para todos)
  const n = String(v.admitad || v.nombre).toLowerCase();
  for (const [nombre, x] of Object.entries(enlaces || {})) if (x && x.url && x.estado !== "declined" && nombre.toLowerCase().includes(n)) return x.url;
  return v.web;
}

// Iconos de línea (sin emojis), del mismo trazo
const ICO = {
  disp: '<path d="M3 5h12v9H3z"/><path d="M7 18h4"/><rect x="16" y="8" width="5" height="11" rx="1.2"/>',
  servidores: '<rect x="3" y="4" width="18" height="6" rx="1.5"/><rect x="3" y="14" width="18" height="6" rx="1.5"/><path d="M7 7h.01M7 17h.01"/>',
  juegos: '<path d="M6 9h12a4 4 0 0 1 3.6 5.7l-.9 1.9a2 2 0 0 1-3.4.3L15.5 15h-7l-1.8 1.9a2 2 0 0 1-3.4-.3l-.9-1.9A4 4 0 0 1 6 9z"/><path d="M8 11v2M7 12h2M16 11.5h.01M17.5 13h.01"/>',
  streaming: '<rect x="3" y="5" width="18" height="12" rx="2"/><path d="M10 9l4 2-4 2z"/><path d="M8 20h8"/>',
  bloqueos: '<path d="M12 3l8 3v6c0 4.5-3.4 8.3-8 9-4.6-.7-8-4.5-8-9V6z"/><path d="M9 12l2 2 4-4"/>',
  wireguard: '<path d="M13 3L5 14h6l-1 7 8-11h-6z"/>',
  killswitch: '<path d="M12 3v8"/><path d="M6.4 7.4a8 8 0 1 0 11.2 0"/>',
  prueba: '<rect x="3" y="9" width="18" height="12" rx="1.5"/><path d="M3 13h18M12 9v12"/><path d="M12 9c-2-4-6-4-6-1.5S10 9 12 9c2 0 6 1 6-1.5S14 5 12 9z"/>',
  devolucion: '<path d="M4 12a8 8 0 1 0 2.3-5.7"/><path d="M4 4v4h4"/><path d="M12 8v4l3 2"/>',
  ok: '<path d="M5 12l5 5L20 7"/>', no: '<path d="M7 7l10 10M17 7L7 17"/>', mas: '<path d="M6 9l6 6 6-6"/>',
};
const svg = (k, cls = "ic") => `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICO[k] || ""}</svg>`;

export function cuerpoVpn(vpn, enlaces, raiz = "../") {
  const vs = vpn.vpns.map((v) => ({ ...v, url: enlaceVpn(v, enlaces) }));
  const fecha = new Date(vpn.comprobado + "T12:00:00").toLocaleDateString("es-ES", { day: "numeric", month: "long" });
  const largo = vs.map((v) => ({ v, p: planDe(v, "largo") })).sort((a, b) => porMes(a.p) - porMes(b.p));
  const min = porMes(largo[0].p);
  const datosCliente = vs.map((v) => ({ id: v.id, usos: v.usos, planes: v.planes, nombre: v.nombre }));
  const celda = (k, v) => { const d = (v.datos || {})[k] || { v: null }; return d.t || (d.v === null || d.v === undefined ? "No lo dice" : d.v === true ? "Sí" : d.v === false ? "No" : String(d.v)); };
  const marca = (k, v) => { const d = (v.datos || {})[k] || {}; return d.v === false ? "no" : d.v === null || d.v === undefined ? "nd" : "ok"; };
  const ahorro = (v) => { const m = v.planes.find((p) => p.meses === 1), l = planDe(v, "largo"); return m && l && l.meses > 1 ? Math.round(100 - porMes(l) / m.total * 100) : 0; };

  const tarjeta = ({ v, p }, i) => `<article class="vp-t${i === 0 ? " primera" : ""}" data-id="${esc(v.id)}" id="${esc(v.id)}" style="--c1:${esc(v.colores[0])};--c2:${esc(v.colores[1])}">
<div class="vp-top"><span class="vp-ini">${esc(v.ini)}</span><div class="vp-nom"><h2>${esc(v.nombre)}</h2><span class="vp-plan">${esc(textoPlan(p))}</span></div>
<span class="vp-cinta"${porMes(p) === min ? "" : " hidden"}>La más barata</span></div>
<div class="vp-precio"><span class="vp-cifra" data-n="${porMes(p)}">${dolar(porMes(p))}</span><span class="vp-mes">/mes</span><span class="vp-encaja" hidden>${svg("ok")}Encaja</span></div>
<div class="vp-ahorro"${ahorro(v) ? "" : " hidden"}><span style="--a:${ahorro(v)}%"></span><small>Ahorras un ${ahorro(v)}% frente a pagar mes a mes</small></div>
<ul class="vp-chips">${["disp", "servidores", "juegos", "bloqueos"].map((k) => `<li class="${marca(k, v)}" title="${esc(vpn.filas.find((f) => f.k === k)?.nombre || k)}">${svg(k)}<span>${esc(k === "disp" ? (v.datos.disp?.v ?? "?") + " disp." : k === "servidores" ? (v.datos.servidores?.v ? (v.datos.servidores.v >= 1000 ? Math.round(v.datos.servidores.v / 1000) + ".000+" : v.datos.servidores.v) + " serv." : "Serv. ?") : k === "juegos" ? "Para jugar" : "Anti bloqueos")}</span></li>`).join("")}</ul>
<ul class="vp-pros">${v.pros.slice(0, 3).map((x) => `<li>${svg("ok")}${esc(x)}</li>`).join("")}<li class="vp-contra">${svg("no")}${esc(v.contra)}</li></ul>
<div class="vp-todo" id="todo-${esc(v.id)}" hidden><dl>${vpn.filas.map((f) => `<div class="${marca(f.k, v)}"><dt>${svg(f.k)}${esc(f.nombre)}</dt><dd>${esc(celda(f.k, v))}</dd></div>`).join("")}</dl>
<p class="vp-planes">${v.planes.map((pl) => `<span>${esc(pl.meses === 1 ? "1 mes" : pl.meses + " meses")}${pl.nombre ? " · " + esc(pl.nombre) : ""}: <b>${dolar(pl.total)}</b></span>`).join("")}</p></div>
<div class="vp-acc"><a class="vp-ir" href="${esc(v.url)}" target="_blank" rel="sponsored noopener" data-t="vpn-${esc(v.id)}">Ver oferta</a>
<button type="button" class="vp-abrir" aria-expanded="false" aria-controls="todo-${esc(v.id)}">Todo lo que trae${svg("mas")}</button></div></article>`;

  // Tabla: se comparan 3 VPN a la vez. El nombre de cada columna es un desplegable para cambiarla por otra.
  // Van todas en el HTML (las que no se ven, ocultas); quién gana cada fila se recalcula entre las 3 que se ven.
  const VIS = 3, inicio = largo.slice(0, VIS).map(({ v }) => v.id), oculta = (v) => (inicio.includes(v.id) ? "" : " hidden");
  const orden = [...inicio.map((id) => vs.find((v) => v.id === id)), ...vs.filter((v) => !inicio.includes(v.id))];
  const valor = (k, v) => { const d = (v.datos || {})[k] || {}; return d.v === true ? "si" : typeof d.v === "number" ? d.v : ""; };
  const gana = (f) => { const vals = inicio.map((id) => ((vs.find((v) => v.id === id).datos || {})[f.k] || {}).v);
    if (f.mejor === "si") return (v) => ((v.datos || {})[f.k] || {}).v === true && inicio.includes(v.id);
    const nums = vals.filter((x) => typeof x === "number"), m = Math.max(...nums);
    return (v) => { const x = ((v.datos || {})[f.k] || {}).v; return inicio.includes(v.id) && nums.length > 1 && typeof x === "number" && x === m; }; };
  const filaPrecio = (dur, nombre) => { const ps = inicio.map((id) => planDe(vs.find((v) => v.id === id), dur)).filter(Boolean), m = Math.min(...ps.map(porMes));
    return `<tr data-mejor="min"><th scope="row">${nombre}</th>${orden.map((v) => { const p = planDe(v, dur); return `<td data-col="${esc(v.id)}" data-v="${p ? porMes(p) : ""}"${p && porMes(p) === m && inicio.includes(v.id) ? ' class="gana"' : ""}${oculta(v)}>${p ? `<b>${dolar(porMes(p))}</b><small>/mes</small>` : "No lo vende"}</td>`; }).join("")}</tr>`; };
  const opciones = (sel) => vs.map((v) => `<option value="${esc(v.id)}"${v.id === sel ? " selected" : ""}>${esc(v.nombre)}</option>`).join("");
  const tabla = `<div class="vp-tabla" id="vp-tabla" style="--n:${Math.min(VIS, vs.length)}"><table><thead><tr><th scope="col">Lo que te ofrece</th>${orden.map((v, i) => `<th scope="col" data-col="${esc(v.id)}" style="--c1:${esc(v.colores[0])};--c2:${esc(v.colores[1])}"${oculta(v)}><label class="vp-elige"><span class="vp-ini mini">${esc(v.ini)}</span><select aria-label="Cambiar la VPN de esta columna">${opciones(v.id)}</select>${svg("mas", "ic vp-flecha")}</label></th>`).join("")}</tr></thead><tbody>
${filaPrecio("largo", "Más barata por mes")}${filaPrecio("anio", "Con el plan de 1 año")}${filaPrecio("mes", "Mes a mes")}
${vpn.filas.map((f) => { const g = gana(f); return `<tr data-mejor="${f.mejor === "si" ? "si" : "max"}"><th scope="row">${svg(f.k)}${esc(f.nombre)}</th>${orden.map((v) => `<td data-col="${esc(v.id)}" data-v="${valor(f.k, v)}" data-m="${marca(f.k, v)}" class="${[g(v) ? "gana" : "", marca(f.k, v)].join(" ").trim()}"${oculta(v)}>${marca(f.k, v) === "no" ? svg("no", "ic m") : g(v) ? svg("ok", "ic m") : ""}<span>${esc(celda(f.k, v))}</span></td>`).join("")}</tr>`; }).join("\n")}
<tr class="vp-fin"><th scope="row"></th>${orden.map((v) => `<td data-col="${esc(v.id)}"${oculta(v)}><a class="vp-ir mini" href="${esc(v.url)}" target="_blank" rel="sponsored noopener" data-t="vpn-${esc(v.id)}">Ver oferta</a></td>`).join("")}</tr>
</tbody></table></div>`;
  const mejorPara = vpn.usos.map((u) => { const c = largo.filter(({ v }) => v.usos.includes(u.k)); return c.length ? { u, v: c[0].v } : null; }).filter(Boolean);
  const icoUso = { jugar: "juegos", series: "streaming", bloqueos: "bloqueos", disp: "disp" };
  const preguntas = [
    ["¿Una VPN baja el ping en los juegos?", "A veces. Si tu compañía manda el tráfico por un camino malo hasta el servidor del juego, una VPN con servidores para jugar puede acortarlo. Si ya juegas con buen ping, no lo mejora."],
    ["¿Qué plan me conviene?", "Si la vas a usar más de 4 o 5 meses, el anual o el más largo sale a menos de la mitad que pagar mes a mes."],
    ["¿Por qué los precios están en dólares?", "Porque estas VPN cobran en dólares. Tu banco lo pasa a euros al pagar, y algunos cobran una pequeña comisión por cambiar la moneda."],
    ["¿Es legal usar una VPN en España?", "Sí. Lo que no cambia es lo que hagas con ella: las normas de cada servicio (por ejemplo, de las plataformas de series) siguen valiendo."],
  ];

  const cuerpo = `<style>
/* Idea: un túnel cifrado. La cabecera es un túnel oscuro por el que viajan paquetes del color de la etiqueta de precio; las tarjetas son las salidas */
body{overflow-x:clip}main.wrap{gap:0}main [hidden]{display:none!important}
.vp-hero{margin:-24px calc(50% - 50vw) 0;padding:34px max(16px,calc(50vw - 450px)) 34px;background:#0f1428;color:#fff;position:relative;overflow:hidden}
.vp-hero::after{content:"";position:absolute;inset:auto 0 0;height:28px;background:linear-gradient(transparent,var(--bg))}
.vp-hero h1{font-family:"Bricolage Grotesque",Figtree,sans-serif;font-size:clamp(32px,6.4vw,54px);line-height:1.02;letter-spacing:-1.2px;margin:0 0 12px;max-width:640px;text-wrap:balance}
.vp-hero h1 em{font-style:normal;color:var(--tag)}
.vp-hero p{margin:0 0 18px;color:#c4cae0;font-size:16.5px;max-width:560px}
.vp-datos{display:flex;flex-wrap:wrap;gap:8px;margin-bottom:6px}.vp-datos span{border:1px solid #2b3354;background:#171e38;border-radius:99px;padding:6px 12px;font-size:13.5px;color:#dfe3f2}.vp-datos b{color:var(--tag)}
.vp-tunel{position:relative;z-index:1;display:block;width:100%;height:auto;margin-top:8px}
.vp-tunel .tubo{fill:none;stroke:url(#vp-g);stroke-width:22;stroke-linecap:round;opacity:.9}.vp-tunel .tubo2{fill:none;stroke:#0f1428;stroke-width:14;stroke-linecap:round}
.vp-tunel .eti{font:700 12px Figtree,sans-serif;fill:#9aa3c4}.vp-tunel .nodo{fill:#171e38;stroke:#2b3354;stroke-width:1.5}
@keyframes vp-lat{0%,100%{transform:scale(1)}50%{transform:scale(1.08)}}.vp-escudo{transform-box:fill-box;transform-origin:center;animation:vp-lat 2.4s ease-in-out infinite}
.vp-ctl{position:sticky;top:0;z-index:5;display:flex;flex-wrap:wrap;gap:10px 18px;align-items:center;justify-content:space-between;padding:12px 0;margin:6px 0 10px;background:color-mix(in srgb,var(--bg) 88%,transparent);backdrop-filter:blur(10px)}
.vp-seg{position:relative;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));background:var(--surface);border:1px solid var(--line);border-radius:14px;padding:4px;min-width:320px}
.vp-seg i{position:absolute;top:4px;bottom:4px;left:4px;width:calc((100% - 8px)/3);border-radius:10px;background:var(--ink);transition:transform .35s cubic-bezier(.3,1.4,.5,1)}
.vp-seg button{position:relative;border:0;background:none;height:40px;font:inherit;font-weight:700;color:var(--muted);cursor:pointer;transition:color .25s}.vp-seg button[aria-pressed=true]{color:var(--surface)}
.vp-usos{display:flex;flex-wrap:wrap;gap:6px}.vp-usos button{display:inline-flex;align-items:center;gap:6px;border:1px solid var(--line);background:var(--surface);border-radius:99px;padding:0 13px;height:40px;font:inherit;font-weight:600;color:var(--muted);cursor:pointer;transition:all .2s}
.vp-usos button .ic{width:17px;height:17px}.vp-usos button[aria-pressed=true]{border-color:var(--accent);color:var(--accent);background:color-mix(in srgb,var(--accent) 11%,var(--surface))}
.ic{width:18px;height:18px;flex:none}
</style>
<section class="vp-hero">
<h1>Compara VPN y <em>paga lo justo</em></h1>
<p>Precio real al mes, lo que trae cada una y para qué sirve mejor: jugar con menos ping, ver series de otros países o saltar bloqueos.</p>
<div class="vp-datos"><span>Desde <b>${dolar(min)}</b>/mes</span><span>${vs.length} VPN comparadas</span><span>Comprobadas el ${esc(fecha)}</span></div>
<svg class="vp-tunel" viewBox="0 0 900 150" role="img" aria-label="Tu conexión viaja cifrada por un túnel hasta el servidor del juego">
<defs><linearGradient id="vp-g" x1="0" x2="1"><stop offset="0" stop-color="#2741d6"/><stop offset=".5" stop-color="#6b4dff"/><stop offset="1" stop-color="#0e9f6e"/></linearGradient>
<path id="vp-ruta" d="M70 92 C 250 92, 300 40, 450 64 S 680 108, 830 78"/></defs>
<use href="#vp-ruta" class="tubo"/><use href="#vp-ruta" class="tubo2"/>
${[0, 1, 2, 3, 4].map((k) => `<rect width="16" height="7" rx="3.5" x="-8" y="-3.5" fill="#ffd23f"><animateMotion dur="3.2s" begin="${(k * 0.64).toFixed(2)}s" repeatCount="indefinite" rotate="auto"><mpath href="#vp-ruta"/></animateMotion></rect>`).join("")}
<circle class="nodo" cx="70" cy="92" r="30"/><g transform="translate(52 76)" stroke="#fff" fill="none" stroke-width="2.2" stroke-linecap="round"><path d="M6 12h24a7 7 0 0 1 6 10l-1.5 3a3.5 3.5 0 0 1-5.8.6L26 22H10l-2.7 3.6a3.5 3.5 0 0 1-5.8-.6L0 22a7 7 0 0 1 6-10z"/></g>
<g class="vp-escudo"><circle cx="450" cy="64" r="26" fill="#0f1428" stroke="#ffd23f" stroke-width="2"/><path d="M450 48l12 4.5v8.5c0 7-5 12.5-12 14-7-1.5-12-7-12-14v-8.5z" fill="#ffd23f"/><path d="M445 62l4 4 7-7" stroke="#0f1428" stroke-width="2.6" fill="none" stroke-linecap="round"/></g>
<circle class="nodo" cx="830" cy="78" r="30"/><g transform="translate(812 60)" stroke="#fff" fill="none" stroke-width="2"><circle cx="18" cy="18" r="15"/><path d="M3 18h30M18 3c5 4 5 26 0 30M18 3c-5 4-5 26 0 30"/></g>
<text class="eti" x="70" y="140" text-anchor="middle">Tú</text><text class="eti" x="450" y="112" text-anchor="middle">Cifrado</text><text class="eti" x="830" y="128" text-anchor="middle">El servidor que elijas</text>
</svg>
</section>

<div class="vp-ctl"><div class="vp-seg" role="group" aria-label="Duración del plan"><i style="transform:translateX(200%)"></i>
<button type="button" data-dur="mes" aria-pressed="false">Mes a mes</button><button type="button" data-dur="anio" aria-pressed="false">1 año</button><button type="button" data-dur="largo" aria-pressed="true">Plan más largo</button></div>
<div class="vp-usos" role="group" aria-label="Para qué la quieres"><button type="button" data-uso="" aria-pressed="true">Todo</button>${vpn.usos.map((u) => `<button type="button" data-uso="${esc(u.k)}" aria-pressed="false">${svg(icoUso[u.k] || "bloqueos")}${esc(u.nombre)}</button>`).join("")}</div></div>

<style>
.vp-lista{display:grid;grid-template-columns:repeat(auto-fill,minmax(272px,1fr));gap:16px;margin-bottom:40px}
.vp-t{position:relative;background:var(--surface);border:1px solid var(--line);border-radius:20px;padding:0 0 16px;display:flex;flex-direction:column;gap:14px;overflow:hidden;transition:box-shadow .3s,transform .3s,border-color .3s}
.vp-t:hover{box-shadow:0 18px 40px -18px rgba(20,26,46,.35);transform:translateY(-3px)}
.vp-t.primera{border-color:var(--ink);box-shadow:0 0 0 1px var(--ink)}
.vp-top{display:flex;gap:12px;align-items:center;padding:16px 16px 14px;background:var(--c1);color:var(--c2);position:relative}
.vp-ini{width:46px;height:46px;border-radius:13px;display:flex;align-items:center;justify-content:center;font:800 17px "Bricolage Grotesque",sans-serif;background:var(--c2);color:var(--c1);flex:none}
.vp-ini.mini{width:26px;height:26px;border-radius:8px;font-size:11px;display:inline-flex;margin-right:8px;vertical-align:middle}
.vp-nom{flex:1;min-width:0}.vp-nom h2{margin:0;font:800 20px/1.15 "Bricolage Grotesque",sans-serif}.vp-plan{font-size:13px}
.vp-cinta{position:absolute;top:12px;right:-34px;transform:rotate(35deg);background:var(--tag);color:var(--tag-ink);font-weight:800;font-size:11.5px;padding:4px 40px;box-shadow:0 2px 6px rgba(0,0,0,.15)}
.vp-precio{display:flex;align-items:baseline;gap:4px;padding:0 16px}.vp-cifra{font:800 44px/1 "Bricolage Grotesque",sans-serif;letter-spacing:-1.5px;font-variant-numeric:tabular-nums}
.vp-mes{color:var(--muted);font-weight:600}.vp-encaja{margin-left:auto;display:inline-flex;align-items:center;gap:4px;background:color-mix(in srgb,var(--accent) 12%,var(--surface));color:var(--accent);font-weight:700;font-size:12.5px;border-radius:99px;padding:3px 10px}.vp-encaja .ic{width:14px;height:14px}
.vp-ahorro{padding:0 16px;margin-top:-6px}.vp-ahorro span{display:block;height:6px;border-radius:9px;background:var(--surface-2);overflow:hidden;margin-bottom:5px}
.vp-ahorro span::before{content:"";display:block;height:100%;width:var(--a);background:linear-gradient(90deg,var(--good),#3ccf8e);border-radius:inherit;transform-origin:left;animation:vp-barra 1s .2s both cubic-bezier(.2,.8,.2,1)}
@keyframes vp-barra{from{transform:scaleX(0)}}.vp-ahorro small{color:var(--good);font-weight:700;font-size:12.5px}
.vp-chips{list-style:none;margin:0;padding:0 16px;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px}
.vp-chips li{display:flex;align-items:center;gap:7px;background:var(--surface-2);border-radius:10px;padding:7px 9px;font-size:13px;font-weight:600}.vp-chips li.ok .ic{color:var(--good)}.vp-chips li.no{color:var(--muted);text-decoration:line-through;opacity:.7}.vp-chips li.nd{color:var(--muted)}
.vp-pros{list-style:none;margin:0;padding:0 16px;display:flex;flex-direction:column;gap:7px;font-size:14px;flex:1}.vp-pros li{display:flex;gap:8px;align-items:flex-start}.vp-pros .ic{width:16px;height:16px;margin-top:2px;color:var(--good)}
.vp-pros .vp-contra{color:#a85400}.vp-pros .vp-contra .ic{color:#a85400}
.vp-todo{margin:0 16px;border-top:1px dashed var(--line);padding-top:12px;animation:vp-abre .35s ease both}@keyframes vp-abre{from{opacity:0;transform:translateY(-6px)}}
.vp-todo dl{margin:0;display:grid;gap:7px}.vp-todo dl div{display:flex;justify-content:space-between;gap:10px;font-size:13.5px}.vp-todo dt{display:flex;align-items:center;gap:7px;color:var(--muted)}.vp-todo dt .ic{width:16px;height:16px}.vp-todo dd{margin:0;font-weight:700;text-align:right}.vp-todo .ok dd{color:var(--good)}.vp-todo .no dd{color:var(--muted)}
.vp-planes{display:flex;flex-wrap:wrap;gap:6px;margin:12px 0 0}.vp-planes span{background:var(--surface-2);border-radius:8px;padding:4px 8px;font-size:12.5px}
.vp-acc{display:grid;grid-template-columns:1fr auto;gap:8px;padding:0 16px}
.vp-ir{display:flex;align-items:center;justify-content:center;text-align:center;line-height:1.15;padding:0 14px;min-height:48px;border-radius:13px;background:var(--accent);color:#fff!important;font-weight:800;text-decoration:none;position:relative;overflow:hidden}
.vp-ir::after{content:"";position:absolute;inset:0;background:linear-gradient(110deg,transparent 30%,rgba(255,255,255,.35) 50%,transparent 70%);transform:translateX(-100%);transition:transform .6s}.vp-ir:hover::after{transform:translateX(100%)}
.vp-ir.mini{min-height:40px;font-size:14px;padding:0 10px}
.vp-abrir{display:inline-flex;align-items:center;gap:4px;border:1px solid var(--line);background:var(--surface);border-radius:13px;padding:0 12px;font:inherit;font-weight:700;font-size:13.5px;color:var(--ink);cursor:pointer}.vp-abrir .ic{width:16px;height:16px;transition:transform .3s}.vp-abrir[aria-expanded=true] .ic{transform:rotate(180deg)}
.vp-sub{font:800 clamp(24px,4vw,32px)/1.1 "Bricolage Grotesque",sans-serif;letter-spacing:-.6px;margin:0 0 6px}.vp-subp{margin:0 0 16px;color:var(--muted)}
</style>
<div class="vp-lista" id="vp-lista">${largo.map(tarjeta).join("\n")}</div>

<style>
.vp-tabla{background:var(--surface);border:1px solid var(--line);border-radius:20px;overflow-x:auto;margin-bottom:10px}.vp-tabla table{border-collapse:collapse;width:100%;min-width:${200 + vs.length * 150}px;font-size:14.5px}
.vp-tabla th,.vp-tabla td{padding:12px 14px;text-align:left;vertical-align:middle;border-top:1px solid var(--line);text-transform:none;letter-spacing:normal;display:table-cell}
.vp-tabla thead th{border-top:0;background:var(--surface-2);font-size:15px;white-space:nowrap}.vp-tabla thead th .vp-ini{background:var(--c2);color:var(--c1)}
.vp-tabla tbody th{font-weight:600;color:var(--muted);position:sticky;left:0;background:var(--surface);min-width:150px}.vp-tabla tbody th .ic{width:16px;height:16px;vertical-align:-3px;margin-right:7px}
.vp-tabla td .ic.m{width:15px;height:15px;vertical-align:-2px;margin-right:5px}.vp-tabla td.gana{color:var(--good);font-weight:700;background:color-mix(in srgb,var(--good) 8%,var(--surface))}.vp-tabla td.no{color:var(--muted)}
.vp-elige{position:relative;display:flex;min-width:0;align-items:center;gap:8px;cursor:pointer;min-height:40px;padding:0 6px 0 0;border-radius:12px;transition:background-color .2s ease}.vp-elige:hover{background:color-mix(in srgb,var(--c2) 9%,transparent)}.vp-elige select{flex:1;min-width:0;appearance:none;-webkit-appearance:none;border:0;background:transparent;font:inherit;font-weight:800;color:var(--ink);padding:8px 26px 8px 0;margin:0;cursor:pointer;max-width:100%;text-overflow:ellipsis}.vp-elige select:focus-visible{outline:2px solid var(--accent);outline-offset:2px;border-radius:8px}.vp-elige .vp-flecha{position:absolute;right:6px;width:16px;height:16px;pointer-events:none;color:var(--muted)}.vp-tabla td[hidden],.vp-tabla th[hidden]{display:none!important}@keyframes vp-entra{from{opacity:0;transform:translateY(6px)}}.vp-tabla .vp-nueva{animation:vp-entra .22s cubic-bezier(.23,1,.32,1)}@media (prefers-reduced-motion:reduce){.vp-tabla .vp-nueva{animation:none}}
.vp-tabla tbody tr{transition:background .2s}.vp-tabla tbody tr:hover td:not(.gana){background:var(--surface-2)}.vp-tabla small{font-weight:500;color:var(--muted)}.vp-fin th,.vp-fin td{border-top:0}
.vp-nota{font-size:13px;color:var(--muted);margin:0 0 40px}
.vp-mejor{display:grid;grid-template-columns:repeat(auto-fill,minmax(190px,1fr));gap:12px;margin-bottom:40px}
.vp-mejor a{display:flex;flex-direction:column;gap:8px;background:var(--surface);border:1px solid var(--line);border-radius:16px;padding:16px;text-decoration:none;color:var(--ink);transition:transform .25s,border-color .25s}.vp-mejor a:hover{transform:translateY(-3px);border-color:var(--accent)}
.vp-mejor .ic{width:28px;height:28px;color:var(--accent)}.vp-mejor span{font-size:13px;color:var(--muted)}.vp-mejor b{font:800 19px "Bricolage Grotesque",sans-serif}
.vp-faq details{background:var(--surface);border:1px solid var(--line);border-radius:14px;padding:14px 16px;margin-bottom:8px}.vp-faq summary{font-weight:700;cursor:pointer}.vp-faq p{margin:8px 0 0;color:var(--muted)}
.vp-rev{opacity:0;transform:translateY(18px);transition:opacity .6s,transform .6s}.vp-rev.in{opacity:1;transform:none}
@media (max-width:640px){.vp-ctl{position:static}.vp-seg{min-width:0;width:100%}.vp-usos{flex-wrap:nowrap;overflow-x:auto;scrollbar-width:none;width:100%}.vp-usos button{flex:none}.vp-ctl{gap:8px}
.vp-tunel .eti{font-size:26px}
.vp-tabla{overflow:visible}.vp-tabla table,.vp-tabla thead,.vp-tabla tbody{display:block}.vp-tabla table{min-width:0;font-size:13.5px}.vp-tabla thead tr,.vp-tabla tbody tr{display:grid;grid-template-columns:repeat(var(--n),minmax(0,1fr))}
.vp-tabla thead th:first-child{display:none!important}.vp-elige{flex-direction:column;align-items:flex-start;gap:4px;padding:0}.vp-elige select{width:100%;font-size:14px;padding:4px 20px 4px 0;white-space:normal}.vp-elige .vp-flecha{right:0;bottom:8px}.vp-tabla thead th{white-space:normal;padding:12px 8px;font-size:13.5px;display:block!important}.vp-tabla thead th .vp-ini{display:flex;margin:0 0 5px}
.vp-tabla tbody th{grid-column:1/-1;position:static;min-width:0;padding:11px 10px 3px;font-size:12.5px;display:block}.vp-tabla td{border-top:0;padding:3px 8px 11px;display:block!important}.vp-fin th{display:none!important}}
@media (prefers-reduced-motion:reduce){*,*::before,*::after{animation:none!important;transition:none!important}.vp-rev{opacity:1;transform:none}}
</style>
<section class="vp-rev"><h2 class="vp-sub">Todo lo que trae cada una</h2><p class="vp-subp">En verde, la que gana en cada fila.</p>
${tabla}
<p class="vp-nota">Cobran en dólares; precios de su web comprobados el ${esc(fecha)}. Si compras desde estos enlaces, la VPN nos da una comisión y a ti no te cuesta más.</p></section>
${mejorPara.length ? `<section class="vp-rev"><h2 class="vp-sub">La mejor según para qué</h2><p class="vp-subp">Con el plan más largo de cada una.</p><div class="vp-mejor">${mejorPara.map(({ u, v }) => `<a href="#${esc(v.id)}">${svg(icoUso[u.k] || "bloqueos")}<span>Para ${esc(u.nombre.toLowerCase())}</span><b>${esc(v.nombre)}</b></a>`).join("")}</div></section>` : ""}
<section class="vp-faq vp-rev"><h2 class="vp-sub">Preguntas</h2>${preguntas.map(([q, a]) => `<details><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join("")}</section>
<script type="application/json" id="vp-datos">${JSON.stringify(datosCliente).replace(/</g, "\\u003c")}</script>
<script>(function(){var D=JSON.parse(document.getElementById("vp-datos").textContent),dur="largo",uso="",QUIETO=window.matchMedia&&matchMedia("(prefers-reduced-motion: reduce)").matches;
if(QUIETO){var t=document.querySelector(".vp-tunel");if(t&&t.pauseAnimations)t.pauseAnimations()}
var ir=document.querySelector(".ir-app");if(ir)ir.addEventListener("click",function(e){try{if(document.referrer&&new URL(document.referrer).host===location.host&&history.length>1){e.preventDefault();history.back()}}catch(x){}});
function pm(p){return Math.round(p.total/p.meses*100)/100}
function plan(v){if(dur==="mes")return v.planes.filter(function(p){return p.meses===1})[0]||null;if(dur==="anio")return v.planes.filter(function(p){return p.meses===12||p.anual})[0]||null;return v.planes.slice().sort(function(a,b){return pm(a)-pm(b)||b.meses-a.meses})[0]}
function usd(n){return "$"+n.toLocaleString("es-ES",{minimumFractionDigits:n%1?2:0,maximumFractionDigits:2})}
function txt(p){if(!p)return "No lo vende";var d=p.meses===1?"Mes a mes":p.meses===12||p.anual?"1 año":p.meses+" meses";return (p.nombre?p.nombre+" · ":"")+d+(p.meses>1?" por "+usd(p.total):"")+(p.nota?" ("+p.nota+")":"")+(p.confirmar?" · a confirmar":"")}
function contar(el,a,b){if(QUIETO||a===b){el.textContent=usd(b);return}var t0=null;function paso(t){t0=t0||t;var k=Math.min(1,(t-t0)/450),e=1-Math.pow(1-k,3),v=a+(b-a)*e;el.textContent=usd(Math.round(v*100)/100);if(k<1)requestAnimationFrame(paso);else el.textContent=usd(b)}requestAnimationFrame(paso)}
function pintar(){var lista=document.getElementById("vp-lista"),antes={};[].forEach.call(lista.children,function(el){antes[el.dataset.id]=el.getBoundingClientRect()});
var xs=D.map(function(v){var p=plan(v);return{v:v,p:p,n:p?pm(p):1e9,e:!!uso&&v.usos.indexOf(uso)>=0}});
var min=Math.min.apply(null,xs.map(function(x){return x.n}));xs.sort(function(a,b){return(b.e-a.e)||(a.n-b.n)});
xs.forEach(function(x,i){var el=lista.querySelector('[data-id="'+x.v.id+'"]'),c=el.querySelector(".vp-cifra"),viejo=parseFloat(c.dataset.n)||0;c.dataset.n=x.n;
if(x.p)contar(c,viejo,x.n);else c.textContent="—";el.querySelector(".vp-plan").textContent=txt(x.p);
el.querySelector(".vp-cinta").hidden=x.n!==min;el.querySelector(".vp-encaja").hidden=!x.e;el.classList.toggle("primera",i===0);lista.appendChild(el)});
if(!QUIETO)[].forEach.call(lista.children,function(el){var a=antes[el.dataset.id],b=el.getBoundingClientRect();if(!a)return;var dx=a.left-b.left,dy=a.top-b.top;if(!dx&&!dy)return;
el.animate([{transform:"translate("+dx+"px,"+dy+"px)"},{transform:"none"}],{duration:450,easing:"cubic-bezier(.2,.8,.2,1)"})});
var bs=document.querySelectorAll("[data-dur]"),k=0;[].forEach.call(bs,function(b,i){b.setAttribute("aria-pressed",b.dataset.dur===dur);if(b.dataset.dur===dur)k=i});
document.querySelector(".vp-seg i").style.transform="translateX("+(k*100)+"%)";
[].forEach.call(document.querySelectorAll("[data-uso]"),function(b){b.setAttribute("aria-pressed",b.dataset.uso===uso)})}
document.querySelector(".vp-ctl").addEventListener("click",function(e){var b=e.target.closest("button");if(!b)return;if(b.dataset.dur)dur=b.dataset.dur;else if(b.dataset.uso!==undefined)uso=b.dataset.uso;pintar()});
(function(){var T=document.getElementById("vp-tabla");if(!T)return;var OK='<svg class="ic m" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12l5 5L20 7"/></svg>';
function vis(){return [].map.call(T.querySelectorAll("thead th[data-col]:not([hidden])"),function(th){return th.dataset.col})}
function recalcular(){var ids=vis();[].forEach.call(T.querySelectorAll("tbody tr[data-mejor]"),function(tr){var m=tr.dataset.mejor,cs=ids.map(function(id){return tr.querySelector('td[data-col="'+id+'"]')}),vs=cs.map(function(c){var v=c.dataset.v;return v===""?null:v==="si"?"si":+v}),nums=vs.filter(function(v){return typeof v==="number"}),best=m==="min"?Math.min.apply(null,nums):Math.max.apply(null,nums);
[].forEach.call(tr.querySelectorAll("td[data-col]"),function(c){var i=ids.indexOf(c.dataset.col),g=i>=0&&(m==="si"?vs[i]==="si":nums.length>(m==="min"?0:1)&&vs[i]===best);c.classList.toggle("gana",g);if(m!=="min"&&c.dataset.m!=="no"){var ic=c.querySelector(".ic.m");if(g&&!ic)c.insertAdjacentHTML("afterbegin",OK);else if(!g&&ic)ic.remove()}})})}
T.addEventListener("change",function(e){var s=e.target.closest("select");if(!s)return;var th=s.closest("th"),viejo=th.dataset.col,nuevo=s.value;if(viejo===nuevo)return;var ids=vis(),otra=ids.indexOf(nuevo)>=0;
[].forEach.call(T.querySelectorAll("tr"),function(tr){var a=tr.querySelector('[data-col="'+viejo+'"]'),b=tr.querySelector('[data-col="'+nuevo+'"]');if(!a||!b)return;var marca=document.createComment("");a.replaceWith(marca);b.replaceWith(a);marca.replaceWith(b);
if(!otra){a.hidden=true;b.hidden=false}b.classList.remove("vp-nueva");void b.offsetWidth;b.classList.add("vp-nueva");if(otra){a.classList.remove("vp-nueva");void a.offsetWidth;a.classList.add("vp-nueva")}});
[].forEach.call(T.querySelectorAll("thead select"),function(x){x.value=x.closest("th").dataset.col});recalcular()});})();
document.getElementById("vp-lista").addEventListener("click",function(e){var b=e.target.closest(".vp-abrir");if(!b)return;var p=document.getElementById(b.getAttribute("aria-controls")),abre=b.getAttribute("aria-expanded")!=="true";b.setAttribute("aria-expanded",abre);p.hidden=!abre});
if("IntersectionObserver" in window){var io=new IntersectionObserver(function(es){es.forEach(function(x){if(x.isIntersecting){x.target.classList.add("in");io.unobserve(x.target)}})},{rootMargin:"0px 0px -10% 0px"});[].forEach.call(document.querySelectorAll(".vp-rev"),function(s){io.observe(s)})}else[].forEach.call(document.querySelectorAll(".vp-rev"),function(s){s.classList.add("in")});
var h=location.hash.slice(1);if(h){var t=document.getElementById(h),b=t&&t.querySelector(".vp-abrir");if(b){b.click();setTimeout(function(){t.scrollIntoView({behavior:QUIETO?"auto":"smooth",block:"center"})},200)}}})();</script>`;

  const jsonld = { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: preguntas.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })) };
  return { cuerpo, jsonld, desde: dolar(min) };
}
