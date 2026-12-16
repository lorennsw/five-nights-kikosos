'use strict';
/* ============ FIVE NIGHTS CON LOS KIKOSOS ============
   Motor estilo FNAF: oficina fija, energía limitada, IA por niveles 0-20
   con "oportunidades de movimiento" por tick, audio como información. */

const $ = id => document.getElementById(id);
const cv = $('c'), ctx = cv.getContext('2d');
const W = 960, H = 540;
const rnd = (a, b) => a + Math.random() * (b - a);
const ri = (a, b) => Math.floor(rnd(a, b + 1));
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/* ---------- Datos ---------- */
const SEC_PER_HOUR = 60;
const NIGHT_LEN = SEC_PER_HOUR * 6;
// [Kiko Rubio, La Churri, Pelusón, Don Kikón]; -1 = dormido toda la noche
const AI = [null,
  [0, 0, -1, -1], [3, 1, 1, -1], [5, 4, 3, 1], [7, 7, 5, 3], [10, 10, 8, 6], [14, 13, 12, 10]];
const OTRO_P = [0, 0, 0, 0.004, 0.007, 0.012, 0.018]; // prob/seg de que aparezca el póster
const EXTRA_DRAIN = [0, 0, 0.02, 0.03, 0.04, 0.05, 0.06];
const TICK = { rubio: 4.9, churri: 4.8, pelus: 5, kikon: 3 };

const CAMS = {
  '1A': { n: 'Escenario de la Fiesta', pos: [105, 5] },
  '1B': { n: 'Comedor / Bolera', pos: [95, 55] },
  '1C': { n: 'Rincón de Premios', pos: [15, 70] },
  '2A': { n: 'Pasillo Oeste', pos: [55, 120] },
  '2B': { n: 'Esquina Oeste', pos: [55, 170] },
  '3': { n: 'Almacén de Trajes', pos: [5, 130] },
  '4A': { n: 'Pasillo Este', pos: [150, 120] },
  '4B': { n: 'Esquina Este', pos: [150, 170] },
  '5': { n: 'Baños', pos: [180, 55] },
  '6': { n: 'Cocina (solo audio)', pos: [185, 5] },
};
const ROUTE = { // grafo de adyacencia hacia cada puerta
  rubio: { '1A': ['1B'], '1B': ['2A'], '2A': ['3', '2B'], '3': ['2A', '2B'], '2B': ['DOORL'] },
  churri: { '1A': ['1B'], '1B': ['5', '6'], '5': ['4A'], '6': ['4A'], '4A': ['4B'], '4B': ['DOORR'] },
  kikon: { '1A': ['1B'], '1B': ['5', '6'], '5': ['4A'], '6': ['4A'], '4A': ['4B'], '4B': ['DOORR'] },
};
const NAMES = { rubio: 'Kiko Rubio', churri: 'La Churri', pelus: 'Pelusón', kikon: 'Don Kikón', otro: 'El Otro Kike' };

const CALLS = [null,
  "¡Hola, hola! Si oyes esto, eres el nuevo. Soy Paco, el de antes... bueno, el de antes de ti. Mira, los Kikosos tienen modo libre por la noche, porque si se quedan quietos mucho rato los servos se agarrotan, ¿vale? Si alguno se asoma por la puerta, enciende la luz y ciérrala, nada de heroísmos. Y ojo con la energía, que la empresa paga la luz a precio de oro. Ah, y si te dicen Kikín, no contestes. Es una tontería, pero tú no contestes.",
  "¡Lo has conseguido, máquina! Hoy se ponen más pesados. A Pelusón, el del Rincón de Premios, míralo de vez en cuando, que si no le haces caso se pone celoso y sale a buscarte. Si oyes la batidora en la cocina es la Churri cocinando... no sé el qué, y no quiero saberlo. Por cierto, ¿te han dado el traje de tu talla? Porque en el almacén hay uno que parece de tu talla. Raro.",
  "Vale, te voy a contar algo. En el noventa y siete desapareció un niño aquí, el hijo del dueño. Le llamaban el Kikoso. Los muñecos están hechos a su imagen, de ahí el nombre. Y el señor Morales los programó para buscarlo. A partir de hoy se despierta Don Kikón. Si oyes una risa grave, mira las cámaras y no lo pierdas de vista, que solo se mueve cuando no lo miras. Oye, ¿tú cómo dijiste que te llamabas? ¿Kike?",
  "Kike, escúchame bien, esto lo grabo rápido. He mirado los archivos de la empresa. El niño se llamaba Enrique. Enrique Morales. Cinco años. Lo vieron por última vez tras la cortina morada. Ay, no... Si mañana no hay llamada... no te pongas el traje. Pase lo que pase, NO te pongas el tr... [estática]",
  "Ki... kín... ya has vuelto... Papá te ha guardado el sitio en el escenario... La tarta se enfría, Kikín... Apaga las luces, que es una sorpresa.",
  "Kike... no son malos. Solo quieren terminar la fiesta. Pero si apagas la luz, la fiesta no se acaba nunca. Aguanta hasta las seis... y luego no vuelvas. Nunca.",
];
const EPILOGUE = [
  "Amanece. Kike sale tambaleándose del local. En el aparcamiento encuentra un sobre con su nómina... y una foto de 1997: un niño con su misma cicatriz en la ceja, abrazado a Don Kikón. Detrás, escrito a boli: «Kikín, 5 años. Te esperamos».",
  "Kike la rompe, se sube a la moto que aún no tiene permiso para conducir y se marcha. En el escenario, los Kikosos apagan las luces... y en el centro hay una silla vacía con un gorro de fiesta.",
  "«Felicidades, Kike. Has sobrevivido a los Kikosos. ¿O es que te estaban dejando ganar?»",
  "Se ha desbloqueado la Noche 7: La Fiesta Personalizada.",
];

/* ---------- Estado ---------- */
let S = null; // estado de partida
let mode = 'menu';
let save = { max: 1, beat: false };
try { Object.assign(save, JSON.parse(localStorage.getItem('kikosos') || '{}')); } catch (e) {}
const persist = () => { try { localStorage.setItem('kikosos', JSON.stringify(save)); } catch (e) {} };
let custom = false, customAI = [10, 10, 10, 10, 10], lastNight = 1;

