'use strict';
// SNOWLINE – Welt: Gelände (Berge, Tal, gefrorener See), Straßen (Splines, ins Gelände eingelassen), Dörfer, Wälder,
// Tankstelle, Garage, Aussichtspunkte, Sammel-Kristalle, Wetter, Tag/Nacht und riesige Monster am Horizont.
(function () {
  const T = THREE, SL = window.SL = window.SL || {};
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), lerp = (a, b, t) => a + (b - a) * t, smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  SL.clamp = clamp; SL.lerp = lerp;
  // ---------- Rauschen ----------
  function hash(x, z) { const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return s - Math.floor(s); }
  function vnoise(x, z) { const xi = Math.floor(x), zi = Math.floor(z), xf = x - xi, zf = z - zi, u = xf * xf * (3 - 2 * xf), v = zf * zf * (3 - 2 * zf); return lerp(lerp(hash(xi, zi), hash(xi + 1, zi), u), lerp(hash(xi, zi + 1), hash(xi + 1, zi + 1), u), v); }
  function fbm(x, z, o) { let a = 0, f = 1, w = .5; for (let i = 0; i < (o || 5); i++) { a += w * vnoise(x * f, z * f); f *= 2.03; w *= .5; } return a; }
  function ridge(x, z) { let a = 0, f = 1, w = .55; for (let i = 0; i < 5; i++) { a += w * (1 - Math.abs(vnoise(x * f, z * f) * 2 - 1)); f *= 2.1; w *= .5; } return a; }
  function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  SL.rng = rng;
  const SIZE = 4400, HALF = SIZE / 2; SL.HALF = HALF;
  const LAKE = SL.LAKE = { x: 320, z: -180, r: 300 };
  const TOWNS = SL.TOWNS = { tannheim: { x: -620, z: 420, n: 'Tannheim' }, eisdorf: { x: 920, z: 680, n: 'Eisdorf' }, gipfel: { x: -1250, z: -980, n: 'Gipfelhütte' } };
  // Rohgelände: Tal in der Mitte, hohe Berge zum Rand, Gipfel im Nordwesten
  function rawH(x, z) {
    const r = Math.hypot(x, z);
    let h = fbm(x / 520, z / 520, 4) * 40 - 14;
    h += smooth(700, 1900, r) * (ridge(x / 700, z / 700) * 520);
    h += Math.max(0, 1 - Math.hypot(x + 1250, z + 980) / 700) ** 1.6 * 260;
    const dl = Math.hypot(x - LAKE.x, z - LAKE.z); h = lerp(-6, h, smooth(LAKE.r - 30, LAKE.r + 160, dl));
    for (const k in TOWNS) { const t = TOWNS[k]; const d = Math.hypot(x - t.x, z - t.z); if (k !== 'gipfel') h = lerp(t.h0 == null ? (t.h0 = fbm(t.x / 520, t.z / 520, 4) * 40 - 14) : t.h0, h, smooth(110, 260, d)); }
    return h;
  }
  // ---------- Straßen ----------
  const ROADS = SL.ROADS = [];
  function catmull(pts, closed, step) {
    const out = [], n = pts.length;
    const P = (i) => pts[closed ? ((i % n) + n) % n : clamp(i, 0, n - 1)];
    const segs = closed ? n : n - 1;
    for (let i = 0; i < segs; i++) {
      const p0 = P(i - 1), p1 = P(i), p2 = P(i + 1), p3 = P(i + 2), len = Math.hypot(p2[0] - p1[0], p2[1] - p1[1]), k = Math.max(2, Math.ceil(len / step));
      for (let j = 0; j < k; j++) { const t = j / k, t2 = t * t, t3 = t2 * t; const c = (a, b, cc, d) => .5 * ((2 * b) + (-a + cc) * t + (2 * a - 5 * b + 4 * cc - d) * t2 + (-a + 3 * b - 3 * cc + d) * t3); out.push([c(p0[0], p1[0], p2[0], p3[0]), c(p0[1], p1[1], p2[1], p3[1])]); }
    }
    if (!closed) out.push(pts[n - 1].slice());
    return out;
  }
  function road(name, ctrl, closed, w) {
    const pts = catmull(ctrl, closed, 5);
    const ys = pts.map((p) => rawH(p[0], p[1]));
    // Höhen stark glätten (Straßen haben sanfte Steigungen)
    let a = ys.slice(); for (let it = 0; it < 40; it++) { const b = a.slice(); for (let i = 0; i < a.length; i++) { const i0 = closed ? (i - 1 + a.length) % a.length : Math.max(0, i - 1), i1 = closed ? (i + 1) % a.length : Math.min(a.length - 1, i + 1); b[i] = (a[i0] + a[i] * 2 + a[i1]) / 4; } a = b; }
    const R = { name, pts, y: a, closed, w, len: 0, s: [] }; let s = 0; for (let i = 0; i < pts.length; i++) { R.s.push(s); const j = (i + 1) % pts.length; if (i < pts.length - 1 || closed) s += Math.hypot(pts[j][0] - pts[i][0], pts[j][1] - pts[i][1]); }
    R.len = s; ROADS.push(R); return R;
  }
  const L0 = LAKE;
  const ring = []; for (let i = 0; i < 18; i++) { const a = i / 18 * Math.PI * 2; const rr = L0.r + 95 + Math.sin(a * 3) * 30; ring.push([L0.x + Math.cos(a) * rr, L0.z + Math.sin(a) * rr]); }
  SL.R_RING = road('Frostring', ring, true, 14);
  const icering = []; for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2; const rr = L0.r * .62 + Math.sin(a * 2) * 40; icering.push([L0.x + Math.cos(a) * rr, L0.z + Math.sin(a) * rr]); }
  SL.R_ICE = road('Eissee-Kurs', icering, true, 16); SL.R_ICE.ice = true;
  SL.R_HWY = road('Talstraße', [[TOWNS.tannheim.x, TOWNS.tannheim.z], [-380, 300], [-120, 150], [L0.x - L0.r - 95, L0.z + 40], [L0.x - 200, L0.z + 330], [L0.x + 120, L0.z + 430], [560, 520], [TOWNS.eisdorf.x - 80, TOWNS.eisdorf.z - 30], [TOWNS.eisdorf.x, TOWNS.eisdorf.z]], false, 13);
  SL.R_PASS = road('Gipfelpass', [[TOWNS.tannheim.x, TOWNS.tannheim.z], [-760, 260], [-860, 60], [-760, -120], [-960, -260], [-860, -420], [-1080, -520], [-980, -680], [-1180, -760], [-1120, -900], [TOWNS.gipfel.x + 60, TOWNS.gipfel.z + 40]], false, 11);
  const town = []; for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; const rr = 120 + Math.sin(a * 2) * 25; town.push([TOWNS.tannheim.x + Math.cos(a) * rr, TOWNS.tannheim.z + Math.sin(a) * rr]); }
  SL.R_TOWN = road('Ortsring Tannheim', town, true, 12);
  SL.R_EAST = road('Ostschleife', [[TOWNS.eisdorf.x, TOWNS.eisdorf.z], [1150, 540], [1250, 250], [1080, 0], [L0.x + L0.r + 95, L0.z + 40]], false, 12);
  // geheime Route: ein schmaler Forstweg zum versteckten Aussichtspunkt
  SL.R_SECRET = road('Geheimer Forstweg', [[-380, 300], [-300, 620], [-120, 820], [120, 920]], false, 7); SL.R_SECRET.secret = true;
  // ---------- schnelle Straßensuche (Raster) ----------
  const CELL = 40, grid = new Map(); const key = (cx, cz) => cx * 73856093 ^ cz * 19349663;
  ROADS.forEach((R, ri) => { for (let i = 0; i < R.pts.length - (R.closed ? 0 : 1); i++) { const j = (i + 1) % R.pts.length, a = R.pts[i], b = R.pts[j]; const x0 = Math.floor((Math.min(a[0], b[0]) - 30) / CELL), x1 = Math.floor((Math.max(a[0], b[0]) + 30) / CELL), z0 = Math.floor((Math.min(a[1], b[1]) - 30) / CELL), z1 = Math.floor((Math.max(a[1], b[1]) + 30) / CELL); for (let cx = x0; cx <= x1; cx++) for (let cz = z0; cz <= z1; cz++) { const k = key(cx, cz); if (!grid.has(k)) grid.set(k, []); grid.get(k).push([ri, i]); } } });
  // nächster Straßenpunkt: {d, y, R, i, t, s}
  const NR = { d: 1e9, y: 0, R: null, i: 0, t: 0, s: 0 };
  SL.nearRoad = function (x, z, out) {
    out = out || NR; out.d = 1e9; out.R = null; const l = grid.get(key(Math.floor(x / CELL), Math.floor(z / CELL))); if (!l) return out;
    for (const [ri, i] of l) { const R = ROADS[ri], j = (i + 1) % R.pts.length, a = R.pts[i], b = R.pts[j]; const dx = b[0] - a[0], dz = b[1] - a[1], L2 = dx * dx + dz * dz || 1; let t = ((x - a[0]) * dx + (z - a[1]) * dz) / L2; t = clamp(t, 0, 1); const px = a[0] + dx * t, pz = a[1] + dz * t, d = Math.hypot(x - px, z - pz); if (d < out.d) { out.d = d; out.R = R; out.i = i; out.t = t; out.y = lerp(R.y[i], R.y[j], t); out.s = R.s[i] + Math.sqrt(L2) * t; } }
    return out;
  };
  // ---------- Bodenhöhe (Gelände + Straßen) ----------
  const GN = 400, GS = SIZE / GN, HG = new Float32Array((GN + 1) * (GN + 1)), roadW = new Float32Array((GN + 1) * (GN + 1));
  const tmpR = {};
  for (let j = 0; j <= GN; j++) for (let i = 0; i <= GN; i++) { const x = -HALF + i * GS, z = -HALF + j * GS; let h = rawH(x, z); const r = SL.nearRoad(x, z, tmpR); if (r.R) { const w = 1 - smooth(r.R.w / 2 + 2, r.R.w / 2 + 34, r.d); h = lerp(h, r.y - .35, w); roadW[j * (GN + 1) + i] = w; } HG[j * (GN + 1) + i] = h; }
  function terrH(x, z) { const fx = clamp((x + HALF) / GS, 0, GN - .001), fz = clamp((z + HALF) / GS, 0, GN - .001), i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j, k = j * (GN + 1) + i; return lerp(lerp(HG[k], HG[k + 1], u), lerp(HG[k + GN + 1], HG[k + GN + 2], u), v); }
  SL.terrH = terrH;
  const GR = {};
  // Untergrund: 0 Straße, 1 Schnee, 2 Eis (See), 3 Tiefschnee
  SL.ground = function (x, z, o) {
    o = o || GR; const r = SL.nearRoad(x, z, tmpR);
    if (r.R && r.d < r.R.w / 2 + .6) { o.h = r.y; o.surf = r.R.ice ? 2 : 0; o.road = r.R; o.s = r.s; return o; }
    const dl = Math.hypot(x - LAKE.x, z - LAKE.z);
    if (dl < LAKE.r - 6) { o.h = -.2; o.surf = 2; o.road = null; return o; }
    let th = Math.max(terrH(x, z), dl < LAKE.r + 10 ? -.2 : -1e9); if (r.R && r.d < r.R.w / 2 + 9) { let u = (r.d - r.R.w / 2 - .6) / 8.4; u = u < 0 ? 0 : u > 1 ? 1 : u; u = u * u * (3 - 2 * u); th = r.y + (th - r.y) * u; } o.h = th; o.surf = terrH(x, z) > 140 ? 3 : 1; o.road = null; return o;
  };
  // ---------- Texturen ----------
  function ctex(w, h, f, rep) { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; if (rep) t.repeat.set(rep, rep); t.anisotropy = 8; return t; }
  const TEX = SL.TEX = {};
  TEX.snow = ctex(512, 512, (g, w, h) => { g.fillStyle = '#eef4fb'; g.fillRect(0, 0, w, h); for (let i = 0; i < 9000; i++) { const v = 215 + Math.random() * 40 | 0; g.fillStyle = `rgba(${v - 10},${v - 3},${v + 12},${Math.random() * .35})`; g.fillRect(Math.random() * w, Math.random() * h, 1 + Math.random() * 3, 1 + Math.random() * 2); } for (let i = 0; i < 40; i++) { g.strokeStyle = 'rgba(170,190,225,.18)'; g.lineWidth = 2 + Math.random() * 3; g.beginPath(); const y = Math.random() * h; g.moveTo(0, y); g.bezierCurveTo(w * .3, y + 30, w * .6, y - 30, w, y + (Math.random() - .5) * 40); g.stroke(); } for (let i = 0; i < 700; i++) { g.fillStyle = 'rgba(255,255,255,1)'; g.fillRect(Math.random() * w, Math.random() * h, 1, 1); } }, 60);
  TEX.road = ctex(256, 256, (g, w, h) => { g.fillStyle = '#4a4e56'; g.fillRect(0, 0, w, h); for (let i = 0; i < 5000; i++) { const v = 60 + Math.random() * 50 | 0; g.fillStyle = `rgba(${v},${v + 2},${v + 8},.5)`; g.fillRect(Math.random() * w, Math.random() * h, 2, 2); } g.fillStyle = 'rgba(235,240,250,.85)'; g.fillRect(6, 0, 6, h); g.fillRect(w - 12, 0, 6, h); g.fillStyle = 'rgba(240,210,90,.85)'; for (let y = 0; y < h; y += 64) g.fillRect(w / 2 - 3, y, 6, 36); g.fillStyle = 'rgba(240,246,255,.55)'; for (let i = 0; i < 60; i++) { g.fillRect(Math.random() < .5 ? Math.random() * 30 : w - Math.random() * 30, Math.random() * h, 8 + Math.random() * 14, 4 + Math.random() * 10); } });
  TEX.ice = ctex(512, 512, (g, w, h) => { const gr = g.createRadialGradient(w / 2, h / 2, 10, w / 2, h / 2, w * .7); gr.addColorStop(0, '#cfe8ff'); gr.addColorStop(1, '#8ab8e0'); g.fillStyle = gr; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(255,255,255,.55)'; for (let i = 0; i < 70; i++) { g.lineWidth = .5 + Math.random() * 1.5; g.beginPath(); let x = Math.random() * w, y = Math.random() * h; g.moveTo(x, y); for (let k = 0; k < 6; k++) { x += (Math.random() - .5) * 90; y += (Math.random() - .5) * 90; g.lineTo(x, y); } g.stroke(); } for (let i = 0; i < 400; i++) { g.fillStyle = 'rgba(255,255,255,.5)'; g.fillRect(Math.random() * w, Math.random() * h, 3, 1); } }, 6);
  TEX.wood = ctex(128, 128, (g, w, h) => { g.fillStyle = '#7a5232'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 16) { g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(0, y, w, 2); } for (let i = 0; i < 200; i++) { g.fillStyle = 'rgba(40,20,10,.2)'; g.fillRect(Math.random() * w, Math.random() * h, 12, 1); } });
  TEX.win = ctex(64, 64, (g) => { g.fillStyle = '#3a2a1a'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#ffd890'; g.fillRect(6, 6, 24, 24); g.fillRect(34, 6, 24, 24); g.fillRect(6, 34, 24, 24); g.fillRect(34, 34, 24, 24); });
  // ---------- Szene bauen ----------
  SL.buildWorld = function (scene) {
    const W = { scene, trees: [], solids: [], lamps: [], giants: [], crystals: [], spots: {} };
    // Gelände
    const geo = new T.PlaneGeometry(SIZE, SIZE, GN, GN); geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position, col = new Float32Array(pos.count * 3), c = new T.Color();
    for (let k = 0; k < pos.count; k++) {
      const i = k % (GN + 1), j = Math.floor(k / (GN + 1)); const h = HG[j * (GN + 1) + i]; pos.setY(k, h);
      const x = pos.getX(k), z = pos.getZ(k); const hx = (HG[j * (GN + 1) + Math.min(GN, i + 1)] - HG[j * (GN + 1) + Math.max(0, i - 1)]) / (2 * GS), hz = (HG[Math.min(GN, j + 1) * (GN + 1) + i] - HG[Math.max(0, j - 1) * (GN + 1) + i]) / (2 * GS), slope = Math.hypot(hx, hz);
      c.setRGB(.93, .96, 1.0); const n = fbm(x / 90, z / 90, 2);
      c.multiplyScalar(.9 + n * .12);
      if (slope > .75) c.lerp(new T.Color(.42, .45, .52), smooth(.75, 1.25, slope));
      if (roadW[j * (GN + 1) + i] > .5) c.lerp(new T.Color(.82, .86, .93), .4);
      const dl = Math.hypot(x - LAKE.x, z - LAKE.z); if (dl < LAKE.r + 25) c.lerp(new T.Color(.75, .85, .96), smooth(LAKE.r + 25, LAKE.r - 10, dl));
      col[k * 3] = c.r; col[k * 3 + 1] = c.g; col[k * 3 + 2] = c.b;
    }
    geo.setAttribute('color', new T.BufferAttribute(col, 3)); geo.computeVertexNormals();
    const tm = new T.MeshStandardMaterial({ map: TEX.snow, vertexColors: true, roughness: .88, metalness: 0 });
    const terrain = new T.Mesh(geo, tm); terrain.receiveShadow = true; scene.add(terrain); W.terrain = terrain;
    // gefrorener See
    const ice = new T.Mesh(new T.CircleGeometry(LAKE.r, 96), new T.MeshStandardMaterial({ map: TEX.ice, roughness: .12, metalness: .15, color: 0xdff0ff })); ice.rotation.x = -Math.PI / 2; ice.position.set(LAKE.x, -.2, LAKE.z); ice.receiveShadow = true; scene.add(ice);
    // Straßen als Bänder
    const rm = new T.MeshStandardMaterial({ map: TEX.road, roughness: .7 });
    for (const R of ROADS) {
      const n = R.pts.length, P = [], U = [], I = [];
      for (let i = 0; i < n; i++) { const a = R.pts[Math.max(0, i - 1)], b = R.pts[Math.min(n - 1, i + 1)]; const p = R.pts[i]; let dx = b[0] - a[0], dz = b[1] - a[1]; if (R.closed) { const a2 = R.pts[(i - 1 + n) % n], b2 = R.pts[(i + 1) % n]; dx = b2[0] - a2[0]; dz = b2[1] - a2[1]; } const l = Math.hypot(dx, dz) || 1, nx = -dz / l, nz = dx / l, hw = R.w / 2; P.push(p[0] + nx * hw, R.y[i] + .06, p[1] + nz * hw, p[0] - nx * hw, R.y[i] + .06, p[1] - nz * hw); U.push(0, R.s[i] / 12, 1, R.s[i] / 12); }
      const segs = R.closed ? n : n - 1; for (let i = 0; i < segs; i++) { const a = i * 2, b = ((i + 1) % n) * 2; I.push(a, b, a + 1, a + 1, b, b + 1); }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals();
      const mat = R.ice ? new T.MeshStandardMaterial({ color: 0xb8d8f8, roughness: .2, metalness: .1, transparent: true, opacity: .55 }) : R.secret ? new T.MeshStandardMaterial({ color: 0xd8dce4, roughness: .9 }) : rm;
      const mesh = new T.Mesh(g, mat); mesh.receiveShadow = true; scene.add(mesh);
      // Leitpfosten mit Reflektoren + Schneewälle
      if (!R.ice && !R.secret) for (let i = 0; i < n; i += 9) { const p = R.pts[i], q = R.pts[Math.min(n - 1, i + 1)]; const dx = q[0] - p[0], dz = q[1] - p[1], l = Math.hypot(dx, dz) || 1; for (const sd of [-1, 1]) { const x = p[0] - dz / l * sd * (R.w / 2 + 1.3), z = p[1] + dx / l * sd * (R.w / 2 + 1.3); W.posts = W.posts || []; W.posts.push([x, R.y[i], z]); } }
    }
    { const P = W.posts || [], pm = new T.InstancedMesh(new T.BoxGeometry(.14, 1.1, .14), new T.MeshLambertMaterial({ color: 0xf2f2f2 }), P.length), rf = new T.InstancedMesh(new T.BoxGeometry(.15, .15, .15), new T.MeshBasicMaterial({ color: 0xff6020 }), P.length), o = new T.Object3D(); P.forEach((p, i) => { o.position.set(p[0], p[1] + .55, p[2]); o.updateMatrix(); pm.setMatrixAt(i, o.matrix); o.position.y = p[1] + .95; o.updateMatrix(); rf.setMatrixAt(i, o.matrix); }); scene.add(pm); scene.add(rf); }
    // Wälder (Tannen in Etagen mit Schnee)
    const r = rng(7), trees = [];
    for (let k = 0; k < 26000 && trees.length < 7000; k++) {
      const x = (r() - .5) * SIZE * .92, z = (r() - .5) * SIZE * .92; const h = terrH(x, z); if (h > 330) continue;
      const rd = SL.nearRoad(x, z, tmpR); if (rd.R && rd.d < rd.R.w / 2 + 6) continue;
      if (Math.hypot(x - LAKE.x, z - LAKE.z) < LAKE.r + 20) continue; let near = false; for (const t in TOWNS) if (Math.hypot(x - TOWNS[t].x, z - TOWNS[t].z) < 150) near = true; if (near) continue;
      if (fbm(x / 300, z / 300, 2) < .42 && r() < .7) continue;
      trees.push([x, h, z, .8 + r() * 1.1, r() * 6]);
    }
    const TL = [], TS = [], TT = [], o = new T.Object3D();
    for (const [x, h, z, s, ry] of trees) { for (let k = 0; k < 3; k++) { const rr = (3.2 - k * .8) * s, hh = (4.2 - k * .6) * s, y = h + (2 + k * 2.6) * s; TL.push([x, y + hh / 2, z, rr, hh, ry]); TS.push([x, y + hh * .68, z, rr * .72, hh * .5, ry]); } TT.push([x, h + 1.5 * s, z, .3 * s, 3 * s, 0]); W.solids.push({ x, z, r: .7 * s }); }
    const inst = (geom, mat, list, shadow) => { const im = new T.InstancedMesh(geom, mat, list.length); list.forEach((p, i) => { o.position.set(p[0], p[1], p[2]); o.rotation.set(0, p[5], 0); o.scale.set(p[3], p[4], p[3]); o.updateMatrix(); im.setMatrixAt(i, o.matrix); }); im.castShadow = !!shadow; im.receiveShadow = true; scene.add(im); return im; };
    inst(new T.ConeGeometry(1, 1, 8), new T.MeshLambertMaterial({ color: 0x24503a }), TL, true);
    inst(new T.ConeGeometry(1, 1, 8), new T.MeshLambertMaterial({ color: 0xf4f8ff }), TS, false);
    inst(new T.CylinderGeometry(1, 1, 1, 6), new T.MeshLambertMaterial({ color: 0x4a3424 }), TT, false);
    // Dörfer
    const houseM = new T.MeshStandardMaterial({ map: TEX.wood, roughness: .8 }), roofM = new T.MeshLambertMaterial({ color: 0xf2f6fc }), winM = new T.MeshBasicMaterial({ map: TEX.win }), stoneM = new T.MeshLambertMaterial({ color: 0x9a9aa4 });
    W.winMats = [winM];
    function house(x, z, rot, w, d, h) {
      const y = SL.ground(x, z).h, g = new T.Group(); g.position.set(x, y, z); g.rotation.y = rot;
      const b = new T.Mesh(new T.BoxGeometry(w, h, d), houseM); b.position.y = h / 2; b.castShadow = b.receiveShadow = true; g.add(b);
      const rs = new T.Shape(); rs.moveTo(-w / 2 - .6, 0); rs.lineTo(w / 2 + .6, 0); rs.lineTo(0, w * .45); rs.closePath(); const rg = new T.ExtrudeGeometry(rs, { depth: d + 1, bevelEnabled: false }); rg.translate(0, 0, -(d + 1) / 2); const roof = new T.Mesh(rg, roofM); roof.position.y = h; roof.castShadow = true; g.add(roof);
      for (const sd of [-1, 1]) for (let k = 0; k < 2; k++) { const wn = new T.Mesh(new T.PlaneGeometry(1.4, 1.4), winM); wn.position.set(-w / 4 + k * w / 2, h * .55, sd * (d / 2 + .02)); if (sd < 0) wn.rotation.y = Math.PI; g.add(wn); }
      const ch = new T.Mesh(new T.BoxGeometry(.8, 2.4, .8), stoneM); ch.position.set(w * .25, h + w * .3, 0); g.add(ch);
      scene.add(g); const rr = Math.max(w, d) * .62; W.solids.push({ x, z, r: rr, house: true }); return g;
    }
    for (const k of ['tannheim', 'eisdorf']) {
      const t = TOWNS[k], R2 = rng(k.length * 31);
      for (let i = 0; i < 26; i++) { const a = R2() * Math.PI * 2, d = 40 + R2() * 110; const x = t.x + Math.cos(a) * d, z = t.z + Math.sin(a) * d; const rd = SL.nearRoad(x, z, tmpR); if (rd.R && rd.d < rd.R.w / 2 + 7) continue; if (W.solids.some((s) => s.house && Math.hypot(s.x - x, s.z - z) < 13)) continue; house(x, z, a + Math.PI / 2, 8 + R2() * 4, 7 + R2() * 4, 5 + R2() * 3); }
      // Kirche
      const cy = SL.ground(t.x + 20, t.z - 20).h; const ch = new T.Group(); ch.position.set(t.x + 20, cy, t.z - 20); const nave = new T.Mesh(new T.BoxGeometry(10, 9, 18), new T.MeshLambertMaterial({ color: 0xf2ece0 })); nave.position.y = 4.5; ch.add(nave); const tow = new T.Mesh(new T.BoxGeometry(5, 20, 5), new T.MeshLambertMaterial({ color: 0xf2ece0 })); tow.position.set(0, 10, 10); ch.add(tow); const sp = new T.Mesh(new T.ConeGeometry(3.6, 9, 4), new T.MeshLambertMaterial({ color: 0x4a6a8a })); sp.position.set(0, 24.5, 10); sp.rotation.y = Math.PI / 4; ch.add(sp); ch.traverse((q) => { if (q.isMesh) q.castShadow = true; }); scene.add(ch); W.solids.push({ x: t.x + 20, z: t.z - 20, r: 10, house: true });
      // Laternen
      for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; const x = t.x + Math.cos(a) * 128, z = t.z + Math.sin(a) * 128; const y = SL.ground(x, z).h; const p = new T.Mesh(new T.CylinderGeometry(.12, .15, 5, 6), new T.MeshLambertMaterial({ color: 0x2a2a30 })); p.position.set(x, y + 2.5, z); scene.add(p); const bl = new T.Mesh(new T.SphereGeometry(.4, 8, 6), new T.MeshBasicMaterial({ color: 0xffe0a0 })); bl.position.set(x, y + 5.1, z); scene.add(bl); W.lamps.push(bl); }
    }
    // Tankstelle + Garage (Interaktionspunkte)
    function station(x, z, name, kind) {
      const y = SL.ground(x, z).h, g = new T.Group(); g.position.set(x, y, z);
      const roof = new T.Mesh(new T.BoxGeometry(16, .6, 10), new T.MeshLambertMaterial({ color: kind === 'garage' ? 0x2a2a34 : 0xd82a2a })); roof.position.y = 5.5; g.add(roof);
      for (const sx of [-6, 6]) for (const sz of [-3.5, 3.5]) { const p = new T.Mesh(new T.BoxGeometry(.4, 5.5, .4), new T.MeshLambertMaterial({ color: 0xe8e8e8 })); p.position.set(sx, 2.75, sz); g.add(p); }
      const sn = new T.Mesh(new T.PlaneGeometry(10, 1.6), new T.MeshBasicMaterial({ map: SL.textTex(name, kind === 'garage' ? '#ffcc00' : '#ffffff', kind === 'garage' ? '#15151c' : '#c02020') })); sn.position.set(0, 6.6, 5.05); g.add(sn);
      if (kind === 'tank') for (const sx of [-3, 3]) { const pu = new T.Mesh(new T.BoxGeometry(1, 1.8, .7), new T.MeshLambertMaterial({ color: 0xf2f2f2 })); pu.position.set(sx, .9, 0); g.add(pu); }
      g.traverse((q) => { if (q.isMesh) q.castShadow = true; }); scene.add(g); W.spots[kind] = W.spots[kind] || []; W.spots[kind].push({ x, z, name });
    }
    SL.textTex = function (t, fg, bg) { const c = document.createElement('canvas'); c.width = 512; c.height = 80; const g = c.getContext('2d'); g.fillStyle = bg; g.fillRect(0, 0, 512, 80); g.fillStyle = fg; g.font = 'bold 46px Rajdhani, Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, 256, 42); return new T.CanvasTexture(c); };
    station(TOWNS.tannheim.x + 70, TOWNS.tannheim.z + 60, 'GARAGE TANNHEIM', 'garage');
    station(TOWNS.eisdorf.x - 60, TOWNS.eisdorf.z - 70, 'TANKSTELLE', 'tank');
    station(TOWNS.eisdorf.x + 60, TOWNS.eisdorf.z + 40, 'GARAGE EISDORF', 'garage');
    // Aussichtspunkte mit Bank
    for (const [x, z, n] of [[TOWNS.gipfel.x + 40, TOWNS.gipfel.z + 70, 'Gipfelblick'], [120, 920, 'Geheimer Aussichtspunkt'], [L0.x + 30, L0.z - L0.r - 150, 'Seeblick']]) { const y = SL.ground(x, z).h; const b = new T.Mesh(new T.BoxGeometry(3, .2, .8), new T.MeshStandardMaterial({ map: TEX.wood })); b.position.set(x, y + .6, z); scene.add(b); const sg = new T.Mesh(new T.PlaneGeometry(4, .8), new T.MeshBasicMaterial({ map: SL.textTex('📷 ' + n, '#2a2a2a', '#f2f2f2'), side: T.DoubleSide })); sg.position.set(x, y + 2.2, z); scene.add(sg); W.spots.view = W.spots.view || []; W.spots.view.push({ x, z, name: n }); }
    // Sammel-Eiskristalle (30, teils versteckt)
    const cr = rng(99), cm = new T.MeshStandardMaterial({ color: 0x9ae8ff, emissive: 0x2a8ac8, roughness: .1, metalness: .2, flatShading: true });
    for (let i = 0; i < 30; i++) { let x, z; if (i < 8) { const R = ROADS[i % ROADS.length], k = Math.floor(cr() * R.pts.length); x = R.pts[k][0] + (cr() - .5) * 20; z = R.pts[k][1] + (cr() - .5) * 20; } else { x = (cr() - .5) * 2600; z = (cr() - .5) * 2600; } const y = SL.ground(x, z).h; const m = new T.Mesh(new T.OctahedronGeometry(1.1, 0), cm); m.position.set(x, y + 2, z); m.scale.y = 1.6; scene.add(m); W.crystals.push({ m, x, z, y: y + 2, id: i }); }
    // Plüsch-Walross (Easteregg, nur Deko) – oben bei der Gipfelhütte versteckt hinter dem Felsen
    if (window.MDM) { const pl = MDM.plush(); const x = TOWNS.gipfel.x - 30, z = TOWNS.gipfel.z - 40, y = SL.ground(x, z).h; pl.position.set(x, y, z); pl.scale.setScalar(2); scene.add(pl); W.plush = { x, z, g: pl }; const rock = new T.Mesh(new T.DodecahedronGeometry(4, 0), new T.MeshLambertMaterial({ color: 0x7a7e88 })); rock.position.set(x + 5, y + 2, z + 4); scene.add(rock); }
    // ---------- Riesige Monster am Horizont (aus allen Maxi-D-Spielen) ----------
    if (window.MDM) {
      const G = [
        ['stelzer', -1800, -300, 14, 0, { walk: [-1800, -300, -1500, 900], sp: 6 }], ['stelzer', 1700, -900, 16, 1], ['stelzer', 600, 1850, 15, 2, { walk: [600, 1850, -700, 1800], sp: 5 }],
        ['viktor', -300, -1900, 55, 0, { peek: true }], ['mama', 1900, 400, 42, -1.7], ['zeuge', -1650, -1450, 38, .7],
        ['walross', LAKE.x + 40, LAKE.z - LAKE.r - 40, 14, 3], ['bernhard', 1500, 1500, 45, -2.3, { fly: 260 }], ['pusha', -1900, 1200, 30, 1.2],
        ['masik', 1300, -1700, 55, -.6], ['carolina', -900, 1700, 40, 2.6, { night: true }], ['daniel', 0, 2000, 26, 0, { walk: [-1500, 2000, 1500, 2000], sp: 18 }],
        ['ruslan', TOWNS.eisdorf.x + 140, TOWNS.eisdorf.z + 160, 9, -2.5], ['kapitaen', -900, -600, 10, 1.2], ['nina', TOWNS.tannheim.x - 40, TOWNS.tannheim.z + 30, 1.6, .5, { walk: [TOWNS.tannheim.x - 60, TOWNS.tannheim.z + 30, TOWNS.tannheim.x + 40, TOWNS.tannheim.z + 50], sp: 1 }],
        ['grimmel', TOWNS.eisdorf.x - 20, TOWNS.eisdorf.z + 20, 1.8, 0, { walk: [TOWNS.eisdorf.x - 30, TOWNS.eisdorf.z + 10, TOWNS.eisdorf.x + 20, TOWNS.eisdorf.z + 40], sp: 3 }],
        ['mathilda', TOWNS.tannheim.x + 10, TOWNS.tannheim.z - 10, 1.4, 1], ['zeuge', 2100, -2000, 30, -2.2], ['viktor', 2000, 1900, 35, -2.4], ['masik', -2050, 500, 40, 1.6]
      ];
      for (const [k, x, z, s, ry, o] of G) { const g = MDM.build(k); const y = o && o.fly ? o.fly : SL.ground(x, z).h; g.position.set(x, y - (o && o.peek ? s * 1.6 : 0), z); g.rotation.y = ry; g.scale.setScalar(s); if (s > 5) g.traverse((q) => { if (q.isMesh) { q.castShadow = false; q.material = q.material.clone(); q.material.fog = true; } }); scene.add(g); W.giants.push({ g, k, o: o || {}, x, z, s, t: Math.random() * 10 }); }
      // ---- Hintergrund-Armee: viele Monster und riesige Bosse aus allen Spielen ----
      let q = 1; try { q = JSON.parse(localStorage.getItem('snowline-v1') || '{}').set.q; if (q === undefined) q = 1; } catch (e) { q = 1; }
      const N = q === 0 ? 60 : q === 1 ? 120 : 170; let sd = 4242; const rr = () => { sd = (sd * 16807) % 2147483647; return (sd - 1) / 2147483646; };
      const KK = MDM.KINDS.filter((k) => k !== 'mathilda'), tr = {};
      let made = 0, tries = 0;
      while (made < N && tries++ < N * 30) {
        const boss = rr() < .1, big = !boss && rr() < .3; const s = boss ? 80 + rr() * 70 : big ? 30 + rr() * 40 : 7 + rr() * 22;
        const x = (rr() - .5) * SIZE * (boss ? .96 : .9), z = (rr() - .5) * SIZE * (boss ? .96 : .9);
        const rd = SL.nearRoad(x, z, tr); if (rd.R && rd.d < 25 + s * (boss ? 2.5 : 1.3)) continue;
        if (Math.hypot(x - LAKE.x, z - LAKE.z) < LAKE.r + 20) continue; let nearTown = false; for (const t of Object.values(TOWNS)) if (Math.hypot(x - t.x, z - t.z) < 160 + s) nearTown = true; if (nearTown) continue;
        const k = KK[Math.floor(rr() * KK.length)]; const g = MDM.bake(k); const peek = boss && rr() < .5;
        const y = SL.ground(x, z).h - (peek ? s * 1.3 : 0); g.position.set(x, y, z); g.rotation.y = Math.atan2(-x, -z) + (rr() - .5) * 1.2; g.scale.setScalar(s); scene.add(g);
        W.giants.push({ g, k, o: { bk: true, ph: rr() * 9, peek2: peek }, x, z, s, t: 0, y0: y }); made++;
      }
      // Walross-Herde am See und Nina-Armee am Waldrand
      for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2, r2 = LAKE.r + 30 + rr() * 40, x = LAKE.x + Math.cos(a) * r2, z = LAKE.z + Math.sin(a) * r2; if (SL.nearRoad(x, z, tr).d < 14) continue; const g = MDM.bake('walross'); const s = 3 + rr() * 5; g.position.set(x, SL.ground(x, z).h, z); g.rotation.y = Math.atan2(LAKE.x - x, LAKE.z - z); g.scale.setScalar(s); scene.add(g); W.giants.push({ g, k: 'walross', o: { bk: true, ph: rr() * 9 }, x, z, s, t: 0, y0: g.position.y }); }
    }
    return W;
  };
  SL.updateGiants = function (W, dt, night) {
    for (const G of W.giants) {
      G.t += dt; if (G.g.userData.anim) G.g.userData.anim(G.t);
      const o = G.o;
      if (o.walk) { const [x0, z0, x1, z1] = o.walk; G.u = (G.u || 0) + dt * o.sp / Math.hypot(x1 - x0, z1 - z0); const k = (Math.sin(G.u * Math.PI) + 1) / 2, x = lerp(x0, x1, k), z = lerp(z0, z1, k); const dx = x - G.g.position.x, dz = z - G.g.position.z; if (Math.abs(dx) + Math.abs(dz) > 1e-4) G.g.rotation.y = Math.atan2(dx, dz); G.g.position.x = x; G.g.position.z = z; G.g.position.y = SL.ground(x, z).h; }
      if (o.fly) G.g.position.y = o.fly + Math.sin(G.t * .3) * 20;
      if (o.night) G.g.visible = night > .4;
      if (o.bk) { G.g.rotation.z = Math.sin(G.t * .35 + o.ph) * .035; if (o.peek2) G.g.position.y = G.y0 + (Math.sin(G.t * .12 + o.ph) * .5 + .5) * G.s * .9; continue; }
      if (o.peek) G.g.position.y = SL.ground(G.x, G.z).h - G.s * (1.6 - (Math.sin(G.t * .15) * .5 + .5) * 1.1);
    }
  };
})();
