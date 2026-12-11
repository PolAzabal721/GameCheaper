// Banners animados de las VPN y los antivirus (portada › pestañas VPN y Antivirus, y comparador /antivirus/).
// Dibujados aquí en SVG: cada VPN o antivirus nuevo tiene el suyo sin hacer nada (sale de su nombre, sus colores y su tipo).
// Las VPN de siempre tienen uno hecho a mano (HECHOS). Solo se mueven transform y opacidad; quietos con «reducir movimiento».
(function () {
  var esc = function (s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); };
  var CSS = ".vb{position:absolute;inset:0;width:100%;height:100%;display:block}" +
    ".vb-n{font-family:var(--f-display,'Bricolage Grotesque',sans-serif);font-weight:800;font-size:46px;letter-spacing:-.02em;fill:#fff}" +
    ".vb-s{font-family:Figtree,system-ui,sans-serif;font-weight:600;font-size:21px;fill:#fff;fill-opacity:.86}" +
    ".vb-rayas rect{fill:#fff;fill-opacity:.28}.vb-rayas{animation:vb-rayas 1.8s linear infinite}@keyframes vb-rayas{to{transform:translateX(-460px)}}" +
    ".vb-flota{animation:vb-flota 3.2s cubic-bezier(.77,0,.175,1) infinite alternate}@keyframes vb-flota{from{transform:translateY(4px)}to{transform:translateY(-6px)}}" +
    ".vb-meri{transform-box:fill-box;transform-origin:center;animation:vb-gira 4s cubic-bezier(.77,0,.175,1) infinite alternate}.vb-meri2{animation-delay:-2s}@keyframes vb-gira{from{transform:scaleX(.15)}to{transform:scaleX(1)}}" +
    ".vb-viaje{animation:vb-viaje 2.6s cubic-bezier(.77,0,.175,1) infinite}@keyframes vb-viaje{0%{offset-distance:0%;opacity:0}12%{opacity:1}80%{offset-distance:100%;opacity:1}100%{offset-distance:100%;opacity:0}}" +
    ".vb-pulso{transform-box:fill-box;transform-origin:center;animation:vb-pulso 2.6s ease-out infinite}@keyframes vb-pulso{0%,72%{transform:scale(1)}86%{transform:scale(1.6)}100%{transform:scale(1)}}" +
    ".vb-ip{font-family:var(--f-display,'Bricolage Grotesque',sans-serif);font-weight:800;font-size:30px;fill:#fff;animation:vb-ip 5s linear infinite}.vb-ip2{animation-name:vb-ip2;fill:#ffe2bf}" +
    "@keyframes vb-ip{0%,44%{opacity:1}46%,94%{opacity:0}96%,100%{opacity:1}}@keyframes vb-ip2{0%,44%{opacity:0}46%,94%{opacity:1}96%,100%{opacity:0}}" +
    ".vb-tapa{fill-opacity:.9;animation:vb-tapa 5s cubic-bezier(.77,0,.175,1) infinite;transform:translateX(-310px)}@keyframes vb-tapa{0%,36%{transform:translateX(-310px)}54%,86%{transform:translateX(310px)}86.01%,100%{transform:translateX(-310px)}}" +
    ".vb-ojo{transform-box:fill-box;transform-origin:center;animation:vb-ojo 5s ease-in-out infinite}@keyframes vb-ojo{0%,40%{transform:scaleY(1)}45%,92%{transform:scaleY(.12)}97%,100%{transform:scaleY(1)}}" +
    ".vb-haz{animation:vb-haz 3.6s cubic-bezier(.77,0,.175,1) infinite}@keyframes vb-haz{0%{transform:translateX(-80px)}70%,100%{transform:translateX(250px)}}" +
    ".vb-ok{transform-box:fill-box;transform-origin:center;opacity:0;animation:vb-ok 3.6s cubic-bezier(.23,1,.32,1) infinite}@keyframes vb-ok{0%,50%{opacity:0;transform:scale(.5)}60%,90%{opacity:1;transform:scale(1)}100%{opacity:0;transform:scale(1)}}" +
    ".vb-anillo{transform-box:fill-box;transform-origin:center;animation:vb-anillo 2.8s ease-out infinite}.vb-anillo2{animation-delay:-1.4s}@keyframes vb-anillo{from{transform:scale(.7);opacity:.6}to{transform:scale(1.5);opacity:0}}" +
    ".vb-barre{transform-origin:0 0;animation:vb-barre 3s linear infinite}@keyframes vb-barre{to{transform:rotate(360deg)}}" +
    ".vb-bicho{transform-box:fill-box;transform-origin:center;animation:vb-bicho 3s ease-out infinite}@keyframes vb-bicho{0%,10%{opacity:1;transform:scale(1)}30%,100%{opacity:0;transform:scale(.3)}}" +
    ".vb-cierra{animation:vb-cierra 3s cubic-bezier(.77,0,.175,1) infinite}@keyframes vb-cierra{0%,20%{transform:translateY(-14px)}45%,85%{transform:translateY(0)}100%{transform:translateY(-14px)}}" +
    ".vb-paq{animation:vb-paq 2.2s linear infinite}@keyframes vb-paq{from{transform:translateX(-40px)}to{transform:translateX(300px)}}" +
    ".vb-ad{transform-box:fill-box;transform-origin:center;animation:vb-ad 3.6s cubic-bezier(.77,0,.175,1) infinite}@keyframes vb-ad{0%,40%{opacity:1;transform:scale(1)}55%,88%{opacity:0;transform:scale(.4)}100%{opacity:1;transform:scale(1)}}" +
    ".vb:not(.vb-vivo) *{animation-play-state:paused!important}" +
    "@media (prefers-reduced-motion:reduce){.vb *{animation:none!important}.vb-ip2,.vb-viaje,.vb-tapa{opacity:0}.vb-ok{opacity:1}}";
  var st = document.createElement("style"); st.textContent = CSS; document.head.appendChild(st);

  function hash(s) { var h = 5381; for (var i = 0; i < s.length; i++) h = ((h * 33) ^ s.charCodeAt(i)) >>> 0; return h; }
  function fondo(id, c) { return '<defs><linearGradient id="vbg-' + id + '" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="' + c + '"/><stop offset="1" stop-color="' + c + '"/></linearGradient><linearGradient id="vbs-' + id + '" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".12"/><stop offset="1" stop-color="#000" stop-opacity=".35"/></linearGradient></defs><rect width="460" height="215" fill="url(#vbg-' + id + ')"/><rect width="460" height="215" fill="url(#vbs-' + id + ')"/>'; }
  function textos(nombre, frase) { var n = esc(nombre), t = n.length > 16 ? ' style="font-size:' + Math.max(30, Math.round(46 * 16 / n.length)) + 'px"' : ""; return '<text class="vb-n" x="26" y="158"' + t + '>' + n + '</text><text class="vb-s" x="26" y="190">' + esc(frase || "") + '</text>'; }
  var abre = function (id, cl) { return '<svg class="vb vb-' + cl + '" viewBox="0 0 460 215" aria-hidden="true" data-vb="' + esc(id) + '">'; };

  // Hechos a mano (VPN de siempre)
  var HECHOS = {
    turbovpn: function (v) { return abre(v.id, "turbo") + fondo(v.id, "#0e7a42") +
      '<g class="vb-rayas"><rect x="40" y="38" width="150" height="5" rx="2.5"/><rect x="250" y="62" width="90" height="4" rx="2"/><rect x="120" y="92" width="120" height="5" rx="2.5"/><rect x="330" y="118" width="70" height="4" rx="2"/><rect x="500" y="38" width="150" height="5" rx="2.5"/><rect x="710" y="62" width="90" height="4" rx="2"/><rect x="580" y="92" width="120" height="5" rx="2.5"/><rect x="790" y="118" width="70" height="4" rx="2"/></g>' +
      '<g transform="translate(362 60) scale(.82)"><g class="vb-flota"><path d="M44 0 86 16v34c0 30-18 52-42 62C20 102 2 80 2 50V16z" fill="#fff"/><path d="M50 22 30 60h14l-6 30 22-40H46z" fill="#0e7340"/></g></g>' +
      textos(v.nombre, "Gaming y streaming · 21.000+ servidores") + '</svg>'; },
    hideexpert: function (v) { return abre(v.id, "hide") + fondo(v.id, "#2741d6") +
      '<g transform="translate(372 96)" fill="none" stroke="#fff" stroke-opacity=".35" stroke-width="2"><circle r="56"/><ellipse class="vb-meri" rx="24" ry="56"/><ellipse class="vb-meri vb-meri2" rx="44" ry="56"/><path d="M-56 0h112M-48-28h96M-48 28h96"/></g>' +
      '<path d="M40 70 C120 20 220 30 316 96" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="2" stroke-dasharray="4 8"/><circle cx="40" cy="70" r="7" fill="#fff"/><circle class="vb-pulso" cx="316" cy="96" r="7" fill="#9ff0c4"/>' +
      '<circle class="vb-viaje" r="5" fill="#fff" style="offset-path:path(\'M40 70 C120 20 220 30 316 96\')"/>' + textos(v.nombre, "Sin registro · conectas con un clic") + '</svg>'; },
    nordvpn: function (v) { return abre(v.id, "nord") + fondo(v.id, "#2a5ccf") +
      '<g transform="translate(372 96)" fill="none" stroke="#fff" stroke-width="2"><circle class="vb-anillo" r="40" stroke-opacity=".5"/><circle class="vb-anillo vb-anillo2" r="40" stroke-opacity=".5"/></g>' +
      '<g transform="translate(372 96)"><g class="vb-flota"><path d="M-34 26 L-8 -30 L4 -6 L12 -18 L34 26 Z" fill="#fff"/><path d="M-8 -30 L4 -6 L-2 6 Z" fill="#cfe0ff"/></g></g>' +
      textos(v.nombre, "10 dispositivos · NordLynx") + '</svg>'; },
    hidemyname: function (v) { return abre(v.id, "hmn") + fondo(v.id, "#b35d06") +
      '<defs><clipPath id="vb-ipc"><rect x="26" y="40" width="300" height="56" rx="10"/></clipPath></defs><rect x="26" y="40" width="300" height="56" rx="10" fill="#000" fill-opacity=".22"/>' +
      '<g clip-path="url(#vb-ipc)"><text class="vb-ip" x="44" y="79">185.76.203.41</text><rect class="vb-tapa" x="26" y="40" width="300" height="56" fill="#fff"/><text class="vb-ip vb-ip2" x="44" y="79">•••.••.•••.••</text></g>' +
      '<g transform="translate(392 68)"><g class="vb-ojo"><path d="M-40 0C-26-22 26-22 40 0 26 22-26 22-40 0z" fill="#fff"/><circle r="11" fill="#7a3c00"/></g></g>' + textos(v.nombre, "Oculta tu IP · 42 países") + '</svg>'; },
    gearup: function (v) { return abre(v.id, "gear") + fondo(v.id, "#c2410c") +
      '<g transform="translate(300 18)"><rect width="138" height="72" rx="14" fill="#000" fill-opacity=".2"/>' +
      '<text class="vb-ip" x="16" y="32" style="font-size:22px">180 ms</text><text class="vb-ip vb-ip2" x="16" y="32" style="font-size:22px;fill:#bbf7d0">28 ms</text>' +
      '<path d="M12 58 L40 58 L50 46 L60 64 L72 40 L84 58 L126 58" fill="none" stroke="#fff" stroke-opacity=".45" stroke-width="3" stroke-linejoin="round"/></g>' +
      '<defs><clipPath id="vb-gc"><rect width="138" height="8" rx="4"/></clipPath></defs><g transform="translate(300 100)"><rect width="138" height="8" rx="4" fill="#fff" fill-opacity=".18"/><g clip-path="url(#vb-gc)"><g class="vb-paq"><rect width="26" height="8" rx="4" fill="#fff"/></g></g></g>' +
      textos(v.nombre, "Baja el ping · 3.000+ juegos") + '</svg>'; },
    adguardvpn: function (v) { return abre(v.id, "agv") + fondo(v.id, "#16794a") +
      '<g transform="translate(372 84)" fill="none" stroke="#fff" stroke-width="2"><circle class="vb-anillo" r="44" stroke-opacity=".5"/><circle class="vb-anillo vb-anillo2" r="44" stroke-opacity=".5"/></g>' +
      '<g transform="translate(372 84)"><g class="vb-flota"><path d="M0-40 32-28v24C32 18 18 34 0 42-18 34-32 18-32-4v-24z" fill="#fff"/><path d="M-12 0 -3 9 14-10" fill="none" stroke="#16794a" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/></g></g>' +
      textos(v.nombre, "10 dispositivos · bloquea anuncios") + '</svg>'; },
    adguard: function (v) { var id = esc(v.id); return abre(v.id, "agb") + fondo(v.id, v.colores && v.colores[1] || "#16794a") +
      '<g transform="translate(296 18)">' + [[0, 0, 72, 52, "0s"], [80, 0, 72, 52, "-.3s"], [0, 60, 152, 44, "-.6s"]].map(function (r) {
        return '<g class="vb-ad" style="animation-delay:' + r[4] + '"><rect x="' + r[0] + '" y="' + r[1] + '" width="' + r[2] + '" height="' + r[3] + '" rx="7" fill="#ff6b5e"/><text x="' + (r[0] + r[2] / 2) + '" y="' + (r[1] + r[3] / 2 + 6) + '" text-anchor="middle" style="font:800 22px Figtree,sans-serif;fill:#fff">AD</text></g>'; }).join("") + '</g>' +
      '<g transform="translate(418 160) scale(.62)"><path d="M0-40 32-28v24C32 18 18 34 0 42-18 34-32 18-32-4v-24z" fill="#fff"/><path d="M-12 0 -3 9 14-10" fill="none" stroke="#16794a" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/></g>' +
      textos(v.nombre, v.frase || "Sin anuncios") + '</svg>'; },
    purevpn: function (v) { return abre(v.id, "pure") + fondo(v.id, "#5b2bd6") +
      '<g transform="translate(372 84)" fill="none" stroke="#fff" stroke-width="2"><circle class="vb-anillo" r="44" stroke-opacity=".5"/><circle class="vb-anillo vb-anillo2" r="44" stroke-opacity=".5"/></g>' +
      '<g transform="translate(372 84)"><g class="vb-flota"><path d="M0-40 32-28v24C32 18 18 34 0 42-18 34-32 18-32-4v-24z" fill="#fff"/>' +
      '<g transform="translate(0 2)"><g class="vb-cierra"><path d="M-9 -4v-7a9 9 0 0 1 18 0v7" fill="none" stroke="#5b2bd6" stroke-width="5" stroke-linecap="round"/></g><rect x="-14" y="-4" width="28" height="22" rx="5" fill="#5b2bd6"/></g></g></g>' +
      textos(v.nombre, "10 dispositivos · series y bloqueos") + '</svg>'; }
  };

  // Automáticos: un dibujo según el tipo (VPN o antivirus), con variante elegida por el nombre para que no salgan todos iguales
  var MOTIVOS = {
    vpn: [
      function () { return '<g transform="translate(300 40)"><rect x="0" y="22" width="130" height="56" rx="28" fill="#fff" fill-opacity=".14"/><g class="vb-paq"><rect x="0" y="44" width="22" height="12" rx="4" fill="#fff"/></g><g class="vb-paq" style="animation-delay:-1.1s"><rect x="0" y="44" width="22" height="12" rx="4" fill="#fff" fill-opacity=".7"/></g></g>'; },
      function () { return '<g transform="translate(372 88)" fill="none" stroke="#fff" stroke-opacity=".4" stroke-width="2"><circle r="52"/><ellipse class="vb-meri" rx="22" ry="52"/><ellipse class="vb-meri vb-meri2" rx="40" ry="52"/></g><circle class="vb-pulso" cx="372" cy="88" r="7" fill="#fff"/>'; },
      function () { return '<g transform="translate(372 52)"><g class="vb-cierra"><path d="M-22 26v-12a22 22 0 0 1 44 0v12" fill="none" stroke="#fff" stroke-width="9" stroke-linecap="round"/></g><rect x="-34" y="26" width="68" height="54" rx="12" fill="#fff"/><circle cx="0" cy="50" r="7" fill="#000" fill-opacity=".35"/></g>'; }
    ],
    antivirus: [
      // Escáner: un haz pasa por un archivo y lo marca limpio
      function () { return '<defs><linearGradient id="vb-hz" x1="0" x2="1"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#fff" stop-opacity=".6"/></linearGradient><clipPath id="vb-hc"><rect x="306" y="22" width="120" height="110"/></clipPath></defs>' +
        '<g transform="translate(330 26)"><rect width="78" height="96" rx="11" fill="#fff" fill-opacity=".16" stroke="#fff" stroke-opacity=".45" stroke-width="2"/><path d="M16 28h46M16 44h38M16 60h42" stroke="#fff" stroke-opacity=".6" stroke-width="5" stroke-linecap="round"/></g>' +
        '<g clip-path="url(#vb-hc)"><g class="vb-haz"><rect x="226" y="22" width="60" height="110" fill="url(#vb-hz)"/></g></g><g class="vb-ok"><circle cx="404" cy="118" r="17" fill="#22c55e"/><path d="m395 118 6 6 12-12" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></g>'; },
      // Escudo con ondas: protección activa
      function () { return '<g transform="translate(372 76)"><circle class="vb-anillo" r="52" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="2"/><circle class="vb-anillo vb-anillo2" r="52" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="2"/>' +
        '<g class="vb-flota"><path d="M0-42 34-29v26C34 20 19 37 0 45-19 37-34 20-34-3v-26z" fill="#fff"/><path d="m-13 1 9 9 18-19" fill="none" stroke="#000" stroke-opacity=".45" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/></g></g>'; },
      // Radar: barre y los bichos desaparecen
      function () { return '<g transform="translate(372 78)"><circle r="56" fill="#000" fill-opacity=".18" stroke="#fff" stroke-opacity=".35" stroke-width="2"/><circle r="34" fill="none" stroke="#fff" stroke-opacity=".25" stroke-width="2"/>' +
        '<g class="vb-barre"><path d="M0 0 56 0A56 56 0 0 0 39.6-39.6z" fill="#fff" fill-opacity=".35"/></g>' +
        '<g class="vb-bicho" style="animation-delay:-.6s"><circle cx="-24" cy="-22" r="6" fill="#ff6b6b"/></g><g class="vb-bicho" style="animation-delay:-1.7s"><circle cx="26" cy="20" r="6" fill="#ff6b6b"/></g><g class="vb-bicho" style="animation-delay:-2.4s"><circle cx="-14" cy="30" r="5" fill="#ff6b6b"/></g></g>'; }
    ]
  };

  // item: { id, nombre, colores: [claro, oscuro], frase }; tipo: "vpn" | "antivirus" | "anuncios"
  window.pillaoBanner = function (item, tipo) {
    if (tipo === "vpn" && HECHOS[item.id]) return HECHOS[item.id](item);
    if (tipo === "anuncios") return HECHOS.adguard(item);   // bloqueador de anuncios (AdGuard): anuncios que desaparecen
    var ms = MOTIVOS[tipo] || MOTIVOS.antivirus, m = ms[hash(item.id || item.nombre) % ms.length];
    var c = (item.colores && item.colores[1]) || "#2741d6";
    return abre(item.id, "auto") + fondo(item.id, c) + m() + textos(item.nombre, item.frase) + '</svg>';
  };
  // Solo se mueven los que se ven (ahorra batería en móvil)
  var io = "IntersectionObserver" in window ? new IntersectionObserver(function (es) { es.forEach(function (e) { e.target.classList.toggle("vb-vivo", e.isIntersecting); }); }) : null;
  window.pillaoBannersVivos = function (raiz) { [].forEach.call((raiz || document).querySelectorAll(".vb:not([data-vbo])"), function (s) { s.setAttribute("data-vbo", "1"); if (io) io.observe(s); else s.classList.add("vb-vivo"); }); };
})();