function newState(night) {
  const base = custom ? customAI.slice(0, 4) : AI[night].slice();
  return {
    night, t: 0, power: 100, base,
    otroLvl: custom ? customAI[4] : null,
    dL: 0, dR: 0, doorL: false, doorR: false, lightL: false, lightR: false,
    cam: false, curCam: '1A', listen: false, camAnim: 0,
    loc: { rubio: '1A', churri: '1A', kikon: '1A' },
    pel: { stage: 0, hits: 0, running: false, runT: 0, lastView: 0 },
    timers: { rubio: rnd(1, 4), churri: rnd(1, 4), pelus: 3, kikon: 2 },
    churriHeld: false,
    otro: { poster: false, seen: false, inOffice: false, t: 0, cd: 0 },
    blackout: false, bo: { phase: 0, t: 0, dur: 0, note: 0, noteT: 0 },
    flicker: 0, breathT: 0, kitchenT: 0, bang: 0,
    jump: null, jumpT: 0, ended: false, callT: 0, shake: 0,
  };
}
const hourOf = s => Math.floor(s.t / SEC_PER_HOUR);
function aiLevel(i) {
  const b = S.base[i];
  if (b < 0) return 0;
  if (custom) return b;
  const h = hourOf(S);
  const bonus = h >= 4 ? 3 : h >= 3 ? 2 : h >= 2 ? 1 : 0;
  if (b === 0 && S.night > 1) return 0;
  return Math.min(20, b + bonus);
}

/* ---------- Audio (todo procedural, WebAudio) ---------- */
let ac = null, master, ambNodes = null;
function audio() {
  if (!ac) {
    ac = new (window.AudioContext || window.webkitAudioContext)();
    master = ac.createGain(); master.gain.value = 0.8; master.connect(ac.destination);
  }
  if (ac.state === 'suspended') ac.resume();
}
function panner(p) { if (!ac.createStereoPanner) return master; const n = ac.createStereoPanner(); n.pan.value = p; n.connect(master); return n; }
function tone(f, d, type = 'sine', vol = 0.2, pan = 0, slide = 0, delay = 0) {
  if (!ac) return;
  const t = ac.currentTime + delay, o = ac.createOscillator(), g = ac.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, f + slide), t + d);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
  o.connect(g); g.connect(panner(pan)); o.start(t); o.stop(t + d + 0.05);
}
function noise(d, vol = 0.3, freq = 1000, pan = 0, type = 'lowpass', delay = 0) {
  if (!ac) return;
  const n = Math.floor(ac.sampleRate * d), buf = ac.createBuffer(1, n, ac.sampleRate), a = buf.getChannelData(0);
  for (let i = 0; i < n; i++) a[i] = Math.random() * 2 - 1;
  const s = ac.createBufferSource(); s.buffer = buf;
  const f = ac.createBiquadFilter(); f.type = type; f.frequency.value = freq;
  const g = ac.createGain(), t = ac.currentTime + delay;
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
  s.connect(f); f.connect(g); g.connect(panner(pan)); s.start(t);
}
const sfx = {
  step: pan => { for (let i = 0; i < 3; i++) { tone(70, 0.12, 'sine', 0.35, pan, -30, i * 0.28); noise(0.08, 0.15, 300, pan, 'lowpass', i * 0.28); } },
  door: pan => { noise(0.25, 0.5, 400, pan); tone(55, 0.3, 'square', 0.25, pan, -20); },
  bang: pan => { noise(0.4, 0.8, 250, pan); tone(45, 0.4, 'sawtooth', 0.4, pan, -20); },
  breath: pan => { noise(0.7, 0.18, 700, pan, 'bandpass'); noise(0.7, 0.15, 700, pan, 'bandpass', 0.9); },
  laugh: () => { for (let i = 0; i < 4; i++) tone(95 - i * 8, 0.22, 'sawtooth', 0.22, 0, -15, i * 0.28); },
  click: () => tone(900, 0.04, 'square', 0.08),
  cam: () => { noise(0.15, 0.2, 3000, 0, 'highpass'); tone(150, 0.12, 'square', 0.08); },
  jump: () => { noise(1.2, 0.9, 6000, 0, 'highpass'); tone(110, 1.2, 'sawtooth', 0.7, 0, 400); tone(220, 1.2, 'square', 0.5, 0, 300); tone(60, 1.2, 'sawtooth', 0.6); },
  blender: () => { noise(0.6, 0.18, 1800, 0.8, 'bandpass'); tone(130, 0.5, 'sawtooth', 0.05, 0.8); },
  chime: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, 1.5, 'sine', 0.2, 0, 0, i * 0.35)),
  down: () => { tone(300, 1.2, 'sawtooth', 0.3, 0, -270); noise(0.8, 0.4, 500); },
  scare2: () => { tone(900, 0.8, 'square', 0.4, 0, -600); noise(0.8, 0.8, 5000, 0, 'highpass'); },
};
function startAmbient() {
  if (!ac || ambNodes) return;
  const o = ac.createOscillator(), g = ac.createGain();
  o.type = 'sawtooth'; o.frequency.value = 50; g.gain.value = 0.025;
  const lp = ac.createBiquadFilter(); lp.frequency.value = 160;
  o.connect(lp); lp.connect(g); g.connect(master); o.start();
  ambNodes = { o, g };
}
function stopAmbient() { if (ambNodes) { try { ambNodes.o.stop(); } catch (e) {} ambNodes = null; } }
const BDAY = [262, 262, 294, 262, 349, 330, 262, 262, 294, 262, 392, 349];
function musicNote(i) { tone(BDAY[i % BDAY.length], 0.45, 'triangle', 0.18); }

/* ---------- Llamada telefónica (voz del navegador + subtítulos) ---------- */
let voiceOn = true, subTimeout = null;
function startCall(txt) {
  const el = $('subs');
  el.style.display = 'block'; el.textContent = '☎ ' + txt;
  $('hang').classList.remove('hidden'); $('mute').classList.remove('hidden');
  clearTimeout(subTimeout);
  subTimeout = setTimeout(endCall, Math.max(9000, txt.length * 85));
  try {
    speechSynthesis.cancel();
    if (voiceOn) { const u = new SpeechSynthesisUtterance(txt); u.lang = 'es-ES'; u.rate = 0.95; u.pitch = 0.85; speechSynthesis.speak(u); }
  } catch (e) {}
}
function endCall() {
  clearTimeout(subTimeout);
  $('subs').style.display = 'none'; $('hang').classList.add('hidden'); $('mute').classList.add('hidden');
  try { speechSynthesis.cancel(); } catch (e) {}
}
$('hang').onclick = endCall;
$('mute').onclick = () => { voiceOn = !voiceOn; $('mute').textContent = voiceOn ? '🔊' : '🔇'; if (!voiceOn) try { speechSynthesis.cancel(); } catch (e) {} };

