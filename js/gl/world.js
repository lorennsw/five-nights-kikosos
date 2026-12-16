'use strict';
/* El mundo 3D de Kikolandia: habitaciones, pasillos, oficina, luces, reflejos y personajes.
   1 unidad = 1 metro. X = este, Z = sur (el jugador está al sur), Y = arriba. */
const World = (() => {
  const H = 3.6, T = .3;
  const scene = new THREE.Scene();
  const walls = new THREE.Group(), roofs = new THREE.Group(), deco = new THREE.Group(), mapOnly = new THREE.Group();
  scene.add(walls, roofs, deco, mapOnly); mapOnly.visible = false;
  const flick = [], hot = [], lampsMat = [], mapRooms = {}, dyn = {};
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);

  /* ---------- Datos de salas ---------- */
  const RM = {
    '1A': { n: 'Escenario', box: [-8, -24, 8, -14], cam: { p: [-7.2, 3.1, -13.6], t: [.6, 1.4, -22], fov: 58 }, fog: [0x14070b, .034], hemi: [0x5a3344, 0x1a0d10, .55], exp: 1.15, focus: 9,
      key: { p: [0, 5, -17.5], t: [0, .6, -21.5], c: 0xffe8c0, i: 520, a: .62, d: 28 }, pts: [{ p: [-6, 3.3, -21], c: 0xff2a50, i: 120, d: 18 }, { p: [6, 3.3, -21], c: 0x2a66ff, i: 120, d: 18 }, { p: [0, 2.4, -15], c: 0xffd9a0, i: 22, d: 12 }],
      slots: [[-4, -21.2, .6], [0, -21.2, .6], [4, -21.2, .6]] },
    '1B': { n: 'Comedor / Bolera', box: [-8, -14, 8, 2], cam: { p: [-7, 3.0, 1.0], t: [2.5, .9, -9], fov: 64 }, fog: [0x0c1018, .028], hemi: [0x3a4560, 0x15110d, .5], exp: 1.2, focus: 10,
      key: { p: [0, 3.5, -5], t: [0, 0, -6], c: 0xffe4b8, i: 220, a: 1.0, d: 20 }, pts: [{ p: [-6, 2.6, -4], c: 0x33ffd0, i: 60, d: 14 }, { p: [6.5, 2.6, -9], c: 0xff3388, i: 70, d: 14 }, { p: [0, 3.2, -11], c: 0xff9a40, i: 30, d: 14 }],
      slots: [[-3, -8, 0], [2.6, -6.6, 0], [-.4, -4.2, 0]] },
    '1C': { n: 'Rincón de Premios', box: [-20, -8, -8, 2], cam: { p: [-8.7, 2.8, .8], t: [-18, 1.3, -4.2], fov: 62 }, fog: [0x120a1c, .034], hemi: [0x4a3068, 0x120a18, .55], exp: 1.2, focus: 10,
      key: { p: [-14, 3.5, -3], t: [-17, 0, -4], c: 0xffd8b0, i: 240, a: .9, d: 20 }, pts: [{ p: [-19, 2.6, -4], c: 0xaa55ff, i: 60, d: 12 }, { p: [-10, 2.4, -6], c: 0x55bbff, i: 28, d: 12 }, { p: [-14, 1, 1], c: 0xffcc88, i: 14, d: 8 }],
      slots: [[-14, -3, 0], [-12, -.5, 0]] },
    '2A': { n: 'Pasillo Oeste', box: [-12.5, 2, -1.8, 8], cam: { p: [-2.3, 2.9, 2.5], t: [-8.5, 1.1, 11], fov: 62 }, fog: [0x080b0f, .05], hemi: [0x2a3548, 0x0c0c0e, .4], exp: 1.2, focus: 11,
      key: { p: [-7, 3.4, 5.5], t: [-7, 0, 8], c: 0xcfe0ff, i: 200, a: 1.0, d: 20 }, pts: [{ p: [-12, 2.4, 3], c: 0xff2020, i: 28, d: 10 }, { p: [-3, 2.8, 12], c: 0x88aaff, i: 24, d: 12 }, { p: [-7, 1.2, 2.4], c: 0xffe0b0, i: 10, d: 8 }],
      slots: [[-7.4, 5.2, 0], [-5.4, 3.8, 0]] },
    '2B': { n: 'Esquina Oeste', box: [-12.5, 8, -1.8, 14.5], cam: { p: [-12, 2.9, 8.3], t: [-5.2, 1.2, 13], fov: 62 }, fog: [0x07090d, .055], hemi: [0x26303f, 0x0b0b0c, .4], exp: 1.25, focus: 9,
      key: { p: [-7.5, 3.4, 11], t: [-7, 0, 12.5], c: 0xcfe0ff, i: 220, a: 1.0, d: 20 }, pts: [{ p: [-3, 2.6, 13.6], c: 0xff2a20, i: 36, d: 10 }, { p: [-12, 2.4, 11], c: 0x7799ff, i: 22, d: 10 }, { p: [-7, 1.4, 9], c: 0xffe0b0, i: 10, d: 8 }],
      slots: [[-9.4, 11.8, 0], [-6.8, 12.6, 0], [-8, 10.2, 0]], doorSlot: [-3, 12.6, 0] },
    '3': { n: 'Almacén de Trajes', box: [-24.5, 2, -12.5, 12], cam: { p: [-13.2, 2.9, 3], t: [-22, 1.2, 9], fov: 64 }, fog: [0x0b0d0c, .045], hemi: [0x303c34, 0x0a0a09, .45], exp: 1.25, focus: 11,
      key: { p: [-18, 3.4, 6.5], t: [-18, 0, 7], c: 0xd8e8c8, i: 190, a: 1.1, d: 18 }, pts: [{ p: [-23, 2.4, 10], c: 0xff4a30, i: 26, d: 10 }, { p: [-14, 2.5, 10], c: 0x66aaff, i: 18, d: 10 }, { p: [-18, 1.2, 3.4], c: 0xffe0b0, i: 8, d: 8 }],
      slots: [[-18.6, 7.4, 0], [-21, 9, 0]] },
    '4A': { n: 'Pasillo Este', box: [1.8, 2, 12.5, 8], cam: { p: [2.3, 2.9, 2.5], t: [8.5, 1.1, 11], fov: 62 }, fog: [0x080b0f, .05], hemi: [0x2a3548, 0x0c0c0e, .4], exp: 1.2, focus: 11,
      key: { p: [7, 3.4, 5.5], t: [7, 0, 8], c: 0xcfe0ff, i: 200, a: 1.0, d: 20 }, pts: [{ p: [12, 2.4, 3], c: 0xff2020, i: 28, d: 10 }, { p: [3, 2.8, 12], c: 0x88aaff, i: 24, d: 12 }, { p: [7, 1.2, 2.4], c: 0xffe0b0, i: 10, d: 8 }],
      slots: [[7.4, 5.2, 0], [5.4, 3.8, 0]] },
    '4B': { n: 'Esquina Este', box: [1.8, 8, 12.5, 14.5], cam: { p: [12, 2.9, 8.3], t: [5.2, 1.2, 13], fov: 62 }, fog: [0x07090d, .055], hemi: [0x26303f, 0x0b0b0c, .4], exp: 1.25, focus: 9,
      key: { p: [7.5, 3.4, 11], t: [7, 0, 12.5], c: 0xcfe0ff, i: 220, a: 1.0, d: 20 }, pts: [{ p: [3, 2.6, 13.6], c: 0xff2a20, i: 36, d: 10 }, { p: [12, 2.4, 11], c: 0x7799ff, i: 22, d: 10 }, { p: [7, 1.4, 9], c: 0xffe0b0, i: 10, d: 8 }],
      slots: [[9.4, 11.8, 0], [6.8, 12.6, 0], [8, 10.2, 0]], doorSlot: [3, 12.6, 0] },
    '5': { n: 'Baños', box: [8, -8, 20, 2], cam: { p: [8.9, 2.7, -7.2], t: [15.5, 1.3, -.2], fov: 64 }, fog: [0x0a1214, .04], hemi: [0x3a5560, 0x0c1012, .55], exp: 1.2, focus: 9,
      key: { p: [14, 3.4, -3], t: [14, 0, -3], c: 0xdff4ff, i: 110, a: 1.1, d: 18 }, pts: [{ p: [19.4, 2.4, -3], c: 0x33ddcc, i: 40, d: 12 }, { p: [10, 2.4, -1], c: 0xff4466, i: 14, d: 8 }, { p: [14, 1.2, 1.4], c: 0xfff0d0, i: 8, d: 8 }],
      slots: [[14.2, -3.2, 0], [11.4, -4.6, 0]] },
    '6': { n: 'Cocina', box: [8, -24, 20, -8], cam: { p: [9, 3, -23], t: [15, 1.2, -13], fov: 64 }, fog: [0x0a0d0e, .04], hemi: [0x3a4a50, 0x0a0c0c, .5], exp: 1.2, focus: 9,
      key: { p: [14, 3.4, -16], t: [14, 0, -16], c: 0xe8f4ff, i: 220, a: 1.1, d: 18 }, pts: [{ p: [10, 2.4, -12], c: 0xffaa55, i: 30, d: 10 }, { p: [19, 2.4, -20], c: 0x6688ff, i: 14, d: 10 }, { p: [14, 1.2, -10], c: 0xfff0d0, i: 8, d: 8 }],
      slots: [[14, -16, 0], [16, -14, 0]] },
    'YO': { n: 'Oficina', box: [-5, 14.5, 5, 22.5] },
  };
  const OFFICE = { p: [0, 1.2, 20.4], t: [0, 1.5, 14.5], fov: 56 };
  const ORDER = ['1A', '1B', '1C', '2A', '2B', '3', '4A', '4B', '5', '6'];

  /* ---------- Materiales ---------- */
  const M = {};
  function std(o) { return new THREE.MeshStandardMaterial(o); }
  function initMats() {
    const tl = TX.tiles('#3d3f47', '#25262c'), th = TX.tiles('#2e3338', '#222629', '#0e0e0e', 4), tr = TX.tiles('#c9d6d8', '#a9bdbf', '#4a5a5c', 8), tk = TX.tiles('#7d868c', '#6a7378', '#2a2f32', 6), to = TX.tiles('#2a2b2e', '#1d1e21', '#0a0a0a', 4);
    const fl = (t, rough, metal, extra) => std(Object.assign({ map: t.map, roughnessMap: t.rough, bumpMap: t.bump, bumpScale: 1.4, roughness: rough, metalness: metal }, extra));
    M.fDining = fl(tl, 1, .1); M.fHall = fl(th, 1, .1); M.fRest = fl(tr, 1, .1); M.fKit = fl(tk, 1, .2); M.fOff = fl(to, 1, .1);
    M.fStage = std({ map: TX.wood('#6b4a2a', '#503620'), roughness: .35, metalness: .05 }); M.fCarpet = std({ map: TX.carpet(), roughness: 1 }); M.fConc = std({ map: TX.plain('#4a4c4e', 40, .7), roughness: .85 });
    M.fLane = std({ map: TX.wood('#a8793e', '#8f6430'), roughness: .12, metalness: .1 });
    M.wRed = std({ map: TX.stripes('#4a1822', '#3a1019'), roughness: .9 }); M.wDin = std({ map: TX.stripes('#2c3340', '#262c38', 12), roughness: .9 }); M.wPur = std({ map: TX.stripes('#3d1a5a', '#2e1245', 10), roughness: .95 });
    M.wHall = std({ map: TX.plain('#3a4348', 34, .8), roughness: .8 }); M.wTile = std({ map: TX.tiles('#d4dee0', '#c2d0d2', '#6a7a7c', 10).map, roughness: .22, metalness: .05 }); M.wSteel = std({ map: TX.metal('#8a939b'), roughness: .3, metalness: .85 });
    M.wOff = std({ map: TX.stripes('#5a5040', '#4e4536', 14), roughness: .9 }); M.wStore = std({ map: TX.plain('#444a44', 40, .8), roughness: .9 }); M.top = std({ color: 0x14141a, roughness: 1 });
    M.dark = std({ color: 0x111114, roughness: .7 }); M.ceil = std({ map: TX.plain('#2c2c32', 24, .6), roughness: .95 });
    M.metal = std({ map: TX.metal('#9aa2aa'), roughness: .28, metalness: 1 }); M.chrome = std({ color: 0xdfe6ee, roughness: .04, metalness: 1, flatShading: true });
    M.wood = std({ map: TX.wood('#5b3d22', '#47301c'), roughness: .5 }); M.plastic = c => std({ color: c, roughness: .35, metalness: .05 });
    M.glass = new THREE.MeshPhysicalMaterial({ color: 0xaaccdd, roughness: .04, metalness: 0, transparent: true, opacity: .16, envMapIntensity: .7, clearcoat: 1, clearcoatRoughness: .03, side: THREE.DoubleSide, depthWrite: false });
    M.door = std({ map: TX.steelDoor(), roughness: .38, metalness: .8 });
    M.cloth = std({ map: TX.stripes('#a02828', '#e8e0d0', 12), roughness: .95 }); M.curtain = std({ map: TX.stripes('#4a1c6b', '#38154f', 18), roughness: .9, side: THREE.DoubleSide });
    M.stageCurt = std({ map: TX.stripes('#7a1224', '#5a0c18', 20), roughness: .85, side: THREE.DoubleSide });
  }

  /* ---------- Constructores ---------- */
  function scaleBoxUV(geo, w, h, d, tile) {
    const uv = geo.attributes.uv, dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
    for (let f = 0; f < 6; f++) for (let v = 0; v < 4; v++) { const i = f * 4 + v; uv.setXY(i, uv.getX(i) * dims[f][0] / tile, uv.getY(i) * dims[f][1] / tile); }
    uv.needsUpdate = true;
  }
  function box(parent, w, h, d, mat, x, y, z, o = {}) {
    const g = new THREE.BoxGeometry(w, h, d); if (o.tile) scaleBoxUV(g, w, h, d, o.tile);
    const m = new THREE.Mesh(g, mat); m.position.set(x, y, z); if (o.ry) m.rotation.y = o.ry; m.castShadow = o.cast !== false; m.receiveShadow = o.recv !== false; parent.add(m); return m;
  }
  function wallSeg(axis, c, s, e, y0, y1, ma, mb) {
    if (e - s < .01) return; const len = e - s, hh = y1 - y0, mids = (s + e) / 2, my = (y0 + y1) / 2;
    const mats = [mb, ma, M.top, M.top, mb, ma]; // +x, -x, +y, -y, +z, -z  (ma = lado norte/oeste, mb = lado sur/este)
    const sx = axis === 'x' ? len : T, sz = axis === 'x' ? T : len, g = new THREE.BoxGeometry(sx, hh, sz); scaleBoxUV(g, sx, hh, sz, 3);
    const m = new THREE.Mesh(g, mats); m.position.set(axis === 'x' ? mids : c, my, axis === 'x' ? c : mids); m.castShadow = true; m.receiveShadow = true; walls.add(m);
  }
  function wall(axis, c, a0, a1, ma, mb, gaps = []) { // gaps: [desde, hasta, alto]
    let cur = a0; gaps.slice().sort((p, q) => p[0] - q[0]).forEach(([g0, g1, gh = 2.7]) => { wallSeg(axis, c, cur, g0, 0, H, ma, mb); wallSeg(axis, c, g0, g1, gh, H, ma, mb); cur = g1; }); wallSeg(axis, c, cur, a1, 0, H, ma, mb);
  }
  function floor(x0, z0, x1, z1, mat, tile = 2, y = 0) {
    const g = new THREE.PlaneGeometry(x1 - x0, z1 - z0), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * (x1 - x0) / tile, uv.getY(i) * (z1 - z0) / tile);
    const m = new THREE.Mesh(g, mat); m.rotation.x = -Math.PI / 2; m.position.set((x0 + x1) / 2, y, (z0 + z1) / 2); m.receiveShadow = true; scene.add(m); return m;
  }
  function roof(x0, z0, x1, z1) {
    const g = new THREE.PlaneGeometry(x1 - x0, z1 - z0), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * (x1 - x0) / 3, uv.getY(i) * (z1 - z0) / 3);
    const m = new THREE.Mesh(g, M.ceil); m.rotation.x = Math.PI / 2; m.position.set((x0 + x1) / 2, H, (z0 + z1) / 2); roofs.add(m);
  }
  function cyl(parent, r, h, mat, x, y, z, o = {}) { const m = new THREE.Mesh(new THREE.CylinderGeometry(o.r2 === undefined ? r : o.r2, r, h, o.seg || 20), mat); m.position.set(x, y, z); if (o.rx) m.rotation.x = o.rx; if (o.rz) m.rotation.z = o.rz; m.castShadow = true; m.receiveShadow = true; parent.add(m); return m; }
  function sph(parent, r, mat, x, y, z, o = {}) { const m = new THREE.Mesh(new THREE.SphereGeometry(r, o.seg || 20, o.seg ? o.seg - 4 : 14), mat); m.position.set(x, y, z); if (o.sy) m.scale.y = o.sy; m.castShadow = true; parent.add(m); return m; }
  function emis(col, k = 2.2) { const m = new THREE.MeshBasicMaterial({ color: new THREE.Color(col).multiplyScalar(k), toneMapped: false }); return m; }
  function plane(parent, w, h, mat, x, y, z, ry = 0, o = {}) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat); m.position.set(x, y, z); m.rotation.y = ry; if (o.rx) m.rotation.x = o.rx; m.receiveShadow = !!o.recv; parent.add(m); return m; }
  function neon(txt, col, x, y, z, w, h, ry = 0, font) {
    const s = TX.neonText(txt, col, 512, Math.round(512 * h / w), font), mat = new THREE.MeshBasicMaterial({ map: s.tex, transparent: true, toneMapped: false, depthWrite: false, color: new THREE.Color(2.2, 2.2, 2.2) });
    const m = plane(deco, w, h, mat, x, y, z, ry); flick.push({ mat, base: 2.2, rate: 5 + Math.random() * 6, broken: Math.random() < .35, ph: Math.random() * 9, set: v => mat.color.setScalar(v) }); return m;
  }
  function tube(col, pts, r = .03) { // tubo de neón
    const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => V3(...p))), 24, r, 6), emis(col, 2.6)); deco.add(m); flick.push({ mat: m.material, base: 2.6, rate: 4 + Math.random() * 5, broken: Math.random() < .3, ph: Math.random() * 9, set: v => m.material.color.set(col).multiplyScalar(v) }); return m;
  }
  function lampPanel(x, y, z, w = 1.6, d = .5, col = 0xfff2d0, ro = 0) { // lámpara fluorescente de techo
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, .08, d), emis(col, 1.7)); m.position.set(x, y, z); m.rotation.y = ro; roofs.add(m); lampsMat.push(m.material);
    flick.push({ mat: m.material, base: 1.7, rate: 7 + Math.random() * 7, broken: Math.random() < .5, ph: Math.random() * 9, set: v => m.material.color.set(col).multiplyScalar(v) }); return m;
  }
  function cone(x, y, z, r, h, col, op, tex) { // cono de luz volumétrica (niebla iluminada)
    const g = new THREE.ConeGeometry(r, h, 24, 1, true), m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, alphaMap: tex, toneMapped: false }));
    m.position.set(x, y - h / 2, z); deco.add(m); return m;
  }

  /* ---------- Construcción del local ---------- */
  let coneTex;
  function build() {
    initMats(); coneTex = TX.gradientMask(8, 64, [[0, 0], [.5, .6], [1, 1]]);
    /* suelos */
    floor(-8, -14, 8, 2, M.fDining, 4); floor(-8, -24, 8, -14, M.fDining, 4); floor(-20, -8, -8, 2, M.fCarpet, 2);
    floor(-12.5, 2, -1.8, 14.5, M.fHall, 4); floor(1.8, 2, 12.5, 14.5, M.fHall, 4); floor(-24.5, 2, -12.5, 12, M.fConc, 3);
    floor(8, -8, 20, 2, M.fRest, 4); floor(8, -24, 20, -8, M.fKit, 4); floor(20, -21, 23, 8, M.fConc, 3); floor(12.5, 5, 20, 8, M.fConc, 3);
    floor(-5, 14.5, 5, 22.5, M.fOff, 3); floor(-1.8, 2, 1.8, 14.5, M.fConc, 3);
    floor(-7, -23.9, 7, -19, M.fStage, 2, .6).receiveShadow = true; // tarima del escenario (suelo a .6 m)
    box(scene, 14, .6, 5, M.wood, 0, .3, -21.5, { tile: 2 }); // frente de la tarima
    floor(-7, -23.9, 7, -19, M.fStage, 2, .61);
    floor(-7.6, -10.6, -4.2, -1, M.fLane, 2, .012); // pista de bolos
    /* techos con lámparas */
    [[-8, -24, 8, 2], [-20, -8, -8, 2], [-12.5, 2, -1.8, 14.5], [1.8, 2, 12.5, 14.5], [-24.5, 2, -12.5, 12], [8, -8, 20, 2], [8, -24, 20, -8], [-5, 14.5, 5, 22.5], [-1.8, 2, 1.8, 14.5], [20, -21, 23, 8]].forEach(r => roof(...r));
    /* ---- paredes exteriores y divisiones ---- */
    // Escenario / comedor
    wall('x', -24, -8, 8, M.wRed, M.wRed); wall('z', -8, -24, -14, M.wRed, M.wRed); wall('z', 8, -24, -14, M.wRed, M.wDin);
    wall('z', -8, -14, 2, M.wPur, M.wDin, [[-3.2, -.2, 2.7]]); // pared oeste del comedor: hueco hacia Premios + ventanal
    wall('z', 8, -14, -8, M.wSteel, M.wDin, [[-13, -10.5, 2.5]]); wall('z', 8, -8, 2, M.wTile, M.wDin, [[-3.6, -1, 2.5]]); // este: cocina y baños
    wall('x', 2, -8, 8, M.wDin, M.wHall, [[-7, -4.5, 2.5], [4.5, 7, 2.5]]); // sur del comedor, a los pasillos
    // Rincón de Premios
    wall('x', -8, -20, -8, M.wPur, M.wPur); wall('z', -20, -8, 2, M.wPur, M.wPur); wall('x', 2, -20, -8, M.wPur, M.wHall, [[-12.5, -9.5, 2.5]]);
    // Pasillos oeste y este
    wall('z', -12.5, 2, 14.5, M.wHall, M.wHall, [[4, 6.8, 2.5]]); wall('z', 12.5, 2, 14.5, M.wHall, M.wHall, [[5, 7.8, 2.5]]);
    wall('x', 2, -12.5, -8, M.wHall, M.wHall); wall('x', 2, 8, 12.5, M.wHall, M.wHall, [[9, 11.5, 2.5]]);
    wall('z', -1.8, 2, 14.5, M.wHall, M.wHall); wall('z', 1.8, 2, 14.5, M.wHall, M.wHall);
    wall('x', 14.5, -12.5, -5, M.wHall, M.wHall); wall('x', 14.5, 5, 12.5, M.wHall, M.wHall);
    // Almacén
    wall('x', 2, -24.5, -12.5, M.wStore, M.wStore); wall('x', 12, -24.5, -12.5, M.wStore, M.wStore); wall('z', -24.5, 2, 12, M.wStore, M.wStore);
    // Baños y cocina
    wall('z', 20, -24, 2, M.wSteel, M.wTile, [[-20.4, -17.6, 2.5]]); wall('x', -24, 8, 20, M.wSteel, M.wSteel); wall('x', -8, 8, 20, M.wSteel, M.wTile); wall('x', 2, 12.5, 20, M.wTile, M.wHall);
    // Pasillo de servicio
    wall('z', 23, -21, 8, M.wHall, M.wHall); wall('x', -21, 20, 23, M.wHall, M.wHall); wall('x', 8, 12.5, 23, M.wHall, M.wHall); wall('x', 5, 12.5, 20, M.wHall, M.wHall);
    // Oficina
    wall('z', -5, 14.5, 22.5, M.wOff, M.wOff); wall('z', 5, 14.5, 22.5, M.wOff, M.wOff); wall('x', 22.5, -5, 5, M.wOff, M.wOff);
    wall('x', 14.5, -5, 5, M.wHall, M.wOff, [[-4.2, -1.8, 2.7], [1.8, 4.2, 2.7]]);
    buildStage(); buildDining(); buildPrizes(); buildHalls(); buildStorage(); buildRestrooms(); buildKitchen(); buildOffice(); buildMapLayer();
    // ventanal con cristal entre comedor y Premios
    box(deco, .05, 2.7, 3.0, M.glass, -8, 1.35, -4.7, { cast: false, recv: false });
    for (const y of [.02, 1.35, 2.7]) box(deco, .1, .08, 3.0, M.metal, -8, y + .04, -4.7);
    for (const z of [-6.2, -3.2]) box(deco, .1, 2.7, .08, M.metal, -8, 1.35, z);
    /* reflejo planar sobre todos los suelos lisos */
    buildReflector();
    /* personajes */
    for (const k of ['rubio', 'churri', 'pelus', 'kikon', 'otro']) { const c = Chars.make(k); c.root.visible = false; scene.add(c.root); dyn[k] = c; }
    buildLights(); buildDust();
  }

  function buildStage() {
    // telón de fondo y laterales
    plane(deco, 14, 3.4, M.stageCurt, 0, 2.3, -23.7, 0);
    for (let i = 0; i < 2; i++) { const d = i ? 1 : -1; const c = box(deco, .4, 3.4, 4.8, M.stageCurt, d * 7.2, 2.3, -21.5); }
    box(deco, 14.6, .5, .5, M.stageCurt, 0, 4.0, -19.2); // cenefa
    neon('★ KIKOLANDIA ★', '#ffd84a', 0, 3.05, -23.6, 7.5, 1.1); neon('PIZZAS · BOLERA · CUMPLEAÑOS', '#ff7a7a', 0, 2.35, -23.6, 6, .55, 0, 'bold 38px "Courier New",monospace');
    // bafles, focos y guirnaldas luminosas
    for (const x of [-6.2, 6.2]) { box(deco, .9, 1.4, .8, M.dark, x, 1.3, -23); sph(deco, .22, M.metal, x, 1.5, -22.58); }
    for (const [x, col] of [[-5, 0xff2a50], [0, 0xffe8c0], [5, 0x2a66ff]]) { cyl(deco, .22, .5, M.dark, x, 3.35, -19.8, { rx: .4 }); const l = new THREE.Mesh(new THREE.CircleGeometry(.18, 16), emis(col, 2.4)); l.position.set(x, 3.2, -19.6); l.rotation.x = .4 + Math.PI; l.rotation.set(2.9, 0, 0); deco.add(l); lampsMat.push(l.material); cone(x, 3.2, -19.7, 1.5, 3, col, .05, coneTex); }
    box(deco, 14, .12, .12, M.metal, 0, 3.55, -19.7);
    // bombillas de feria en el borde de la tarima
    for (let i = -6; i <= 6; i++) { const b = sph(deco, .06, emis(i % 2 ? 0xffcf6a : 0xff6a6a, 2.4), i * 1.1, .72, -19.0, { seg: 10 }); flick.push({ mat: b.material, base: 2.4, rate: 2 + (i + 6) * .15, broken: false, ph: i, set: v => b.material.color.set(i % 2 ? 0xffcf6a : 0xff6a6a).multiplyScalar(v) }); }
    // silueta del evento «stageShadow» (alguien con una tarta)
    const sh = new THREE.Group(); const dk = new THREE.MeshBasicMaterial({ color: 0x000000 }); box(sh, .6, 1.5, .4, dk, 0, .75, 0); sph(sh, .28, dk, 0, 1.75, 0); box(sh, .5, .12, .4, new THREE.MeshBasicMaterial({ color: 0x151515 }), .35, 1.05, .35);
    for (const x of [-.09, .09]) sph(sh, .035, emis(0xffffff, 2), x, 1.78, .26, { seg: 8 }); sh.position.set(2.2, .6, -22.2); sh.visible = false; scene.add(sh); dyn.stageShadow = sh;
    // globos
    for (const [x, z, c] of [[-6.6, -22.5, 0xaa3333], [-6.1, -22.9, 0x3355aa], [6.7, -22.4, 0x33aa55], [6.2, -22.8, 0xaa3333]]) { sph(deco, .32, std({ color: c, roughness: .12, metalness: .1 }), x, 2.6 + Math.sin(x) * .2, z, { sy: 1.2 }); }
  }

  function table(x, z, ry) {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry || 0; deco.add(g);
    box(g, 3, .08, 1.1, M.cloth, 0, .78, 0, { tile: 1 }); for (const sx of [-1.3, 1.3]) for (const sz of [-.4, .4]) cyl(g, .05, .76, M.metal, sx, .38, sz);
    for (const sx of [-1, 0, 1]) { // platos, vasos con reflejos y gorritos
      cyl(g, .22, .03, M.plastic(0xeeeeee), sx, .84, .3); cyl(g, .06, .16, M.glass, sx + .3, .9, .1);
      const hat = new THREE.Mesh(new THREE.ConeGeometry(.1, .24, 10), M.plastic([0xcc3333, 0x3366cc, 0xddaa33][sx + 1])); hat.position.set(sx - .2, .94, -.25); hat.rotation.z = (sx + 1) * .3 - .3; deco.add(hat); g.add(hat);
    }
    for (const sz of [-.85, .85]) for (const sx of [-1, 1]) { const c = new THREE.Group(); c.position.set(sx, 0, sz); g.add(c); box(c, .5, .06, .5, M.plastic(0xb03030), 0, .46, 0); box(c, .5, .5, .05, M.plastic(0xb03030), 0, .72, sz > 0 ? .22 : -.22); for (const a of [-.2, .2]) for (const b of [-.2, .2]) cyl(c, .025, .44, M.metal, a, .22, b); }
    return g;
  }
  function arcade(x, z, ry, col) {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; deco.add(g);
    box(g, .9, 1.9, .8, M.plastic(0x16202e), 0, .95, 0); box(g, .9, .3, .5, M.plastic(0x16202e), 0, 1.05, .45).rotation.x = -.3;
    const sc = new THREE.Mesh(new THREE.PlaneGeometry(.7, .55), emis(col, 1.9)); sc.position.set(0, 1.4, .405); g.add(sc); lampsMat.push(sc.material);
    const gl = new THREE.Mesh(new THREE.PlaneGeometry(.74, .6), M.glass); gl.position.set(0, 1.4, .42); g.add(gl); box(g, .9, .22, .1, emis(col, 1.4), 0, 1.78, .38);
    flick.push({ mat: sc.material, base: 1.9, rate: 12, broken: false, ph: Math.random() * 9, set: v => sc.material.color.set(col).multiplyScalar(v * (.85 + Math.random() * .3)) });
    return g;
  }
  function buildDining() {
    table(-1.3, -8, .02); table(2.8, -4.3, 0); table(2.4, -11, 0);
    // recreativas pegadas a la pared este
    arcade(7.4, -12, -Math.PI / 2, 0x22aa66); arcade(7.4, -10.8, -Math.PI / 2, 0xaa4422); arcade(7.4, -5, -Math.PI / 2, 0x4466cc);
    // pista de bolera: bolos y retorno
    for (let r = 0; r < 4; r++) for (let c = 0; c <= r; c++) { const p = new THREE.Group(); p.position.set(-5.9 + (c - r / 2) * .22, 0, -10.4 - r * .2); deco.add(p); cyl(p, .06, .28, M.plastic(0xeeeeee), 0, .2, 0, { r2: .04 }); sph(p, .07, M.plastic(0xeeeeee), 0, .42, 0); cyl(p, .062, .03, M.plastic(0xcc2222), 0, .3, 0, { r2: .06 }); }
    box(deco, 3.4, .12, .12, M.metal, -5.9, .06, -10.6); sph(deco, .12, M.plastic(0x1c4aa8), -6.5, .14, -2); sph(deco, .12, M.plastic(0xa81c3a), -5.2, .14, -1.4);
    box(deco, 3.4, .5, 3, M.dark, -5.9, .25, -11.8); neon('BOLERA ▸ PISTAS 1-4', '#33e0ff', -5.9, 2.6, -13.9, 4.6, .6, 0, 'bold 44px "Courier New",monospace');
    tube(0x33e0ff, [[-7.6, 2.2, -13.8], [-4.2, 2.2, -13.8]], .03); tube(0xff3a8a, [[7.9, 1.9, -8], [7.9, 2.9, -4], [7.9, 1.9, -1]], .035);
    neon('PIZZA', '#ff5a3a', 7.85, 2.4, -2, 1.8, .6, -Math.PI / 2, 'bold 50px "Courier New",monospace');
    // bola de espejos (cromada: refleja el entorno y chispea)
    const ball = new THREE.Mesh(new THREE.IcosahedronGeometry(.5, 1), M.chrome); ball.position.set(0, 3.05, -8); deco.add(ball); cyl(deco, .01, .6, M.metal, 0, 3.4, -8); dyn.ball = ball;
    for (const [x, z] of [[-4, -4], [4, -9], [-3, -13]]) lampPanel(x, H - .06, z, 1.4, .5); lampPanel(0, H - .06, -2, 1.6, .5, 0xcfe8ff); lampPanel(0, H - .06, -17, 1.6, .5);
    // tarta de cumpleaños (aparece al final de la noche)
    const cake = new THREE.Group(); cake.position.set(2.8, .82, -4.3); deco.add(cake); cyl(cake, .3, .22, M.plastic(0xf0e8d0), 0, .11, 0); cyl(cake, .26, .18, M.plastic(0xe8a0b8), 0, .31, 0);
    for (const x of [-.1, 0, .1]) { cyl(cake, .012, .1, M.plastic(0xffeeaa), x, .45, 0); sph(cake, .02, emis(0xffaa22, 3), x, .52, 0, { seg: 8 }); } cake.visible = false; dyn.cake = cake;
    // charcos y restos
    for (const [x, z] of [[-1, 0], [3, -2]]) { const p = new THREE.Mesh(new THREE.CircleGeometry(.6, 20), new THREE.MeshStandardMaterial({ color: 0x0a0c10, roughness: .02, metalness: .3, transparent: true, opacity: .6 })); p.rotation.x = -Math.PI / 2; p.position.set(x, .006, z); scene.add(p); }
    for (let i = 0; i < 14; i++) { const t = new THREE.Mesh(new THREE.PlaneGeometry(.1, .05), M.plastic([0xcc3333, 0x3366cc, 0xddaa33][i % 3])); t.rotation.x = -Math.PI / 2; t.rotation.z = Math.random() * 6; t.position.set((Math.random() - .5) * 12, .012, -12 + Math.random() * 12); deco.add(t); } // confeti
    // guirnalda
    for (let i = 0; i < 16; i++) { const x = -7.6 + i; const f = new THREE.Mesh(new THREE.ConeGeometry(.11, .28, 3), M.plastic([0xaa3333, 0x33aa55, 0x3355aa, 0xccaa33][i % 4])); f.rotation.x = Math.PI; f.position.set(x, 3.28 - Math.sin(i / 15 * Math.PI) * .25, -1.6); deco.add(f); }
  }

  function buildPrizes() {
    // cortina morada del fondo (donde se esconde Pelusón)
    const pu = new THREE.Group(); pu.position.set(-19.5, 0, -4.3); deco.add(pu);
    const cl = box(pu, .12, 3.2, 2.0, M.curtain, 0, 1.7, -1.1), cr = box(pu, .12, 3.2, 2.0, M.curtain, 0, 1.7, 1.1); dyn.curtL = cl; dyn.curtR = cr; dyn.curtBase = [-1.1, 1.1];
    box(pu, .2, .1, 5, M.metal, 0, 3.35, 0); const back = box(pu, .1, 3.2, 4.5, M.dark, .15, 1.7, 0); back.receiveShadow = false;
    const eye1 = sph(pu, .07, emis(0xffee22, 3), .35, 1.9, -.4, { seg: 10 }), eye2 = sph(pu, .07, emis(0xffee22, 3), .35, 1.9, .4, { seg: 10 }); dyn.curtEyes = [eye1, eye2];
    neon('★ RINCÓN DE PREMIOS ★', '#ffd8a0', -19.55, 3.45, -4.3, 5, .45, Math.PI / 2, 'bold 34px "Courier New",monospace');
    // estanterías con premios
    for (const z of [-7.4, .6]) { const s = new THREE.Group(); s.position.set(-14, 0, z); deco.add(s); box(s, 4.5, 2.2, .45, M.wood, 0, 1.1, 0); for (let r = 0; r < 3; r++) { box(s, 4.5, .06, .5, M.dark, 0, .5 + r * .7, 0); for (let b = 0; b < 5; b++) box(s, .5, .4, .35, M.plastic([0xaa3333, 0x3355aa, 0xccaa33][(b + r) % 3]), -1.8 + b * .9, .73 + r * .7, .02); } }
    // vitrina de cristal con premios (refleja neones)
    const vit = new THREE.Group(); vit.position.set(-11, 0, -1.8); deco.add(vit); box(vit, 2, .8, .8, M.dark, 0, .4, 0); box(vit, 2, 1, .8, M.glass, 0, 1.3, 0, { cast: false }); for (let i = 0; i < 4; i++) sph(vit, .14, M.plastic([0xdd3333, 0x3366dd, 0xddbb33, 0x33bb66][i]), -.7 + i * .45, 1.05, 0);
    box(vit, 2.05, .06, .85, M.metal, 0, 1.82, 0);
    // bolsa de Kikín sobre el mostrador (se ve si miras mucho rato)
    const bag = new THREE.Mesh(new THREE.BoxGeometry(.3, .22, .08), new THREE.MeshStandardMaterial({ map: TX.sign(128, 96, (g, W, H) => { g.fillStyle = '#ddd'; g.fillRect(0, 0, W, H); g.fillStyle = '#a22'; g.font = 'bold 13px monospace'; g.textAlign = 'center'; g.fillText('BOLSA DE', 64, 40); g.fillText('KIKÍN', 64, 60); }).tex, roughness: .8 })); bag.position.set(-12.2, .88, -1.8); bag.visible = false; deco.add(bag); dyn.bag = bag;
    lampPanel(-14, H - .06, -3, 1.6, .5, 0xffe0c0); lampPanel(-10, H - .06, -5, 1.4, .5, 0xd8c0ff);
    for (const [x, y, z, c] of [[-9, 3, 0, 0xaa55ff], [-19, 3, -8, 0x55bbff]]) { const b = sph(deco, .26, std({ color: c, roughness: .1, metalness: .2 }), x, 2.3, z + (z < 0 ? .6 : -.6), { sy: 1.2 }); }
  }

  function buildHalls() {
    for (const s of [-1, 1]) {
      const cx = s * 7.1;
      // tuberías, cableado y luz de emergencia
      for (let i = 0; i < 2; i++) cyl(deco, .07, 10.5, M.metal, s * (11.5 - i * .35), 3.35 - i * .15, 8.2, { rx: Math.PI / 2 });
      const em = new THREE.Mesh(new THREE.BoxGeometry(.5, .16, .08), emis(0xff2a1a, 2.4)); em.position.set(s * 12.35, 3.1, 4); em.rotation.y = s * Math.PI / 2; deco.add(em); flick.push({ mat: em.material, base: 2.4, rate: 2, broken: false, ph: 0, set: v => em.material.color.set(0xff2a1a).multiplyScalar(v * (Math.sin(performance.now() / 500) > 0 ? 1 : .15)) });
      const ex = new THREE.Mesh(new THREE.BoxGeometry(.7, .26, .06), emis(0x22ff66, 1.8)); ex.position.set(s * 2.9, 3.1, 13.9); deco.add(ex); lampPanel(cx, H - .06, 5, 1.8, .4, 0xcfe0ff); lampPanel(cx, H - .06, 11, 1.8, .4, 0xcfe0ff);
      box(deco, .3, .75, .3, M.plastic(0xaa1a1a), s * 12.2, .5, 9.8); // extintor
      for (const [x, z] of [[s * 4, 12.7], [s * 10.5, 12.6]]) box(deco, .8, .9, .6, M.plastic(0x2e3a44), x, .45, z); // cajas
    }
    // cartel de «salida», cuadros y dibujos infantiles
    neon('SALIDA', '#33ff77', 0, 3.05, 2.1, 1.6, .4, 0, 'bold 52px monospace');
    // póster dinámico del pasillo (cambia con El Otro Kike)
    const ps = TX.sign(256, 192, (g, W, H) => { g.fillStyle = '#d9d0b0'; g.fillRect(0, 0, W, H); g.fillStyle = '#222'; g.font = 'bold 34px monospace'; g.textAlign = 'center'; g.fillText('¡FELIZ', W / 2, 78); g.fillText('CUMPLE!', W / 2, 122); TX.grime(g, W, H, 6, .4); });
    const pm = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1.2), new THREE.MeshStandardMaterial({ map: ps.tex, roughness: .8 })); pm.position.set(-7.4, 1.9, 14.33); pm.rotation.y = Math.PI; deco.add(pm);
    box(deco, 1.72, 1.32, .04, M.wood, -7.4, 1.9, 14.36); dyn.hallPoster = ps;
    for (let i = 0; i < 3; i++) { const d = new THREE.Mesh(new THREE.PlaneGeometry(.6, .45), new THREE.MeshStandardMaterial({ map: TX.sign(120, 90, (g, W, H) => { g.fillStyle = '#e8e0c8'; g.fillRect(0, 0, W, H); g.fillStyle = '#3a3'; g.fillRect(8, 70, 100, 5); g.fillStyle = ['#e33', '#36c', '#ca3'][i]; g.beginPath(); g.arc(34 + i * 22, 46, 14, 0, 7); g.fill(); g.fillStyle = '#333'; g.fillRect(33 + i * 22, 58, 3, 14); }).tex, roughness: .9 })); d.position.set(-12.46, 1.7, 5.4 + i * 1.0); d.rotation.y = Math.PI / 2; deco.add(d); }
  }

  function buildStorage() {
    // estanterías metálicas, trajes en perchas y la cabeza vacía que se acerca cada noche
    for (const x of [-23.5, -21, -18]) { const s = new THREE.Group(); s.position.set(x, 0, 2.7); deco.add(s); for (const px of [-.8, .8]) box(s, .06, 2.4, .5, M.metal, px, 1.2, 0); for (let r = 0; r < 4; r++) { box(s, 1.7, .05, .5, M.metal, 0, .3 + r * .65, 0); box(s, .4, .3, .35, M.plastic([0x886644, 0x445566][r % 2]), .3, .5 + r * .65, 0); } }
    const suit = new THREE.Group(); deco.add(suit); const sm = M.plastic(0x8a8fa0);
    sph(suit, .32, sm, 0, 1.65, 0); box(suit, .55, .8, .35, sm, 0, 1.0, 0); cyl(suit, .02, 1.8, M.metal, 0, .9, 0);
    for (const x of [-.12, .12]) sph(suit, .05, new THREE.MeshBasicMaterial({ color: 0x000000 }), x, 1.7, .28, { seg: 8 });
    const tag = new THREE.Mesh(new THREE.PlaneGeometry(.5, .2), new THREE.MeshBasicMaterial({ map: TX.sign(160, 64, (g, W, H) => { g.fillStyle = '#ddd'; g.fillRect(0, 0, W, H); g.fillStyle = '#a22'; g.font = 'bold 15px monospace'; g.textAlign = 'center'; g.fillText('ENRIQUE M. · 5', 80, 28); g.fillText('TALLA S', 80, 48); }).tex })); tag.position.set(0, 1.0, .19); suit.add(tag); tag.visible = false;
    dyn.suit = suit; dyn.suitTag = tag; suit.position.set(-14, 0, 8);
    for (let i = 0; i < 4; i++) { const d = new THREE.Group(); d.position.set(-23.4 + i * 1.5, 0, 11.3); deco.add(d); cyl(d, .02, 1.7, M.metal, 0, .85, 0); sph(d, .27, M.plastic([0xe8c64a, 0xe88fb4, 0x8a5a3a, 0x6b4328][i]), 0, 1.5, 0); box(d, .5, .7, .3, M.plastic([0xe8c64a, 0xe88fb4, 0x8a5a3a, 0x6b4328][i]), 0, .95, 0); for (const x of [-.1, .1]) sph(d, .04, new THREE.MeshBasicMaterial({ color: 0x000000 }), x, 1.53, .23, { seg: 8 }); }
    lampPanel(-18, H - .06, 6.5, 1.8, .4, 0xd8e8c8);
  }

  function buildRestrooms() {
    // cabinas, lavabos, espejo reflectante y ventanas con cristal
    for (let i = 0; i < 3; i++) { const s = new THREE.Group(); s.position.set(10.3 + i * 1.6, 0, -6.9); deco.add(s); box(s, 1.5, 1.9, .05, M.plastic(0x2a8a90), 0, 1.0, .62); box(s, .05, 1.9, 1.25, M.plastic(0x2a8a90), -.75, 1.0, 0); cyl(s, .2, .4, M.plastic(0xf0f0f0), 0, .2, -.35); }
    for (let i = 0; i < 3; i++) { const s = new THREE.Group(); s.position.set(15 + i * 1.5, 0, 1.55); deco.add(s); box(s, .8, .12, .5, M.plastic(0xf0f0f0), 0, .85, 0); box(s, .1, .85, .1, M.metal, 0, .42, 0); cyl(s, .02, .25, M.chrome, 0, 1.0, .12); }
    const mirror = new THREE.Mesh(new THREE.PlaneGeometry(1.2, .9), std({ color: 0xdfe6ee, roughness: .01, metalness: 1, envMapIntensity: 1.4 })); mirror.position.set(16.4, 1.9, 1.84); mirror.rotation.y = Math.PI; deco.add(mirror); box(deco, 1.3, 1.0, .05, M.metal, 16.4, 1.9, 1.87);
    const mirror2 = mirror.clone(); mirror2.position.x = 18.1; deco.add(mirror2);
    // reflejo del niño (evento mirror)
    const kid = new THREE.Group(); kid.position.set(18.1, 1.82, 1.8); kid.rotation.y = Math.PI; scene.add(kid); const kc = new THREE.MeshBasicMaterial({ color: 0xcdd6e6, transparent: true, opacity: .5 });
    sph(kid, .13, kc, 0, .14, 0, { seg: 12 }); box(kid, .26, .2, .02, kc, 0, -.12, 0); for (const x of [-.04, .04]) sph(kid, .02, new THREE.MeshBasicMaterial({ color: 0 }), x, .16, .12, { seg: 8 }); kid.visible = false; dyn.kid = kid;
    for (const z of [-4, -1.2]) { const w = new THREE.Group(); w.position.set(19.8, 1.9, z); deco.add(w); box(w, .06, 1.1, 1.3, M.glass, 0, 0, 0, { cast: false }); box(w, .08, 1.2, .06, M.metal, 0, 0, -.65); box(w, .08, 1.2, .06, M.metal, 0, 0, .65); const nn = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.0), emis(z < -3 ? 0xff3a6a : 0x33aaff, .5)); nn.position.set(20.1, 1.9, z); nn.rotation.y = -Math.PI / 2; deco.add(nn); } // luces de neón del exterior
    neon('WC', '#33ddcc', 8.2, 2.7, -3.6, 1, .5, Math.PI / 2, 'bold 60px monospace');
    lampPanel(12, H - .06, -4.5, 1.8, .4, 0xdff4ff); lampPanel(16, H - .06, -2, 1.8, .4, 0xdff4ff);
    const pd = new THREE.Mesh(new THREE.CircleGeometry(.9, 22), new THREE.MeshStandardMaterial({ color: 0x0a1418, roughness: .01, metalness: .4, transparent: true, opacity: .55 })); pd.rotation.x = -Math.PI / 2; pd.position.set(13.5, .006, -3); scene.add(pd);
  }

  function buildKitchen() {
    for (let i = 0; i < 3; i++) box(deco, 3.2, .9, .8, M.metal, 10.5 + i * 3.2, .45, -23.4);
    box(deco, 2.6, 1.0, 1.2, M.metal, 14, .5, -16, { tile: 1 }); box(deco, 3.4, 1.7, 1.1, M.dark, 17.2, .85, -12.5); sph(deco, .3, emis(0xff7a22, 2.4), 17.2, 1.0, -11.94, { seg: 10 });
    for (let i = 0; i < 6; i++) { cyl(deco, .16, .18, M.metal, 10.3 + i * .5, 2.4, -23.5, { r2: .13 }); cyl(deco, .01, .4, M.metal, 10.3 + i * .5, 2.7, -23.5); }
    box(deco, 1.0, 2, .8, M.metal, 8.7, 1, -9); lampPanel(14, H - .06, -16, 2, .5, 0xe8f4ff); lampPanel(14, H - .06, -11, 2, .5, 0xe8f4ff);
  }

  /* ---------- Oficina del vigilante ---------- */
  function buildOffice() {
    // puertas blindadas que bajan desde el techo
    for (const [id, x] of [['L', -3], ['R', 3]]) {
      const d = new THREE.Mesh(new THREE.BoxGeometry(2.4, 2.7, .1), M.door); d.position.set(x, 1.35, 14.62); d.castShadow = true; d.receiveShadow = true; scene.add(d); dyn['door' + id] = d;
      box(deco, 2.7, .14, .4, M.metal, x, 2.78, 14.5); for (const s of [-1.3, 1.3]) box(deco, .12, 2.7, .4, M.metal, x + s, 1.35, 14.5); // marco
      const pan = new THREE.Group(); pan.position.set(x + (x < 0 ? -2.0 : 2.0), 1.3, 14.9); pan.rotation.y = x < 0 ? .2 : -.2; deco.add(pan); box(pan, .22, .5, .1, M.dark, 0, 0, 0);
      const led = new THREE.Mesh(new THREE.SphereGeometry(.03, 8, 8), emis(0x22ff44, 2.6)); led.position.set(0, .14, .06); pan.add(led); dyn['led' + id] = led; // LED de la puerta
      const led2 = new THREE.Mesh(new THREE.SphereGeometry(.03, 8, 8), emis(0xffcc22, 2.6)); led2.position.set(0, -.04, .06); pan.add(led2); dyn['lamp' + id] = led2;
    }
    box(deco, 3.6, .3, .5, M.dark, 0, 3.4, 14.55); // dintel central
    // escritorio de madera y metal
    const dk = new THREE.Group(); dk.position.set(0, 0, 18.2); deco.add(dk);
    box(dk, 3.8, .08, 1.5, M.wood, 0, .78, 0, { tile: 1.5 }); box(dk, 3.8, .7, .08, M.wood, 0, .42, .7); for (const x of [-1.8, 1.8]) box(dk, .08, .72, 1.4, M.metal, x, .38, 0); box(dk, 1.2, .55, 1.3, M.wood, 1.2, .4, 0); box(dk, 3.8, .1, .06, M.metal, 0, .8, .75);
    // monitor principal (cámara) y monitor secundario
    const scr = TX.sign(256, 176, () => {}); dyn.scr = scr;
    const mon = new THREE.Group(); mon.position.set(0, .82, -.2); mon.rotation.x = -.08; mon.scale.setScalar(.72); dk.add(mon);
    box(mon, 1.1, .72, .12, M.plastic(0xb4aa90), 0, .5, 0); box(mon, .3, .15, .3, M.plastic(0xb4aa90), 0, .08, .0);
    const sm = new THREE.Mesh(new THREE.PlaneGeometry(.96, .6), new THREE.MeshBasicMaterial({ map: scr.tex, toneMapped: false, color: new THREE.Color(.9, .9, .9) })); sm.position.set(0, .52, .065); mon.add(sm); dyn.monScr = sm; sm.userData.hot = 'monitor'; hot.push(sm); lampsMat.push(sm.material);
    const gm = new THREE.Mesh(new THREE.PlaneGeometry(.98, .62), M.glass); gm.position.set(0, .52, .08); mon.add(gm);
    const mon2 = new THREE.Group(); mon2.position.set(-1.3, .82, -.15); mon2.rotation.y = .5; mon2.scale.setScalar(.7); dk.add(mon2); box(mon2, .6, .46, .1, M.plastic(0x35363a), 0, .38, 0); const s2 = new THREE.Mesh(new THREE.PlaneGeometry(.52, .38), emis(0x1a5a3e, .55)); s2.position.set(0, .38, .055); mon2.add(s2); dyn.mon2 = s2;
    box(dk, .6, .02, .2, M.plastic(0x222222), 0, .83, .35); // teclado
    // teléfono con luz de llamada
    const ph = new THREE.Group(); ph.position.set(1.4, .82, .1); dk.add(ph); box(ph, .4, .1, .3, M.plastic(0x1a1a1c), 0, .05, 0); box(ph, .36, .06, .08, M.plastic(0x1a1a1c), 0, .14, -.05); const pl = new THREE.Mesh(new THREE.SphereGeometry(.025, 8, 8), emis(0xff2222, 2.6)); pl.position.set(.15, .12, .12); ph.add(pl); dyn.phoneLed = pl; const phHit = new THREE.Mesh(new THREE.BoxGeometry(.5, .3, .4), new THREE.MeshBasicMaterial({ visible: false })); phHit.position.y = .1; phHit.userData.hot = 'phone'; ph.add(phHit); hot.push(phHit);
    // ventilador de mesa con aspas
    const fan = new THREE.Group(); fan.position.set(-1.0, .83, .35); dk.add(fan); cyl(fan, .1, .04, M.metal, 0, .02, 0); cyl(fan, .02, .3, M.metal, 0, .18, 0);
    const rot = new THREE.Group(); rot.position.set(0, .34, .05); fan.add(rot); for (let i = 0; i < 3; i++) { const b = box(rot, .06, .22, .01, M.metal, 0, .1, 0); b.geometry.translate(0, .06, 0); b.rotation.z = i * 2.094; } sph(rot, .035, M.chrome, 0, 0, .0, { seg: 10 }); dyn.fan = rot;
    // taza, papeles, lámpara de escritorio
    const cup = cyl(dk, .06, .1, M.plastic(0xf0f0f0), .7, .87, .15); cyl(dk, .052, .005, M.plastic(0x3a1a0a), .7, .921, .15); for (let i = 0; i < 4; i++) box(dk, .3, .006, .21, M.plastic(0xeeeeee), -.3 + i * .01, .83 + i * .006, .4, { ry: i * .2 });
    const lamp = new THREE.Group(); lamp.position.set(1.65, .82, -.3); dk.add(lamp); cyl(lamp, .08, .03, M.metal, 0, .015, 0); const arm = box(lamp, .02, .5, .02, M.metal, 0, .27, 0); arm.rotation.z = .3; const sh = cyl(lamp, .12, .12, M.plastic(0x1a5a3a), .15, .55, 0, { r2: .05 }); sh.rotation.z = .3; dyn.lampShade = sh;
    // pósters de pared: empleado del mes (central), Kiko Rubio, dibujo infantil
    const empl = TX.sign(256, 200, () => {}); dyn.empl = empl;
    const pm = new THREE.Mesh(new THREE.PlaneGeometry(1.2, .94), new THREE.MeshStandardMaterial({ map: empl.tex, roughness: .7 })); pm.position.set(0, 2.1, 14.69); deco.add(pm); pm.userData.hot = 'poster'; hot.push(pm); box(deco, 1.3, 1.04, .04, M.wood, 0, 2.1, 14.67);
    const rb = TX.sign(160, 220, (g, W, H) => { g.fillStyle = '#e8c64a'; g.fillRect(0, 0, W, H); g.fillStyle = '#333'; g.font = 'bold 15px monospace'; g.textAlign = 'center'; g.fillText('KIKO RUBIO', 80, 24); g.fillStyle = '#f0e0a0'; g.beginPath(); g.ellipse(80, 118, 46, 40, 0, 0, 7); g.fill(); g.fillStyle = '#000'; g.fillRect(58, 108, 8, 8); g.fillRect(94, 108, 8, 8); g.fillStyle = '#333'; g.font = '11px monospace'; g.fillText('TOCA EN TU FIESTA', 80, 200); TX.grime(g, W, H, 5, .3); });
    const rm = new THREE.Mesh(new THREE.PlaneGeometry(.62, .86), new THREE.MeshStandardMaterial({ map: rb.tex, roughness: .8 })); rm.position.set(-1.35, 2.0, 14.69); deco.add(rm); rm.userData.hot = 'rubio'; hot.push(rm);
    const dr = TX.sign(180, 140, (g, W, H) => { g.fillStyle = '#e8e0c8'; g.fillRect(0, 0, W, H); g.fillStyle = '#3a3'; g.fillRect(12, 110, 156, 6); g.fillStyle = '#e33'; g.beginPath(); g.arc(54, 76, 20, 0, 7); g.fill(); g.fillStyle = '#333'; g.fillRect(52, 94, 4, 18); g.fillStyle = '#36c'; g.beginPath(); g.arc(112, 76, 20, 0, 7); g.fill(); g.fillRect(110, 94, 4, 18); g.fillStyle = '#fc3'; g.beginPath(); g.arc(150, 24, 14, 0, 7); g.fill(); });
    const dm = new THREE.Mesh(new THREE.PlaneGeometry(.62, .48), new THREE.MeshStandardMaterial({ map: dr.tex, roughness: .9 })); dm.position.set(1.4, 1.95, 14.69); deco.add(dm); dm.userData.hot = 'drawing'; hot.push(dm);
    // la pared norte de la oficina está en z=14.5 y mira hacia +z: los pósters deben mirar al jugador
    // lámparas del techo con carcasa
    lampPanel(0, H - .06, 18, 1.8, .5, 0xffe9b8); box(roofs, .08, .3, .08, M.dark, 0, H - .2, 18);
    cone(0, H - .1, 18, 1.1, 3.5, 0xffe0a0, .03, coneTex); dyn.officeCone = deco.children[deco.children.length - 1];
    // estantería y cuadro viejo en la pared oeste/este
    const sh2 = new THREE.Group(); sh2.position.set(-4.85, 0, 19); deco.add(sh2); box(sh2, .3, 1.9, 1.5, M.wood, 0, .95, 0); for (let r = 0; r < 3; r++) for (let b = 0; b < 4; b++) box(sh2, .22, .25, .2, M.plastic([0x886644, 0x445566, 0x664444][(b + r) % 3]), .02, .35 + r * .6, -.5 + b * .33);
    const pl2 = new THREE.Group(); pl2.position.set(4.85, 1.9, 19.4); pl2.rotation.y = -Math.PI / 2; deco.add(pl2); box(pl2, 1.0, .7, .04, M.wood, 0, 0, 0); box(pl2, .9, .6, .02, M.plastic(0x203040), 0, 0, .03);
    // bandera de fiesta y globo viejo
    for (let i = 0; i < 9; i++) { const f = new THREE.Mesh(new THREE.ConeGeometry(.1, .24, 3), M.plastic([0xaa3333, 0x33aa55, 0x3355aa, 0xccaa33][i % 4])); f.rotation.x = Math.PI; f.position.set(-4 + i, 3.0 - Math.sin(i / 8 * Math.PI) * .25, 14.7); deco.add(f); }
    sph(deco, .25, std({ color: 0x3355aa, roughness: .15 }), -4.3, 2.2, 15.2, { sy: 1.2 });
    // ojos blancos del apagón (fase 1)
    const eyes = new THREE.Group(); eyes.position.set(-4, 1.7, 13.4); scene.add(eyes); for (const x of [-.2, .2]) { const e = sph(eyes, .05, new THREE.MeshBasicMaterial({ color: new THREE.Color(1.6, 1.6, 1.6), toneMapped: false }), x, 0, 0, { seg: 10 }); e.scale.set(1, 1.5, .6); } eyes.visible = false; dyn.boEyes = eyes;
  }

  /* ---------- Capa del mapa isométrico ---------- */
  function buildMapLayer() {
    const ringTex = (() => { const c = TX.cvs(128, 128), g = c.getContext('2d'); g.strokeStyle = '#fff'; g.lineWidth = 8; g.beginPath(); g.arc(64, 64, 52, 0, 7); g.stroke(); return new THREE.CanvasTexture(c); })();
    for (const id of ORDER.concat('YO')) {
      const r = RM[id], [x0, z0, x1, z1] = r.box, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
      const hl = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0 - .4, z1 - z0 - .4), new THREE.MeshBasicMaterial({ color: 0x44ffaa, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
      hl.rotation.x = -Math.PI / 2; hl.position.set(cx, .08, cz); mapOnly.add(hl); mapRooms[id] = { hl, cx, cz, w: x1 - x0, d: z1 - z0, tint: { '1A': 0xff5577, '1B': 0xffcc66, '1C': 0xbb77ff, '2A': 0x77aaff, '2B': 0x77aaff, '3': 0x88dd88, '4A': 0x77aaff, '4B': 0x77aaff, '5': 0x55ddee, '6': 0xffaa66, 'YO': 0x66ffdd }[id] };
    }
    // marcadores de puertas (conexiones) y zonas peligrosas
    for (const [x, z, w, rot] of [[-3, 14.5, 2.4, 0], [3, 14.5, 2.4, 0], [-8, -1.7, 3, Math.PI / 2], [8, -2.3, 2.6, Math.PI / 2], [8, -11.8, 2.5, Math.PI / 2], [-5.7, 2, 2.5, 0], [5.7, 2, 2.5, 0], [-11, 2, 3, 0], [10.2, 2, 2.5, 0], [-12.5, 5.4, 2.8, Math.PI / 2], [12.5, 6.4, 2.8, Math.PI / 2], [20, -19, 2.8, Math.PI / 2]]) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, .5), new THREE.MeshBasicMaterial({ color: 0xffcc66, transparent: true, opacity: .9, toneMapped: false })); m.rotation.x = -Math.PI / 2; m.rotation.z = rot; m.position.set(x, .1, z); mapOnly.add(m);
    }
    dyn.danger = [];
    for (const x of [-3, 3]) { const d = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 5), new THREE.MeshBasicMaterial({ color: 0xff2222, transparent: true, opacity: .3, blending: THREE.AdditiveBlending, depthWrite: false })); d.rotation.x = -Math.PI / 2; d.position.set(x * 1.9, .11, 11.9); mapOnly.add(d); dyn.danger.push(d); }
    // cono de campo de visión de la cámara seleccionada
    const fov = new THREE.Mesh(new THREE.CircleGeometry(1, 3, 0, 1), new THREE.MeshBasicMaterial({ color: 0x66ffcc, transparent: true, opacity: .35, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
    fov.rotation.x = -Math.PI / 2; fov.position.y = .15; mapOnly.add(fov); dyn.fovCone = fov;
    // marcadores de Kikosos (solo con la ayuda activada o por último avistamiento)
    dyn.markers = {}; const mc = { rubio: 0xe8c64a, churri: 0xe88fb4, pelus: 0xb07a4a, kikon: 0xa86a3a, otro: 0x9ab0d0 };
    for (const k of Object.keys(mc)) { const g = new THREE.Group(); const s = new THREE.Mesh(new THREE.SphereGeometry(.55, 12, 10), new THREE.MeshBasicMaterial({ color: mc[k], transparent: true, toneMapped: false })); s.position.y = 1.6; const r = new THREE.Mesh(new THREE.RingGeometry(.9, 1.15, 24), new THREE.MeshBasicMaterial({ color: mc[k], transparent: true, toneMapped: false, side: THREE.DoubleSide })); r.rotation.x = -Math.PI / 2; r.position.y = .12; g.add(s, r); g.visible = false; mapOnly.add(g); dyn.markers[k] = g; }
    // baliza del jugador
    const you = new THREE.Group(); you.position.set(0, 0, 18.5); const yb = new THREE.Mesh(new THREE.CylinderGeometry(.05, .05, 4, 6), new THREE.MeshBasicMaterial({ color: 0x66ffdd, transparent: true, opacity: .7, toneMapped: false })); yb.position.y = 2; const yr = new THREE.Mesh(new THREE.RingGeometry(1.0, 1.25, 28), new THREE.MeshBasicMaterial({ color: 0x66ffdd, transparent: true, toneMapped: false, side: THREE.DoubleSide })); yr.rotation.x = -Math.PI / 2; yr.position.y = .12; you.add(yb, yr); mapOnly.add(you); dyn.you = you; dyn.youRing = yr;
    // cámaras (modelos de CCTV en cada sala)
    for (const id of ORDER) { const r = RM[id]; if (!r.cam) continue; const c = new THREE.Group(); c.position.set(...r.cam.p); c.lookAt(V3(...r.cam.t)); const b = new THREE.Mesh(new THREE.BoxGeometry(.3, .26, .6), M.dark); b.castShadow = false; const l = new THREE.Mesh(new THREE.CylinderGeometry(.09, .09, .12, 10), new THREE.MeshBasicMaterial({ color: 0x223344 })); l.rotation.x = Math.PI / 2; l.position.z = .34; const rl = new THREE.Mesh(new THREE.SphereGeometry(.04, 8, 8), emis(0xff2222, 2.4)); rl.position.set(0, .16, -.1); c.add(b, l, rl); scene.add(c); r.camObj = c; r.camLed = rl; }
  }

  /* ---------- Reflejos de suelo (plano espejo con brillo variable por zona) ---------- */
  let reflector = null;
  function buildReflector() {
    const G = TX.GLOSS, gloss = TX.glossMap([[-8, -24, 8, 2, 200], [-20, -8, -8, 2, 12], [-12.5, 2, -1.8, 14.5, 150], [1.8, 2, 12.5, 14.5, 150], [-24.5, 2, -12.5, 12, 55], [8, -8, 20, 2, 235], [8, -24, 20, -8, 170], [-5, 14.5, 5, 22.5, 140], [-1.8, 2, 1.8, 14.5, 60], [20, -21, 23, 8, 70], [12.5, 5, 20, 8, 70], [-7.6, -10.6, -4.2, -1, 255], [-7, -23.9, 7, -19, 110]]);
    const shader = {
      name: 'FloorReflect', uniforms: { color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null }, tGloss: { value: gloss }, amt: { value: 1 }, rect: { value: new THREE.Vector4(G.x0, G.z0, G.w, G.h) }, wet: { value: 0 } },
      vertexShader: 'uniform mat4 textureMatrix; varying vec4 vUv; varying vec3 vW; void main(){ vUv = textureMatrix * vec4(position,1.0); vec4 w = modelMatrix * vec4(position,1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
      fragmentShader: `uniform sampler2D tDiffuse; uniform sampler2D tGloss; uniform vec4 rect; uniform float amt; varying vec4 vUv; varying vec3 vW;
        float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233))) * 43758.5453); }
        void main(){
          float gl = texture2D(tGloss, (vW.xz - rect.xy) / rect.zw).r; if (gl < .02) discard;
          float rough = (1.0 - gl) * 0.02 + 0.0015; vec3 acc = vec3(0.0); float n = 0.0;
          for (int i = 0; i < 8; i++){ float a = float(i) * 0.785 + h(gl_FragCoord.xy) * 6.283; vec2 o = vec2(cos(a), sin(a)) * rough * (0.4 + 0.6 * float(i) / 7.0); acc += texture2DProj(tDiffuse, vec4(vUv.xy + o * vUv.w, vUv.zw)).rgb; n += 1.0; }
          vec3 V = normalize(cameraPosition - vW); float fr = pow(1.0 - clamp(V.y, 0.0, 1.0), 3.0) * 0.8 + 0.12;
          gl_FragColor = vec4(acc / n * gl * fr * amt * 1.15, 1.0);
        }`,
    };
    reflector = new THREE.Reflector(new THREE.PlaneGeometry(G.w, G.h), { clipBias: .003, textureWidth: 512, textureHeight: 512, shader, color: 0xffffff });
    reflector.rotation.x = -Math.PI / 2; reflector.position.set(G.x0 + G.w / 2, .004, G.z0 + G.h / 2);
    const mt = reflector.material; mt.transparent = true; mt.blending = THREE.AdditiveBlending; mt.depthWrite = false; mt.toneMapped = false; mt.polygonOffset = true; mt.polygonOffsetFactor = -1;
    scene.add(reflector); dyn.reflector = reflector;
  }

  /* ---------- Luces (un "pool" fijo: siempre las mismas luces, reasignadas por cámara) ---------- */
  const L = {};
  function buildLights() {
    L.hemi = new THREE.HemisphereLight(0x444466, 0x111111, .4); scene.add(L.hemi);
    L.key = new THREE.SpotLight(0xffffff, 100, 30, .6, .5, 2); L.key.castShadow = true; L.key.shadow.mapSize.set(1024, 1024); L.key.shadow.bias = -.0004; L.key.shadow.normalBias = .03; L.key.shadow.camera.near = .5; L.key.shadow.camera.far = 40; scene.add(L.key, L.key.target);
    L.p = [0, 1, 2].map(() => { const p = new THREE.PointLight(0xffffff, 0, 12, 2); scene.add(p); return p; });
    for (const s of ['dl', 'dr']) { const sp = new THREE.SpotLight(0xffe2a8, 0, 22, .5, .6, 1); sp.castShadow = true; sp.shadow.mapSize.set(512, 512); sp.shadow.bias = -.001; sp.shadow.normalBias = .04; sp.shadow.camera.near = .5; sp.shadow.camera.far = 24; scene.add(sp, sp.target); L[s] = sp; }
    L.dl.position.set(-3, 3.0, 14.2); L.dl.target.position.set(-3, .4, 6); L.dr.position.set(3, 3.0, 14.2); L.dr.target.position.set(3, .4, 6);
    L.bounce = new THREE.PointLight(0xffd9a0, 0, 8, 2); scene.add(L.bounce);
    // conos de luz de las puertas (niebla iluminada)
    for (const [id, x] of [['L', -3], ['R', 3]]) { const c = cone(x, 3.0, 14.2, 1.7, 7, 0xffd8a0, 0, coneTex); c.rotation.x = Math.PI / 2 - .1; c.position.set(x, 2.2, 10.7); dyn['beam' + id] = c; }
  }
  let dust = null, dustPos = null;
  function buildDust() {
    const n = 260; dustPos = new Float32Array(n * 3); const g = new THREE.BufferGeometry(); for (let i = 0; i < n; i++) { dustPos[i * 3] = (Math.random() - .5) * 14; dustPos[i * 3 + 1] = Math.random() * 3.4; dustPos[i * 3 + 2] = (Math.random() - .5) * 14; }
    g.setAttribute('position', new THREE.BufferAttribute(dustPos, 3)); dust = new THREE.Points(g, new THREE.PointsMaterial({ color: 0xdfe4ff, size: .035, transparent: true, opacity: .5, depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true })); dust.frustumCulled = false; scene.add(dust);
  }

  return { scene, walls, roofs, deco, mapOnly, mapRooms, RM, OFFICE, ORDER, M, L, dyn, flick, hot, H, build, getDust: () => dust, dustPos: () => dustPos, reflector: () => reflector, lampsMat };
})();
