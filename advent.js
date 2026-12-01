'use strict';
// SNOWLINE Adventskalender: Münzen und 5 exklusive Advents-Fahrzeuge (alle auch per Geheimcode)
(function () {
  const E = window.SNOW; if (!E || !window.Advent) return;
  const CODES = { '9srxvu': 'xmaswalross', '1as6i9e': 'lebkuchen', 'c53zoz': 'nordlicht', 'vonvfv': 'zuckerstange', '12vybzh': 'goldschlitten' };
  function h(s) { let x = 5381; for (const ch of s) x = ((x * 33) ^ ch.charCodeAt(0)) >>> 0; return x.toString(36); }
  const V = (id) => E.ADV.find((v) => v.id === id);
  const ICON = { xmaswalross: '🦭', lebkuchen: '🍪', nordlicht: '🌌', zuckerstange: '🍬', goldschlitten: '✨' };
  const ex = (id, desc) => ({ t: 'skin', kind: 'exklusiv', id, icon: ICON[id], name: V(id).n.replace('🎄 ', ''), desc });
  const R = [
    { t: 'coins', n: 300 }, { t: 'coins', n: 500 }, ex('lebkuchen', 'Rallye-Auto in Lebkuchen-Braun mit Zuckerguss-Streifen – mehr Grip im Schnee.'),
    { t: 'coins', n: 800 }, { t: 'coins', n: 1000 }, { t: 'coins', n: 2500, icon: '💰', desc: 'Nikolaus! Ein Stiefel voller Münzen.' },
    { t: 'coins', n: 1200 }, ex('zuckerstange', 'Rot-weißer Sportwagen, schneller als der Kristall GT.'), { t: 'coins', n: 1500 },
    { t: 'coins', n: 1800 }, ex('xmaswalross', 'Das Walross im Weihnachts-Outfit: noch schneller auf Eis!'), { t: 'coins', n: 2000 },
    { t: 'coins', n: 2500 }, { t: 'coins', n: 3000 }, ex('goldschlitten', 'Goldenes Schneemobil – König des Tiefschnees.'),
    { t: 'coins', n: 3500 }, { t: 'coins', n: 4000 }, { t: 'coins', n: 4500 }, { t: 'coins', n: 5000 },
    { t: 'coins', n: 6000, icon: '💰' }, { t: 'coins', n: 7000 }, { t: 'coins', n: 8000 }, { t: 'coins', n: 10000, icon: '💰' },
    ex('nordlicht', 'Das Hauptgeschenk: der Nordlicht Hyper – das schnellste Auto in SNOWLINE.')
  ];
  const css = document.createElement('style');
  css.textContent = `.adv-t-ice .adv-num{font-family:Rajdhani,sans-serif;font-weight:700;letter-spacing:.04em}`;
  document.head.appendChild(css);
  function bgFx(g, t, W, H) {
    g.fillStyle = 'rgba(255,255,255,.08)'; for (let i = 0; i < 6; i++) { const x = (i * 233) % W; g.beginPath(); g.moveTo(x - 200, H); g.lineTo(x, H * .55 - (i % 3) * 30); g.lineTo(x + 220, H); g.fill(); }
    const cx = ((t * 160) % (W + 240)) - 120, cy = H - 40; g.fillStyle = '#d82a2a'; g.fillRect(cx - 30, cy - 14, 60, 14); g.fillStyle = '#1a1a1a'; g.beginPath(); g.arc(cx - 18, cy, 7, 0, 7); g.arc(cx + 18, cy, 7, 0, 7); g.fill(); g.fillStyle = 'rgba(255,255,255,.6)'; for (let k = 0; k < 6; k++) g.fillRect(cx - 40 - k * 8, cy - 4 + Math.sin(t * 9 + k) * 3, 4, 4);
  }
  const A = Advent.create({
    key: 'snowline', title: 'SNOWLINE ADVENT', coinName: 'Münzen', coinIcon: '🪙',
    fontUrl: 'https://fonts.googleapis.com/css2?family=Rajdhani:wght@600;700&display=swap',
    theme: { style: 'ice', particles: 'snow', music: 'happy', bg: 'linear-gradient(180deg,#070b14,#1a3a6a 60%,#5ad1ff)', bgSolid: '#070b14', text: '#eaf3ff', acc: '#5ad1ff', acc2: '#ff4d6a', door: '#1a3a6a', door2: '#7a1a2a', inside: 'radial-gradient(circle,#ffffff,#9fd8ff 70%,#1a6ad8)', num: '#ffffff', font: 'Inter,system-ui,sans-serif', tfont: 'Rajdhani,Inter,sans-serif', nfont: 'Rajdhani,Inter,sans-serif', rad: '12px', card: 'linear-gradient(170deg,#14223a,#070b14)', ray: 'rgba(160,220,255,.35)', deco: ['🏎️', '❄️', '🦭'], burst: ['#5ad1ff', '#ff4d6a', '#ffffff', '#ffcf4a'], amount: 140, bgFx },
    rewards: R, shop: [], shopTitle: '',
    getCoins: E.getCoins, addCoins: E.addCoins, grant: E.grant, equip: E.equip, equipped: E.equipped, owns: E.owns,
    buy: () => false,
    redeem: (code) => { const id = CODES[h(code.trim().toUpperCase())]; if (!id) return null; if (E.owns(id)) return 'have'; E.grant(id); return Object.assign(ex(id, 'Geheimcode eingelöst! Du findest es in der Garage.'), { kind: 'code' }); },
    ownedList: () => E.ADV.filter((v) => E.owns(v.id)).map((v) => ({ id: v.id, icon: ICON[v.id], name: v.n.replace('🎄 ', '') })),
    invTitle: '🎄 Deine Advents-Fahrzeuge', equipText: ' ist jetzt ausgewählt!', invNote: 'Antippen zum Auswählen – du findest sie auch in der Garage.',
    onToggle: (on) => { if (on) E.pause(); }
  });
  const b = A.button('🎄 Adventskalender', 'mb'); b.style.cssText = 'background:linear-gradient(135deg,#1a6a3a,#c0202a);border:0;grid-column:1/-1;font-family:Rajdhani;font-size:20px';
  const g = document.querySelector('.mgrid'); if (g) g.appendChild(b);
})();