/* ---------- Flujo de pantallas ---------- */
const screens = ['menu', 'intro', 'over', 'win', 'end', 'custom'];
function show(id) { screens.forEach(s => $(s).classList.toggle('hidden', s !== id)); }
function hud(on) { ['hud', 'ctrlL', 'ctrlR', 'camBtn'].forEach(i => $(i).classList.toggle('hidden', !on)); if (!on) { $('camUI').classList.add('hidden'); endCall(); } }
function toMenu() {
  mode = 'menu'; S = null; hud(false); show('menu'); stopAmbient();
  $('bCont').classList.toggle('hidden', save.max <= 1);
  $('bCustom').classList.toggle('hidden', !save.beat);
}
function startNight(n, isCustom) {
  audio(); custom = !!isCustom; lastNight = n;
  S = newState(n); mode = 'intro'; hud(false);
  $('introN').textContent = custom ? 'Noche 7: La Fiesta Personalizada' : 'Noche ' + n;
  show('intro'); stopAmbient();
  setTimeout(() => {
    if (mode !== 'intro') return;
    show(null); mode = 'play'; hud(true); startAmbient(); buildCamMap(); updateUI();
    if (!custom) setTimeout(() => { if (mode === 'play' && S && !S.ended) startCall(CALLS[n]); }, 1500);
  }, 2600);
}
$('bNew').onclick = () => { audio(); save.max = 1; persist(); startNight(1); };
$('bCont').onclick = () => { audio(); startNight(save.max); };
$('bRetry').onclick = () => startNight(lastNight, custom);
$('bMenu1').onclick = $('bMenu2').onclick = $('bMenu3').onclick = toMenu;
$('bCustom').onclick = () => { audio(); show('custom'); buildSliders(); };
$('bGo').onclick = () => startNight(7, true);
function buildSliders() {
  const box = $('sliders'); box.innerHTML = '';
  ['Kiko Rubio', 'La Churri', 'Pelusón', 'Don Kikón', 'El Otro Kike'].forEach((nm, i) => {
    const l = document.createElement('label'); l.textContent = nm;
    const r = document.createElement('input'); r.type = 'range'; r.min = 0; r.max = 20; r.value = customAI[i];
    const v = document.createElement('span'); v.textContent = r.value;
    r.oninput = () => { customAI[i] = +r.value; v.textContent = r.value; };
    box.append(l, r, v);
  });
}
let codeBuf = '';
addEventListener('keydown', e => { // código secreto en el menú: 1997 → Otro Kike a 20
  if (mode !== 'menu') return;
  codeBuf = (codeBuf + e.key).slice(-4);
  if (codeBuf === '1997') { customAI[4] = 20; save.beat = true; persist(); toMenu(); }
});

/* ---------- Controles ---------- */
function setDoor(side, v) {
  if (!S || mode !== 'play' || S.blackout) return;
  const k = side === 'L' ? 'doorL' : 'doorR';
  S[k] = v === undefined ? !S[k] : v; sfx.door(side === 'L' ? -0.8 : 0.8); updateUI();
}
function setLight(side, v) {
  if (!S || mode !== 'play' || S.blackout) return;
  if (v && S.cam) return;
  const k = side === 'L' ? 'lightL' : 'lightR';
  if (S[k] !== v) { S[k] = v; if (v) sfx.click(); updateUI(); }
}
function toggleCam() {
  if (!S || mode !== 'play' || S.blackout) return;
  S.cam = !S.cam; sfx.cam();
  if (S.cam) { S.lightL = S.lightR = false; S.camAnim = 0; if (S.otro.inOffice) dismissOtro(); }
  else { S.listen = false; if (S.otro.poster && S.otro.seen) otroAppears(); }
  $('camUI').classList.toggle('hidden', !S.cam);
  $('camBtn').innerHTML = S.cam ? '▼ BAJAR CÁMARAS <small>[ESPACIO]</small>' : '▲ CÁMARAS <small>[ESPACIO]</small>';
  updateUI();
}
function selectCam(id) {
  if (!S || !S.cam) return;
  S.curCam = id; S.camAnim = 0; sfx.click(); S.listen = false;
  if (id === '2B' && S.otro.poster) S.otro.seen = true;
  buildCamMap(); updateUI();
}
function buildCamMap() {
  const m = $('camMap'); m.innerHTML = '';
  const sx = 250 / 235, sy = 230 / 205;
  Object.keys(CAMS).forEach(id => {
    const b = document.createElement('button'); b.textContent = 'CAM ' + id;
    b.style.left = (CAMS[id].pos[0] * sx) + 'px'; b.style.top = (CAMS[id].pos[1] * sy) + 'px';
    b.style.left = (CAMS[id].pos[0] / 235 * 100 * 0.78) + '%'; b.style.top = (CAMS[id].pos[1] / 205 * 100 * 0.88) + '%';
    if (S && S.curCam === id) b.classList.add('sel');
    b.onclick = () => selectCam(id); m.appendChild(b);
  });
}
$('dL').onclick = () => setDoor('L'); $('dR').onclick = () => setDoor('R');
$('camBtn').onclick = toggleCam;
$('listen').onclick = () => { if (S && S.cam && S.curCam === '6') { S.listen = !S.listen; updateUI(); } };
[['lL', 'L'], ['lR', 'R']].forEach(([id, side]) => {
  const b = $(id), on = e => { e.preventDefault(); setLight(side, true); }, off = e => { e.preventDefault(); setLight(side, false); };
  b.addEventListener('pointerdown', on); b.addEventListener('pointerup', off); b.addEventListener('pointerleave', off); b.addEventListener('pointercancel', off);
});
const KEY = { q: () => setDoor('L'), e: () => setDoor('R'), ' ': toggleCam };
addEventListener('keydown', e => {
  if (e.repeat) return; const k = e.key.toLowerCase();
  if (k === ' ') e.preventDefault();
  if (mode !== 'play') return;
  if (KEY[k]) KEY[k](); else if (k === 'a') setLight('L', true); else if (k === 'd') setLight('R', true);
  else if (S && S.cam) { const n = Object.keys(CAMS); if (/^[1-9]$/.test(k) && n[+k - 1]) selectCam(n[+k - 1]); }
});
addEventListener('keyup', e => { const k = e.key.toLowerCase(); if (k === 'a') setLight('L', false); if (k === 'd') setLight('R', false); });

