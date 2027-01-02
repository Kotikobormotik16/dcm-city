// Город и ферма. Людей в игре нет: в городе живут коты и собаки, и дома построены для них.
// Собаки живут внизу: широкие двери на две створки, которые толкают носом, и пологие горки вместо лестниц.
// Коты живут наверху: круглые лазы и полки на стенах, по которым можно запрыгнуть.

/* ---------- конструктор: из каких деталей и материалов всё строим ---------- */
window.makeKit = (T, scene, ALL, ground, chain) => {
  // случайные числа идут одной цепочкой. Если новый дом возьмёт из неё лишнее число, изменятся все дома после него.
  // Поэтому на время такого дома (aside) берём числа из отдельной цепочки, а город остаётся прежним. skip — сколько чисел брал дом, который стоял здесь раньше
  let spare = 0; const rnd = () => spare ? (spare = spare * 16807 % 2147483647) / 2147483647 : chain(), aside = (seed, skip, f) => { for (let i = 0; i < skip; i++) chain(); spare = seed; f(); spare = 0; };
  let BOXES = ALL; // куда складываем невидимые коробки: обычно в общий список, а мебель — в свой (см. capture)
  const { sin, cos, min, max, abs, hypot, floor, PI } = Math;
  const mix = (a, b, t) => a + (b - a) * t;

  /* рисунки для материалов. Они серые: цвет добавляем потом, поэтому один кирпич годится для разных домов */
  const canvas = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); return c; };
  const tex = (c, color = true) => { const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 4; if (color) t.colorSpace = T.SRGBColorSpace; return t; };
  const grey = (v, a = 1) => `rgba(${v | 0},${v | 0},${v | 0},${a})`;
  const specks = (g, n, count, size, a) => { for (let i = 0; i < count; i++) { g.fillStyle = grey(rnd() * 255, a); g.fillRect(rnd() * n, rnd() * n, 1 + rnd() * size, 1 + rnd() * size); } };
  const stains = (g, n, count, a) => { for (let i = 0; i < count; i++) { const x = rnd() * n, y = rnd() * n, r = 20 + rnd() * 70, v = rnd() < .6 ? 70 : 240; for (const ox of [-n, 0, n]) for (const oy of [-n, 0, n]) { const q = g.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, r); q.addColorStop(0, grey(v, a)); q.addColorStop(1, grey(v, 0)); g.fillStyle = q; g.fillRect(x + ox - r, y + oy - r, r * 2, r * 2); } } };
  const brickC = canvas(512, 512, (g, n) => { // кирпичи: каждый второй ряд сдвинут на половину
    g.fillStyle = grey(150); g.fillRect(0, 0, n, n); specks(g, n, 5000, 2, .15);
    for (let j = 0; j < 16; j++) for (let i = 0; i < 8; i++) for (const o of [0, -n]) { const x = i * 64 + (j % 2) * 32 + o, v = 165 + ((i * 37 + j * 61) % 17) * 4.6; g.fillStyle = grey(v); g.fillRect(x + 2, j * 32 + 2, 60, 28); g.fillStyle = grey(v * .78); g.fillRect(x + 2, j * 32 + 27, 60, 3); }
    specks(g, n, 9000, 3, .1); stains(g, n, 9, .12);
  });
  const plasterC = canvas(512, 512, (g, n) => { g.fillStyle = grey(214); g.fillRect(0, 0, n, n); stains(g, n, 26, .1); specks(g, n, 12000, 2, .07); for (let i = 0; i < 7; i++) { let x = rnd() * n, y = rnd() * n; g.strokeStyle = grey(90, .3); g.lineWidth = 1; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 9; k++) g.lineTo(x += rnd() * 22 - 11, y += rnd() * 18); g.stroke(); } });
  const tileC = canvas(512, 512, (g, n) => { // черепица: ряды с закруглённым краем и тенью под ним
    g.fillStyle = grey(70); g.fillRect(0, 0, n, n);
    for (let j = 0; j < 9; j++) for (let i = -1; i < 9; i++) { const x = i * 64 + (j % 2) * 32, y = (j - 1) * 64, v = 170 + ((((i + 8) % 8) * 29 + (j % 8) * 47) % 13) * 6, q = g.createLinearGradient(0, y, 0, y + 74); q.addColorStop(0, grey(v * .5)); q.addColorStop(.3, grey(v * .85)); q.addColorStop(1, grey(v)); g.fillStyle = q; g.beginPath(); g.roundRect(x + 2, y - 4, 60, 76, [0, 0, 16, 16]); g.fill(); g.strokeStyle = grey(50, .7); g.lineWidth = 2; g.stroke(); }
    specks(g, n, 6000, 3, .1);
  });
  const woodC = canvas(256, 256, (g, n) => { // доски
    g.fillStyle = grey(200); g.fillRect(0, 0, n, n); for (let k = 0; k < 4; k++) { g.fillStyle = grey(175 + k * 19 % 60); g.fillRect(0, k * 64, n, 64); }
    for (let i = 0; i < 260; i++) { const y = rnd() * n, a = rnd() * 6, v = 70 + rnd() * 170; g.strokeStyle = grey(v, .2); g.lineWidth = .6 + rnd() * 1.6; g.beginPath(); for (let x = 0; x <= n; x += 16) g.lineTo(x, y + sin(x / n * PI * 2 + a) * 2); g.stroke(); }
    for (let k = 0; k < 4; k++) { g.fillStyle = grey(45, .8); g.fillRect(0, k * 64, n, 3); }
  });
  const steelC = canvas(256, 256, (g, n) => { for (let i = 0; i < 16; i++) { const q = g.createLinearGradient(i * 16, 0, i * 16 + 16, 0); q.addColorStop(0, grey(130)); q.addColorStop(.5, grey(230)); q.addColorStop(1, grey(130)); g.fillStyle = q; g.fillRect(i * 16, 0, 16, n); } stains(g, n, 10, .16); specks(g, n, 2500, 3, .1); });
  const ropeC = canvas(128, 128, (g, n) => { for (let i = 0; i < 8; i++) { const q = g.createLinearGradient(0, i * 16, 0, i * 16 + 16); q.addColorStop(0, grey(80)); q.addColorStop(.5, grey(230)); q.addColorStop(1, grey(80)); g.fillStyle = q; g.fillRect(0, i * 16, n, 16); } specks(g, n, 900, 3, .15); });

  // окна, двери и витрины: все лежат в одной картинке, 4 на 7 клеток
  const FACES = { window: [0, 0, 1], curtain: [1, 0, 1], blind: [2, 0, 1], old: [3, 0, 1], door: [0, 1, 1], door2: [1, 1, 1], entry: [2, 1, 1], vent: [3, 1, 1], shop: [0, 2, 2], shop2: [2, 2, 2], gate: [0, 3, 2], clock: [2, 3, 1], board: [3, 3, 1], fish: [0, 4, 1], bone: [1, 4, 1], paw: [2, 4, 1], ball: [3, 4, 1], hatch: [0, 5, 1], round: [1, 5, 1], bowl: [2, 5, 1], cross: [3, 5, 1], post: [0, 6, 1], bed: [1, 6, 1], letter: [2, 6, 1], claws: [3, 6, 1] }, ROWS = 7;
  const faceC = canvas(1024, ROWS * 256, (g) => {
    const cell = (name, f) => { const [i, j, w] = FACES[name]; g.save(); g.translate(i * 256, j * 256); g.beginPath(); g.rect(0, 0, w * 256, 256); g.clip(); f(w * 256, 256); g.restore(); };
    const glass = (x, y, w, h, dark = 1) => { const q = g.createLinearGradient(x, y, x + w * .5, y + h); q.addColorStop(0, `rgb(${96 * dark},${112 * dark},${124 * dark})`); q.addColorStop(.45, `rgb(${44 * dark},${54 * dark},${62 * dark})`); q.addColorStop(1, '#14181c'); g.fillStyle = q; g.fillRect(x, y, w, h); g.fillStyle = 'rgba(215,228,236,.13)'; g.beginPath(); g.moveTo(x + w * .15, y); g.lineTo(x + w * .5, y); g.lineTo(x + w * .2, y + h); g.lineTo(x, y + h); g.lineTo(x, y + h * .5); g.fill(); };
    const pane = (frame, inside) => (w, h) => { g.fillStyle = frame; g.fillRect(0, 0, w, h); glass(18, 18, w - 36, h - 36); inside?.(w, h); g.fillStyle = frame; g.fillRect(w / 2 - 7, 0, 14, h); g.fillRect(0, h * .3, w, 10); g.strokeStyle = 'rgba(0,0,0,.4)'; g.lineWidth = 5; g.strokeRect(17, 17, w - 34, h - 34); };
    cell('window', pane('#cfcbc2')); cell('old', pane('#6b5646'));
    cell('curtain', pane('#d6d2c8', (w, h) => { for (const [a, b] of [[18, 82], [w - 82, w - 18]]) for (let x = a; x < b; x += 8) { g.fillStyle = x % 16 < 8 ? 'rgba(190,178,158,.82)' : 'rgba(160,148,130,.82)'; g.fillRect(x, 18, 8, h - 36); } }));
    cell('blind', pane('#c4c2bc', (w, h) => { for (let y = 20; y < h * .62; y += 11) { g.fillStyle = 'rgba(176,172,160,.85)'; g.fillRect(18, y, w - 36, 8); } }));
    const paw = (x, y, k, color) => { g.fillStyle = color; g.beginPath(); g.ellipse(x, y + 16 * k, 25 * k, 20 * k, 0, 0, 7); g.fill(); for (const [a, b] of [[-31, -7], [-12, -26], [12, -26], [31, -7]]) { g.beginPath(); g.ellipse(x + a * k, y + b * k, 9.5 * k, 13 * k, a * .01, 0, 7); g.fill(); } };
    const bone = (x, y, k, color) => { g.fillStyle = color; g.fillRect(x - 42 * k, y - 10 * k, 84 * k, 20 * k); for (const a of [-1, 1]) for (const b of [-1, 1]) { g.beginPath(); g.arc(x + a * 45 * k, y + b * 12 * k, 16 * k, 0, 7); g.fill(); } };
    const fish = (x, y, k, color) => { g.fillStyle = color; g.beginPath(); g.ellipse(x - 8 * k, y, 46 * k, 23 * k, 0, 0, 7); g.fill(); g.beginPath(); g.moveTo(x + 30 * k, y); g.lineTo(x + 62 * k, y - 24 * k); g.lineTo(x + 54 * k, y); g.lineTo(x + 62 * k, y + 24 * k); g.fill(); g.fillStyle = 'rgba(0,0,0,.6)'; g.beginPath(); g.arc(x - 32 * k, y - 5 * k, 4 * k, 0, 7); g.fill(); };
    const ball = (x, y, k, color) => { g.fillStyle = color; g.beginPath(); g.arc(x, y, 34 * k, 0, 7); g.fill(); g.strokeStyle = 'rgba(240,235,220,.75)'; g.lineWidth = 5 * k; g.beginPath(); g.arc(x - 38 * k, y, 30 * k, -.95, .95); g.stroke(); g.beginPath(); g.arc(x + 38 * k, y, 30 * k, PI - .95, PI + .95); g.stroke(); };
    // дверь на две створки: ручек нет, потому что лапой их не повернуть. Толкаешь носом — и створки расходятся
    const flap = (color, leaf, mark, k = .82, y = 152) => (w, h) => { g.fillStyle = color; g.fillRect(0, 0, w, h); for (const x of [0, 128]) {
      for (let q = 0; q < 128; q += 32) { g.fillStyle = 'rgba(0,0,0,.28)'; g.fillRect(x + q, 0, 3, h); } g.fillStyle = 'rgba(0,0,0,.5)'; g.fillRect(x + 14, 92, 100, 122); g.fillStyle = leaf; g.fillRect(x + 19, 97, 90, 112); paw(x + 64, y, k, mark);
      const q = g.createLinearGradient(0, 200, 0, h); q.addColorStop(0, 'rgba(90,70,50,0)'); q.addColorStop(1, 'rgba(90,70,50,.45)'); g.fillStyle = q; g.fillRect(x, 200, 128, 56); } g.fillStyle = 'rgba(0,0,0,.6)'; g.fillRect(125, 0, 6, h); };
    cell('door', flap('#5a4636', '#7d6650', 'rgba(40,28,18,.8)')); cell('door2', flap('#46504a', '#6b7568', 'rgba(28,34,28,.8)'));
    cell('entry', (w, h) => { g.fillStyle = '#4a4540'; g.fillRect(0, 0, w, h); glass(24, 14, w - 48, 58); for (const x of [22, 131]) { g.fillStyle = 'rgba(0,0,0,.6)'; g.fillRect(x - 4, 80, 111, h - 80); g.fillStyle = '#86735c'; g.fillRect(x, 86, 103, h - 96); paw(x + 51, 160, .85, 'rgba(42,30,20,.75)'); } });
cell('hatch', (w, h) => { g.fillStyle = '#6e5c49'; g.fillRect(0, 0, w, h); for (let q = 0; q < w; q += 32) { g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(q, 0, 3, h); } paw(76, 134, .8, 'rgba(34,24,16,.8)'); paw(180, 134, .8, 'rgba(34,24,16,.8)'); g.fillStyle = 'rgba(0,0,0,.6)'; g.fillRect(125, 0, 6, h); });
    cell('round', (w, h) => { glass(0, 0, w, h); g.fillStyle = '#c5beb0'; g.fillRect(121, 0, 14, h); g.fillRect(0, 121, w, 14); });
    const plate = (color, draw) => (w, h) => { g.fillStyle = '#2f2c29'; g.fillRect(0, 0, w, h); g.fillStyle = color; g.fillRect(12, 12, w - 24, h - 24); draw(128, 128, 1.45, '#e4dcc8'); };
    cell('fish', plate('#3c566b', fish)); cell('bone', plate('#6d4a34', bone)); cell('paw', plate('#3f6557', paw)); cell('ball', plate('#6a5637', (x, y, k) => ball(x, y, k, '#a65a3e')));
    // у каждого магазина своя картинка, чтобы их не путать
    const sign = (name, color, draw) => cell(name, plate(color, () => { g.fillStyle = g.strokeStyle = '#e4dcc8'; g.lineCap = g.lineJoin = 'round'; draw(); }));
    sign('bowl', '#7a4a2c', () => { g.beginPath(); g.moveTo(44, 132); g.lineTo(212, 132); g.lineTo(188, 194); g.lineTo(68, 194); g.fill(); g.fillStyle = '#c98a4a'; for (const [x, y] of [[84, 116], [114, 108], [144, 108], [172, 116], [100, 88], [130, 80], [158, 90]]) { g.beginPath(); g.arc(x, y, 17, 0, 7); g.fill(); } });
    sign('cross', '#2f7a66', () => { g.fillRect(102, 48, 52, 160); g.fillRect(48, 102, 160, 52); });
    sign('post', '#5d6b34', () => { g.fillRect(52, 190, 152, 22); g.fillRect(62, 44, 132, 22); g.fillStyle = '#c9a56a'; g.fillRect(108, 66, 40, 124); g.strokeStyle = '#7d6238'; g.lineWidth = 5; for (let y = 78; y < 190; y += 15) { g.beginPath(); g.moveTo(108, y + 6); g.lineTo(148, y - 4); g.stroke(); } });
    sign('bed', '#3f5288', () => { g.beginPath(); g.ellipse(128, 156, 92, 46, 0, 0, 7); g.fill(); g.fillStyle = '#3f5288'; g.beginPath(); g.ellipse(128, 142, 64, 25, 0, 0, 7); g.fill(); g.fillStyle = '#e4dcc8'; g.font = '700 58px system-ui, sans-serif'; g.fillText('z', 116, 92); g.font = '700 42px system-ui, sans-serif'; g.fillText('z', 158, 66); });
    sign('letter', '#8a5a2a', () => { g.fillRect(40, 70, 176, 118); g.strokeStyle = '#8a5a2a'; g.lineWidth = 9; g.beginPath(); g.moveTo(44, 76); g.lineTo(128, 142); g.lineTo(212, 76); g.stroke(); paw(128, 162, .42, '#8a5a2a'); });
    sign('claws', '#7a2f28', () => { for (const x of [62, 104, 146, 188]) { g.beginPath(); g.moveTo(x + 16, 46); g.quadraticCurveTo(x + 14, 130, x - 16, 212); g.quadraticCurveTo(x - 10, 120, x + 16, 46); g.lineWidth = 7; g.stroke(); g.fill(); } });
    cell('vent', (w, h) => { g.fillStyle = '#8d8f8f'; g.fillRect(0, 0, w, h); for (let y = 24; y < h - 20; y += 20) { g.fillStyle = '#3b3e40'; g.fillRect(20, y, w - 40, 10); } });
    const shop = goods => (w, h) => { g.fillStyle = '#3d3a36'; g.fillRect(0, 0, w, h); glass(14, 14, 236, h - 50); glass(262, 14, 236, h - 50); g.globalAlpha = .55; goods(w, h); g.globalAlpha = 1; g.fillStyle = '#55504a'; g.fillRect(0, h - 36, w, 36); };
    // в витринах то, что нужно зверям: миски, косточки, рыба, мячики
    cell('shop', shop(() => { for (const y of [112, 178]) { g.fillStyle = '#7d694e'; g.fillRect(16, y + 24, 232, 6); g.fillRect(264, y + 24, 232, 6); } for (let i = 0; i < 5; i++) { const c = ['#c9bfa6', '#b3a88e'][i % 2]; bone(46 + i * 43, 124, .38, c); fish(294 + i * 43, 124, .36, ['#8fa0a8', '#a08c78'][i % 2]); ball(44 + i * 43, 188, .4, ['#96503a', '#5b7480', '#8a7a3e'][i % 3]); g.fillStyle = ['#8b9296', '#7c5a48'][i % 2]; g.beginPath(); g.ellipse(292 + i * 43, 192, 17, 11, 0, 0, PI); g.fill(); g.fillRect(275 + i * 43, 187, 34, 6); } }));
    cell('shop2', shop(() => { for (const x of [66, 186, 316, 436]) { g.fillStyle = '#75614a'; g.beginPath(); g.ellipse(x, 194, 46, 13, 0, 0, 7); g.fill(); g.fillStyle = '#9aa0a2'; g.beginPath(); g.ellipse(x, 184, 20, 9, 0, 0, 7); g.fill(); g.fillStyle = '#6f4a34'; g.beginPath(); g.ellipse(x, 181, 14, 5, 0, 0, 7); g.fill(); } g.fillStyle = '#d6bd88'; for (const x of [90, 180, 340, 430]) { g.beginPath(); g.arc(x, 62, 13, 0, 7); g.fill(); } }));
    cell('gate', (w, h) => { // ворота: доски, крест-накрест рейки и лапа на каждой створке
      g.fillStyle = '#6a5442'; g.fillRect(0, 0, w, h); for (let q = 0; q < w; q += 32) { g.fillStyle = 'rgba(0,0,0,.3)'; g.fillRect(q, 0, 3, h); }
      for (const x of [0, 256]) { g.strokeStyle = '#a3947c'; g.lineWidth = 15; g.strokeRect(x + 12, 96, 232, 148); g.beginPath(); g.moveTo(x + 14, 98); g.lineTo(x + 242, 242); g.moveTo(x + 242, 98); g.lineTo(x + 14, 242); g.stroke(); g.fillStyle = '#a3947c'; g.beginPath(); g.arc(x + 128, 170, 46, 0, 7); g.fill(); paw(x + 128, 172, .82, 'rgba(48,34,24,.85)'); } g.fillStyle = 'rgba(0,0,0,.6)'; g.fillRect(253, 0, 6, h);
    });
    cell('clock', (w, h) => { g.fillStyle = '#4b463f'; g.fillRect(0, 0, w, h); g.fillStyle = '#e3ddcd'; g.beginPath(); g.arc(128, 128, 116, 0, 7); g.fill(); g.strokeStyle = '#2b2825'; g.lineCap = 'round'; for (let i = 0; i < 12; i++) { const a = i * PI / 6; g.lineWidth = i % 3 ? 5 : 10; g.beginPath(); g.moveTo(128 + cos(a) * 92, 128 + sin(a) * 92); g.lineTo(128 + cos(a) * 106, 128 + sin(a) * 106); g.stroke(); } g.lineWidth = 11; g.beginPath(); g.moveTo(128, 128); g.lineTo(178, 98); g.stroke(); g.lineWidth = 7; g.beginPath(); g.moveTo(128, 128); g.lineTo(122, 40); g.stroke(); paw(128, 176, .62, '#6b5a45'); });
    cell('board', (w, h) => { g.fillStyle = '#5d4a38'; g.fillRect(0, 0, w, h); g.fillStyle = '#93816a'; g.fillRect(14, 14, w - 28, h - 28); for (const [x, y, a, b, c] of [[30, 30, 80, 100, '#d9d4c6'], [130, 40, 90, 70, '#cbbf9f'], [40, 146, 70, 80, '#c9cdd0'], [134, 128, 84, 100, '#ddd8cb']]) { g.fillStyle = c; g.fillRect(x, y, a, b); g.fillStyle = 'rgba(40,40,40,.5)'; paw(x + a / 2, y + b / 2, .55, 'rgba(50,40,32,.7)'); } });
  });
  // вывески: по одной в строке
  const SIGNS = [['МОЙ ДОМ', '#8a6414'], ['ГОРЫ', '#2f5d46'], ['ФЕРМА', '#2f5d46'], ['ГОРОД', '#2f5d46'], ['ПРИВАЛ', '#6a4d30'], ['ПЕЩЕРА', '#6a4d30'], ['КОСТОЧКА', '#6d4a34'], ['РЫБНЫЙ ПИР', '#3c566b'], ['ПОЛНАЯ МИСКА', '#3d3f45'], ['МЯЧИКИ', '#6a5637'], ['ЛАПА ПОМОЩИ', '#3f6557'], ['СТАЛЬНАЯ ЛАПА', '#6b3f3a'], ['КОГТЕТОЧКИ', '#4f5f3c'], ['МЯГКИЙ БОК', '#44526e'], ['НЮХ-ПОЧТА', '#4a5a4c'], ['ПРИЧАЛ', '#3c566b'], ['СОВЕТ ЛАП', '#4a443c'], ['СКЛАД КОРМА', '#55524a'], ['ПОВОЗКИ', '#6b5236']], rows = SIGNS.length;
  const signC = canvas(512, rows * 64, (g) => SIGNS.forEach(([s, c], i) => { g.fillStyle = c; g.fillRect(0, i * 64, 512, 64); g.strokeStyle = 'rgba(235,228,212,.5)'; g.lineWidth = 3; g.strokeRect(6, i * 64 + 6, 500, 52); g.fillStyle = '#e8e2d2'; g.font = '700 40px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(s, 256, i * 64 + 34); }));

  const lam = (o) => new T.MeshLambertMaterial({ vertexColors: true, ...o });
  // вечером окна загораются. Синий цвет окна чуть меньше единицы — это тайная метка: «здесь включат свет», и чем он меньше, тем позже
  const LG = window.LIGHT(T), glowing = (o, code) => { const m = lam(o); m.onBeforeCompile = s => { s.uniforms.uNight = LG.night; s.uniforms.uLate = LG.late; s.fragmentShader = 'uniform float uNight, uLate;\n' + s.fragmentShader.replace('#include <emissivemap_fragment>', code); }; return m; };
  const MATS = {
    brick: lam({ map: tex(brickC) }), plaster: lam({ map: tex(plasterC) }), tile: lam({ map: tex(tileC) }), wood: lam({ map: tex(woodC) }), steel: lam({ map: tex(steelC) }), rope: lam({ map: tex(ropeC) }),
    glow: new T.MeshBasicMaterial({ vertexColors: true }), glass: lam({ transparent: true, opacity: .32, depthWrite: false }),
    plain: lam({}), cloth: lam({ side: T.DoubleSide }), face: glowing({ map: tex(faceC), polygonOffset: true, polygonOffsetFactor: -2 }, `float mark = (1. - vColor.b) * 10., bright = dot(texture2D(map, vMapUv).rgb, vec3(.3, .55, .15));
      if (mark > .05) totalEmissiveRadiance += vec3(1., .60, .27) * (.32 + 1.5 * bright) * (1. - smoothstep(.47, .6, bright)) * smoothstep(mark * .75, mark * .75 + .12, uNight) * (1. - .9 * uLate * step(.45, mark));`),
    sign: glowing({ map: tex(signC) }, 'totalEmissiveRadiance += texture2D(map, vMapUv).rgb * uNight * .55;'),
  };
  for (const k in MATS) MATS[k].name = k;
  const SCALE = { brick: .42, plaster: .22, tile: .36, wood: .7, steel: .5, rope: 1.5 }; // сколько раз рисунок повторяется на метре

  /* фигуры */
  const saved = {}, keep = (key, make) => saved[key] ??= make();
  const box = (w, h, d) => keep(`q${w.toFixed(2)},${h.toFixed(2)},${d.toFixed(2)}`, () => new T.BoxGeometry(w, h, d));
  // коробка с круглыми краями: углы сдвигаем на четверть окружности
  const rbox = (w, h, d, r = .12) => keep(`b${w},${h},${d},${r}`, () => {
    const line = s => { const a = s / 2; return [-a, r - a, a - r, a]; }, P = [], N = [], I = [], S = [line(w), line(h), line(d)], half = [w / 2 - r, h / 2 - r, d / 2 - r];
    for (let a = 0; a < 3; a++) for (const s of [-1, 1]) {
      const b = (a + 1) % 3, c = (a + 2) % 3, B = S[b], C = S[c], base = P.length / 3;
      for (const v of C) for (const u of B) { const p = [0, 0, 0]; p[a] = s * (half[a] + r); p[b] = u; p[c] = v; const k = p.map((x, i) => min(half[i], max(-half[i], x))), n = p.map((x, i) => x - k[i]), l = hypot(...n) || 1; for (let i = 0; i < 3; i++) { P.push(k[i] + n[i] / l * r); N.push(n[i] / l); } }
      for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) { const q = base + j * 4 + i, e = q + 4; s > 0 ? I.push(q, q + 1, e + 1, q, e + 1, e) : I.push(q, e + 1, q + 1, q, e, e + 1); }
    }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setIndex(I); return g;
  });
  const cyl = (r1, r2, h, n = 12) => keep(`c${r1},${r2},${h},${n}`, () => { const g = new T.CylinderGeometry(r1, r2, h, n); g.userData.uv = [max(1, Math.round(r2 * 5)), h]; return g; });
  const ball = (r, n = 12) => keep(`s${r},${n}`, () => { const g = new T.SphereGeometry(r, n, Math.round(n * .7)); g.userData.uv = [Math.round(r * 3), r * 3]; return g; });
  const ring = (r, t, n = 20, side = 5) => keep(`t${r},${t},${n},${side}`, () => new T.TorusGeometry(r, t, side, n));
  const lathe = (name, pts, n = 28) => keep('l' + name, () => { const g = new T.LatheGeometry(pts.map(([x, y]) => new T.Vector2(x, y)), n); g.userData.uv = [6, 4]; return g; });
  const tube = (pts, r, n = 10, side = 4) => { const g = new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p => new T.Vector3(...p))), n, r, side); return g; };
  const pipe = (r, h) => keep(`p${r},${h}`, () => new T.CylinderGeometry(r, r, h, 18, 1, true));
  const tri = (w, h) => keep(`v${w.toFixed(2)},${h.toFixed(2)}`, () => { const q = new T.Shape(); q.moveTo(-w / 2, 0); q.lineTo(w / 2, 0); q.lineTo(0, h); q.closePath(); return new T.ShapeGeometry(q); });
  // треугольник с квадратной дыркой посередине: стена чердака с кошачьим лазом
  const triHole = (w, h, y0, y1, half) => keep(`h${w.toFixed(2)},${h.toFixed(2)}`, () => { const q = new T.Shape(); q.moveTo(-w / 2, 0); q.lineTo(w / 2, 0); q.lineTo(0, h); q.closePath(); const o = new T.Path(); o.moveTo(-half, y0); o.lineTo(half, y0); o.lineTo(half, y1); o.lineTo(-half, y1); o.closePath(); q.holes.push(o); return new T.ShapeGeometry(q); });
  const circle = r => keep(`d${r}`, () => new T.CircleGeometry(r, 22));
  const arch = (w, h) => keep(`a${w.toFixed(2)},${h.toFixed(2)}`, () => { const q = new T.Shape(), r = w / 2; q.moveTo(-r, 0); q.lineTo(r, 0); q.lineTo(r, h - r * .8); q.absellipse(0, h - r * .8, r, r * .8, 0, PI, false); q.closePath(); const g = new T.ShapeGeometry(q, 10), P = g.attributes.position, U = g.attributes.uv; for (let i = 0; i < P.count; i++) U.setXY(i, P.getX(i) / w + .5, P.getY(i) / h); return g; });
  const cellOf = name => { const [i, j, k] = FACES[name]; return [i / 4 + .002, 1 - (j + 1) / ROWS + .0015, k / 4 - .004, 1 / ROWS - .003]; };
  const quad = keep('quad', () => new T.PlaneGeometry(1, 1));

  /* складываем детали в большие куски: одна фигура на квартал и материал. Так видеокарте гораздо легче */
  // Мелочи (лавочки, трубы, подоконники) лежат в отдельных кусках: далеко от кота их не видно, и мы их прячем.
  const CHUNK = 54, SEE = 105, doors = [], rooms = [], balls = [], places = {}, v = new T.Vector3(), n = new T.Vector3(), col = new T.Color(), nm = new T.Matrix3(), roofs = [], hidden = [], lights = []; let heap = {}, single = false, shade = 1, small = false, dice = 5; const lit = (part = .62) => { const a = (dice = dice * 16807 % 2147483647) / 2147483647, b = (dice = dice * 16807 % 2147483647) / 2147483647; return new T.Color(1, 1, a < part ? .985 - b * .085 : 1); }; // lit — будет ли окно гореть вечером
  function add(mat, g, m, color, { low = 0, ao = true, cell = null, at = null, size = null, span = 1.1 } = {}) {
    const key = single ? mat : mat + (small ? '.' : '|') + floor(m.elements[12] / CHUNK) + '|' + floor(m.elements[14] / CHUNK), H = heap[key] ??= { mat, small, P: [], N: [], U: [], C: [], I: [] }, base = H.P.length / 3, P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv, own = g.userData.uv, s = SCALE[mat] || 1;
    nm.getNormalMatrix(m); col.set(color);
    for (let i = 0; i < P.count; i++) {
      let lx = P.getX(i), ly = P.getY(i), lz = P.getZ(i); v.set(lx, ly, lz).applyMatrix4(m); n.fromBufferAttribute(N, i); const nx = abs(n.x), ny = abs(n.y), nz = abs(n.z); n.applyMatrix3(nm).normalize(); if (at) { lx = lx * size[0] + at[0]; ly = ly * size[1] + at[1]; lz = lz * size[2] + at[2]; } // at — место куска в стене: рисунок кирпича идёт через все куски без стыков
      H.P.push(v.x, v.y, v.z); H.N.push(n.x, n.y, n.z);
      if (cell) H.U.push(cell[0] + U.getX(i) * cell[2], cell[1] + U.getY(i) * cell[3]);
      else if (own && U) H.U.push(U.getX(i) * own[0] * s, U.getY(i) * own[1] * s);
      else nx > ny && nx > nz ? H.U.push(lz * s, ly * s) : ny > nz ? H.U.push(lx * s, lz * s) : H.U.push(lx * s, ly * s);
      const k = shade * (ao ? mix(.68, 1, min(1, max(0, (v.y - low) / span))) * (n.y < -.5 ? .6 : 1) : 1); H.C.push(col.r * k, col.g * k, col.b * k); // у земли и снизу темнее
    }
    const I = g.index ? i => g.index.getX(i) : i => i, total = g.index ? g.index.count : P.count; for (let i = 0; i < total; i++) H.I.push(base + I(i));
  }

  // место для постройки: всё внутри считаем от её середины. turn — четверти оборота, лицо постройки смотрит в плюс z
  function site(x, z, turn = 0, y = ground(x, z)) {
    const a = turn * PI / 2, root = new T.Matrix4().makeRotationY(a).setPosition(x, y, z), c = Math.round(cos(a)), s = Math.round(sin(a)), e = new T.Euler(), q = new T.Quaternion();
    const world = (lx, lz) => [x + lx * c + lz * s, z - lx * s + lz * c];
    const S = {
      x, y, z, turn, world,
      put(mat, g, color, [px, py, pz], { r = [0, 0, 0], s = 1, ao = true, cell, at, span } = {}) { const m = new T.Matrix4().compose(new T.Vector3(px, py, pz), q.setFromEuler(e.set(...r)), Array.isArray(s) ? new T.Vector3(...s) : new T.Vector3(s, s, s)); add(mat, g, m.premultiply(root), color, { low: y, ao, cell, at, span, size: Array.isArray(s) ? s : [s, s, s] }); return S; },
      box(mat, color, px, y0, pz, w, h, d, solid = false) { S.put(mat, box(w, h, d), color, [px, y0 + h / 2, pz]); return solid ? S.solid(px, y0, pz, w, h, d) : S; }, // y0 — где низ
      // невидимая коробка: по ней игра понимает, где стена и где можно стоять
      solid(px, y0, pz, w, h, d) { const [a, b] = world(px, pz), W = c ? w : d, D = c ? d : w; BOXES.push({ x0: a - W / 2, x1: a + W / 2, y0: y + y0, y1: y + y0 + h, z0: b - D / 2, z1: b + D / 2 }); return S; },
      // полка: снизу сквозь неё можно пролететь, а сверху на ней стоят. Так головой не стукнешься
      ledge(px, y0, pz, w, h, d) { S.solid(px, y0, pz, w, h, d); Object.assign(BOXES.at(-1), { thru: true, soft: true }); return S; },
      // наклонный пол: от точки xa на высоте ya до точки xb на высоте yb. Высоту в каждом месте считает main.js
      slant(xa, xb, ya, yb, pz, w) { const [a, b] = world(xa, pz), [p, q] = world(xb, pz), X = !!c, up = X ? p > a : q > b, h = [y + ya, y + yb]; BOXES.push({ x0: min(a, p) - (X ? 0 : w / 2), x1: max(a, p) + (X ? 0 : w / 2), z0: min(b, q) - (X ? w / 2 : 0), z1: max(b, q) + (X ? w / 2 : 0), y0: min(...h) - .2, y1: max(...h), ramp: [X, ...(up ? h : h.reverse())], soft: true, ice: true }); return S; },
      round(px, y0, pz, r, h, thru = false) { const [a, b] = world(px, pz); BOXES.push({ thru, soft: thru, x0: a - r, x1: a + r, y0: y + y0, y1: y + y0 + h, z0: b - r, z1: b + r, cx: a, cz: b, r }); return S; },
      face(name, px, py, pz, w, h, turnY = 0, color = '#ffffff') { return S.put('face', quad, color, [px + sin(turnY) * .015, py, pz + cos(turnY) * .015], { r: [0, turnY, 0], s: [w, h, 1], cell: cellOf(name), ao: false }); },
      // дверь с круглым верхом и круглое окно или лаз: картинка вырезана по форме, вокруг рамка
      arch(name, px, y0, pz, w, h, turnY = 0, frame = '#5a4a3a') { const f = [sin(turnY), cos(turnY)], r = [0, turnY, 0]; return S.put('plain', arch(w + .22, h + .11), frame, [px + f[0] * .025, y0, pz + f[1] * .025], { r }).put('face', arch(w, h), '#ffffff', [px + f[0] * .05, y0, pz + f[1] * .05], { r, cell: cellOf(name), ao: false }); },
      disc(name, px, py, pz, q, turnY = 0, frame = '#5a4a3a', color = '#ffffff') { const f = [sin(turnY), cos(turnY)], r = [0, turnY, 0]; return S.put('face', circle(q), color, [px + f[0] * .02, py, pz + f[1] * .02], { r, cell: cellOf(name), ao: false }).put('plain', ring(q, q * .13, 22, 5), frame, [px + f[0] * .02, py, pz + f[1] * .02], { r }); },
      sign(name, px, py, pz, w, turnY = 0, both = false) { const i = SIGNS.findIndex(q => q[0] === name), h = w / 8, f = [sin(turnY), cos(turnY)], cell = [0, 1 - (i + 1) / rows, 1, 1 / rows]; S.put('plain', box(w + .06, h + .06, .06), '#3b3833', [px, py, pz], { r: [0, turnY, 0] }); for (const k of both ? [0, PI] : [0]) S.put('sign', quad, '#ffffff', [px + f[0] * (k ? -.034 : .034), py, pz + f[1] * (k ? -.034 : .034)], { r: [0, turnY + k, 0], s: [w, h, 1], cell, ao: false }); return S; },
    };
    return S;
  }
  const scatter = (g, mat, list, shadow = true) => { // много одинаковых мелочей: [x, y, z, размер, поворот, цвет]
    const m = new T.InstancedMesh(g, mat, list.length), M = new T.Matrix4(), q = new T.Quaternion(), up = new T.Vector3(0, 1, 0);
    list.forEach(([x, y, z, s, a, c], i) => { m.setMatrixAt(i, M.compose(new T.Vector3(x, y, z), q.setFromAxisAngle(up, a), new T.Vector3(s, s, s))); m.setColorAt(i, col.set(c)); }); m.castShadow = shadow; m.receiveShadow = true; m.computeBoundingSphere(); scene.add(m); hidden.push({ m, c: m.boundingSphere.center, r: m.boundingSphere.radius, see: 190 }); return m;
  };
  function finish() {
    for (const k in heap) {
      const H = heap[k], g = new T.BufferGeometry(); for (const [n, a, s] of [['position', H.P, 3], ['normal', H.N, 3], ['uv', H.U, 2], ['color', H.C, 3]]) g.setAttribute(n, new T.Float32BufferAttribute(a, s)); g.setIndex(H.I); g.computeBoundingSphere();
      const m = new T.Mesh(g, MATS[H.mat]); m.castShadow = !['face', 'sign'].includes(H.mat); m.receiveShadow = true; scene.add(m); if (H.small) hidden.push({ m, c: g.boundingSphere.center, r: g.boundingSphere.radius, see: SEE }); delete heap[k];
    }
  }
  // собираем всё, что построит f, отдельно от города: так комнату можно потом убрать. k — насколько внутри темнее
  function capture(k, f) {
    const was = [heap, BOXES, single, shade], boxes = [], meshes = []; heap = {}; BOXES = boxes; single = true; shade = k; f(boxes); const got = heap; [heap, BOXES, single, shade] = was;
    for (const mat in got) { const H = got[mat], g = new T.BufferGeometry(); for (const [n, a, s] of [['position', H.P, 3], ['normal', H.N, 3], ['uv', H.U, 2], ['color', H.C, 3]]) g.setAttribute(n, new T.Float32BufferAttribute(a, s)); g.setIndex(H.I); const m = new T.Mesh(g, MATS[mat]); m.castShadow = !['face', 'sign', 'glow', 'glass'].includes(mat); m.receiveShadow = mat !== 'glow'; meshes.push(m); }
    return { boxes, meshes };
  }
  // далёкую мелочь прячем
  const update = (x, z) => { for (const h of hidden) h.m.visible = hypot(h.c.x - x, h.c.z - z) < h.see + h.r * .5; };
  return { soft: () => { BOXES.at(-1).soft = true; }, hop: () => { BOXES.at(-1).hop = true; }, site, scatter, finish, capture, update, roofs, lights, doors, rooms, balls, places, lit, cellOf, triHole, MATS, box, rbox, cyl, ball, ring, pipe, lathe, tube, tri, quad, rnd, aside, tiny: f => { const was = small; small = true; f(); small = was; } };
};

