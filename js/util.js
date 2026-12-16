'use strict';
/* Utilidades, datos de guardado y ajustes */
const $ = id => document.getElementById(id);
const W = 960, H = 540;
const rnd = (a, b) => a + Math.random() * (b - a);
const ri = (a, b) => Math.floor(rnd(a, b + 1));
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const pick = a => a[Math.floor(Math.random() * a.length)];
const lerp = (a, b, t) => a + (b - a) * t;
const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };

/* ---------- Guardado (versión 2, compatible con el formato antiguo {max, beat}) ---------- */
const SAVE_KEY = 'kikosos';
const DEFAULTS = () => ({
  v: 2, max: 1, beat: false,
  secrets: [],
  stats: { deaths: 0, nightsWon: 0, playSec: 0, bestPower: {}, killedBy: {}, doors: 0, near: 0 },
  custom: { ai: [10, 10, 10, 10, 10], drain: 1, fast: false, intense: false },
  settings: { master: 0.8, sfx: 1, amb: 0.8, voice: 1, voices: true, subs: true, fx: 1, flash: true, hints: true, quality: 'auto', mapHelp: false },
});
function deepMerge(base, o) {
  if (!o || typeof o !== 'object') return base;
  for (const k of Object.keys(base)) {
    if (!(k in o)) continue;
    const b = base[k], v = o[k];
    if (b && typeof b === 'object' && !Array.isArray(b)) base[k] = deepMerge(b, v);
    else if (Array.isArray(b)) { if (Array.isArray(v)) base[k] = v.slice(0, 64); }
    else if (typeof b === typeof v) base[k] = v;
  }
  return base;
}
let SAVE = DEFAULTS();
function loadSave() {
  for (const key of [SAVE_KEY, SAVE_KEY + '_bak']) {
    try {
      const raw = localStorage.getItem(key);
      if (!raw) continue;
      SAVE = deepMerge(DEFAULTS(), JSON.parse(raw));
      SAVE.max = clamp(SAVE.max | 0, 1, 6);
      return;
    } catch (e) { /* intentar copia de seguridad */ }
  }
}
function saveGame() {
  try {
    const prev = localStorage.getItem(SAVE_KEY);
    if (prev) localStorage.setItem(SAVE_KEY + '_bak', prev);
    localStorage.setItem(SAVE_KEY, JSON.stringify(SAVE));
  } catch (e) { /* sin almacenamiento: el juego sigue funcionando */ }
}
loadSave();
const CFG = SAVE.settings;

/* ---------- Texto ---------- */
const fmtTime = s => { s = Math.floor(s); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