function usage() { return 1 + S.doorL + S.doorR + S.lightL + S.lightR + (S.cam ? 1 : 0) + (S.listen ? 1 : 0); }
function updateUI() {
  if (!S) return;
  $('dL').classList.toggle('on', S.doorL); $('dR').classList.toggle('on', S.doorR);
  $('lL').classList.toggle('lit', S.lightL); $('lR').classList.toggle('lit', S.lightR);
  $('listen').classList.toggle('hidden', !(S.cam && S.curCam === '6')); $('listen').classList.toggle('on', S.listen);
  const h = hourOf(S); $('hour').textContent = (h === 0 ? 12 : h) + ' AM';
  $('nightlbl').textContent = custom ? 'Noche 7' : 'Noche ' + S.night;
  $('pw').textContent = Math.max(0, Math.ceil(S.power));
  $('bars').textContent = '▮'.repeat(Math.min(6, usage()));
}

/* ---------- Simulación ---------- */
function kill(who) {
  if (!S || S.jump || S.ended) return;
  S.jump = who; S.jumpT = 0; mode = 'jump'; hud(false); stopAmbient();
  if (who === 'otro') sfx.scare2(); else sfx.jump();
}
function roll(lvl) { return lvl > 0 && ri(1, 20) <= lvl; }
function pickNext(who) {
  const list = ROUTE[who][S.loc[who]]; return list ? list[ri(0, list.length - 1)] : null;
}
function moveEnemy(who) {
  const from = S.loc[who], to = pickNext(who);
  if (!to) return;
  const left = who === 'rubio';
  if (to === 'DOORL' || to === 'DOORR') {
    const closed = left ? S.doorL : S.doorR;
    S.loc[who] = to; sfx.step(left ? -0.9 : 0.9);
    if (who === 'kikon') sfx.laugh();
    return;
  }
  S.loc[who] = to;
  if (who === 'kikon') sfx.laugh();
  // pasos solo cuando se acerca a las puertas
  if (['2B', '2A'].includes(to) && who === 'rubio') sfx.step(-0.7);
  if (['4B', '4A'].includes(to) && who !== 'rubio') sfx.step(0.7);
  if (S.cam && S.curCam === from) S.camAnim = -0.4; // fallo de señal
}
function doorEnemy(who) { // enemigo ya en la puerta: se va o te mata
  const left = who === 'rubio', closed = left ? S.doorL : S.doorR;
  if (closed) { S.loc[who] = '1B'; sfx.bang(left ? -0.9 : 0.9); S.bang = 0.3; }
  else kill(who);
}
function tickEnemies(dt) {
  const T = S.timers;
  // Rubio y Churri
  ['rubio', 'churri'].forEach((w, i) => {
    T[w] -= dt; if (T[w] > 0) return; T[w] = TICK[w] + rnd(-0.5, 0.5);
    if (!roll(aiLevel(i))) return;
    if (S.loc[w].startsWith('DOOR')) return doorEnemy(w);
    if (w === 'churri' && S.loc.churri === '6' && S.listen && !S.churriHeld) { S.churriHeld = true; return; }
    S.churriHeld = false; moveEnemy(w);
  });
  // Pelusón: avanza cuanto MENOS lo miras
  const P = S.pel; P.lastView += dt;
  if (S.cam && S.curCam === '1C') P.lastView = 0;
  if (P.running) {
    P.runT -= dt;
    if (P.runT <= 0) {
      if (S.doorL) { P.hits++; S.power = Math.max(0, S.power - 2 * P.hits); sfx.bang(-0.9); S.bang = 0.5; P.running = false; P.stage = ri(0, 1); }
      else kill('pelus');
    }
  } else {
    T.pelus -= dt;
    if (T.pelus <= 0) {
      T.pelus = TICK.pelus + rnd(-0.5, 0.5);
      if (P.lastView > 3 && roll(aiLevel(2))) {
        P.stage++;
        if (P.stage >= 3) { P.running = true; P.runT = 3.2; P.stage = 3; sfx.step(-0.5); tone(330, 1, 'triangle', 0.1, -0.6, 0, 0.1); }
      }
    }
  }
  // Don Kikón: solo se mueve mientras tienes la cámara BAJADA... en realidad "subida" (mirando el monitor)
  T.kikon -= dt;
  if (T.kikon <= 0) {
    T.kikon = TICK.kikon + rnd(-0.3, 0.3);
    const watched = S.cam && S.curCam === S.loc.kikon;
    if (S.cam && !watched && roll(aiLevel(3))) {
      if (S.loc.kikon === 'DOORR') doorEnemy('kikon'); else moveEnemy('kikon');
    }
  }
  // El Otro Kike
  const O = S.otro;
  if (O.cd > 0) O.cd -= dt;
  const p = S.otroLvl !== null ? S.otroLvl * 0.0015 : OTRO_P[S.night];
  if (!O.poster && !O.inOffice && O.cd <= 0 && Math.random() < p * dt) { O.poster = true; O.seen = false; }
  if (O.inOffice) { O.t -= dt; if (O.t <= 0) kill('otro'); }
  // Sonidos ambientales de información
  S.breathT -= dt;
  if (S.breathT <= 0) {
    S.breathT = 2.2;
    if (S.loc.rubio === 'DOORL') sfx.breath(-0.9);
    if (S.loc.churri === 'DOORR') sfx.breath(0.9);
    if (S.loc.kikon === 'DOORR') { tone(70, 1.5, 'sine', 0.2, 0.9); }
  }
  S.kitchenT -= dt;
  if (S.kitchenT <= 0) { S.kitchenT = 3.5; if (S.loc.churri === '6') sfx.blender(); if (S.loc.churri === '6' && S.listen) sfx.blender(); }
}
function otroAppears() {
  const O = S.otro; O.poster = false; O.seen = false; O.inOffice = true; O.t = 1.5; sfx.laugh(); tone(1500, 0.3, 'square', 0.12);
}
function dismissOtro() { S.otro.inOffice = false; S.otro.cd = 30; }