/* ---------- сами постройки ---------- */
window.makeHouses = (T, K) => {
  const { sin, cos, min, max, abs, hypot, atan, PI, floor } = Math, { box, rbox, cyl, ball, ring, lathe, tube, tri, rnd, tiny } = K;
  const pick = a => a[floor(rnd() * a.length)], FH = 2.4; // FH — высота этажа: звери ниже людей, поэтому и этажи низкие
  const BRICK = ['#8a5b4a', '#95664f', '#74504a', '#a08468', '#7f6a5c'], PLASTER = ['#b3a78f', '#a3a29a', '#b8a284', '#8d9690', '#bdb3a2', '#998c7c', '#a79a8c'], ROOF = ['#6e4c40', '#5c4a44', '#55585c', '#7a5444', '#4e4b48'], TRIM = '#c5beb0', DARK = '#3c3d3f', CONCRETE = '#98958e';
  const { run, shell, door } = window.makeShell(T, K), hashed = S => 1 + floor(abs(S.x * 91.7 + S.z * 37.3) * 13) % 99991; // hashed — у каждого дома своя мебель, но всегда одна и та же
  const PAPER = ['#c9b894', '#aebaa6', '#c4aa9c', '#a9b8bd', '#cdbd97', '#b9a9b4'], PLANK = ['#8d7458', '#7c6650', '#967c5e'], choose = (a, n) => a[n % a.length];
  const hole = (side, at, y, w, h) => ({ side, at, w, y0: y - h / 2, y1: y + h / 2 });
  const wall = () => rnd() < .55 ? ['plaster', pick(PLASTER)] : ['brick', pick(BRICK)];
  const glass = () => pick(['window', 'window', 'curtain', 'curtain', 'blind']);

  // окно с подоконником и перемычкой. turn: 0 — спереди, PI — сзади, ±PI/2 — сбоку
  function window_(S, x, y, z, turn = 0, w = 1.05, h = 1.25, kind = glass()) {
    S.face(kind, x, y, z, w, h, turn, K.lit()); const f = [sin(turn), cos(turn)], side = abs(f[0]) > .5;
    tiny(() => { for (const [q, t, o] of [[y - h / 2 - .05, .08, .09], [y + h / 2 + .06, .12, .05]]) S.put('plain', side ? box(o * 2, t, w + .22) : box(w + .22, t, o * 2), TRIM, [x + f[0] * o * .5, q, z + f[1] * o * .5]); });
  }
  const round_ = (S, x, y, z, turn = 0, r = .48) => S.disc('round', x, y, z, r, turn, TRIM, K.lit());
  // полка на стене с ковриком и подпоркой: по таким полкам ходят коты
  function shelf(S, x, y, z, w = 1, d = 1.2, out = [1, 0]) { S.box('wood', '#77624c', x, y - .1, z, w, .08, d).box('plaster', pick(['#7f766a', '#8a7462', '#6f7a72']), x, y - .02, z, w - .1, .03, d - .1).ledge(x, y - .1, z, w, .11, d); tiny(() => S.put('wood', out[0] ? box(.07, .07, .9) : box(.07, .07, .9), '#5f4f3e', [x - out[0] * .12, y - .4, z - out[1] * .12], { r: out[0] ? [0, PI / 2, 0, 'YXZ'].map((v, i) => i === 0 ? out[0] * -.8 : v) : [out[1] * -.8, 0, 0] })); }
  // горка для собак: пологий настил
  function ramp(S, x0, x1, y0, y1, z, w) { const len = abs(x1 - x0), a = Math.atan2(y1 - y0, x1 - x0); S.put('wood', box(hypot(len, y1 - y0) + .05, .1, w), '#80705c', [(x0 + x1) / 2, (y0 + y1) / 2 - .05, z], { r: [0, 0, x1 > x0 ? a : a - PI] }); S.slant(x0, x1, y0, y1, z, w); }
  const cushion = (S, x, y, z) => S.put('plaster', ring(.5, .14, 18, 6), pick(['#8a7462', '#6f7a72', '#7a6a78', '#85765a']), [x, y + .12, z], { r: [PI / 2, 0, 0] }).put('plaster', cyl(.5, .5, .1, 16), '#a89c86', [x, y + .07, z]).round(x, y, z, .62, .16);

  // двускатная крыша: конёк идёт вдоль оси x
  // hollow — внутри чердак: крыша пустая, а hatch — с какой стороны в неё ведёт лаз (0 — лаза нет)
  function gable(S, w, d, y, color, [mat, tone], k = .62, hollow = false, hatch = 0) {
    const half = d / 2 + .42, rise = half * k, len = hypot(half, rise), a = atan(k), drop = .42 * k - .05; // drop — опускаем крышу, чтобы под ней не было щели
    for (const s of [-1, 1]) S.put('tile', box(w + .8, .13, len + .06), color, [0, y + rise / 2 - drop, s * half / 2], { r: [s * a, 0, 0] }).put(mat, hollow && s === hatch ? K.triHole(d, d / 2 * k, .12, 1.12, .5) : tri(d, d / 2 * k), tone, [s * w / 2, y, 0], { r: [0, s * PI / 2, 0] });
    S.put('plain', box(w + .84, .1, .24), color, [0, y + rise + .06 - drop, 0]);
    if (hollow) { // тонкие стенки крыши вместо сплошных
      const st = rise / 5; for (let i = 0; i < 5; i++) { const D = d * (1 - i / 5) + .3, I = i < 4 ? d * (1 - (i + 1) / 5) + .1 : 0, lo = y - .15 - drop + i * st; if (!I) S.solid(0, lo, 0, w + .7, st + .1, D); else for (const s of [-1, 1]) S.solid(0, lo, s * (D + I) / 4, w + .7, st + .1, (D - I) / 2); }
      for (const s of [-1, 1]) if (s !== hatch) S.solid(s * (w / 2 - .1), y, 0, .2, d / 2 * k, d - 1); else { for (const q of [-1, 1]) S.solid(s * (w / 2 - .1), y, q * (d / 4 + .1), .2, d / 2 * k - .3, d / 2 - .8); S.solid(s * (w / 2 - .1), y + 1.1, 0, .2, .6, 1).solid(s * (w / 2 - .1), y - .1, 0, .2, .2, 1); }
    } else for (let i = 0; i < 5; i++) S.solid(0, y - .15 - drop + i * rise / 5, 0, w + .7, rise / 5 + .1, d * (1 - i / 5) + .3);
    return rise;
  }
  const flat = (S, w, d, y, color) => { // плоская крыша с бортиком
    S.box('plain', '#6f6d69', 0, y - .1, 0, w - .1, .12, d - .1); for (const s of [-1, 1]) S.box('plain', color, 0, y, s * (d / 2 - .09), w + .12, .42, .3).solid(0, y, s * (d / 2 - .09), w, .42, .2).box('plain', color, s * (w / 2 - .09), y, 0, .3, .42, d + .12).solid(s * (w / 2 - .09), y, 0, .2, .42, d);
  };
  const roofStuff = (S, w, d, y) => tiny(() => { // трубы и ящики вентиляции на плоской крыше
    S.box('steel', '#8f9290', -w * .22, y, -d * .15, 1.3, .8, 1, true).face('vent', -w * .22, y + .4, -d * .15 + .5, 1, .6); S.put('steel', cyl(.16, .16, 1), '#85888a', [w * .1, y + .5, -d * .25]).put('steel', cyl(.24, .24, .12), '#6f7274', [w * .1, y + 1.05, -d * .25]).round(w * .1, y, -d * .25, .18, 1);
    if (rnd() < .6) S.put('plain', cyl(.02, .025, 1.9, 5), DARK, [w * .28, y + .95, d * .1]).put('plain', box(.9, .02, .02), DARK, [w * .28, y + 1.7, d * .1]).put('plain', box(.6, .02, .02), DARK, [w * .28, y + 1.45, d * .1]);
  });
  const steps = (S, x, z, w = 1.9) => S.box('plain', CONCRETE, x, 0, z + .43, w, .13, .79).solid(x, 0, z + .3, w, .13, 1.05);

  const HOUSES = {
    // дом на две семьи: внизу собаки, под крышей коты. К кошачьему лазу ведут полки на боковой стене
    cottage(S, floors = 1) {
      const w = 7.4 + rnd() * 1.4, d = 6.2, h = floors * FH + .35, W = rnd() < .2 ? ['wood', pick(['#8a7a64', '#7c7468', '#a09684'])] : wall(), roof = pick(ROOF), side = rnd() < .5 ? -1 : 1;
      const y = .35 + 1.2, e = -side, holes = []; const rise = gable(S, w, d, h, roof, W, .62, true, floors > 1 ? 0 : e);
      const dx = side * w * .2; door(S, holes, { side: 'f', at: dx, y: .13, w: 1.5, h: 1.6, look: pick(['door', 'door2']), D: d }); steps(S, dx, d / 2, 2.1);
      tiny(() => { S.put('tile', box(2.2, .08, 1), roof, [dx, 2.12, d / 2 + .42], { r: [.32, 0, 0] }).put('plain', cyl(.045, .045, h - .2, 7), '#8f918f', [-side * (w / 2 - .1), h / 2, d / 2 + .06]); S.put('steel', cyl(.24, .18, .14, 14), '#8d9294', [dx + side * 1.35, .07, d / 2 + .5]); });
      for (let f = 0; f < floors; f++) { const q = y + f * FH; if (f) { for (const x of [-side * w * .24, dx]) { round_(S, x, q, d / 2); holes.push(hole('f', x, q, .66, .66)); } } else { window_(S, -side * w * .24, q - .1, d / 2, 0, 1.7, 1); holes.push(hole('f', -side * w * .24, q - .1, 1.6, .9)); } window_(S, side * w / 2, q, -d * .18, side * PI / 2, 1.3, 1); holes.push(hole(side > 0 ? 'r' : 'l', -d * .18, q, 1.2, .9)); for (const s of f ? [-1, 1] : [side]) { f ? round_(S, s * w * .25, q, -d / 2, PI) : window_(S, s * w * .25, q, -d / 2, PI, 1.3, 1); holes.push(f ? hole('b', s * w * .25, q, .66, .66) : hole('b', s * w * .25, q, 1.2, .9)); } }
      // полки для котов идут лесенкой в одну сторону, чтобы не стукаться головой о верхнюю. Последняя — у круглого лаза
      const x = e * (w / 2 + .5), top = floors > 1 ? 3.9 : h + .1, zs = floors > 1 ? [1.7, 0, -1.7] : [1.05, 0], n = zs.length; zs.forEach((z, i) => shelf(S, x, top * (i + 1) / n, z, 1, floors > 1 ? 1.5 : i ? 1.4 : 1.8, [e, 0])); door(S, holes, { side: e > 0 ? 'r' : 'l', at: zs[n - 1], y: top, w: 1, h: 1, look: 'hatch', D: w, round: true });
      shell(S, { w, d, h, mat: W[0], tone: W[1], base: .35, baseTone: '#7f7b74', floors, FH, holes: floors > 1 ? holes : holes.filter(q => q.y0 < h) });
      { const k = hashed(S), iw = w / 2 - .2, id = d / 2 - .2, up = floors > 1 ? FH + .13 : h, [g0, g1] = floors > 1 ? [-id + .02, -1.35] : [-1.25, .25], gap = side > 0 ? [iw - 1.25, iw - .02, g0, g1] : [-iw + .02, -iw + 1.25, g0, g1]; // под крышей лаз ближе к середине: там выше потолок
         S.w = w; if (floors > 1) S.box('plaster', '#b8b0a0', 0, h - .1, 0, w - .4, .1, d - .4, true);
        K.rooms.push({ S, kind: 'home', name: 'Домик собаки', y: .13, top: up - .12, w: iw, d: id, flip: side, holes, seed: k, tone: choose(PAPER, k), floor: choose(PLANK, k), lamps: [[.1, .7]], step: [side * (iw - .55), floors > 1 ? -2.2 : -.5, .13 + (up - .13) * .5] });
        K.rooms.push({ S, kind: 'den', name: floors > 1 ? 'Комната кота' : 'Чердак кота', attic: floors < 2, hatch: e, rise: d / 2 * .62, y: up, top: floors > 1 ? h - .1 : h + 1.9, w: iw, d: id, flip: side, holes, seed: k + 7, tone: choose(PAPER, k + 2), floor: choose(PLANK, k + 1), lamps: [[-.2, .1]], gap, sill: floors > 1 ? [e * (iw - .4), -1.7, top] : null }); }
      S.shelves = [x, e, n, top, zs];
      S.box('brick', '#7a5548', -side * w * .26, h, -d * .16, .65, rise + .75, .65, true).box('plain', DARK, -side * w * .26, h + rise + .75, -d * .16, .78, .1, .78);
      return [w, d];
    },
    // многоэтажка. Сзади горки для собак до самой крыши, сбоку полки для котов
    flats(S, floors = 3) {
      const w = 12.4, d = 7.6, h = floors * FH + .5, W = wall(), side = rnd() < .5 ? -1 : 1, band = W[0] === 'brick' ? '#a89a86' : '#8a857b';
      const holes = []; flat(S, w, d, h, band); S.solid(0, h - .15, 0, w, .15, d); roofStuff(S, w, d, h); for (const [a, b] of [[.6, 1.6], [3, 2], [4.6, -1]]) tiny(() => cushion(S, a, h, b));
      door(S, holes, { side: 'f', at: 0, y: .13, w: 2, h: 1.85, look: 'entry', D: d }); S.box('plain', CONCRETE, 0, 2.15, d / 2 + .5, 2.6, .12, 1.1, true); steps(S, 0, d / 2, 2.6);
      for (let f = 0; f < floors; f++) {
        const y = 1.7 + f * FH, high = f === floors - 1, e = f % 2 ? 1 : -1; for (const x of [-4.7, -2.45, 0, 2.45, 4.7]) { const H = s => high ? hole(s, x, y, .72, .72) : hole(s, x, y - .05, 1.3, .9); if (x || f) { high ? round_(S, x, y, d / 2, 0, .52) : window_(S, x, y - .05, d / 2, 0, 1.4, 1); holes.push(H('f')); } if (!f || x !== e * 4.7) { high ? round_(S, x, y, -d / 2, PI, .52) : window_(S, x, y - .05, -d / 2, PI, 1.4, 1); holes.push(H('b')); } }
        for (const z of [-1.9, 1.9]) { window_(S, -side * w / 2, y, z, -side * PI / 2, 1.3, 1); holes.push(hole(side > 0 ? 'l' : 'r', z, y, 1.2, .9)); }
        if (f) { door(S, holes, { side: 'b', at: e * 5.25, y: f * FH, w: 1.2, h: 1.5, look: 'door2', D: d }); tiny(() => { run(S, w + .1, d + .1, holes, { y0: .35 + f * FH, y1: .45 + f * FH, t: .06, mat: 'plain', tone: band }); for (const x of [-3.58, 3.58]) if ((f + (x > 0)) % 2) { const b = y - .75; S.box('wood', '#80705c', x, b - .12, d / 2 + .5, 2.9, .12, 1).solid(x, b - .12, d / 2 + .5, 2.9, .12, 1); for (const q of [.12, .34]) S.box('wood', '#6d5c49', x, b + q, d / 2 + .97, 2.9, .07, .05); S.solid(x, b, d / 2 + .97, 2.9, .42, .06); cushion(S, x + .7, b, d / 2 + .42); } }); }
        // горка на следующий этаж: дорожек две, чтобы верхняя не мешала ходить по нижней
        const lane = -(d / 2 + (f % 2 ? 2.05 : .72)), dir = f % 2 ? -1 : 1, y0 = f * FH, y1 = y0 + FH; ramp(S, -dir * 5, dir * 5, y0, y1, lane, 1.25); S.box('wood', '#80705c', dir * 5.6, y1 - .1, -(d / 2 + 1.38), 1.24, .1, 2.65, true);
        tiny(() => { for (const q of [.25, .5]) S.put('wood', box(hypot(10, FH), .06, .05), '#6d5c49', [0, (y0 + y1) / 2 + q, lane - .62], { r: [0, 0, dir * Math.atan(FH / 10)] }); for (const a of [-5, 0, 5]) { const k = FH * (.5 + dir * a / 10) + .52, from = f > 1 ? y0 - 2 * FH + k : 0; S.box('wood', '#5f4f3e', a, from, lane - .62, .1, y0 + k - from, .1); } for (const z of [.15, 2.62]) { const k = z > 1 ? .5 : -.05, from = f > 1 ? y1 - 2 * FH + k : 0; S.box('wood', '#5f4f3e', dir * 6.15, from, -(d / 2 + z), .1, y1 + k - from, .1); } /* столбик начинается там, где кончился нижний, а не внутри него */ });
      }
      shell(S, { w, d, h, mat: W[0], tone: W[1], base: .5, baseTone: '#77736c', floors, FH, holes });
      for (let f = 0; f < floors; f++) { const k = hashed(S) + f * 31; K.rooms.push({ S, kind: f ? 'flat' : 'hall', name: f ? 'Квартира' : 'Подъезд', y: f ? f * FH : .13, top: f === floors - 1 ? h - .15 : (f + 1) * FH - .12, w: w / 2 - .2, d: d / 2 - .2, flip: f ? (f % 2 ? 1 : -1) : 1, holes, seed: k, tone: choose(PAPER, k), floor: choose(PLANK, k), lamps: f ? [[3.4, .2], [-2.6, .1]] : [[-2.6, .3], [2.6, .3]] }); }
      const last = floors % 2 ? 1 : -1; S.box('wood', '#77624c', last * 5.6, floors * FH, -(d / 2 + .3), 1.2, .5, .56, true); // приступка у края крыши
      const x = side * (w / 2 + .72), n = Math.ceil((h + .42) / 1.45), up = (h + .42) / n; for (let i = 1; i <= n - 1; i++) { const z = i % 2 ? 1.1 : -1.1, y = i * up; shelf(S, x, y, z, 1.4, 2.1, [side, 0]); if (i % 3 === 1) tiny(() => S.put('rope', cyl(.09, .09, 1, 8), '#9a8560', [x + side * .45, y + .5, z + (i % 2 ? .8 : -.8)])); }
      S.ladder = [x, side, n, up]; S.ramps = floors;
      return [w + 1.6, d + 5];
    },
    // магазин с витриной, навесом и вывеской
    shop(S, [name, mark, view] = ['КОСТОЧКА', 'bone', 'shop'], floors = 2) {
      const w = 8, d = 6.8, h = floors * FH + .5, W = wall(), cloth = pick(['#6f5148', '#4f5f57', '#5c5f6b', '#85765a']);
      const holes = [hole('f', -1.15, 1.2, 4.4, 1.5), hole('r', -1, 1.7, 1.4, .9)]; flat(S, w, d, h, '#8d8577'); S.solid(0, h - .15, 0, w, .15, d); roofStuff(S, w, d, h);
      door(S, holes, { side: 'f', at: 2.65, y: .13, w: 1.6, h: 1.8, look: 'entry', D: d }); door(S, holes, { side: 'b', at: -1.6, y: .1, w: 1.3, h: 1.5, look: 'door2', D: d }); run(S, w - .3, d + .12, holes, { y0: .1, y1: 2.45, t: .06, only: 'f', mat: 'plain', tone: '#4a4641' }); S.face(view, -1.15, 1.2, d / 2 + .05, 4.6, 1.75, 0, K.lit(1)).sign(name, 0, 2.72, d / 2 + .06, 4.2); steps(S, 2.65, d / 2, 2.1);
      for (const s of [-1, 1]) S.face(mark, w / 2 - .25 + s * .035, 3.5, d / 2 + .62, .85, .85, s * PI / 2); S.box('plain', DARK, w / 2 - .25, 3.04, d / 2 + .62, .05, .92, .92).box('plain', DARK, w / 2 - .25, 3.98, d / 2 + .5, .05, .05, 1.1); if (floors === 1) S.box('plain', DARK, w / 2 - .25, 2.6, d / 2 + .06, .06, 1.4, .06); // вывеска-картинка: её поймёт и тот, кто не умеет читать
      S.put('cloth', box(4.9, .04, 1.25), cloth, [-1.15, 2.2, d / 2 + .62], { r: [.4, 0, 0] }); tiny(() => { for (let i = 0; i < 5; i++) S.put('cloth', box(.49, .064, 1.27), '#b7ad99', [-3.1 + i * .98, 2.2, d / 2 + .62], { r: [.4, 0, 0] }); });
      if (floors > 1) for (const x of [-2.7, 0, 2.5]) { round_(S, x, 4.1, d / 2, 0, .52); holes.push(hole('f', x, 4.1, .72, .72)); } window_(S, w / 2, 1.7, -1, PI / 2, 1.5, 1, 'old'); S.box('plain', CONCRETE, -1.6, 0, -d / 2 - .43, 1.7, .1, .74).solid(-1.6, 0, -d / 2 - .4, 1.7, .1, .8); for (const x of [1, 2.8]) { window_(S, x, 1.7, -d / 2, PI, 1.2, 1); holes.push(hole('b', x, 1.7, 1.1, .9)); }
      shell(S, { w, d, h, mat: W[0], tone: W[1], base: .4, baseTone: '#77736c', floors, FH, holes });
      { const k = hashed(S), iw = w / 2 - .2, id = d / 2 - .2, up = FH + .13, two = floors > 1; K.rooms.push({ S, kind: 'shop', shop: name, name: '«' + name[0] + name.slice(1).toLowerCase() + '»', y: .13, top: two ? up - .12 : h - .15, w: iw, d: id, holes, seed: k, tone: choose(PAPER, k), floor: choose(PLANK, k), lamps: [[-1.6, .3], [1.8, .6]], step: two ? [iw - .55, -2.55, 1.33] : null });
        if (two) K.rooms.push({ S, kind: 'den', name: 'Комната хозяина', y: up, top: h - .15, w: iw, d: id, holes, seed: k + 7, tone: choose(PAPER, k + 2), floor: choose(PLANK, k + 1), lamps: [[-.2, .1]], gap: [iw - 1.25, iw - .02, -id + .02, -1.7] }); }
      { const top = h + .42, n = Math.ceil(top / 1.45); for (let i = 1; i < n; i++) shelf(S, -w / 2 - .5, top * i / n, i % 2 ? -1.9 : -.35, 1, 1.5, [-1, 0]); } tiny(() => { cushion(S, 1.6, h, 1.4); cushion(S, 2.9, h, .2); });
      tiny(() => { S.box('wood', '#8a7354', -w / 2 - .55, 0, 1.6, .8, .6, .8, true).box('wood', '#7c684c', -w / 2 - .55, .6, 1.65, .7, .5, .7, true).box('wood', '#8f7a5c', -w / 2 - .6, 0, .6, .8, .55, .8, true); });
      return [w, d];
    },
    // склад или гараж из рифлёного железа
    depot(S) {
      const w = 9, d = 7, h = 3.4, c = pick(['#7f8683', '#8a7f70', '#6d7880']), holes = [hole('l', 0, 2.2, 1.5, .8), hole('r', 0, 2.2, 1.5, .8)]; gable(S, w, d, h, '#62605c', ['steel', c], .3);
      door(S, holes, { side: 'f', at: -1.2, y: .13, w: 3.2, h: 2.5, look: 'gate', D: d }); door(S, holes, { side: 'f', at: 2.9, y: .13, w: 1.5, h: 1.6, look: 'door', D: d }); steps(S, -1.2, d / 2, 3.6); steps(S, 2.9, d / 2, 2); shell(S, { w, d, h, mat: 'steel', tone: c, base: .3, baseTone: '#77736c', floors: 1, FH, holes });
      S.sign('СКЛАД КОРМА', -1.2, 2.99, d / 2 + .03, 3); for (const s of [-1, 1]) window_(S, s * w / 2, 2.2, 0, s * PI / 2, 1.6, .9, 'old'); tiny(() => { for (const [x, z] of [[-4.1, 4.2], [-3.6, 4.7], [4.3, 4.15]]) S.put('steel', cyl(.3, .3, .85, 14), pick(['#5b6b74', '#7a5143', '#66705a']), [x, .43, z]).round(x, 0, z, .3, .85); });
      K.rooms.push({ S, kind: 'store', name: 'Склад корма', y: .13, top: 3.1, w: w / 2 - .2, d: d / 2 - .2, holes, seed: hashed(S), mat: 'steel', tone: '#8b8f8c', floor: '#8a8378', lamps: [[-2, 0], [2.4, 0]] });
      return [w, d];
    },
  };

  const PROPS = {
    lamp(S, side = 1) { S.put('plain', cyl(.05, .08, 3.7, 8), DARK, [0, 1.85, 0]).put('plain', box(1, .06, .06), DARK, [side * .45, 3.66, 0]).put('plain', box(.5, .1, .2), '#55585a', [side * .85, 3.62, 0]).put('plain', box(.42, .03, .15), '#d9d6c6', [side * .85, 3.56, 0], { ao: false }).round(0, 0, 0, .1, 3.6); const [a, b] = S.world(side * .85, 0); K.lights.push({ x: a, y: S.y + 3.5, z: b, floor: S.y, color: '#ffbe78', power: 34, far: 13 }); },
    // уличная лежанка: на ней отдыхают и коты, и собаки
    bench(S) { S.box('wood', '#6f5a45', 0, .08, 0, 1.7, .16, .95); for (const x of [-.7, .7]) for (const z of [-.35, .35]) S.box('wood', '#5a4a3a', x, 0, z, .12, .1, .12); S.box('plaster', pick(['#7d7264', '#6c766f', '#7f6a5c']), 0, .24, .04, 1.55, .08, .8).box('wood', '#6f5a45', 0, .19, -.455, 1.62, .31, .07); for (const x of [-.82, .82]) S.box('wood', '#6f5a45', x, .2, .01, .08, .18, .97); S.solid(0, 0, 0, 1.7, .32, .95); },
    // поилка: высокая миска для собак, низкая для котов
    bowls(S) { S.box('plain', '#8b877f', -.3, 0, 0, .55, .38, .55, true).box('plain', '#8b877f', .3, 0, 0, .5, .16, .5, true); for (const [x, y] of [[-.3, .38], [.3, .16]]) S.put('steel', cyl(.22, .17, .1, 14), '#9a9fa1', [x, y + .05, 0]).put('plain', cyl(.18, .18, .02, 14), '#4c6468', [x, y + .096, 0]); },
    // столбик, о который точат когти
    scratch(S) { S.box('plain', '#7f7b74', 0, 0, 0, .6, .1, .6).put('rope', cyl(.13, .13, 1.15, 10), '#a08a62', [0, .65, 0]).put('plain', cyl(.17, .17, .07, 12), DARK, [0, 1.25, 0]).round(0, 0, 0, .16, 1.28); },
    bin(S) { S.put('steel', cyl(.2, .17, .6, 12), '#59625c', [0, .32, 0]).put('plain', cyl(.21, .21, .05, 12), DARK, [0, .62, 0]).round(0, 0, 0, .2, .65); },
    hydrant(S) { S.put('plain', cyl(.12, .14, .5, 10), '#8f3f36', [0, .25, 0]).put('plain', ball(.13, 10), '#8f3f36', [0, .5, 0]).put('plain', cyl(.06, .06, .36, 8), '#7a352d', [0, .34, 0], { r: [0, 0, PI / 2] }).round(0, 0, 0, .15, .62); },
    pot(S) { S.box('plain', '#8b877f', 0, 0, 0, 1.3, .42, .5, true); for (let i = 0; i < 7; i++) S.put('plain', ball(.17, 7), i % 3 ? '#4d5f38' : '#5f6f45', [-.5 + i * .165, .5 + i % 2 * .05, i % 2 * .12 - .05]); },
    hay(S) { S.put('rope', cyl(.75, .75, 1.3, 18), '#b09a5c', [0, .74, 0], { r: [0, 0, PI / 2] }).solid(0, 0, 0, 1.3, 1.4, 1.15); },
    // будка для собаки и когтеточка для кота: во дворах живут и те и другие
    kennel(S) { S.box('wood', '#86705a', 0, .06, 0, 1.2, .8, 1.3).solid(0, 0, 0, 1.2, 1, 1.3).put('plain', box(.5, .56, .02), '#17130f', [0, .36, .655], { ao: false }); for (const s of [-1, 1]) S.put('wood', box(.86, .05, 1.5), '#5b4a40', [s * .33, 1.04, 0], { r: [0, 0, -s * .62] }).put('wood', tri(1.2, .42), '#86705a', [0, .86, s * .65], { r: [0, s > 0 ? 0 : PI, 0] }); S.put('steel', cyl(.17, .14, .1, 12), '#8d9294', [.8, .05, .9]); },
    post(S) { S.box('plaster', '#8c8173', 0, 0, 0, 1, .12, .8, true).put('rope', cyl(.1, .1, 1.2, 10), '#a58c62', [-.15, .7, 0]).box('plaster', '#8c8173', -.15, 1.25, 0, .7, .1, .55).solid(-.15, 1.25, 0, .7, .1, .55).round(-.15, 0, 0, .12, 1.25); },
    // яма с песком: собаки любят копать
    dig(S) { for (const s of [-1, 1]) S.box('wood', '#6d5c49', 0, 0, s * .95, 2.2, .2, .12).box('wood', '#6d5c49', s * 1.05, 0, 0, .12, .2, 1.78); S.put('plain', ball(1, 14), '#8f7d5e', [0, -.02, 0], { s: [.98, .16, .88] }).put('plain', ball(.3, 9), '#867455', [.4, .1, -.3], { s: [1.2, .6, 1] }).put('plain', ball(.13, 10), '#96503a', [-.4, .22, .3]).solid(0, 0, 0, 2.2, .13, 2); },
    // труба, чтобы бегать насквозь
    tunnel(S) { S.put('cloth', K.pipe(.62, 2.4), '#5f6f78', [0, .55, 0], { r: [0, 0, PI / 2] }); for (const x of [-1.2, -.6, 0, .6, 1.2]) S.put('plain', ring(.62, .035, 18, 4), '#8a8375', [x, .55, 0], { r: [0, PI / 2, 0] });
      for (const s of [-1, 1]) { S.solid(0, 0, s * .62, 2.5, 1, .12); K.soft(); S.solid(0, .8, s * .46, 2.5, .3, .2); K.soft(); } S.solid(0, 1.1, 0, 2.5, .1, .8); K.soft(); }, // стенки и крыша: внутрь только с концов
    logs(S) { for (let j = 0; j < 3; j++) for (let i = 0; i < 6 - j; i++) S.put('wood', cyl(.11, .11, .9, 7), (i + j) % 2 ? '#7a6149' : '#8d7458', [-.56 + i * .225 + j * .11, .11 + j * .19, 0], { r: [PI / 2, 0, 0] }); S.solid(0, 0, 0, 1.4, .56, .9); },
    ball(S) { K.balls.push([S.x, S.y, S.z, pick(['#96503a', '#5b7480', '#8a7a3e'])]); }, // мячи катаются, см. play.js
  };
  return { run, shell, door, steps, hole, hashed, HOUSES, PROPS, pick, FH, TRIM, DARK, CONCRETE, gable, window_, wall };
};

