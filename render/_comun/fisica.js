// Derrumbe con física para los vídeos 2D (mismo dibujo de siempre, pero rompiéndose de verdad):
// el edificio se parte en trozos (Voronoi) que caen con gravedad, giran, rebotan y se amontonan en el suelo,
// y cada golpe levanta polvo que rueda por el suelo y sube en columna, con luz cálida por arriba y sombra por abajo.
// Todo sale de una semilla y se simula desde el instante 0 con paso fijo: el mismo fotograma sale siempre igual.
(function () {
  const SUELO = 1500, G = 2600, DT = 1 / 240;
  const R = (n) => { const x = Math.sin(n * 91.7 + 12.3) * 43758.5453; return x - Math.floor(x); };
  const cache = {};

  // Fachada igual que la de edificio() del kit (ventanas encendidas en los mismos sitios)
  function fachada(x, w, n, col) {
    const ph = 70, H = n * ph, lado = Math.round(w * .2), semilla = x * 13 + n;
    const c = document.createElement("canvas"); c.width = w + lado + 4; c.height = H + 90; const g = c.getContext("2d");
    const oy = 90;
    // lateral con volumen
    g.save(); g.translate(w, oy); g.transform(1, -Math.tan(28 * Math.PI / 180), 0, 1, 0, 0);
    const gl = g.createLinearGradient(0, 0, 0, H); gl.addColorStop(0, "#1a0b10"); gl.addColorStop(1, "#0e0609"); g.fillStyle = gl; g.fillRect(0, 0, lado, H); g.restore();
    // frente
    const gf = g.createLinearGradient(0, 0, w, 0); gf.addColorStop(0, col); gf.addColorStop(1, "#1e0e12"); g.fillStyle = gf; g.fillRect(0, oy, w, H);
    const gs = g.createLinearGradient(0, oy + H - 40, 0, oy + H); gs.addColorStop(0, "rgba(0,0,0,0)"); gs.addColorStop(1, "rgba(0,0,0,.35)"); g.fillStyle = gs; g.fillRect(0, oy + H - 40, w, 40);
    g.fillStyle = "#3d1d24"; g.fillRect(0, oy - 6, w, 8);
    // azotea
    g.fillStyle = "#1d0e12"; g.fillRect(w * .12, oy - 26, w * .22, 26); g.fillRect(w * .7, oy - 70, 6, 70);
    g.fillStyle = "#ff5a4f"; g.beginPath(); g.arc(w * .7 + 3, oy - 70, 8, 0, 7); g.fill();
    // ventanas
    const cols = Math.max(3, Math.floor(w / 46)), cw = (w - 24) / cols;
    for (let r = 0; r < n; r++) for (let k = 0; k < cols; k++) {
      const on = R(semilla + r * 31 + k * 7) > .45, vx = 12 + k * cw + cw * .2, vy = oy + 20 + r * ph, vw = cw * .6, vh = ph * .48;
      if (on) { g.shadowColor = "rgba(255,190,100,.55)"; g.shadowBlur = 14; const gv = g.createLinearGradient(0, vy, 0, vy + vh); gv.addColorStop(0, "#ffe2a0"); gv.addColorStop(1, "#ffb35a"); g.fillStyle = gv; }
      else { g.shadowBlur = 0; g.fillStyle = "#3a2026"; }
      g.beginPath(); g.roundRect ? g.roundRect(vx, vy, vw, vh, 3) : g.rect(vx, vy, vw, vh); g.fill();
    }
    g.shadowBlur = 0;
    return { c, H, oy, lado, semilla };
  }

  // Trozos: celdas de Voronoi dentro del frente (recortando el rectángulo por las mediatrices)
  function trozos(w, H, semilla) {
    const n = Math.round(w * H / 5200), ps = [];
    for (let i = 0; i < n; i++) ps.push([R(semilla + i * 3.1) * w, Math.pow(R(semilla + i * 5.7), .85) * H]);
    // más trozos pequeños abajo (es donde cede)
    for (let i = 0; i < n * .5; i++) ps.push([R(semilla + i * 7.3 + 99) * w, H - R(semilla + i * 2.9 + 51) * H * .3]);
    return ps.map((p, i) => {
      let poly = [[0, 0], [w, 0], [w, H], [0, H]];
      ps.forEach((q, j) => {
        if (i === j) return;
        const mx = (p[0] + q[0]) / 2, my = (p[1] + q[1]) / 2, nx = q[0] - p[0], ny = q[1] - p[1], out = [];
        for (let k = 0; k < poly.length; k++) {
          const a = poly[k], b = poly[(k + 1) % poly.length], da = (a[0] - mx) * nx + (a[1] - my) * ny, db = (b[0] - mx) * nx + (b[1] - my) * ny;
          if (da <= 0) out.push(a);
          if ((da <= 0) !== (db <= 0)) { const s = da / (da - db); out.push([a[0] + (b[0] - a[0]) * s, a[1] + (b[1] - a[1]) * s]); }
        }
        poly = out;
      });
      if (poly.length < 3) return null;
      let cx = 0, cy = 0; poly.forEach((v) => { cx += v[0]; cy += v[1]; }); cx /= poly.length; cy /= poly.length;
      let rad = 0; poly.forEach((v) => { rad = Math.max(rad, Math.hypot(v[0] - cx, v[1] - cy)); });
      return { poly: poly.map((v) => [v[0] - cx, v[1] - cy]), cx, cy, rad };
    }).filter(Boolean);
  }

  // Simulación hasta el instante tc (segundos desde que empieza el derrumbe)
  function simular(m, tc) {
    const { w, H, x0, top, ts, semilla } = m, dir = R(semilla) > .5 ? 1 : -1;
    const st = ts.map((t, i) => {
      const alt = t.cy / H;   // 0 arriba, 1 abajo
      const base = alt > .72;
      return { x: x0 + t.cx, y: top + t.cy, a: 0, vx: 0, vy: 0, va: 0, suelta: .32 + (base ? 0 : (1 - alt) * .1) + R(semilla + i) * .05,
        base, suelo: false, golpes: 0, polvo: base ? 1 : 0, i };
    });
    const golpes = [];   // {t,x,e}
    const monton = new Float32Array(200), alto = (px) => monton[Math.max(0, Math.min(199, Math.round(px / 10 + 50)))];
    for (let t = 0; t < tc; t += DT) {
      for (const s of st) {
        if (t < s.suelta) continue;
        if (!s.libre) {   // al soltarse: los de abajo salen despedidos hacia los lados; el resto cae inclinándose hacia un lado
          s.libre = true; const r1 = R(semilla + s.i * 7), r2 = R(semilla + s.i * 11);
          if (s.base) { s.vx = (r1 - .5) * 700; s.vy = -r2 * 300; s.va = (r1 - .5) * 8; }
          else { s.vx = dir * (40 + (1 - (s.y - top) / H) * 160) + (r1 - .5) * 40; s.vy = 0; s.va = dir * (.3 + r2 * .5); }
        }
        s.vy += G * DT; s.x += s.vx * DT; s.y += s.vy * DT; s.a += s.va * DT;
        const t0 = ts[s.i], suelo = SUELO - (s.suelo ? s.apoyo : alto(s.x)), fondo = s.y + t0.rad * .55;
        if (fondo > suelo) {
          if (!s.suelo) { s.apoyo = alto(s.x); for (let b = -Math.round(t0.rad * .07); b <= Math.round(t0.rad * .07); b++) { const k = Math.max(0, Math.min(199, Math.round(s.x / 10 + 50) + b)); monton[k] = Math.min(260, monton[k] + t0.rad * .22); } }
          if (!s.suelo || Math.abs(s.vy) > 120) golpes.push({ t, x: s.x, e: Math.min(1, Math.abs(s.vy) / 1400) * (t0.rad / 40) });
          s.y = SUELO - s.apoyo - t0.rad * .55; s.vy = -s.vy * .16; s.vx *= .55; s.va = s.va * .4 + (R(semilla + s.i + t) - .5) * 1.2; s.suelo = true; s.golpes++;
          if (Math.abs(s.vy) < 40) { s.vy = 0; s.va *= .8; }
        }
        s.vx *= s.suelo ? .985 : .999; s.va *= .995;
      }
    }
    return { st, golpes, dir };
  }

  // Polvo: bolas de humo que nacen en cada golpe y en la base, ruedan por el suelo y suben
  function polvo(g, m, sim, tc) {
    const ps = [];
    const { x0, w, semilla } = m;
    // anillo a ras de suelo que sale hacia los dos lados en cuanto cede la base
    for (let i = 0; i < 30; i++) { const r1 = R(semilla + i * 13), r2 = R(semilla + i * 17), lado = i % 2 ? 1 : -1;
      ps.push({ t: .34 + r1 * .5, x: x0 + w / 2 + lado * r2 * w * .4, y: SUELO - 10, vx: lado * (300 + r1 * 600), vy: -40 - r2 * 120, r: 34 + r2 * 40, k: .55 + r1 * .5, i }); }
    // columna que sube desde donde caen los trozos
    sim.golpes.forEach((h, j) => { if (j % 5 || j > 160) return; const r1 = R(semilla + j * 3.3), r2 = R(semilla + j * 5.1);
      ps.push({ t: h.t, x: h.x + (r1 - .5) * 40, y: SUELO - 20, vx: (r1 - .5) * 220, vy: -(120 + r2 * 380) * (.5 + h.e), r: 24 + 40 * h.e + r2 * 20, k: .5 + r2 * .5, i: j + 500 }); });
    const vivos = [];
    for (const p of ps) {
      const age = tc - p.t; if (age <= 0) continue;
      const amort = (1 - Math.exp(-age * 1.8)) / 1.8;
      const x = p.x + p.vx * amort + Math.sin(age * 1.3 + p.i) * 20, y = Math.min(SUELO - 8, p.y + p.vy * amort - age * age * 22);
      const r = Math.min(170, p.r * (1 + age * p.k)), a = Math.min(1, age * 6) * Math.max(0, 1 - age / 3.6) * .62;
      if (a > .01) vivos.push({ x, y, r, a });
    }
    vivos.sort((a, b) => b.y - a.y);   // los de abajo primero: los de arriba se ven por encima
    for (const v of vivos) {
      const gr = g.createRadialGradient(v.x - v.r * .2, v.y - v.r * .35, v.r * .1, v.x, v.y, v.r);
      gr.addColorStop(0, `rgba(246,222,196,${v.a})`); gr.addColorStop(.45, `rgba(204,164,140,${v.a * .85})`); gr.addColorStop(.8, `rgba(120,80,72,${v.a * .35})`); gr.addColorStop(1, "rgba(120,80,72,0)");
      g.fillStyle = gr; g.beginPath(); g.arc(v.x, v.y, v.r, 0, 7); g.fill();
    }
  }

  window.edificioFis = function (x, w, n, tc, col = "#2a1418") {
    const id = x + "_" + w + "_" + n;
    return `<canvas class="fis" data-id="${id}" data-x="${x}" data-w="${w}" data-n="${n}" data-tc="${tc}" data-col="${col}" width="1080" height="1920" style="position:absolute;left:0;top:0"></canvas>`;
  };
  window.pintarFisica = function (raiz) {
    raiz.querySelectorAll("canvas.fis").forEach((cv) => {
      const x = +cv.dataset.x, w = +cv.dataset.w, n = +cv.dataset.n, tc = +cv.dataset.tc, id = cv.dataset.id;
      let m = cache[id];
      if (!m) { const f = fachada(x, w, n, cv.dataset.col); m = cache[id] = { f, w, H: f.H, x0: x, top: SUELO - f.H, ts: trozos(w, f.H, f.semilla), semilla: f.semilla }; }
      const g = cv.getContext("2d"), { f } = m;
      if (tc < .32) {   // entero: tiembla un poco antes de ceder y le salen grietas
        const vib = tc > 0 ? Math.sin(tc * 140) * 5 * (tc / .32) : 0;
        g.drawImage(f.c, x + vib, m.top - f.oy);
        if (tc > 0) { g.strokeStyle = "#120a0c"; g.lineWidth = 6; g.beginPath(); let px = x + w * .5, py = m.top;
          const kk = tc / .32; g.moveTo(px, py); for (let q = 1; q <= 10 * kk; q++) { px = x + w * .5 + (R(f.semilla + q) - .5) * w * .55; py = m.top + q * f.H / 10; g.lineTo(px + vib, py); } g.stroke(); }
        return;
      }
      const sim = simular(m, tc);
      // sombra en el suelo bajo los escombros
      const sg = g.createRadialGradient(x + w / 2 + sim.dir * 60, SUELO, 10, x + w / 2 + sim.dir * 60, SUELO, w * 1.1);
      sg.addColorStop(0, "rgba(0,0,0,.45)"); sg.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = sg; g.fillRect(x - w, SUELO - 30, w * 3, 60);
      for (const s of sim.st) {
        const t = m.ts[s.i];
        g.save(); g.translate(s.x, s.y); g.rotate(s.a);
        g.beginPath(); t.poly.forEach((v, k) => k ? g.lineTo(v[0], v[1]) : g.moveTo(v[0], v[1])); g.closePath();
        g.save(); g.clip(); g.drawImage(f.c, -t.cx, -t.cy - f.oy); g.restore();
        // canto iluminado (luz cálida de arriba) y borde oscuro: se lee el volumen del trozo
        g.lineWidth = 3; g.strokeStyle = "rgba(255,170,110,.35)"; g.stroke();
        g.restore();
      }
      polvo(g, m, sim, tc);
    });
  };
})();