function blackoutStep(dt) {
  const b = S.bo; b.t += dt;
  if (b.phase === 0 && b.t > rnd(3, 6)) { b.phase = 1; b.t = 0; b.dur = rnd(5, 20); b.note = 0; b.noteT = 0; sfx.step(-0.4); }
  else if (b.phase === 1) {
    b.noteT -= dt; if (b.noteT <= 0) { b.noteT = 0.55; musicNote(b.note++); }
    S.flicker = Math.random() < 0.15 ? 1 : 0;
    if (b.t > b.dur) { b.phase = 2; b.t = 0; }
  } else if (b.phase === 2 && b.t > 0.8) kill('kikon');
}

function update(dt) {
  S.t += dt; S.camAnim = Math.min(1, S.camAnim + dt * 3);
  S.bang = Math.max(0, S.bang - dt);
  if (S.t >= NIGHT_LEN) return winNight();
  // energía
  if (!S.blackout) {
    const base = 0.1 * usage() + (custom ? 0.04 : EXTRA_DRAIN[S.night]);
    S.power -= base * dt;
    if (S.power <= 0) {
      S.power = 0; S.blackout = true; S.doorL = S.doorR = S.lightL = S.lightR = false;
      if (S.cam) { S.cam = false; $('camUI').classList.add('hidden'); $('camBtn').innerHTML = '▲ CÁMARAS <small>[ESPACIO]</small>'; }
      S.listen = false; sfx.down(); stopAmbient(); $('camBtn').disabled = true;
    }
  }
  if (S.blackout) blackoutStep(dt);
  else tickEnemies(dt);
  S.doorAnimL = (S.doorAnimL || 0) + ((S.doorL ? 1 : 0) - (S.doorAnimL || 0)) * Math.min(1, dt * 12);
  S.doorAnimR = (S.doorAnimR || 0) + ((S.doorR ? 1 : 0) - (S.doorAnimR || 0)) * Math.min(1, dt * 12);
  // luz parpadea cuando hay enemigo en la puerta
  if (S.lightL && S.loc.rubio === 'DOORL' || S.lightR && (S.loc.churri === 'DOORR' || S.loc.kikon === 'DOORR')) S.flicker = Math.random() < 0.2 ? 1 : 0;
  else if (!S.blackout) S.flicker = 0;
  updateUI();
}
function winNight() {
  if (S.ended) return; S.ended = true; mode = 'win'; hud(false); stopAmbient();
  show('win'); $('winT').textContent = '5 AM'; $('winS').textContent = '';
  setTimeout(() => { $('winT').textContent = '6 AM'; sfx.chime(); $('winS').textContent = '¡Has sobrevivido, Kike!'; }, 1800);
  setTimeout(() => {
    if (custom) {
      const all20 = customAI.slice(0, 4).every(v => v === 20);
      mode = 'end'; show('end');
      $('epi').innerHTML = all20 ? '<p>20/20/20/20. Kike apaga él mismo la luz del escenario y aparece con el traje del almacén.</p><p><b>LA FIESTA DEL KIKOSO HA TERMINADO.</b></p><p>¿Fue un rescate... o una captura?</p>' : '<p>Has sobrevivido a tu propia fiesta personalizada. Ahora sube la dificultad...</p>';
      return;
    }
    if (S.night >= 6) {
      save.beat = true; save.max = 6; persist(); mode = 'end'; show('end');
      $('epi').innerHTML = EPILOGUE.map(p => '<p>' + p + '</p>').join('');
    } else { save.max = Math.max(save.max, S.night + 1); persist(); startNight(S.night + 1); }
  }, 5200);
}

/* ---------- Dibujo ---------- */
function rr(x, y, w, h, r) { ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x, y, w, h, r) : ctx.rect(x, y, w, h); }
function ell(x, y, rx, ry, c) { ctx.fillStyle = c; ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, 7); ctx.fill(); }
const COL = { rubio: '#e8c64a', churri: '#e88fb4', pelus: '#8a5a3a', kikon: '#6b4328', otro: '#7d8aa0' };

