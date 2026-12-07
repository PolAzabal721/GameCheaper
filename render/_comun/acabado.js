// Acabado nuevo de los vídeos 2D «¿Sabías que…?» (dic 2026). Se carga después de kit.js, historia.js y piezas2.js.
// Encima del dibujo de siempre pone: cámara que empuja despacio en cada frase y barre con desenfoque al cambiar,
// ciudad o paisaje lejano con paralaje y niebla, partículas que flotan, rayos de luz, grano de película, viñeta,
// colores algo más vivos y la palabra que se dice salta un poco y brilla. Para lo que se rompe: P.derrumbe (fisica.js).
// Se graba a 60 fps y se funde de dos en dos (desenfoque de movimiento real): ver grabar3.sh.
(function () {
  const ee = (x) => 1 - Math.pow(1 - x, 3);
  const c01 = (x) => Math.max(0, Math.min(1, x));
  const R = (n) => { const x = Math.sin(n * 91.7 + 12.3) * 43758.5453; return x - Math.floor(x); };
  window.P = window.P || {};
  // Edificio que se derrumba con física (trozos, rebotes, escombros y polvo). tc = segundos desde que empieza a caer
  P.derrumbe = (x, w, n, tc, col) => window.edificioFis ? edificioFis(x, w, n, tc, col) : "";
  // Hongo parásito (tipo Cordyceps): tallos finos que crecen (k 0..1) con la punta hinchada
  P.hongo = (x, y, s = 1, k = 1, col = "#c9a24a") => {
    let h = `<svg style="position:absolute;left:${x - 200 * s}px;top:${y - 420 * s}px;overflow:visible" width="${400 * s}" height="${420 * s}" viewBox="0 0 400 420">`;
    for (let i = 0; i < 7; i++) { const a = (i - 3) * 14, L = (160 + (i % 3) * 70) * k, ex = 200 + Math.sin(a * Math.PI / 180) * L, ey = 420 - Math.cos(a * Math.PI / 180) * L;
      h += `<path d="M200 420 Q${200 + a * 2} ${420 - L * .5} ${ex} ${ey}" stroke="${col}" stroke-width="${10 - i % 3 * 2}" fill="none" stroke-linecap="round"/><ellipse cx="${ex}" cy="${ey}" rx="${14 * k}" ry="${20 * k}" fill="#e9d08a"/>`; }
    return h + `<ellipse cx="200" cy="415" rx="120" ry="16" fill="#00000055"/></svg>`;
  };
  // Perro de dibujo (cuerpo, cabeza, orejas, patas que trotan y cola que se mueve). x,y = pies; lt = tiempo para animar
  P.perro = (x, y, s = 1, col = "#a8693a", lt = 0, dir = 1) => {
    const p = Math.sin(lt * 9) * 10, cola = Math.sin(lt * 14) * 25, osc = "#00000033";
    return `<svg style="position:absolute;left:${x - 160 * s}px;top:${y - 230 * s}px;overflow:visible" width="${320 * s}" height="${230 * s}" viewBox="0 0 320 230"><g transform="${dir < 0 ? "translate(320 0) scale(-1 1)" : ""}">
      <path d="M70 120 q-40 -30 -30 -70" stroke="${col}" stroke-width="16" fill="none" stroke-linecap="round" transform="rotate(${cola} 70 120)"/>
      <rect x="${60 + p}" y="150" width="24" height="76" rx="12" fill="${col}"/><rect x="${200 - p}" y="150" width="24" height="76" rx="12" fill="${col}"/>
      <rect x="${95 - p}" y="150" width="24" height="76" rx="12" fill="${osc}"/><rect x="${230 + p}" y="150" width="24" height="76" rx="12" fill="${osc}"/>
      <ellipse cx="155" cy="135" rx="105" ry="52" fill="${col}"/><ellipse cx="150" cy="150" rx="70" ry="26" fill="#ffffff22"/>
      <g transform="translate(250 85) rotate(${Math.sin(lt * 3) * 6})"><ellipse cx="0" cy="0" rx="52" ry="46" fill="${col}"/>
        <ellipse cx="34" cy="16" rx="30" ry="20" fill="#d9a47a"/><circle cx="58" cy="10" r="9" fill="#14121c"/>
        <circle cx="8" cy="-8" r="7" fill="#14121c"/><circle cx="10" cy="-10" r="2.5" fill="#fff"/>
        <path d="M-30 -30 q-30 10 -24 60 q14 -10 20 -40z" fill="#6b3f22"/><path d="M40 34 q4 18 -6 26" stroke="#e94a63" stroke-width="10" stroke-linecap="round" fill="none"/></g>
    </g></svg>`;
  };

  function tramo(t) { const T = window.TRAMOS || []; let i = T.findIndex((x) => t < x.t1 + .1); if (i < 0) i = T.length - 1; return { i, e: T[i] }; }
  function camara(t) {
    const T = window.TRAMOS || [], { i, e } = tramo(t); if (!e) return { z: 1, px: 0, bx: 0, blur: 0 };
    const lt = t - e.t0, dur = Math.max(1, e.t1 - e.t0);
    const z = 1 + .055 * ee(c01(lt / dur)), px = (i % 2 ? -1 : 1) * 16 * ee(c01(lt / dur));
    let bx = 0, blur = 0;
    for (let k = 1; k < T.length; k++) { const d = t - T[k].t0; if (d > -.16 && d < .16) { const s = d / .16; bx = -s * 140; blur = (1 - Math.abs(s)) * 20; } }
    return { z, px, bx, blur };
  }
  function particulas(t) {
    const col = (window.PALETA && PALETA.acento) || "#ffd36a"; let h = "";
    for (let i = 0; i < 38; i++) {
      const v = 30 + R(i) * 80, f = (t * v / 1800 + R(i + 3)) % 1, y = 1750 - f * 1750, x = R(i + 9) * 1080 + Math.sin(t * 1.1 + i) * 26, s = 3 + R(i + 5) * 6, brilla = i % 3 === 0;
      h += `<i style="position:absolute;left:${x}px;top:${y}px;width:${s}px;height:${s}px;border-radius:50%;background:${brilla ? col : "rgba(255,255,255,.5)"};opacity:${Math.sin(f * Math.PI) * (brilla ? .85 : .45)};${brilla ? `box-shadow:0 0 12px ${col}` : ""}"></i>`;
    }
    return h;
  }
  function rayos(t) {
    return `<div style="position:absolute;inset:-20%;mix-blend-mode:screen;pointer-events:none;background:conic-gradient(from ${200 + Math.sin(t * .4) * 14}deg at 50% 12%,transparent 0 20deg,rgba(255,255,255,.07) 24deg 30deg,transparent 34deg 60deg,rgba(255,255,255,.05) 64deg 68deg,transparent 72deg 360deg);filter:blur(8px)"></div>`;
  }
  function lejos(t) {
    let h = `<div style="position:absolute;left:-60px;right:-60px;top:980px;height:540px;opacity:.38;transform:translateX(${-t * 5}px)">`;
    for (let i = 0; i < 16; i++) { const w = 80 + R(i + 40) * 120, hh = 120 + R(i + 70) * 300; h += `<div style="position:absolute;left:${i * 82}px;bottom:0;width:${w}px;height:${hh}px;background:rgba(0,0,0,.55);border-radius:${i % 3 ? 0 : 40}px ${i % 3 ? 0 : 40}px 0 0;filter:blur(2px)"></div>`; }
    return h + `</div><div style="position:absolute;left:0;right:0;top:1150px;height:420px;background:linear-gradient(180deg,rgba(255,255,255,0),rgba(255,255,255,.06) 70%,rgba(255,255,255,0))"></div>`;
  }

  function montarCapas() {
    const st = document.getElementById("st"); if (!st || document.getElementById("ac-gr")) return;
    const css = document.createElement("style");
    css.textContent = `#st{filter:contrast(1.07) saturate(1.12)}
#ac-fondo,#ac-frente,#ac-vin,#ac-gr{position:absolute;inset:0;pointer-events:none}
#ac-fondo{z-index:1}#esc{z-index:2}#ac-frente{z-index:3}
#ac-vin{z-index:6;background:radial-gradient(ellipse 85% 70% at 50% 50%,transparent 55%,rgba(0,0,0,.62))}
#ac-gr{z-index:7;opacity:.075;mix-blend-mode:overlay;background-size:256px 256px}
#sub span{display:inline-block}#sub span.on{transform:translateY(-4px) scale(1.08);text-shadow:0 0 24px var(--acento)}`;
    document.head.appendChild(css);
    const esc = document.getElementById("esc");
    for (const [id, antes] of [["ac-fondo", true], ["ac-frente", false], ["ac-vin", false], ["ac-gr", false]]) {
      const d = document.createElement("div"); d.id = id;
      if (antes) st.insertBefore(d, esc); else st.appendChild(d);
    }
  }
  const gc = document.createElement("canvas"); gc.width = gc.height = 256; const gx = gc.getContext("2d");
  function grano(f) {
    const d = gx.createImageData(256, 256);
    for (let i = 0; i < d.data.length; i += 4) { const n = R(i * .37 + f * 13.1) * 255; d.data[i] = d.data[i + 1] = d.data[i + 2] = n; d.data[i + 3] = 255; }
    gx.putImageData(d, 0, 0); document.getElementById("ac-gr").style.backgroundImage = `url(${gc.toDataURL()})`;
  }

  const base = window.render;
  window.render = function (t) {
    montarCapas(); base(t);
    const c = camara(t), esc = document.getElementById("esc");
    esc.style.transformOrigin = "50% 72%";
    esc.style.transform = `translateX(${c.bx + c.px}px) scale(${c.z})`;
    esc.style.filter = c.blur > .5 ? `blur(${c.blur}px)` : "";
    if (window.pintarFisica) pintarFisica(esc);
    const fondo = document.getElementById("ac-fondo");
    fondo.style.transform = `translateX(${c.bx * .6 + c.px * .4}px) scale(${1 + (c.z - 1) * .5})`;
    fondo.style.filter = esc.style.filter;
    fondo.innerHTML = rayos(t) + (window.ACABADO_SIN_LEJOS ? "" : lejos(t));
    document.getElementById("ac-frente").innerHTML = particulas(t);
    grano(Math.round(t * 60));
  };
})();
