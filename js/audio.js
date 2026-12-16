'use strict';
/* Motor de audio procedural (WebAudio). Todo se genera por código: sin archivos de sonido,
   salvo las voces de las llamadas (audio/callN.mp3). */
const A = (() => {
  let ac = null, master, comp, bus = {}, noiseBuf, drone = null, bed = null, duckUntil = 0, room = null, roomT = 3;
  const ROOM = { // [frecuencia filtro, volumen] del colchón de ruido de cada cámara
    '1A': [260, .05], '1B': [150, .06], '1C': [420, .035], '2A': [900, .05], '2B': [1800, .02],
    '3': [220, .05], '4A': [800, .05], '4B': [1800, .02], '5': [3000, .02], '6': [500, .05],
  };

  function init() {
    if (!ac) {
      ac = new (window.AudioContext || window.webkitAudioContext)();
      comp = ac.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 6;
      master = ac.createGain(); master.connect(comp); comp.connect(ac.destination);
      for (const n of ['sfx', 'amb']) { bus[n] = ac.createGain(); bus[n].connect(master); }
      const n = ac.sampleRate * 2; noiseBuf = ac.createBuffer(1, n, ac.sampleRate);
      const d = noiseBuf.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
      apply();
    }
    if (ac.state === 'suspended') ac.resume();
  }
  function apply() {
    if (!ac) return;
    master.gain.value = CFG.master; bus.sfx.gain.value = CFG.sfx;
    bus.amb.gain.value = ac.currentTime < duckUntil ? 0.02 : CFG.amb;
  }
  const out = (pan = 0, b = 'sfx') => {
    if (!ac.createStereoPanner || !pan) return bus[b];
    const p = ac.createStereoPanner(); p.pan.value = clamp(pan, -1, 1); p.connect(bus[b]); return p;
  };
  function tone(f, d, type = 'sine', vol = .2, pan = 0, slide = 0, delay = 0, b = 'sfx') {
    if (!ac) return;
    const t = ac.currentTime + delay, o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, f + slide), t + d);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + Math.min(.02, d / 4)); g.gain.exponentialRampToValueAtTime(.0001, t + d);
    o.connect(g); g.connect(out(pan, b)); o.start(t); o.stop(t + d + .05);
  }
  function noise(d, vol = .3, freq = 1000, pan = 0, type = 'lowpass', delay = 0, q = 1, b = 'sfx', sweep = 0) {
    if (!ac) return;
    const t = ac.currentTime + delay, s = ac.createBufferSource(); s.buffer = noiseBuf;
    const f = ac.createBiquadFilter(); f.type = type; f.frequency.setValueAtTime(freq, t); f.Q.value = q;
    if (sweep) f.frequency.exponentialRampToValueAtTime(Math.max(40, freq + sweep), t + d);
    const g = ac.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + d);
    s.connect(f); f.connect(g); g.connect(out(pan, b)); s.start(t, Math.random() * 1.5, d);
  }
  // voz sintética: oscilador a través de formantes (risas, tarareos, susurros)
  function vowel(f0, F, d, vol = .15, pan = 0, delay = 0, vib = 0, slide = 0, type = 'sawtooth') {
    if (!ac) return;
    const t = ac.currentTime + delay, o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, t);
    if (slide) o.frequency.linearRampToValueAtTime(f0 + slide, t + d);
    if (vib) { const l = ac.createOscillator(), lg = ac.createGain(); l.frequency.value = 6; lg.gain.value = vib; l.connect(lg); lg.connect(o.frequency); l.start(t); l.stop(t + d + .1); }
    g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(vol, t + d * .2); g.gain.exponentialRampToValueAtTime(.0001, t + d);
    const dest = out(pan);
    for (const fr of F) { const f = ac.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = fr; f.Q.value = 7; o.connect(f); f.connect(g); }
    g.connect(dest); o.start(t); o.stop(t + d + .1);
  }

  /* ---------- Efectos ---------- */
  const sfx = {
    click: () => tone(900, .04, 'square', .07),
    uiHover: () => tone(500, .03, 'sine', .04),
    uiOk: () => { tone(440, .08, 'triangle', .1); tone(660, .12, 'triangle', .1, 0, 0, .07); },
    door: pan => { noise(.28, .55, 380, pan); tone(55, .32, 'square', .22, pan, -20); noise(.1, .3, 3000, pan, 'highpass', .02); },
    bang: pan => { noise(.45, .9, 260, pan); tone(45, .45, 'sawtooth', .45, pan, -20); noise(.3, .4, 1800, pan, 'bandpass', 0, 3); },
    cam: () => { noise(.18, .22, 3000, 0, 'highpass'); tone(150, .12, 'square', .08); tone(2400, .05, 'square', .03, 0, 0, .1); },
    camSwitch: () => { noise(.22, .3, 2500, 0, 'bandpass', 0, 1, 'sfx', 3000); tone(1800, .06, 'square', .04); },
    staticBurst: v => noise(.35, v || .35, 4000, 0, 'highpass'),
    power: () => { tone(120, 1.2, 'sawtooth', .25, 0, -90); noise(.8, .35, 600); },
    chime: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, 1.6, 'sine', .2, 0, 0, i * .38)),
    heart: v => { tone(55, .14, 'sine', v, 0, -15); tone(48, .16, 'sine', v * .8, 0, -12, .16); },
    // pasos propios de cada Kikoso (direccionales)
    step: {
      rubio: p => { for (let i = 0; i < 3; i++) { noise(.06, .22, 1400, p, 'bandpass', i * .2, 2); tone(170, .08, 'sine', .22, p, -40, i * .2); } },
      churri: p => { for (let i = 0; i < 2; i++) { tone(85, .2, 'sine', .45, p, -30, i * .42); noise(.1, .25, 260, p, 'lowpass', i * .42); } tone(1000, .14, 'sine', .05, p, -300, .2); },
      pelus: p => { for (let i = 0; i < 9; i++) tone(520 + (i % 3) * 140, .035, 'square', .06, p, 0, i * .07); },
      kikon: p => { for (let i = 0; i < 2; i++) { tone(50, .4, 'sine', .55, p, -10, i * .75); noise(.25, .25, 180, p, 'lowpass', i * .75); } },
      otro: p => { noise(.5, .15, 5000, p, 'highpass'); tone(30, .4, 'square', .1, p); },
    },
    // firmas sonoras
    guitar: p => { [196, 233, 277].forEach((f, i) => tone(f * (1 + i * .02), .9, 'sawtooth', .07, p, -6, i * .04)); noise(.05, .12, 3000, p, 'highpass'); },
    blender: p => { noise(.7, .2, 1800, p, 'bandpass', 0, 2); tone(140, .6, 'sawtooth', .06, p); tone(280, .6, 'sawtooth', .03, p); },
    breath: p => { noise(.7, .18, 700, p, 'bandpass', 0, 2); noise(.7, .15, 700, p, 'bandpass', .9, 2); },
    hum: p => vowel(190, [420, 1000], 1.3, .1, p, 0, 5),
    laugh: p => { for (let i = 0; i < 4; i++) vowel(88 - i * 5, [450, 850], .2, .22, p, i * .3, 3); },
    childLaugh: p => { for (let i = 0; i < 5; i++) vowel(330 + rnd(-20, 40), [800, 2400], .09, .1, p, i * .14, 8); },
    whisper: p => { noise(.5, .35, 1600, p, 'bandpass', 0, 5); noise(.5, .35, 2300, p, 'bandpass', .5, 5); vowel(130, [600, 1800], .3, .03, p, .05); },
    jingle: p => { [262, 262, 294, 262, 349, 330].forEach((f, i) => tone(f * (1 + rnd(-.03, .03)), .3, 'square', .05, p, 0, i * .32)); },
    boxNote: (i, p = 0) => tone([262, 262, 294, 262, 349, 330, 262, 262, 294, 262, 392, 349][i % 12], .5, 'triangle', .17, p),
    // ambientales
    pipe: p => { tone(180, .9, 'triangle', .12, p, -30); noise(.4, .25, 500, p, 'bandpass', 0, 6); },
    creak: p => tone(rnd(90, 160), 1.1, 'sawtooth', .05, p, rnd(-60, 80)),
    drip: p => { tone(1500, .06, 'sine', .08, p, -900); tone(1800, .05, 'sine', .04, p, -1200, .12); },
    thud: p => { tone(60, .5, 'sine', .5, p, -20); noise(.3, .3, 200, p); },
    wind: p => noise(1.8, .13, 500, p, 'bandpass', 0, 1.2, 'sfx', 700),
    bell: p => { tone(1900, .9, 'sine', .04, p); tone(2400, .7, 'sine', .03, p, 0, .06); },
    phone: () => { for (let i = 0; i < 6; i++) { tone(1400, .08, 'square', .06, 0, 0, i * .2); tone(1750, .08, 'square', .06, 0, 0, i * .2 + .09); } },
    glitch: () => { for (let i = 0; i < 7; i++) tone(rnd(100, 3000), .04, 'square', .08, rnd(-.8, .8), 0, i * .03); },
    // sustos, uno por personaje
    scare: {
      rubio: () => { sfx.guitar(0); tone(110, 1.2, 'sawtooth', .6, 0, 500); vowel(700, [900, 2000], .9, .35, 0, .02, 20, 600); noise(1, .8, 6000, 0, 'highpass'); },
      churri: () => { noise(1.2, .6, 2200, 0, 'bandpass', 0, 3, 'sfx', 1500); vowel(520, [900, 2500], 1, .4, 0, 0, 25, 500); tone(70, 1, 'sawtooth', .5); sfx.bang(0); },
      pelus: () => { sfx.step.pelus(-.5); tone(200, .5, 'square', .5, 0, -150, .55); noise(.8, .8, 1500, 0, 'bandpass', .55, 1); vowel(120, [300, 800], .9, .5, 0, .55, 12, -40); },
      kikon: () => { sfx.laugh(0); vowel(60, [300, 600], 1.6, .55, 0, 0, 3); tone(40, 1.8, 'sawtooth', .6); noise(1.2, .5, 800, 0, 'lowpass', .4); tone(2200, .8, 'sine', .08, 0, -1800, .3); },
      otro: () => { sfx.glitch(); for (let i = 0; i < 12; i++) tone(rnd(60, 4000), .05, 'square', .2, 0, 0, i * .06); vowel(900, [1500, 3000], .8, .3, 0, .3, 30, -700); noise(.9, .7, 5000, 0, 'highpass'); },
    },
  };

  /* ---------- Ambiente ---------- */
  function startAmbient() {
    if (!ac || drone) return;
    const o1 = ac.createOscillator(), o2 = ac.createOscillator(), g = ac.createGain(), lp = ac.createBiquadFilter();
    o1.type = o2.type = 'sawtooth'; o1.frequency.value = 48; o2.frequency.value = 48.9; lp.frequency.value = 150; g.gain.value = .035;
    const lfo = ac.createOscillator(), lg = ac.createGain(); lfo.frequency.value = .08; lg.gain.value = .015; lfo.connect(lg); lg.connect(g.gain);
    o1.connect(lp); o2.connect(lp); lp.connect(g); g.connect(bus.amb);
    const buzz = ac.createOscillator(), bg = ac.createGain(); buzz.type = 'sine'; buzz.frequency.value = 100; bg.gain.value = .008; buzz.connect(bg); bg.connect(bus.amb);
    const s = ac.createBufferSource(); s.buffer = noiseBuf; s.loop = true;
    const f = ac.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = .8; f.frequency.value = 500; const rg = ac.createGain(); rg.gain.value = 0;
    s.connect(f); f.connect(rg); rg.connect(bus.amb);
    [o1, o2, lfo, buzz, s].forEach(x => x.start());
    drone = { o1, o2, lfo, buzz, g, bg }; bed = { s, f, g: rg };
    duckUntil = 0; apply();
  }
  function stopAmbient() {
    if (drone) { for (const k of ['o1', 'o2', 'lfo', 'buzz']) try { drone[k].stop(); } catch (e) {} drone = null; }
    if (bed) { try { bed.s.stop(); } catch (e) {} bed = null; }
  }
  function setRoom(id) {
    room = id; roomT = rnd(1, 3);
    if (!bed) return;
    const r = id && ROOM[id], t = ac.currentTime;
    bed.g.gain.cancelScheduledValues(t); bed.g.gain.linearRampToValueAtTime(r ? r[1] : 0, t + .3);
    if (r) bed.f.frequency.linearRampToValueAtTime(r[0], t + .2);
  }
  // sonidos aleatorios propios de la sala que se está mirando
  function roomTick(dt, S) {
    if (!ac || !room) return;
    roomT -= dt; if (roomT > 0) return; roomT = rnd(3, 8);
    const p = rnd(-.3, .3);
    switch (room) {
      case '1A': Math.random() < .5 ? [0, 1, 2].forEach(i => tone([262, 330, 392][i], .5, 'triangle', .04, p, 0, i * .5)) : sfx.guitar(p * .3); break;
      case '1B': tone(rnd(700, 1400), .06, 'square', .04, p); tone(rnd(700, 1400), .06, 'square', .04, p, 0, .09); break;
      case '1C': Math.random() < .5 ? sfx.bell(p) : sfx.creak(p); break;
      case '2A': case '4A': sfx.wind(p); break;
      case '3': sfx.creak(p); break;
      case '5': sfx.drip(p); break;
      case '6': Math.random() < .5 ? tone(rnd(300, 700), .1, 'square', .05, p) : sfx.hum(p); break;
      default: tone(60, .6, 'sine', .05, p);
    }
  }
  const duck = sec => { if (!ac) return; duckUntil = ac.currentTime + sec; apply(); setTimeout(apply, sec * 1000 + 50); };
  const pause = () => { if (ac && ac.state === 'running') ac.suspend(); };
  const resume = () => { if (ac && ac.state === 'suspended') ac.resume(); };
  return { init, apply, tone, noise, vowel, sfx, startAmbient, stopAmbient, setRoom, roomTick, duck, pause, resume, get ready() { return !!ac; } };
})();