function beast(k, x, y, s, o = {}) {
  const c = ctx; c.save(); c.translate(x, y); c.scale(s, s);
  if (o.dark) { ell(-24, 0, 9, 14, '#fff'); ell(24, 0, 9, 14, '#fff'); c.restore(); return; }
  const col = COL[k];
  if (o.body) { // torso
    c.fillStyle = col; rr(-60, 50, 120, 200, 30); c.fill();
    ell(-70, 110, 18, 55, col); ell(70, 110, 18, 55, col);
    c.fillStyle = 'rgba(0,0,0,.25)'; rr(-60, 150, 120, 100, 20); c.fill();
    if (k === 'kikon') { c.fillStyle = '#c22'; c.beginPath(); c.moveTo(0, 60); c.lineTo(-30, 40); c.lineTo(-30, 80); c.closePath(); c.fill(); c.beginPath(); c.moveTo(0, 60); c.lineTo(30, 40); c.lineTo(30, 80); c.closePath(); c.fill(); }
    if (k === 'churri') { c.fillStyle = '#fff'; rr(-45, 70, 90, 70, 10); c.fill(); c.fillStyle = '#c33'; c.font = 'bold 13px monospace'; c.textAlign = 'center'; c.fillText('¡A COMER,', 0, 98); c.fillText('KIKÍN!', 0, 114); }
    if (k === 'rubio') { c.strokeStyle = '#432'; c.lineWidth = 6; c.beginPath(); c.moveTo(-90, 160); c.lineTo(-40, 90); c.stroke(); c.fillStyle = '#a33'; rr(-100, 150, 40, 26, 6); c.fill(); }
    if (k === 'otro') { c.strokeStyle = '#222'; c.lineWidth = 3; for (let i = -40; i < 41; i += 20) { c.beginPath(); c.moveTo(i, 70); c.lineTo(i + 8, 85); c.moveTo(i + 8, 70); c.lineTo(i, 85); c.stroke(); } }
  }
  // orejas / accesorios traseros
  if (k === 'rubio') { ell(-34, -95, 16, 50, col); ell(34, -95, 16, 50, col); ell(-34, -95, 8, 36, '#f6a'); ell(34, -95, 8, 36, '#f6a'); }
  if (k === 'pelus' || k === 'kikon' || k === 'otro') { ell(-52, -48, 22, 22, col); ell(52, -48, 22, 22, col); ell(-52, -48, 11, 11, '#2226'); ell(52, -48, 11, 11, '#2226'); }
  if (k === 'churri') { ell(-45, -68, 26, 18, '#fff'); ell(0, -80, 32, 24, '#fff'); ell(45, -68, 26, 18, '#fff'); c.fillStyle = '#fff'; c.fillRect(-48, -66, 96, 22); }
  // cabeza
  ell(0, 0, 68, 62, col);
  if (k === 'pelus') { ell(-26, 14, 30, 22, '#c9a27a'); ell(26, 14, 30, 22, '#c9a27a'); ell(-20, -8, 22, 18, '#2a1a10'); }
  if (k === 'kikon') { ell(0, 24, 34, 24, '#a97b50'); c.fillStyle = '#111'; c.fillRect(-48, -92, 96, 12); c.fillRect(-30, -150, 60, 60); c.fillStyle = '#e33'; c.fillRect(-30, -102, 60, 10); }
  if (k === 'churri') { c.fillStyle = '#f90'; c.beginPath(); c.moveTo(-18, 12); c.lineTo(18, 12); c.lineTo(0, 38); c.closePath(); c.fill(); ell(0, -62, 8, 12, '#d22'); }
  if (k === 'otro') { c.strokeStyle = '#222'; c.lineWidth = 3; c.beginPath(); c.moveTo(-60, -30); c.lineTo(-30, -45); c.moveTo(20, -50); c.lineTo(48, -30); c.stroke(); c.fillStyle = '#3a2a1a'; c.beginPath(); c.moveTo(-30, -58); c.lineTo(0, -85); c.lineTo(30, -58); c.closePath(); c.fill(); ell(-52, 6, 5, 5, '#333'); }
  // ojos
  const glow = o.glow ? '#ff2' : '#fff';
  if (k === 'otro') { ell(-24, -10, 15, 20, '#000'); ell(24, -10, 15, 20, '#000'); }
  else if (k === 'pelus') { ell(20, -8, 17, 17, glow); ell(20 + (o.look || 0), -8, 6, 6, '#000'); c.strokeStyle = '#ddd'; c.lineWidth = 2; c.beginPath(); c.moveTo(-20, -8); c.lineTo(-20, 28); c.stroke(); ell(-20, 30, 10, 10, '#333'); ell(-20, 30, 3, 3, '#888'); }
  else { ell(-24, -8, 16, 17, glow); ell(24, -8, 16, 17, glow); ell(-24 + (o.look || 0), -8, 6, 6, '#000'); ell(24 + (o.look || 0), -8, 6, 6, '#000'); }
  // boca
  const open = o.mouth || 0;
  if (k !== 'churri') {
    c.fillStyle = '#200'; c.beginPath(); c.ellipse(0, 36 + open * 6, 24 + open * 8, 6 + open * 24, 0, 0, 7); c.fill();
    c.fillStyle = '#fff'; for (let i = -3; i <= 3; i++) c.fillRect(i * 7 - 3, 30 + open * 2, 6, 6 + open * 4);
  } else if (open) { c.fillStyle = '#200'; c.beginPath(); c.ellipse(0, 46, 20, 14 * open, 0, 0, 7); c.fill(); }
  c.restore();
}

function drawHall(side, who, lightOn, doorClosed) {
  // pasillo de la puerta; side -1 izq / 1 der
  const x = side < 0 ? 70 : 730, w = 160;
  ctx.fillStyle = lightOn ? '#7a6a3c' : '#050507'; ctx.fillRect(x, 130, w, 340);
  if (lightOn) {
    const g = ctx.createLinearGradient(x, 0, x + w, 0); g.addColorStop(side < 0 ? 0 : 1, '#ffe8a055'); g.addColorStop(side < 0 ? 1 : 0, '#00000055');
    ctx.fillStyle = g; ctx.fillRect(x, 130, w, 340);
    ctx.fillStyle = '#0003'; ctx.fillRect(x, 400, w, 70);
  }
  if (who && lightOn && !doorClosed) beast(who, x + w / 2, 250, 0.95, { body: true, mouth: 0.1, glow: false });
  if (who && lightOn && who === 'rubio' && S.flicker) ctx.fillRect(0, 0, 0, 0);
}
function drawDoor(side, amt) {
  if (amt < 0.02) return;
  const x = side < 0 ? 70 : 730, w = 160, h = 340 * amt;
  ctx.fillStyle = '#3b3f46'; ctx.fillRect(x, 130, w, h);
  ctx.fillStyle = '#2a2d33'; for (let y = 140; y < 130 + h; y += 22) ctx.fillRect(x, y, w, 4);
  ctx.fillStyle = '#6a2020'; ctx.fillRect(x, 130 + h - 8, w, 8);
}

