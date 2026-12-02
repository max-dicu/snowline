'use strict';
// SNOWLINE – Fahrzeuge: Modelle (geschwungene Karosserien, Tiere aus den Maxi-D-Spielen) und Fahrphysik
// (Längs-/Querkräfte, Grip je Untergrund und Wetter, Driften, Handbremse, Federung, Sprünge, Gänge/Drehzahl).
(function () {
  const T = THREE, SL = window.SL, clamp = SL.clamp, lerp = SL.lerp;
  // Werte: vmax km/h, acc, grip (Straße), snow (Faktor im Schnee), ice, steer, mass, susp, drift, kind
  const CARS = SL.CARS = [
    { id: 'schneefuchs', n: 'Schneefuchs Rally', cat: 'Rallye', price: 0, vmax: 205, acc: 15, grip: 8.5, snow: .85, ice: .45, steer: 1.0, susp: .32, drift: 1.2, col: '#e8e8ec', acc2: '#d82a2a', body: 'rally' },
    { id: 'kristall', n: 'Kristall GT', cat: 'Sportwagen', price: 4000, vmax: 255, acc: 17, grip: 10, snow: .6, ice: .32, steer: .95, susp: .2, drift: 1, col: '#2a6ad8', acc2: '#111111', body: 'gt' },
    { id: 'blizzard', n: 'Blizzard Hyper', cat: 'Supercar', price: 12000, vmax: 320, acc: 22, grip: 11, snow: .5, ice: .28, steer: .9, susp: .15, drift: .8, col: '#f2f2f2', acc2: '#3ac8ff', body: 'hyper' },
    { id: 'gletscher', n: 'Gletscher 4x4', cat: 'Offroad', price: 6000, vmax: 175, acc: 13, grip: 8, snow: 1.0, ice: .6, steer: .85, susp: .55, drift: .9, col: '#4a5a3a', acc2: '#1a1a1a', body: 'offroad' },
    { id: 'polar', n: 'Polar SUV', cat: 'SUV', price: 3000, vmax: 190, acc: 12, grip: 8, snow: .9, ice: .5, steer: .85, susp: .4, drift: .8, col: '#8a1a1a', acc2: '#e8e8e8', body: 'suv' },
    { id: 'walross', n: 'Das Walross', cat: 'Tier', price: 5000, vmax: 160, acc: 11, grip: 6, snow: 1.2, ice: 1.6, steer: .9, susp: .3, drift: 1.6, col: '#6a5048', acc2: '#e8e0c8', body: 'walross', animal: true, desc: 'Rutscht auf dem Bauch – auf Eis das schnellste Tier!' },
    { id: 'capy', n: 'Daniels Capybara', cat: 'Tier', price: 4500, vmax: 150, acc: 14, grip: 9, snow: 1.1, ice: .5, steer: 1.2, susp: .7, drift: 1, col: '#8b5e3c', acc2: '#2a2a3a', body: 'capy', animal: true, desc: 'Springt über jede Schneewehe.' },
    { id: 'pushasled', n: 'Pusha-Hundeschlitten', cat: 'Tier', price: 7000, vmax: 185, acc: 13, grip: 7, snow: 1.3, ice: .9, steer: 1.0, susp: .35, drift: 1.4, col: '#5d5e66', acc2: '#8a5a32', body: 'pusha', animal: true, desc: 'Pusha zieht dich durch Tiefschnee.' },
    { id: 'schneemobil', n: 'Schneemobil', cat: 'Spezial', price: 3500, vmax: 170, acc: 16, grip: 6, snow: 1.35, ice: 1.0, steer: 1.15, susp: .35, drift: 1.5, col: '#ffcc00', acc2: '#111111', body: 'sled' },
    { id: 'masikmobil', n: 'Masik-Mobil', cat: 'Spezial', price: 9000, vmax: 280, acc: 19, grip: 9, snow: .75, ice: .45, steer: 1.0, susp: .25, drift: 1.1, col: '#0c0c0e', acc2: '#b0ff40', body: 'masik', desc: 'Sechs Scheinwerfer, zwei Hörner, schnurrt laut.' }
  ];
  SL.carById = (id) => CARS.find((c) => c.id === id) || CARS[0];
  const M = (c, o) => new T.MeshStandardMaterial(Object.assign({ color: c, roughness: .4, metalness: .35 }, o || {}));
  const wheelGeo = new T.CylinderGeometry(1, 1, 1, 22).rotateZ(Math.PI / 2);
  function wheel(root, x, y, z, r, w, cust) {
    const piv = new T.Group(); piv.position.set(x, y, z); root.add(piv); const spin = new T.Group(); piv.add(spin);
    const t = new T.Mesh(wheelGeo, M(0x111111, { roughness: .9, metalness: 0 })); t.scale.set(w, r, r); spin.add(t);
    const rimM = M(cust.rim || '#c8ccd4', { metalness: .8, roughness: .25 });
    const hub = new T.Mesh(wheelGeo, rimM); hub.scale.set(w * 1.04, r * .2, r * .2); spin.add(hub);
    const ns = cust.rimStyle === 'speichen' ? 12 : cust.rimStyle === 'mono' ? 3 : 6;
    for (let i = 0; i < ns; i++) { const s = new T.Mesh(new T.BoxGeometry(1, 1, 1), rimM); s.scale.set(w * 1.03, r * 1.3, ns > 6 ? .03 : r * .2); s.rotation.x = i / ns * Math.PI; spin.add(s); }
    // Schneeketten
    if (cust.tires === 'spikes') for (let i = 0; i < 10; i++) { const k = new T.Mesh(new T.BoxGeometry(1, 1, 1), M(0x8a8e98, { metalness: .9 })); const a = i / 10 * Math.PI * 2; k.scale.set(w * 1.05, .04, .1); k.position.set(0, Math.cos(a) * r, Math.sin(a) * r); k.rotation.x = a; spin.add(k); }
    return { piv, spin, r };
  }
  function prof(pts) { const s = new T.Shape(); s.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) { const p = pts[i]; if (p.length === 4) s.quadraticCurveTo(p[2], p[3], p[0], p[1]); else s.lineTo(p[0], p[1]); } return s; }
  function ext(shape, w, mat, b) { b = b == null ? .07 : b; const g = new T.ExtrudeGeometry(shape, { depth: w - b * 2, bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelSegments: 3, curveSegments: 10 }); g.translate(0, 0, -(w - b * 2) / 2); g.rotateY(-Math.PI / 2); const m = new T.Mesh(g, mat); m.castShadow = true; return m; }
  const box = (p, c, sx, sy, sz, x, y, z) => { const m = new T.Mesh(new T.BoxGeometry(sx, sy, sz), typeof c === 'string' || typeof c === 'number' ? M(c) : c); m.position.set(x, y, z); m.castShadow = true; p.add(m); return m; };
  // Modell bauen: liefert { root, body, wheels:[{piv,spin,r,front}], lights:[], seat, len }
  SL.buildCar = function (def, cust) {
    cust = Object.assign({ paint: def.col, acc: def.acc2, rim: '#c8ccd4', rimStyle: 'sport', tires: 'winter' }, cust || {});
    const root = new T.Group(), body = new T.Group(); root.add(body);
    const paint = M(cust.paint, { metalness: .5, roughness: .28 }), dark = M(0x15161a, { roughness: .6 }), glass = new T.MeshStandardMaterial({ color: 0x0c1824, roughness: .05, metalness: .6, transparent: true, opacity: .85 }), acc = M(cust.acc);
    const W = [], lights = []; let L = 4.4, Wd = 1.95, r = .36, cockpitY = 1.15;
    const headL = new T.MeshBasicMaterial({ color: 0xfff6e0 }), tailL = new T.MeshBasicMaterial({ color: 0xff1020 });
    const carLights = (Lh, w, yH, yT) => { for (const s of [-1, 1]) { box(body, headL, .42, .12, .06, s * w * .32, yH, Lh + .02); box(body, tailL, .45, .1, .05, s * w * .34, yT, -Lh - .02); } box(body, tailL, w * .5, .04, .05, 0, yT, -Lh - .02); };
    const B = def.body;
    if (['rally', 'gt', 'hyper', 'suv', 'offroad', 'masik'].includes(B)) {
      let bodyP, cabP; const Lh = (B === 'suv' || B === 'offroad' ? 4.7 : B === 'hyper' ? 4.6 : 4.3) / 2; L = Lh * 2;
      if (B === 'rally') { bodyP = [[-Lh, .38], [-Lh, .95], [-Lh * .6, 1.02], [Lh * .35, .95], [Lh, .62, Lh * .85, .9], [Lh * .97, .32], [-Lh, .38]]; cabP = [[-Lh * .55, 1.0], [-Lh * .4, 1.42, -Lh * .55, 1.38], [Lh * .05, 1.44], [Lh * .38, .98, Lh * .25, 1.25], [-Lh * .55, 1.0]]; }
      else if (B === 'gt') { bodyP = [[-Lh, .34], [-Lh, .85], [-Lh * .5, .95, -Lh * .85, .92], [Lh * .2, .82, -Lh * .1, .97], [Lh, .45, Lh * .75, .68], [Lh * .95, .27], [-Lh, .34]]; cabP = [[-Lh * .5, .92], [Lh * .02, 1.2, -Lh * .25, 1.22], [Lh * .35, .82, Lh * .25, 1.05], [-Lh * .5, .92]]; cockpitY = 1.0; }
      else if (B === 'hyper') { bodyP = [[-Lh, .3], [-Lh * .95, .85], [-Lh * .3, .95, -Lh * .7, .98], [Lh * .3, .8, Lh * .05, .92], [Lh, .38, Lh * .8, .62], [Lh * .96, .24], [-Lh, .3]]; cabP = [[-Lh * .5, .92], [Lh * .05, 1.15, -Lh * .2, 1.18], [Lh * .35, .82, Lh * .25, 1.02], [-Lh * .5, .92]]; cockpitY = .95; }
      else if (B === 'suv' || B === 'offroad') { bodyP = [[-Lh, .55], [-Lh, 1.25], [Lh * .55, 1.25], [Lh, .95, Lh * .9, 1.2], [Lh, .5], [-Lh, .55]]; cabP = [[-Lh * .9, 1.2], [-Lh * .85, 1.95], [Lh * .25, 1.95], [Lh * .55, 1.22], [-Lh * .9, 1.2]]; cockpitY = 1.75; r = .46; Wd = 2.05; }
      else { bodyP = [[-Lh, .34], [-Lh, .9], [-Lh * .4, 1.0], [Lh * .3, .9], [Lh, .5, Lh * .8, .75], [Lh * .96, .3], [-Lh, .34]]; cabP = [[-Lh * .5, .98], [Lh * .05, 1.25, -Lh * .25, 1.27], [Lh * .35, .9, Lh * .25, 1.1], [-Lh * .5, .98]]; }
      body.add(ext(prof(bodyP), Wd, paint, .1));
      const cab = ext(prof(cabP), Wd * .82, glass, .06); body.add(cab);
      if (B === 'suv' || B === 'offroad') { box(body, paint, Wd * .84, .08, L * .55, 0, 1.97, -Lh * .3); box(body, dark, Wd * .7, .1, L * .4, 0, 2.05, -Lh * .3); }
      else { const roof = ext(prof([[-Lh * .35, (B === 'rally' ? 1.38 : 1.12)], [Lh * .02, (B === 'rally' ? 1.44 : 1.18)], [Lh * .02, (B === 'rally' ? 1.41 : 1.15)], [-Lh * .35, (B === 'rally' ? 1.35 : 1.09)]]), Wd * .76, paint, .02); body.add(roof); }
      for (const s of [-1, 1]) { box(body, dark, .06, .15, L * .8, s * (Wd / 2 + .01), .45, 0); }
      box(body, dark, Wd * .86, .14, .3, 0, .35, -Lh + .05);
      if (B === 'rally') { box(body, acc, .15, .02, L * .95, -.25, 1.05, 0); box(body, acc, .15, .02, L * .95, .25, 1.05, 0); box(body, dark, Wd * .9, .06, .45, 0, 1.48, -Lh + .35); for (const s of [-1, 1]) { box(body, dark, .05, .4, .2, s * Wd * .35, 1.25, -Lh + .35); box(body, headL, .3, .3, .05, s * .35, 1.05, Lh * .55 + .1).rotation.x = -.6; } const num = new T.Mesh(new T.CircleGeometry(.35, 20), new T.MeshBasicMaterial({ color: 0xffffff })); for (const s of [-1, 1]) { const n2 = num.clone(); n2.position.set(s * (Wd / 2 + .02), .72, 0); n2.rotation.y = s * Math.PI / 2; body.add(n2); } }
      if (B === 'gt' || B === 'hyper') { for (const s of [-1, 1]) box(body, new T.MeshBasicMaterial({ color: cust.acc }), .02, .03, L * .7, s * (Wd / 2 + .03), .7, 0); box(body, dark, Wd * .95, .05, .4, 0, 1.15, -Lh + .25); for (const s of [-1, 1]) box(body, dark, .05, .3, .15, s * Wd * .3, .98, -Lh + .25); }
      if (B === 'offroad') { box(body, dark, Wd * 1.0, .25, .25, 0, .65, Lh + .15); for (let i = 0; i < 4; i++) box(body, headL, .2, .2, .08, -.45 + i * .3, 2.08, Lh * .1); box(body, M(0x222222), .5, .5, .3, 0, 1.3, -Lh - .2); }
      if (B === 'masik') { for (const s of [-1, 1]) { const ear = new T.Mesh(new T.ConeGeometry(.22, .55, 4), paint); ear.position.set(s * .5, 1.35, -Lh * .2); body.add(ear); const horn = new T.Mesh(new T.ConeGeometry(.06, .6, 6), M(0x3a3a3a)); horn.position.set(s * .3, 1.45, -Lh * .1); horn.rotation.x = -.4; body.add(horn); } for (let i = 0; i < 6; i++) { const e = new T.Mesh(new T.SphereGeometry(.09, 8, 6), new T.MeshBasicMaterial({ color: 0xb0ff40 })); e.position.set((i % 3 - 1) * .32, .65 + Math.floor(i / 3) * .14, Lh + .01); body.add(e); } const tail = new T.Mesh(new T.CylinderGeometry(.06, .04, 1.4, 6), paint); tail.position.set(0, 1.3, -Lh - .2); tail.rotation.x = -.8; body.add(tail); }
      carLights(Lh, Wd, B === 'suv' || B === 'offroad' ? 1.05 : .7, B === 'suv' || B === 'offroad' ? 1.0 : .82);
      const zf = Lh * .62, zr = -Lh * .62;
      for (const s of [-1, 1]) { W.push(Object.assign(wheel(root, s * Wd * .44, r, zf, r, .3, cust), { front: true })); W.push(Object.assign(wheel(root, s * Wd * .44, r, zr, r + .01, .32, cust), { front: false })); }
    } else if (B === 'sled') {
      L = 3; const p = M(cust.paint, { metalness: .4, roughness: .3 });
      body.add(ext(prof([[-1.3, .35], [-1.2, .9], [.2, .95], [1.1, .75, .8, .95], [1.4, .35], [-1.3, .35]]), 1.0, p, .08));
      box(body, M(0x111111), .6, .2, 1.1, 0, 1.0, -.4); box(body, glass, .8, .4, .05, 0, 1.2, .55).rotation.x = -.5;
      for (const s of [-1, 1]) { box(body, M(0xc8c8c8), .1, .06, 1.8, s * .55, .12, .6); box(body, M(0x222222), .06, .35, .08, s * .55, .25, .9); }
      box(body, M(0x111111), .9, .35, 1.3, 0, .3, -1.1); box(body, headL, .3, .12, .05, 0, .8, 1.42);
      W.push(Object.assign(wheel(root, 0, .3, -1.1, .3, .7, cust), { front: false, hidden: true }));
      cockpitY = 1.5;
    } else {
      // Tiere: Modelle aus den anderen Spielen + Sattel
      const kind = B === 'walross' ? 'walross' : B === 'capy' ? 'daniel' : 'pusha';
      const g = window.MDM ? MDM.build(kind) : new T.Group(); body.add(g); body.userData.animal = g;
      if (B === 'pusha') { g.scale.setScalar(.75); g.position.z = 2.2; const sled = new T.Group(); body.add(sled); box(sled, new T.MeshStandardMaterial({ map: SL.TEX.wood }), 1.4, .15, 2.4, 0, .5, -1.2); for (const s of [-1, 1]) box(sled, M(0xc8c8c8), .08, .08, 2.8, s * .65, .15, -1.1); for (const s of [-1, 1]) { const rope = box(sled, M(0xd8c8a0), .04, .04, 2.2, s * .4, .9, .6); rope.rotation.x = -.2; } L = 5.6; cockpitY = 1.6; }
      else if (B === 'walross') { g.scale.setScalar(1.1); const saddle = box(body, M(cust.paint === '#6a5048' ? '#8a1a1a' : cust.paint), 1.1, .25, 1.1, 0, 1.95, -.2); void saddle; L = 3.6; cockpitY = 2.9; }
      else { g.scale.setScalar(1); L = 2.6; cockpitY = 2.9; }
      W.push(Object.assign({ piv: new T.Group(), spin: new T.Group(), r: .4 }, { front: false, hidden: true }));
    }
    // Fahrerfigur sichtbar bei Tieren/Schlitten/Schneemobil
    if (def.animal || B === 'sled') { const d = new T.Group(); const jm = M(cust.acc || '#2a6ad8', { metalness: 0 }); box(d, jm, .5, .65, .35, 0, .35, 0); const h = new T.Mesh(new T.SphereGeometry(.2, 12, 10), M(0xe8c0a0, { metalness: 0 })); h.position.y = .85; d.add(h); const helm = new T.Mesh(new T.SphereGeometry(.23, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), M(0xf2f2f2)); helm.position.y = .88; d.add(helm); d.position.set(0, B === 'walross' ? 2.05 : B === 'capy' ? 2.2 : B === 'pusha' ? .6 : 1.0, B === 'pusha' ? -1.4 : B === 'sled' ? -.35 : -.1); body.add(d); }
    const hl = new T.SpotLight(0xfff0d8, 0, 90, .5, .5, 1.3); hl.position.set(0, 1.1, L / 2); const tg = new T.Object3D(); tg.position.set(0, 0, L / 2 + 20); root.add(tg); hl.target = tg; root.add(hl); lights.push(hl);
    root.traverse((o) => { if (o.isMesh) o.castShadow = true; });
    return { root, body, wheels: W, lights, len: L, wid: Wd, r, cockpitY };
  };

  // ================= Physik =================
  const GR = {}, GR2 = {};
  SL.newCar = function (def, cust, up) {
    const model = SL.buildCar(def, cust); up = Object.assign({ eng: 0, susp: 0, tires: 'winter' }, up || {});
    const tireK = { winter: { r: 1, s: 1, i: 1 }, rally: { r: 1.05, s: 1.15, i: .9 }, spikes: { r: .9, s: 1.1, i: 2.2 }, slicks: { r: 1.25, s: .6, i: .45 } }[up.tires] || { r: 1, s: 1, i: 1 };
    return { def, model, up, tireK, x: 0, z: 0, y: 0, vy: 0, h: 0, vx: 0, vz: 0, yawV: 0, steer: 0, rpm: 900, gear: 1, air: false, pitch: 0, roll: 0, susp: 0, suspV: 0, boost: 1, slip: 0, wheelA: 0, hit: 0, surf: 0, onRoad: null };
  };
  SL.placeCar = function (C, x, z, h) { C.x = x; C.z = z; C.h = h; C.vx = C.vz = C.vy = C.yawV = 0; C.y = SL.ground(x, z).h; C.air = false; };
  // inp: { thr, brk, steer, hb, boost }, wx: { grip }
  SL.stepCar = function (C, dt, inp, wx, solids, others) {
    const D = C.def, up = C.up;
    const fx = Math.sin(C.h), fz = Math.cos(C.h), rx = Math.cos(C.h), rz = -Math.sin(C.h);
    let vLong = C.vx * fx + C.vz * fz, vLat = C.vx * rx + C.vz * rz;
    const g0 = SL.ground(C.x, C.z, GR); C.surf = g0.surf; C.onRoad = g0.road;
    const surfK = g0.surf === 0 ? C.tireK.r : g0.surf === 2 ? D.ice * C.tireK.i : g0.surf === 3 ? D.snow * .8 * C.tireK.s : D.snow * C.tireK.s;
    const dmgK = 1 - (C.dmg || 0) * .0025; const grip = D.grip * surfK * (g0.surf === 0 ? wx.grip : Math.min(1, wx.grip + .2)) * (1 + up.susp * .05) * dmgK;
    const vmax = dmgK * (D.vmax * (1 + up.eng * .07) / 3.6) * (g0.surf === 0 ? 1 : g0.surf === 2 ? (D.body === 'walross' ? 1.1 : .85) : Math.min(1, .7 + D.snow * .25));
    const boostOn = inp.boost && C.boost > 0 && inp.thr > 0;
    if (!C.air) {
      const acc = D.acc * (1 + up.eng * .1) * (boostOn ? 1.6 : 1);
      if (inp.thr > 0) vLong += acc * inp.thr * Math.max(.15, 1 - Math.max(0, vLong) / (vmax * (boostOn ? 1.25 : 1))) * dt;
      if (inp.brk > 0) { if (vLong > .5) vLong -= 26 * inp.brk * Math.min(1, surfK + .2) * dt; else vLong -= acc * .5 * inp.brk * dt * (vLong > -12 ? 1 : 0); }
      if (inp.hb) vLong *= 1 - Math.min(1, dt * .8);
      vLong *= 1 - (.012 + (g0.surf === 3 ? .25 : g0.surf === 1 ? .06 : 0)) * dt * (Math.abs(vLong) > .1 ? 1 : 0);
      vLong -= Math.sign(vLong) * Math.min(Math.abs(vLong), (g0.surf === 3 ? 1.2 : .25) * dt * (inp.thr ? 0 : 1));
      // Hangabtrieb
      const e = 1.5, hF = SL.ground(C.x + fx * e, C.z + fz * e, GR2).h - SL.ground(C.x - fx * e, C.z - fz * e, GR2).h;
      vLong -= 9.81 * (hF / (2 * e)) * dt;
      // Lenkung und Querhaft (Handbremse = Drift)
      const spd = Math.abs(vLong), sF = clamp(spd / 6, 0, 1) * lerp(1, .38, clamp(spd / (vmax * .9), 0, 1));
      const wt = clamp(-(C._aL || 0) * .012, -.25, .25); const steerRate = D.steer * 1.9 * sF * Math.sign(vLong || 1) * (1 + wt) * (C.tumble > 0 ? .1 : 1);
      const latGrip = grip * (inp.hb ? .22 : 1);
      C.yawV = lerp(C.yawV, inp.steer * steerRate + (inp.hb ? inp.steer * .9 * D.drift * sF : 0) - vLat * .02 * (inp.hb ? -1.5 : 0), Math.min(1, dt * (5 + grip * .4)));
      const slipA = Math.abs(vLat) / Math.max(4, Math.abs(vLong)); const fall = slipA > .27 ? Math.max(.42, 1 - (slipA - .27) * 1.15) : 1; vLat *= Math.exp(-latGrip * fall * (1 - Math.min(.3, Math.abs(C._aL || 0) * .006)) * dt * (1 / D.drift));
      C.slip = clamp(Math.abs(vLat) / 6, 0, 1);
    } else { C.yawV *= 1 - dt * .5; }
    C.h += C.yawV * dt;
    // zurück in Weltkoordinaten
    const nfx = Math.sin(C.h), nfz = Math.cos(C.h), nrx = Math.cos(C.h), nrz = -Math.sin(C.h);
    C.vx = nfx * vLong + nrx * vLat; C.vz = nfz * vLong + nrz * vLat;
    if (boostOn) C.boost = Math.max(0, C.boost - dt * .25); else C.boost = Math.min(1, C.boost + dt * .06);
    let nx = C.x + C.vx * dt, nz = C.z + C.vz * dt;
    // Hindernisse (Bäume, Häuser) und andere Autos
    C.hit = 0;
    const R0 = C.model.wid * .55;
    for (const s of solids.near(nx, nz)) { const dx = nx - s.x, dz = nz - s.z, d = Math.hypot(dx, dz), mn = s.r + R0; if (d < mn && d > 1e-4) { const nX = dx / d, nZ = dz / d; nx = s.x + nX * mn; nz = s.z + nZ * mn; const vn = C.vx * nX + C.vz * nZ; if (vn < 0) { C.vx -= vn * nX * 1.25; C.vz -= vn * nZ * 1.25; const tang = C.vx * -nZ + C.vz * nX; C.yawV += clamp(tang * .02, -2.5, 2.5) * Math.min(1, -vn / 10) + (Math.random() - .5) * Math.min(2.5, -vn * .09); C.hit = Math.max(C.hit, -vn); if (-vn > 7) { C.dmg = Math.min(100, (C.dmg || 0) + (-vn - 7) * 2.4); C.bent = clamp((C.bent || 0) + (Math.random() - .5) * .02 * -vn, -.12, .12); } if (-vn > 24 && !(C.tumble > 0)) { C.tumble = 1.35; C.tumbleDir = Math.random() < .5 ? -1 : 1; C.vy = Math.max(C.vy, 5); C.air = true; } } C.vx *= .93; C.vz *= .93; } }
    for (const o of others) { if (o === C) continue; const dx = nx - o.x, dz = nz - o.z, d = Math.hypot(dx, dz), mn = 2.4; if (d < mn && d > 1e-4) { const nX = dx / d, nZ = dz / d, push = (mn - d) / 2; nx += nX * push; nz += nZ * push; o.x -= nX * push; o.z -= nZ * push; const rv = (C.vx - (o.vx || 0)) * nX + (C.vz - (o.vz || 0)) * nZ; if (rv < 0) { C.vx -= rv * nX * .6; C.vz -= rv * nZ * .6; if (o.vx !== undefined) { o.vx += rv * nX * .6; o.vz += rv * nZ * .6; } C.hit = Math.max(C.hit, -rv * .7); C.yawV += (Math.random() - .5) * Math.min(1.5, -rv * .08); if (-rv > 8) C.dmg = Math.min(100, (C.dmg || 0) + (-rv - 8) * 1.2); } } }
    const lim = SL.HALF - 40; nx = clamp(nx, -lim, lim); nz = clamp(nz, -lim, lim);
    C.x = nx; C.z = nz;
    // Höhe, Sprünge, Federung
    const g1 = SL.ground(C.x, C.z, GR); const gh = g1.h;
    if (!C.air) { const hs = Math.hypot(C.vx, C.vz), vyG = clamp((gh - C.y) / Math.max(dt, .008), -25, 25); C.vySm = lerp(C.vySm || 0, vyG, Math.min(1, dt * 5)); if (C.vySm > 4 && gh < C.y - .08 && hs > 15) { C.air = true; C.vy = Math.min(C.vySm, 8); } else { C.vy = C.vySm; C.y = gh; } }
    if (C.air) { C.vy -= 9.81 * 1.6 * dt; C.y += C.vy * dt; if (C.y > gh + 6) { C.y = gh + 6; C.vy = Math.min(C.vy, 0); } if (C.y <= gh) { const imp = -C.vy; C.y = gh; C.air = false; C.vySm = 0; C.suspV -= imp * .06; C.landed = imp; } }
    // Neigung aus dem Boden
    const L = C.model.len * .45, W2 = C.model.wid * .45;
    const hf = SL.ground(C.x + nfx * L, C.z + nfz * L, GR2).h, hb = SL.ground(C.x - nfx * L, C.z - nfz * L, GR2).h, hr = SL.ground(C.x + nrx * W2, C.z + nrz * W2, GR2).h, hl = SL.ground(C.x - nrx * W2, C.z - nrz * W2, GR2).h;
    if (!C.air) { C.pitch = lerp(C.pitch, Math.atan2(hf - hb, L * 2), Math.min(1, dt * 10)); C.roll = lerp(C.roll, Math.atan2(hr - hl, W2 * 2), Math.min(1, dt * 10)); }
    // Federung: Schwerpunkt neigt sich bei Bremsen/Kurven
    C.suspV += (-C.susp * 60 - C.suspV * 7) * dt; C.susp += C.suspV * dt;
    const aLong = (vLong - (C._vl || 0)) / Math.max(dt, 1e-3); C._vl = vLong; C._aL = lerp(C._aL || 0, clamp(aLong, -40, 40), Math.min(1, dt * 5)); if (C.tumble > 0) C.tumble -= dt;
    C.bodyPitch = lerp(C.bodyPitch || 0, clamp(-aLong * .004 * (1 + D.susp), -.08, .08), Math.min(1, dt * 6));
    C.bodyRoll = lerp(C.bodyRoll || 0, clamp(C.yawV * vLong * .004 * (1 + D.susp), -.1, .1), Math.min(1, dt * 6));
    // Gänge und Drehzahl
    const sp = Math.abs(vLong) * 3.6, gears = [0, 40, 75, 115, 160, 215, 400];
    let gear = 1; while (gear < 6 && sp > gears[gear] * D.vmax / 255) gear++; if (vLong < -.5) gear = -1; C.gear = gear;
    const lo = gear > 0 ? gears[gear - 1] * D.vmax / 255 : 0, hi = gear > 0 ? gears[gear] * D.vmax / 255 : 30;
    C.rpm = lerp(C.rpm, 900 + clamp((sp - lo) / Math.max(1, hi - lo), 0, 1) * 6300 + (inp.thr && C.slip > .5 ? 800 : 0), Math.min(1, dt * 8));
    C.speed = vLong; C.wheelA += vLong * dt / C.model.r;
    // Modell
    const m = C.model; m.root.position.set(C.x, C.y + C.susp * .3, C.z); m.root.rotation.set(0, C.h, 0, 'YXZ'); const tu = C.tumble > 0 ? (1 - C.tumble / 1.35) * Math.PI * 2 * (C.tumbleDir || 1) : 0; m.body.rotation.set(-C.pitch + C.bodyPitch, C.bent || 0, C.roll + C.bodyRoll + tu + (C.bent || 0) * .5);
    m.root.rotation.x = 0; m.body.position.y = C.susp * .2 + (C.tumble > 0 ? Math.sin((1 - C.tumble / 1.35) * Math.PI) * m.wid * .6 : 0);
    for (const w of m.wheels) { w.spin.rotation.x = C.wheelA; if (w.front) w.piv.rotation.y = inp.steer * .45; }
    if (m.body.userData.animal && m.body.userData.animal.userData.anim) m.body.userData.animal.userData.anim(performance.now() / 1000 * (.4 + Math.abs(vLong) / 15));
    return C;
  };
})();
