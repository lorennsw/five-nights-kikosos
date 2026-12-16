'use strict';
/* Texturas procedurales para la escena 3D (todo se genera con Canvas 2D: no hay imágenes externas). */
const TX = (() => {
  let seed = 7;
  const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const cvs = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  function tex(c, rep, srgb = true) {
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; if (rep) t.repeat.set(rep[0], rep[1]);
    t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.anisotropy = 4; return t;
  }
  function grime(g, w, h, n, a) { // manchas, arañazos y suciedad
    for (let i = 0; i < n; i++) {
      const x = r() * w, y = r() * h, rad = 6 + r() * 40, gr = g.createRadialGradient(x, y, 1, x, y, rad);
      gr.addColorStop(0, `rgba(20,14,8,${a * r()})`); gr.addColorStop(1, 'rgba(20,14,8,0)'); g.fillStyle = gr; g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
    }
    g.strokeStyle = `rgba(255,255,255,${a * .25})`; g.lineWidth = 1;
    for (let i = 0; i < n / 2; i++) { const x = r() * w, y = r() * h; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - .5) * 60, y + (r() - .5) * 60); g.stroke(); }
  }
  /* Suelo de baldosas: albedo + mapa de brillo (rugosidad) con charcos y rozaduras. */
  function tiles(a, b, grout = '#17140f', n = 8) {
    const S = 512, c = cvs(S, S), g = c.getContext('2d'), rc = cvs(S, S), rg = rc.getContext('2d'), bc = cvs(S, S), bg = bc.getContext('2d');
    const s = S / n; rg.fillStyle = '#3a3a3a'; rg.fillRect(0, 0, S, S); bg.fillStyle = '#fff'; bg.fillRect(0, 0, S, S);
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
      g.fillStyle = (i + j) % 2 ? a : b; g.fillRect(i * s, j * s, s, s);
      const v = r() * .12; g.fillStyle = `rgba(0,0,0,${v})`; g.fillRect(i * s, j * s, s, s);
      rg.fillStyle = `rgb(${40 + r() * 50},${40 + r() * 50},${40 + r() * 50})`; rg.fillRect(i * s, j * s, s, s);
    }
    g.strokeStyle = grout; g.lineWidth = 3; bg.strokeStyle = '#000'; bg.lineWidth = 4;
    for (let i = 0; i <= n; i++) { for (const q of [g, bg]) { q.beginPath(); q.moveTo(i * s, 0); q.lineTo(i * s, S); q.moveTo(0, i * s); q.lineTo(S, i * s); q.stroke(); } }
    grime(g, S, S, 26, .5); grime(rg, S, S, 18, 0);
    for (let i = 0; i < 5; i++) { const x = r() * S, y = r() * S, rad = 40 + r() * 70, gr = rg.createRadialGradient(x, y, 2, x, y, rad); gr.addColorStop(0, 'rgba(0,0,0,.9)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); rg.fillStyle = gr; rg.fillRect(x - rad, y - rad, rad * 2, rad * 2); } // charcos (muy brillantes)
    return { map: tex(c), rough: tex(rc, null, false), bump: tex(bc, null, false), canvases: [c, rc] };
  }
  function stripes(c1, c2, w = 16) {
    const S = 512, c = cvs(S, S), g = c.getContext('2d'); const k = S / w;
    for (let i = 0; i < w; i++) { g.fillStyle = i % 2 ? c1 : c2; g.fillRect(i * k, 0, k, S); const gr = g.createLinearGradient(i * k, 0, (i + 1) * k, 0); gr.addColorStop(0, 'rgba(0,0,0,.35)'); gr.addColorStop(.5, 'rgba(255,255,255,.05)'); gr.addColorStop(1, 'rgba(0,0,0,.35)'); g.fillStyle = gr; g.fillRect(i * k, 0, k, S); }
    const lg = g.createLinearGradient(0, 0, 0, S); lg.addColorStop(0, 'rgba(0,0,0,.45)'); lg.addColorStop(.35, 'rgba(0,0,0,0)'); lg.addColorStop(1, 'rgba(10,8,4,.5)'); g.fillStyle = lg; g.fillRect(0, 0, S, S);
    grime(g, S, S, 30, .6); // humedad y manchas
    return tex(c);
  }
  function plain(col, n = 18, a = .5) { const S = 256, c = cvs(S, S), g = c.getContext('2d'); g.fillStyle = col; g.fillRect(0, 0, S, S); for (let i = 0; i < 1500; i++) { g.fillStyle = `rgba(${r() < .5 ? '255,255,255' : '0,0,0'},${r() * .06})`; g.fillRect(r() * S, r() * S, 2, 2); } grime(g, S, S, n, a); return tex(c); }
  function wood(a = '#6b4a2a', b = '#503620') {
    const S = 512, c = cvs(S, S), g = c.getContext('2d'); const n = 8, k = S / n;
    for (let i = 0; i < n; i++) { g.fillStyle = i % 2 ? a : b; g.fillRect(0, i * k, S, k); for (let q = 0; q < 30; q++) { g.strokeStyle = `rgba(0,0,0,${r() * .18})`; g.beginPath(); const y = i * k + r() * k; g.moveTo(0, y); g.bezierCurveTo(S * .3, y + r() * 6 - 3, S * .6, y + r() * 6 - 3, S, y + r() * 4 - 2); g.stroke(); } g.fillStyle = 'rgba(0,0,0,.55)'; g.fillRect(0, i * k, S, 2); g.fillRect((r() * S) | 0, i * k, 2, k); }
    grime(g, S, S, 10, .35); return tex(c);
  }
  function carpet(a = '#3b2150', b = '#5a3380') {
    const S = 256, c = cvs(S, S), g = c.getContext('2d'); g.fillStyle = a; g.fillRect(0, 0, S, S);
    g.fillStyle = b; for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { const x = i * 32 + 16, y = j * 32 + 16; g.beginPath(); g.moveTo(x, y - 9); g.lineTo(x + 9, y); g.lineTo(x, y + 9); g.lineTo(x - 9, y); g.fill(); }
    for (let i = 0; i < 4000; i++) { g.fillStyle = `rgba(0,0,0,${r() * .16})`; g.fillRect(r() * S, r() * S, 1.5, 1.5); } grime(g, S, S, 12, .4); return tex(c);
  }
  function metal(base = '#7b838c') {
    const S = 256, c = cvs(S, S), g = c.getContext('2d'); g.fillStyle = base; g.fillRect(0, 0, S, S);
    for (let i = 0; i < 700; i++) { g.strokeStyle = `rgba(${r() < .5 ? '255,255,255' : '0,0,0'},${r() * .09})`; g.beginPath(); const y = r() * S; g.moveTo(0, y); g.lineTo(S, y + r() * 3 - 1.5); g.stroke(); } grime(g, S, S, 8, .25); return tex(c);
  }
  function steelDoor() {
    const W = 256, H = 512, c = cvs(W, H), g = c.getContext('2d'); const gr = g.createLinearGradient(0, 0, W, 0); gr.addColorStop(0, '#4a4f58'); gr.addColorStop(.5, '#5a606a'); gr.addColorStop(1, '#2f3238'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
    g.fillStyle = 'rgba(0,0,0,.45)'; for (let y = 24; y < H; y += 44) g.fillRect(0, y, W, 5); g.fillStyle = 'rgba(255,255,255,.07)'; for (let y = 29; y < H; y += 44) g.fillRect(0, y, W, 2);
    g.fillStyle = '#8a2b22'; g.fillRect(0, H - 34, W, 34); g.fillStyle = '#e8c64a'; for (let x = -40; x < W; x += 48) { g.beginPath(); g.moveTo(x, H); g.lineTo(x + 22, H); g.lineTo(x + 46, H - 34); g.lineTo(x + 24, H - 34); g.fill(); } // franjas de peligro
    g.fillStyle = '#999'; for (let y = 36; y < H - 60; y += 88) for (const x of [14, W - 14]) { g.beginPath(); g.arc(x, y, 4, 0, 7); g.fill(); }
    grime(g, W, H, 14, .5); return tex(c);
  }
  /* Texto sobre un lienzo: carteles, neones, pósters... devuelve {tex, canvas, redraw} */
  function sign(w, h, draw) {
    const c = cvs(w, h), g = c.getContext('2d'); draw(g, w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    return { tex: t, canvas: c, g, redraw(fn) { g.clearRect(0, 0, w, h); (fn || draw)(g, w, h); t.needsUpdate = true; } };
  }
  function neonText(txt, col, w = 512, h = 128, font = 'bold 74px "Courier New",monospace') {
    return sign(w, h, (g, W, H) => { g.clearRect(0, 0, W, H); g.font = font; g.textAlign = 'center'; g.textBaseline = 'middle'; g.shadowColor = col; g.shadowBlur = 26; g.fillStyle = col; g.fillText(txt, W / 2, H / 2); g.shadowBlur = 8; g.fillStyle = '#fff'; g.globalAlpha = .9; g.fillText(txt, W / 2, H / 2); });
  }
  function gradientMask(w, h, stops) { // para conos de luz volumétrica
    const c = cvs(w, h), g = c.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, h); stops.forEach(([p, a]) => gr.addColorStop(p, `rgba(255,255,255,${a})`)); g.fillStyle = gr; g.fillRect(0, 0, w, h); const t = new THREE.CanvasTexture(c); return t;
  }
  function glossMap(rects) { // mapa de brillo del suelo del local entero (en coordenadas del mundo)
    const S = 1024, c = cvs(S, S), g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, S, S);
    for (const [x0, z0, x1, z1, v] of rects) { g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect((x0 - GLOSS.x0) / GLOSS.w * S, (z0 - GLOSS.z0) / GLOSS.h * S, (x1 - x0) / GLOSS.w * S, (z1 - z0) / GLOSS.h * S); }
    for (let i = 0; i < 60; i++) { const x = r() * S, y = r() * S, rad = 10 + r() * 30, gr = g.createRadialGradient(x, y, 1, x, y, rad); gr.addColorStop(0, 'rgba(255,255,255,.35)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(x - rad, y - rad, rad * 2, rad * 2); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; return t;
  }
  const GLOSS = { x0: -30, z0: -28, w: 58, h: 58 };
  return { tex, tiles, stripes, plain, wood, carpet, metal, steelDoor, sign, neonText, gradientMask, glossMap, GLOSS, grime, cvs, r };
})();