function drawOffice() {
  const t = performance.now() / 1000;
  ctx.fillStyle = '#16131a'; ctx.fillRect(0, 0, W, H);
  // paredes y techo
  const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#26202c'); g.addColorStop(1, '#0e0c11');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#1b1720'; ctx.fillRect(0, 470, W, 70);
  // pasillos con puertas
  const light = !S.blackout;
  drawHall(-1, S.loc.rubio === 'DOORL' ? 'rubio' : null, S.lightL && (!S.flicker || S.t % 0.2 < 0.1), S.doorL);
  drawHall(1, S.loc.churri === 'DOORR' ? 'churri' : S.loc.kikon === 'DOORR' ? 'kikon' : null, S.lightR && (!S.flicker || S.t % 0.2 < 0.1), S.doorR);
  drawDoor(-1, S.doorAnimL || 0); drawDoor(1, S.doorAnimR || 0);
  // marcos
  ctx.strokeStyle = '#4a4050'; ctx.lineWidth = 10; ctx.strokeRect(65, 125, 170, 350); ctx.strokeRect(725, 125, 170, 350);
  // póster y dibujo
  ctx.fillStyle = '#d9d0b0'; ctx.fillRect(390, 100, 180, 120); ctx.fillStyle = '#222'; ctx.font = '12px monospace'; ctx.textAlign = 'center';
  ctx.fillText('EMPLEADO DEL MES', 480, 124);
  const pm = ['KIKE', 'KIKE', 'KIKE?', 'KIKÍN', 'K̷I̷K̷Í̷N̷', 'KIKÍN'][clamp(S.night - 1, 0, 5)]; ctx.font = 'bold 24px monospace'; ctx.fillText(pm, 480, 160);
  ctx.font = '11px monospace'; ctx.fillText('(???)', 480, 190);
  if (S.night >= 5) { ctx.strokeStyle = '#e44'; ctx.lineWidth = 2; ctx.strokeRect(600, 120, 70, 60); ctx.beginPath(); ctx.arc(625, 145, 8, 0, 7); ctx.moveTo(625, 153); ctx.lineTo(625, 170); ctx.stroke(); }
  // escritorio
  ctx.fillStyle = '#3a2a1e'; ctx.fillRect(260, 360, 440, 120); ctx.fillStyle = '#4b3727'; ctx.fillRect(250, 350, 460, 18);
  ctx.fillStyle = '#111'; ctx.fillRect(420, 280, 120, 80); ctx.fillStyle = '#143'; ctx.fillRect(428, 288, 104, 60);
  ctx.fillStyle = '#9fe'; ctx.font = '10px monospace'; ctx.fillText('KIKECAM', 480, 322);
  // ventilador
  ctx.save(); ctx.translate(320, 320); ctx.rotate(t * 8); ctx.fillStyle = '#999'; for (let i = 0; i < 3; i++) { ctx.rotate(2.094); ctx.fillRect(0, -4, 34, 8); } ctx.restore();
  // Otro Kike sentado en la oficina
  if (S.otro.inOffice) beast('otro', 600, 300, 1.0, { body: true });
  // oscuridad
  const dark = S.blackout ? 0.93 : 0.45 + Math.sin(t * 2) * 0.03;
  ctx.fillStyle = `rgba(0,0,8,${dark})`; ctx.fillRect(0, 0, W, H);
  if (S.blackout) {
    if (S.bo.phase === 1) { // Don Kikón y su cajita de música en la puerta izquierda
      const on = S.flicker || (Math.floor(t * 3) % 3 !== 0);
      if (on) { ctx.fillStyle = 'rgba(0,0,10,.5)'; beast('kikon', 150, 270, 1.05, { dark: true }); }
    }
    if (S.bo.phase === 2) beast('kikon', 480, 270, 1.8, { body: true, glow: true });
  }
  vignette();
  if (S.bang > 0) { ctx.fillStyle = `rgba(255,255,255,${S.bang * 0.3})`; ctx.fillRect(0, 0, W, H); }
}
function vignette() {
  const g = ctx.createRadialGradient(W / 2, H / 2, 200, W / 2, H / 2, 600); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.65)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
}

