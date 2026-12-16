'use strict';
/* ============ FIVE NIGHTS CON LOS KIKOSOS: motor principal ============
   Oficina fija, energía limitada, IA por niveles 0-20 con oportunidades de movimiento,
   audio como información, eventos paranormales y secretos. */
const cv = $('c'), ctx = cv.getContext('2d');
let K = 1; // píxeles reales por píxel lógico (960x540)

/* ---------- Datos ---------- */
const AI = [null, [0, 0, -1, -1], [3, 1, 1, -1], [5, 4, 3, 1], [7, 7, 5, 3], [10, 10, 8, 6], [14, 13, 12, 10]]; // Rubio, Churri, Pelusón, Kikón (-1 = dormido)
const OTRO_P = [0, 0, 0, .004, .007, .012, .018]; // prob/seg de que aparezca el póster
const EXTRA_DRAIN = [0, 0, .02, .03, .04, .05, .06];
const TICK = { rubio: 4.9, churri: 4.8, pelus: 5, kikon: 3 };
const TITLES = ['', 'El nuevo', 'Más pesados', 'Se despierta Don Kikón', 'El archivo', 'La tarta se enfría', 'La última fiesta', 'La Fiesta Personalizada'];
const CAMS = {
  '1A': { n: 'Escenario de la Fiesta' }, '1B': { n: 'Comedor / Bolera' }, '1C': { n: 'Rincón de Premios' }, '2A': { n: 'Pasillo Oeste' },
  '2B': { n: 'Esquina Oeste' }, '3': { n: 'Almacén de Trajes' }, '4A': { n: 'Pasillo Este' }, '4B': { n: 'Esquina Este' },
  '5': { n: 'Baños' }, '6': { n: 'Cocina (solo audio)' },
};
const MAPPOS = { '1A': [95, 0], '6': [175, 0], '1C': [0, 48], '1B': [95, 48], '5': [180, 48], '3': [0, 98], '2A': [70, 98], '4A': [155, 98], '2B': [70, 148], '4B': [155, 148] };
const MAP_EDGES = [['1A', '1B'], ['1B', '1C'], ['1B', '2A'], ['1B', '4A'], ['1B', '5'], ['1B', '6'], ['1C', '2A'], ['2A', '3'], ['2A', '2B'], ['4A', '4B'], ['4A', '6'], ['5', '4A'], ['2B', 'YO'], ['4B', 'YO']];
const ROUTE = {
  rubio: { '1A': ['1B'], '1B': ['2A'], '2A': ['3', '2B'], '3': ['2A', '2B'], '2B': ['DOORL'] },
  churri: { '1A': ['1B'], '1B': ['5', '6'], '5': ['4A'], '6': ['4A'], '4A': ['4B'], '4B': ['DOORR'] },
  kikon: { '1A': ['1B'], '1B': ['5', '6'], '5': ['4A'], '6': ['4A'], '4A': ['4B'], '4B': ['DOORR'] },
};
const NAMES = { rubio: 'Kiko Rubio', churri: 'La Churri', pelus: 'Pelusón', kikon: 'Don Kikón', otro: 'El Otro Kike' };
const QUOTES = { rubio: '«Kikín... toca conmigo.»', churri: '«¡A comer, Kikín!»', pelus: '«¡Cumpleaños feliz...!»', kikon: '«Jo, jo... Kikín... ya estás en casa.»', otro: '«…»' };
const TIPS = {
  rubio: 'Kiko Rubio entra por la izquierda: si oyes su respiración, enciende la luz [A] y cierra la puerta [Q].',
  churri: 'La Churri entra por la derecha. Escuchar la cocina (CAM 6) la retiene un momento. Luz [D] y puerta [E].',
  pelus: 'Pelusón avanza cuando NO lo miras: revisa CAM 1C. Si lo oyes correr por el pasillo oeste, cierra la izquierda ya.',
  kikon: 'Don Kikón solo se mueve mientras miras las cámaras. No le quites ojo cuando esté cerca y vigila la energía.',
  otro: 'Si el póster de CAM 2B cambia, no bajes el monitor: súbelo otra vez enseguida cuando aparezca.',
  power: 'Te quedaste sin energía. Cierra puertas solo cuando haga falta y no abuses de las luces y las cámaras.',
};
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
const SECRETS = [
  { id: 's_poster', t: 'El empleado del mes', x: 'Bajo la foto, alguien escribió a rotulador: «Se parece tanto a ti».' },
  { id: 's_drawing', t: 'El dibujo', x: 'Un niño, un oso con chistera y una cortina morada. Firmado «K., 5 años». Fecha: 14/06/1997.' },
  { id: 's_rubio', t: 'Autógrafo', x: 'En el cartel de Kiko Rubio hay una firma diminuta: «Para Kikín, mi mejor amigo». El mismo trazo del dibujo.' },
  { id: 's_cake', t: 'La tarta', x: 'Una tarta que lleva casi treinta años ahí: «¡FELIZ CUMPLE KIKÍN!». Las velas siguen goteando.' },
  { id: 's_suit', t: 'Talla S', x: 'La etiqueta del traje: «ENRIQUE M. · 5 AÑOS · TALLA S». Hecho a medida de un niño... y cada noche más cerca de la cámara.' },
  { id: 's_bag', t: 'Bolsa de premios', x: 'La bolsa de Pelusón lleva un nombre: «Kikín». El regalo que nunca llegó a abrir.' },
  { id: 's_mirror', t: 'Reflejo', x: 'En el espejo de los baños ves, un segundo, a un niño de cinco años. Tiene tu misma cicatriz en la ceja.' },
  { id: 's_stage', t: 'Silueta', x: 'En el escenario hay una silueta que no es ninguno de los cuatro. Parece sostener una tarta.' },
  { id: 's_kitchen', t: 'La nana', x: 'La nana que tararea la Churri es la misma melodía que la cajita de música de Don Kikón.' },
  { id: 's_call4', t: 'La puerta del almacén', x: 'Al acabar la llamada de Paco se oye una puerta... y alguien dice: «Paco no se fue. Sigue en el almacén».' },
  { id: 's_logo', t: 'La K del logo', x: 'En el logo de Kikolandia, el payaso tiene una cicatriz sobre la ceja. Igual que tú.' },
  { id: 's_blind', t: 'Ojos cerrados', x: 'Terminas la primera noche sin mirar una sola cámara. No te vieron... ¿o sí?' },
  { id: 's_1997', t: '1997', x: 'Año de la Gran Fiesta del Kikoso. Esa noche alguien sacó a un niño por la puerta trasera.' },
  { id: 's_party', t: 'La fiesta ha terminado', x: '20/20/20/20. Kike apaga la luz del escenario. La fiesta ha terminado... o acaba de empezar.' },
];

/* ---------- Estado ---------- */
let S = null, mode = 'menu', custom = false, lastNight = 1, last = performance.now(), uiT = 0, returnTo = 'menu';
const secHour = () => (S && S.fast ? 40 : 60);
const hourOf = s => Math.floor(s.t / s.sph);

