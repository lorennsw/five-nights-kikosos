'use strict';
/* Modelos 3D de los Kikosos (primitivas de Three.js) con animaciones propias.
   Cada modelo se controla con una "pose": { lean, arms, mouth, look, glow, alpha, eyesOnly, walk, seed } */
const Chars = (() => {
  const COL = { rubio: 0xe8c64a, churri: 0xe88fb4, pelus: 0x8a5a3a, kikon: 0x6b4328, otro: 0x7d8aa0 };
  const SPH = new THREE.SphereGeometry(1, 28, 18), CONE = new THREE.ConeGeometry(1, 1, 14), CYL = new THREE.CylinderGeometry(1, 1, 1, 24), BOX = new THREE.BoxGeometry(1, 1, 1);
  let blobTex = null;
  function blobTexture() {
    if (blobTex) return blobTex; const c = TX.cvs(128, 128), g = c.getContext('2d'), gr = g.createRadialGradient(64, 64, 4, 64, 64, 62);
    gr.addColorStop(0, 'rgba(0,0,0,.85)'); gr.addColorStop(.6, 'rgba(0,0,0,.35)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); return (blobTex = new THREE.CanvasTexture(c));
  }
  function label(txt, w, h, bg, fg, font) {
    return TX.sign(w, h, (g, W, H) => { g.fillStyle = bg; g.fillRect(0, 0, W, H); g.fillStyle = fg; g.font = font; g.textAlign = 'center'; g.textBaseline = 'middle'; const L = txt.split('\n'); L.forEach((s, i) => g.fillText(s, W / 2, H / 2 + (i - (L.length - 1) / 2) * parseInt(font.match(/(\d+)px/)[1]) * 1.2)); TX.grime(g, W, H, 6, .3); }).tex;
  }

  function make(k) {
    const root = new THREE.Group(), body = new THREE.Group(), mats = [], parts = [], eyeParts = [];
    root.add(body);
    const mat = (c, o = {}) => { const m = new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: .48, metalness: 0, alphaHash: true, envMapIntensity: .9 }, o)); mats.push(m); return m; };
    const basic = c => { const m = new THREE.MeshBasicMaterial({ color: c, alphaHash: true }); mats.push(m); return m; };
    const add = (par, geo, m, x, y, z, sx = 1, sy = 1, sz = 1, eye) => { const me = new THREE.Mesh(geo, m); me.position.set(x, y, z); me.scale.set(sx, sy, sz); me.castShadow = !eye; me.receiveShadow = !eye; par.add(me); (eye ? eyeParts : parts).push(me); return me; };
    const col = COL[k], plastic = mat(col, { roughness: .38, metalness: .05 }), dark = mat(0x140c08, { roughness: .8 }), inner = mat(k === 'rubio' ? 0xe6709a : 0x3a1a14, { roughness: .8 });
    const S = k === 'kikon' ? 1.12 : k === 'pelus' ? .92 : 1;
    root.scale.setScalar(S);

    /* ---- cuerpo ---- */
    add(body, new THREE.CapsuleGeometry(.44, .55, 8, 20), plastic, 0, 1.05, 0, 1, 1, .86);
    add(body, SPH, mat(new THREE.Color(col).multiplyScalar(.7).getHex(), { roughness: .6 }), 0, .85, .08, .42, .4, .4); // vientre oscuro
    for (const d of [-1, 1]) {
      add(body, new THREE.CapsuleGeometry(.18, .42, 6, 14), plastic, d * .24, .33, 0);
      add(body, SPH, dark, d * .24, .07, .12, .22, .11, .33);
    }
    /* ---- cabeza ---- */
    const head = new THREE.Group(); head.position.set(0, 1.98, 0); body.add(head);
    add(head, SPH, plastic, 0, 0, 0, .58, .52, .52);
    const eyeX = .22, eyeY = .06, eyeZ = .46, scl = [], pup = [];
    const eye = (x, y, r, hollow) => {
      const s = add(head, SPH, basic(0xf4f4f4), x, y, eyeZ - .02, r, r * 1.12, r * .5, true), p = add(head, SPH, basic(0x000000), x, y - .01, eyeZ + .06, r * .42, r * .5, r * .3, true);
      p.userData.b = p.scale.clone(); if (hollow) { s.material.color.set(0x000000); }
      scl.push(s); pup.push(p); return s;
    };
    if (k === 'otro') { eye(-eyeX, eyeY, .16, true); eye(eyeX, eyeY, .16, true); for (const d of [-1, 1]) { const rd = add(head, SPH, basic(0xff3322), d * eyeX, eyeY, eyeZ + .12, .035, .035, .02, true); rd.userData.redPupil = true; } }
    else if (k === 'pelus') { eye(eyeX, eyeY, .19); // ojo derecho grande; izquierdo cosido con botón
      add(head, SPH, dark, -eyeX, eyeY, eyeZ - .03, .17, .2, .08, true); add(head, BOX, basic(0xdddddd), -eyeX, eyeY - .2, eyeZ + .04, .018, .38, .01, true); add(head, CYL, mat(0x333333, { metalness: .8, roughness: .3 }), -eyeX, eyeY - .4, eyeZ + .05, .07, .02, .07).rotation.x = Math.PI / 2; }
    else { eye(-eyeX, eyeY, .15); eye(eyeX, eyeY, .15); }
    // cejas furiosas
    const brows = []; if (k !== 'otro') for (const d of [-1, 1]) { const b = add(head, BOX, mat(0x000000), d * .2, eyeY + .2, eyeZ + .01, .22, .045, .05); b.rotation.z = -d * .45; b.visible = false; brows.push(b); }
    // boca con dientes
    const mouth = new THREE.Group(); mouth.position.set(0, -.2, .44); head.add(mouth);
    const mDark = add(mouth, SPH, mat(0x1a0000, { roughness: .9 }), 0, 0, 0, .26, .06, .1);
    const teethU = [], teethL = [], tm = mat(0xeeeadd, { roughness: .35 });
    for (let i = -4; i <= 4; i++) {
      const tu = add(mouth, CONE, tm, i * .052, .02, .05, .026, .09, .026); tu.rotation.x = Math.PI; teethU.push(tu);
      const tl = add(mouth, CONE, tm, i * .052, -.02, .05, .026, .09, .026); teethL.push(tl);
    }
    /* ---- brazos ---- */
    const arms = [];
    for (const d of [-1, 1]) {
      const a = new THREE.Group(); a.position.set(d * .6, 1.5, 0); body.add(a);
      add(a, new THREE.CapsuleGeometry(.13, .5, 6, 12), plastic, 0, -.38, 0); add(a, SPH, mat(0x20120a, { roughness: .6 }), 0, -.82, 0, .15, .15, .15);
      arms.push(a);
    }
    /* ---- rasgos propios ---- */
    const extra = {};
    if (k === 'rubio') { // orejas largas y rosadas, nariz y guitarra
      for (const d of [-1, 1]) { const e = new THREE.Group(); e.position.set(d * .3, .42, 0); e.rotation.z = -d * .12; head.add(e); add(e, new THREE.CapsuleGeometry(.13, .7, 6, 14), plastic, 0, .48, 0, 1, 1, .55); add(e, new THREE.CapsuleGeometry(.07, .6, 6, 10), inner, 0, .5, .05, 1, 1, .4); extra['ear' + d] = e; }
      add(head, SPH, mat(0xe6709a, { roughness: .3 }), 0, -.05, .5, .07, .05, .05);
      const gt = new THREE.Group(); gt.position.set(.1, .0, .0); arms[1].add(gt); gt.position.set(.05, -.7, .1); gt.rotation.set(.3, 0, 1.0);
      add(gt, BOX, mat(0xaa3333, { roughness: .25, metalness: .1 }), 0, 0, 0, .5, .64, .1); add(gt, BOX, mat(0x4a3322, { roughness: .6 }), 0, .6, 0, .08, .75, .06); add(gt, CYL, mat(0x111111, { metalness: .6 }), 0, 0, .07, .1, .02, .1).rotation.x = Math.PI / 2; extra.guitar = gt;
    }
    if (k === 'churri') { // gorro de cocinera, pico, delantal con letrero
      const hat = new THREE.Group(); hat.position.set(0, .46, 0); head.add(hat); const wh = mat(0xf4f4f4, { roughness: .8 });
      add(hat, CYL, wh, 0, .02, 0, .38, .12, .36); for (const [x, y, s] of [[-.22, .26, .24], [0, .34, .3], [.22, .26, .24], [-.1, .2, .26], [.12, .2, .26]]) add(hat, SPH, wh, x, y, 0, s, s * .9, s * .9);
      add(head, SPH, mat(0xdd2222, { roughness: .3 }), 0, .27, .2, .06, .1, .05);
      const beak = add(head, CONE, mat(0xff9900, { roughness: .35 }), 0, -.07, .56, .13, .26, .1); beak.rotation.x = Math.PI / 2;
      const ap = add(body, BOX, new THREE.MeshStandardMaterial({ map: label('¡A COMER,\nKIKÍN!', 256, 256, '#f4f4f4', '#cc3333', 'bold 36px monospace'), roughness: .85, alphaHash: true }), 0, 1.0, .4, .62, .66, .05); mats.push(ap.material);
      for (const d of [-1, 1]) add(body, CYL, mat(0x888888, { metalness: .8, roughness: .3 }), d * .05, 1.2, .0, .01, .01, .01);
      extra.ladle = add(arms[0], CYL, mat(0x999999, { metalness: .9, roughness: .25 }), 0, -.95, .1, .03, .4, .03); extra.ladle.rotation.x = .5;
    }
    if (k === 'pelus' || k === 'kikon' || k === 'otro') { // orejas de oso
      for (const d of [-1, 1]) { const e = add(head, SPH, plastic, d * .5, .36, 0, .2, .2, .12); e.rotation.z = d * .3; add(head, SPH, inner, d * .5, .36, .08, .11, .11, .05); }
    }
    if (k === 'pelus') {
      add(head, SPH, mat(0xc9a27a, { roughness: .6 }), -.12, -.13, .43, .2, .14, .12); add(head, SPH, mat(0xc9a27a, { roughness: .6 }), .12, -.13, .43, .2, .14, .12); add(head, SPH, mat(0x2a1a10, { roughness: .3 }), -.08, -.08, .54, .08, .06, .05);
      const bag = new THREE.Group(); bag.position.set(.15, -.84, .1); arms[1].add(bag);
      add(bag, BOX, new THREE.MeshStandardMaterial({ map: label('PREMIOS', 128, 160, '#6a4a2a', '#eecbaa', 'bold 22px monospace'), roughness: .8, alphaHash: true }), 0, -.15, 0, .4, .5, .16); mats.push(bag.children[0].material); add(bag, CYL, mat(0xe8c64a, { roughness: .6 }), 0, .15, 0, .12, .08, .12); extra.bag = bag;
    }
    if (k === 'kikon') {
      const hat = new THREE.Group(); hat.position.set(0, .48, 0); hat.rotation.z = .05; head.add(hat); const bk = mat(0x0b0b0c, { roughness: .25, metalness: .2 });
      add(hat, CYL, bk, 0, 0, 0, .46, .04, .44); add(hat, CYL, bk, 0, .3, 0, .28, .6, .27); add(hat, CYL, mat(0xcc2222, { roughness: .5 }), 0, .1, 0, .285, .11, .275);
      add(head, SPH, mat(0xa97b50, { roughness: .6 }), 0, -.13, .38, .3, .22, .2); add(head, SPH, mat(0x2a1a10, { roughness: .3 }), 0, -.05, .55, .09, .06, .05);
      const bow = new THREE.Group(); bow.position.set(0, 1.62, .38); body.add(bow); const rm = mat(0xcc2222, { roughness: .4 });
      for (const d of [-1, 1]) { const c = add(bow, CONE, rm, d * .13, 0, 0, .13, .26, .1); c.rotation.z = d * -Math.PI / 2; } add(bow, SPH, mat(0xee4444, { roughness: .3 }), 0, 0, .02, .06, .06, .06);
    }
    if (k === 'otro') {
      const hat = add(head, CONE, mat(0x3a2a1a, { roughness: .8 }), -.05, .68, 0, .2, .5, .2); hat.rotation.z = .35;
      const xm = basic(0x111111); for (let i = -2; i <= 2; i++) for (const a of [.6, -.6]) { const s = add(body, BOX, xm, i * .18, 1.28, .38, .02, .13, .02); s.rotation.z = a; }
      add(head, BOX, basic(0x111111), -.3, -.02, .44, .14, .02, .02).rotation.z = .5; add(head, BOX, basic(0x111111), .3, -.12, .44, .14, .02, .02).rotation.z = -.5; // grietas
    }
    // sombra "de contacto" bajo los pies (se ve aunque no haya luz que proyecte)
    const blob = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 2.2), new THREE.MeshBasicMaterial({ map: blobTexture(), transparent: true, depthWrite: false, opacity: .8 }));
    blob.rotation.x = -Math.PI / 2; blob.position.y = .015; root.add(blob);

    /* ---- control ---- */
    const api = {
      k, root, mats, seed: Math.random() * 10, appear: 1, target: 1, pose: {},
      update(t, dt, p) {
        p = p || {}; this.pose = p; const sd = this.seed;
        this.appear += (this.target - this.appear) * Math.min(1, dt * 3);
        const a = (p.alpha === undefined ? 1 : p.alpha) * this.appear;
        for (const m of mats) m.opacity = Math.max(.001, a);
        blob.material.opacity = .8 * a;
        root.visible = a > .01;
        const eyesOnly = !!p.eyesOnly; for (const m of parts) m.visible = !eyesOnly; blob.visible = !eyesOnly;
        // respiración, balanceo
        const br = 1 + Math.sin(t * 1.6 + sd) * .012;
        body.scale.set(1, br, 1);
        body.rotation.z = (p.lean || 0) + Math.sin(t * .9 + sd) * .015; body.rotation.x = p.lean2 || 0;
        // cabeza: mira hacia donde indique look, con micro-movimientos propios
        let hy = (p.look || 0) * .55 + Math.sin(t * .7 + sd) * .1, hz = Math.sin(t * .5 + sd * 2) * .05;
        if (k === 'kikon') hy += Math.sin(t * .35 + sd) * .35;
        if (k === 'pelus') { hz += Math.sin(t * 3 + sd) > .93 ? .3 : 0; hy += Math.sin(t * 2.3) > .9 ? -.4 : 0; }
        head.rotation.set(0, hy, hz);
        // brazos
        const up = p.arms || 0, base = .12 + up * 2.4, sw = Math.sin(t * 1.3 + sd) * .05;
        arms[0].rotation.z = -(base + sw); arms[1].rotation.z = base + sw; arms[0].rotation.x = arms[1].rotation.x = 0;
        if (k === 'rubio' && up < .3) { arms[1].rotation.z = .3; arms[1].rotation.x = -.7 + Math.sin(t * 6 + sd) * (p.strum || .05); }
        if (k === 'churri' && up < .3) { arms[0].rotation.x = -.5 + Math.sin(t * 3 + sd) * .35; arms[0].rotation.z = -.35; }
        if (p.walk) { const w = Math.sin(t * 9 + sd); arms[0].rotation.x += w * .7 * p.walk; arms[1].rotation.x -= w * .7 * p.walk; body.position.y = Math.abs(w) * .08 * p.walk; } else body.position.y = 0;
        if (extra['ear-1']) { extra['ear-1'].rotation.z = .12 + Math.sin(t * 1.1 + sd) * .06 + (Math.sin(t * 7 + sd) > .97 ? .35 : 0); extra['ear1'].rotation.z = -.12 - Math.sin(t * 1.3 + sd) * .06; }
        // boca y expresiones
        const open = p.mouth || 0, angry = open > .6 || p.glow;
        mDark.scale.set(.26 + open * .12, .01 + open * .2, .1); mDark.visible = true;
        const show = open > .35; teethU.forEach((tt, i) => { tt.visible = show; tt.position.y = .02 + open * .13; }); teethL.forEach(tt => { tt.visible = show; tt.position.y = -.02 - open * .13; });
        mouth.position.y = -.2 - open * .05;
        brows.forEach(b => b.visible = angry);
        const yellow = !!p.glow, pr = open > .6 ? .5 : 1;
        scl.forEach(s => { if (k !== 'otro') s.material.color.set(yellow ? 0xffe92b : 0xf4f4f4); });
        pup.forEach(q => q.scale.copy(q.userData.b).multiplyScalar((yellow ? .7 : 1) * pr));
        for (const e of eyeParts) e.visible = true;
        pup.forEach(q => { if (eyesOnly) q.visible = false; });
        // el Otro Kike tiembla y parpadea
        if (k === 'otro') { const g = Math.random() < .05 ? .06 : 0; root.position.x += 0; body.position.x = (Math.random() - .5) * g * 2; body.position.z = (Math.random() - .5) * g; root.visible = root.visible && true; if (Math.random() < .015) root.visible = false; }
        if (p.shake) { body.position.x += (Math.random() - .5) * p.shake; body.position.y += (Math.random() - .5) * p.shake * .6; }
      },
      eyeWorld(v) { head.getWorldPosition(v); return v; },
      head, arms,
    };
    return api;
  }
  return { make, COL };
})();