function drawRoomBG(id) {
  const f = (c, x, y, w, h) => { ctx.fillStyle = c; ctx.fillRect(x, y, w, h); };
  f('#2a2f33', 0, 0, W, H); f('#1c2024', 0, 360, W, 180);
  const ln = (a, b, c, d, col = '#4a5258', lw = 2) => { ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.beginPath(); ctx.moveTo(a, b); ctx.lineTo(c, d); ctx.stroke(); };
  switch (id) {
    case '1A': f('#5a2030', 40, 60, 100, 300); f('#5a2030', 820, 60, 100, 300); f('#6b5a3a', 180, 300, 600, 60);
      f('#222', 200, 80, 560, 8); ctx.fillStyle = '#e8c64a'; ctx.font = 'bold 24px monospace'; ctx.textAlign = 'center'; ctx.fillText('★ KIKOLANDIA ★', 480, 140);
      for (let i = 0; i < 10; i++) { ctx.fillStyle = ['#e33', '#3c3', '#33e', '#ec3'][i % 4]; ctx.fillRect(200 + i * 55, 160, 12, 12); } break;
    case '1B': for (let i = 0; i < 3; i++) { f('#4a3a2a', 90 + i * 280, 330, 200, 16); f('#35291d', 120 + i * 280, 346, 12, 60); f('#35291d', 250 + i * 280, 346, 12, 60); ctx.fillStyle = '#e88'; ctx.fillRect(160 + i * 280, 310, 40, 20); }
      ln(0, 250, W, 250); ctx.fillStyle = '#888'; ctx.font = '16px monospace'; ctx.textAlign = 'center'; ctx.fillText('BOLERA ▸ PISTAS 1-4', 480, 100); break;
    case '1C': f('#4a1c6b', 150, 40, 660, 320); for (let i = 0; i < 12; i++) f('#3a1555', 150 + i * 55, 40, 4, 320);
      ctx.fillStyle = '#ecb'; ctx.font = 'bold 22px monospace'; ctx.textAlign = 'center'; ctx.fillText('RINCÓN DE PREMIOS', 480, 30); break;
    case '2A': case '4A': ln(0, 0, 300, 200, '#556', 3); ln(W, 0, 660, 200, '#556', 3); ln(0, 540, 300, 360, '#556', 3); ln(W, 540, 660, 360, '#556', 3);
      f('#14181b', 300, 200, 360, 160); for (let i = 0; i < 5; i++) f('#99a', 50 + i * 4, 80 + i * 20, 4, 4); break;
    case '2B': case '4B': f('#33383d', 120, 0, 720, 360); f('#14181b', id === '2B' ? 640 : 100, 70, 220, 290);
      ctx.fillStyle = '#aaa'; ctx.font = '13px monospace'; ctx.textAlign = 'center'; ctx.fillText(id === '2B' ? '→ OFICINA' : 'OFICINA ←', id === '2B' ? 750 : 210, 55);
      if (id === '2B') { f('#d9d0b0', 200, 90, 180, 130); ctx.fillStyle = S.otro.poster ? '#c00' : '#222'; ctx.font = 'bold 15px monospace'; ctx.textAlign = 'center';
        if (S.otro.poster) { ctx.fillText('¿DÓNDE ESTÁ', 290, 150); ctx.fillText('KIKÍN?', 290, 175); } else { ctx.fillText('¡FELIZ', 290, 150); ctx.fillText('CUMPLE!', 290, 175); } } break;
    case '3': for (let i = 0; i < 4; i++) { f('#3a3025', 90 + i * 210, 90, 160, 240); for (let j = 0; j < 3; j++) f('#251e16', 90 + i * 210, 160 + j * 70, 160, 6); }
      ctx.fillStyle = '#556'; for (let i = 0; i < 4; i++) { ell(170 + i * 210, 120, 16, 16, '#667'); ctx.fillRect(155 + i * 210, 136, 30, 40); }
      // traje infantil que se acerca cada noche
      const sx = 700 - (S ? S.night : 1) * 70; ctx.fillStyle = '#8a8fa0'; ell(sx, 300, 22, 22, '#8a8fa0'); ctx.fillRect(sx - 20, 320, 40, 60); ell(sx - 8, 296, 4, 5, '#000'); ell(sx + 8, 296, 4, 5, '#000'); break;
    case '5': for (let i = 0; i < 4; i++) { f('#3a4a50', 130 + i * 190, 60, 150, 300); f('#25323a', 140 + i * 190, 70, 130, 290); }
      ctx.fillStyle = '#9ab'; ctx.font = '14px monospace'; ctx.textAlign = 'center'; ctx.fillText('BAÑOS', 480, 40); break;
    case '6': f('#05080a', 0, 0, W, H); ctx.fillStyle = '#888'; ctx.font = 'bold 30px monospace'; ctx.textAlign = 'center'; ctx.fillText('SIN SEÑAL DE VÍDEO', 480, 250); ctx.font = '18px monospace'; ctx.fillText(S.listen ? '🔊 escuchando...' : 'activa «Escuchar cocina»', 480, 290); break;
  }
}
function drawCam() {
  const id = S.curCam, t = performance.now();
  const sig = S.camAnim < 0 || S.camAnim < 0.4; // transición con ruido
  drawRoomBG(id);
  const here = [];
  ['rubio', 'churri', 'kikon'].forEach(w => { const l = S.loc[w]; if (l === id || (l === 'DOORL' && id === '2B') || (l === 'DOORR' && id === '4B')) here.push(w); });
  if (id === '1C') {
    const st = S.pel.stage;
    if (st >= 1 && st < 3) ctx.fillStyle = '#2a0a3a', ctx.fillRect(310 + (st - 1) * 20, 40, 120, 320);
    if (st === 1) { ell(370, 200, 10, 10, '#ff2'); }
    if (st === 2) beast('pelus', 300, 230, 0.9, { body: true, mouth: 0.2 });
    if (st === 3) { ctx.fillStyle = '#ecb'; ctx.font = '16px monospace'; ctx.textAlign = 'center'; ctx.fillText('(la cortina está vacía)', 480, 380); }
  }
  if (id === '2A' && S.pel.running) beast('pelus', 480 + Math.sin(t / 40) * 4, 240, 0.9, { body: true, mouth: 1 });
  if (id === '1A' && S.t > 0 && S.night >= 4 && Math.random() < 0.004) beast('otro', 480, 230, 1, { body: true });
  here.forEach((w, i) => {
    const x = 340 + i * 220 + (id === '2B' ? 200 : id === '4B' ? -50 : 0);
    beast(w, x, 230, 0.9, { body: true, dark: w === 'kikon', look: Math.sin(t / 700) * 4 });
  });
  // ruido de cámara
  const alpha = sig ? 0.5 : 0.07;
  for (let i = 0; i < (sig ? 500 : 70); i++) { ctx.fillStyle = `rgba(255,255,255,${Math.random() * alpha})`; ctx.fillRect(Math.random() * W, Math.random() * H, rnd(2, 40), 2); }
  ctx.fillStyle = 'rgba(0,30,10,.18)'; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = `rgba(0,0,0,.18)`; for (let y = 0; y < H; y += 4) ctx.fillRect(0, y, W, 1);
  ctx.fillStyle = '#fff'; ctx.font = 'bold 22px monospace'; ctx.textAlign = 'left';
  ctx.fillText('CAM ' + id + ' · ' + CAMS[id].n, 30, 40);
  if (Math.floor(t / 600) % 2) { ctx.fillStyle = '#e22'; ctx.beginPath(); ctx.arc(40, 70, 8, 0, 7); ctx.fill(); ctx.fillStyle = '#fff'; ctx.font = '16px monospace'; ctx.fillText('REC', 56, 76); }
  vignette();
}
function drawJump() {
  const k = S.jump, j = S.jumpT, sh = 18;
  ctx.fillStyle = j % 0.12 < 0.06 ? '#300' : '#000'; ctx.fillRect(0, 0, W, H);
  ctx.save(); ctx.translate(rnd(-sh, sh), rnd(-sh, sh));
  const sc = 1.2 + Math.min(j, 0.5) * 3;
  beast(k, 480, 250, sc, { glow: true, mouth: 1, body: false });
  ctx.restore();
  for (let i = 0; i < 300; i++) { ctx.fillStyle = `rgba(255,255,255,${Math.random() * 0.25})`; ctx.fillRect(Math.random() * W, Math.random() * H, 20, 2); }
}

/* ---------- Bucle principal ---------- */
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000); last = now;
  if (mode === 'play' && S) { update(dt); if (mode === 'play') (S.cam && !S.blackout ? drawCam : drawOffice)(); }
  else if (mode === 'jump' && S) {
    S.jumpT += dt; drawJump();
    if (S.jumpT > 1.5) {
      mode = 'over'; show('over');
      const who = NAMES[S.jump];
      $('overTxt').textContent = S.jump === 'otro' ? 'El juego se ha cerrado. No mires los pósters, Kike.' : who + ' te encontró. «Kikín... ya estás en casa.»';
    }
  } else if (mode === 'menu' || mode === 'custom') {
    ctx.fillStyle = '#0a0508'; ctx.fillRect(0, 0, W, H);
    beast('kikon', 160 + Math.sin(now / 900) * 6, 270, 1.3, { body: true, dark: Math.floor(now / 1500) % 2 === 0 });
    beast('rubio', 800, 270, 1.3, { body: true, glow: Math.floor(now / 2300) % 2 === 0 });
    ctx.fillStyle = 'rgba(0,0,0,.55)'; ctx.fillRect(0, 0, W, H); vignette();
    for (let i = 0; i < 80; i++) { ctx.fillStyle = `rgba(255,255,255,${Math.random() * 0.08})`; ctx.fillRect(Math.random() * W, Math.random() * H, 30, 1); }
  } else if (mode === 'intro' || mode === 'win' || mode === 'over' || mode === 'end') { ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H); }
  requestAnimationFrame(frame);
}

function fit() {
  const st = $('stage'), s = Math.min(innerWidth / W, innerHeight / H);
  st.style.width = W * s + 'px'; st.style.height = H * s + 'px'; st.style.setProperty('--u', s + 'px');
}
addEventListener('resize', fit); fit();
toMenu();
requestAnimationFrame(frame);
// hooks para pruebas
window.__kik = { get S() { return S; }, kill, startNight };