function newState(night, isCustom) {
  const cc = SAVE.custom, base = isCustom ? cc.ai.slice(0, 4) : AI[night].slice();
  return {
    night, custom: isCustom, t: 0, power: 100, base, otroLvl: isCustom ? cc.ai[4] : null, fast: isCustom && cc.fast,
    sph: isCustom && cc.fast ? 40 : 60, nightLen: (isCustom && cc.fast ? 40 : 60) * 6, drain: isCustom ? cc.drain : 1, intense: isCustom && cc.intense,
    doorL: false, doorR: false, lightL: false, lightR: false, doorAnimL: 0, doorAnimR: 0,
    cam: false, curCam: '1A', listen: false, camAnim: 1, glitch: 0,
    en: {
      rubio: { loc: '1A', prev: null, t: rnd(1, 4), hide: 0, agit: 0 },
      churri: { loc: '1A', prev: null, t: rnd(1, 4), held: false },
      kikon: { loc: '1A', prev: null, t: rnd(1, 3) },
      pelus: { stage: 0, hits: 0, running: false, runT: 0, lastView: 0, t: 3 },
      otro: { poster: false, seen: false, inOffice: false, t: 0, cd: 0 },
    },
    blackout: false, bo: { phase: 0, t: 0, dur: 0, note: 0, noteT: 0 },
    flicker: 0, bang: 0, breathT: 2, kitchenT: 3, behT: rnd(8, 16), heartT: 0, listenT: 0,
    ev: { next: rnd(18, 32), blip: 0, flash: null, ghost: null, posterFlash: 0, mirror: 0, stageShadow: 0, silence: 0, thud: 0, cool: 0 },
    watch: {}, run: { doors: 0, camSec: 0, near: 0, flinch: 0, events: 0, usedCam: false }, hintsShown: {}, hintT: 0, hintOn: false,
    jump: null, jumpT: 0, ended: false, callActive: false,
  };
}
function aiLevel(i) {
  const b = S.base[i]; if (b < 0) return 0; if (S.custom) return b;
  const h = hourOf(S), bonus = h >= 4 ? 3 : h >= 3 ? 2 : h >= 2 ? 1 : 0;
  if (b === 0 && S.night > 1) return 0;
  return Math.min(20, b + bonus);
}

