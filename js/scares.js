'use strict';
/* Jumpscares: cada Kikoso ataca de forma distinta (animación y sonido propios). */
const Scare = (() => {
  const DUR = { rubio: 1.7, churri: 1.9, pelus: 1.9, kikon: 2.7, otro: 2.3 };
  const ease = t => 1 - Math.pow(1 - clamp(t, 0, 1), 3);
  const shake = a => [rnd(-a, a), rnd(-a, a)];
  const conf = [];
  function start(who) {
    A.sfx.scare[who] && A.sfx.scare[who]();
    conf.length = 0;
    if (who === 'churri') for (let i = 0; i < 70; i++) conf.push({ x: rnd(0, W), y: rnd(-300, 0), vy: rnd(300, 700), c: pick(['#e33', '#3c3', '#36f', '#fc3', '#f6a']), r: rnd(0, 6) });
  }
  const dur = who => DUR[who] || 2;
  function flash(c, j, k) { if (CFG.flash && j < .08) { c.fillStyle = `rgba(255,255,255,${(.08 - j) * 12 * k})`; c.fillRect(0, 0, W, H); } }
  function grain(c, cvs, k, n) { for (let i = 0; i < n; i++) { c.fillStyle = `rgba(255,255,255,${Math.random() * .25})`; c.fillRect(Math.random() * W, Math.random() * H, 30, 2); } }

  function draw(c, j, who, cvs, k, dt) {
    const fl = CFG.flash ? 1 : 0;
    switch (who) {
      case 'rubio': { // se lanza desde la izquierda con la guitarra
        c.fillStyle = fl && (j * 14 | 0) % 2 ? '#0a1030' : '#000'; c.fillRect(0, 0, W, H);
        const p = ease(j / .16), x = lerp(-300, 480, p), s = lerp(1.1, 3.1, p);
        const [sx, sy] = j > .16 ? shake(26) : [0, 0];
        c.save(); c.translate(sx, sy); Art.beast(c, 'rubio', x + (j > .16 ? Math.sin(j * 70) * 30 : 0), 330, s, { glow: true, mouth: Math.min(1, j * 8), lean: -.25 + Math.sin(j * 40) * .1 }); c.restore();
        Art.slices(c, cvs, k, 5, 40); grain(c, cvs, k, 200); flash(c, j, 1); break;
      }
      case 'churri': { // sale botando desde abajo, con confeti
        c.fillStyle = fl && (j * 10 | 0) % 2 ? '#5a1030' : '#12000a'; c.fillRect(0, 0, W, H);
        const p = ease(j / .3), y = lerp(H + 380, 330, p) + Math.sin(j * 30) * 18, s = lerp(1.2, 2.9, p) + Math.sin(j * 24) * .12;
        c.save(); c.translate(480, y); c.rotate(Math.sin(j * 20) * .12); c.translate(-480, -y); Art.beast(c, 'churri', 480, y, s, { glow: true, mouth: 1 }); c.restore();
        for (const q of conf) { q.y += q.vy * dt; q.r += dt * 8; c.save(); c.translate(q.x, q.y); c.rotate(q.r); c.fillStyle = q.c; c.fillRect(-5, -3, 10, 6); c.restore(); }
        c.fillStyle = (j * 12 | 0) % 2 ? '#fff' : '#f33'; c.font = 'bold 48px monospace'; c.textAlign = 'center'; c.fillText('¡A COMER, KIKÍN!', 480 + rnd(-6, 6), 510);
        grain(c, cvs, k, 120); flash(c, j, .8); break;
      }
      case 'pelus': { // primero pasa corriendo en sombra, luego salta a cámara
        c.fillStyle = '#000'; c.fillRect(0, 0, W, H);
        if (j < .75) {
          const lap = (j / .25) % 1, x = lerp(-150, 1100, lap);
          c.save(); c.globalAlpha = .9; Art.beast(c, 'pelus', x, 300 + Math.sin(j * 80) * 10, .8, { body: true, mouth: 1, arms: .7, lean: .25, dark: false, glow: true, flip: false }); c.restore();
          c.fillStyle = 'rgba(0,0,0,.7)'; c.fillRect(0, 0, W, H); c.fillStyle = '#fff'; for (let i = 0; i < 20; i++) c.fillRect(Math.random() * W, 290 + Math.random() * 40, 40, 2);
        } else {
          const jj = j - .75, s = 2.5 + Math.sin(jj * 50) * .15, [sx, sy] = shake(30);
          c.fillStyle = fl && (jj * 16 | 0) % 2 ? '#2a1000' : '#000'; c.fillRect(0, 0, W, H);
          c.save(); c.translate(sx, sy); Art.beast(c, 'pelus', 480, 320, s, { glow: true, mouth: 1, lean: Math.sin(jj * 60) * .1 }); c.restore();
          Art.slices(c, cvs, k, 6, 50); grain(c, cvs, k, 220); if (jj < .06) flash(c, jj, 1);
        }
        break;
      }
      case 'kikon': { // lento: ojos en la oscuridad y de golpe la cara
        c.fillStyle = '#000'; c.fillRect(0, 0, W, H);
        if (j < 1.0) {
          const a = ease(j / .8); c.globalAlpha = a; Art.beast(c, 'kikon', 480, 290, 1 + j * .6, { dark: true }); c.globalAlpha = 1;
          c.fillStyle = `rgba(255,255,255,${.03 + Math.sin(j * 20) * .02})`; c.fillRect(0, 0, W, H);
        } else {
          const jj = j - 1.0, s = 2.6 + jj * .6, [sx, sy] = shake(jj < .4 ? 30 : 10);
          const g = c.createRadialGradient(480, 270, 50, 480, 270, 600); g.addColorStop(0, 'rgba(150,0,0,.55)'); g.addColorStop(1, 'rgba(0,0,0,1)'); c.fillStyle = g; c.fillRect(0, 0, W, H);
          c.save(); c.translate(sx, sy); Art.beast(c, 'kikon', 480, 380, s, { glow: true, mouth: 1 }); c.restore();
          grain(c, cvs, k, 90); if (jj < .07) flash(c, jj, 1);
        }
        Art.vignette(c, 1); break;
      }
      case 'otro': { // la imagen se corrompe, aparece un "error" y todo se cierra
        const t = j;
        if (t < 1.3) {
          const inv = fl && (t * 22 | 0) % 3 === 0;
          c.fillStyle = inv ? '#fff' : '#111'; c.fillRect(0, 0, W, H);
          if (Math.random() < .7) { c.save(); if (inv) c.filter = 'invert(1)'; Art.beast(c, 'otro', 480 + rnd(-60, 60), 320, 2.4 + Math.random() * .8, { glow: true, mouth: 1 }); c.restore(); }
          Art.slices(c, cvs, k, 10, 120); grain(c, cvs, k, 300);
          for (let i = 0; i < 4; i++) { c.fillStyle = `rgba(${Math.random() * 255 | 0},0,${Math.random() * 255 | 0},.25)`; c.fillRect(0, rnd(0, H), W, rnd(10, 60)); }
        } else if (t < 1.9) {
          c.fillStyle = '#008080'; c.fillRect(0, 0, W, H);
          c.fillStyle = '#c0c0c0'; c.fillRect(260, 190, 440, 150); c.fillStyle = '#000080'; c.fillRect(260, 190, 440, 22);
          c.fillStyle = '#fff'; c.font = 'bold 14px monospace'; c.textAlign = 'left'; c.fillText(' Five Nights con los Kikosos', 266, 206);
          c.fillStyle = '#000'; c.font = '14px monospace'; c.fillText('El programa ha dejado de responder.', 290, 250); c.fillText('KIKÍN KIKÍN KIKÍN KIKÍN KIKÍN', 290, 276);
          c.fillStyle = '#ddd'; c.fillRect(440, 296, 80, 26); c.strokeStyle = '#000'; c.strokeRect(440, 296, 80, 26); c.fillStyle = '#000'; c.fillText('Aceptar', 456, 314);
        } else { c.fillStyle = '#000'; c.fillRect(0, 0, W, H); if (t < 2.1) Art.beast(c, 'otro', 480, 300, 1.4, { dark: true }); }
        break;
      }
    }
  }
  /* Capa 2D encima del susto en 3D: confeti y texto de La Churri, el falso error del Otro Kike y el corte a negro */
  function overlay(c, j, who, dt) {
    c.clearRect(0, 0, W, H);
    if (who === 'churri') {
      for (const q of conf) { q.y += q.vy * dt; q.r += dt * 8; c.save(); c.translate(q.x, q.y); c.rotate(q.r); c.fillStyle = q.c; c.fillRect(-5, -3, 10, 6); c.restore(); }
      if (j > .25) { c.fillStyle = (j * 12 | 0) % 2 ? '#fff' : '#f33'; c.font = 'bold 48px monospace'; c.textAlign = 'center'; c.fillText('¡A COMER, KIKÍN!', 480 + rnd(-6, 6), 510); }
    } else if (who === 'otro') {
      if (j >= 1.3 && j < 1.9) {
        c.fillStyle = '#008080'; c.fillRect(0, 0, W, H); c.fillStyle = '#c0c0c0'; c.fillRect(260, 190, 440, 150); c.fillStyle = '#000080'; c.fillRect(260, 190, 440, 22);
        c.fillStyle = '#fff'; c.font = 'bold 14px monospace'; c.textAlign = 'left'; c.fillText(' Five Nights con los Kikosos', 266, 206);
        c.fillStyle = '#000'; c.font = '14px monospace'; c.fillText('El programa ha dejado de responder.', 290, 250); c.fillText('KIKÍN KIKÍN KIKÍN KIKÍN KIKÍN', 290, 276);
        c.fillStyle = '#ddd'; c.fillRect(440, 296, 80, 26); c.strokeStyle = '#000'; c.strokeRect(440, 296, 80, 26); c.fillStyle = '#000'; c.fillText('Aceptar', 456, 314);
      } else if (j >= 1.9) { c.fillStyle = '#000'; c.fillRect(0, 0, W, H); if (j < 2.1) Art.beast(c, 'otro', 480, 300, 1.4, { dark: true }); }
    }
  }
  return { start, draw, dur, overlay };
})();
