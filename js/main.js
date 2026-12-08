'use strict';
// SNOWLINE – Spiel: Freie Fahrt, Rennen (Rundkurs, Bergrennen, Sprint, Zeitfahren, Drift), KI-Gegner, Wetter, Tag/Nacht,
// drei Kameras, Garage (Kauf, Lack, Felgen, Tuning), HUD (Tacho, Drehzahl, Gang, Minikarte), Ton, Speichern.
(function () {
  const T = THREE, SL = window.SL, $ = (id) => document.getElementById(id), clamp = SL.clamp, lerp = SL.lerp;
  const isTouch = (matchMedia('(pointer:coarse)').matches || (navigator.maxTouchPoints > 1 && /Macintosh|iPad/.test(navigator.userAgent)));
  // ---------- Speicher ----------
  const DEF = { coins: 1500, owned: ['schneefuchs'], sel: 'schneefuchs', cust: {}, up: {}, best: {}, cry: [], views: [], set: { q: isTouch ? 0 : 1, vol: .8, mus: .4, sens: 1, cam: 0 } };
  let S; try { S = Object.assign({}, DEF, JSON.parse(localStorage.getItem('snowline-v1') || '{}')); } catch (e) { S = Object.assign({}, DEF); }
  S.set = Object.assign({}, DEF.set, S.set);
  const save = () => { try { localStorage.setItem('snowline-v1', JSON.stringify(S)); } catch (e) { /* voll */ } };
  // Advents-Fahrzeuge
  const ADV = [
    { id: 'xmaswalross', n: '🎄 Weihnachts-Walross', cat: 'Advent', price: 0, adv: true, vmax: 175, acc: 12, grip: 6.5, snow: 1.3, ice: 1.8, steer: .95, susp: .3, drift: 1.6, col: '#a01818', acc2: '#ffffff', body: 'walross', animal: true },
    { id: 'lebkuchen', n: '🎄 Lebkuchen-Rallye', cat: 'Advent', price: 0, adv: true, vmax: 225, acc: 17, grip: 9, snow: .95, ice: .55, steer: 1.05, susp: .32, drift: 1.25, col: '#8a5a2a', acc2: '#ffffff', body: 'rally' },
    { id: 'nordlicht', n: '🎄 Nordlicht Hyper', cat: 'Advent', price: 0, adv: true, vmax: 340, acc: 24, grip: 11.5, snow: .55, ice: .3, steer: .92, susp: .15, drift: .85, col: '#2ad890', acc2: '#a040ff', body: 'hyper' },
    { id: 'zuckerstange', n: '🎄 Zuckerstangen-GT', cat: 'Advent', price: 0, adv: true, vmax: 270, acc: 18, grip: 10.5, snow: .65, ice: .35, steer: 1.0, susp: .2, drift: 1.05, col: '#e82a3a', acc2: '#ffffff', body: 'gt' },
    { id: 'goldschlitten', n: '🎄 Goldenes Schneemobil', cat: 'Advent', price: 0, adv: true, vmax: 215, acc: 20, grip: 7, snow: 1.5, ice: 1.2, steer: 1.2, susp: .35, drift: 1.5, col: '#d4af37', acc2: '#111111', body: 'sled' }
  ];
  SL.CARS.push(...ADV);
  if (!S.owned.includes(S.sel)) S.sel = S.owned[0];
  const custOf = (id) => (S.cust[id] = S.cust[id] || {}), upOf = (id) => (S.up[id] = S.up[id] || { eng: 0, susp: 0, tires: 'winter' });
  // ---------- Renderer ----------
  const renderer = new T.WebGLRenderer({ canvas: $('c'), antialias: !isTouch, powerPreference: 'high-performance' });
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap; renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(65, 1, .3, 9000); scene.add(cam);
  scene.fog = new T.FogExp2(0xcfe0f4, .0006);
  function resize() { const pr = Math.min(devicePixelRatio || 1, S.set.q === 2 ? 2 : S.set.q === 1 ? 1.5 : 1); renderer.setPixelRatio(pr); renderer.setSize(innerWidth, innerHeight, false); cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); }
  addEventListener('resize', resize); resize();
  const hemi = new T.HemisphereLight(0xdde8ff, 0x8090a8, .65); scene.add(hemi);
  const sun = new T.DirectionalLight(0xfff2e0, 1.2); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -90, right: 90, top: 90, bottom: -90, near: 1, far: 700 }); sun.shadow.bias = -.0004; scene.add(sun); scene.add(sun.target);
  // Himmel
  const skyU = { top: { value: new T.Color() }, hor: { value: new T.Color() }, sd: { value: new T.Vector3() }, night: { value: 0 }, sunC: { value: new T.Color(0xfff0d8) } };
  const sky = new T.Mesh(new T.SphereGeometry(8000, 32, 16), new T.ShaderMaterial({ uniforms: skyU, side: T.BackSide, depthWrite: false, fog: false,
    vertexShader: 'varying vec3 vD; void main(){ vD = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: 'uniform vec3 top; uniform vec3 hor; uniform vec3 sd; uniform float night; uniform vec3 sunC; varying vec3 vD; float h(vec3 p){ return fract(sin(dot(p, vec3(12.9898,78.233,45.164)))*43758.5453); } void main(){ float y = max(vD.y, 0.0); vec3 c = mix(hor, top, pow(y, .5)); float s = max(dot(vD, sd), 0.0); c += sunC * (pow(s, 500.0) * 3.0 + pow(s, 6.0) * .35) * (1.0 - night * .9); vec3 g = floor(vD * 300.0); c += vec3(step(.9975, h(g)) * night * smoothstep(0.02, .25, y)); float m = max(dot(vD, -sd), 0.0); c += vec3(.9,.95,1.0) * pow(m, 900.0) * 2.0 * night; gl_FragColor = vec4(c, 1.0); }' }));
  scene.add(sky);
  const W = SL.buildWorld(scene);
  // Hindernisse schnell finden
  const SG = new Map(), SC = 30, sk = (cx, cz) => cx * 92837111 ^ cz * 689287499;
  for (const s of W.solids) { const cx = Math.floor(s.x / SC), cz = Math.floor(s.z / SC); for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const k = sk(cx + i, cz + j); if (!SG.has(k)) SG.set(k, []); SG.get(k).push(s); } }
  const SOL = { near: (x, z) => SG.get(sk(Math.floor(x / SC), Math.floor(z / SC))) || [] };
  // ---------- Wetter und Tageszeit ----------
  const WX = { clear: { n: 'Klar', snow: 0, fog: .00035, wind: 0, grip: 1 }, light: { n: 'Leichter Schneefall', snow: .35, fog: .0007, wind: 2, grip: .92 }, heavy: { n: 'Starker Schneefall', snow: .8, fog: .0013, wind: 4, grip: .82 }, storm: { n: 'Schneesturm', snow: 1, fog: .0024, wind: 14, grip: .72 }, fog: { n: 'Nebel', snow: .08, fog: .0032, wind: 1, grip: .9 } };
  const wx = { id: 'light', snow: .35, fog: .0007, wind: 2, grip: .92, next: 120, tod: (() => { try { const h = parseInt(new Intl.DateTimeFormat('de-DE', { timeZone: 'Europe/Berlin', hour: 'numeric', hour12: false }).format(new Date()), 10) % 24; return h / 24; } catch (e) { return .32; } })(), todSpeed: 1 / 720 };
  function setWeather(id, now) { wx.id = id; if (now) { const d = WX[id]; wx.snow = d.snow; wx.fog = d.fog; wx.wind = d.wind; wx.grip = d.grip; } }
  const PN = isTouch ? 3500 : 8000, pPos = new Float32Array(PN * 3);
  for (let i = 0; i < PN; i++) { pPos[i * 3] = (Math.random() - .5) * 120; pPos[i * 3 + 1] = Math.random() * 60; pPos[i * 3 + 2] = (Math.random() - .5) * 120; }
  const pGeo = new T.BufferGeometry(); pGeo.setAttribute('position', new T.BufferAttribute(pPos, 3));
  const flakes = new T.Points(pGeo, new T.PointsMaterial({ color: 0xffffff, size: .16, transparent: true, opacity: .9, depthWrite: false })); flakes.frustumCulled = false; scene.add(flakes);
  // Schneestaub + Reifenspuren
  const DN = 1500, dPos = new Float32Array(DN * 3), dVel = new Float32Array(DN * 3), dLife = new Float32Array(DN); let dHead = 0;
  for (let i = 0; i < DN; i++) dPos[i * 3 + 1] = -1e5;
  const dGeo = new T.BufferGeometry(); dGeo.setAttribute('position', new T.BufferAttribute(dPos, 3));
  const dust = new T.Points(dGeo, new T.PointsMaterial({ color: 0xf4f8ff, size: .45, transparent: true, opacity: .75, depthWrite: false })); dust.frustumCulled = false; scene.add(dust);
  function puff(x, y, z, vx, vy, vz) { const i = dHead; dHead = (dHead + 1) % DN; dPos[i * 3] = x; dPos[i * 3 + 1] = y; dPos[i * 3 + 2] = z; dVel[i * 3] = vx + (Math.random() - .5) * 2; dVel[i * 3 + 1] = vy + Math.random() * 2; dVel[i * 3 + 2] = vz + (Math.random() - .5) * 2; dLife[i] = .8 + Math.random() * .8; }
  const TRN = 400, trPos = new Float32Array(TRN * 2 * 2 * 3), trGeo = new T.BufferGeometry(); trGeo.setAttribute('position', new T.BufferAttribute(trPos, 3));
  { const idx = []; for (let k = 0; k < 2; k++) for (let i = 0; i < TRN - 1; i++) { const a = (k * TRN + i) * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } trGeo.setIndex(idx); }
  const tracks = new T.Mesh(trGeo, new T.MeshBasicMaterial({ color: 0x8ea4c4, transparent: true, opacity: .5, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 })); tracks.frustumCulled = false; scene.add(tracks); let trFresh = true, trLast = null;
  function trackAdd(C) {
    const fx = Math.sin(C.h), fz = Math.cos(C.h), rx = Math.cos(C.h), rz = -Math.sin(C.h), back = C.model.len * .3, half = C.model.wid * .42;
    for (let k = 0; k < 2; k++) { const s = k ? 1 : -1, cx = C.x - fx * back + rx * half * s, cz = C.z - fz * back + rz * half * s, y = SL.ground(cx, cz).h + .05, base = k * TRN * 6;
      const p = [[cx - rx * .18, y, cz - rz * .18], [cx + rx * .18, y, cz + rz * .18]];
      if (trFresh) for (let i = 0; i < TRN; i++) for (let e = 0; e < 2; e++) trPos.set(p[e], base + i * 6 + e * 3);
      else { trPos.copyWithin(base, base + 6, base + TRN * 6); trPos.set(p[0], base + (TRN - 1) * 6); trPos.set(p[1], base + (TRN - 1) * 6 + 3); } }
    trFresh = false; trGeo.attributes.position.needsUpdate = true;
  }
  function updateEnv(dt, focus) {
    if (!(wx.tod >= 0)) wx.tod = .32; wx.tod = (wx.tod + dt * wx.todSpeed) % 1;
    const a = (wx.tod - .25) * Math.PI * 2, sy = Math.sin(a), night = clamp((-sy + .08) * 3, 0, 1), dusk = clamp(1 - Math.abs(sy) * 4, 0, 1);
    const sd = new T.Vector3(Math.cos(a) * .7, sy, .45).normalize(); skyU.sd.value.copy(sd); skyU.night.value = night;
    const d = WX[wx.id]; wx.snow = lerp(wx.snow, d.snow, dt * .05); wx.fog = lerp(wx.fog, d.fog, dt * .05); wx.wind = lerp(wx.wind, d.wind, dt * .05); wx.grip = lerp(wx.grip, d.grip, dt * .05);
    const grey = clamp(wx.snow * .9 + (wx.id === 'fog' ? .7 : 0), 0, 1);
    const top = new T.Color(0x3f7bd8).lerp(new T.Color(0x9aa8bc), grey).lerp(new T.Color(0x1e2c4c), night * .9), hor = new T.Color(0xd8e6f8).lerp(new T.Color(0xc8d0dc), grey).lerp(new T.Color(0xff9a6a), dusk * .6 * (1 - grey)).lerp(new T.Color(0x2e3c5c), night * .9);
    skyU.top.value.copy(top); skyU.hor.value.copy(hor); scene.fog.color.copy(hor); scene.fog.density = wx.fog * (1 + night * .3);
    sun.intensity = (1.25 * (1 - night) + .38 * night) * (1 - grey * .55); sun.color.set(night > .6 ? 0xa8bcff : dusk > .3 ? 0xffb080 : 0xfff2e0); hemi.intensity = .65 - night * .22 - grey * .1; hemi.color.copy(hor).lerp(new T.Color(0xffffff), .5);
    const sp = sd.y > -.05 ? sd : sd.clone().multiplyScalar(-1).setY(.4);
    sun.position.set(focus.x + sp.x * 300, focus.y + Math.max(.15, sp.y) * 300, focus.z + sp.z * 300); sun.target.position.copy(focus);
    sky.position.copy(cam.position);
    for (const l of W.lamps) l.material.color.setHSL(.11, .9, .4 + night * .35);
    W.winMats[0].color.setScalar(.25 + night * .9);
    SL.updateGiants(W, dt, night); wx.night = night;
    // Schneeflocken um die Kamera
    const n = Math.floor(PN * clamp(wx.snow, 0, 1)); flakes.geometry.setDrawRange(0, n); flakes.visible = n > 0; flakes.position.set(0, 0, 0);
    const cx = cam.position.x, cy = cam.position.y, cz = cam.position.z, wv = wx.wind;
    for (let i = 0; i < n; i++) { const o = i * 3; pPos[o + 1] -= (3 + (i % 7) * .4) * dt; pPos[o] += (wv + Math.sin(i + performance.now() / 900) * .6) * dt; pPos[o + 2] += wv * .4 * dt;
      if (pPos[o + 1] < cy - 30) pPos[o + 1] += 60; if (pPos[o + 1] > cy + 30) pPos[o + 1] -= 60; if (pPos[o] < cx - 60) pPos[o] += 120; if (pPos[o] > cx + 60) pPos[o] -= 120; if (pPos[o + 2] < cz - 60) pPos[o + 2] += 120; if (pPos[o + 2] > cz + 60) pPos[o + 2] -= 120; }
    pGeo.attributes.position.needsUpdate = true; flakes.material.size = wx.id === 'storm' ? .22 : .16;
    for (let i = 0; i < DN; i++) { if (dLife[i] <= 0) continue; dLife[i] -= dt; const o = i * 3; dVel[o + 1] -= 6 * dt; dPos[o] += dVel[o] * dt; dPos[o + 1] += dVel[o + 1] * dt; dPos[o + 2] += dVel[o + 2] * dt; if (dLife[i] <= 0) dPos[o + 1] = -1e5; }
    dGeo.attributes.position.needsUpdate = true;
    for (const c of W.crystals) if (!c.got) { c.m.rotation.y += dt; c.m.position.y = c.y + Math.sin(performance.now() / 500 + c.id) * .4; }
  }
  // ---------- Ton ----------
  let AC = null, eng = null, nz = null, music = null;
  function audio() {
    if (AC) { if (AC.state === 'suspended') AC.resume(); return; }
    try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; }
    const master = AC.createGain(); master.gain.value = S.set.vol; master.connect(AC.destination); AC.m = master;
    const o1 = AC.createOscillator(), o2 = AC.createOscillator(), f = AC.createBiquadFilter(), g = AC.createGain(); o1.type = 'sawtooth'; o2.type = 'square'; o2.detune.value = 7; f.type = 'lowpass'; f.frequency.value = 800; g.gain.value = 0; o1.connect(f); o2.connect(f); f.connect(g); g.connect(master); o1.start(); o2.start(); eng = { o1, o2, f, g };
    const buf = AC.createBuffer(1, AC.sampleRate * 2, AC.sampleRate), d = buf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const mk = (type, fr, q) => { const s = AC.createBufferSource(); s.buffer = buf; s.loop = true; const fl = AC.createBiquadFilter(); fl.type = type; fl.frequency.value = fr; fl.Q.value = q; const gg = AC.createGain(); gg.gain.value = 0; s.connect(fl); fl.connect(gg); gg.connect(master); s.start(); return { gg, fl }; };
    nz = { wind: mk('bandpass', 500, .7), tire: mk('bandpass', 2400, 4), snow: mk('lowpass', 900, .5) };
    // Musik: ruhige Synth-Akkorde
    const mg = AC.createGain(); mg.gain.value = S.set.mus * .12; mg.connect(master); music = { g: mg, t: 0, i: 0 };
  }
  const tone = (f, d, type, v, slide) => { if (!AC) return; const o = AC.createOscillator(), g = AC.createGain(); o.type = type || 'sine'; o.frequency.value = f; if (slide) o.frequency.exponentialRampToValueAtTime(f * slide, AC.currentTime + d); g.gain.setValueAtTime(v || .2, AC.currentTime); g.gain.exponentialRampToValueAtTime(.001, AC.currentTime + d); o.connect(g); g.connect(AC.m); o.start(); o.stop(AC.currentTime + d); };
  const SFX = { click: () => tone(880, .08, 'square', .06), beep: (hi) => tone(hi ? 1320 : 660, hi ? .6 : .2, 'square', .1), coin: () => { tone(988, .1, 'square', .08); setTimeout(() => tone(1318, .2, 'square', .08), 80); }, hit: (k) => { if (!AC) return; tone(90, .35, 'sawtooth', .3 * k, .4); }, finish: () => [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, .3, 'triangle', .12), i * 120)) };
  const CHORDS = [[220, 277, 330], [196, 247, 294], [175, 220, 262], [196, 247, 330]];
  function musicTick(dt) { if (!AC || !music) return; music.t -= dt; music.g.gain.value = S.set.mus * .12; if (music.t > 0) return; music.t = 2.4; const ch = CHORDS[music.i++ % 4]; for (const f of ch) { const o = AC.createOscillator(), g = AC.createGain(); o.type = 'triangle'; o.frequency.value = f / 2; g.gain.setValueAtTime(0, AC.currentTime); g.gain.linearRampToValueAtTime(.3, AC.currentTime + .4); g.gain.linearRampToValueAtTime(0, AC.currentTime + 2.6); o.connect(g); g.connect(music.g); o.start(); o.stop(AC.currentTime + 2.7); } for (let k = 0; k < 4; k++) setTimeout(() => { if (!AC) return; const o = AC.createOscillator(), g = AC.createGain(); o.type = 'sine'; o.frequency.value = ch[k % 3] * 2; g.gain.setValueAtTime(.12, AC.currentTime); g.gain.exponentialRampToValueAtTime(.001, AC.currentTime + .5); o.connect(g); g.connect(music.g); o.start(); o.stop(AC.currentTime + .5); }, k * 600); }
  // ---------- Eingabe ----------
  const K = {}, TI = {};
  addEventListener('keydown', (e) => { if (e.target.tagName === 'INPUT') return; K[e.code] = true; audio(); onKey(e.code); if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault(); });
  addEventListener('keyup', (e) => { K[e.code] = false; });
  const bindT = (id, k) => { const b = $(id); const on = (e) => { e.preventDefault(); TI[k] = 1; audio(); }, off = (e) => { e.preventDefault(); TI[k] = 0; }; b.addEventListener('touchstart', on, { passive: false }); b.addEventListener('touchend', off, { passive: false }); b.addEventListener('mousedown', on); b.addEventListener('mouseup', off); };
  bindT('tL', 'l'); bindT('tR', 'r'); bindT('tG', 'g'); bindT('tB', 'b'); bindT('tH', 'h'); bindT('tN', 'n');
  $('tC').onclick = () => onKey('KeyC'); $('tE').onclick = () => onKey('KeyE'); $('tP').onclick = () => onKey('Escape');
  let drag = null, orbitY = 0, orbitP = 0, mlock = false, mIdle = 9, camZ = 1;
  document.addEventListener('pointerlockchange', () => { mlock = document.pointerLockElement === renderer.domElement; });
  window.lockMouse = () => { if (!isTouch && !mlock && (G.state === 'free' || G.state === 'race')) try { renderer.domElement.requestPointerLock(); } catch (e) { /* egal */ } };
  renderer.domElement.addEventListener('click', () => { if ((G.state === 'free' || G.state === 'race') && !isTouch && !mlock) try { renderer.domElement.requestPointerLock(); } catch (e) { /* egal */ } });
  addEventListener('mousemove', (e) => { if (!mlock) return; orbitY -= e.movementX * .0035 * S.set.sens; orbitP = clamp(orbitP + e.movementY * .0025, -.3, .9); mIdle = 0; });
  const slI = document.createElement('div'); slI.style.cssText = 'position:fixed;top:12px;left:50%;transform:translateX(-50%);z-index:50;background:rgba(10,20,40,.8);color:#9fd0ff;font:bold 15px Arial;padding:6px 12px;border-radius:10px;border:1px solid #4a8acf;display:none;pointer-events:none'; slI.textContent = '🔒 SHIFTLOCK – Maus steuert die Kamera (Shift zum Lösen)'; document.body.appendChild(slI); document.addEventListener('pointerlockchange', () => { slI.style.display = document.pointerLockElement === renderer.domElement ? 'block' : 'none'; });
  addEventListener('keydown', (e) => { if ((e.code === 'KeyL' || e.code === 'ShiftLeft' || e.code === 'ShiftRight') && !e.repeat && (G.state === 'free' || G.state === 'race')) { if (mlock) document.exitPointerLock(); else try { renderer.domElement.requestPointerLock(); } catch (er) { /* egal */ } } });
  $('c').addEventListener('pointerdown', (e) => { drag = { x: e.clientX, y: e.clientY }; audio(); });
  addEventListener('pointermove', (e) => { if (!drag) return; orbitY -= (e.clientX - drag.x) * .006 * S.set.sens; orbitP = clamp(orbitP + (e.clientY - drag.y) * .004, -.3, .9); drag.x = e.clientX; drag.y = e.clientY; });
  addEventListener('pointerup', () => { drag = null; });
  // Zoom: Mausrad am PC, zwei Finger (Pinch) am Handy
  $('c').addEventListener('wheel', (e) => { camZ = clamp(camZ + Math.sign(e.deltaY) * .12, .55, 2.2); }, { passive: true });
  { const PT = new Map(); let PIN = null; const gap = () => { const [A, B] = [...PT.values()]; return Math.hypot(A.x - B.x, A.y - B.y); };
    $('c').addEventListener('pointerdown', (e) => { if (e.pointerType !== 'touch') return; PT.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (PT.size === 2) { PIN = { d0: Math.max(30, gap()), z0: camZ }; drag = null; } });
    addEventListener('pointermove', (e) => { const q = PT.get(e.pointerId); if (!q) return; q.x = e.clientX; q.y = e.clientY; if (PIN && PT.size >= 2) { drag = null; camZ = clamp(PIN.z0 + (PIN.d0 - gap()) / 180, .55, 2.2); } });
    const pu = (e) => { PT.delete(e.pointerId); if (PT.size < 2) PIN = null; }; addEventListener('pointerup', pu); addEventListener('pointercancel', pu); }
  function input() {
    const l = K.KeyA || K.ArrowLeft || TI.l, r = K.KeyD || K.ArrowRight || TI.r;
    return { thr: (K.KeyW || K.ArrowUp || TI.g) ? 1 : 0, brk: (K.KeyS || K.ArrowDown || TI.b) ? 1 : 0, steer: (l ? 1 : 0) - (r ? 1 : 0), hb: !!(K.Space || TI.h), boost: !!(K.KeyN || TI.n) };
  }
  // ---------- Zustand ----------
  const G = { state: 'menu', car: null, race: null, camMode: S.set.cam, t: 0, steerS: 0, msgT: 0, drift: 0, driftT: 0 };
  function spawnPlayer(x, z, h) {
    if (G.car) scene.remove(G.car.model.root);
    const def = SL.carById(S.sel); G.car = SL.newCar(def, custOf(def.id), upOf(def.id)); scene.add(G.car.model.root);
    SL.placeCar(G.car, x, z, h); trFresh = true;
  }
  function roadPose(R, s, off) { s = ((s % R.len) + R.len) % R.len; let i = 0; while (i < R.s.length - 2 && R.s[i + 1] < s) i++; const j = (i + 1) % R.pts.length, seg = (R.s[i + 1] !== undefined ? R.s[i + 1] : R.len) - R.s[i] || 1, t = clamp((s - R.s[i]) / seg, 0, 1); const a = R.pts[i], b = R.pts[j]; const dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1, h = Math.atan2(dx, dz); return { x: a[0] + dx * t + (dz / l) * (off || 0), z: a[1] + dz * t - (dx / l) * (off || 0), y: lerp(R.y[i], R.y[j], t), h }; }
  SL.roadPose = roadPose;
  // ---------- Rennen ----------
  const RACES = [
    { id: 'frostring', n: 'Frostring', type: 'Rundkurs', R: SL.R_RING, laps: 3, ai: 5, weather: 'light', tod: .35, reward: 1200, desc: '3 Runden um den gefrorenen See.' },
    { id: 'gipfel', n: 'Gipfelsturm', type: 'Bergrennen', R: SL.R_PASS, ai: 5, weather: 'heavy', tod: .3, reward: 1600, desc: 'Von Tannheim die Serpentinen hinauf zur Gipfelhütte.' },
    { id: 'talfahrt', n: 'Talfahrt', type: 'Bergab-Sprint', R: SL.R_PASS, rev: true, ai: 5, weather: 'clear', tod: .72, reward: 1600, desc: 'Im Sonnenuntergang vom Gipfel hinunter – Vorsicht, Abgründe!' },
    { id: 'talstrasse', n: 'Talstraßen-Sprint', type: 'Sprint', R: SL.R_HWY, ai: 5, weather: 'storm', tod: .4, reward: 1400, desc: 'Tannheim → Eisdorf im Schneesturm.' },
    { id: 'eissee', n: 'Eissee-Kurs', type: 'Rundkurs (Eis!)', R: SL.R_ICE, laps: 2, ai: 4, weather: 'clear', tod: .9, reward: 1500, desc: 'Nachtrennen auf dem gefrorenen See. Kaum Grip!' },
    { id: 'zeit', n: 'Zeitfahren Tannheim', type: 'Zeitfahren', R: SL.R_TOWN, laps: 2, ai: 0, weather: 'fog', tod: .5, reward: 900, gold: 62, desc: 'Allein gegen die Uhr durchs Dorf.' },
    { id: 'drift', n: 'Drift-König', type: 'Drift', R: SL.R_ICE, laps: 99, ai: 0, drift: 60, weather: 'light', tod: .6, reward: 1000, goldPts: 25000, desc: '60 Sekunden auf dem Eis driften – sammle Punkte!' },
    { id: 'ost', n: 'Ostschleife', type: 'Sprint', R: SL.R_EAST, ai: 5, weather: 'light', tod: .45, reward: 1100, desc: 'Von Eisdorf durch die Wälder zum See.' }
  ];
  // Start-Fahnen in der Welt
  const flags = [];
  for (const rc of RACES) { const p = roadPose(rc.R, rc.rev ? rc.R.len - 20 : 15, rc.R.w / 2 + 3); const g = new T.Group(); const pole = new T.Mesh(new T.CylinderGeometry(.15, .15, 7, 8), new T.MeshLambertMaterial({ color: 0xf2f2f2 })); pole.position.y = 3.5; g.add(pole); const fl = new T.Mesh(new T.PlaneGeometry(3.2, 1.6), new T.MeshBasicMaterial({ map: SL.textTex('🏁 ' + rc.n, '#ffffff', '#1a6ad8'), side: T.DoubleSide })); fl.position.set(1.6, 6.2, 0); g.add(fl); const ring = new T.Mesh(new T.TorusGeometry(5, .2, 8, 40), new T.MeshBasicMaterial({ color: 0x5ad1ff, transparent: true, opacity: .6 })); ring.rotation.x = Math.PI / 2; ring.position.y = .3; g.add(ring); g.position.set(p.x, p.y, p.z); scene.add(g); flags.push({ rc, g, x: p.x, z: p.z }); }
  // Checkpoint-Tore
  const gateMat = new T.MeshBasicMaterial({ color: 0x5ad1ff, transparent: true, opacity: .8 }), gateNext = new T.MeshBasicMaterial({ color: 0xffcf4a });
  function buildGates(rc) {
    const R = rc.R, N = Math.max(6, Math.round(R.len / 160)), list = [];
    for (let i = 1; i <= N; i++) { let s = R.len * i / (N + (R.closed ? 0 : 0)); if (!R.closed && i === N) s = R.len - 8; const ss = rc.rev ? R.len - s : s; const p = roadPose(R, ss), g = new T.Group(); for (const sd of [-1, 1]) { const m = new T.Mesh(new T.BoxGeometry(.4, 6, .4), gateMat); m.position.set(sd * (R.w / 2 + 1.2), 3, 0); g.add(m); } const ban = new T.Mesh(new T.BoxGeometry(R.w + 2.8, .8, .2), gateMat); ban.position.y = 6; g.add(ban); g.position.set(p.x, p.y, p.z); g.rotation.y = p.h; scene.add(g); list.push({ s: ss, g, ban, x: p.x, z: p.z }); }
    return list;
  }
  function startRace(rc) {
    endRace(true); audio();
    const R = rc.R, dir = rc.rev ? -1 : 1, s0 = rc.rev ? R.len - 30 : (R.closed ? 0 : 30);
    setWeather(rc.weather, true); wx.tod = rc.tod; wx.todSpeed = 0;
    const p = roadPose(R, s0 - dir * 14, -R.w * .22); spawnPlayer(p.x, p.z, rc.rev ? p.h + Math.PI : p.h);
    const ai = [];
    for (let i = 0; i < rc.ai; i++) { const def = SL.CARS.filter((c) => !c.adv)[(i * 3 + rc.id.length) % 10]; const cust = { paint: ['#ff4d6a', '#ffcf4a', '#3ad08a', '#a060ff', '#ff8a2a', '#4ac0ff'][i % 6] }; const C = SL.newCar(def, cust); scene.add(C.model.root); const off = (i % 2 ? 1 : -1) * R.w * .22, ss = s0 - dir * (24 + Math.floor((i + 1) / 2) * 10 + (i % 2) * 5); const q = roadPose(R, ss, off); SL.placeCar(C, q.x, q.z, rc.rev ? q.h + Math.PI : q.h); C.ai = { s: ss, off, v: 0, skill: .86 + i * .025 + Math.random() * .04, name: ['Lina Frost', 'Jarek Kufe', 'Mia Gletscher', 'Tomasz Wind', 'Elif Schnee', 'Noah Eis'][i] }; ai.push(C); }
    G.race = { rc, R, dir, gates: buildGates(rc), next: 0, lap: 1, t: -3.5, ai, done: false, finishOrder: [], startS: s0, drift: 0, prog: 0 };
    G.race.gates[0].ban.material = gateNext;
    G.state = 'race'; showOnly('hud'); G.count = 4; window.lockMouse(); toast(rc.n + ' · ' + rc.type);
  }
  function endRace(silent) {
    if (!G.race) return; for (const C of G.race.ai) scene.remove(C.model.root); for (const g of G.race.gates) scene.remove(g.g); G.race = null; wx.todSpeed = 1 / 720; if (!silent) G.state = 'free';
  }
  function progOf(R, x, z, dir, last) { const r = SL.nearRoad(x, z, {}); if (r.R === R && r.d < R.w * 2) return dir > 0 ? r.s : R.len - r.s; return last; }
  function updateRace(dt) {
    const Rc = G.race, rc = Rc.rc, R = Rc.R;
    Rc.t += dt;
    if (Rc.t < 0) { const n = Math.ceil(-Rc.t); if (n !== G.count) { G.count = n; big(n); SFX.beep(false); } return 'frozen'; }
    if (G.count !== 0) { G.count = 0; big('LOS!'); SFX.beep(true); }
    // Checkpoints
    const C = G.car, gt = Rc.gates[Rc.next];
    if (gt && Math.hypot(C.x - gt.x, C.z - gt.z) < R.w / 2 + 6) {
      gt.ban.material = gateMat; Rc.next++; SFX.click();
      if (Rc.next >= Rc.gates.length) { if (R.closed && Rc.lap < rc.laps) { Rc.lap++; Rc.next = 0; toast('Runde ' + Rc.lap + ' / ' + rc.laps); } else { finishRace(); return; } }
      Rc.gates[Rc.next].ban.material = gateNext;
    }
    if (rc.drift && Rc.t > rc.drift) { finishRace(); return; }
    // KI
    for (const A of Rc.ai) {
      const a = A.ai; if (a.done) { a.v *= Math.pow(.3, dt); }
      let kmax = 0; for (let la = 10; la < 70; la += 12) { const p1 = roadPose(R, a.s + Rc.dir * la), p2 = roadPose(R, a.s + Rc.dir * (la + 8)); kmax = Math.max(kmax, Math.abs(Math.atan2(Math.sin(p2.h - p1.h), Math.cos(p2.h - p1.h))) / 8); }
      const def = A.def, vmax = def.vmax / 3.6 * a.skill * (R.ice ? .7 : 1) * (rc.weather === 'storm' ? .9 : 1), vCurve = Math.sqrt((R.ice ? 3 : 9) * wx.grip / Math.max(.004, kmax));
      const gap = progOf(R, A.x, A.z, Rc.dir, a.s) - Rc.prog; const rub = gap > 120 ? .9 : gap < -120 ? 1.12 : 1;
      const tgt = a.done ? 0 : Math.min(vmax, vCurve) * rub; a.v += clamp(tgt - a.v, -14 * dt, def.acc * .7 * dt);
      a.s += Rc.dir * a.v * dt; const p = roadPose(R, a.s, a.off + Math.sin(Rc.t * .3 + a.skill * 10) * 1.2);
      const ox = A.x, oz = A.z; A.x = lerp(A.x, p.x, Math.min(1, dt * 8)); A.z = lerp(A.z, p.z, Math.min(1, dt * 8)); A.vx = (A.x - ox) / dt; A.vz = (A.z - oz) / dt;
      A.h = Rc.dir > 0 ? p.h : p.h + Math.PI; A.y = SL.ground(A.x, A.z).h; A.speed = a.v;
      const m = A.model; m.root.position.set(A.x, A.y, A.z); m.root.rotation.set(0, A.h, 0); A.wheelA = (A.wheelA || 0) + a.v * dt / m.r; for (const w of m.wheels) w.spin.rotation.x = A.wheelA;
      if (m.body.userData.animal && m.body.userData.animal.userData.anim) m.body.userData.animal.userData.anim(performance.now() / 1000 * (.4 + a.v / 15));
      // Ziel
      const prog = Rc.dir > 0 ? a.s : R.len - a.s, total = R.closed ? R.len * rc.laps : R.len - 40;
      a.prog = prog + 0; if (!a.done && ((R.closed && a.s >= R.len * rc.laps) || (!R.closed && prog >= R.len - 30))) { a.done = true; Rc.finishOrder.push(a.name); }
      void total;
    }
    // Position
    Rc.prog = (Rc.lap - 1) * R.len + progOf(R, C.x, C.z, Rc.dir, Rc.prog % R.len);
    Rc.pos = 1 + Rc.ai.filter((A) => (A.ai.done ? 1e9 : (R.closed ? A.ai.s : A.ai.prog)) > Rc.prog).length;
    // Drift-Punkte
    if (rc.drift) { if (C.slip > .35 && Math.abs(C.speed) > 8 && !C.air) { G.drift += dt * Math.abs(C.speed) * C.slip * 40; G.driftT = 1.2; } else if (G.driftT > 0) { G.driftT -= dt; if (G.driftT <= 0) { Rc.drift += Math.round(G.drift); if (G.drift > 200) toast('+' + Math.round(G.drift) + ' Drift-Punkte'); G.drift = 0; } } }
  }
  function finishRace() {
    const Rc = G.race, rc = Rc.rc; if (Rc.done) return; Rc.done = true; G.state = 'result'; SFX.finish();
    if (Rc.drift !== undefined && G.drift) { Rc.drift += Math.round(G.drift); G.drift = 0; }
    const place = rc.ai ? Rc.finishOrder.length + 1 : 1, time = Rc.t;
    let reward = Math.round(rc.reward * (rc.ai ? [1, .7, .5, .35, .25, .15][place - 1] : 1)); let line = '', best = S.best[rc.id];
    if (rc.drift) { line = Rc.drift.toLocaleString('de-DE') + ' Drift-Punkte' + (rc.goldPts ? ' · Gold ab ' + rc.goldPts.toLocaleString('de-DE') : ''); if (Rc.drift >= rc.goldPts) reward *= 2; if (!best || Rc.drift > best) S.best[rc.id] = Rc.drift; }
    else { line = 'Zeit ' + fmt(time) + (best ? ' · Bestzeit ' + fmt(Math.min(best, time)) : ' · NEUE BESTZEIT'); if (!best || time < best) S.best[rc.id] = time; if (rc.gold && time <= rc.gold) reward = Math.round(reward * 1.5); }
    S.coins += reward; save();
    $('rT').textContent = rc.n.toUpperCase(); $('rP').textContent = rc.drift ? '🏆 ' + Rc.drift.toLocaleString('de-DE') : rc.ai ? place + '. PLATZ' : (rc.gold && time <= rc.gold ? '🥇 GOLD' : 'ZIEL'); $('rS').textContent = line; $('rR').textContent = '+' + reward + ' 🪙';
    setTimeout(() => { showOnly('res'); }, 900);
  }
  const fmt = (t) => Math.floor(t / 60) + ':' + (t % 60).toFixed(2).padStart(5, '0');
  // ---------- Kamera ----------
  const camPos = new T.Vector3(), camLook = new T.Vector3();
  function updateCamera(dt) {
    const C = G.car; if (!C) return; const fx = Math.sin(C.h), fz = Math.cos(C.h);
    const spd = Math.abs(C.speed || 0);
    if (G.camMode === 0) {
      mIdle += dt; if (!drag && !mlock) { orbitY *= 1 - Math.min(1, dt * (mlock ? .8 : 1.5)); orbitP *= 1 - Math.min(1, dt * (mlock ? .8 : 1.5)); }
      const dist = (7 + C.model.len * .5) * camZ - Math.min(1.6, spd * .028), a = C.h + Math.PI + orbitY;
      const want = new T.Vector3(C.x + Math.sin(a) * dist, C.y + 2.3 * Math.sqrt(camZ) - Math.min(.6, spd * .01) + C.model.cockpitY * .5 + orbitP * 6, C.z + Math.cos(a) * dist);
      const gy = SL.ground(want.x, want.z).h + 1.2; if (want.y < gy) want.y = gy;
      camPos.lerp(want, Math.min(1, dt * 5)); camLook.lerp(new T.Vector3(C.x + fx * 4, C.y + 1.4, C.z + fz * 4), Math.min(1, dt * 8));
      cam.position.copy(camPos); cam.lookAt(camLook); cam.fov = lerp(cam.fov, 60 + Math.min(22, spd * .35), dt * 3);
    } else {
      const hood = G.camMode === 1, m = C.model; const off = new T.Vector3(hood ? 0 : -.35 * (C.def.animal || C.def.body === 'sled' ? 0 : 1), hood ? m.cockpitY * .75 + .1 : m.cockpitY, hood ? m.len * .2 : (C.def.body === 'pusha' ? -1.4 : -.1));
      m.body.updateMatrixWorld(); const p = off.applyMatrix4(m.body.matrixWorld); cam.position.copy(p);
      const look = new T.Vector3(0, hood ? m.cockpitY * .6 : m.cockpitY - .1, 30).applyMatrix4(m.body.matrixWorld); cam.up.set(0, 1, 0); cam.lookAt(look); cam.fov = lerp(cam.fov, 68 + Math.min(30, spd * .4), dt * 3);
    }
    { const rough = C.air ? 0 : (C.surf === 0 ? .4 : C.surf === 2 ? .25 : 1) * Math.min(1, spd / 40); const a2 = rough * .035 + (C.tumble > 0 ? .08 : 0); if (a2 > 0) { cam.rotation.z += (Math.random() - .5) * a2 * .6; cam.position.y += (Math.random() - .5) * a2; } }
    cam.updateProjectionMatrix();
    G.shake = Math.max(0, (G.shake || 0) - dt * 2); if (G.shake > 0) cam.position.add(new T.Vector3((Math.random() - .5) * G.shake * .3, (Math.random() - .5) * G.shake * .3, 0));
  }
  // Cockpit-Lenkrad (nur Ego)
  // ---------- HUD ----------
  const sp = $('speedo').getContext('2d'), mn = $('mini').getContext('2d');
  function drawSpeedo(C) {
    const w = 400, cx = 200, cy = 210; sp.clearRect(0, 0, w, w);
    sp.lineWidth = 18; sp.strokeStyle = 'rgba(255,255,255,.1)'; sp.beginPath(); sp.arc(cx, cy, 160, Math.PI * .75, Math.PI * 2.25); sp.stroke();
    const k = clamp(C.rpm / 7500, 0, 1); const gr = sp.createLinearGradient(40, 0, 360, 0); gr.addColorStop(0, '#5ad1ff'); gr.addColorStop(.75, '#ffcf4a'); gr.addColorStop(1, '#ff4d6a');
    sp.strokeStyle = gr; sp.beginPath(); sp.arc(cx, cy, 160, Math.PI * .75, Math.PI * (.75 + 1.5 * k)); sp.stroke();
    sp.fillStyle = 'rgba(5,10,20,.55)'; sp.beginPath(); sp.arc(cx, cy, 140, 0, Math.PI * 2); sp.fill();
    sp.fillStyle = '#fff'; sp.font = '700 112px Rajdhani'; sp.textAlign = 'center'; sp.textBaseline = 'middle'; sp.fillText(Math.round(Math.abs(C.speed) * 3.6), cx, cy - 6);
    sp.font = '600 26px Rajdhani'; sp.fillStyle = '#8fa6c4'; sp.fillText('KM/H', cx, cy + 50);
    sp.font = '700 40px Rajdhani'; sp.fillStyle = C.rpm > 6800 ? '#ff4d6a' : '#ffcf4a'; sp.fillText(C.gear < 0 ? 'R' : C.speed < .5 && C.speed > -.5 ? 'N' : C.gear, cx, cy + 100);
    sp.font = '600 20px Rajdhani'; sp.fillStyle = '#8fa6c4'; sp.fillText(Math.round(C.rpm) + ' U/min', cx, cy - 92);
  }
  function drawMini(C) {
    const w = 380, s = 380 / 520; mn.clearRect(0, 0, w, w); mn.save(); mn.beginPath(); mn.arc(190, 190, 188, 0, Math.PI * 2); mn.clip();
    mn.translate(190, 190); mn.rotate(C.h + Math.PI); mn.scale(s, s); mn.translate(-C.x, -C.z);
    mn.lineCap = 'round'; mn.lineJoin = 'round';
    for (const R of SL.ROADS) { if (R.secret && !S.views.includes('Geheimer Aussichtspunkt')) continue; mn.strokeStyle = R.ice ? 'rgba(150,210,255,.7)' : R === (G.race && G.race.R) ? '#ffcf4a' : 'rgba(235,240,250,.85)'; mn.lineWidth = R.w * 1.2; mn.beginPath(); R.pts.forEach((p, i) => (i ? mn.lineTo(p[0], p[1]) : mn.moveTo(p[0], p[1]))); if (R.closed) mn.closePath(); mn.stroke(); }
    mn.fillStyle = 'rgba(160,210,255,.25)'; mn.beginPath(); mn.arc(SL.LAKE.x, SL.LAKE.z, SL.LAKE.r, 0, Math.PI * 2); mn.fill();
    if (G.race) { const gt = G.race.gates[G.race.next]; if (gt) { mn.fillStyle = '#ffcf4a'; mn.beginPath(); mn.arc(gt.x, gt.z, 14, 0, Math.PI * 2); mn.fill(); } mn.fillStyle = '#ff4d6a'; for (const A of G.race.ai) { mn.beginPath(); mn.arc(A.x, A.z, 9, 0, Math.PI * 2); mn.fill(); } }
    else { for (const f of flags) { mn.fillStyle = '#5ad1ff'; mn.beginPath(); mn.arc(f.x, f.z, 12, 0, Math.PI * 2); mn.fill(); } for (const k of ['garage', 'tank']) for (const p of W.spots[k] || []) { mn.fillStyle = k === 'garage' ? '#ffcf4a' : '#ff8a2a'; mn.fillRect(p.x - 10, p.z - 10, 20, 20); } }
    mn.restore();
    mn.fillStyle = '#fff'; mn.beginPath(); mn.moveTo(190, 172); mn.lineTo(202, 202); mn.lineTo(190, 196); mn.lineTo(178, 202); mn.closePath(); mn.fill();
  }
  function hud() {
    const C = G.car; if (!C) return; drawSpeedo(C); drawMini(C);
    $('nitro').firstChild.style.height = (C.boost * 100) + '%';
    const Rc = G.race;
    if (Rc) { const rc = Rc.rc; $('raceInfo').innerHTML = rc.drift ? `<div class="pos">${(Rc.drift + Math.round(G.drift)).toLocaleString('de-DE')}<small> Pkt</small></div><div class="ln">${Math.max(0, Math.ceil(rc.drift - Rc.t))} s</div>` : (rc.ai ? `<div class="pos">${Rc.pos}<small>/${rc.ai + 1}</small></div>` : '') + `<div class="ln">${Rc.R.closed && rc.laps < 99 ? 'Runde ' + Rc.lap + '/' + rc.laps + ' · ' : ''}Tor ${Math.min(Rc.next + 1, Rc.gates.length)}/${Rc.gates.length}</div>`; $('tm').textContent = fmt(Math.max(0, Rc.t)); }
    else { $('raceInfo').innerHTML = '<div class="ln">FREIE FAHRT</div><div class="ln" style="color:#8fa6c4;font-size:15px">E an 🏁 Fahnen = Rennen · Garage = Tuning</div>'; const h = Math.floor(wx.tod * 24), m = Math.floor((wx.tod * 24 - h) * 60); $('tm').textContent = String(h).padStart(2, '0') + ':' + String(m).padStart(2, '0'); }
    $('wx').textContent = WX[wx.id].n; $('cnt').textContent = '❄️ ' + S.cry.length + '/30 · 🪙 ' + S.coins.toLocaleString('de-DE');
    $('drift').textContent = G.drift > 50 ? 'DRIFT ' + Math.round(G.drift) : '';
  }
  let toastT = 0; function toast(t) { const e = $('toast'); e.textContent = t; e.classList.add('on'); toastT = 2.6; }
  function big(t) { const e = $('big'); e.textContent = t; e.classList.remove('pop'); void e.offsetWidth; e.classList.add('pop'); }
  // ---------- Interaktion ----------
  function nearThing() {
    const C = G.car; if (!C || G.race) return null;
    for (const f of flags) if (Math.hypot(C.x - f.x, C.z - f.z) < 9) return { t: 'E: 🏁 Rennen starten – ' + f.rc.n, f: () => startRace(f.rc) };
    for (const p of W.spots.garage || []) if (Math.hypot(C.x - p.x, C.z - p.z) < 12) return { t: 'E: 🔧 Garage öffnen', f: () => openGarage() };
    for (const p of W.spots.tank || []) if (Math.hypot(C.x - p.x, C.z - p.z) < 12) return { t: 'E: ⛽ Nitro auffüllen', f: () => { C.boost = 1; toast('⛽ Nitro voll!'); SFX.coin(); } };
    if (W.plush && Math.hypot(C.x - W.plush.x, C.z - W.plush.z) < 10) return { t: 'E: 🦭 Plüsch-Walross', f: () => toast('🦭 Du hast das versteckte Plüsch-Walross gefunden! Es wohnt hier oben.') };
    return null;
  }
  function onKey(code) {
    if (code === 'Escape') { if (G.state === 'free' || G.state === 'race') pause(); else if (G.state === 'pause') resume(); return; }
    if (G.state !== 'free' && G.state !== 'race') return;
    if (code === 'KeyC') { G.camMode = (G.camMode + 1) % 3; S.set.cam = G.camMode; save(); toast(['Verfolger-Kamera', 'Motorhauben-Kamera', 'Cockpit-Kamera'][G.camMode]); }
    if (code === 'KeyE') { const n = nearThing(); if (n) n.f(); }
    if (code === 'KeyR') resetToRoad();
  }
  function resetToRoad() { const C = G.car; if (!C) return; const r = SL.nearRoad(C.x, C.z, {}); let p; if (r.R && r.d < 300) p = roadPose(r.R, r.s); else { const t = SL.TOWNS.tannheim; p = roadPose(SL.R_TOWN, 0); void t; } SL.placeCar(C, p.x, p.z, p.h + (G.race && G.race.dir < 0 ? Math.PI : 0)); toast('Zurück auf die Straße'); }
  // ---------- Menüs ----------
  const SCR = ['menu', 'races', 'garage', 'settings', 'pause', 'res', 'hud'];
  function showOnly(id) { for (const s of SCR) $(s).classList.toggle('hide', s !== id); $('touch').classList.toggle('hide', !(id === 'hud' && isTouch)); $('mCoins').textContent = S.coins.toLocaleString('de-DE'); $('mCry').textContent = S.cry.length; }
  function toMenu() { endRace(true); if (G.car) { scene.remove(G.car.model.root); G.car = null; } G.state = 'menu'; showOnly('menu'); }
  function startFree() { audio(); endRace(true); const p = roadPose(SL.R_TOWN, 30); spawnPlayer(p.x, p.z, p.h); G.state = 'free'; wx.todSpeed = 1 / 720; showOnly('hud'); window.lockMouse(); toast('Freie Fahrt – erkunde die Berge! (C = Kamera, R = zurück auf die Straße)'); }
  function pause() { G.prev = G.state; G.state = 'pause'; showOnly('pause'); if (AC) AC.suspend(); }
  function resume() { G.state = G.prev || 'free'; showOnly('hud'); if (AC) AC.resume(); last = performance.now(); window.lockMouse(); }
  $('bFree').onclick = () => { SFX.click(); startFree(); };
  $('bRaces').onclick = () => { audio(); SFX.click(); renderRaces(); showOnly('races'); };
  $('bGarage').onclick = () => { audio(); SFX.click(); openGarage(); };
  $('bSet').onclick = () => { SFX.click(); renderSettings(); showOnly('settings'); };
  document.querySelectorAll('[data-back]').forEach((b) => b.onclick = () => { SFX.click(); if (G.garageFrom) { const f = G.garageFrom; G.garageFrom = null; closeGarage(); if (f === 'game') { G.state = 'free'; showOnly('hud'); return; } } showOnly('menu'); G.state = 'menu'; });
  $('pRes').onclick = resume; $('pRestart').onclick = () => { if (AC) AC.resume(); if (G.race) startRace(G.race.rc); else startFree(); }; $('pRoad').onclick = () => { resume(); resetToRoad(); }; $('pGarage').onclick = () => { if (AC) AC.resume(); endRace(true); G.state = 'free'; openGarage('game'); }; $('pMenu').onclick = () => { if (AC) AC.resume(); toMenu(); };
  $('rAgain').onclick = () => startRace(G.race.rc); $('rFree').onclick = () => { endRace(); G.state = 'free'; showOnly('hud'); }; $('rMenu').onclick = toMenu;
  function renderRaces() {
    $('raceList').innerHTML = RACES.map((rc, i) => { const b = S.best[rc.id]; return `<button class="rc" data-i="${i}"><b>${rc.n}</b><span>${rc.type} · ${WX[rc.weather].n}${rc.tod > .78 || rc.tod < .22 ? ' · Nacht' : ''}</span><span style="display:block;margin-top:4px">${rc.desc}</span><i>🏆 ${b ? (rc.drift ? b.toLocaleString('de-DE') + ' Pkt' : fmt(b)) : '–'} · bis ${rc.reward.toLocaleString('de-DE')} 🪙</i></button>`; }).join('');
    $('raceList').querySelectorAll('.rc').forEach((b) => b.onclick = () => { SFX.click(); startRace(RACES[+b.dataset.i]); });
  }
  function renderSettings() {
    const s = S.set;
    $('setBody').innerHTML = `<div class="set"><span>Grafik</span><div><button class="btn ${s.q === 0 ? 'pri' : ''}" data-q="0">Schnell</button> <button class="btn ${s.q === 1 ? 'pri' : ''}" data-q="1">Schön</button> <button class="btn ${s.q === 2 ? 'pri' : ''}" data-q="2">Ultra</button></div></div>
    <div class="set"><span>Lautstärke</span><input type="range" min="0" max="1" step=".05" value="${s.vol}" id="sV"></div><div class="set"><span>Musik</span><input type="range" min="0" max="1" step=".05" value="${s.mus}" id="sM"></div>
    <div class="set"><span>Kamera-Empfindlichkeit</span><input type="range" min=".3" max="2" step=".1" value="${s.sens}" id="sS"></div>
    <div class="set"><span>Steuerung</span><span style="color:#8fa6c4;font-size:14px">WASD/Pfeile fahren · Leertaste Handbremse · Shift Shiftlock (Kamera mit Maus) · N Nitro · C Kamera · E Aktion · R Reset · Esc Pause · Maus ziehen = Kamera drehen</span></div>`;
    $('setBody').querySelectorAll('[data-q]').forEach((b) => b.onclick = () => { s.q = +b.dataset.q; applyQ(); save(); renderSettings(); });
    $('sV').oninput = (e) => { s.vol = +e.target.value; if (AC) AC.m.gain.value = s.vol; save(); }; $('sM').oninput = (e) => { s.mus = +e.target.value; save(); }; $('sS').oninput = (e) => { s.sens = +e.target.value; save(); };
  }
  function applyQ() { const q = S.set.q; sun.shadow.mapSize.set(q === 2 ? 4096 : q === 1 ? 2048 : 1024, q === 2 ? 4096 : q === 1 ? 2048 : 1024); if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; } renderer.shadowMap.enabled = q > 0; resize(); }
  applyQ();
  // ---------- Garage ----------
  let gTab = 'lack', gCar = null;
  const PAINTS = ['#e8e8ec', '#111214', '#d82a2a', '#ff6a10', '#ffcc00', '#3ad08a', '#2a6ad8', '#5ad1ff', '#a040ff', '#ff4fb0', '#8a1a1a', '#4a5a3a', '#d4af37', '#c8ccd4', '#2ad890', '#6a5048'];
  function openGarage(from) {
    if (G.car && G.car.dmg > 0) { G.car.dmg = 0; G.car.bent = 0; toast('🔧 Auto repariert!'); }
    audio(); G.garageFrom = from || 'menu'; G.state = 'garage'; showOnly('garage');
    const p = W.spots.garage[0]; G.gSpot = { x: p.x, z: p.z - 2, y: SL.ground(p.x, p.z).h };
    rebuildGarageCar(); renderGarage();
  }
  function closeGarage() { if (gCar) { scene.remove(gCar.root); gCar = null; } if (G.car) { const def = SL.carById(S.sel); if (G.car.def.id !== def.id || true) { const o = G.car; spawnPlayer(o.x, o.z, o.h); } } }
  function rebuildGarageCar() { if (gCar) scene.remove(gCar.root); const def = SL.carById(G.gSel || S.sel); gCar = SL.buildCar(def, custOf(def.id)); gCar.root.position.set(G.gSpot.x, G.gSpot.y + .05, G.gSpot.z); scene.add(gCar.root); }
  function stat(n, v, mx) { return `<div class="stat">${n}<i><b style="width:${clamp(v / mx, 0, 1) * 100}%"></b></i></div>`; }
  function renderGarage() {
    const sel = G.gSel || S.sel, def = SL.carById(sel), own = S.owned.includes(sel);
    $('gCoins').textContent = S.coins.toLocaleString('de-DE');
    $('vehList').innerHTML = SL.CARS.filter((c) => !c.adv || S.owned.includes(c.id)).map((c) => `<button class="vc ${c.id === sel ? 'on' : ''} ${S.owned.includes(c.id) ? '' : 'lock'}" data-id="${c.id}">${c.n}<small>${c.cat} · ${S.owned.includes(c.id) ? (S.sel === c.id ? '✔ ausgewählt' : 'gekauft') : c.price.toLocaleString('de-DE') + ' 🪙'}</small></button>`).join('');
    $('vehList').querySelectorAll('.vc').forEach((b) => b.onclick = () => { G.gSel = b.dataset.id; SFX.click(); rebuildGarageCar(); renderGarage(); });
    $('gTabs').innerHTML = ['lack', 'felgen', 'tuning'].map((t) => `<button class="btn ${t === gTab ? 'on' : ''}" data-t="${t}">${{ lack: '🎨 Lack', felgen: '⚙️ Felgen', tuning: '🔧 Tuning' }[t]}</button>`).join('');
    $('gTabs').querySelectorAll('[data-t]').forEach((b) => b.onclick = () => { gTab = b.dataset.t; renderGarage(); });
    const c = custOf(def.id), up = upOf(def.id);
    let h = `<div style="font:700 26px Rajdhani">${def.n}</div><div style="color:#8fa6c4;font-size:13px;margin-bottom:8px">${def.cat}${def.desc ? ' · ' + def.desc : ''}</div>`;
    h += stat('Spitze', def.vmax * (1 + up.eng * .07), 360) + stat('Beschleunigung', def.acc * (1 + up.eng * .1), 26) + stat('Grip Straße', def.grip, 12) + stat('Schnee', def.snow, 1.5) + stat('Eis', def.ice, 1.8);
    if (!own) h += `<div style="margin:12px 0"><button class="btn pri" id="gBuy">Kaufen für ${def.price.toLocaleString('de-DE')} 🪙</button></div>`;
    else if (S.sel !== def.id) h += `<div style="margin:12px 0"><button class="btn pri" id="gUse">Auswählen</button></div>`;
    if (own) {
      if (gTab === 'lack') { h += '<div style="margin-top:10px">Karosserie</div>' + PAINTS.map((p) => `<span class="sw ${(c.paint || def.col) === p ? 'on' : ''}" data-p="${p}" style="background:${p}"></span>`).join('') + '<div style="margin-top:8px">Akzente</div>' + PAINTS.map((p) => `<span class="sw ${(c.acc || def.acc2) === p ? 'on' : ''}" data-a="${p}" style="background:${p}"></span>`).join(''); }
      if (gTab === 'felgen') { h += '<div style="margin-top:10px">Felgen-Stil</div>' + [['sport', 'Sport'], ['speichen', 'Speichen'], ['mono', 'Monoblock']].map(([k, n]) => `<button class="btn ${(c.rimStyle || 'sport') === k ? 'pri' : ''}" data-rs="${k}">${n}</button> `).join('') + '<div style="margin-top:8px">Felgen-Farbe</div>' + PAINTS.map((p) => `<span class="sw ${(c.rim || '#c8ccd4') === p ? 'on' : ''}" data-r="${p}" style="background:${p}"></span>`).join(''); }
      if (gTab === 'tuning') {
        const L2 = (k, n, lv, pr) => `<div class="set"><span>${n} (Stufe ${lv}/3)</span><div>${lv < 3 ? `<button class="btn" data-up="${k}">Upgrade · ${pr[lv].toLocaleString('de-DE')} 🪙</button>` : '✔ Maximal'}</div></div>`;
        h += L2('eng', '🔥 Motor', up.eng, [1500, 3500, 7000]) + L2('susp', '🔩 Fahrwerk', up.susp, [1000, 2500, 5000]);
        h += '<div class="set"><span>🛞 Reifen</span><div>' + [['winter', 'Winter', 0], ['rally', 'Rallye', 1200], ['spikes', 'Spikes (Eis!)', 2500], ['slicks', 'Slicks (Straße)', 2000]].map(([k, n, p]) => `<button class="btn ${up.tires === k ? 'pri' : ''}" data-ti="${k}" data-pr="${p}">${n}${(S.tiresOwned || []).includes(def.id + k) || k === 'winter' ? '' : ' · ' + p + ' 🪙'}</button> `).join('') + '</div></div>';
      }
    }
    $('gBody').innerHTML = h;
    const b1 = $('gBuy'); if (b1) b1.onclick = () => { if (S.coins < def.price) { toast('Zu wenig Münzen'); return; } S.coins -= def.price; S.owned.push(def.id); S.sel = def.id; save(); SFX.coin(); renderGarage(); };
    const b2 = $('gUse'); if (b2) b2.onclick = () => { S.sel = def.id; save(); SFX.click(); renderGarage(); };
    $('gBody').querySelectorAll('[data-p]').forEach((e) => e.onclick = () => { c.paint = e.dataset.p; save(); rebuildGarageCar(); renderGarage(); });
    $('gBody').querySelectorAll('[data-a]').forEach((e) => e.onclick = () => { c.acc = e.dataset.a; save(); rebuildGarageCar(); renderGarage(); });
    $('gBody').querySelectorAll('[data-r]').forEach((e) => e.onclick = () => { c.rim = e.dataset.r; save(); rebuildGarageCar(); renderGarage(); });
    $('gBody').querySelectorAll('[data-rs]').forEach((e) => e.onclick = () => { c.rimStyle = e.dataset.rs; save(); rebuildGarageCar(); renderGarage(); });
    $('gBody').querySelectorAll('[data-up]').forEach((e) => e.onclick = () => { const k = e.dataset.up, pr = (k === 'eng' ? [1500, 3500, 7000] : [1000, 2500, 5000])[up[k]]; if (S.coins < pr) { toast('Zu wenig Münzen'); return; } S.coins -= pr; up[k]++; save(); SFX.coin(); renderGarage(); });
    $('gBody').querySelectorAll('[data-ti]').forEach((e) => e.onclick = () => { const k = e.dataset.ti, pr = +e.dataset.pr; S.tiresOwned = S.tiresOwned || []; if (k !== 'winter' && !S.tiresOwned.includes(def.id + k)) { if (S.coins < pr) { toast('Zu wenig Münzen'); return; } S.coins -= pr; S.tiresOwned.push(def.id + k); SFX.coin(); } up.tires = k; c.tires = k; save(); rebuildGarageCar(); renderGarage(); });
  }
  function garageCam(dt) { G.gA = (G.gA || 0) + dt * .3; const p = G.gSpot; cam.position.set(p.x + Math.sin(G.gA) * 9, p.y + 3.2, p.z + Math.cos(G.gA) * 9); cam.lookAt(p.x, p.y + 1, p.z); cam.fov = 50; cam.updateProjectionMatrix(); }
  // ---------- Menü-Kamera ----------
  function menuCam(dt) { G.mA = (G.mA || 0) + dt * .03; const r = 700, x = SL.LAKE.x + Math.sin(G.mA) * r, z = SL.LAKE.z + Math.cos(G.mA) * r; cam.position.set(x, SL.ground(x, z).h + 70, z); cam.lookAt(SL.LAKE.x, 40, SL.LAKE.z); cam.fov = 60; cam.updateProjectionMatrix(); }
  // ---------- Hauptschleife ----------
  let last = performance.now();
  function loop(now) {
    requestAnimationFrame(loop);
    const dt = Math.min(.05, (now - last) / 1000); last = now; G.t += dt;
    if (G.state === 'pause') { renderer.render(scene, cam); return; }
    const C = G.car;
    if ((G.state === 'free' || G.state === 'race' || G.state === 'result') && C) {
      let inp = input();
      let frozen = false; if (G.state === 'race' && G.race) { if (updateRace(dt) === 'frozen') frozen = true; }
      if (frozen || G.state === 'result') inp = { thr: 0, brk: 1, steer: 0, hb: false, boost: false };
      const others = G.race ? G.race.ai : [];
      const sub = 2; for (let i = 0; i < sub; i++) SL.stepCar(C, dt / sub, inp, wx, SOL, others);
      if (C.hit > 4) { SFX.hit(Math.min(1, C.hit / 20)); G.shake = Math.min(1, C.hit / 15); if (C.hit > 12) toast('💥 Crash! Schaden ' + Math.round(C.dmg || 0) + ' % – in der Garage reparieren (E)'); }
      if ((C.dmg || 0) > 40 && Math.random() < (C.dmg - 30) / 300) puff(C.x + Math.sin(C.h) * C.model.len * .35, C.y + C.model.cockpitY, C.z + Math.cos(C.h) * C.model.len * .35, 0, 1.5 + Math.random(), 0);
      if (C.landed) { G.shake = Math.min(1, C.landed / 12); C.landed = 0; for (let i = 0; i < 20; i++) puff(C.x, C.y + .3, C.z, 0, 2, 0); }
      // Schnee-Staub und Spuren
      const spd = Math.abs(C.speed);
      if (!C.air && C.surf !== 0 && spd > 3) { const n = Math.min(6, (spd / 8 + C.slip * 6) * (C.surf === 3 ? 2 : 1)); for (let i = 0; i < n; i++) { const s = Math.random() < .5 ? -1 : 1, rx = Math.cos(C.h), rz = -Math.sin(C.h); puff(C.x - Math.sin(C.h) * C.model.len * .35 + rx * s * C.model.wid * .4, C.y + .2, C.z - Math.cos(C.h) * C.model.len * .35 + rz * s * C.model.wid * .4, -C.vx * .15, 1.5, -C.vz * .15); } }
      if (!C.air && spd > 1) { const p = { x: C.x, z: C.z }; if (!trLast || Math.hypot(p.x - trLast.x, p.z - trLast.z) > 1.2) { trackAdd(C); trLast = p; } }
      // Freie Fahrt: Kristalle, Aussichtspunkte, Wetterwechsel
      if (!G.race) {
        for (const c of W.crystals) if (!c.got && !S.cry.includes(c.id) && Math.hypot(C.x - c.x, C.z - c.z) < 5) { c.got = true; c.m.visible = false; S.cry.push(c.id); S.coins += 200; save(); SFX.coin(); toast('❄️ Eiskristall ' + S.cry.length + '/30 · +200 🪙' + (S.cry.length === 30 ? ' · ALLE GEFUNDEN! +10.000 🪙' : '')); if (S.cry.length === 30) { S.coins += 10000; save(); } }
        for (const v of W.spots.view || []) if (!S.views.includes(v.name) && Math.hypot(C.x - v.x, C.z - v.z) < 14) { S.views.push(v.name); S.coins += 300; save(); SFX.coin(); toast('📷 Aussichtspunkt entdeckt: ' + v.name + ' · +300 🪙'); }
        wx.next -= dt; if (wx.next <= 0) { wx.next = 90 + Math.random() * 120; const ids = ['clear', 'light', 'heavy', 'storm', 'fog', 'light', 'clear']; const n = ids[Math.floor(Math.random() * ids.length)]; if (n !== wx.id) { setWeather(n); toast('Wetter: ' + WX[n].n); } }
        const nt = nearThing(); const hh = $('hint'); if (nt) { hh.textContent = nt.t; hh.classList.remove('hide'); } else hh.classList.add('hide');
      } else $('hint').classList.add('hide');
      // Scheinwerfer
      for (const l of C.model.lights) l.intensity = wx.night > .3 || wx.fog > .002 ? 2.2 : 0;
      if (G.race) for (const A of G.race.ai) for (const l of A.model.lights) l.intensity = wx.night > .3 ? 1.6 : 0;
      updateCamera(dt); updateEnv(dt, new T.Vector3(C.x, C.y, C.z)); hud();
      // Ton
      if (AC && eng) { const r = C.rpm / 7500; eng.o1.frequency.value = 40 + r * 150; eng.o2.frequency.value = 20 + r * 75; eng.f.frequency.value = 300 + r * 2400 + (inp.thr ? 500 : 0); eng.g.gain.value = (.05 + inp.thr * .07 + r * .05) * (C.def.animal ? .15 : 1); nz.tire.gg.gain.value = !C.air && C.surf === 0 ? C.slip * .25 : 0; nz.snow.gg.gain.value = !C.air && C.surf !== 0 ? Math.min(.25, spd / 80) : 0; nz.wind.gg.gain.value = Math.min(.3, spd / 200 + wx.wind / 60); }
    } else if (G.state === 'garage') { garageCam(dt); updateEnv(dt, new T.Vector3(G.gSpot.x, G.gSpot.y, G.gSpot.z)); if (gCar) gCar.root.rotation.y += dt * .2; if (AC && eng) eng.g.gain.value = 0; }
    else { menuCam(dt); updateEnv(dt, new T.Vector3(SL.LAKE.x, 0, SL.LAKE.z)); if (AC && eng) { eng.g.gain.value = 0; nz.tire.gg.gain.value = 0; nz.snow.gg.gain.value = 0; nz.wind.gg.gain.value = .04; } }
    musicTick(dt);
    if (toastT > 0) { toastT -= dt; if (toastT <= 0) $('toast').classList.remove('on'); }
    renderer.render(scene, cam);
  }
  // gefundene Kristalle ausblenden
  for (const c of W.crystals) if (S.cry.includes(c.id)) { c.got = true; c.m.visible = false; }
  setWeather('light', true);
  showOnly('menu'); requestAnimationFrame(loop);
  document.addEventListener('visibilitychange', () => { if (document.hidden && (G.state === 'free' || G.state === 'race')) pause(); });
  // Schnittstelle für Adventskalender
  window.SNOW = { getCoins: () => S.coins, addCoins: (n) => { S.coins += n; save(); }, grant: (id) => { if (!S.owned.includes(id)) S.owned.push(id); save(); }, owns: (id) => S.owned.includes(id), equip: (id) => { S.sel = id; save(); }, equipped: (id) => S.sel === id, pause: () => { if (G.state === 'free' || G.state === 'race') pause(); }, ADV };
  if (/debug/.test(location.search)) window.SND = { G, S, startRace, startFree, RACES, loop, wx, setWeather, openGarage, SL };
})();