/* ---------- Pantalla y utilidades de interfaz ---------- */
function fit() {
  const st = $('stage'), s = Math.min(innerWidth / W, innerHeight / H);
  st.style.width = Math.floor(W * s) + 'px'; st.style.height = Math.floor(H * s) + 'px'; st.style.setProperty('--u', s + 'px');
  K = clamp(s * Math.min(window.devicePixelRatio || 1, 2), .75, 1.25);
  cv.width = Math.round(W * K); cv.height = Math.round(H * K);
  GL.resize(); GL.invalidateMap(); if (typeof S !== 'undefined' && S && S.cam && use3D()) buildCamMap();
}
const use3D = () => GL.ok && CFG.quality !== 'classic';
function applyQuality() {
  if (CFG.quality !== 'classic' && !GL.ok) GL.init();
  GL.setQuality(CFG.quality); const g = $('gl'); if (g) g.style.display = use3D() ? '' : 'none';
}
addEventListener('resize', fit);
const SCREENS = ['menu', 'settings', 'archive', 'stats', 'pause', 'intro', 'over', 'win', 'end', 'custom'];
function show(id) { SCREENS.forEach(s => $(s).classList.toggle('on', s === id)); }
function hud(on) {
  if (!on) $('stage').classList.remove('cam-on');
  ['hud', 'ctrlL', 'ctrlR', 'camBtn'].forEach(i => $(i).classList.toggle('hidden', !on));
  if (!on) { $('camUI').classList.add('hidden'); endCall(); }
}
let toastT = null;
function toast(msg) { const t = $('toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 3500); }
function showHint(id, txt) {
  if (!CFG.hints || !S || S.hintsShown[id] || S.night > 2 || S.custom) return;
  S.hintsShown[id] = 1; const h = $('hint'); h.textContent = '💡 ' + txt; h.classList.add('on'); S.hintT = 6;
}
function find(id) {
  if (SAVE.secrets.includes(id)) return; SAVE.secrets.push(id); saveGame();
  const s = SECRETS.find(x => x.id === id); toast('✦ Has descubierto algo... (Archivo: «' + (s ? s.t : id) + '»)');
  A.sfx.chime && A.sfx.bell(0);
}

/* ---------- Llamadas (mp3 de ElevenLabs; si falta, voz del navegador) ---------- */
let subTimeout = null, callAudio = null, callNight = 0;
function speakFallback(txt) { try { speechSynthesis.cancel(); if (CFG.voices) { const u = new SpeechSynthesisUtterance(txt); u.lang = 'es-ES'; u.rate = .95; u.pitch = .85; u.volume = CFG.voice * CFG.master; speechSynthesis.speak(u); } } catch (e) {} }
function callVol() { return CFG.voices ? clamp(CFG.voice * CFG.master * 1.2, 0, 1) : 0; }
function startCall(txt, n) {
  endCall(); callNight = n; if (S) S.callActive = true;
  const el = $('subs'); el.textContent = '☎ ' + txt; el.style.display = CFG.subs ? 'block' : 'none';
  $('hang').classList.remove('hidden'); $('mute').classList.remove('hidden'); $('mute').textContent = CFG.voices ? '🔊' : '🔇';
  subTimeout = setTimeout(() => endCall(true), Math.max(9000, txt.length * 85));
  try {
    const a = new Audio('audio/call' + n + '.mp3'); callAudio = a; a.volume = callVol();
    a.addEventListener('loadedmetadata', () => { clearTimeout(subTimeout); subTimeout = setTimeout(() => endCall(true), a.duration * 1000 + 1200); });
    a.addEventListener('error', () => { if (callAudio === a) { callAudio = null; speakFallback(txt); } });
    const pr = a.play(); if (pr && pr.catch) pr.catch(() => { if (callAudio === a) { callAudio = null; speakFallback(txt); } });
  } catch (e) { callAudio = null; speakFallback(txt); }
}
function endCall(natural) {
  clearTimeout(subTimeout); if (S) S.callActive = false;
  $('subs').style.display = 'none'; $('hang').classList.add('hidden'); $('mute').classList.add('hidden');
  if (callAudio) { try { callAudio.pause(); } catch (e) {} callAudio = null; }
  try { speechSynthesis.cancel(); } catch (e) {}
  if (natural === true && callNight === 4 && mode === 'play') { find('s_call4'); setTimeout(() => { if (mode === 'play') A.sfx.step.kikon(-.9); setTimeout(() => A.sfx.door(-.9), 900); }, 700); }
}
$('hang').onclick = () => endCall();
$('mute').onclick = () => { CFG.voices = !CFG.voices; $('mute').textContent = CFG.voices ? '🔊' : '🔇'; if (callAudio) callAudio.volume = callVol(); if (!CFG.voices) try { speechSynthesis.cancel(); } catch (e) {} saveGame(); };

/* ---------- Flujo ---------- */
function toMenu() {
  mode = 'menu'; S = null; hud(false); A.stopAmbient(); A.setRoom(null); A.resume();
  $('bCont').classList.toggle('hidden', SAVE.max <= 1); $('bCont').textContent = 'Continuar · Noche ' + SAVE.max;
  $('bCustom').classList.toggle('hidden', !SAVE.beat); show('menu');
}
function startNight(n, isCustom) {
  A.init(); custom = !!isCustom; lastNight = n;
  S = newState(n, custom); Art.resetOffice(); mode = 'intro'; hud(false); A.stopAmbient();
  $('introN').textContent = custom ? 'Noche 7' : 'Noche ' + n; $('introT').textContent = TITLES[n] || ''; show('intro');
  setTimeout(() => {
    if (mode !== 'intro') return;
    show(null); mode = 'play'; hud(true); A.startAmbient(); A.setRoom(null); buildCamMap(); updateUI(true); last = performance.now();
    $('camBtn').disabled = false; $('camBtn').innerHTML = '▲ CÁMARAS <small>[ESPACIO]</small>';
    if (!custom) setTimeout(() => { if (mode === 'play' && S && !S.ended) startCall(CALLS[n], n); }, 1500);
    if (n === 1 && !custom) showHint('basic', 'Q/E cierran puertas · A/D encienden luces (mantén) · ESPACIO abre las cámaras. Todo gasta energía.');
  }, 3000);
}
function pauseGame() {
  if (mode !== 'play') return; mode = 'pause'; A.pause(); if (callAudio) callAudio.pause(); show('pause');
}
function resumeGame() {
  if (mode !== 'pause') return; show(null); mode = 'play'; A.resume(); if (callAudio) callAudio.play().catch(() => {}); last = performance.now();
}
function gameOver() {
  const who = S.jump, blk = S.blackout;
  mode = 'over'; hud(false);
  SAVE.stats.deaths++; SAVE.stats.killedBy[who] = (SAVE.stats.killedBy[who] || 0) + 1; SAVE.stats.playSec += S.t; saveGame();
  $('overTxt').textContent = who === 'otro' ? 'El juego se ha cerrado. No mires los pósters, Kike.' : NAMES[who] + ' te encontró. ' + QUOTES[who];
  $('overTip').textContent = '💡 ' + (blk ? TIPS.power : TIPS[who]);
  $('overStats').innerHTML = `<div><b>${(hourOf(S) || 12)} AM</b>hora</div><div><b>${Math.max(0, Math.ceil(S.power))}%</b>energía</div><div><b>${S.run.doors}</b>puertas</div><div><b>${fmtTime(S.run.camSec)}</b>en cámaras</div>`;
  show('over');
}
function kill(who) {
  if (!S || S.jump || S.ended) return;
  S.jump = who; S.jumpT = 0; mode = 'jump'; hud(false); A.stopAmbient(); A.setRoom(null); Scare.start(who);
}
function winNight() {
  if (S.ended) return; S.ended = true; mode = 'win'; hud(false); A.stopAmbient(); A.setRoom(null);
  const n = S.night, p = Math.max(0, Math.ceil(S.power));
  if (!S.custom) { SAVE.max = Math.max(SAVE.max, Math.min(6, n + 1)); SAVE.stats.nightsWon++; SAVE.stats.bestPower[n] = Math.max(SAVE.stats.bestPower[n] || 0, p); if (n >= 6) SAVE.beat = true; if (n === 1 && !S.run.usedCam) find('s_blind'); }
  else if (S.base.every(v => v === 20)) find('s_party');
  SAVE.stats.playSec += S.t; SAVE.stats.doors += S.run.doors; saveGame();
  $('winT').textContent = '5 AM'; $('winS').textContent = ''; $('winStats').innerHTML = ''; show('win');
  setTimeout(() => { $('winT').textContent = '6 AM'; A.sfx.chime(); $('winS').textContent = '¡Has sobrevivido, Kike!';
    $('winStats').innerHTML = `<div><b>${p}%</b>energía</div><div><b>${S.run.doors}</b>puertas</div><div><b>${fmtTime(S.run.camSec)}</b>en cámaras</div><div><b>${S.run.near}</b>sustos evitados</div>`; }, 1800);
  setTimeout(() => {
    if (S.custom) {
      mode = 'end'; show('end');
      $('epi').innerHTML = S.base.every(v => v === 20) ? '<p>20/20/20/20. Kike apaga él mismo la luz del escenario y aparece con el traje del almacén.</p><p><b>LA FIESTA DEL KIKOSO HA TERMINADO.</b></p><p>¿Fue un rescate... o una captura?</p>' : '<p>Has sobrevivido a tu propia fiesta personalizada. Ahora sube la dificultad...</p>';
    } else if (n >= 6) { mode = 'end'; show('end'); $('epi').innerHTML = EPILOGUE.map(p => '<p>' + p + '</p>').join(''); }
    else startNight(n + 1);
  }, 6200);
}

/* ---------- Controles ---------- */
function setDoor(side, v) {
  if (!S || mode !== 'play' || S.blackout || S.cam) return;
  const k = side === 'L' ? 'doorL' : 'doorR'; S[k] = v === undefined ? !S[k] : v; S.run.doors++; A.sfx.door(side === 'L' ? -.8 : .8); updateUI(true);
}
function setLight(side, v) {
  if (!S || mode !== 'play' || S.blackout || S.cam) return;
  const k = side === 'L' ? 'lightL' : 'lightR';
  if (S[k] === v) return; S[k] = v; updateUI(true); if (!v) return; A.sfx.click();
  const R = S.en.rubio, Ch = S.en.churri;
  // reacciones: Rubio se sobresalta con la luz; la Churri tararea; a veces la luz miente
  if (side === 'L' && R.loc === 'DOORL' && Math.random() < (S.night < 3 ? .3 : .2)) { R.hide = 1; R.loc = '2B'; R.prev = null; A.sfx.step.rubio(-.9); S.run.flinch++; S.flicker = 1; }
  else if (side === 'R' && Ch.loc === 'DOORR') A.sfx.hum(.8);
  else if (S.night >= 3 && !S.ev.flash && Math.random() < .045 + S.night * .008 && !S.ev.cool) {
    const atDoor = side === 'L' ? R.loc === 'DOORL' : (Ch.loc === 'DOORR' || S.en.kikon.loc === 'DOORR');
    if (!atDoor) { S.ev.flash = { side: side === 'L' ? -1 : 1, k: pick(['rubio', 'churri', 'kikon', 'pelus']), t: rnd(.14, .26) }; S.ev.cool = 40; S.glitch = 1; A.sfx.glitch(); S.run.events++; }
  }
}
function dismissOtro() { S.en.otro.inOffice = false; S.en.otro.cd = 30; }
function toggleCam() {
  if (!S || mode !== 'play' || S.blackout) return;
  S.cam = !S.cam; A.sfx.cam(); S.camAnim = 0; S.run.usedCam = S.run.usedCam || S.cam;
  if (S.cam) { S.lightL = S.lightR = false; if (S.en.otro.inOffice) dismissOtro(); A.setRoom(S.curCam); if (S.curCam === '2B' && S.en.otro.poster) S.en.otro.seen = true; }
  else { S.listen = false; A.setRoom(null); if (S.en.otro.poster && S.en.otro.seen) otroAppears(); }
  $('camUI').classList.toggle('hidden', !S.cam); $('stage').classList.toggle('cam-on', S.cam); if (S.cam) { osdKey = ''; buildCamMap(); } $('ctrlL').classList.toggle('hidden', S.cam); $('ctrlR').classList.toggle('hidden', S.cam);
  $('camBtn').innerHTML = S.cam ? '▼ BAJAR CÁMARAS <small>[ESPACIO]</small>' : '▲ CÁMARAS <small>[ESPACIO]</small>';
  updateUI(true);
}
function selectCam(id) {
  if (!S || !S.cam) return; S.curCam = id; S.camAnim = 0; S.listen = false; A.sfx.camSwitch(); A.setRoom(id);
  if (id === '2B' && S.en.otro.poster) S.en.otro.seen = true;
  if (use3D()) document.querySelectorAll('#camMap button').forEach(b => b.classList.toggle('sel', b.dataset.cam === id)); else buildCamMap();
  updateUI(true);
}
function toggleMap() { const m = $('camMap'); m.classList.toggle('big'); GL.invalidateMap(); A.sfx.click(); setTimeout(() => { GL.invalidateMap(); buildCamMap(); }, 330); buildCamMap(); }
function buildCamMap() {
  const m = $('camMap'); m.innerHTML = '';
  if (use3D()) { // plano isométrico en 3D (se dibuja en el canvas); aquí van las etiquetas y los botones
    const lay = GL.mapLayout();
    Object.keys(CAMS).forEach(id => {
      const p = lay[id], n = document.createElement('div'); n.className = 'rn'; n.textContent = p.n.toUpperCase(); n.style.left = p.label[0] * 100 + '%'; n.style.top = p.label[1] * 100 + '%'; m.appendChild(n);
      const b = document.createElement('button'); b.textContent = id; b.title = CAMS[id].n; b.dataset.cam = id; b.style.left = p.cam[0] * 100 + '%'; b.style.top = p.cam[1] * 100 + '%';
      if (S && S.curCam === id) b.classList.add('sel'); b.onclick = () => selectCam(id); m.appendChild(b);
    });
    const mb = document.createElement('button'); mb.id = 'mapBig'; mb.textContent = m.classList.contains('big') ? '⤡' : '⤢'; mb.title = 'Ampliar / reducir plano [M]'; mb.onclick = toggleMap; m.appendChild(mb);
    const o = document.createElement('div'); o.className = 'you'; o.innerHTML = '👤 TÚ ESTÁS AQUÍ<small>OFICINA</small>'; o.style.left = lay.YO.cam[0] * 100 + '%'; o.style.top = lay.YO.cam[1] * 100 + '%'; m.appendChild(o);
    for (const [dx, lbl] of [[-1, 'ZONA DE PELIGRO'], [1, 'ZONA DE PELIGRO']]) { const p = GL.projectPoint(dx * 5.7, 0, 11.2), d = document.createElement('div'); d.className = 'danger'; d.textContent = '⚠ ' + lbl; d.style.left = p[0] * 100 + '%'; d.style.top = p[1] * 100 + '%'; m.appendChild(d); }
    return;
  }
  const BW = 52, BH = 30, YO = [70, 200, 115, 34];
  const ctr = id => id === 'YO' ? [YO[0] + YO[2] / 2, YO[1] + YO[3] / 2] : [MAPPOS[id][0] + BW / 2, MAPPOS[id][1] + BH / 2];
  const NS = 'http://www.w3.org/2000/svg', svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', '0 0 230 240'); svg.setAttribute('class', 'edges');
  MAP_EDGES.forEach(([x, y]) => { const l = document.createElementNS(NS, 'line'), p1 = ctr(x), p2 = ctr(y); l.setAttribute('x1', p1[0]); l.setAttribute('y1', p1[1]); l.setAttribute('x2', p2[0]); l.setAttribute('y2', p2[1]); svg.appendChild(l); });
  m.appendChild(svg);
  Object.keys(CAMS).forEach(id => {
    const b = document.createElement('button'); b.textContent = id; b.title = CAMS[id].n; b.dataset.cam = id; b.classList.add('flat');
    b.style.left = `calc(var(--u) * ${MAPPOS[id][0]})`; b.style.top = `calc(var(--u) * ${MAPPOS[id][1]})`;
    if (S && S.curCam === id) b.classList.add('sel'); b.onclick = () => selectCam(id); m.appendChild(b);
  });
  const o = document.createElement('div'); o.className = 'you flat'; o.innerHTML = '👤 TÚ ESTÁS AQUÍ<br><small>OFICINA</small>';
  o.style.left = `calc(var(--u) * ${YO[0]})`; o.style.top = `calc(var(--u) * ${YO[1]})`; o.style.width = `calc(var(--u) * ${YO[2]})`; o.style.height = `calc(var(--u) * ${YO[3]})`; m.appendChild(o);
}
$('dL').onclick = () => setDoor('L'); $('dR').onclick = () => setDoor('R'); $('camBtn').onclick = toggleCam;
$('listen').onclick = () => { if (S && S.cam && S.curCam === '6') { S.listen = !S.listen; updateUI(true); } };
$('pauseBtn').onclick = pauseGame;
[['lL', 'L'], ['lR', 'R']].forEach(([id, side]) => {
  const b = $(id), on = e => { e.preventDefault(); setLight(side, true); }, off = e => { e.preventDefault(); setLight(side, false); };
  b.addEventListener('pointerdown', on); b.addEventListener('pointerup', off); b.addEventListener('pointerleave', off); b.addEventListener('pointercancel', off);
});
const KEYS = { q: () => setDoor('L'), e: () => setDoor('R'), ' ': toggleCam, m: () => { if (S && S.cam && use3D()) toggleMap(); } };
addEventListener('keydown', e => {
  if (e.repeat) return; const k = e.key.toLowerCase();
  if (k === ' ') e.preventDefault();
  if (mode === 'menu') { codeBuf = (codeBuf + e.key).slice(-4); if (codeBuf === '1997') { SAVE.custom.ai[4] = 20; SAVE.beat = true; find('s_1997'); toMenu(); } return; }
  if (k === 'escape' || k === 'p') { if (mode === 'play') pauseGame(); else if (mode === 'pause') resumeGame(); return; }
  if (mode !== 'play') return;
  if (KEYS[k]) KEYS[k](); else if (k === 'a') setLight('L', true); else if (k === 'd') setLight('R', true);
  else if (S && S.cam && /^[1-9]$/.test(k)) { const ids = Object.keys(CAMS); if (ids[+k - 1]) selectCam(ids[+k - 1]); }
});
addEventListener('keyup', e => { const k = e.key.toLowerCase(); if (k === 'a') setLight('L', false); if (k === 'd') setLight('R', false); });
document.addEventListener('visibilitychange', () => { if (document.hidden && mode === 'play') pauseGame(); });
let codeBuf = '';
// puntos calientes de la oficina (secretos y atajos)
let clicks = { poster: 0, rubio: 0, logo: 0 };
cv.addEventListener('pointermove', e => { const r = cv.getBoundingClientRect(); GL.setPointer((e.clientX - r.left) / r.width * 2 - 1, (e.clientY - r.top) / r.height * 2 - 1); });
cv.addEventListener('pointerdown', e => {
  if (mode !== 'play' || !S || S.cam || S.blackout) return;
  const r = cv.getBoundingClientRect(); let h = null;
  if (use3D()) h = GL.pick(e.clientX, e.clientY);
  else {
    const x = (e.clientX - r.left) / r.width * W, y = (e.clientY - r.top) / r.height * H, hit = (a, b, c, d) => x >= a && x <= c && y >= b && y <= d;
    h = hit(420, 280, 540, 360) ? 'monitor' : hit(390, 100, 570, 220) ? 'poster' : hit(270, 105, 362, 223) ? 'rubio' : hit(590, 112, 660, 168) ? 'drawing' : hit(660, 328, 700, 352) ? 'phone' : null;
  }
  if (h === 'monitor') toggleCam();
  else if (h === 'poster') { S.ev.posterFlash = .3; A.sfx.click(); if (++clicks.poster >= 5) find('s_poster'); }
  else if (h === 'rubio') { A.sfx.guitar(-.4); if (++clicks.rubio >= 7) find('s_rubio'); }
  else if (h === 'drawing' && S.night >= 5) { A.sfx.childLaugh(.3); find('s_drawing'); }
  else if (h === 'phone' && S.callActive) endCall();
});
$('logo').addEventListener('click', () => { A.init(); A.sfx.glitch(); if (++clicks.logo >= 7) { clicks.logo = 0; find('s_logo'); } });

function usage() { return 1 + S.doorL + S.doorR + S.lightL + S.lightR + (S.cam ? 1 : 0) + (S.listen ? 1 : 0); }
function updateUI(force) {
  if (!S) return;
  $('dL').classList.toggle('on', S.doorL); $('dR').classList.toggle('on', S.doorR); $('lL').classList.toggle('lit', S.lightL); $('lR').classList.toggle('lit', S.lightR);
  $('listen').classList.toggle('hidden', !(S.cam && S.curCam === '6')); $('listen').classList.toggle('on', S.listen);
  const h = hourOf(S); $('hour').textContent = (h === 0 ? 12 : h) + ' AM'; $('nightlbl').textContent = S.custom ? 'Noche 7' : 'Noche ' + S.night;
  const p = Math.max(0, Math.ceil(S.power)); $('pw').textContent = p; $('bars').textContent = '▮'.repeat(Math.min(6, usage()));
  $('pbar').style.width = p + '%'; $('pbar').style.background = p < 20 ? '#e55' : p < 45 ? '#ec5' : '#7e7';
  if (S.hintT > 0 && !force) { /* se gestiona en update */ }
}

/* ---------- IA de los Kikosos ---------- */
const roll = lvl => lvl > 0 && ri(1, 20) <= lvl;
const pickNext = w => { const l = ROUTE[w][S.en[w].loc]; return l ? pick(l) : null; };
function moveTo(w, to) {
  if (!to) return; const e = S.en[w], from = e.loc; e.prev = from; e.loc = to;
  const left = ['2A', '2B', '3', 'DOORL'].includes(to), pan = left ? -1 : 1;
  if (/^(2B|4B|DOOR)/.test(to)) A.sfx.step[w](pan * .9); else if (['2A', '4A', '3'].includes(to)) A.sfx.step[w](pan * .5);
  if (w === 'kikon') A.sfx.laugh(pan * .7);
  if (S.cam && (S.curCam === from || S.curCam === to)) S.glitch = .9;
  else if (/^DOOR/.test(to)) { S.glitch = .6; S.flicker = 1; } // al llegar a tu puerta, la oficina se distorsiona
}
function doorEnemy(w) {
  const left = w === 'rubio', closed = left ? S.doorL : S.doorR;
  if (!closed) return kill(w);
  S.en[w].loc = '1B'; S.en[w].prev = null; A.sfx.bang(left ? -.9 : .9); S.bang = .35; S.run.near++; SAVE.stats.near++;
  if (w === 'churri') S.power = Math.max(0, S.power - 1); // la Churri se come un poco de energía
}
function stepWalker(w, i) {
  const e = S.en[w], lvl = aiLevel(i);
  if (e.hide > 0) { e.hide--; return; }
  if (!roll(lvl)) return;
  if (e.loc.startsWith('DOOR')) return doorEnemy(w);
  if (w === 'churri' && e.loc === '6' && S.listen && !e.held) { e.held = true; return; } e.held = false;
  if (Math.random() < .12) return; // duda
  if (Math.random() < .09 && e.prev && e.loc !== '1A') { moveTo(w, e.prev); e.prev = null; return; } // retrocede
  moveTo(w, pickNext(w));
}
function updateEnemies(dt) {
  const E = S.en;
  for (const [w, i] of [['rubio', 0], ['churri', 1]]) {
    const e = E[w]; e.t -= dt; if (e.t > 0) continue;
    e.t = TICK[w] * rnd(.7, 1.3) * (w === 'rubio' && e.agit ? .65 : 1);
    if (w === 'rubio' && E.rubio.loc === 'DOORL' && S.doorL) { E.rubio.agit = Math.min(3, E.rubio.agit + .5); if (E.rubio.agit > 1) { A.sfx.bang(-.8); } } // golpea la puerta si le haces esperar
    stepWalker(w, i);
  }
  // Pelusón: avanza cuanto menos lo miras
  const P = E.pelus;
  if (S.base[2] >= 0) {
    P.lastView += dt; if (S.cam && S.curCam === '1C') P.lastView = 0;
    if (P.running) {
      P.runT -= dt;
      if (P.runT <= 0) {
        if (S.doorL) { P.hits++; S.power = Math.max(0, S.power - 2 * P.hits); A.sfx.bang(-.9); S.bang = .5; P.running = false; P.stage = ri(0, 1); S.run.near++; SAVE.stats.near++; }
        else kill('pelus');
      }
    } else {
      P.t -= dt;
      if (P.t <= 0) {
        P.t = TICK.pelus * rnd(.75, 1.3);
        if (P.lastView > 3 && roll(aiLevel(2))) { P.stage++; if (P.stage >= 3) { P.running = true; P.stage = 3; P.runT = S.doorL ? 2.4 : 3.2; A.sfx.step.pelus(-.6); } else A.sfx.bell(-.6); }
      }
      if (P.stage >= 1 && P.lastView > 6 && Math.random() < dt / 16) A.sfx.jingle(-.6);
    }
  }
  // Don Kikón: solo se mueve mientras miras las cámaras, y no cuando lo miras a él
  const Kk = E.kikon;
  if (S.base[3] >= 0) {
    Kk.t -= dt;
    if (Kk.t <= 0) {
      Kk.t = (S.power < 20 ? 2 : TICK.kikon) * rnd(.8, 1.2);
      const watched = S.cam && S.curCam === Kk.loc;
      if (S.cam && !watched && roll(aiLevel(3))) { if (Kk.loc === 'DOORR') doorEnemy('kikon'); else moveTo('kikon', pickNext('kikon')); }
    }
  }
  // El Otro Kike
  const O = E.otro; if (O.cd > 0) O.cd -= dt;
  const p = S.otroLvl !== null ? S.otroLvl * .0015 : OTRO_P[S.night];
  if (!O.poster && !O.inOffice && O.cd <= 0 && Math.random() < p * dt) { O.poster = true; O.seen = false; }
  if (O.inOffice) { O.t -= dt; if (O.t <= 0) kill('otro'); }
}
function otroAppears() {
  const O = S.en.otro; O.poster = false; O.seen = false; O.inOffice = true; O.t = 1.5; A.sfx.whisper(.3); A.sfx.glitch(); S.glitch = 1;
}
// comportamientos propios y señales sonoras de cada Kikoso
function ambientBehavior(dt) {
  const E = S.en;
  S.behT -= dt;
  if (S.behT <= 0) {
    S.behT = rnd(12, 26);
    if (E.rubio.loc === '1A' && aiLevel(0) > 0) A.sfx.guitar(-.4); // Rubio rasguea en el escenario
    else if (E.rubio.loc === '3') A.sfx.creak(-.6);
    else if (E.churri.loc === '5' || E.churri.loc === '1B') A.sfx.hum(.5);
  }
  S.breathT -= dt;
  if (S.breathT <= 0) {
    S.breathT = 2.2;
    if (E.rubio.loc === 'DOORL') { A.sfx.breath(-.9); showHint('breathL', 'Respiración a la izquierda: enciende la luz [A] y cierra la puerta [Q].'); }
    if (E.churri.loc === 'DOORR') { A.sfx.breath(.9); showHint('breathR', 'Algo respira a la derecha: luz [D] y puerta [E].'); }
    if (E.kikon.loc === 'DOORR') A.tone(70, 1.5, 'sine', .2, .9);
    if (E.pelus.stage >= 1 && S.night <= 2) showHint('pel', 'Pelusón se mueve cuando no lo miras: echa un vistazo a CAM 1C.');
    if (S.power < 30) showHint('pow', 'Poca energía: reduce el uso de puertas y cámaras.');
  }
  S.kitchenT -= dt;
  if (S.kitchenT <= 0) { S.kitchenT = 3.5; if (E.churri.loc === '6') { A.sfx.blender(.8); if (S.listen) A.sfx.hum(.8); } }
}

/* ---------- Eventos paranormales, falsas apariciones y silencios ---------- */
function runEvents(dt) {
  const ev = S.ev, n = S.night;
  for (const k of ['blip', 'posterFlash', 'mirror', 'stageShadow', 'cool']) if (ev[k] > 0) ev[k] -= dt;
  if (ev.flash && (ev.flash.t -= dt) <= 0) ev.flash = null;
  if (ev.ghost && (ev.ghost.t -= dt) <= 0) ev.ghost = null;
  if (ev.silence > 0 && (ev.silence -= dt) <= 0) { const p = pick([-.9, .9]); A.sfx.thud(p); A.sfx.step.kikon(p * .6); S.run.events++; }
  ev.next -= dt; if (ev.next > 0) return;
  ev.next = clamp(46 - n * 4.2, 12, 46) * rnd(.7, 1.3) / (S.intense ? 1.8 : 1);
  const opts = [['steps', 3], ['pipe', 2], ['creak', 2]];
  if (n >= 2) opts.push(['ghost', 3]);
  if (n >= 3) opts.push(['whisper', 2], ['silence', 2], ['child', 1.5], ['box', 1.5]);
  if (n >= 4) opts.push(['blip', 2], ['poster', 2], ['phone', 1]);
  const tot = opts.reduce((a, o) => a + o[1], 0); let r = Math.random() * tot, kind = opts[0][0];
  for (const o of opts) { if ((r -= o[1]) <= 0) { kind = o[0]; break; } }
  const side = pick([-1, 1]); S.run.events++;
  switch (kind) {
    case 'steps': A.sfx.step[pick(['rubio', 'churri', 'kikon'])](side * .8); break;
    case 'pipe': A.sfx.pipe(side * .7); break;
    case 'creak': A.sfx.creak(side * .6); break;
    case 'ghost': if (S.cam && S.curCam !== '6') { ev.ghost = { cam: S.curCam, k: pick(['rubio', 'churri', 'pelus', 'kikon']), x: rnd(250, 700), t: rnd(.25, .6) }; S.glitch = 1; A.sfx.staticBurst(.45); } else A.sfx.step.pelus(side * .6); break;
    case 'whisper': A.sfx.whisper(side * .8); break;
    case 'silence': A.duck(rnd(6, 11)); ev.silence = rnd(6, 11); break;
    case 'child': A.sfx.childLaugh(side * .9); break;
    case 'box': [0, 1, 2, 3, 4, 5].forEach(i => setTimeout(() => { if (mode === 'play') A.tone([262, 262, 294, 262, 349, 330][i], .5, 'triangle', .06, side * .8); }, i * 520)); break;
    case 'blip': ev.blip = rnd(.5, 1.1); A.sfx.power(); S.glitch = 1; break;
    case 'poster': ev.posterFlash = .35; A.sfx.glitch(); break;
    case 'phone': if (!S.callActive) A.sfx.phone(); break;
  }
}
function secretWatch(dt) {
  if (!S.cam) return; const id = S.curCam, h = hourOf(S), w = S.watch;
  w[id] = (w[id] || 0) + dt; S.run.camSec += dt;
  if (id === '1B' && S.t >= 5 * S.sph && w[id] > 2) find('s_cake');
  if (id === '3' && S.night >= 4 && w[id] > 8) find('s_suit');
  if (id === '1C' && S.night >= 3 && S.en.pelus.stage === 0 && w[id] > 12) find('s_bag');
  if (id === '5' && S.night >= 3 && h >= 3 && w[id] > 6 && S.ev.mirror <= 0 && !SAVE.secrets.includes('s_mirror')) { S.ev.mirror = 2.4; A.sfx.childLaugh(0); S.glitch = .8; setTimeout(() => find('s_mirror'), 900); }
  if (id === '1A' && S.night >= 3 && h >= 3 && w[id] > 5 && S.ev.stageShadow <= 0 && !SAVE.secrets.includes('s_stage')) { S.ev.stageShadow = 2.2; A.sfx.hum(0); S.glitch = .8; setTimeout(() => find('s_stage'), 900); }
}

/* ---------- Apagón ---------- */
function blackoutStep(dt) {
  const b = S.bo; b.t += dt;
  if (b.phase === 0 && b.t > rnd(3, 6)) { b.phase = 1; b.t = 0; b.dur = rnd(5, 20); b.note = 0; b.noteT = 0; A.sfx.step.kikon(-.4); }
  else if (b.phase === 1) { b.noteT -= dt; if (b.noteT <= 0) { b.noteT = .55; A.sfx.boxNote(b.note++, -.2); } S.flicker = Math.random() < .15 ? 1 : 0; if (b.t > b.dur) { b.phase = 2; b.t = 0; } }
  else if (b.phase === 2 && b.t > .8) kill('kikon');
}

/* ---------- Bucle de simulación ---------- */
function update(dt) {
  S.t += dt; S.camAnim = Math.min(1, S.camAnim + dt * 3); S.bang = Math.max(0, S.bang - dt); S.glitch = Math.max(0, S.glitch - dt * 1.6);
  if (S.t >= S.nightLen) return winNight();
  if (!S.blackout) {
    S.power -= (.1 * usage() * S.drain + (S.custom ? .04 : EXTRA_DRAIN[S.night])) * dt;
    if (S.power <= 0) {
      S.power = 0; S.blackout = true; S.doorL = S.doorR = S.lightL = S.lightR = false;
      if (S.cam) { S.cam = false; $('camUI').classList.add('hidden'); $('stage').classList.remove('cam-on'); $('ctrlL').classList.remove('hidden'); $('ctrlR').classList.remove('hidden'); $('camBtn').innerHTML = '▲ CÁMARAS <small>[ESPACIO]</small>'; }
      S.listen = false; A.sfx.power(); A.stopAmbient(); A.setRoom(null); $('camBtn').disabled = true;
    }
  }
  if (S.blackout) blackoutStep(dt);
  else { updateEnemies(dt); ambientBehavior(dt); runEvents(dt); secretWatch(dt); if (S.cam) A.roomTick(dt, S); }
  if (S.listen) { S.listenT += dt; if (S.listenT > 15 && S.night >= 2) find('s_kitchen'); }
  S.doorAnimL += ((S.doorL ? 1 : 0) - S.doorAnimL) * Math.min(1, dt * 12); S.doorAnimR += ((S.doorR ? 1 : 0) - S.doorAnimR) * Math.min(1, dt * 12);
  const danger = S.en.rubio.loc === 'DOORL' || S.en.churri.loc === 'DOORR' || S.en.kikon.loc === 'DOORR';
  if (S.lightL && S.en.rubio.loc === 'DOORL' || S.lightR && (S.en.churri.loc === 'DOORR' || S.en.kikon.loc === 'DOORR')) S.flicker = Math.random() < .25 ? 1 : 0; else if (!S.blackout) S.flicker = 0;
  S.heartT -= dt; if (danger && !S.blackout && S.heartT <= 0) { S.heartT = .85; A.sfx.heart(.25); }
  if (S.hintT > 0 && (S.hintT -= dt) <= 0) $('hint').classList.remove('on');
  uiT -= dt; if (uiT <= 0) { uiT = .1; updateUI(); }
}
let osdKey = '';
function osdTick() {
  const h = hourOf(S), mi = Math.floor((S.t % S.sph) / S.sph * 60), key = S.curCam + h + ':' + mi; if (key === osdKey) return; osdKey = key;
  $('osdCam').textContent = 'CAM ' + S.curCam; $('osdName').textContent = '· ' + CAMS[S.curCam].n; $('osdTime').textContent = 'NOCHE ' + (S.custom ? 7 : S.night) + ' · ' + String(h === 0 ? 12 : h).padStart(2, '0') + ':' + String(mi).padStart(2, '0') + ' AM';
}
function render(t, dt) {
  ctx.setTransform(K, 0, 0, K, 0, 0);
  if (use3D()) {
    ctx.clearRect(0, 0, W, H); GL.frame(S, t, dt);
    if (S.cam && !S.blackout) { osdTick(); if (S.curCam === '6') { ctx.fillStyle = '#05080a'; ctx.fillRect(0, 0, W, H); ctx.fillStyle = '#888'; ctx.font = 'bold 30px monospace'; ctx.textAlign = 'center'; ctx.fillText('SIN SEÑAL DE VÍDEO', 480, 250); ctx.font = '18px monospace'; ctx.fillText(S.listen ? '🔊 escuchando...' : 'pulsa «Escuchar cocina»', 480, 290); Art.noiseFx(ctx, .05 * CFG.fx); Art.scan(ctx, .5); } }
    return;
  }
  if (S.cam && !S.blackout) { Art.drawCam(ctx, S, t, S.curCam); Art.camFx(ctx, S, t, cv, K, S.glitch); }
  else {
    Art.drawOffice(ctx, S, t);
    if (S.glitch > .1) { Art.slices(ctx, cv, K, 4, 25 * S.glitch); Art.noiseFx(ctx, .3 * S.glitch * CFG.fx); }
    Art.noiseFx(ctx, .035 * CFG.fx); Art.scan(ctx, .25); Art.vignette(ctx, 1);
    if (S.bang > 0 && CFG.flash) { ctx.fillStyle = `rgba(255,255,255,${S.bang * .3})`; ctx.fillRect(0, 0, W, H); }
  }
}
function frame(now) {
  const dt = Math.min(.1, (now - last) / 1000); last = now; const t = now / 1000;
  ctx.setTransform(K, 0, 0, K, 0, 0);
  if (mode === 'play' && S) { update(dt); if (mode === 'play') render(t, dt); }
  else if (mode === 'jump' && S) { S.jumpT += dt; if (use3D()) { GL.jump(S, S.jump, S.jumpT, dt); Scare.overlay(ctx, S.jumpT, S.jump, dt); } else Scare.draw(ctx, S.jumpT, S.jump, cv, K, dt); if (S.jumpT >= Scare.dur(S.jump)) gameOver(); }
  else if (mode === 'pause') { /* se mantiene el último fotograma */ }
  else if (['menu', 'settings', 'archive', 'stats', 'custom'].includes(mode)) { if (use3D()) { ctx.clearRect(0, 0, W, H); GL.menu(t, dt); } else Art.drawMenu(ctx, t); }
  else { ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H); }
  if (SAVE && mode === 'play' && S) { /* tiempo jugado se acumula al terminar */ }
  requestAnimationFrame(frame);
}

/* ---------- Pantallas: menú, ajustes, archivo, estadísticas, noche 7 ---------- */
function setMode(m) { mode = m; show(m); }
function addRow(box, label, ctl, val) { const l = document.createElement('label'); l.textContent = label; box.append(l, ctl, val || document.createElement('span')); }
function slider(box, label, key, min, max, step, fmt) {
  const r = document.createElement('input'); r.type = 'range'; r.min = min; r.max = max; r.step = step; r.value = CFG[key];
  const v = document.createElement('span'); v.className = 'v'; const f = x => fmt ? fmt(x) : Math.round(x * 100) + '%'; v.textContent = f(CFG[key]);
  r.oninput = () => { CFG[key] = +r.value; v.textContent = f(CFG[key]); A.apply(); if (callAudio) callAudio.volume = callVol(); saveGame(); };
  addRow(box, label, r, v);
}
function check(box, label, key, after) {
  const c = document.createElement('input'); c.type = 'checkbox'; c.checked = !!CFG[key];
  c.onchange = () => { CFG[key] = c.checked; saveGame(); if (callAudio) callAudio.volume = callVol(); if (after) after(); }; addRow(box, label, c);
}
function buildSettings() {
  const b = $('setBox'); b.innerHTML = '';
  slider(b, 'Volumen general', 'master', 0, 1, .05); slider(b, 'Efectos de sonido', 'sfx', 0, 1, .05); slider(b, 'Ambiente', 'amb', 0, 1, .05); slider(b, 'Voces (llamadas)', 'voice', 0, 1, .05);
  check(b, 'Activar voces', 'voices'); check(b, 'Subtítulos', 'subs'); slider(b, 'Efectos de pantalla (ruido, interferencias)', 'fx', 0, 1, .05);
  const q = document.createElement('select'); [['auto', 'Automática'], ['high', 'Alta'], ['med', 'Media'], ['low', 'Baja'], ['classic', 'Clásica (2D)']].forEach(([v, n]) => { const o = document.createElement('option'); o.value = v; o.textContent = n; q.appendChild(o); });
  q.value = CFG.quality; q.onchange = () => { CFG.quality = q.value; saveGame(); applyQuality(); }; addRow(b, 'Calidad gráfica 3D', q, document.createElement('span'));
  check(b, 'Mostrar Kikosos en el plano (modo ayuda)', 'mapHelp'); check(b, 'Destellos intensos en los sustos', 'flash'); check(b, 'Pistas para novatos (noches 1-2)', 'hints');
}
function buildArchive() {
  const g = $('secretGrid'); g.innerHTML = ''; let n = 0;
  SECRETS.forEach(s => { const d = document.createElement('div'), got = SAVE.secrets.includes(s.id); if (got) n++; d.className = 'card' + (got ? '' : ' lock'); d.innerHTML = got ? `<b>${s.t}</b>${s.x}` : '<b>???</b>Aún no lo has encontrado.'; g.appendChild(d); });
  $('arcCount').textContent = `(${n}/${SECRETS.length})`;
}
function buildStats() {
  const s = SAVE.stats, b = $('statsBox'); b.innerHTML = '';
  const row = (l, v) => { const a = document.createElement('label'), c = document.createElement('span'); a.textContent = l; c.textContent = v; c.style.textAlign = 'right'; c.style.color = '#e8c64a'; b.append(a, c); };
  row('Noche alcanzada', SAVE.max + ' / 6'); row('Noches superadas', s.nightsWon); row('Muertes', s.deaths); row('Tiempo jugado', fmtTime(s.playSec));
  row('Puertas cerradas', s.doors); row('Sustos evitados', s.near);
  row('Mejor energía restante', [1, 2, 3, 4, 5, 6].map(n => n + ':' + (s.bestPower[n] != null ? s.bestPower[n] + '%' : '-')).join(' '));
  row('Te han matado', Object.keys(s.killedBy).map(k => NAMES[k] + ' ×' + s.killedBy[k]).join(' · ') || 'nadie... aún');
  row('Secretos', SAVE.secrets.length + ' / ' + SECRETS.length);
}
const PRESETS = [['Cumpleaños', [5, 5, 5, 5, 0]], ['Hora feliz', [10, 10, 10, 10, 5]], ['Fiesta del Kikoso', [20, 20, 20, 20, 10]], ['Caos total', [20, 20, 20, 20, 20]]];
function buildCustom() {
  const cc = SAVE.custom, pr = $('presets'), sl = $('sliders'), op = $('opts'); pr.innerHTML = sl.innerHTML = op.innerHTML = '';
  const inputs = [];
  ['Kiko Rubio', 'La Churri', 'Pelusón', 'Don Kikón', 'El Otro Kike'].forEach((nm, i) => {
    const l = document.createElement('label'); l.textContent = nm; const r = document.createElement('input'); r.type = 'range'; r.min = 0; r.max = 20; r.value = cc.ai[i];
    const v = document.createElement('span'); v.textContent = r.value; r.oninput = () => { cc.ai[i] = +r.value; v.textContent = r.value; saveGame(); }; inputs.push([r, v]); sl.append(l, r, v);
  });
  PRESETS.forEach(([nm, vals]) => { const b = document.createElement('button'); b.textContent = nm; b.onclick = () => { vals.forEach((x, i) => { cc.ai[i] = x; inputs[i][0].value = x; inputs[i][1].textContent = x; }); saveGame(); A.sfx.click(); }; pr.appendChild(b); });
  const sel = document.createElement('select'); [['1', 'Normal'], ['1.5', 'Rápido (x1,5)'], ['2', 'Brutal (x2)']].forEach(([v, t]) => { const o = document.createElement('option'); o.value = v; o.textContent = t; sel.appendChild(o); });
  sel.value = String(cc.drain); sel.onchange = () => { cc.drain = +sel.value; saveGame(); }; addRow(op, 'Consumo de energía', sel);
  const c1 = document.createElement('input'); c1.type = 'checkbox'; c1.checked = cc.fast; c1.onchange = () => { cc.fast = c1.checked; saveGame(); }; addRow(op, 'Noche rápida (40 s por hora)', c1);
  const c2 = document.createElement('input'); c2.type = 'checkbox'; c2.checked = cc.intense; c2.onchange = () => { cc.intense = c2.checked; saveGame(); }; addRow(op, 'Más fenómenos paranormales', c2);
}
// ---- botones ----
const sfxHover = () => { if (A.ready) A.sfx.uiHover(); };
document.addEventListener('pointerover', e => { if (e.target.tagName === 'BUTTON' && !e.target.disabled) sfxHover(); });
$('bNew').onclick = () => { A.init(); A.sfx.uiOk(); SAVE.max = 1; saveGame(); startNight(1); };
$('bCont').onclick = () => { A.init(); A.sfx.uiOk(); startNight(SAVE.max); };
$('bCustom').onclick = () => { A.init(); A.sfx.uiOk(); buildCustom(); setMode('custom'); };
$('bGo').onclick = () => startNight(7, true);
$('bArchive').onclick = () => { A.init(); buildArchive(); setMode('archive'); }; $('bArcBack').onclick = toMenu;
$('bStats').onclick = () => { A.init(); buildStats(); setMode('stats'); }; $('bStatsBack').onclick = toMenu;
$('bSettings').onclick = () => { A.init(); returnTo = 'menu'; buildSettings(); setMode('settings'); };
$('bPSet').onclick = () => { returnTo = 'pause'; buildSettings(); show('settings'); mode = 'pause'; };
$('bSetBack').onclick = () => { if (returnTo === 'pause') show('pause'); else toMenu(); };
$('bResume').onclick = resumeGame; $('bPMenu').onclick = toMenu;
$('bRetry').onclick = () => startNight(lastNight, custom);
$('bMenu1').onclick = $('bMenu2').onclick = $('bMenu3').onclick = toMenu;
$('bReset').onclick = () => { if (confirm('¿Borrar todo el progreso, secretos y estadísticas?')) { const d = DEFAULTS(), keep = SAVE.settings; Object.assign(SAVE, d); SAVE.settings = keep; Object.assign(keep, d.settings); saveGame(); A.apply(); buildStats(); toast('Progreso borrado'); } };

/* ---------- Arranque ---------- */
fit(); Art.init(); if (CFG.quality !== 'classic') GL.init(); applyQuality(); fit(); toMenu(); requestAnimationFrame(frame);
window.__kik = { GL, World, applyQuality, get S() { return S; }, get mode() { return mode; }, kill, startNight, find, SAVE: () => SAVE, update, winNight };
