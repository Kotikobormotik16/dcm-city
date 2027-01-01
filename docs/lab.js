// Подземная лаборатория Клыка. Вход спрятан в мельнице на ферме: за мешками есть рычаг, он открывает люк.
// На самом деле лаборатория стоит далеко за краем острова: кот спускается в люк, экран темнеет, и мы переносим его туда.
// Пока кот внизу, остров не рисуется, поэтому игра внизу идёт легче.
// Комнаты считаем от середины главного зала: x — вправо, z — назад, к лестнице. Битва и тайная комната — впереди, там z меньше нуля.
{
  const X = 700, Z = 0, Y = 20;
  window.LAB = {
    x: X, z: Z, y: Y,
    has: (x) => x > 560,
    // комнаты: [x0, x1, z0, z1, высота], name — как называется место, open — с какой стороны нет стены, lamp — цвет ламп
    ROOMS: {
      entry: { box: [-4, 4, 22, 30, 3.4], name: 'Старый спуск' },
      hall0: { box: [-2, 2, 9.4, 21.6, 3], name: 'Коридор', open: 'fb' },
      hub: { box: [-9, 9, -9, 9, 5.4], name: 'Главный зал' },
      hallW: { box: [-14.6, -9.4, -1.7, 1.7, 3], name: 'Коридор', open: 'lr' },
      wires: { box: [-29, -15, -6, 6, 4], name: 'Щитовая' },
      store: { box: [-31, -13, 6.4, 22, 4.6], name: 'Склад' },
      closet: { box: [-25, -19, 22.4, 28, 3], name: 'Замурованная кладовка' },
      laser: { box: [9.4, 27, -2, 2, 3], name: 'Лазерный коридор', open: 'lr' },
      archive: { box: [27.4, 39.4, -8, 8, 4.4], name: 'Архив Клыка' },
      freezer: { box: [24, 42, -30, -8.4, 4], name: 'Морозильник' },
      hallN: { box: [-2.5, 2.5, -16.6, -9.4, 3.4], name: 'Последний коридор', open: 'fb' },
      arena: { box: [-20, 20, -57, -17, 9], name: 'Логово Клыка' },
      secret: { box: [-5, 5, -67, -57.4, 3.2], name: 'Тайная комната' },
    },
    // проёмы в стенах: комната, сторона (f — к лестнице, b — вперёд, l и r — бока), место, ширина, высота
    HOLES: [
      ['entry', 'b', 0, 2.4, 2.3], ['hub', 'f', 0, 2.4, 2.3], ['hub', 'l', 0, 2.2, 2.3], ['wires', 'r', 0, 2.2, 2.3], ['hub', 'r', 0, 2.2, 2.3], ['archive', 'l', 0, 2.2, 2.3], ['hub', 'b', 0, 3.4, 2.9],
      ['wires', 'f', -22, 2.2, 2.3], ['store', 'b', -22, 2.2, 2.3], ['store', 'f', -22, 1.9, 2], ['closet', 'b', -22, 1.9, 2], ['archive', 'b', 33, 2.2, 2.3], ['freezer', 'f', 33, 2.2, 2.3],
      ['arena', 'f', 0, 3.4, 2.9], ['arena', 'b', 0, 2, 2.1], ['secret', 'f', 0, 2, 2.1],
    ],
    // двери: [имя, x, z, ширина, высота, стоит поперёк x или z]. Какая когда открывается — в makeLab
    DOORS: [['east', 9.2, 0, 2.2, 2.3, 'z'], ['code', 0, -9.2, 3.4, 2.9, 'x'], ['arena', 0, -16.8, 3.4, 2.9, 'x'], ['cold', 33, -8.2, 2.2, 2.3, 'x'], ['secret', 0, -57.2, 2, 2.1, 'x']],
    room(x, z) { const a = x - X, b = z - Z; for (const k in this.ROOMS) { const [x0, x1, z0, z1] = this.ROOMS[k].box; if (a > x0 - .25 && a < x1 + .25 && b > z0 - .25 && b < z1 + .25) return k; } return null; },
  };
}

