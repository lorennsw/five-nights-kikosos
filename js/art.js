'use strict';
/* Arte procedural: personajes, salas, oficina y efectos. Todo se dibuja con Canvas 2D. */
const Art = (() => {
  const COL = { rubio: '#e8c64a', churri: '#e88fb4', pelus: '#8a5a3a', kikon: '#6b4328', otro: '#7d8aa0' };
  let noiseTiles = [], scanPat = null, vigC = null, lampC = null, officeC = null, officeNight = -1;
  const roomC = {};
  let dust = [];

  /* ---------- primitivas ---------- */
  function rr(c, x, y, w, h, r) { c.beginPath(); c.roundRect ? c.roundRect(x, y, w, h, r) : c.rect(x, y, w, h); }
  function ell(c, x, y, rx, ry, col, st) { c.fillStyle = col; c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, 7); c.fill(); if (st) { c.strokeStyle = 'rgba(0,0,0,.6)'; c.lineWidth = st; c.stroke(); } }
  function shade(c, rx, ry) {
    const g = c.createRadialGradient(-rx * .3, -ry * .4, rx * .1, 0, 0, rx * 1.05);
    g.addColorStop(0, 'rgba(255,255,255,.3)'); g.addColorStop(.55, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(0,0,0,.5)');
    c.fillStyle = g; c.beginPath(); c.ellipse(0, 0, rx, ry, 0, 0, 7); c.fill();
  }
  function line(c, a, b, d, e, col, w) { c.strokeStyle = col; c.lineWidth = w || 2; c.beginPath(); c.moveTo(a, b); c.lineTo(d, e); c.stroke(); }

  /* ---------- Kikosos ----------
     o: body, dark (solo ojos), glow (ojos brillantes), mouth 0-1, look, lean (rad), arms 0-1, alpha, flip */
  function beast(c, k, x, y, s, o = {}) {
    c.save(); c.translate(x, y); c.scale(o.flip ? -s : s, s);
    if (o.alpha !== undefined) c.globalAlpha = o.alpha;
    if (o.dark) {
      const g = c.createRadialGradient(0, 0, 4, 0, 0, 70); g.addColorStop(0, 'rgba(255,255,255,.22)'); g.addColorStop(1, 'rgba(255,255,255,0)');
      c.fillStyle = g; c.fillRect(-80, -70, 160, 140);
      ell(c, -24, 0, 9, 14, '#fff'); ell(c, 24, 0, 9, 14, '#fff'); c.restore(); return;
    }
    if (o.lean) { c.translate(0, 150); c.rotate(o.lean); c.translate(0, -150); }
    const col = COL[k], line_ = 'rgba(0,0,0,.55)';
    if (o.glow) { const g = c.createRadialGradient(0, 0, 40, 0, 0, 260); g.addColorStop(0, 'rgba(255,40,20,.55)'); g.addColorStop(1, 'rgba(255,40,20,0)'); c.fillStyle = g; c.fillRect(-300, -300, 600, 600); }
    if (o.body) {
      const ar = o.arms || 0;
      for (const d of [-1, 1]) { // brazos, se levantan con o.arms
        c.save(); c.translate(d * 62, 78); c.rotate(-d * (.1 + ar * 2.3)); ell(c, 0, 48, 20, 58, col, 4); ell(c, 0, 100, 15, 15, 'rgba(0,0,0,.18)'); c.restore();
      }
      c.fillStyle = col; rr(c, -62, 50, 124, 205, 32); c.fill(); c.strokeStyle = line_; c.lineWidth = 4; c.stroke();
      const g = c.createLinearGradient(-62, 0, 62, 0); g.addColorStop(0, 'rgba(0,0,0,.4)'); g.addColorStop(.35, 'rgba(255,255,255,.12)'); g.addColorStop(1, 'rgba(0,0,0,.45)');
      c.fillStyle = g; rr(c, -62, 50, 124, 205, 32); c.fill();
      c.fillStyle = 'rgba(0,0,0,.25)'; rr(c, -62, 160, 124, 95, 22); c.fill();
      if (k === 'kikon') { c.fillStyle = '#c22'; for (const d of [-1, 1]) { c.beginPath(); c.moveTo(0, 62); c.lineTo(d * 34, 40); c.lineTo(d * 34, 84); c.closePath(); c.fill(); c.stroke(); } ell(c, 0, 62, 8, 8, '#e44', 2); }
      if (k === 'churri') { c.fillStyle = '#f4f4f4'; rr(c, -46, 70, 92, 72, 10); c.fill(); c.stroke(); c.fillStyle = '#c33'; c.font = 'bold 13px monospace'; c.textAlign = 'center'; c.fillText('¡A COMER,', 0, 98); c.fillText('KIKÍN!', 0, 114); }
      if (k === 'rubio') { c.strokeStyle = '#432'; c.lineWidth = 7; c.beginPath(); c.moveTo(-92, 165); c.lineTo(-38, 92); c.stroke(); c.fillStyle = '#a33'; rr(c, -104, 152, 42, 28, 6); c.fill(); c.strokeStyle = line_; c.lineWidth = 3; c.stroke(); }
      if (k === 'pelus') { c.fillStyle = '#6a4a2a'; rr(c, 20, 95, 50, 60, 8); c.fill(); c.strokeStyle = line_; c.stroke(); c.fillStyle = '#ecb'; c.font = '10px monospace'; c.textAlign = 'center'; c.fillText('PREMIOS', 45, 130); }
      if (k === 'otro') { c.strokeStyle = '#222'; c.lineWidth = 3; for (let i = -40; i < 41; i += 20) { c.beginPath(); c.moveTo(i, 70); c.lineTo(i + 8, 85); c.moveTo(i + 8, 70); c.lineTo(i, 85); c.stroke(); } }
    }
    if (k === 'rubio') for (const d of [-1, 1]) { ell(c, d * 34, -98, 17, 52, col, 4); ell(c, d * 34, -98, 8, 38, '#e6709a'); }
    if (k === 'pelus' || k === 'kikon' || k === 'otro') for (const d of [-1, 1]) { ell(c, d * 54, -48, 23, 23, col, 4); ell(c, d * 54, -48, 12, 12, 'rgba(30,10,10,.55)'); }
    if (k === 'churri') { for (const [ex, ey, rx, ry] of [[-45, -68, 26, 18], [0, -82, 33, 25], [45, -68, 26, 18]]) ell(c, ex, ey, rx, ry, '#f4f4f4', 3); c.fillStyle = '#f4f4f4'; c.fillRect(-48, -66, 96, 24); }
    ell(c, 0, 0, 68, 62, col, 4); shade(c, 68, 62);
    if (k === 'pelus') { ell(c, -26, 14, 30, 22, '#c9a27a', 2); ell(c, 26, 14, 30, 22, '#c9a27a', 2); ell(c, -20, -8, 22, 18, '#2a1a10'); }
    if (k === 'kikon') { ell(c, 0, 24, 34, 24, '#a97b50', 2); c.fillStyle = '#111'; c.fillRect(-50, -94, 100, 13); c.fillRect(-31, -152, 62, 62); c.fillStyle = '#e33'; c.fillRect(-31, -104, 62, 10); c.strokeStyle = line_; c.lineWidth = 3; c.strokeRect(-31, -152, 62, 62); }
    if (k === 'churri') { c.fillStyle = '#f90'; c.beginPath(); c.moveTo(-18, 12); c.lineTo(18, 12); c.lineTo(0, 40); c.closePath(); c.fill(); c.strokeStyle = line_; c.lineWidth = 2; c.stroke(); ell(c, 0, -62, 8, 12, '#d22', 2); }
    if (k === 'otro') { c.strokeStyle = '#111'; c.lineWidth = 3; c.beginPath(); c.moveTo(-60, -30); c.lineTo(-30, -45); c.moveTo(20, -50); c.lineTo(48, -30); c.stroke(); c.fillStyle = '#3a2a1a'; c.beginPath(); c.moveTo(-32, -58); c.lineTo(0, -88); c.lineTo(32, -58); c.closePath(); c.fill(); }
    c.strokeStyle = 'rgba(0,0,0,.35)'; c.lineWidth = 2; c.beginPath(); c.moveTo(-40, -45); c.lineTo(-10, -52); c.stroke();
    for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(-34 + i * 8, -52 - i); c.lineTo(-32 + i * 8, -42 - i); c.stroke(); }
    ell(c, 38, 40, 10, 7, 'rgba(30,20,10,.28)'); c.fillStyle = 'rgba(10,10,10,.6)'; c.fillRect(-27, 6, 3, 24);
    const glow = o.glow ? '#ffe92b' : '#fff';
    if (o.glow) for (const d of [-24, 24]) { const g = c.createRadialGradient(d, -8, 3, d, -8, 46); g.addColorStop(0, 'rgba(255,230,40,.7)'); g.addColorStop(1, 'rgba(255,230,40,0)'); c.fillStyle = g; c.fillRect(d - 50, -58, 100, 100); }
    const L = (o.look || 0) * 5, ang = o.glow ? 3 : 6, pu = o.mouth > .6 ? 0 : 3;
    const eye = (ex, ey, r) => { ell(c, ex, ey, r, r + 1, glow, 3); ell(c, ex + L, ey, ang + pu, ang + pu, '#000'); ell(c, ex + L - 2, ey - 3, 2.5, 2.5, '#fff'); };
    if (k === 'otro') { ell(c, -24, -10, 15, 21, '#000'); ell(c, 24, -10, 15, 21, '#000'); if (o.glow) { ell(c, -24, -10, 3, 3, '#f33'); ell(c, 24, -10, 3, 3, '#f33'); } }
    else if (k === 'pelus') { eye(20, -8, 17); line(c, -20, -8, -20, 28, '#ddd', 2); ell(c, -20, 30, 10, 10, '#333', 2); ell(c, -20, 30, 3, 3, '#888'); }
    else { eye(-24, -8, 16); eye(24, -8, 16); }
    if (o.mouth > .6 && k !== 'otro') { c.strokeStyle = '#000'; c.lineWidth = 6; c.beginPath(); c.moveTo(-44, -34); c.lineTo(-10, -22); c.moveTo(44, -34); c.lineTo(10, -22); c.stroke(); }
    const open = o.mouth || 0;
    if (open > .6) {
      const w = 30 + open * 24, h = 10 + open * 34;
      c.fillStyle = '#150000'; c.beginPath(); c.ellipse(0, 40, w, h, 0, 0, 7); c.fill(); c.strokeStyle = line_; c.stroke(); c.fillStyle = '#eee';
      for (let i = -4; i <= 4; i++) { const tx = i * (w / 4.6); c.beginPath(); c.moveTo(tx - 6, 40 - h * .88); c.lineTo(tx + 6, 40 - h * .88); c.lineTo(tx, 40 - h * .88 + 18); c.fill(); c.beginPath(); c.moveTo(tx - 6, 40 + h * .88); c.lineTo(tx + 6, 40 + h * .88); c.lineTo(tx, 40 + h * .88 - 18); c.fill(); }
    } else if (k !== 'churri') {
      c.fillStyle = '#200'; c.beginPath(); c.ellipse(0, 36 + open * 6, 24 + open * 8, 6 + open * 24, 0, 0, 7); c.fill();
      c.fillStyle = '#eee'; for (let i = -3; i <= 3; i++) c.fillRect(i * 7 - 3, 30 + open * 2, 6, 6 + open * 4);
    } else if (open) { c.fillStyle = '#200'; c.beginPath(); c.ellipse(0, 46, 20, 14 * open, 0, 0, 7); c.fill(); }
    c.restore();
  }

  /* ---------- Suelos y utilidades de decorado ---------- */
  function checker(g, x0, x1, y0, y1, a, b, vp) {
    let y = y0, r = 0;
    while (y < y1) {
      const h = 6 + r * 5, w = 26 + r * 12; const cx = vp || (x0 + x1) / 2;
      for (let x = cx - w * 30, i = 0; x < x1 + w; x += w, i++) { g.fillStyle = (i + r) % 2 ? a : b; g.fillRect(x, y, w + 1, h + 1); }
      y += h; r++;
    }
  }
  function garland(g, y, sag, n) {
    g.strokeStyle = 'rgba(200,200,200,.35)'; g.lineWidth = 2; g.beginPath(); g.moveTo(0, y);
    for (let x = 0; x <= W; x += 20) g.lineTo(x, y + Math.sin(x / W * Math.PI) * sag); g.stroke();
    const cols = ['#a33', '#3a5', '#35a', '#ca3'];
    for (let i = 1; i < n; i++) { const x = i * W / n, yy = y + Math.sin(x / W * Math.PI) * sag; g.fillStyle = cols[i % 4]; g.globalAlpha = .55; g.beginPath(); g.moveTo(x - 9, yy); g.lineTo(x + 9, yy); g.lineTo(x, yy + 20); g.fill(); g.globalAlpha = 1; }
  }
  function balloons(g, x, y) { for (const [dx, dy, c] of [[0, 0, '#a33'], [22, -14, '#35a'], [-18, -10, '#ca3'], [8, -30, '#3a5']]) { ell(g, x + dx, y + dy, 16, 20, c); g.globalAlpha = .5; ell(g, x + dx - 5, y + dy - 7, 4, 6, '#fff'); g.globalAlpha = 1; line(g, x + dx, y + dy + 20, x + 6, y + 90, 'rgba(255,255,255,.25)', 1); } }
  function stains(g, n) { for (let i = 0; i < n; i++) { const x = rnd(0, W), y = rnd(0, 300), r = rnd(30, 90); const gr = g.createRadialGradient(x, y, 2, x, y, r); gr.addColorStop(0, 'rgba(40,30,20,.35)'); gr.addColorStop(1, 'rgba(40,30,20,0)'); g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); } }
  function frame(g, x, y, w, h, fill) { g.fillStyle = '#3a2a1c'; g.fillRect(x - 4, y - 4, w + 8, h + 8); g.fillStyle = fill; g.fillRect(x, y, w, h); }
  function kidDrawing(g, x, y, seed) { // dibujo infantil con ceras
    frame(g, x, y, 60, 46, '#e8e0c8'); g.lineWidth = 2;
    line(g, x + 8, y + 40, x + 52, y + 40, '#3a3', 2); ell(g, x + 18, y + 24, 7, 7, '#e33'); line(g, x + 18, y + 31, x + 18, y + 40, '#333', 2);
    ell(g, x + 38, y + 24, 7, 7, seed ? '#36c' : '#ca3'); line(g, x + 38, y + 31, x + 38, y + 40, '#333', 2); ell(g, x + 48, y + 8, 5, 5, '#fc3');
  }

  /* ---------- Salas (fondos en caché) ---------- */
  function buildRoom(id) {
    const cn = mk(W, H), g = cn.getContext('2d');
    g.fillStyle = '#2a2f33'; g.fillRect(0, 0, W, H);
    switch (id) {
      case '1A': {
        g.fillStyle = '#4a1822'; g.fillRect(0, 0, W, 330);
        for (let x = 0; x < W; x += 34) { const gr = g.createLinearGradient(x, 0, x + 34, 0); gr.addColorStop(0, 'rgba(0,0,0,.45)'); gr.addColorStop(.5, 'rgba(255,255,255,.06)'); gr.addColorStop(1, 'rgba(0,0,0,.45)'); g.fillStyle = gr; g.fillRect(x, 0, 34, 330); }
        g.fillStyle = '#6b5a2a'; g.fillRect(0, 0, W, 44); g.fillStyle = '#c9a43a'; for (let x = 0; x < W; x += 24) g.fillRect(x + 6, 36, 12, 8);
        g.fillStyle = '#5b4a30'; g.fillRect(0, 300, W, 70); g.fillStyle = '#7a6440'; g.fillRect(0, 300, W, 8);
        for (let x = 40; x < W; x += 60) ell(g, x, 352, 7, 7, '#ffcf6a');
        g.fillStyle = '#e8c64a'; g.font = 'bold 30px monospace'; g.textAlign = 'center'; g.fillText('★ KIKOLANDIA ★', 480, 100);
        g.font = '14px monospace'; g.fillStyle = '#c9a43a'; g.fillText('PIZZAS · BOLERA · CUMPLEAÑOS', 480, 124);
        garland(g, 150, 24, 14); balloons(g, 60, 280); balloons(g, 900, 285);
        checker(g, 0, W, 372, H, '#222', '#15171a'); break;
      }
      case '1B': {
        g.fillStyle = '#2e3236'; g.fillRect(0, 0, W, 290); stains(g, 7);
        // pistas de bolos al fondo
        for (let i = 0; i < 4; i++) { const x = 60 + i * 120; g.fillStyle = '#5a4630'; g.beginPath(); g.moveTo(x, 290); g.lineTo(x + 100, 290); g.lineTo(x + 112, 200); g.lineTo(x - 12, 200); g.fill(); for (let p = 0; p < 4; p++) ell(g, x + 40 + p * 8, 210, 3, 6, '#ddd'); }
        g.fillStyle = '#9ab'; g.font = '15px monospace'; g.textAlign = 'center'; g.fillText('BOLERA ▸ PISTAS 1-4', 280, 170);
        // recreativas
        for (let i = 0; i < 3; i++) { const x = 600 + i * 110; g.fillStyle = '#16202e'; g.fillRect(x, 150, 80, 150); g.fillStyle = ['#2a6', '#a42', '#46c'][i]; g.fillRect(x + 8, 160, 64, 50); g.fillStyle = '#000'; g.fillRect(x + 8, 220, 64, 8); }
        checker(g, 0, W, 300, H, '#3a3a40', '#232329');
        for (let i = 0; i < 3; i++) { const x = 110 + i * 260; g.fillStyle = '#7a2a2a'; g.fillRect(x, 360, 190, 20); g.fillStyle = '#f0e8d0'; g.fillRect(x + 6, 366, 178, 8); g.fillStyle = '#322'; g.fillRect(x + 20, 380, 12, 70); g.fillRect(x + 160, 380, 12, 70);
          g.fillStyle = '#ca3'; g.beginPath(); g.moveTo(x + 40, 360); g.lineTo(x + 56, 360); g.lineTo(x + 48, 336); g.fill(); ell(g, x + 120, 352, 9, 9, '#eee'); }
        garland(g, 40, 34, 16); break;
      }
      case '1C': {
        g.fillStyle = '#26202e'; g.fillRect(0, 0, W, H);
        for (const sx of [0, 790]) { g.fillStyle = '#3a2a1c'; g.fillRect(sx, 60, 170, 290); for (let r = 0; r < 3; r++) { g.fillStyle = '#251a10'; g.fillRect(sx, 120 + r * 80, 170, 8); for (let b = 0; b < 3; b++) { g.fillStyle = ['#a33', '#35a', '#ca3'][(b + r) % 3]; g.fillRect(sx + 14 + b * 52, 84 + r * 80, 38, 36); ell(g, sx + 33 + b * 52, 82 + r * 80, 8, 8, '#8a5a3a'); } } }
        g.fillStyle = '#4a1c6b'; g.fillRect(190, 30, 580, 320);
        for (let x = 190; x < 770; x += 24) { const gr = g.createLinearGradient(x, 0, x + 24, 0); gr.addColorStop(0, 'rgba(0,0,0,.5)'); gr.addColorStop(.5, 'rgba(255,255,255,.08)'); gr.addColorStop(1, 'rgba(0,0,0,.5)'); g.fillStyle = gr; g.fillRect(x, 30, 24, 320); }
        g.fillStyle = '#c9a43a'; g.fillRect(190, 30, 580, 10); g.fillStyle = '#ecb'; g.font = 'bold 20px monospace'; g.textAlign = 'center'; g.fillText('★ RINCÓN DE PREMIOS ★', 480, 24);
        checker(g, 0, W, 350, H, '#2a2038', '#181224'); break;
      }
      case '2A': case '4A': {
        g.fillStyle = '#1a1e22'; g.fillRect(0, 0, W, H);
        g.fillStyle = '#2f353b'; g.beginPath(); g.moveTo(0, 0); g.lineTo(330, 170); g.lineTo(330, 390); g.lineTo(0, H); g.fill();
        g.beginPath(); g.moveTo(W, 0); g.lineTo(630, 170); g.lineTo(630, 390); g.lineTo(W, H); g.fill();
        g.fillStyle = '#23282d'; g.beginPath(); g.moveTo(0, 0); g.lineTo(W, 0); g.lineTo(630, 170); g.lineTo(330, 170); g.fill();
        g.fillStyle = '#1c1f23'; g.beginPath(); g.moveTo(0, H); g.lineTo(W, H); g.lineTo(630, 390); g.lineTo(330, 390); g.fill();
        for (let i = 0; i < 7; i++) { const t = i / 7, y = 390 + (H - 390) * t * t; line(g, 330 - 330 * t * t, y, 630 + 330 * t * t, y, 'rgba(255,255,255,.04)', 2); }
        g.fillStyle = '#0c0e10'; g.fillRect(330, 170, 300, 220);
        g.save(); g.transform(.35, .14, 0, 1, 40, 100); kidDrawing(g, 60, 100, id === '2A'); g.restore();
        g.save(); g.transform(.35, -.14, 0, 1, 860, 140); kidDrawing(g, 0, 90, id === '4A'); g.restore();
        if (id === '4A') { g.fillStyle = '#2c8'; g.fillRect(440, 190, 80, 26); g.fillStyle = '#041'; g.font = 'bold 14px monospace'; g.textAlign = 'center'; g.fillText('SALIDA', 480, 208); const gr = g.createRadialGradient(480, 203, 5, 480, 203, 120); gr.addColorStop(0, 'rgba(40,220,130,.25)'); gr.addColorStop(1, 'rgba(40,220,130,0)'); g.fillStyle = gr; g.fillRect(340, 100, 280, 200); }
        else { g.fillStyle = '#3a2a1c'; g.fillRect(430, 230, 100, 160); g.fillStyle = '#ecb'; g.font = '12px monospace'; g.textAlign = 'center'; g.fillText('ALMACÉN', 480, 250); }
        garland(g, 12, 20, 12); break;
      }
      case '2B': case '4B': {
        g.fillStyle = '#2d3238'; g.fillRect(0, 0, W, 380); stains(g, 4);
        g.fillStyle = '#3a2a1c'; g.fillRect(0, 300, W, 80);
        const left = id === '2B', dx = left ? 640 : 100;
        g.fillStyle = '#07080a'; g.fillRect(dx, 70, 220, 310); g.strokeStyle = '#555'; g.lineWidth = 8; g.strokeRect(dx, 70, 220, 310);
        for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#d8b020' : '#222'; g.fillRect(dx - 8 + i * 30, 62, 15, 8); }
        g.fillStyle = '#9ab'; g.font = '13px monospace'; g.textAlign = 'center'; g.fillText(left ? '→ OFICINA' : 'OFICINA ←', dx + 110, 52);
        if (!left) { g.fillStyle = '#2a3a2a'; g.fillRect(560, 120, 160, 180); g.fillStyle = '#e8c64a'; g.font = 'bold 18px monospace'; g.fillText('¡FIESTAS!', 640, 160); kidDrawing(g, 590, 200, 1); g.fillStyle = '#444'; g.fillRect(820, 300, 50, 80); }
        else { kidDrawing(g, 470, 120, 0); g.fillStyle = '#444'; g.fillRect(100, 300, 50, 80); }
        checker(g, 0, W, 380, H, '#2f2f36', '#1b1b21'); break;
      }
      case '3': {
        g.fillStyle = '#25221e'; g.fillRect(0, 0, W, H); stains(g, 6);
        for (let i = 0; i < 4; i++) { const x = 50 + i * 225; g.fillStyle = '#3a3228'; g.fillRect(x, 70, 190, 280); for (let r = 0; r < 3; r++) { g.fillStyle = '#1e1912'; g.fillRect(x, 150 + r * 66, 190, 6); }
          for (let b = 0; b < 3; b++) { g.fillStyle = '#5a4a38'; g.fillRect(x + 12 + b * 58, 92 + (b % 2) * 6, 46, 50); g.fillStyle = '#463826'; g.fillRect(x + 12 + b * 58, 92 + (b % 2) * 6, 46, 8); } }
        // trajes vacíos colgados
        for (let i = 0; i < 4; i++) { const x = 120 + i * 225; ell(g, x, 180, 20, 20, '#5c6270', 2); g.fillStyle = '#4c5260'; rr(g, x - 22, 198, 44, 76, 8); g.fill(); ell(g, x - 7, 176, 3, 5, '#000'); ell(g, x + 7, 176, 3, 5, '#000'); }
        checker(g, 0, W, 350, H, '#2a2824', '#191714'); break;
      }
      case '5': {
        g.fillStyle = '#486068'; g.fillRect(0, 0, W, 370);
        for (let x = 0; x < W; x += 40) line(g, x, 0, x, 370, 'rgba(0,0,0,.25)', 1); for (let y = 0; y < 370; y += 40) line(g, 0, y, W, y, 'rgba(0,0,0,.25)', 1);
        for (let i = 0; i < 3; i++) { const x = 60 + i * 140; g.fillStyle = '#2f464f'; g.fillRect(x, 80, 120, 290); g.fillStyle = '#243840'; g.fillRect(x + 8, 88, 104, 270); g.fillStyle = '#111'; g.fillRect(x + 50, 230, 20, 8); }
        g.fillStyle = '#5a7078'; g.fillRect(520, 170, 380, 14); for (let i = 0; i < 2; i++) { g.fillStyle = '#bcd'; g.fillRect(560 + i * 170, 184, 100, 30); }
        for (let i = 0; i < 2; i++) { g.fillStyle = '#8ab'; g.fillRect(556 + i * 170, 60, 108, 100); g.fillStyle = '#1a2a30'; g.fillRect(562 + i * 170, 66, 96, 88); }
        checker(g, 0, W, 370, H, '#8aa', '#567'); break;
      }
      default: g.fillStyle = '#05080a'; g.fillRect(0, 0, W, H);
    }
    return cn;
  }

  /* ---------- Oficina estática ---------- */
  function buildOffice(night) {
    const cn = mk(W, H), g = cn.getContext('2d');
    g.fillStyle = '#2b2230'; g.fillRect(0, 0, W, H);
    for (let x = 0; x < W; x += 28) { g.fillStyle = (x / 28) % 2 ? 'rgba(255,255,255,.035)' : 'rgba(0,0,0,.1)'; g.fillRect(x, 0, 28, 380); }
    stains(g, 8);
    g.fillStyle = '#2a1e1a'; g.fillRect(0, 0, W, 44); g.fillStyle = '#4a3a30'; g.fillRect(0, 44, W, 6);
    g.fillStyle = '#d8d8c0'; g.fillRect(380, 18, 200, 14); g.fillStyle = '#9a9a88'; g.fillRect(380, 32, 200, 4);
    garland(g, 70, 26, 10); balloons(g, 40, 300); balloons(g, 925, 310);
    g.fillStyle = '#3a2a24'; g.fillRect(0, 330, W, 150); g.fillStyle = '#4e3a30'; g.fillRect(0, 326, W, 8);
    for (let x = 0; x < W; x += 80) { g.fillStyle = 'rgba(0,0,0,.28)'; g.fillRect(x + 4, 340, 72, 130); }
    checker(g, 0, W, 470, H, '#2c2a30', '#1a191d');
    // cartelería de los 90
    frame(g, 270, 105, 92, 118, '#caa84a'); g.fillStyle = '#6a3a1a'; g.font = 'bold 11px monospace'; g.textAlign = 'center'; g.fillText('KIKO RUBIO', 316, 128); ell(g, 316, 160, 24, 22, '#e8c64a'); ell(g, 304, 150, 9, 22, '#e8c64a'); ell(g, 328, 150, 9, 22, '#e8c64a'); g.fillStyle = '#000'; ell(g, 308, 160, 3, 4, '#000'); ell(g, 324, 160, 3, 4, '#000'); g.fillStyle = '#6a3a1a'; g.font = '9px monospace'; g.fillText('¡TOCA EN TU FIESTA!', 316, 210);
    frame(g, 390, 100, 180, 120, '#d9d0b0'); g.fillStyle = '#222'; g.font = '12px monospace'; g.fillText('EMPLEADO DEL MES', 480, 124); g.font = '11px monospace'; g.fillText('(???)', 480, 200);
    frame(g, 590, 112, 70, 56, '#e8e0c8'); kidDrawing(g, 590, 112, 1);
    if (night >= 5) { g.strokeStyle = '#a22'; g.lineWidth = 2; g.beginPath(); g.arc(625, 140, 9, 0, 7); g.moveTo(625, 149); g.lineTo(625, 168); g.moveTo(612, 158); g.lineTo(638, 158); g.stroke(); }
    frame(g, 700, 105, 70, 90, '#2a3a2a'); g.fillStyle = '#e8c64a'; g.font = '9px monospace'; g.fillText('TURNO', 735, 125); g.fillText('12 - 6', 735, 140); g.fillStyle = '#ecb'; g.fillText('NO ABRIR', 735, 165); g.fillText('A NADIE', 735, 178);
    // marcos de puertas con franjas de peligro
    for (const x of [65, 725]) { g.strokeStyle = '#4a4050'; g.lineWidth = 10; g.strokeRect(x, 125, 170, 350); for (let i = 0; i < 9; i++) { g.fillStyle = i % 2 ? '#d8b020' : '#222'; g.fillRect(x - 5 + i * 20, 116, 10, 8); } }
    // escritorio
    g.fillStyle = '#3a2a1e'; g.fillRect(260, 360, 440, 120); g.fillStyle = '#4b3727'; g.fillRect(250, 350, 460, 18); g.fillStyle = 'rgba(0,0,0,.3)'; g.fillRect(260, 380, 440, 100);
    g.fillStyle = '#111'; g.fillRect(420, 280, 120, 80); g.fillStyle = '#222'; g.fillRect(465, 358, 30, 8);
    g.fillStyle = '#d8d0b8'; g.fillRect(560, 344, 40, 6); g.fillRect(566, 338, 40, 6);
    g.fillStyle = '#ddd'; g.fillRect(610, 334, 22, 18); g.fillStyle = '#6a3a1a'; g.fillRect(612, 336, 18, 6);
    g.fillStyle = '#222'; g.fillRect(660, 328, 36, 22); g.fillStyle = '#444'; g.fillRect(664, 322, 28, 8);
    return cn;
  }
  function buildMasks() {
    vigC = mk(W, H); let g = vigC.getContext('2d'); let gr = g.createRadialGradient(W / 2, H / 2, 190, W / 2, H / 2, 620); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,.72)'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
    lampC = mk(W, H); g = lampC.getContext('2d'); gr = g.createRadialGradient(480, 150, 40, 480, 250, 560); gr.addColorStop(0, 'rgba(2,2,10,.22)'); gr.addColorStop(.45, 'rgba(2,2,10,.7)'); gr.addColorStop(1, 'rgba(2,2,10,.96)'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
  }
  function init() {
    for (let i = 0; i < 4; i++) { const cn = mk(256, 256), g = cn.getContext('2d'), d = g.createImageData(256, 256); for (let p = 0; p < d.data.length; p += 4) { const v = Math.random() * 255 | 0; d.data[p] = d.data[p + 1] = d.data[p + 2] = v; d.data[p + 3] = Math.random() * 255 | 0; } g.putImageData(d, 0, 0); noiseTiles.push(cn); }
    const sc = mk(4, 4), sg = sc.getContext('2d'); sg.fillStyle = 'rgba(0,0,0,.35)'; sg.fillRect(0, 0, 4, 1); scanPat = sc;
    buildMasks();
    dust = Array.from({ length: 34 }, () => ({ x: rnd(0, W), y: rnd(60, 460), vx: rnd(-6, 6), vy: rnd(-4, 3), r: rnd(.6, 1.8), a: rnd(.1, .4) }));
  }

  /* ---------- Efectos de pantalla ---------- */
  function noiseFx(c, a) { if (a <= 0) return; c.save(); c.globalAlpha = Math.min(1, a); for (let x = -rnd(0, 256); x < W; x += 256) for (let y = -rnd(0, 256); y < H; y += 256) c.drawImage(noiseTiles[ri(0, 3)], x, y); c.restore(); }
  function scan(c, a = 1) { c.save(); c.globalAlpha = a; c.fillStyle = c.createPattern(scanPat, 'repeat'); c.fillRect(0, 0, W, H); c.restore(); }
  function vignette(c, k = 1) { c.save(); c.globalAlpha = Math.min(1, k); c.drawImage(vigC, 0, 0); c.restore(); }
  function bar(c, t, a) { const y = (t * 90) % (H + 160) - 80; const g = c.createLinearGradient(0, y, 0, y + 80); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(.5, `rgba(255,255,255,${a})`); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, y, W, 80); }
  // desplaza tiras horizontales de lo ya dibujado (distorsión). k = relación píxeles reales / lógicos.
  function slices(c, cvs, k, n, amp) {
    for (let i = 0; i < n; i++) { const y = rnd(0, H - 30), h = rnd(4, 30), dx = rnd(-amp, amp); try { c.drawImage(cvs, 0, y * k, cvs.width, h * k, dx, y, W, h); } catch (e) { return; } }
  }

  /* ---------- Oficina ---------- */
  function drawHall(c, side, who, lit, closed, S, t) {
    const x = side < 0 ? 70 : 730, w = 160;
    c.fillStyle = lit ? '#6f6038' : '#040406'; c.fillRect(x, 130, w, 340);
    if (lit) {
      const g = c.createLinearGradient(x, 0, x + w, 0); g.addColorStop(side < 0 ? 0 : 1, 'rgba(255,232,160,.35)'); g.addColorStop(side < 0 ? 1 : 0, 'rgba(0,0,0,.5)'); c.fillStyle = g; c.fillRect(x, 130, w, 340);
      line(c, x, 130, x + w / 2 - side * 20, 250, 'rgba(0,0,0,.3)', 2); line(c, x + w, 130, x + w / 2 - side * 20, 250, 'rgba(0,0,0,.3)', 2);
      c.fillStyle = 'rgba(0,0,0,.35)'; c.fillRect(x, 400, w, 70);
      c.fillStyle = 'rgba(255,255,255,.1)'; for (let i = 0; i < 5; i++) c.fillRect(x + 12 + i * 30, 300 + i * 6, 10, 2);
    }
    if (who && lit && !closed) {
      c.save(); c.beginPath(); c.rect(x, 130, w, 340); c.clip();
      const pose = { rubio: { lean: side * -.06, arms: .25, look: -side }, churri: { lean: .05, arms: .12 }, kikon: { arms: .08 }, pelus: { arms: .3 } }[who] || {};
      beast(c, who, x + w / 2, 255 + Math.sin(t * 2) * 3, .95, Object.assign({ body: true, mouth: .1 }, pose));
      c.restore();
    }
    if (S.ev.flash && S.ev.flash.side === side && lit && !closed) beast(c, S.ev.flash.k, x + w / 2, 255, .95, { body: true, mouth: 1, glow: true, alpha: .9 });
  }
  function drawDoor(c, side, amt) {
    if (amt < .02) return;
    const x = side < 0 ? 70 : 730, w = 160, h = 340 * amt;
    const g = c.createLinearGradient(x, 0, x + w, 0); g.addColorStop(0, '#4a4f58'); g.addColorStop(.5, '#3b3f46'); g.addColorStop(1, '#2d3036');
    c.fillStyle = g; c.fillRect(x, 130, w, h); c.fillStyle = '#23262b'; for (let y = 140; y < 130 + h; y += 22) c.fillRect(x, y, w, 4);
    c.fillStyle = '#6a2020'; c.fillRect(x, 130 + h - 8, w, 8); c.fillStyle = '#888'; for (let y = 150; y < 130 + h - 10; y += 60) { ell(c, x + 12, y, 3, 3, '#999'); ell(c, x + w - 12, y, 3, 3, '#999'); }
  }
  function drawOffice(c, S, t) {
    if (officeNight !== S.night) { officeC = buildOffice(S.night); officeNight = S.night; }
    c.save(); c.translate(Math.sin(t * .6) * 2, Math.cos(t * .45) * 1.5);
    c.drawImage(officeC, 0, 0);
    const litL = S.lightL && !S.ev.blip && (!S.flicker || ((t * 10) | 0) % 2 === 0), litR = S.lightR && !S.ev.blip && (!S.flicker || ((t * 10) | 0) % 2 === 0);
    drawHall(c, -1, S.en.rubio.loc === 'DOORL' ? 'rubio' : null, litL, S.doorL, S, t);
    drawHall(c, 1, S.en.churri.loc === 'DOORR' ? 'churri' : S.en.kikon.loc === 'DOORR' ? 'kikon' : null, litR, S.doorR, S, t);
    drawDoor(c, -1, S.doorAnimL); drawDoor(c, 1, S.doorAnimR);
    // póster dinámico
    c.fillStyle = S.ev.posterFlash > 0 ? '#a00' : '#222'; c.textAlign = 'center';
    const pm = S.ev.posterFlash > 0 ? 'KIKÍN' : ['KIKE', 'KIKE', 'KIKE?', 'KIKÍN', 'K1K1N', 'KIKÍN'][clamp(S.night - 1, 0, 5)];
    c.font = 'bold 24px monospace'; c.fillText(S.custom ? 'KIKE' : pm, 480, 164);
    // monitor con señal
    c.fillStyle = S.ev.blip || S.blackout ? '#010' : '#0a3a2a'; c.fillRect(428, 288, 104, 60);
    if (!S.blackout && !S.ev.blip) { c.fillStyle = 'rgba(120,255,200,.35)'; for (let i = 0; i < 5; i++) c.fillRect(436, 296 + i * 10, 20 + ((t * 20 + i * 17) % 70), 3); c.fillStyle = '#9fe'; c.font = '10px monospace'; c.fillText('KIKECAM', 480, 340); const gr = c.createRadialGradient(480, 318, 10, 480, 318, 110); gr.addColorStop(0, 'rgba(80,255,180,.12)'); gr.addColorStop(1, 'rgba(80,255,180,0)'); c.globalCompositeOperation = 'lighter'; c.fillStyle = gr; c.fillRect(380, 240, 200, 160); c.globalCompositeOperation = 'source-over'; }
    // teléfono con luz de llamada
    c.fillStyle = S.callActive && ((t * 3) | 0) % 2 ? '#f33' : '#411'; c.fillRect(664, 332, 6, 4);
    // ventilador
    c.save(); c.translate(320, 322); c.rotate(t * 9); c.fillStyle = '#9a9a9a'; for (let i = 0; i < 3; i++) { c.rotate(2.094); c.fillRect(0, -4, 34, 8); } c.restore(); ell(c, 320, 322, 5, 5, '#555');
    if (S.en.otro.inOffice) beast(c, 'otro', 610, 300, 1, { body: true, arms: .1, look: -1 });
    // iluminación: lámpara del techo con parpadeos + bajón de energía
    let dark = S.blackout ? .96 : .55 + Math.sin(t * 2.1) * .03;
    if (S.power < 15 && !S.blackout) dark += Math.random() < .08 ? .25 : 0;
    if (S.ev.blip) dark = .97;
    c.globalAlpha = Math.min(1, dark / .92); c.drawImage(lampC, 0, 0); c.globalAlpha = 1;
    c.fillStyle = `rgba(0,0,8,${Math.max(0, dark - .55) * .6})`; c.fillRect(0, 0, W, H);
    // conos de las luces de las puertas
    c.globalCompositeOperation = 'lighter';
    for (const [lit, x0] of [[litL, 70], [litR, 890]]) if (lit) { const gr = c.createRadialGradient(x0, 300, 20, x0, 300, 260); gr.addColorStop(0, 'rgba(255,220,130,.28)'); gr.addColorStop(1, 'rgba(255,220,130,0)'); c.fillStyle = gr; c.fillRect(0, 0, W, H); }
    c.globalCompositeOperation = 'source-over';
    // polvo
    c.fillStyle = '#fff'; for (const d of dust) { c.globalAlpha = d.a * (S.blackout ? .3 : 1); c.beginPath(); c.arc(d.x, d.y, d.r, 0, 7); c.fill(); } c.globalAlpha = 1;
    // apagón: Don Kikón y la cajita de música
    if (S.blackout) {
      if (S.bo.phase === 1) { const on = S.flicker || (Math.floor(t * 3) % 3 !== 0); if (on) beast(c, 'kikon', 150, 270, 1.05, { dark: true }); }
      if (S.bo.phase === 2) beast(c, 'kikon', 480, 270, 1.8, { body: true, glow: true });
    }
    c.restore();
    for (const d of dust) { d.x += d.vx * .016; d.y += d.vy * .016; if (d.x < 0) d.x = W; if (d.x > W) d.x = 0; if (d.y < 50) d.y = 460; if (d.y > 470) d.y = 60; }
  }

  /* ---------- Cámaras ---------- */
  function poseFor(k, id, t, slot) {
    const sway = Math.sin(t * 2 + slot) * .03;
    switch (id) {
      case '1A': return { x: 300 + slot * 180, y: 232, s: k === 'kikon' ? 1 : .88, o: { body: true, arms: .15 + Math.sin(t * 3 + slot) * .05, look: Math.sin(t) } };
      case '1B': return { x: 250 + slot * 210, y: 255, s: .72, o: { body: true, lean: .12 + sway, look: -1 } };
      case '2A': case '4A': return { x: 480 + Math.sin(t * 1.4) * 4, y: 262, s: .46, o: { body: true, lean: sway * 2 } };
      case '2B': return { x: 570, y: 235, s: 1.0, o: { body: true, lean: .06, arms: .2, look: 1, mouth: Math.random() < .03 ? .4 : 0 } };
      case '4B': return { x: 360, y: 235, s: 1.0, o: { body: true, lean: -.06, arms: .2, look: -1 } };
      case '3': return { x: 330 + slot * 180, y: 285, s: .8, o: { body: true, lean: .3, arms: .05, look: 1 } };
      case '5': return { x: 250 + slot * 160, y: 240, s: .8, o: { body: true, look: 0 } };
      default: return { x: 400 + slot * 200, y: 235, s: .9, o: { body: true } };
    }
  }
  function drawCam(c, S, t, id) {
    if (id === '6') { c.fillStyle = '#05080a'; c.fillRect(0, 0, W, H); c.fillStyle = '#888'; c.font = 'bold 30px monospace'; c.textAlign = 'center'; c.fillText('SIN SEÑAL DE VÍDEO', 480, 250); c.font = '18px monospace'; c.fillText(S.listen ? '🔊 escuchando...' : 'pulsa «Escuchar cocina»', 480, 290); return; }
    if (!roomC[id]) roomC[id] = buildRoom(id);
    c.drawImage(roomC[id], 0, 0);
    // detalles dinámicos
    if (id === '1A') { c.globalCompositeOperation = 'lighter'; for (const x of [300, 480, 660]) { const g = c.createRadialGradient(x, 80, 5, x, 300, 230); g.addColorStop(0, 'rgba(255,230,160,.22)'); g.addColorStop(1, 'rgba(255,230,160,0)'); c.fillStyle = g; c.beginPath(); c.moveTo(x - 15, 60); c.lineTo(x + 15, 60); c.lineTo(x + 120, 340); c.lineTo(x - 120, 340); c.fill(); } c.globalCompositeOperation = 'source-over'; }
    if (id === '1B') { const sx = 440; ell(c, sx, 60, 16, 16, '#aab'); c.fillStyle = '#fff'; for (let i = 0; i < 6; i++) { const a = t * 2 + i * 1.1; c.globalAlpha = .3 + Math.sin(a * 3) * .3; c.fillRect(sx + Math.cos(a) * 11 - 1, 60 + Math.sin(a) * 11 - 1, 3, 3); } c.globalAlpha = 1; line(c, sx, 0, sx, 44, '#444', 2);
      if (S.t >= 300) { c.fillStyle = '#f0e8d0'; c.fillRect(820, 340, 78, 24); c.fillStyle = '#e8a0b8'; c.fillRect(826, 322, 66, 20); c.fillStyle = '#a33'; c.font = 'bold 11px monospace'; c.textAlign = 'center'; c.fillText('¡FELIZ CUMPLE KIKÍN!', 859, 316); line(c, 840, 322, 840, 308, '#fe6', 3); line(c, 859, 322, 859, 308, '#fe6', 3); line(c, 878, 322, 878, 308, '#fe6', 3); } }
    if (id === '1C') {
      const st = S.en.pelus.stage;
      if (st >= 1 && st < 3) { c.fillStyle = '#2a0a3a'; c.fillRect(350 + (st - 1) * 30, 40, 150, 310); }
      if (st === 1) { ell(c, 425, 190, 11, 11, '#ff2'); ell(c, 459, 192, 11, 11, '#ff2'); }
      if (st === 2) beast(c, 'pelus', 370, 235, .92, { body: true, mouth: .2, arms: .3, look: 1 });
      if (st === 3) { c.fillStyle = '#ecb'; c.font = '16px monospace'; c.textAlign = 'center'; c.fillText('(la cortina está vacía)', 480, 392); }
      if (st === 0 && S.watch['1C'] > 12 && S.night >= 3) { c.fillStyle = '#ddd'; c.fillRect(468, 300, 44, 16); c.fillStyle = '#a22'; c.font = '8px monospace'; c.textAlign = 'center'; c.fillText('BOLSA DE KIKÍN', 490, 311); }
    }
    if (id === '2A' && S.en.pelus.running) beast(c, 'pelus', 480 + Math.sin(t * 40) * 5, 250, .55 + (1 - S.en.pelus.runT / 3.2) * .5, { body: true, mouth: 1, arms: .5, lean: .2 });
    if (id === '2B') { c.fillStyle = '#d9d0b0'; c.fillRect(200, 90, 180, 130); c.fillStyle = S.en.otro.poster ? '#c00' : '#222'; c.font = 'bold 15px monospace'; c.textAlign = 'center'; if (S.en.otro.poster) { c.fillText('¿DÓNDE ESTÁ', 290, 150); c.fillText('KIKÍN?', 290, 175); } else { c.fillText('¡FELIZ', 290, 150); c.fillText('CUMPLE!', 290, 175); } }
    if (id === '3') {
      const lvl = clamp(S.night - 1, 0, 5), sx = 800 - lvl * 85;
      ell(c, sx, 300, 22, 22, '#8a8fa0', 2); c.fillStyle = '#8a8fa0'; c.fillRect(sx - 20, 320, 40, 60); ell(c, sx - 8, 296, 4, 5, '#000'); ell(c, sx + 8, 296, 4, 5, '#000');
      if (S.watch['3'] > 8 && S.night >= 4) { c.fillStyle = '#ddd'; c.fillRect(sx - 18, 340, 36, 14); c.fillStyle = '#a22'; c.font = '7px monospace'; c.textAlign = 'center'; c.fillText('ENRIQUE M.·5', sx, 350); }
    }
    if (id === '5') { c.fillStyle = 'rgba(160,200,220,.18)'; c.fillRect(562, 66, 96, 88); c.fillRect(732, 66, 96, 88); if (S.ev.mirror > 0) { ell(c, 780, 118, 14, 16, 'rgba(200,210,230,.55)'); c.fillStyle = 'rgba(200,210,230,.5)'; c.fillRect(768, 132, 24, 22); ell(c, 775, 114, 2.5, 3.5, '#000'); ell(c, 786, 114, 2.5, 3.5, '#000'); } }
    if (id === '1A' && S.ev.stageShadow > 0) { c.fillStyle = 'rgba(0,0,0,.85)'; rr(c, 560, 130, 70, 190, 16); c.fill(); ell(c, 595, 124, 26, 26, 'rgba(0,0,0,.9)'); ell(c, 585, 122, 4, 6, '#fff'); ell(c, 605, 122, 4, 6, '#fff'); }
    // ocupantes
    const here = ['rubio', 'churri', 'kikon'].filter(w => { const l = S.en[w].loc; return l === id || (l === 'DOORL' && id === '2B') || (l === 'DOORR' && id === '4B'); });
    if (id === '1A') { // al empezar, el trío está en el escenario
      for (const w of here) { const slot = { rubio: 0, churri: 1, kikon: 2 }[w]; const p = poseFor(w, id, t, slot); beast(c, w, 300 + slot * 180, p.y, p.s, p.o); }
    } else here.forEach((w, i) => { const p = poseFor(w, id, t, i); const o = Object.assign({}, p.o); if (w === 'kikon' && id !== '2A' && id !== '4A') { o.dark = true; } beast(c, w, p.x, p.y, p.s, o); });
    if (S.ev.ghost && S.ev.ghost.cam === id) beast(c, S.ev.ghost.k, S.ev.ghost.x, 245, .85, { body: true, alpha: .8, glow: true, mouth: .4 });
    if (id === '5') for (let i = 0; i < 3; i++) { c.fillStyle = 'rgba(20,30,34,.55)'; c.fillRect(60 + i * 140, 80, 120, 290); }
  }
  function camFx(c, S, t, cvs, k, glitch) {
    c.fillStyle = 'rgba(0,30,10,.16)'; c.fillRect(0, 0, W, H);
    const base = (S.camAnim < 1 ? .55 * (1 - S.camAnim) : 0) + glitch * .7;
    if (base > .3 && cvs) slices(c, cvs, k, ri(3, 8), 30 * (base + .3));
    noiseFx(c, .09 * CFG.fx + base * CFG.fx);
    scan(c, .8); bar(c, t, .07 * CFG.fx);
    if (S.camAnim < .5) { c.fillStyle = `rgba(255,255,255,${(.5 - S.camAnim) * .25})`; c.fillRect(0, rnd(0, H), W, rnd(4, 20)); }
    vignette(c, 1);
  }

  /* ---------- Menú animado ---------- */
  function drawMenu(c, t) {
    c.fillStyle = '#07040a'; c.fillRect(0, 0, W, H);
    const g = c.createRadialGradient(480, 280, 60, 480, 280, 560); g.addColorStop(0, '#2a0f18'); g.addColorStop(1, '#050207'); c.fillStyle = g; c.fillRect(0, 0, W, H);
    for (let x = 0; x < W; x += 40) { c.fillStyle = 'rgba(255,255,255,.015)'; c.fillRect(x, 0, 20, H); }
    c.fillStyle = 'rgba(120,20,30,.35)'; c.fillRect(0, 0, 130, H); c.fillRect(W - 130, 0, 130, H);
    const fl = Math.sin(t * 30) > .6 && Math.sin(t * 2.3) > .3 ? .3 : 1; // foco que parpadea
    c.globalCompositeOperation = 'lighter'; const sp = c.createRadialGradient(480, 0, 10, 480, 420, 420); sp.addColorStop(0, `rgba(255,220,150,${.22 * fl})`); sp.addColorStop(1, 'rgba(255,220,150,0)'); c.fillStyle = sp; c.beginPath(); c.moveTo(440, 0); c.lineTo(520, 0); c.lineTo(760, 540); c.lineTo(200, 540); c.fill(); c.globalCompositeOperation = 'source-over';
    checker(c, 0, W, 400, H, '#1a1418', '#0d090d');
    const blink = (n, p) => Math.sin(t * .7 + n * 2.1) > p;
    beast(c, 'rubio', 150 + Math.sin(t * .8) * 6, 300, 1.15, { body: true, dark: blink(1, .1) ? false : true, glow: false, alpha: .85, arms: .1 });
    beast(c, 'kikon', 480, 300, 1.2, { body: true, dark: !blink(2, -.2), alpha: .9 });
    beast(c, 'churri', 810 + Math.sin(t * .6) * 6, 300, 1.15, { body: true, dark: !blink(3, -.4), alpha: .85, arms: .1 });
    c.fillStyle = 'rgba(0,0,0,.55)'; c.fillRect(0, 0, W, H);
    noiseFx(c, .06 * CFG.fx); scan(c, .6); vignette(c, 1);
    if (Math.sin(t * 1.3) > .97) { c.fillStyle = 'rgba(255,255,255,.08)'; c.fillRect(0, rnd(0, H), W, 6); }
  }
  function resetOffice() { officeNight = -1; }
  return { init, beast, drawOffice, drawCam, camFx, drawMenu, noiseFx, scan, vignette, slices, resetOffice, rr, ell, line, checker };
})();