/* ---------- расставляем всё по острову ---------- */
// Вернёт функцию, которую игра вызывает каждый кадр: она крутит мельницу. Вода в фонтане — в play.js.
window.buildTown = (T, K, { PLAZA, CROSS, STREETS, FIELDS, POND, ROADS, CITY_Y, ground, coast, rnd, blocked, house }) => {
  const { sin, cos, min, max, abs, hypot, PI, floor } = Math, { site, box, cyl, ball, lathe, tube, tri, tiny } = K, { run, shell, door, steps, hole, hashed, HOUSES, PROPS, pick, DARK, CONCRETE, gable, window_ } = window.makeHouses(T, K);
  const moving = []; let lift = 0; // lift — на сколько поднять дом, если земля под ним неровная
  const prop = (kind, x, z, turn = 0, ...a) => tiny(() => { PROPS[kind](site(x, z, turn), ...a); blocked.push([x, z, 1]); });
  const build = (kind, x, z, turn, ...a) => { const S = site(x, z, turn, ground(x, z) + lift), [w, d] = HOUSES[kind](S, ...a), W = (turn % 2 ? d : w) / 2, D = (turn % 2 ? w : d) / 2; K.roofs.push([x, z, W, D, kind, turn, S.ladder, S.ramps, S.shelves]); blocked.push([x, z, hypot(W, D) + .6]); house(x - W - .2, z - D - .2, x + W + .2, z + D + .2); return S; };
  // забор: столбики и две перекладины, через него можно перепрыгнуть
  const posts = new Set(), fence = (x, z, len, along, color = '#7b6c59') => tiny(() => { const S = site(x, z); for (const y of [.3, .62]) S.put('wood', along ? box(.05, .1, len) : box(len, .1, .05), color, [0, y, 0]); S.solid(0, 0, 0, along ? .1 : len, .74, along ? len : .1); const n = Math.ceil(len / 2.2); for (let i = 0; i <= n; i++) { const k = (i / n - .5) * len, spot = `${Math.round((along ? x : x + k) * 5)},${Math.round((along ? z + k : z) * 5)}`; if (posts.has(spot)) continue; posts.add(spot); S.box('wood', color, along ? 0 : k, -.1, along ? k : 0, .11, .9, .11); } });

  /* ---------- город: в середине многоэтажки и магазины, по краям частные дома с дворами ---------- */
  // название, картинка на вывеске и витрина
  const SHOPS = [['КОСТОЧКА', 'bone', 'shop'], ['РЫБНЫЙ ПИР', 'fish', 'shop'], ['ПОЛНАЯ МИСКА', 'bowl', 'shop2'], ['МЯЧИКИ', 'ball', 'shop'], ['ЛАПА ПОМОЩИ', 'cross', 'shop2'], ['СТАЛЬНАЯ ЛАПА', 'claws', 'shop'], ['КОГТЕТОЧКИ', 'post', 'shop'], ['МЯГКИЙ БОК', 'bed', 'shop2'], ['НЮХ-ПОЧТА', 'letter', 'shop2']]; let lot = 0;
  // каждый магазин стоит в городе только один раз. Здесь написано где: место по x и по z
  const SHOP_AT = { 'КОСТОЧКА': [-31, 51], 'ПОЛНАЯ МИСКА': [31, 51], 'КОГТЕТОЧКИ': [75, 73], 'МЯГКИЙ БОК': [119, 73], 'НЮХ-ПОЧТА': [-13, 89], 'МЯЧИКИ': [-57, 111], 'РЫБНЫЙ ПИР': [31, 149], 'ЛАПА ПОМОЩИ': [-31, 165], 'СТАЛЬНАЯ ЛАПА': [57, 187] };
  const shopAt = (x, z) => SHOPS.find(([name]) => hypot(SHOP_AT[name][0] - x, SHOP_AT[name][1] - z) < 2);
  // дом игрока: самый просторный двухэтажный домик недалеко от площади. Другие жители в него не заходят (own)
  const chooseOwn = () => {
    const list = K.rooms.filter(R => R.kind === 'home' && R.top < 2.5 && hypot(R.S.x - PLAZA.x, R.S.z - PLAZA.z) < 90), R = list.reduce((a, b) => b.w > a.w ? b : a), S = R.S, side = R.flip, dx = side * S.w * .2;
    for (const q of K.rooms) if (q.S === S) { q.name = q === R ? 'Мой дом' : 'Мой дом, наверху'; q.kind = 'own'; q.own = true; } K.places.own = { x: S.x, z: S.z };
    S.sign('МОЙ ДОМ', dx, 2.86, 3.15, 1.9);
    const M = [dx - side * 1.7, 4.1]; S.box('wood', '#6b5844', M[0], 0, M[1], .1, .8, .1).put('steel', box(.36, .26, .5), '#c9962e', [M[0], .92, M[1]]).put('steel', cyl(.18, .18, .5, 14), '#c9962e', [M[0], 1.05, M[1]], { r: [PI / 2, 0, 0] }).put('plain', box(.24, .03, .012), '#2b2520', [M[0], .98, M[1] + .252]).put('plain', box(.03, .24, .03), '#b23a2c', [M[0] + .2, 1.12, M[1]]).put('plain', box(.03, .1, .14), '#b23a2c', [M[0] + .2, 1.22, M[1] + .06]).solid(M[0], 0, M[1], .36, 1.2, .5); // почтовый ящик
  };
  // двери на улицу: [x, z, ширина]. Калитки делаем напротив них, а фонари и лавочки ставим в стороне
  const streetDoors = () => K.doors.filter(d => abs(d.y - ground(d.x, d.z)) < 1.3 && abs(sin(d.yaw)) < .5), clear = (x, z, half) => !streetDoors().some(d => abs(d.z - z) < 6.5 && abs(d.x - x) < d.w / 2 + half + .45);
  // место рядом с x, где вещь шириной half * 2 не загородит дверь и не окажется на перекрёстке или в другой вещи. Нет такого — вернёт null
  const taken = [], aside = (x, z, half) => { for (let i = 0; i < 26; i++) { const q = x + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * .5; if (clear(q, z, half) && !STREETS.x.some(s => abs(s - q) < 5.6 + half) && !taken.some(t => abs(t[1] - z) < 1.5 && abs(t[0] - q) < t[2] + half + .15)) { taken.push([q, z, half]); return q; } } return null; };
  const yard = (x, z, side, z0) => { const f = -side, gate = streetDoors().filter(d => abs(d.x - x) < 5 && abs(d.z - z) < 6).sort((a, b) => abs(a.z - z0) - abs(b.z - z0))[0]?.x ?? x, fz = z0 + side * 5.4, bz = z + side * (hypot(x - 30.6, z - 165) < 1 ? 4.85 : 7.2); /* у домика за закоулком двор короче: дальше стена */ for (const s of [-1, 1]) { const a = gate + s * 1.6, b = x + s * 8.2; fence((a + b) / 2, fz, abs(b - a), false); } for (const s of [-1, 1]) fence(x + s * 8.2, (fz + bz) / 2, abs(bz - fz), true); }; // забор, калитка напротив двери
  const X = STREETS.x, Z = STREETS.z, onPlaza = (x, z) => abs(x) < 43 && z > Z[1] && z < Z[2];
  for (const z0 of Z) for (const side of [-1, 1]) for (let b = 0; b < X.length - 1; b++) for (const off of [13.4, 30.6]) {
    const x = X[b] + off, z = z0 + side * 11, turn = side < 0 ? 0 : 2; if (onPlaza(x, z)) continue;
    if (coast(x, z) < .05 || abs(ground(x, z) - CITY_Y) > .4 || ROADS.some(R => R.p.some(([a, c]) => abs(a - x) < 8.5 && abs(c - z) < 6.5))) continue;
    lot++; const centre = abs(x) < 62, edge = z0 === Z[3] && side > 0, k = rnd();
    if (centre && !edge ? k < .5 : k < .12) build('flats', x, z, turn, centre ? 3 + floor(rnd() * 2) : 2 + floor(rnd() * 2));
    else if (centre ? k < .95 : k < .24) { const floors = rnd() < .6 ? 2 : 1, sign = shopAt(x, z); if (sign) build('shop', x, z, turn, sign, floors); else K.aside(lot * 977 + 5, 9 + floors, () => { if (centre && lot % 3) build('flats', x, z, turn, 2 + lot % 2); else { build('cottage', x, z, turn, floors); yard(x, z, side, z0); } }); }
    else if (edge && lot % 3 === 0) K.aside(lot * 977 + 5, 4, () => { build('cottage', x, z, turn, 1); yard(x, z, side, z0); });
    else {
      build('cottage', x, z, turn, rnd() < .4 ? 2 : 1); yard(x, z, side, z0);
      const Y = ['kennel', 'post', 'dig', 'tunnel', 'logs']; prop(Y[lot % 5], x - 5.2, z + side * 5.4, turn); prop(Y[(lot * 2 + 1) % 5], x + 4.6, z + side * 5.6, turn); if (rnd() < .5) prop(rnd() < .5 ? 'kennel' : 'post', x + 6.3, z - side * 1.6, turn);
    }
  }
  // фонари, лавочки и урны на тротуарах
  for (const z of Z) for (let x = X[0] + 9; x < X.at(-1); x += 13) { if (X.some(q => abs(q - x) < 6) || coast(x, z) < .05) continue; const s = floor(x / 13) % 2 ? 1 : -1, near = (kind, q, zz, half, turn = 0) => { const at = aside(q, zz, half); if (at !== null) prop(kind, at, zz, turn); }, lx = aside(x, z + s * 4.5, .25) ?? x; tiny(() => PROPS.lamp(site(lx, z + s * 4.5, s > 0 ? 1 : 3))); blocked.push([lx, z + s * 4.5, .8]); const n = floor((x + 200) / 13); if (n % 3 === 0) { near('bench', x + 2.6, z + s * 4.55, .95, s > 0 ? 2 : 0); near('bowls', x + 4.2, z + s * 4.5, .5, s > 0 ? 2 : 0); } if (n % 4 === 2) near('scratch', x + 3, z - s * 4.5, .5); if (n % 5 === 1) near('hydrant', x + 5, z - s * 4.5, .35); }

  /* площадь: дом, где заседает Совет лап, башня с часами, фонтан, лежанки и спортивная площадка */
  chooseOwn();
  {
    const S = site(PLAZA.x - 26, PLAZA.z, 1), W = ['brick', '#8d6a55'], h = 5.6; blocked.push([S.x, S.z, 10]); K.roofs.push([S.x, S.z, 4, 7, 'hall']); house(S.x - 4, S.z - 7.2, S.x + 4, S.z + 7.2);
     gable(S, 14, 7.5, h, '#4f4a47', W, .55);
    // внутри один большой зал. Вход через башню: сначала маленький коридор, потом зал
    const holes = [{ side: 'f', at: 0, w: 2.6, y0: .1, y1: 2.5, door: true }], porch = [];
    for (const x of [-5.4, -3.2, 3.2, 5.4]) for (const y of [1.7, 4.2]) window_(S, x, y, 3.75, 0, 1.05, 1.5, 'old'), holes.push(hole('f', x, y, 1, 1.4)); for (const x of [-5, -2.5, 0, 2.5, 5]) for (const y of [1.7, 4.2]) window_(S, x, y, -3.75, PI, 1.05, 1.5, 'old'), holes.push(hole('b', x, y, 1, 1.4));
    shell(S, { w: 14, d: 7.5, h, mat: W[0], tone: W[1], base: .5, baseTone: '#77736c', floors: 2, FH: 3, holes }); door(S, porch, { side: 'f', at: 0, y: .13, w: 2.2, h: 2.1, look: 'entry', D: 10.2 });
    run(S, 3.4, 10.2, porch, { only: 'f', y0: -.4, y1: 2.7, mat: W[0], tone: W[1] }); run(S, 3.4, 10.2, porch, { only: 'f', y0: -.5, y1: 2.7, solid: true, draw: false }); for (const s of [-1, 1]) S.box(...W, s * 1.5, -.4, 4.33, .4, 3.1, 1.14, true); S.box('wood', '#8d7458', 0, -.3, 4.23, 2.6, .43, 1.34, true);
    K.rooms.push({ S, kind: 'council', name: 'Совет лап', y: .13, top: 5, w: 6.8, d: 3.55, split: 3, holes, seed: hashed(S), tone: '#b9a98c', floor: '#7c6650', drop: 1.5, lamps: [[-4, 0], [0, -.4], [4, 0]] });
    S.box(...W, 0, 2.7, 4.43, 3.4, 2.5, 1.34, true).box(...W, 0, 5.2, 3.4, 3.4, 6.1, 3.4, true).box('plain', '#a89a86', 0, 11.2, 3.4, 3.8, .3, 3.8, true).box('plain', '#a89a86', 0, 7.9, 3.4, 3.6, .16, 3.6); S.put('tile', new T.ConeGeometry(2.7, 3.2, 4, 1).rotateY(PI / 4), '#4f4a47', [0, 13.1, 3.4]).put('plain', cyl(.03, .04, 1.3, 6), DARK, [0, 15.2, 3.4]); for (let i = 0; i < 3; i++) S.solid(0, 11.5 + i, 3.4, 3.4 - i * 1.1, 1, 3.4 - i * 1.1);
    for (const [x, z, a] of [[0, 5.1, 0], [1.7, 3.4, PI / 2], [-1.7, 3.4, -PI / 2]]) S.face('clock', x, 9.6, z, 2.1, 2.1, a); S.sign('СОВЕТ ЛАП', 0, 2.75, 5.14, 2.6); steps(S, 0, 5.1, 3); window_(S, 0, 6.6, 5.1, 0, 1, 1.5, 'old');
    const F = site(PLAZA.x, PLAZA.z); blocked.push([F.x, F.z, 6]); F.put('plain', lathe('fount', [[2.5, 0], [3, 0], [3, .55], [3.15, .58], [3.15, .7], [2.7, .7], [2.7, .3], [0, .3]], 32), '#96928a', [0, 0, 0]).put('plain', lathe('small', [[.5, .3], [.3, .5], [.22, 1.3], [1, 1.55], [1.05, 1.68], [.9, 1.66], [.15, 1.5], [.12, 2.1], [0, 2.15]], 24), '#8d8981', [0, 0, 0]).round(0, 0, 0, 2.74, .3).round(0, .3, 0, .36, 1.2).round(0, 1.45, 0, 1.02, .2, true); K.places.fountain = { x: F.x, y: F.y, z: F.z };
    for (let i = 0; i < 48; i++) { const a = i / 48 * PI * 2; F.round(sin(a) * 2.92, 0, cos(a) * 2.92, .22, .705); K.soft(); } // бортик — кольцо из круглых столбиков: внутрь можно запрыгнуть
    for (const [x, z, t] of [[-8, 9, 2], [8, 9, 2], [-8, -9, 0], [8, -9, 0], [20, 9, 2], [20, -9, 0], [32, 0, 3]]) { prop('bench', PLAZA.x + x, PLAZA.z + z, t); prop('pot', PLAZA.x + x + (t === 3 ? 0 : 2.2), PLAZA.z + z + (t === 3 ? 2.4 : 0), t); } for (const [x, z] of [[-10.6, 9], [12.6, -9], [32, -2.2]]) prop('bowls', PLAZA.x + x, PLAZA.z + z); for (const x of [-12, 12, 26]) for (const s of [-1, 1]) prop('lamp', PLAZA.x + x, PLAZA.z + s * 10.4, s > 0 ? 1 : 3);
    // спортивная площадка: горка и обручи для собак, дерево с полками для котов
    { const A = site(PLAZA.x + 22, PLAZA.z + 3.6); for (const s of [-1, 1]) { A.put('wood', box(hypot(2.6, 1.17) + .06, .08, 1.2), '#80705c', [s * 1.3, .56, 0], { r: [0, 0, -s * Math.atan(1.17 / 2.6)] }); A.slant(s * 2.6, 0, 0, 1.17, 0, 1.2); } A.box('wood', '#5f4f3e', 0, 0, 0, .12, 1.08, 1.1); blocked.push([A.x, A.z, 3]);
      for (const x of [-5.6, -.6]) { const H = site(PLAZA.x + 22 + x, PLAZA.z - 3.6, 1); const R = 1.5, cy = 1.7; /* кот прыгает на 1,8 метра, поэтому и кольцо большое: голова не заденет верх */ H.put('plain', K.ring(R, .06, 40, 6), '#9a6a3e', [0, cy, 0]); for (const s of [-1, 1]) H.box('steel', '#7e8284', s * (R + .14), 0, 0, .07, 2.1, .07).round(s * (R + .14), 0, 0, .06, 2.1).box('steel', '#7e8284', s * (R + .08), cy - .03, 0, .14, .05, .05); blocked.push([H.x, H.z, 1.9]);
        for (let i = 0; i < 32; i++) { const a = i / 32 * 2 * PI; H.solid(sin(a) * R, cy + cos(a) * R - .08 - abs(sin(a)) * .07, 0, abs(cos(a)) * .22 + .08, .13 + abs(sin(a)) * .17, .1); K.soft(); if (cos(a) < -.6) K.hop(); } } // само кольцо тоже твёрдое: прыгать надо в середину
      const C = site(PLAZA.x + 25.5, PLAZA.z - 3.6); C.box('plain', '#7f7b74', 0, 0, 0, 2.6, .12, 2.6, true).put('rope', cyl(.2, .22, 4.6, 12), '#a08a62', [0, 2.3, 0]).round(0, 0, 0, .22, 4.6); [[.95, .5, .5], [1.95, -.6, .4], [2.95, -.2, -.7], [3.95, .65, -.2]].forEach(([y, x, z]) => C.put('wood', cyl(.72, .72, .1, 18), '#77624c', [x, y - .06, z]).put('plaster', cyl(.66, .66, .04, 18), '#8a7462', [x, y + .01, z]).round(x, y - .12, z, .72, .14, true)); C.put('plaster', cyl(.85, .85, .14, 20), '#6f7a72', [0, 4.65, 0]).round(0, 4.58, 0, .85, .14, true); blocked.push([C.x, C.z, 2]);
      prop('tunnel', PLAZA.x + 17.4, PLAZA.z + 3.6); for (const [x, z] of [[19, 0], [27.4, 1.8], [15, -5.6]]) prop('ball', PLAZA.x + x, PLAZA.z + z); }
    tiny(() => { const B = site(PLAZA.x + 33.4, PLAZA.z + 7, 3); B.box('wood', '#6a5643', -.8, 0, 0, .1, 1.7, .1).box('wood', '#6a5643', .8, 0, 0, .1, 1.7, .1).face('board', 0, 1.15, .02, 1.5, 1).face('board', 0, 1.15, -.02, 1.5, 1, PI).solid(0, 0, 0, 1.7, 1.7, .12); });
  }

  /* причал */
  {
    let z0 = 190; while (ground(0, z0) > .9 && z0 < 300) z0 += .5; const L = 34, y = 1.05, S = site(0, z0, 0, 0); blocked.push([0, z0, 6]);
    for (let i = 0; i < L / .5; i++) S.put('wood', box(3.4, .1, .46), i % 3 ? '#80705c' : '#716352', [0, y - .05, i * .5 - 1.6]);
    for (let i = 0; i <= 8; i++) for (const s of [-1, 1]) S.put('wood', cyl(.13, .15, 6, 8), '#544636', [s * 1.7, y - 2.5, i * 4 - .5]).round(s * 1.7, -3, i * 4 - .5, .14, y + 3.5);
    S.solid(0, y - .3, L / 2 - 1.85, 3.4, .3, L); for (const k of [8, 20, 31]) tiny(() => PROPS.lamp(site(1.45, z0 + k, 1, y), -1)); S.sign('ПРИЧАЛ', 0, 4.25, -1.7, 2.9, 0, true); S.box('wood', '#5f4f3e', 0, 4.5, -1.7, 3.3, .12, .14); for (const s of [-1, 1]) S.box('wood', '#5f4f3e', s * 1.52, y - .3, -1.7, .14, 3.85, .14); // вывеска высоко: под ней пройдёт и кот, и камера
    lift = .28; { const S = build('depot', -14, z0 - 20, 1); for (const [x, w] of [[-1.2, 3.8], [2.9, 2.2]]) S.box('plain', CONCRETE, x, -.5, 4.6, w, .5, 1.5, true); } lift = 0;
  }

  /* перекрёсток с указателем */
  {
    const S = site(CROSS.x + 4.4, CROSS.z + 4.2); blocked.push([CROSS.x, CROSS.z, 9]); S.box('steel', '#7e8284', 0, 0, 0, .12, 3.3, .12).round(0, 0, 0, .15, 3.3);
    for (const [name, y, a, dir] of [['ГОРЫ', 3, .15, -1], ['ФЕРМА', 2.65, .45, 1], ['ГОРОД', 2.3, PI / 2, -1]]) S.sign(name, cos(a) * dir * 1, y, -sin(a) * dir * 1, 1.9, a, true).put('plain', new T.ConeGeometry(.19, .3, 3).scale(1, 1, .2), '#2f5d46', [cos(a) * dir * 2.1, y, -sin(a) * dir * 2.1], { r: [0, a, -dir * PI / 2, 'YXZ'], ao: false });
    prop('bench', -5.6, 3.6, 1); prop('bin', -5.6, 5);
  }
  // столбы с проводами вдоль дорог: из города на перекрёсток и на ферму
  {
    const wire = site(0, 0, 0, 0); let last = null;
    for (const R of [ROADS[0], ROADS[1]]) for (let i = 8; i < R.p.length - 6; i += 34) {
      const [x, z] = R.p[i], [a, b] = R.p[i + 1], l = hypot(a - x, b - z), px = x + (z - b) / l * 4.6, pz = z + (a - x) / l * 4.6, y = ground(px, pz); if (hypot(px, pz) < 6) continue;
      const S = site(px, pz); S.put('wood', cyl(.09, .13, 6.4, 8), '#5e5142', [0, 3, 0]).round(0, 0, 0, .14, 6).put('wood', box(1.5, .1, .1), '#5e5142', [0, 5.7, 0], { r: [0, Math.atan2(a - x, b - z), 0] }); blocked.push([px, pz, 1.5]);
      if (last && hypot(last[0] - px, last[2] - pz) < 50) for (const s of [-.6, .6]) wire.put('plain', tube([[last[0], last[1] + 5.75, last[2] + s], [(last[0] + px) / 2, (last[1] + y) / 2 + 5, (last[2] + pz) / 2 + s], [px, y + 5.75, pz + s]], .014, 8, 3), '#2c2c2c', [0, 0, 0], { ao: false }); last = [px, y, pz];
    }
  }

  /* ---------- ферма ---------- */
  {
    // большой амбар
    const S = site(180, -98, 0), red = '#74453a', white = '#b5ab9a'; blocked.push([180, -98, 11]); K.roofs.push([180, -98, 6.5, 4.5, 'barn']); house(173, -103, 187, -93);
     gable(S, 13, 9, 5, '#5a5350', ['wood', red], .75); const holes = [{ side: 'f', at: 0, w: 1.1, y0: 3.8, y1: 4.5 }];
    for (const x of [-6.45, -2.3, 2.3, 6.45]) S.box('wood', white, x, .41, 4.52, .2, 4.59, .06); S.put('wood', box(4.7, .2, .06), white, [0, 3.35, 4.535]); door(S, holes, { side: 'f', at: 0, y: .13, w: 3.4, h: 2.9, look: 'gate', D: 9 }); steps(S, 0, 4.5, 3.8); window_(S, 0, 4.2, 4.5, 0, 1.2, .9, 'old'); for (const s of [-1, 1]) for (const z of [-2.4, 0, 2.4]) window_(S, s * 6.5, 2.4, z, s * PI / 2, .9, .9, 'old'), holes.push(hole(s > 0 ? 'r' : 'l', z, 2.4, .8, .8));
    shell(S, { w: 13, d: 9, h: 5, mat: 'wood', tone: red, base: .4, baseTone: '#77736c', floors: 2, FH: 3.4, holes }); K.rooms.push({ S, kind: 'barn', name: 'Амбар', y: .13, top: 4.5, w: 6.3, d: 4.3, split: 3.4, holes, seed: hashed(S), mat: 'wood', tone: '#8a6f57', ceil: '#7a6450', floor: '#7f6a50', drop: 1, lamps: [[-3, .8], [3, .8]] });
    for (const [x, z] of [[188.6, -96], [188.8, -94], [189.8, -98.4], [171.4, -96]]) prop('hay', x, z); tiny(() => PROPS.hay(site(188.7, -95, 0, ground(188.7, -95) + 1.42)));
    // железные башни для зерна
    for (const [x, z, k] of [[168.4, -101, 1], [164, -102.4, .82]]) { const B = site(x, z), h = 7 * k, r = 1.8 * k; blocked.push([x, z, 3]); K.roofs.push([x, z, r, r, 'silo']); B.put('steel', cyl(r, r, h, 26), '#9a9d9c', [0, h / 2, 0]).put('steel', cyl(.25, r + .1, 1.1 * k, 26), '#84888a', [0, h + .55 * k, 0]).round(0, 0, 0, r, h).round(0, h, 0, r * .55, k); for (let i = 1; i < 5; i++) B.put('plain', K.ring(r + .01, .03, 26, 4), '#7b7f80', [0, h * i / 5, 0], { r: [PI / 2, 0, 0] }); }
    // старая деревянная мельница
    const W = site(118, -74), y0 = W.y; blocked.push([118, -74, 6]); K.roofs.push([118, -74, 2.6, 2.6, 'mill']); house(115.2, -76.8, 120.8, -71); { // башня из восьми стенок. Внизу передней стенки нет: там вход
      const ring7 = (a, b, h) => new T.CylinderGeometry(a, b, h, 7, 1, true, PI / 8, PI * 7 / 4), tone = '#7b6a56', turn = { r: [0, PI / 8, 0] }, H = [], fit = [{ side: 'f', at: 0, w: 1.7, y0: .1, y1: 1.95, door: true }];
      W.put('plain', ring7(2.6, 2.9, 1.4), '#807b73', [0, .5, 0]).put('wood', ring7(2.42, 2.6, 1.4), tone, [0, 1.8, 0]).put('wood', cyl(1.75, 2.42, 5.2, 8), tone, [0, 5.1, 0], turn).put('tile', cyl(.12, 2.1, 1.9, 8), '#55504c', [0, 8.6, 0], turn).round(0, 2.45, 0, 2.3, 1.5).round(0, 2.45, 0, 2.05, 5.35); window_(W, 0, 4.6, 2.02, 0, .8, .9, 'old');
      door(W, H, { side: 'f', at: 0, y: .13, w: 1.3, h: 1.6, look: 'door', D: 5.6 }); run(W, 2.3, 5.6, H, { only: 'f', y0: -.4, y1: 2.05, mat: 'wood', tone }); run(W, 2.3, 5.6, H, { only: 'f', y0: -.5, y1: 2.05, solid: true, draw: false }); steps(W, 0, 2.8, 1.9); W.box('wood', tone, 0, 2.05, 2.14, 1.98, .5, .12); // доска закрывает щель над входом
      for (const s of [-1, 1]) W.box('wood', tone, s, -.4, 2.08, .3, 2.45, 1.04, true).solid(s * 1.675, -.4, 0, .25, 2.8, 3.6).solid(s * 2.15, -.4, 0, .7, 2.8, 2).solid(s * 1.325, -.4, 1.675, .95, 2.8, .25); W.solid(0, -.4, -1.675, 3.6, 2.8, .25).solid(0, -.4, -2.15, 2, 2.8, .7).box('wood', '#8d7458', 0, -.3, 2.08, 1.7, .43, 1.04, true).put('tile', box(2.7, .1, 1.5), '#55504c', [0, 2.14, 2.35], { r: [.12, 0, 0] }).solid(0, 2.06, 2.3, 2.4, .15, 1.4);
      K.rooms.push({ S: W, kind: 'mill', name: 'Мельница', y: .13, top: 2.35, w: 1.55, d: 1.55, holes: fit, seed: hashed(W), mat: 'wood', tone: '#9a8468', floor: '#7c6650', lamps: [[0, 0]] });
    }
    const wings = new T.Group(), beam = new T.MeshLambertMaterial({ color: '#6b5a48' }), sail = new T.MeshLambertMaterial({ color: '#a59d8c', side: T.DoubleSide }); wings.position.set(118, y0 + 7.1, -74 + 2.4);
    for (let k = 0; k < 4; k++) { const arm = new T.Group(); arm.rotation.z = k * PI / 2; const add = (g, m, x, y) => { const q = new T.Mesh(g, m); q.position.set(x, y, 0); q.castShadow = true; arm.add(q); }; add(new T.BoxGeometry(.14, 4.8, .12), beam, 0, 2.4); add(new T.PlaneGeometry(.95, 3.7), sail, .55, 2.9); for (let i = 0; i < 6; i++) add(new T.BoxGeometry(1.05, .05, .06), beam, .5, 1.1 + i * .72); wings.add(arm); } moving.push({ add: wings, tick: t => { wings.rotation.z = -window.WIND(T).clock * .36; } });
    // поля: пшеница, капуста и картошка
    const blade = (() => { const P = [], C = [], c = new T.Color(); for (let i = 0; i < 6; i++) { const a = i * 1.9, dx = cos(a), dz = sin(a), o = .13 * (i % 3), l = .75 + (i % 2) * .2; for (const [w, h, col] of [[-.025, 0, '#6d6230'], [.025, 0, '#6d6230'], [.02, l, '#b59a52'], [-.05, l * .72, '#b59a52'], [.05, l * .72, '#b59a52'], [0, l + .22, '#c4ae6c']]) { P.push(dx * w + dz * o, h, dz * w - dx * o); c.set(col); C.push(c.r, c.g, c.b); } } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('color', new T.Float32BufferAttribute(C, 3)); const I = []; for (let i = 0; i < 6; i++) { const b = i * 6; I.push(b, b + 1, b + 2, b + 3, b + 4, b + 5); } g.setIndex(I); g.setAttribute('normal', new T.Float32BufferAttribute(P.map((_, i) => i % 3 === 1 ? 1 : 0), 3)); return g; })();
    const paintG = (g, a, b) => { const P = g.attributes.position, C = [], A = new T.Color(a), B = new T.Color(b), c = new T.Color(); g.computeBoundingBox(); const h = g.boundingBox.max.y; for (let i = 0; i < P.count; i++) { c.copy(A).lerp(B, max(0, P.getY(i) / h)); C.push(c.r, c.g, c.b); } g.setAttribute('color', new T.Float32BufferAttribute(C, 3)); return g; };
    const cabbage = paintG(new T.IcosahedronGeometry(.32, 1).scale(1, .75, 1).translate(0, .16, 0), '#2d4a30', '#7f9a62'), potato = paintG(new T.IcosahedronGeometry(.34, 1).scale(1, .9, 1).translate(0, .2, 0), '#263a1c', '#566f36'), leafy = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide });
    for (const [x0, z0, x1, z1, kind] of FIELDS) {
      const list = [], wheat = kind === 'wheat'; for (let x = x0 + .6; x < x1 - .4; x += wheat ? .6 : 1) for (let z = z0 + .6; z < z1 - .4; z += wheat ? .62 : 1) { const px = x + (rnd() - .5) * .25, pz = z + (rnd() - .5) * .35; list.push([px, ground(px, pz) - .02, pz, .8 + rnd() * .4, rnd() * 6, wheat ? pick(['#ffffff', '#e8e0cc', '#d8d2c0']) : '#ffffff']); }
      K.scatter(wheat ? blade : kind === 'cabbage' ? cabbage : potato, leafy, list, false); blocked.push([(x0 + x1) / 2, (z0 + z1) / 2, 6]);
      for (let x = x0 + 2; x < x1; x += 4) { fence(x, z0 - .7, 4, false); if (abs(x - (x0 + x1) / 2) > 2.5) fence(x, z1 + .7, 4, false); } for (let z = z0 + 2; z < z1; z += 4) { fence(x0 - .7, z, 4, true); fence(x1 + .7, z, 4, true); }
    }
    // курятники (пока пустые) и дом фермера
    for (const [x, z] of [[202, -86], [202, -80]]) { const C = site(x, z, 3); blocked.push([x, z, 3]); K.roofs.push([x, z, 1.4, 1.7, 'coop']); house(x - 1.6, z - 1.9, x + 1.6, z + 1.9); const w = 3.4, d = 2.8, h = 2.2, holes = [hole('l', 0, 1.2, .7, .6), hole('r', 0, 1.2, .7, .6)]; gable(C, w, d, h, '#5f5a55', ['wood', '#85725a'], .5); door(C, holes, { side: 'f', at: 0, y: .13, w: 1.2, h: 1.45, look: 'door', D: d }); steps(C, 0, d / 2, 1.7); for (const s of [-1, 1]) window_(C, s * w / 2, 1.2, 0, s * PI / 2, .8, .7, 'old');
      shell(C, { w, d, h, mat: 'wood', tone: '#85725a', base: .25, baseTone: '#77736c', floors: 1, FH: h, holes }); K.rooms.push({ S: C, kind: 'coop', name: 'Курятник', y: .13, top: 1.86, w: w / 2 - .2, d: d / 2 - .2, holes, seed: hashed(C), mat: 'wood', tone: '#a08b6c', floor: '#7f6a50', lamps: [[0, -.3]] }); }
    build('cottage', 144, -92, 0, 2); prop('kennel', 151, -89, 0); prop('logs', 137.5, -92, 1);
    // мостки на пруду
    const D = site(POND.x - POND.r - 2.5, POND.z, 1, 0), y = 1.9; for (let i = 0; i < 18; i++) D.put('wood', box(1.8, .08, .46), i % 3 ? '#80705c' : '#716352', [0, y - .04, i * .5]); D.solid(0, y - .25, 4.25, 1.8, .25, 9); for (const z of [2.4, 8.4]) for (const s of [-1, 1]) D.put('wood', cyl(.09, .1, 4, 8), '#544636', [s * .85, .3, z]); blocked.push([POND.x, POND.z, POND.r + 2]);
  }

  /* остановки мышиных повозок: рядом с дорогой, на ровном месте. cart — где стоит повозка, yaw — куда смотрят мыши */
  K.places.stops = [['Город', 8, 50], ['Ферма', 150, -62], ['Гора', -44, -16], ['Причал', 9, 204]].map(([name, X, Z]) => {
    const road = [...ROADS.flatMap(r => r.p.filter((_, i) => i % 3 === 0)), ...Array.from({ length: 30 }, (_, i) => [0, 138 + i * 3])]; let best = null;
    for (let a = -12; a <= 12; a += 1.5) for (let b = -12; b <= 12; b += 1.5) { const x = X + a, z = Z + b; let to = null, d = 99; for (const p of road) { const l = hypot(p[0] - x, p[1] - z); if (l < d) { d = l; to = p; } } if (d < 6 || d > 11 || coast(x, z) < .05 || blocked.some(q => hypot(q[0] - x, q[1] - z) < q[2] + 3.4)) continue;
      const dx = to[0] - x, dz = to[1] - z, turn = abs(dx) > abs(dz) ? dx > 0 ? 1 : 3 : dz > 0 ? 0 : 2, f = turn * PI / 2, H = []; for (let u = -2.2; u <= 2.2; u += 1.1) for (let v = -1.6; v <= 4.8; v += 1.1) H.push(ground(x + sin(f) * v + cos(f) * u, z + cos(f) * v - sin(f) * u)); const bump = max(...H) - min(...H), cost = bump * 5 + hypot(a, b) * .12 + d * .1; if (min(...H) > 1 && (!best || cost < best.cost)) best = { x, z, turn, f, cost, bump, to }; }
    if (!best) return null; const park = ({ to, x, z }, all) => { const d = hypot(x - to[0], z - to[1]), q = all.filter(p => p !== to && hypot(p[0] - to[0], p[1] - to[1]) < 5)[0] || [to[0], to[1] + 1]; return { cart: [to[0] + (x - to[0]) / d * 1.1, to[1] + (z - to[1]) / d * 1.1], yaw: Math.atan2(to[0] - q[0], to[1] - q[1]) }; }, { x, z, turn, f } = best, S = site(x, z, turn); blocked.push([x, z, 3.6]); house(x - 2.2, z - 2.2, x + 2.2, z + 2.2);
    for (const u of [-1.5, 1.5]) { S.box('wood', '#6a5643', u, -.5, -.9, .14, 2.5, .14, true).box('wood', '#6a5643', u, -.5, .9, .14, 2.85, .14, true); } S.put('wood', box(3.7, .08, 2.7), '#85694a', [0, 2.22, 0], { r: [-.19, 0, 0] }); S.box('wood', '#5d4a38', 0, 2.2, .98, 3.3, .12, .1);
    S.sign('ПОВОЗКИ', 0, 2.62, 1.1, 2.3, 0, true); S.put('rope', cyl(.42, .42, .8, 16), '#c9a95c', [-.8, .42, -.45], { r: [0, 0, PI / 2] }).solid(-.8, 0, -.45, .8, .82, .8).put('rope', cyl(.36, .36, .7, 16), '#bd9c50', [.15, .36, -.5], { r: [PI / 2, .3, 0] }).solid(.15, 0, -.5, .7, .7, .7); // сено
    S.box('wood', '#6d5740', .95, 0, -.45, .9, .3, .4, true).box('plain', '#e8c65a', .8, .3, -.45, .22, .13, .2).box('plain', '#e3bd4c', 1.1, .3, -.42, .2, .1, .18); // кормушка с сыром
    return { name, x, z, turn, bump: best.bump, ...park(best, road) };
  }).filter(Boolean);

  const list = moving.map(m => m.add);
  return Object.assign((dt, time) => { for (const m of moving) m.tick(time); }, { list });
};
