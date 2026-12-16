'use strict';
/* Controlador 3D: renderer WebGL, post-proceso (DOF, bloom, VHS), vistas (oficina, cámaras, menú, sustos),
   mapa isométrico y colocación de los Kikosos según el estado de la partida. Si WebGL falla, GL.ok = false
   y el juego usa el motor 2D clásico. */
const GL = (() => {
  const W3 = World, RM = W3.RM, dyn = W3.dyn, L = W3.L;
  let R = null, ok = false, cvs = null, scene = W3.scene, cam = null, mapCam = null, quad = null, quadScene = null, quadCam = null;
  let rtS = null, rtA = null, rtB = null, matBright = null, matBlur = null, matFinal = null;
  let level = 'high', lvl = null, cw = 960, ch = 540, t0 = 0, frameN = 0, slow = 0, lastDown = 0, adaptive = true;
  let pointer = { x: 0, y: 0 }, mapRect = null, ray = new THREE.Raycaster(), view = 'office', fog = null, mapSun = null;
  const LEVELS = {
    high: { scale: 1, msaa: 4, refl: 512, shadows: 1, dof: 1, bloom: 1, key: 1024 },
    med: { scale: .8, msaa: 0, refl: 320, shadows: 1, dof: 1, bloom: 1, key: 512 },
    low: { scale: .6, msaa: 0, refl: 0, shadows: 0, dof: 0, bloom: 1, key: 512 },
  };
  const ghosts = {}, lastSeen = {}, V = new THREE.Vector3(), V2 = new THREE.Vector3(), C = new THREE.Color();
  const clampN = (v, a, b) => Math.max(a, Math.min(b, v)), lerpN = (a, b, t) => a + (b - a) * t;
  const mapAz = .5, mapEl = .92, LK = .6;

  /* ---------- Shaders del post-proceso ---------- */
  const VERT = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
  const FRAG_BRIGHT = 'uniform sampler2D tScene; uniform float thr; varying vec2 vUv; void main(){ vec3 c = texture2D(tScene, vUv).rgb; float l = max(c.r, max(c.g, c.b)); gl_FragColor = vec4(c * max(l - thr, 0.0) / max(l, 1e-4), 1.0); }';
  const FRAG_BLUR = 'uniform sampler2D tIn; uniform vec2 dir; varying vec2 vUv; void main(){ vec3 s = texture2D(tIn, vUv).rgb * 0.227; s += (texture2D(tIn, vUv + dir * 1.385).rgb + texture2D(tIn, vUv - dir * 1.385).rgb) * 0.316; s += (texture2D(tIn, vUv + dir * 3.23).rgb + texture2D(tIn, vUv - dir * 3.23).rgb) * 0.07; gl_FragColor = vec4(s, 1.0); }';
  const FRAG_FINAL = `uniform sampler2D tScene; uniform sampler2D tDepth; uniform sampler2D tBloom; uniform vec2 res; uniform float time, near, far, focus, dof, bloomK, exposure, vig, grain, ca, cam, glitch, roll, scan, flash, stat, gray; uniform vec3 tint; varying vec2 vUv;
    float rnd(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
    float lin(float d){ float z = d * 2.0 - 1.0; return 2.0 * near * far / (far + near - z * (far - near)); }
    vec3 aces(vec3 x){ x *= exposure; return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0); }
    void main(){
      vec2 uv = vUv;
      if (cam > 0.5) {
        float band = floor(uv.y * 70.0 + time * 4.0); uv.x += (rnd(vec2(band, floor(time * 9.0))) - 0.5) * (0.0015 + glitch * 0.02);
        float tear = step(0.992 - glitch * 0.25, rnd(vec2(floor(uv.y * 24.0), floor(time * 14.0)))); uv.x += tear * (rnd(vec2(time, uv.y)) - 0.5) * 0.12 * (0.3 + glitch);
        uv.y = mod(uv.y + roll * roll * 0.45 * (0.5 + 0.5 * sin(time * 50.0)), 1.0);
      }
      vec2 d = uv - 0.5; float r2 = dot(d, d);
      // profundidad de campo: el desenfoque crece con la distancia al plano de foco
      float dep = lin(texture2D(tDepth, uv).x); float coc = clamp(abs(dep - focus) / (focus * 1.4 + 1.0), 0.0, 1.0) * dof * 0.8 + r2 * dof * 0.25;
      vec3 col = texture2D(tScene, uv).rgb;
      if (coc > 0.02) {
        float rad = coc * 5.0; vec3 acc = col; float wsum = 1.0;
        for (int i = 0; i < 10; i++) { float a = float(i) * 2.399 + rnd(gl_FragCoord.xy) * 6.28, rr = sqrt((float(i) + 0.5) / 10.0) * rad; vec2 o = vec2(cos(a), sin(a)) * rr / res; acc += texture2D(tScene, uv + o).rgb; wsum += 1.0; }
        col = acc / wsum;
      }
      vec2 off = d * ca * (0.4 + r2 * 4.0); col.r = mix(col.r, texture2D(tScene, uv + off).r, 0.7); col.b = mix(col.b, texture2D(tScene, uv - off).b, 0.7);
      col += texture2D(tBloom, uv).rgb * bloomK;
      col = aces(col * tint);
      col = pow(col, vec3(1.0 / 2.2));
      float lum = dot(col, vec3(0.299, 0.587, 0.114)); col = mix(col, vec3(lum), gray);
      if (cam > 0.5) {
        col *= 0.88 + 0.12 * sin(uv.y * res.y * 3.14159 * 0.5); col = mix(col, col * vec3(0.8, 1.1, 0.85), 0.5);
        float bar = fract(uv.y * 0.8 - time * 0.07); col += smoothstep(0.0, 0.5, bar) * smoothstep(1.0, 0.5, bar) * 0.025;
      } else { col *= 1.0 - scan * 0.06 * sin(uv.y * res.y * 3.14159); }
      col *= 1.0 - vig * smoothstep(0.12, 0.62, r2 * 1.6);
      float n = rnd(uv * res + fract(time) * 91.7); col += (n - 0.5) * grain; col = mix(col, vec3(n), stat);
      col += flash; col += (rnd(gl_FragCoord.xy + 3.1) - 0.5) / 255.0;
      gl_FragColor = vec4(col, 1.0);
    }`;

  /* ---------- Inicio ---------- */
  function init() {
    try {
      cvs = document.getElementById('gl');
      R = new THREE.WebGLRenderer({ canvas: cvs, antialias: false, powerPreference: 'high-performance', alpha: false, stencil: false });
      if (!R.capabilities.isWebGL2 && !R.getContext()) throw new Error('sin WebGL');
      R.setPixelRatio(1); R.toneMapping = THREE.NoToneMapping; R.setClearColor(0x000000, 1);
      R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFShadowMap; R.shadowMap.autoUpdate = true;
      TX.r(); W3.build();
      const pm = new THREE.PMREMGenerator(R); scene.environment = pm.fromScene(new THREE.RoomEnvironment(), .04).texture; scene.environmentIntensity = .35; pm.dispose();
      fog = new THREE.FogExp2(0x07080c, .035); scene.fog = fog; scene.background = new THREE.Color(0x030305);
      mapSun = new THREE.DirectionalLight(0xffffff, 0); mapSun.position.set(-8, 30, 10); scene.add(mapSun);
      cam = new THREE.PerspectiveCamera(56, 16 / 9, .1, 90);
      quadScene = new THREE.Scene(); quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
      const mk = (frag, u) => new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: frag, uniforms: u, depthTest: false, depthWrite: false });
      matBright = mk(FRAG_BRIGHT, { tScene: { value: null }, thr: { value: 1.35 } });
      matBlur = mk(FRAG_BLUR, { tIn: { value: null }, dir: { value: new THREE.Vector2() } });
      matFinal = mk(FRAG_FINAL, { tScene: { value: null }, tDepth: { value: null }, tBloom: { value: null }, res: { value: new THREE.Vector2(960, 540) }, time: { value: 0 }, near: { value: .1 }, far: { value: 90 }, focus: { value: 10 }, dof: { value: 1 }, bloomK: { value: .6 }, exposure: { value: 1.1 }, vig: { value: .9 }, grain: { value: .05 }, ca: { value: .004 }, cam: { value: 0 }, glitch: { value: 0 }, roll: { value: 0 }, scan: { value: 1 }, flash: { value: 0 }, stat: { value: 0 }, gray: { value: 0 }, tint: { value: new THREE.Vector3(1, 1, 1) } });
      quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), matFinal); quad.frustumCulled = false; quadScene.add(quad);
      setQuality(CFG.quality || 'auto'); resize();
      // calentar los shaders para evitar tirones al primer susto / primera cámara
      R.compile(scene, cam); ok = true; cvs.classList.add('on');
    } catch (e) { console.warn('3D no disponible, usando el motor 2D clásico:', e.message); ok = false; if (cvs) cvs.style.display = 'none'; }
    return ok;
  }
  function setQuality(q) {
    adaptive = q === 'auto'; if (q === 'auto') q = level === 'low' || level === 'med' ? level : 'high'; if (q === 'classic') { if (cvs) cvs.style.display = 'none'; return; }
    if (cvs && ok !== false) cvs.style.display = '';
    level = LEVELS[q] ? q : 'high'; lvl = LEVELS[level];
    if (!R) return;
    L.key.shadow.mapSize.set(lvl.key, lvl.key); if (L.key.shadow.map) { L.key.shadow.map.dispose(); L.key.shadow.map = null; }
    R.shadowMap.enabled = !!lvl.shadows;
    const rf = W3.reflector(); if (rf) { rf.visible = !!lvl.refl; if (lvl.refl) { const a = 16 / 9; rf.getRenderTarget().setSize(lvl.refl, Math.round(lvl.refl / a)); } }
    resize();
  }
  function resize() {
    if (!R) return; const st = document.getElementById('stage'), r = st.getBoundingClientRect(), dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    const sc = (lvl ? lvl.scale : 1) * dpr; cw = Math.max(320, Math.round(r.width * sc)); ch = Math.max(180, Math.round(r.width * sc * 9 / 16));
    if (!rtS || rtS.width !== cw || rtS.height !== ch || rtS.samples !== (lvl ? lvl.msaa : 0)) {
      for (const t of [rtS, rtA, rtB]) t && t.dispose();
      const dt = new THREE.DepthTexture(cw, ch); dt.type = THREE.UnsignedIntType;
      rtS = new THREE.WebGLRenderTarget(cw, ch, { type: THREE.HalfFloatType, depthTexture: dt, samples: lvl ? lvl.msaa : 0 });
      const bw = Math.max(64, cw >> 2), bh = Math.max(36, ch >> 2);
      rtA = new THREE.WebGLRenderTarget(bw, bh, { type: THREE.HalfFloatType }); rtB = new THREE.WebGLRenderTarget(bw, bh, { type: THREE.HalfFloatType });
    }
    R.setSize(cw, ch, false); matFinal.uniforms.res.value.set(cw, ch); mapRect = null;
  }

  /* ---------- Cámara / vistas ---------- */
  const rot = (v, a) => { const c = Math.cos(a), s = Math.sin(a); return v.set(v.x * c + v.z * s, v.y, -v.x * s + v.z * c); };
  function setCam(p, t, fov, t_, pan, bob) {
    cam.fov = fov; cam.updateProjectionMatrix(); cam.position.set(p[0], p[1], p[2]);
    V.set(t[0] - p[0], t[1] - p[1], t[2] - p[2]); if (pan) rot(V, pan); if (bob) { V.y += Math.sin(t_ * 1.3) * .02; cam.position.y += Math.sin(t_ * .9) * .008 * bob; }
    cam.lookAt(cam.position.x + V.x, cam.position.y + V.y, cam.position.z + V.z);
  }
  function setPointer(nx, ny) { pointer.x = nx; pointer.y = ny; }

  /* ---------- Luces por vista ---------- */
  function rigRoom(id, k = 1) {
    const r = RM[id]; L.hemi.color.setHex(r.hemi[0]); L.hemi.groundColor.setHex(r.hemi[1]); L.hemi.intensity = r.hemi[2] * k * 1.9;
    fog.color.setHex(r.fog[0]); fog.density = r.fog[1]; scene.background.setHex(r.fog[0]);
    const kk = r.key; L.key.color.setHex(kk.c); L.key.position.set(...kk.p); L.key.target.position.set(...kk.t); L.key.intensity = kk.i * k * 1.3 * LK; L.key.angle = kk.a; L.key.distance = kk.d + 8; L.key.penumbra = .8;
    r.pts.forEach((p, i) => { const l = L.p[i]; l.color.setHex(p.c); l.position.set(...p.p); l.intensity = p.i * k * 1.5 * LK; l.distance = p.d; });
    L.bounce.intensity = 0; L.dl.intensity = L.dr.intensity = 0;
  }

  /* ---------- Personajes: posición y pose según la partida ---------- */
  const HALL = { '2A': 1, '4A': 1 };
  const placeId = (loc) => loc === 'DOORL' ? '2B' : loc === 'DOORR' ? '4B' : loc;
  function ghostChar(k) { if (!ghosts[k]) { ghosts[k] = Chars.make(k); ghosts[k].root.visible = false; scene.add(ghosts[k].root); } return ghosts[k]; }
  function aim(c, x, z, tx, tz, dt, rate = 6) {
    c.root.position.set(x, c.root.position.y, z); let a = Math.atan2(tx - x, tz - z), cur = c.root.rotation.y, d = a - cur; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; c.root.rotation.y = cur + d * Math.min(1, dt * rate);
  }
  function placeChars(S, t, dt, inCam) {
    const E = S.en, litL = S.lightL && !S.ev.blip, litR = S.lightR && !S.ev.blip, byRoom = {};
    const camP = inCam && RM[S.curCam] && RM[S.curCam].cam ? RM[S.curCam].cam.p : null;
    for (const k of ['rubio', 'churri', 'kikon']) {
      const c = dyn[k], loc = E[k].loc; c.root.visible = false; if (c.lastLoc !== loc) { c.lastLoc = loc; c.appear = 0; }
      const rid = placeId(loc); if (!RM[rid]) continue; (byRoom[rid] = byRoom[rid] || []).push(k);
      const idx = byRoom[rid].length - 1, r = RM[rid], door = loc.startsWith('DOOR');
      let sl = r.slots[loc === '1A' ? { rubio: 0, churri: 1, kikon: 2 }[k] : idx % r.slots.length]; if (door) sl = r.doorSlot;
      const rp = r.cam ? r.cam.p : [sl[0], 0, sl[2] + 6];
      let pose = { alpha: 1, look: Math.sin(t * .6 + c.seed) * .6 }, show = false;
      if (!inCam) { // vista de oficina: solo se ven en el vano de la puerta, si hay luz y la puerta está abierta
        if (door) { const left = loc === 'DOORL'; show = (left ? litL && !S.doorL : litR && !S.doorR) && !S.blackout; pose = { mouth: .1, arms: k === 'rubio' ? .25 : k === 'churri' ? .12 : .08, lean: k === 'rubio' ? (left ? .06 : -.06) : .03, look: k === 'rubio' ? .6 : 0 }; }
        c.root.position.y = 0; aim(c, sl[0], sl[1], 0, 30, dt, 20);
      } else {
        show = true; const hall = HALL[rid]; const sway = Math.sin(t * 2 + c.seed) * .03;
        pose = { look: rid === '2B' ? 1 : rid === '4B' ? -1 : Math.sin(t * .6 + c.seed) * .7, lean: hall ? sway * 2 : rid === '3' ? .22 : rid === '1B' ? .08 + sway : sway * .5, arms: rid === '1A' ? .15 + Math.sin(t * 3 + c.seed) * .05 : door || rid === '2B' || rid === '4B' ? .2 : 0, mouth: (rid === '2B' || rid === '4B') && Math.sin(t * 3.7 + c.seed) > .93 ? .4 : 0, lean2: rid === '3' ? .22 : 0, walk: hall ? .25 : 0, eyesOnly: k === 'kikon' && !hall && !door && loc !== '1A' };
        if (k === 'kikon' && door) pose.eyesOnly = false;
        c.root.position.y = (rid === '1A' ? sl[2] : 0); aim(c, sl[0] + Math.sin(t * .4 + c.seed) * .1, sl[1], camP ? camP[0] : rp[0], camP && rid === S.curCam ? camP[2] : rp[2], dt, 8);
        if (rid === '1A') aim(c, sl[0], sl[1], rp[0], rp[2], dt, 8);
      }
      if (S.blackout) show = false;
      c.root.visible = show; c.update(t, dt, pose);
      if (!show) c.root.visible = false;
    }
    // Pelusón: tras la cortina de Premios y, en el pasillo oeste, corriendo
    const P = E.pelus, pc = dyn.pelus; pc.root.visible = false; const st = P.stage;
    const cs = st === 0 ? 1.0 : st === 1 ? 1.25 : st === 2 ? 1.7 : 2.2;
    dyn.curtL.position.z = lerpN(dyn.curtL.position.z, -cs, Math.min(1, dt * 4)); dyn.curtR.position.z = lerpN(dyn.curtR.position.z, cs, Math.min(1, dt * 4));
    dyn.curtEyes.forEach(e => e.visible = st === 1 && Math.sin(t * 5) > -.8);
    if (pc.lastSt !== st) { pc.lastSt = st; pc.appear = st === 2 ? 0 : 1; }
    if (st === 2 && !S.blackout) { pc.root.position.set(-18.7, 0, -4.3); pc.root.rotation.y = Math.PI / 2 - .5; pc.root.visible = true; pc.update(t, dt, { look: 1, arms: .3, mouth: .2, lean: .06 }); }
    if (P.running && !S.blackout) { const p = clampN(1 - P.runT / 3.2, 0, 1); pc.root.position.set(-7.4 + Math.sin(t * 30) * .12, 0, lerpN(13.2, 3.4, p)); pc.root.rotation.y = Math.PI; pc.root.visible = inCam ? true : false; pc.appear = 1; pc.update(t, dt, { walk: 1, mouth: 1, arms: .5, lean: .12, glow: false, look: 0 }); }
    // El Otro Kike en la oficina
    const oc = dyn.otro; oc.root.visible = false;
    if (E.otro.inOffice && !inCam && !S.blackout) { oc.root.position.set(3.4, 0, 17); oc.root.rotation.y = .35; oc.root.visible = true; oc.update(t, dt, { look: -1, arms: .1 }); }
    // fantasmas y falsos destellos
    for (const k in ghosts) ghosts[k].root.visible = false;
    const g = S.ev.ghost; if (g && inCam && g.cam === S.curCam && RM[g.cam].cam) { const gc = ghostChar(g.k), r = RM[g.cam], sl = r.slots[0]; gc.root.position.set(sl[0] + (g.x - 480) / 140, sl[2], sl[1] + .8); aim(gc, gc.root.position.x, gc.root.position.z, r.cam.p[0], r.cam.p[2], 1, 20); gc.root.visible = true; gc.appear = 1; gc.update(t, dt, { alpha: .75, glow: true, mouth: .4 }); }
    const f = S.ev.flash; if (f && !inCam && !S.blackout) { const left = f.side < 0, lit = left ? litL && !S.doorL : litR && !S.doorR; if (lit) { const gc = ghostChar(f.k); gc.root.position.set(left ? -3 : 3, 0, 12.6); gc.root.rotation.y = 0; gc.root.visible = true; gc.appear = 1; gc.update(t, dt, { glow: true, mouth: 1, arms: .4 }); } }
    // apagón: Don Kikón
    dyn.boEyes.visible = false;
    if (S.blackout && !inCam) {
      const kc = dyn.kikon; if (S.bo.phase === 1) { dyn.boEyes.visible = S.flicker || (Math.floor(t * 3) % 3 !== 0); dyn.boEyes.position.set(-4.2 + Math.sin(t * .5) * .3, 1.9, 13.6); }
      if (S.bo.phase === 2) { kc.root.position.set(0, 0, 17.6); kc.root.rotation.y = 0; kc.root.visible = true; kc.appear = 1; kc.update(t, dt, { glow: true, mouth: .2, arms: .05 }); }
    }
  }

  /* ---------- Actualización de objetos animados del mundo ---------- */
  let monT = 0, lastPoster = '', lastEmpl = '';
  function drawMonitor(S, t) {
    const sc = dyn.scr, g = sc.g, W = 256, H = 176, off = S.blackout || S.ev.blip;
    g.fillStyle = off ? '#010302' : '#052a1e'; g.fillRect(0, 0, W, H);
    if (!off) { g.fillStyle = 'rgba(120,255,200,.4)'; for (let i = 0; i < 6; i++) g.fillRect(14, 22 + i * 18, 24 + ((t * 24 + i * 17) % 160), 6); g.fillStyle = '#9fe'; g.font = 'bold 18px monospace'; g.textAlign = 'center'; g.fillText('KIKECAM', W / 2, 150); g.fillStyle = Math.sin(t * 4) > 0 ? '#f44' : '#400'; g.beginPath(); g.arc(W - 20, 16, 6, 0, 7); g.fill(); }
    sc.tex.needsUpdate = true;
  }
  function drawEmployee(S) {
    const em = dyn.empl, pm = S.ev.posterFlash > 0 ? 'KIKÍN' : S.custom ? 'KIKE' : ['KIKE', 'KIKE', 'KIKE?', 'KIKÍN', 'K1K1N', 'KIKÍN'][clampN(S.night - 1, 0, 5)], key = pm + (S.ev.posterFlash > 0);
    if (key === lastEmpl) return; lastEmpl = key; const red = S.ev.posterFlash > 0;
    em.redraw((g, W, H) => { g.fillStyle = red ? '#6a0a0a' : '#d9d0b0'; g.fillRect(0, 0, W, H); g.fillStyle = red ? '#fcc' : '#333'; g.textAlign = 'center'; g.font = 'bold 18px monospace'; g.fillText('EMPLEADO DEL MES', W / 2, 38); g.font = 'bold 50px monospace'; g.fillText(pm, W / 2, 112); g.font = '16px monospace'; g.fillText('(???)', W / 2, 160); TX.grime(g, W, H, 8, .35); });
  }
  function worldUpdate(S, t, dt, inCam, quiet) {
    const off = S.blackout || S.ev.blip, pw = S.power < 15 && !S.blackout && Math.random() < .08;
    const gs = off ? .03 : pw ? .3 : 1;
    for (const f of W3.flick) { let v = f.base; if (f.broken) v *= Math.sin(t * f.rate + f.ph) > .6 || Math.random() < .03 ? .1 : 1; else v *= .94 + Math.sin(t * f.rate + f.ph) * .06; f.set(v * gs); }
    // luces y puertas de la oficina
    for (const [s, a, lit] of [['L', S.doorAnimL, S.lightL], ['R', S.doorAnimR, S.lightR]]) {
      dyn['door' + s].position.y = 1.35 + (1 - a) * 2.75; dyn['door' + s].visible = a > .02;
      dyn['led' + s].material.color.set(S['door' + s] ? 0xff2222 : 0x22ff44).multiplyScalar(2.6); dyn['lamp' + s].material.color.set(lit ? 0xffcc22 : 0x3a2a08).multiplyScalar(lit ? 2.6 : 1);
    }
    dyn.fan.rotation.z += dt * 9; dyn.cake.visible = S.t >= 300; dyn.ball.rotation.y += dt * .4;
    dyn.phoneLed.material.color.set(S.callActive && ((t * 3) | 0) % 2 ? 0xff3333 : 0x441111).multiplyScalar(S.callActive ? 2.6 : 1);
    dyn.bag.visible = S.en.pelus.stage === 0 && (S.watch['1C'] || 0) > 12 && S.night >= 3;
    const lv = clampN(S.night - 1, 0, 5); dyn.suit.position.set(-22 + lv / 5 * 6.5, 0, 10.6 - lv / 5 * 5.4); dyn.suit.rotation.y = Math.atan2(-13.2 - dyn.suit.position.x, 3 - dyn.suit.position.z); dyn.suitTag.visible = (S.watch['3'] || 0) > 8 && S.night >= 4;
    dyn.stageShadow.visible = S.ev.stageShadow > 0; dyn.kid.visible = S.ev.mirror > 0;
    const pk = S.en.otro.poster ? 'r' : 'n'; if (pk !== lastPoster) { lastPoster = pk; dyn.hallPoster.redraw((g, W, H) => { g.fillStyle = S.en.otro.poster ? '#d9d0b0' : '#d9d0b0'; g.fillRect(0, 0, W, H); g.textAlign = 'center'; g.fillStyle = S.en.otro.poster ? '#c00' : '#222'; g.font = 'bold 30px monospace'; if (S.en.otro.poster) { g.fillText('¿DÓNDE ESTÁ', W / 2, 78); g.fillText('KIKÍN?', W / 2, 122); } else { g.fillText('¡FELIZ', W / 2, 78); g.fillText('CUMPLE!', W / 2, 122); } TX.grime(g, W, H, 6, .4); }); }
    if ((monT += dt) > .08) { monT = 0; drawMonitor(S, t); } drawEmployee(S);
    placeChars(S, t, dt, inCam);
    // luces de la lámpara de oficina
    dyn.officeCone.material.opacity = off ? 0 : .03 * gs; dyn.beamL.material.opacity = S.lightL && !off ? .06 + (S.flicker && Math.sin(t * 60) > 0 ? .05 : 0) : 0; dyn.beamR.material.opacity = S.lightR && !off ? .06 + (S.flicker && Math.sin(t * 60) > 0 ? .05 : 0) : 0;
    return { off, gs, pw };
  }

  function rigOffice(S, t, st) {
    const off = st.off, fl = S.flicker && ((t * 10) | 0) % 2 === 1, lamp = off ? 0 : (S.blackout ? 0 : (1 + Math.sin(t * 2.1) * .04)) * (st.pw ? .35 : 1);
    L.hemi.color.setHex(0x3a4258); L.hemi.groundColor.setHex(0x120e0a); L.hemi.intensity = off ? .02 : .5; fog.color.setHex(0x06070b); fog.density = .045; scene.background.setHex(0x050609);
    L.key.color.setHex(0xffe3b0); L.key.position.set(0, 3.45, 18.4); L.key.target.position.set(0, 0, 18.0); L.key.angle = 1.05; L.key.penumbra = .9; L.key.distance = 16; L.key.intensity = 48 * lamp;
    const p0 = L.p[0], p1 = L.p[1], p2 = L.p[2];
    p0.color.setHex(0x66ffbb); p0.position.set(0, 1.4, 19.2); p0.intensity = off ? 0 : 1.6; p0.distance = 6;
    p1.color.setHex(0x5a74ff); p1.position.set(-5, 2.4, 11.5); p1.intensity = off ? 0 : 20 * (1 - S.doorAnimL * .9); p1.distance = 11; // luz azul de emergencia que entra por la puerta izquierda
    p2.color.setHex(0xff3a24); p2.position.set(5, 2.4, 11.5); p2.intensity = off ? 0 : 20 * (1 - S.doorAnimR * .9); p2.distance = 11;
    L.bounce.color.setHex(0xffd9a0); L.bounce.position.set(0, .5, 17); L.bounce.intensity = off ? 0 : 2; L.bounce.distance = 8; // luz indirecta
    const ll = S.lightL && !off && !S.cam ? (fl ? 0 : 1) : 0, lr = S.lightR && !off && !S.cam ? (fl ? 0 : 1) : 0;
    L.dl.intensity = 13 * ll; L.dr.intensity = 13 * lr;
    if (S.blackout && S.bo.phase === 2) { L.key.color.setHex(0xff7a50); L.key.intensity = 26; L.key.position.set(0, 2.4, 19.4); L.key.target.position.set(0, 1.8, 17.6); L.key.angle = .6; }
    if (S.blackout && S.bo.phase === 1) { p0.intensity = 2; }
  }

  /* ---------- Render principal ---------- */
  function setFx(o) {
    const u = matFinal.uniforms; u.focus.value = o.focus || 10; u.dof.value = lvl.dof ? (o.dof === undefined ? 1 : o.dof) : 0; u.bloomK.value = o.bloom === undefined ? .55 : o.bloom; u.exposure.value = o.exp || 1.15;
    u.vig.value = o.vig === undefined ? .8 : o.vig; u.grain.value = (o.grain === undefined ? .05 : o.grain) * (CFG.fx); u.ca.value = (o.ca === undefined ? .003 : o.ca) * CFG.fx; u.cam.value = o.cam ? 1 : 0; u.glitch.value = (o.glitch || 0) * CFG.fx; u.roll.value = (o.roll || 0) * CFG.fx;
    u.scan.value = o.scan === undefined ? 1 : o.scan; u.flash.value = o.flash || 0; u.stat.value = (o.stat || 0) * CFG.fx; u.gray.value = o.gray || 0; u.tint.value.set(...(o.tint || [1, 1, 1]));
  }
  function renderScene(c, t) {
    const rf = W3.reflector(); if (rf) rf.visible = !!lvl.refl && !renderScene.noRefl;
    for (const l of [L.key, L.dl, L.dr]) { l.shadow.autoUpdate = false; l.shadow.needsUpdate = false; }
    if (lvl.shadows && frameN % 2 === 0) { L.key.shadow.needsUpdate = true; if (view === 'office') { if (L.dl.intensity > 0) L.dl.shadow.needsUpdate = true; if (L.dr.intensity > 0) L.dr.shadow.needsUpdate = true; } }
    if (frameN < 2) for (const l of [L.key, L.dl, L.dr]) l.shadow.needsUpdate = true;
    R.setRenderTarget(rtS); R.setViewport(0, 0, cw, ch); R.setScissorTest(false); R.clear(); R.render(scene, c);
  }
  function post(t) {
    const u = matFinal.uniforms; u.time.value = t; u.tScene.value = rtS.texture; u.tDepth.value = rtS.depthTexture; u.near.value = cam.near; u.far.value = cam.far;
    // bloom: filtro de brillo + desenfoque separable en 1/4 de resolución
    quad.material = matBright; matBright.uniforms.tScene.value = rtS.texture; R.setRenderTarget(rtA); R.render(quadScene, quadCam);
    quad.material = matBlur; for (let i = 0; i < 2; i++) { const sp = i ? 2.4 : 1.2; matBlur.uniforms.tIn.value = rtA.texture; matBlur.uniforms.dir.value.set(sp / rtA.width, 0); R.setRenderTarget(rtB); R.render(quadScene, quadCam); matBlur.uniforms.tIn.value = rtB.texture; matBlur.uniforms.dir.value.set(0, sp / rtA.height); R.setRenderTarget(rtA); R.render(quadScene, quadCam); }
    u.tBloom.value = rtA.texture; quad.material = matFinal; R.setRenderTarget(null); R.setViewport(0, 0, cw, ch); R.render(quadScene, quadCam);
  }
  function perf(dt) {
    frameN++; if (!adaptive || level === 'low') return; // calidad automática: si va lenta, baja un nivel
    if (dt > .034) slow++; else slow = Math.max(0, slow - 2);
    if (slow > 70 && performance.now() - lastDown > 4000) { slow = 0; lastDown = performance.now(); setQuality(level === 'high' ? 'med' : 'low'); adaptive = true; }
  }

  function frame(S, t, dt) {
    if (!ok) return; perf(dt);
    const inCam = S.cam && !S.blackout; view = inCam ? 'cam' : 'office';
    const st = worldUpdate(S, t, dt, inCam), fx = { cam: false };
    let glitch = S.glitch || 0, roll = S.camAnim < 1 ? 1 - S.camAnim : 0;
    if (inCam) {
      const r = RM[S.curCam] || RM['1A']; rigRoom(S.curCam === '6' ? '1A' : S.curCam, 1);
      const c = r.cam, pan = Math.sin(t * .28 + c.p[0]) * .11; setCam(c.p, c.t, c.fov + roll * 6, t, pan, 1);
      renderScene.noRefl = false;
      Object.assign(fx, { cam: true, focus: r.focus, dof: .7, exp: r.exp * 1.35, bloom: .6, vig: 1, grain: .09, ca: .004, glitch, roll, stat: roll * .5 + glitch * .35 + .02, gray: .35, tint: [.9, 1.05, .92], scan: 1 });
      if (S.curCam === '6') { fx.stat = .03; }
    } else {
      rigOffice(S, t, st); const px = pointer.x, py = pointer.y;
      setCam(W3.OFFICE.p, W3.OFFICE.t, W3.OFFICE.fov - roll * 3, t, -px * .1, 1); cam.rotation.x += py * -.02; cam.position.x += px * .12;
      Object.assign(fx, { focus: 6.5, dof: .8, exp: 1.2, bloom: .65, vig: .85 + (S.power < 15 ? .15 : 0), grain: .05, ca: .003 + glitch * .012, glitch: 0, roll: 0, stat: glitch > .1 ? glitch * .12 : 0, flash: (S.bang > 0 && CFG.flash) ? S.bang * .25 : 0 });
      if (glitch > .1) fx.cam = false;
    }
    for (const id of W3.ORDER) RM[id].camObj.visible = !(inCam && id === S.curCam);
    setFx(fx); renderScene(cam, t); post(t);
    if (inCam && !window.__nomap) renderMapPass(S, t);
  }

  /* ---------- Mapa isométrico en 3D ---------- */
  function mapBox() { return { x0: -26, x1: 24, z0: -25, z1: 26 }; }
  function setupMapCam(aspect) {
    const b = mapBox(), cx = (b.x0 + b.x1) / 2, cz = (b.z0 + b.z1) / 2, d = 80;
    mapCam = new THREE.OrthographicCamera(-10, 10, 10, -10, 1, 260);
    mapCam.position.set(cx + Math.sin(mapAz) * Math.cos(mapEl) * d, Math.sin(mapEl) * d, cz + Math.cos(mapAz) * Math.cos(mapEl) * d); mapCam.lookAt(cx, 0, cz); mapCam.updateMatrixWorld(true);
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; const inv = mapCam.matrixWorldInverse;
    for (const x of [b.x0, b.x1]) for (const z of [b.z0, b.z1]) for (const y of [0, 3]) { V.set(x, y, z).applyMatrix4(inv); x0 = Math.min(x0, V.x); x1 = Math.max(x1, V.x); y0 = Math.min(y0, V.y); y1 = Math.max(y1, V.y); }
    let w = x1 - x0, h = y1 - y0; const mx = (x0 + x1) / 2, my = (y0 + y1) / 2; if (w / h < aspect) w = h * aspect; else h = w / aspect; w *= 1.04; h *= 1.04;
    mapCam.left = mx - w / 2; mapCam.right = mx + w / 2; mapCam.top = my + h / 2; mapCam.bottom = my - h / 2; mapCam.updateProjectionMatrix();
  }
  function getMapRect() {
    if (mapRect) return mapRect; const el = document.getElementById('camMap'), st = document.getElementById('stage'); if (!el) return null;
    const a = el.getBoundingClientRect(), s = st.getBoundingClientRect(); if (!a.width) return null; const k = cw / s.width;
    mapRect = { x: Math.round((a.left - s.left) * k), y: Math.round((s.bottom - a.bottom) * k), w: Math.round(a.width * k), h: Math.round(a.height * k) }; setupMapCam(a.width / a.height); return mapRect;
  }
  function invalidateMap() { mapRect = null; }
  function projectPoint(x, y, z) { // devuelve 0..1 dentro del panel del mapa (origen arriba-izquierda)
    if (!mapCam) getMapRect(); if (!mapCam) return [.5, .5]; V2.set(x, y, z).project(mapCam); return [V2.x * .5 + .5, 1 - (V2.y * .5 + .5)];
  }
  function mapLayout() {
    getMapRect(); const o = {}; for (const id of W3.ORDER) { const r = RM[id], m = W3.mapRooms[id]; o[id] = { cam: projectPoint(r.cam.p[0], 1.8, r.cam.p[2]), label: projectPoint(m.cx, 0, m.cz - m.d * .28), n: r.n }; }
    o.YO = { cam: projectPoint(0, 0, 18.5), label: projectPoint(0, 0, 21) }; return o;
  }
  let selId = null, selT = 0, fovGeo = null;
  function selectMapCam(id) {
    selId = id; selT = 0; const r = RM[id]; if (!r || !r.cam) return;
    const dx = r.cam.t[0] - r.cam.p[0], dz = r.cam.t[2] - r.cam.p[2], th = Math.atan2(-dz, dx), hf = 2 * Math.atan(Math.tan(r.cam.fov * Math.PI / 360) * 16 / 9) * .75;
    if (fovGeo) fovGeo.dispose(); fovGeo = new THREE.CircleGeometry(9, 20, th - hf / 2, hf); dyn.fovCone.geometry = fovGeo; dyn.fovCone.position.set(r.cam.p[0], .15, r.cam.p[2]);
  }
  function renderMapPass(S, t) {
    const rc = getMapRect(); if (!rc || !mapCam) return; const sel = S.curCam; if (sel !== selId) selectMapCam(sel);
    selT += 1 / 60;
    // preparar la escena en modo mapa: sin techos, paredes bajas, mapa visible y luz cenital
    const saveFog = scene.fog, saveBg = scene.background, saveEnv = scene.environmentIntensity;
    for (const id of W3.ORDER) RM[id].camObj.visible = true;
    W3.roofs.visible = false; W3.walls.scale.y = .3; W3.mapOnly.visible = true; scene.fog = null; scene.background = null; scene.environmentIntensity = 1.1; mapSun.intensity = 2.4;
    const lsave = [L.hemi.intensity, L.key.intensity]; L.hemi.intensity = 2.2; const rf = W3.reflector(); if (rf) rf.visible = false;
    for (const k in dyn.markers) dyn.markers[k].visible = false; for (const k of ['rubio', 'churri', 'pelus', 'kikon', 'otro']) { dyn[k].root.visible = false; }
    for (const k in ghosts) ghosts[k].root.visible = false; dyn.kid.visible = dyn.stageShadow.visible = false; dyn.boEyes.visible = false;
    dyn.suit.visible = false;
    // resaltado de la sala seleccionada y el campo de visión de la cámara
    for (const id in W3.mapRooms) { const m = W3.mapRooms[id]; m.hl.material.opacity = id === sel ? .3 + Math.sin(t * 5) * .1 + Math.max(0, .5 - selT) * .8 : .1; m.hl.material.color.setHex(id === sel ? 0x44ffaa : (m.tint || 0x88aaff)); }
    const e = clampN(selT / .35, 0, 1), ease = 1 - Math.pow(1 - e, 3); dyn.fovCone.visible = sel !== '6'; dyn.fovCone.scale.setScalar(.2 + .8 * ease); dyn.fovCone.material.opacity = .22 + Math.sin(t * 6) * .06;
    for (const id of W3.ORDER) { const c = RM[id]; c.camLed.visible = ((t * 2 + W3.ORDER.indexOf(id)) | 0) % 2 === 0 || id === sel; c.camObj.scale.setScalar(id === sel ? 2.6 + Math.sin(t * 8) * .3 : 1.8); }
    // zonas de peligro: la entrada a cada puerta de la oficina; se encienden si un Kikoso espera ahí
    const dL = S.en.rubio.loc === 'DOORL', dR = S.en.churri.loc === 'DOORR' || S.en.kikon.loc === 'DOORR';
    dyn.danger[0].material.opacity = (.14 + Math.sin(t * 3) * .06) + (dL ? .35 + Math.sin(t * 14) * .15 : 0); dyn.danger[1].material.opacity = (.14 + Math.sin(t * 3 + 1) * .06) + (dR ? .35 + Math.sin(t * 14) * .15 : 0);
    dyn.youRing.scale.setScalar(1 + (t % 1) * .6); dyn.youRing.material.opacity = 1 - (t % 1);
    // ubicación de los Kikosos: última vez que se les vio por cámara (o todos, con la ayuda activada)
    const where = { rubio: placeId(S.en.rubio.loc), churri: placeId(S.en.churri.loc), kikon: placeId(S.en.kikon.loc), pelus: S.en.pelus.running ? '2A' : '1C' };
    for (const k in where) {
      const rid = where[k], inSel = rid === sel && !(k === 'kikon' && !HALL[rid] && !S.en.kikon.loc.startsWith('DOOR')) && !(k === 'pelus' && S.en.pelus.stage === 0 && !S.en.pelus.running) && !(k === 'pelus' && S.en.pelus.stage === 1);
      if (inSel) lastSeen[k] = { room: rid, t };
      const ls = lastSeen[k], m = dyn.markers[k]; let a = 0, room = null;
      if (CFG.mapHelp) { room = rid; a = 1; } else if (ls) { const age = t - ls.t; room = ls.room; a = age < 4 ? 1 : clampN(1 - (age - 4) / 5, 0, 1); }
      if (room && a > .02 && W3.mapRooms[room]) { const mr = W3.mapRooms[room], idx = ['rubio', 'churri', 'pelus', 'kikon'].indexOf(k); m.position.set(mr.cx + (idx % 2 - .5) * Math.min(3, mr.w * .3), 0, mr.cz + (idx > 1 ? 1.4 : -.6)); m.visible = true; m.children.forEach(ch2 => ch2.material.opacity = a * (CFG.mapHelp ? 1 : .8)); m.children[0].position.y = 1.6 + Math.sin(t * 3 + idx) * .2; }
    }
    // dibujar en el panel
    R.setRenderTarget(null); R.setScissorTest(true); R.setScissor(rc.x, rc.y, rc.w, rc.h); R.setViewport(rc.x, rc.y, rc.w, rc.h); R.setClearColor(0x04070b, 1); R.clear(true, true, false);
    R.autoClear = false; R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 1.05; R.outputColorSpace = THREE.SRGBColorSpace;
    const shadowSave = R.shadowMap.autoUpdate; R.render(scene, mapCam);
    R.autoClear = true; R.toneMapping = THREE.NoToneMapping; R.setScissorTest(false); R.setClearColor(0x000000, 1); R.setViewport(0, 0, cw, ch);
    W3.roofs.visible = true; W3.walls.scale.y = 1; W3.mapOnly.visible = false; scene.fog = saveFog; scene.background = saveBg; scene.environmentIntensity = saveEnv; mapSun.intensity = 0; L.hemi.intensity = lsave[0]; dyn.suit.visible = true;
  }

  /* ---------- Menú ---------- */
  function menu(t, dt) {
    if (!ok) return; perf(dt); view = 'menu';
    const S = { en: { rubio: { loc: '1A' }, churri: { loc: '1A' }, kikon: { loc: '1A' }, pelus: { stage: 0, running: false }, otro: { inOffice: false, poster: false } }, ev: { flash: null, ghost: null, blip: 0, posterFlash: 0, stageShadow: 0, mirror: 0 }, power: 100, blackout: false, flicker: 0, lightL: false, lightR: false, doorL: false, doorR: false, doorAnimL: 0, doorAnimR: 0, cam: true, curCam: '1A', t: 0, night: 1, watch: {}, glitch: 0, camAnim: 1, bang: 0, callActive: false, custom: false, bo: { phase: 0 } };
    worldUpdate(S, t, dt, true);
    // los tres Kikosos del escenario con los ojos encendiéndose de vez en cuando
    ['rubio', 'churri', 'kikon'].forEach((k, i) => { const c = dyn[k], on = Math.sin(t * .7 + i * 2.1) > -.2; c.root.visible = true; c.appear = 1; c.root.position.set(-4 + i * 4, .6, -21.2); c.root.rotation.y = Math.sin(t * .3 + i) * .25; c.update(t, dt, { alpha: on ? 1 : .0, glow: Math.sin(t * .9 + i) > .6, eyesOnly: !on, look: Math.sin(t * .4 + i) * .4, mouth: 0 }); });
    rigRoom('1A', .9 + Math.sin(t * 30) * (Math.sin(t * 2.3) > .85 ? .25 : 0));
    const a = t * .06; setCam([Math.sin(a) * 3.5, 1.9 + Math.sin(t * .2) * .15, -5 + Math.cos(a * 1.3) * 1.2], [Math.sin(a * .7) * 1.2, 1.5, -21.5], 52, t, 0, 1);
    renderScene.noRefl = false; setFx({ focus: 16, dof: 1.1, exp: 1.0, bloom: .9, vig: 1.1, grain: .08, ca: .006, scan: 1 }); renderScene(cam, t); post(t);
  }

  /* ---------- Sustos en 3D ---------- */
  const ease = x => 1 - Math.pow(1 - clampN(x, 0, 1), 3);
  function jump(S, who, j, dt) {
    if (!ok || !dyn[who]) return; view = 'jump'; const t = performance.now() / 1000, c = dyn[who], P = W3.OFFICE;
    for (const k of ['rubio', 'churri', 'kikon', 'pelus', 'otro']) dyn[k].root.visible = false; for (const k in ghosts) ghosts[k].root.visible = false; dyn.boEyes.visible = false;
    const fake = Object.assign({}, S, { blackout: who === 'kikon', ev: Object.assign({}, S.ev, { blip: 0, flash: null, ghost: null }), cam: false, bang: 0 });
    worldUpdate(fake, t, dt, false); for (const k of ['rubio', 'churri', 'kikon', 'pelus', 'otro']) dyn[k].root.visible = false;
    let pos = [0, 0, 19], pose = { mouth: 1, glow: true, arms: .6 }, rotY = 0, shake = 0, flash = 0, key = 1, vis = true, stat = 0, ca = .01;
    const head = 1.9;
    switch (who) {
      case 'rubio': { const p = ease(j / .16); pos = [lerpN(-3.2, 0, p), 0, lerpN(12.6, 18.7, p)]; pose = { mouth: Math.min(1, j * 8), glow: true, arms: .5 + Math.sin(j * 30) * .2, lean: -.25 + Math.sin(j * 40) * .1, shake: j > .16 ? .5 : 0 }; shake = j > .16 ? .05 : 0; flash = j < .08 ? (.08 - j) * 12 : 0; break; }
      case 'churri': { const p = ease(j / .3); pos = [Math.sin(j * 20) * .08, lerpN(-2.6, 0, p), 18.9 + Math.sin(j * 24) * .05]; pose = { mouth: 1, glow: true, arms: .7, shake: .4, lean: Math.sin(j * 20) * .12 }; shake = j > .3 ? .04 : 0; flash = j < .08 ? (.08 - j) * 10 : 0; break; }
      case 'pelus': { if (j < .75) { const lap = (j / .25) % 1; pos = [lerpN(-9, 9, lap), 0, 11.5]; rotY = Math.PI / 2; pose = { walk: 1, mouth: 1, arms: .7, lean: .25, glow: true }; key = .3; } else { const p = ease((j - .75) / .22); pos = [0, 0, lerpN(13, 18.8, p)]; pose = { mouth: 1, glow: true, arms: .8, shake: .5 }; shake = .05; flash = j < .85 ? (.85 - j) * 6 : 0; } break; }
      case 'kikon': { if (j < 1.3) { pos = [0, 0, lerpN(15, 17.6, j / 1.3)]; pose = { eyesOnly: true, glow: false }; key = .05; } else { const p = ease((j - 1.3) / .12); pos = [0, 0, lerpN(17.6, 19.1, p)]; pose = { mouth: 1, glow: true, arms: .6, shake: j > 1.4 ? .5 : 0 }; shake = j > 1.4 ? .06 : 0; flash = j < 1.38 ? 0 : (j < 1.5 ? (1.5 - j) * 8 : 0); } break; }
      case 'otro': { const f = Math.random() < .35; pos = [(Math.random() - .5) * (j < 1 ? 3 : .2), 0, 18.4 + Math.random() * .6]; vis = j < 1.6 ? !f : false; pose = { mouth: 1, glow: true, arms: .1, shake: .8 }; stat = j > .5 ? .35 : .1; ca = .03; shake = .03; break; }
    }
    c.root.position.set(pos[0], pos[1], pos[2]); c.root.rotation.y = rotY; c.appear = 1; c.update(t, dt, pose); c.root.visible = vis;
    // luces dramáticas
    L.hemi.intensity = .2 * key; L.key.intensity = 17 * key; L.key.color.setHex(who === 'kikon' ? 0xff6a40 : 0xfff0e0); L.key.position.set(0, 2.4, 21.6); L.key.target.position.set(pos[0], 1.9, pos[2]); L.key.angle = .9; L.key.distance = 20; L.key.shadow.needsUpdate = true;
    L.dl.intensity = L.dr.intensity = 0; L.p.forEach(p => p.intensity = 0); fog.density = .03;
    const dx = (Math.random() - .5) * shake * 2, dy = (Math.random() - .5) * shake * 2;
    setCam([P.p[0] + dx, P.p[1] + dy, P.p[2]], [pos[0], who === 'kikon' && j < 1.3 ? 1.8 : head, pos[2]], who === 'pelus' && j < .75 ? 56 : 62 - (j > .1 ? 6 : 0), t, 0, 0);
    renderScene.noRefl = false; setFx({ focus: 18.5 - pos[2] + 1.8, dof: .5, exp: 1.3, bloom: .9, vig: 1, grain: .12, ca, stat, glitch: who === 'otro' ? .8 : who === 'rubio' ? .25 : .1, flash: CFG.flash ? flash : 0, cam: who === 'otro' });
    renderScene(cam, t); post(t);
  }

  /* ---------- Selección con el ratón (secretos y atajos de la oficina) ---------- */
  function pick(clientX, clientY) {
    if (!ok || view !== 'office') return null; const r = cvs.getBoundingClientRect(); const x = ((clientX - r.left) / r.width) * 2 - 1, y = -((clientY - r.top) / r.height) * 2 + 1;
    ray.setFromCamera({ x, y }, cam); const hit = ray.intersectObjects(W3.hot, false)[0]; return hit ? hit.object.userData.hot : null;
  }
  return { _dbg: () => ({ cam, R, scene }), projectPoint, init, get ok() { return ok; }, frame, menu, jump, pick, setPointer, resize, setQuality, mapLayout, invalidateMap, get level() { return level; } };
})();