/* ---------- стены, пол и обстановка ---------- */
// строим один раз, когда кот спускается в первый раз. Вернёт { meshes, boxes, lamps, glow }
window.buildLab = (T, K, state) => {
  const { sin, cos, min, max, abs, hypot, PI, floor } = Math, A = window.LAB, { box, cyl, ball, ring, lathe, tube, MATS } = K, W = .2, mix = (a, b, t) => a + (b - a) * t;
  let dice = 77; const rnd = () => (dice = dice * 16807 % 2147483647) / 2147483647, pick = a => a[floor(rnd() * a.length)];
  const draw = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t; };
  const rough = (g, n, count, lo, hi, a, size = 3) => { for (let i = 0; i < count; i++) { const v = lo + rnd() * (hi - lo) | 0; g.fillStyle = `rgba(${v},${v},${v},${a})`; g.fillRect(rnd() * n, rnd() * n, 1 + rnd() * size, 1 + rnd() * size); } };
  // пол: большие плиты со швами, трещинами и пятнами. Один рисунок — четыре метра
  MATS.labfloor ??= (() => {
    const map = draw(1024, 1024, (g, n) => { g.fillStyle = '#9a9a98'; g.fillRect(0, 0, n, n); rough(g, n, 16000, 60, 220, .1); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const v = 130 + rnd() * 45 | 0; g.fillStyle = `rgba(${v},${v},${v - 4},.5)`; g.fillRect(i * 256, j * 256, 256, 256); g.strokeStyle = 'rgba(20,20,20,.75)'; g.lineWidth = 7; g.strokeRect(i * 256, j * 256, 256, 256); g.strokeStyle = 'rgba(255,255,255,.14)'; g.lineWidth = 2; g.strokeRect(i * 256 + 6, j * 256 + 6, 244, 244); }
      for (let i = 0; i < 9; i++) { const x = rnd() * n, y = rnd() * n, r = 40 + rnd() * 110, q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, 'rgba(25,24,20,.4)'); q.addColorStop(1, 'rgba(25,24,20,0)'); g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); } g.strokeStyle = 'rgba(15,15,15,.7)'; g.lineWidth = 2; for (let i = 0; i < 12; i++) { let x = rnd() * n, y = rnd() * n; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 7; k++) g.lineTo(x += (rnd() - .5) * 90, y += (rnd() - .5) * 90); g.stroke(); } });
    map.wrapS = map.wrapT = T.RepeatWrapping; map.repeat.set(.25, .25); return new T.MeshLambertMaterial({ vertexColors: true, map, name: 'labfloor' });
  })();
  // стены: железные листы на заклёпках с потёками ржавчины
  MATS.labwall ??= (() => {
    const map = draw(1024, 1024, (g, n) => { g.fillStyle = '#a6a8a6'; g.fillRect(0, 0, n, n); rough(g, n, 14000, 70, 230, .08, 5); for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) { const x = i * n / 3, y = j * n / 2, w = n / 3, h = n / 2, v = 140 + rnd() * 40 | 0; g.fillStyle = `rgba(${v},${v + 2},${v},.45)`; g.fillRect(x, y, w, h); g.strokeStyle = 'rgba(18,20,20,.8)'; g.lineWidth = 6; g.strokeRect(x, y, w, h); g.strokeStyle = 'rgba(255,255,255,.18)'; g.lineWidth = 2; g.strokeRect(x + 6, y + 6, w - 12, h - 12); for (let k = 0; k < 6; k++) for (const s of [0, 1]) { const a = x + 26 + k * (w - 52) / 5, b = y + 24 + s * (h - 48); g.fillStyle = 'rgba(25,25,25,.7)'; g.beginPath(); g.arc(a + 1, b + 2, 7, 0, 7); g.fill(); g.fillStyle = '#b9bbb8'; g.beginPath(); g.arc(a, b, 5.5, 0, 7); g.fill(); } }
      for (let i = 0; i < 26; i++) { const x = rnd() * n, y = rnd() * n, l = 60 + rnd() * 260, w = 4 + rnd() * 16, q = g.createLinearGradient(0, y, 0, y + l); q.addColorStop(0, 'rgba(112,62,32,.5)'); q.addColorStop(1, 'rgba(112,62,32,0)'); g.fillStyle = q; g.fillRect(x, y, w, l); } });
    map.wrapS = map.wrapT = T.RepeatWrapping; map.repeat.set(.25, .25); return new T.MeshLambertMaterial({ vertexColors: true, map, name: 'labwall' });
  })();
  const S = K.site(A.x, A.z, 0, A.y), lamps = [], spots = {}, H = {}; for (const h of A.HOLES) (H[h[0]] ??= []).push(h);
  const TONE = { entry: '#8d8f86', hall0: '#7c8480', hub: '#87918c', hallW: '#7c8480', wires: '#9a8f72', store: '#8a8276', closet: '#8c8378', laser: '#7d8792', archive: '#8f8476', freezer: '#a9c2cf', hallN: '#8a7470', arena: '#857a78', secret: '#b6a48a' }, FLOOR = { freezer: '#b4cad4', secret: '#a08a68', arena: '#8a8280' };
  const plate = (mat, color, x0, x1, y0, y1, z0, z1, ao = false) => S.put(mat, box(+(x1 - x0).toFixed(2), +(y1 - y0).toFixed(2), +(z1 - z0).toFixed(2)), color, [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2], { ao, span: 2.4 });
  const wall = (x0, x1, y0, y1, z0, z1, tone) => { if (x1 - x0 < .02 || z1 - z0 < .02 || y1 - y0 < .02) return; plate('labwall', tone, x0, x1, y0, y1, z0, z1, true); S.solid((x0 + x1) / 2, y0, (z0 + z1) / 2, x1 - x0, y1 - y0, z1 - z0); };

  for (const k in A.ROOMS) {
    const R = A.ROOMS[k], [x0, x1, z0, z1, h] = R.box, tone = TONE[k], open = R.open || ''; plate('labfloor', FLOOR[k] || '#8c8c88', x0 - W, x1 + W, -.1, 0, z0 - W, z1 + W); plate('labwall', k === 'secret' ? '#9a8a72' : '#5e6462', x0 - W, x1 + W, h, h + .1, z0 - W, z1 + W); S.solid((x0 + x1) / 2, h, (z0 + z1) / 2, x1 - x0 + .4, .3, z1 - z0 + .4);
    for (const side of 'fblr') {
      if (open.includes(side)) continue; const along = side === 'f' || side === 'b', a0 = along ? x0 - W : z0, a1 = along ? x1 + W : z1, c0 = { f: z1, b: z0 - W, l: x0 - W, r: x1 }[side], put = (a, b, y, t) => along ? wall(a, b, y, t, c0, c0 + W, tone) : wall(c0, c0 + W, y, t, a, b, tone);
      let at = a0; for (const [, , c, w, hh] of (H[k] || []).filter(q => q[1] === side).sort((p, q) => p[2] - q[2])) { put(at, c - w / 2, 0, h); put(c - w / 2, c + w / 2, hh, h); at = c + w / 2; const f = .14, n = { f: -1, b: 1, l: 1, r: -1 }[side], e = { f: z1, b: z0, l: x0, r: x1 }[side]; // рамка вокруг проёма
        for (const s of [-1, 1]) { const q = c + s * (w / 2 + f / 2); along ? S.put('steel', box(f, hh + f, .1), '#4b5150', [q, (hh + f) / 2, e + n * .04], { ao: false }) : S.put('steel', box(.1, hh + f, f), '#4b5150', [e + n * .04, (hh + f) / 2, q], { ao: false }); } along ? S.put('steel', box(w, f, .1), '#4b5150', [c, hh + f / 2, e + n * .04], { ao: false }) : S.put('steel', box(.1, f, w), '#4b5150', [e + n * .04, hh + f / 2, c], { ao: false }); }
      put(at, a1, 0, h); const t = side === 'f' || side === 'r' ? -.03 : .03, e = { f: z1, b: z0, l: x0, r: x1 }[side]; // тёмная полоса внизу стены
      let q = a0; for (const [, , c, w] of [...(H[k] || []).filter(q => q[1] === side).sort((p, q) => p[2] - q[2]), [0, 0, a1, 0]]) { const b = c - w / 2; if (b - q > .05) along ? plate('steel', '#3f4544', q, b, 0, .34, min(e, e + t), max(e, e + t)) : plate('steel', '#3f4544', min(e, e + t), max(e, e + t), 0, .34, q, b); q = c + w / 2; }
    }
  }

  /* ---------- детали ---------- */
  const P = (x, z, t = 0, y = 0) => K.site(A.x + x, A.z + z, t, A.y + y);
  // лампа под потолком. power — насколько яркая, broken — мигает, wait — загорится, только когда включат ток
  const lamp = (x, z, h, o = {}) => { const { color = '#cfe4d8', power = 26, far = 14, broken = false, wait = true, long = 1.5, turn = 0 } = o, w = turn ? .22 : long, d = turn ? long : .22; S.put('steel', box(w + .12, .08, d + .12), '#3c4241', [x, h - .04, z], { ao: false }); lamps.push({ x: A.x + x, y: A.y + h - .55, z: A.z + z, color, power, far, broken, wait, seat: [x, h - .1, z, w, d], seed: lamps.length * 7.3 }); };
  const pipe = (pts, r, color = '#59605e') => S.put('steel', tube(pts, r, pts.length * 5, 7), color, [0, 0, 0], { ao: false });
  const barrel = (x, z, c = '#5f6b58', y = 0) => { const B = P(x, z, 0, y); B.put('steel', cyl(.34, .34, .95, 16), c, [0, .475, 0]); for (const h of [.05, .33, .64, .92]) B.put('steel', ring(.345, .02, 18, 5), '#3d423f', [0, h, 0], { r: [PI / 2, 0, 0], ao: false }); B.round(0, 0, 0, .36, .95); };
  const crate = (x, z, s = .9, y = 0, c = '#8a7254') => { const B = P(x, z, 0, y); B.box('wood', c, 0, 0, 0, s, s, s, true); for (const q of [-1, 1]) for (const h of [.06, .94]) B.put('wood', box(s + .04, s * .12, .05), '#65523c', [0, h * s, q * s / 2], { ao: false }).put('wood', box(.05, s * .12, s + .04), '#65523c', [q * s / 2, h * s, 0], { ao: false }); };
  const rack = (x, z, t, w = 2.6, fill = 1) => { const B = P(x, z, t); for (const s of [-1, 1]) for (const d of [-.25, .25]) B.box('steel', '#4b5250', s * w / 2, 0, d, .06, 2.3, .06); for (const y of [.25, .95, 1.65, 2.25]) { B.box('steel', '#69706d', 0, y, 0, w, .05, .56); if (y < 2 && fill) for (let i = 0; i < w / .34; i++) if (rnd() < fill * .8) { const q = -w / 2 + .22 + i * .34, h = .2 + rnd() * .3; rnd() < .5 ? B.box('plain', pick(['#7a5a44', '#5d6a72', '#7d7560', '#6a4a48', '#546350']), q, y + .05, 0, .26, h, .36) : B.put('plain', cyl(.1, .1, h, 10), pick(['#8a8f88', '#6f8a70', '#9a8a60']), [q, y + .05 + h / 2, 0]); } } B.solid(0, 0, 0, w, 2.3, .56); };
  // колба с зелёной водой: в ней кто-то плавал. Теперь пусто
  const tank = (x, z, c = '#58d68a', r = .62) => { const B = P(x, z); B.put('steel', cyl(r + .1, r + .16, .4, 20), '#424948', [0, .2, 0]).put('steel', cyl(r + .14, r + .08, .34, 20), '#424948', [0, 2.57, 0]).put('glass', cyl(r, r, 2, 24), '#c4f0dc', [0, 1.4, 0], { ao: false }).round(0, 0, 0, r + .12, 2.7); spots.tanks ??= []; spots.tanks.push([x, z, r, c]); };
  const table = (x, z, t, w = 2, glassy = true) => { const B = P(x, z, t); B.box('steel', '#7c8481', 0, .74, 0, w, .07, .9); for (const s of [-1, 1]) for (const d of [-.36, .36]) B.box('steel', '#4b5250', s * (w / 2 - .08), 0, d, .06, .74, .06); B.solid(0, 0, 0, w, .81, .9); if (glassy) for (let i = 0; i < w * 2.4; i++) { const q = -w / 2 + .25 + i * .38, d = (rnd() - .5) * .5, c = pick(['#6fe08f', '#e0a24a', '#7ab8e8', '#c56fd6']), h = .16 + rnd() * .16; B.put('glass', cyl(.035, .085, h, 10), '#e8fbff', [q, .81 + h / 2, d], { ao: false }).put('glow', cyl(.05, .078, h * .45, 10), c, [q, .81 + h * .24, d], { ao: false }); } };
  // шкаф с приборами: огоньки мигают отдельно, их рисует makeLab
  const rig = (x, z, t, w = 1.4, h = 2.1) => { const B = P(x, z, t); B.box('steel', '#4f5856', 0, 0, 0, w, h, .6, true).box('plain', '#1d2422', 0, h * .5, .3, w * .82, h * .38, .03).box('steel', '#39403f', 0, .2, .3, w * .82, h * .22, .03); spots.leds ??= []; for (let i = 0; i < 9; i++) { const [a, b] = B.world(-w * .32 + (i % 5) * w * .16, .33); spots.leds.push([a - A.x, h * (.58 + floor(i / 5) * .13), b - A.z, pick(['#ff4a3a', '#4aff8a', '#ffc23d']), i]); } };
  const cables = (x0, z0, x1, z1, n = 3, y = .03) => { for (let i = 0; i < n; i++) { const pts = []; for (let k = 0; k <= 5; k++) pts.push([mix(x0, x1, k / 5) + (k % 5 ? (rnd() - .5) * .6 : i * .08), y + i * .005, mix(z0, z1, k / 5) + (k % 5 ? (rnd() - .5) * .6 : i * .08)]); S.put('plain', tube(pts, .028, 24, 5), pick(['#1d1f20', '#5a2a22', '#26323a']), [0, 0, 0], { ao: false }); } };
  const claws = (x, y, z, n) => { spots.claws ??= []; spots.claws.push([x, y, z, n]); };

  // спуск
  { lamp(0, 26, 3.4, { wait: false, broken: true, color: '#ffd9a0', power: 20 }); const B = P(0, 29.6); for (const s of [-1, 1]) B.box('steel', '#6a5a48', s * .35, 0, 0, .07, 3.4, .07); for (let i = 0; i < 11; i++) B.box('steel', '#7c6a54', 0, .2 + i * .3, 0, .7, .05, .05); B.solid(0, 0, .06, .8, 3.4, .2); crate(-3.2, 28.9, .9); crate(-3.1, 28.8, .6, .9); barrel(3.3, 29.2); barrel(2.6, 29.4, '#6b5a48'); rack(-3.65, 24.8, 1, 2.4, .5); cables(3.5, 22.5, 3.2, 28.5, 4); }
  lamp(0, 18.4, 3, { wait: false, broken: true, power: 14, color: '#ff8a6a', turn: 1 }); lamp(0, 12.4, 3, { power: 18, turn: 1 }); for (const s of [-1, 1]) pipe([[s * 1.8, 2.7, 9.3], [s * 1.8, 2.7, 15.5], [s * 1.8, 2.7, 21.7]], .09, s > 0 ? '#6e4a3a' : '#59605e'); claws(-1.99, 1.1, 14.6, [1, 0]);
  // главный зал
  { lamp(-4.6, 0, 5.4, { power: 30, far: 15 }); lamp(4.6, 0, 5.4, { power: 30, far: 15, broken: true }); for (const s of [-1, 1]) lamps.push({ x: A.x + s * 5.6, y: A.y + 1.5, z: A.z + s * 5.6, color: '#58e69a', power: 15, far: 9, wait: false, seed: s * 9 }); /* колбы светятся сами */ lamps.push({ x: A.x, y: A.y + 3.6, z: A.z - 8, color: '#ff3a2a', power: 20, far: 12, wait: false, red: true, seed: 3 });
    for (const [x, z] of [[-6.6, -6.6], [6.6, -6.6], [-6.6, 6.6], [6.6, 6.6]]) { tank(x, z); } for (const [x, z] of [[-3.6, 4.2], [3.6, 4.2]]) { S.box('labwall', '#77807c', x, 0, z, .8, 5.4, .8, true); } rig(-8.6, -3.4, 1); rig(8.6, 4.2, 3); table(-4.4, -7.9, 0, 2.2); table(7.9, -3.2, 1, 1.8); barrel(8.3, 7.9, '#7a5a30'); crate(-8.2, 4.6, .8);
    for (const x of [-8.3, 8.3]) pipe([[x, 5, -8.8], [x, 5, 0], [x, 5, 8.8]], .16); pipe([[-8.8, 4.6, -8.4], [0, 4.6, -8.4], [8.8, 4.6, -8.4]], .11, '#6e4a3a'); cables(-8, -3, -1, -8.2, 4); cables(8, 4, 2, -8.4, 4); claws(3.18, 1.2, 4.1, [-1, 0]); }
  lamp(-12, 0, 3, { power: 14, broken: true, wait: false, color: '#ffb46a' });
  // щитовая: провода, трансформатор, шкафы
  { lamp(-22, 0, 4, { power: 24, wait: false, color: '#ffc27a', broken: true }); lamp(-26, -3, 4, { power: 20 }); rig(-28.6, -3.6, 1, 1.6); rig(-28.6, -1.6, 1, 1.6); rig(-28.6, 3.9, 1, 1.6); rig(-24.6, -5.6, 0, 1.5);
    const B = P(-17.6, 3.6); B.box('steel', '#5f6a55', 0, 0, 0, 2.2, 1.7, 1.5, true); for (let i = 0; i < 7; i++) B.box('steel', '#485141', -.9 + i * .3, .2, -.78, .1, 1.2, .1); for (const s of [-.6, 0, .6]) B.put('plain', lathe('insul', [[.02, 0], [.14, 0], [.1, .06], [.15, .12], [.1, .18], [.15, .24], [.08, .3], [.03, .5], [0, .5]], 14), '#b9a68a', [s, 1.7, 0], { ao: false }); cables(-17.6, 2.6, -21, -5.4, 5); cables(-28, 0, -21, -5.4, 4); crate(-15.9, -5.1, .9); barrel(-27.9, 5.3); }
  // склад: стеллажи стоят рядами, между ними можно прятаться
  { for (const [x, z] of [[-26, 11], [-18, 17]]) lamp(x, z, 4.6, { power: 24, broken: x < -20, wait: x < -20, color: x < -20 ? '#cfe4d8' : '#ffc890' }); for (const x of [-28, -24.6]) for (const z of [10.6, 14.4]) rack(x, z, 1, 3); for (const z of [9.8, 13.4, 17]) rack(-16, z, 0, 4.2); for (const [x, z, s, y] of [[-30.2, 20.9, 1.1, 0], [-29, 21.2, .8, 0], [-30.1, 20.9, .7, 1.1], [-14, 20.9, 1.2, 0], [-15.4, 21.2, .9, 0], [-13.9, 7.4, .9, 0], [-25.8, 21.2, 1, 0], [-18.3, 21.3, .9, 0]]) crate(x, z, s, y); barrel(-26.9, 20.9, '#6a4f3a'); barrel(-19.6, 21.2); barrel(-30.3, 7.2); claws(-12.99, 1, 12, [-1, 0]); }
  // кладовка за треснувшей стеной
  { lamp(-22, 25.4, 3, { power: 12, wait: false, color: '#ffb46a', broken: true }); barrel(-24.4, 27.4); barrel(-19.6, 23.2, '#7a5a30'); crate(-24.3, 23.2, .9); crate(-19.7, 27.3, 1); crate(-19.8, 27.3, .6, 1); const B = P(-22, 27.3); B.box('wood', '#6b543e', 0, 0, 0, 1.5, .1, .8).put('cloth', K.rbox(1.3, .16, .66, .07), '#6a4a4a', [0, .17, 0]); } // чья-то старая лежанка
  // лазерный коридор
  for (const x of [12.5, 18.2, 24]) lamp(x, 0, 3, { power: 9, color: '#9fc0e8' });
  // архив: папки и стол Клыка
  { lamp(33.4, -3.6, 4.4, { power: 22 }); lamp(33.4, 4, 4.4, { power: 22, broken: true }); for (const z of [-6, -3]) rack(38.9, z, 3, 2.6, 1.2); for (const z of [4, 6.8]) rack(38.9, z, 3, 2.4, 1.2); for (const x of [30, 33.4, 36.4]) rack(x, 7.6, 2, 2.8, 1.2); rack(30.4, -7.6, 0, 2.6, 1.2); const D = P(35.2, .6, 3); D.box('wood', '#5b4432', 0, .8, 0, 2.6, .1, 1.2).box('wood', '#4a3728', -1.1, 0, 0, .3, .8, 1.1).box('wood', '#4a3728', 1.1, 0, 0, .3, .8, 1.1).solid(0, 0, 0, 2.6, .9, 1.2); for (let i = 0; i < 7; i++) D.box('plain', pick(['#d8ceb4', '#c9bd9e', '#8a4a3c']), -1 + i * .28, .9, (i % 3 - 1) * .24, .24, .03 + i % 3 * .03, .32); D.put('steel', cyl(.1, .13, .05, 12), '#3c4241', [.95, .93, -.3]).put('steel', cyl(.014, .014, .42, 6), '#3c4241', [.95, 1.14, -.3]).put('glow', ball(.06, 8), '#ffe2a0', [.95, 1.38, -.3], { ao: false }); crate(28.3, 7.2, .9); cables(28, -7.2, 32, -7.6, 3); }
  // морозильник: глыбы льда стоят как лабиринт
  { for (const [x, z] of [[29, -13], [37, -20], [29, -26]]) lamp(x, z, 4, { power: 22, color: '#bfe6ff' }); let n = 0; for (const [x, z, w, h, d] of [[28, -12.4, 7.6, 2.2, 1.2], [38.6, -15.6, 6.4, 2.5, 1.3], [29.6, -18.6, 10.6, 2.3, 1.2], [37.8, -22.2, 8, 2.4, 1.3], [28.8, -25.4, 7.4, 2.1, 1.1]]) { S.solid(x, 0, z, w, h, d); for (let q = x - w / 2; q < x + w / 2 - .1; q += 1.25) { const s = min(1.25, x + w / 2 - q), k = h * (.78 + rnd() * .3); S.put('ice', box(+s.toFixed(2), +k.toFixed(2), +(d * (.9 + rnd() * .2)).toFixed(2)), ++n % 2 ? '#a9d3e6' : '#c2e2ef', [q + s / 2, k / 2, z], { ao: true, span: 2 }); } } for (let i = 0; i < 60; i++) { const x = 24.3 + rnd() * 17.4, z = -29.7 + rnd() * 21, h = .2 + rnd() * .6; S.put('ice', cyl(.005, .05 + rnd() * .04, +h.toFixed(1), 6), '#d4effa', [x, 4 - h / 2, z], { r: [PI, 0, 0], ao: false }); } for (let i = 0; i < 9; i++) S.put('plain', ball(1, 12), '#dfeaf0', [25 + rnd() * 16, 0, -29 + rnd() * 19], { s: [.8 + rnd(), .05 + rnd() * .05, .7 + rnd()], ao: false }); rig(40.6, -29.6, 0, 1.4); }
  // последний коридор
  lamp(0, -13, 3.4, { power: 16, wait: false, color: '#ff4a36', broken: true, turn: 1 }); claws(-2.49, 1.2, -12, [1, 0]); claws(2.49, 1.5, -14, [-1, 0]);
  // логово: большая круглая площадка для битвы, колонны можно использовать как укрытие
  { for (const [x, z] of [[-10, -27], [10, -27], [-10, -47], [10, -47]]) { lamps.push({ x: A.x + x, y: A.y + 5.6, z: A.z + z, color: '#ffc49a', power: 120, far: 30, wait: false, arena: true, seat: [x, 8.9, z, 2.4, 2.4], seed: x * 3 + z }); S.put('steel', box(2.7, .12, 2.7), '#3c4241', [x, 8.96, z], { ao: false }); } lamps.push({ x: A.x, y: A.y + 4.5, z: A.z - 37, color: '#ff8a62', power: 70, far: 32, wait: false, arena: true, seed: 1 });
    for (const [x, z] of [[-9, -28], [9, -28], [-9, -46], [9, -46], [-14.5, -37], [14.5, -37]]) { S.put('labwall', cyl(.8, .95, 9, 14), '#6f6866', [x, 4.5, z], { span: 3 }).put('steel', cyl(1.02, 1.1, .5, 14), '#3c4241', [x, .25, z]).round(x, 0, z, .95, 9); }
    for (let i = 0; i < 40; i++) { const a = i / 40 * 2 * PI; S.put('plain', box(1.9, .012, .16), i % 2 ? '#8a6a24' : '#1e1c1a', [sin(a) * 12.5, .008, -37 + cos(a) * 12.5], { r: [0, a, 0], ao: false }); }
    for (const [x, z] of [[-18.6, -19], [18.6, -19], [-18.6, -55], [18.6, -55]]) tank(x, z, '#ff7a4a', .9); for (const [x, z, t] of [[-19.6, -30, 1], [-19.6, -44, 1], [19.6, -30, 3], [19.6, -44, 3]]) rig(x, z, t, 2.2, 2.6); for (const s of [-1, 1]) { for (const z of [-24, -50]) { crate(s * 18.9, z, 1.2); crate(s * 18.9, z + 1.1, .8); } pipe([[s * 19.6, 7.6, -17.4], [s * 19.6, 7.6, -37], [s * 19.6, 7.6, -56.6]], .24); pipe([[s * 19.4, 6.6, -17.4], [s * 19.4, 6.6, -37], [s * 19.4, 6.6, -56.6]], .14, '#6e4a3a'); }
    // помост и лежанка Клыка у дальней стены
    for (const s of [-1, 1]) { const x = s * 7; S.box('steel', '#4a504f', x, 0, -54.9, 5, .5, 3, true).box('wood', '#5b4432', x, .5, -54.9, 4.8, .04, 2.8); } S.put('cloth', K.rbox(2.6, .34, 2, .16), '#5a2420', [7, .7, -54.9]).solid(7, .5, -54.9, 2.4, .3, 1.8); table(-7, -55, 0, 2.6); for (let i = 0; i < 5; i++) claws(-15 + i * 7, 1.6 + i % 2 * .7, -56.99, [0, 1]); }
  // тайная комната: единственное тёплое место
  { lamp(0, -62, 3.2, { power: 22, wait: false, color: '#ffcf96', turn: 0 }); for (const [w, d, c, h] of [[5, 4, '#8a5a4a', .012], [4.4, 3.4, '#c9a06a', .018]]) S.box('cloth', c, 0, 0, -61.6, w, h, d); table(-4.2, -64.6, 1, 2.2); rig(4.6, -60, 3, 1.3); rack(-3.4, -66.6, 0, 2.6, 1); S.put('cloth', K.rbox(1.5, .26, 1.2, .12), '#7a8fa0', [1.6, .13, -65.4]); for (const [x, z, c] of [[2.9, -64.3, '#c94f3f'], [-1.6, -63.6, '#e0b048']]) S.put('plain', ball(.13, 12), c, [x, .13, z]); S.put('steel', cyl(.2, .15, .09, 14), '#9a9fa1', [3.3, .05, -65.9]).put('plain', cyl(.17, .17, .02, 14), '#e8e4da', [3.3, .09, -65.9]); }
  return { lamps, spots, S, P };
};
