// Дома внутри: пустые стены с настоящими окнами и дверями, двери на две створки, комнаты и мебель.
// Мебель появляется, когда кот подходит к дому, и убирается, когда он уходит: так игре легче.

/* ---------- стены ---------- */
window.makeShell = (T, K) => {
  const { max, min, PI } = Math, YAW = { f: 0, b: PI, l: -PI / 2, r: PI / 2 }, unit = K.box(1, 1, 1);
  // Обходим дом по четырём стенам: f — перед, b — зад, l и r — бока. В стенах оставляем дырки (holes) для окон и дверей
  // дырка: { side, at — где вдоль стены, w — ширина, y0 и y1 — низ и верх, door — через неё можно пройти }
  function run(S, w, d, holes, { y0, y1, mat, tone, t = .2, grow = 0, solid = false, draw = true, only = 'fblr', span = 2.4 }) {
    for (const side of only) {
      const X = side === 'f' || side === 'b', L = X ? w / 2 + grow : d / 2 - t, c = ((X ? d : w) / 2 - t / 2 + grow / 2) * (side === 'f' || side === 'r' ? 1 : -1), th = t + grow;
      const piece = (a, b, lo, hi) => {
        if (b - a < .01 || hi - lo < .01) return; const m = (a + b) / 2, p = X ? [m, (lo + hi) / 2, c] : [c, (lo + hi) / 2, m], s = X ? [b - a, hi - lo, th] : [th, hi - lo, b - a];
        if (draw) S.put(mat, unit, tone, p, { s, at: p, span }); if (solid) S.solid(p[0], lo, p[2], s[0], hi - lo, s[2]);
      };
      let from = -L; for (const h of holes.filter(h => h.side === side && h.y1 > y0 + .01 && h.y0 < y1 - .05).sort((a, b) => a.at - b.at)) { const a = h.at - h.w / 2, b = h.at + h.w / 2; piece(from, a, y0, y1); piece(a, b, y0, max(y0, h.y0)); piece(a, b, min(y1, h.y1), y1); from = b; }
      piece(from, L, y0, y1);
    }
    return S;
  }
  // весь дом снаружи: основание, стены по этажам и невидимые стены для игры
  function shell(S, { w, d, h, mat, tone, base, baseTone, floors, FH, holes }) {
    run(S, w, d, holes, { y0: -.5, y1: base, mat: 'plain', tone: baseTone, grow: .05 }); const doors = holes.filter(q => q.door);
    for (let f = 0; f < floors; f++) { const y0 = f ? f * FH : base, y1 = f === floors - 1 ? h : (f + 1) * FH; run(S, w, d, holes, { y0, y1, mat, tone }); run(S, w, d, doors, { y0: f ? y0 : -.5, y1, solid: true, draw: false }); }
  }
  /* двери */
  const arch = (q, w, h) => { const r = w / 2; q.moveTo(-r, 0); q.lineTo(r, 0); q.lineTo(r, h - r * .8); q.absellipse(0, h - r * .8, r, r * .8, 0, PI, false); q.closePath(); return q; };
  // рамка: у обычной двери снизу перекладины нет, и проём чуть уже дыры в стене, чтобы доски не лежали ровно на кирпичах
  const saved = {}, frame = (w, h, round) => saved[`${w},${h},${round}`] ??= (() => {
    const q = new T.Shape(), a = w / 2 + (round ? .07 : .13), b = h + (round ? .07 : .13), k = w / 2 - .02, H = h - .02;
    if (round) { q.moveTo(-a, -.07); q.lineTo(a, -.07); q.lineTo(a, b); q.lineTo(-a, b); q.closePath(); const o = new T.Path(); o.absarc(0, h / 2, h / 2 - .02, 0, PI * 2); q.holes.push(o); }
    else { q.moveTo(-a, -.02); q.lineTo(-k, -.02); q.lineTo(-k, H - k * .8); q.absellipse(0, H - k * .8, k, k * .8, PI, 0, true); q.lineTo(k, -.02); q.lineTo(a, -.02); q.lineTo(a, b); q.lineTo(-a, b); q.closePath(); }
    return new T.ExtrudeGeometry(q, { depth: .34, bevelEnabled: false, curveSegments: 12 }).translate(0, 0, -.17);
  })();
  function door(S, holes, { side, at, y, w, h, look, D, round = false }) { // D — размер дома поперёк этой стены
    const c = (D / 2 - .1) * (side === 'f' || side === 'r' ? 1 : -1), X = side === 'f' || side === 'b', p = X ? [at, y, c] : [c, y, at], [x, z] = S.world(p[0], p[2]);
    holes.push({ side, at, w, y0: round ? y : y - .03, y1: y + h, door: true }); if (!round) S.put('wood', unit, '#6b5844', X ? [at, y - .009, c] : [c, y - .009, at], { s: X ? [w + .02, .05, .29] : [.29, .05, w + .02], ao: false }); /* порожек */ S.put('plain', frame(w, h, round), '#5a4a3a', p, { r: [0, YAW[side], 0] });
    K.doors.push({ x, z, y: S.y + y, yaw: S.turn * PI / 2 + YAW[side], w, h, look, round, a: 0, v: 0, from: 0 });
  }
  return { run, shell, door, arch, YAW };
};

/* ---------- комнаты ---------- */
window.makeRooms = (T, scene, K, { add: addBoxes, remove: removeBoxes, lamps }) => {
  const { sin, cos, min, max, abs, hypot, PI, floor, sign } = Math, { box, cyl, ball, ring, lathe, tri } = K, { run, arch, YAW } = window.makeShell(T, K), L = window.LIGHT(T);
  const ss = (a, b, x) => { x = min(1, max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
  const TRIM = '#cfc6b4', WOOD = '#8a6f54', DARKWOOD = '#5f4936', CLOTH = ['#8a4f44', '#4f6b73', '#6d7a4e', '#8a7340', '#6b5475', '#9a6a48'], WALLS = ['#c9b894', '#aebaa6', '#c4aa9c', '#a9b8bd', '#cdbd97', '#b9a9b4'];
  let seed = 1; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647, pick = a => a[floor(rnd() * a.length)];

  /* мебель. Каждая вещь стоит в точке F и смотрит в плюс z */
  const Q = {
    bone(F, x, y, z, k = .15, c = '#ddd3bb') { F.put('plain', cyl(.5, .5, 1, 7), c, [x, y, z], { r: [0, 0, PI / 2], s: [k * .34, k * 1.5, k * .34], ao: false }); for (const a of [-1, 1]) for (const b of [-1, 1]) F.put('plain', ball(1, 7), c, [x + a * k * .75, y + b * k * .17, z], { s: k * .25, ao: false }); },
    fish(F, x, y, z, k = .15, c = '#8fa3ad') { F.put('plain', ball(1, 9), c, [x, y, z], { s: [k, k * .45, k * .28], ao: false }).put('plain', cyl(.02, .5, 1, 4), c, [x + k * 1.15, y, z], { r: [0, 0, PI / 2], s: [k * .9, k * .7, k * .2], ao: false }).put('plain', ball(1, 5), '#1b1a18', [x - k * .62, y + k * .1, z + k * .2], { s: k * .09, ao: false }); },
    toy(F, x, y, z, k = .13, c = pick(CLOTH)) { F.put('plain', ball(1, 12), c, [x, y + k, z], { s: k, ao: false }).put('plain', ring(1, .09, 16, 4), '#e0d8c2', [x, y + k, z], { s: k * .97, r: [.5, .4, 0], ao: false }); },
    can(F, x, y, z, c = pick(CLOTH)) { F.put('plain', cyl(.09, .09, .17, 10), c, [x, y + .085, z], { ao: false }).put('plain', cyl(.092, .092, .02, 10), '#b9b7ae', [x, y + .17, z], { ao: false }); },
    pack(F, x, y, z, c = pick(['#9a7d58', '#a88a62', '#8c7050'])) { const w = .2 + rnd() * .1, h = .14 + rnd() * .1; F.put('plain', box(1, 1, 1), c, [x, y + h / 2, z], { s: [w, h, .24], ao: false }).put('plain', box(1, 1, 1), '#6d4a34', [x, y + h / 2, z], { s: [.03, h + .01, .25], ao: false }); },
    sack(F, x, z, c = '#a08a66') { F.put('plain', ball(1, 10), c, [x, .26, z], { s: [.27, .32, .22] }).put('plain', cyl(.05, .11, .14, 8), c, [x, .6, z]); F.round(x, 0, z, .24, .55); },
    bed(F, c = pick(CLOTH), r = .72) { making?.beds?.push([F.x, F.y, F.z, F.turn]); F.put('plain', ring(r, .17, 24, 8), c, [0, .14, 0], { r: [PI / 2, 0, 0] }).put('plain', cyl(r, r, .1, 24), '#d0c3a6', [0, .07, 0]).put('plain', ball(1, 12), '#c2b494', [0, .11, 0], { s: [r * .85, .08, r * .85] }).round(0, 0, 0, r + .1, .13); },
    basket(F, c = pick(CLOTH)) { making?.beds?.push([F.x, F.y + .2, F.z, F.turn]); F.put('rope', cyl(.5, .42, .3, 20), '#a58a5e', [0, .15, 0]).put('rope', ring(.49, .06, 22, 6), '#8f754c', [0, .3, 0], { r: [PI / 2, 0, 0] }).put('plain', cyl(.45, .45, .03, 20), c, [0, .305, 0]).round(0, 0, 0, .5, .3); },
    rug(F, w, d, c = pick(CLOTH)) { F.put('plain', box(1, 1, 1), c, [0, .012, 0], { s: [w, .024, d], ao: false }).put('plain', box(1, 1, 1), '#d2c5a6', [0, .016, 0], { s: [w - .16, .024, d - .16], ao: false }).put('plain', box(1, 1, 1), c, [0, .02, 0], { s: [w - .28, .024, d - .28], ao: false }); },
    bowls(F) { for (const [x, r, c, h] of [[-.28, .2, '#8d6a4a', .13], [.26, .16, '#4c6f7c', .09]]) F.put('steel', cyl(r, r * .78, h, 16), '#a3a8aa', [x, h / 2, 0]).put('plain', cyl(r * .84, r * .84, .02, 16), c, [x, h - .005, 0], { ao: false }); F.solid(0, 0, 0, .95, .1, .4); },
    sofa(F, w = 1.7, c = pick(CLOTH)) { F.put('plaster', box(1, 1, 1), c, [0, .16, 0], { s: [w, .24, .8] }).put('plaster', box(1, 1, 1), c, [0, .42, -.33], { s: [w, .56, .18] }); for (const s of [-1, 1]) F.put('plaster', box(1, 1, 1), c, [s * (w / 2 - .08), .28, .02], { s: [.18, .36, .78] }).put('plaster', K.rbox(w / 2 - .14, .14, .6, .05), '#cbbd9e', [s * (w / 4 - .05), .34, .06]); F.solid(0, 0, 0, w, .4, .8).solid(0, 0, -.33, w, .7, .18); },
    table(F, w = 1.2, d = .8, h = .42, c = WOOD) { F.put('wood', box(1, 1, 1), c, [0, h - .03, 0], { s: [w, .06, d] }); for (const a of [-1, 1]) for (const b of [-1, 1]) F.put('wood', box(1, 1, 1), DARKWOOD, [a * (w / 2 - .08), (h - .06) / 2, b * (d / 2 - .08)], { s: [.08, h - .06, .08] }); F.solid(0, 0, 0, w, h, d); },
    counter(F, w = 2, c = '#6f7d74', h = .62) { F.put('plaster', box(1, 1, 1), c, [0, h / 2, 0], { s: [w, h, .55] }).put('wood', box(1, 1, 1), WOOD, [0, h + .03, 0], { s: [w + .08, .06, .64] }); const n = floor(w / .5); for (let i = 0; i < n; i++) F.put('plain', box(1, 1, 1), '#3b352e', [(i + .5 - n / 2) * w / n, h * .5, .28], { s: [w / n - .06, h * .72, .012], ao: false }).put('plaster', box(1, 1, 1), c, [(i + .5 - n / 2) * w / n, h * .5, .286], { s: [w / n - .1, h * .68, .016], ao: false }); F.solid(0, 0, 0, w, h + .06, .6); },
    sink(F) { F.put('steel', box(1, 1, 1), '#a4aaad', [0, .685, 0], { s: [.62, .02, .42] }).put('plain', box(1, 1, 1), '#5c6467', [0, .69, 0], { s: [.5, .02, .3], ao: false }).put('steel', cyl(.02, .02, .26, 8), '#b7bcbe', [0, .8, -.17]).put('steel', cyl(.02, .02, .18, 8), '#b7bcbe', [0, .92, -.09], { r: [PI / 2, 0, 0] }); },
    // стеллаж: на каждой полке fill расставляет товар
    rack(F, w, rows, fill, h = 1.25, c = WOOD) { F.put('wood', box(1, 1, 1), DARKWOOD, [0, h / 2, -.19], { s: [w, h, .03] }); for (const s of [-1, 1]) F.put('wood', box(1, 1, 1), c, [s * (w / 2), h / 2, 0], { s: [.05, h, .4] }); for (let j = 0; j <= rows; j++) F.put('wood', box(1, 1, 1), c, [0, .06 + (h - .09) * j / rows, 0], { s: [w, .04, .4] }); for (let j = 0; j < rows; j++) for (let x = -w / 2 + .2; x < w / 2 - .1; x += .3) fill(F, x, .08 + (h - .09) * j / rows, .02, j); F.solid(0, 0, 0, w + .05, h, .42); },
    // кошачье дерево: столб, обмотанный верёвкой, и площадки
    tree(F, h = 1.7, c = pick(CLOTH)) { F.put('plaster', box(1, 1, 1), c, [0, .05, 0], { s: [.9, .1, .9] }).solid(0, 0, 0, .9, .1, .9).put('rope', cyl(.09, .09, 1, 10), '#a58c62', [0, h / 2, 0], { s: [1, h, 1] }).round(0, 0, 0, .1, h - .1); for (const [y, x, z] of [[h * .52, .28, .16], [h, 0, 0]]) F.put('plaster', cyl(.42, .42, .08, 18), c, [x, y - .04, z]).round(x, y - .08, z, .42, .08, true); F.put('plain', ring(.4, .05, 18, 6), '#cbbd9e', [0, h + .02, 0], { r: [PI / 2, 0, 0] }); Q.toy(F, .5, h * .52 - .42, .42, .06); F.put('plain', cyl(.006, .006, .3, 4), '#ddd', [.5, h * .52 - .2, .42]); },
    scratch(F) { F.put('wood', box(1, 1, 1), DARKWOOD, [0, .6, .02], { s: [.5, 1.05, .04] }).put('rope', box(1, 1, 1), '#a58c62', [0, .6, .05], { s: [.4, .95, .03] }); },
    plant(F) { F.put('plain', cyl(.2, .15, .3, 12), '#9a6248', [0, .15, 0]).put('plain', cyl(.18, .18, .02, 12), '#3d2f24', [0, .3, 0]); for (let i = 0; i < 9; i++) { const a = i * 2.4, r = .1 + i % 3 * .06; F.put('plain', ball(1, 6), i % 2 ? '#56703c' : '#6b8449', [cos(a) * r, .45 + i * .045, sin(a) * r], { s: [.13, .07, .13], r: [sin(a) * .5, 0, cos(a) * .5] }); } F.round(0, 0, 0, .2, .7); },
    picture(F, what, y = 1.3, w = .56) { F.put('wood', box(1, 1, 1), DARKWOOD, [0, y, .015], { s: [w + .08, w + .08, .03] }).face(what, 0, y, .03, w, w); },
    crate(F, k = .5) { F.put('wood', box(1, 1, 1), '#94795a', [0, k / 2, 0], { s: k }); for (const y of [.08, .92]) F.put('wood', box(1, 1, 1), '#6d5740', [0, k * y, 0], { s: [k + .03, k * .12, k + .03] }); F.solid(0, 0, 0, k, k, k); },
    // сено: квадратный тюк, на него можно запрыгнуть
    bale(F, k = 1) { F.put('rope', box(1, 1, 1), '#b7a05e', [0, .35, 0], { s: [1.3 * k, .7, .85] }); for (const x of [-.35, .35]) F.put('plain', box(1, 1, 1), '#7a5a38', [x * k, .35, 0], { s: [.05, .71, .86], ao: false }); F.solid(0, 0, 0, 1.3 * k, .7, .85); },
    // гнездо из соломы
    nest(F, eggs = 3) { F.put('rope', ring(.3, .1, 16, 6), '#b7a05e', [0, .1, 0], { r: [PI / 2, 0, 0] }).put('rope', cyl(.3, .3, .06, 16), '#a8924f', [0, .04, 0]).round(0, 0, 0, .36, .16); for (let i = 0; i < eggs; i++) F.put('plain', ball(1, 9), '#e6dcc6', [cos(i * 2.1) * .11, .13, sin(i * 2.1) * .11], { s: [.065, .085, .065], ao: false }); },
    // очаг: у него можно погреться
    hearth(F, high) { F.put('brick', box(1, 1, 1), '#8f6252', [-.6, .55, 0], { s: [.36, 1.1, .5] }).put('brick', box(1, 1, 1), '#8f6252', [.6, .55, 0], { s: [.36, 1.1, .5] }).put('brick', box(1, 1, 1), '#8f6252', [0, .97, 0], { s: [.86, .26, .5] }).put('plain', box(1, 1, 1), '#1a1512', [0, .42, -.2], { s: [.86, .86, .08], ao: false }).put('plain', box(1, 1, 1), '#3a342e', [0, .04, .1], { s: [1.6, .08, .75] }).put('wood', box(1, 1, 1), DARKWOOD, [0, 1.14, .04], { s: [1.75, .09, .62] }).put('brick', box(1, 1, 1), '#8f6252', [0, (1.18 + high) / 2, -.06], { s: [.8, high - 1.18, .36] }); for (const [x, a] of [[-.1, .3], [.12, -.35], [0, 0]]) F.put('wood', cyl(.055, .055, .55, 7), '#4a2f1c', [x, .14 + abs(a) * .1, .02], { r: [0, a, PI / 2] }); Q.can(F, -.6, 1.18, .05); Q.bone(F, .55, 1.27, .08, .14); F.solid(0, 0, 0, 1.6, 1.18, .55).solid(0, 1.18, -.06, .8, high - 1.18, .36); },
    lamp(F, y, drop = .4) { F.put('plain', cyl(.012, .012, 1, 5), '#2d2a27', [0, y - drop / 2, 0], { s: [1, drop, 1], ao: false }).put('steel', cyl(.07, .27, .17, 18), '#6d6358', [0, y - drop - .02, 0], { ao: false }).put('glow', ball(1, 10), '#ffd9a0', [0, y - drop - .09, 0], { s: .085, ao: false }); },
    cone(F, x, y, z, k = 1) { F.put('cloth', K.cyl(.12, .26, .22, 16), '#cfd8d8', [x, y + .11 * k, z], { s: k, ao: false }); },
    tank(F) { F.put('plain', box(1, 1, 1), '#2f3b40', [0, .04, 0], { s: [1.5, .08, .6] }).put('plain', box(1, 1, 1), '#8a7c5a', [0, .11, 0], { s: [1.4, .07, .5] }); for (let i = 0; i < 6; i++) Q.fish(F, -.5 + i * .2, .26 + i * 37 % 5 * .075, -.12 + i % 3 * .12, .09, ['#c98a3c', '#b9543c', '#7f9bb0'][i % 3]); F.put('glass', box(1, 1, 1), '#7fb4c4', [0, .4, 0], { s: [1.46, .66, .56], ao: false }).solid(0, 0, 0, 1.5, .76, .6); },
  };
  const shelfOf = { bone: (F, x, y, z, j) => j % 2 ? Q.can(F, x, y, z, '#8a4f44') : Q.bone(F, x, y + .09, z, .1), fish: (F, x, y, z, j) => j % 2 ? Q.can(F, x, y, z, '#4f7c90') : Q.fish(F, x, y + .06, z, .11, pick(['#8fa3ad', '#b98a6a', '#6f8a99'])), toys: (F, x, y, z) => Q.toy(F, x, y, z, .1), packs: (F, x, y, z) => Q.pack(F, x, y, z), cans: (F, x, y, z) => Q.can(F, x, y, z), soft: (F, x, y, z) => F.put('plaster', K.rbox(.26, .12, .3, .05), pick(CLOTH), [x, y + .07, z], { ao: false }), care: (F, x, y, z, j) => j % 2 ? Q.cone(F, x, y, z, .7) : Q.can(F, x, y, z, '#d8d4c6'), claws: (F, x, y, z, j) => { const c = ['#8a5632', '#8d979e', '#5a4038'][j % 3]; F.put('plain', ball(1, 9), c, [x, y + .07, z], { s: [.08, .07, .1], ao: false }); for (const i of [-1, 0, 1]) F.put('steel', cyl(.002, .013, .1, 6), '#dfe6ea', [x + i * .04, y + .06, z + .13], { r: [PI / 2, 0, 0], ao: false }); }, posts: (F, x, y, z) => F.put('rope', cyl(.05, .05, .28, 8), '#a58c62', [x, y + .14, z], { ao: false }) };

  /* что стоит в каждой комнате. P(x, z, t, y) — место: x вбок, z вперёд, t — четверти поворота; w и d — половина ширины и глубины */
  const SHOPS = {
    'КОСТОЧКА': { floor: '#a08a70', left: 'bone', right: 'cans', body(P) { for (const x of [-2.3, -.4]) { const F = P(x, 1.5); Q.table(F, 1.2, .8, .36); for (let i = 0; i < 6; i++) Q.bone(F, -.35 + i % 3 * .35, .42 + (i > 2 ? .12 : 0), -.12 + i % 2 * .24, .17); } Q.sack(P(-1.3, -.6), 0, 0); Q.sack(P(-1.9, -.7), 0, 0, '#8f7a58'); } },
    'РЫБНЫЙ ПИР': { floor: '#8d989a', left: 'fish', right: 'cans', body(P) { Q.tank(P(-2.3, 1.7)); const F = P(-.3, 1.5); Q.table(F, 1.3, .9, .4, '#8f9a9c'); F.put('plain', box(1, 1, 1), '#d5e0e4', [0, .45, 0], { s: [1.2, .1, .8], ao: false }); for (let i = 0; i < 6; i++) Q.fish(F, -.4 + i % 3 * .36, .54, -.2 + (i > 2 ? .38 : 0), .15, pick(['#8fa3ad', '#b98a6a', '#a7b2b4'])); } },
    'ПОЛНАЯ МИСКА': { floor: '#8a6f54', left: 'cans', right: 'bone', body(P) { for (const [x, z] of [[-2.5, 1.9], [-.2, 1.7], [-2.2, -.6]]) { const F = P(x, z); F.put('wood', cyl(.42, .42, .06, 20), WOOD, [0, .33, 0]).put('wood', cyl(.07, .11, .3, 10), DARKWOOD, [0, .15, 0]).round(0, 0, 0, .42, .36); for (const s of [-1, 1]) { F.put('steel', cyl(.13, .1, .07, 14), '#a3a8aa', [s * .2, .39, 0]).put('plain', cyl(.11, .11, .02, 14), s > 0 ? '#8d6a4a' : '#7d8f98', [s * .2, .42, 0], { ao: false }).put('plaster', cyl(.3, .3, .1, 16), pick(CLOTH), [s * .78, .05, 0]).round(s * .78, 0, 0, .3, .1); } } } },
    'МЯЧИКИ': { floor: '#94836a', left: 'toys', right: 'toys', body(P) { const F = P(-2, 1.4); for (const s of [-1, 1]) F.put('plaster', box(1, 1, 1), '#4f6b73', [0, .16, s * .95], { s: [2.4, .32, .14] }).solid(0, 0, s * .95, 2.4, .32, .14).put('plaster', box(1, 1, 1), '#4f6b73', [s * 1.13, .16, 0], { s: [.14, .32, 1.8] }).solid(s * 1.13, 0, 0, .14, .32, 1.8); for (let i = 0; i < 46; i++) Q.toy(F, -1 + rnd() * 2, .0 + rnd() * .1, -.8 + rnd() * 1.6, .11); const H = P(-1.2, -.9); H.put('plain', ring(.62, .05, 24, 6), '#a5623c', [0, .75, 0]); for (const s of [-1, 1]) H.put('steel', cyl(.03, .03, .75, 8), '#7e8284', [s * .62, .37, 0]).round(s * .62, 0, 0, .05, .75); } },
    'ЛАПА ПОМОЩИ': { floor: '#a9b0ac', left: 'care', right: 'care', body(P) { for (const x of [-2.5, -.6]) { const F = P(x, 1.5); Q.table(F, 1.5, .8, .4, '#a9b4b2'); F.put('plaster', K.rbox(1.4, .1, .7, .04), '#dfe3dc', [0, .46, 0]).put('plaster', K.rbox(.4, .1, .5, .04), '#7fa195', [-.45, .53, 0]); } const F = P(-1.6, -.8); for (const [a, b] of [[1, .32], [.32, 1]]) F.put('plain', box(1, 1, 1), '#7fa195', [0, .012, 0], { s: [a * 1.2, .024, b * 1.2], ao: false }); } },
'СТАЛЬНАЯ ЛАПА': { floor: '#6f6a64', left: 'claws', right: 'claws', body(P, R) { // кузница: горн с огнём, наковальня и бочка с водой
      const F = P(-1.9, 1.5); F.put('brick', box(1, 1, 1), '#8f6252', [0, .24, 0], { s: [1.3, .48, 1] }).put('plain', box(1, 1, 1), '#1a1512', [0, .485, 0], { s: [1.04, .02, .74], ao: false }).solid(0, 0, 0, 1.3, .5, 1); for (let i = 0; i < 16; i++) F.put(i % 3 ? 'plain' : 'glow', ball(1, 6), i % 3 ? '#2a2320' : '#ff8a3c', [-.42 + rnd() * .84, .5, -.28 + rnd() * .56], { s: .06 + rnd() * .03, ao: false }); fire(R, P(-1.9, 1.5, 0, .42));
      const A = P(-.1, 1.5); A.put('wood', cyl(.3, .34, .32, 14), DARKWOOD, [0, .16, 0]).put('steel', box(1, 1, 1), '#5c6367', [0, .39, 0], { s: [.3, .14, .22] }).put('steel', box(1, 1, 1), '#747c80', [0, .51, 0], { s: [.62, .12, .28] }).put('steel', cyl(.02, .13, .3, 12), '#747c80', [.45, .52, 0], { r: [0, 0, -PI / 2] }).put('wood', cyl(.025, .025, .42, 7), WOOD, [-.08, .62, .02], { r: [0, .5, PI / 2] }).put('steel', box(1, 1, 1), '#4a5054', [.1, .63, -.08], { s: [.12, .12, .2], r: [0, .5, 0] }).solid(0, 0, 0, .7, .57, .5);
      const B = P(-1.6, -.6); B.put('wood', cyl(.34, .3, .6, 16), WOOD, [0, .3, 0]).put('plain', cyl(.31, .31, .02, 16), '#3f5f6c', [0, .56, 0], { ao: false }).round(0, 0, 0, .34, .6); for (const y of [.12, .48]) B.put('steel', ring(.335, .018, 20, 5), '#5c6367', [0, y, 0], { r: [PI / 2, 0, 0] });
    } },
    'КОГТЕТОЧКИ': { floor: '#8f7a5e', left: 'posts', right: 'posts', body(P) { Q.tree(P(-2.7, 1.8), 1.75); Q.tree(P(-1.1, 1.9), 1.2); Q.tree(P(.3, 1.6), 1.5); Q.tree(P(-1.8, -.6), 1.4); } },
    'МЯГКИЙ БОК': { floor: '#94806c', left: 'soft', right: 'soft', body(P) { Q.bed(P(-2.6, 1.6)); Q.bed(P(-.8, 1.9), undefined, .6); Q.basket(P(.6, 1.5)); Q.basket(P(-1.4, .4)); Q.sofa(P(-2.2, -.9), 1.5); } },
    'НЮХ-ПОЧТА': { floor: '#8c7d68', left: 'packs', right: 'packs', body(P) { for (const [x, z, k] of [[-2.7, 2, .6], [-2, 2.1, .45], [-2.6, 1.2, .5], [-.4, 1.9, .55], [.2, 2.2, .4]]) Q.crate(P(x, z), k); Q.pack(P(-2.7, 2, 0, .6), 0, 0, 0); Q.pack(P(-.4, 1.9, 0, .55), 0, 0, 0); const F = P(-1.7, -.7); Q.table(F, 1.4, .7, .4); for (let i = 0; i < 5; i++) Q.pack(F, -.5 + i * .25, .4, -.1 + i % 2 * .2); } },
  };
  const FIT = {
    store(R, P, w, d) { // склад: стеллажи вдоль стен, а посередине горы мешков и ящиков, по ним можно лазить
      for (const x of [-3, -1, 1]) Q.rack(P(x, -d + .24), 1.8, 3, shelfOf[x < 0 ? 'packs' : 'cans'], 1.6); Q.rack(P(w - .24, -1.4, 3), 2, 3, shelfOf.bone, 1.6); Q.rack(P(-w + .24, -1.2, 1), 2, 3, shelfOf.fish, 1.6);
      for (const [x, z, y, k] of [[-3.5, 1.6, 0, .9], [-3.5, .65, 0, .9], [-2.6, .7, 0, .6], [-3.5, 1.15, .9, .75], [3.4, 1.7, 0, .7], [3.5, .9, 0, .7], [3.45, 1.3, .7, .6]]) Q.crate(P(x, z, 0, y), k);
      for (const [x, z] of [[.9, -.7], [1.45, -.75], [1.15, -.25], [.6, -.3], [1.7, -.3]]) Q.sack(P(x, z), 0, 0, pick(['#a08a66', '#8f7a58', '#b09a72'])); Q.bowls(P(1.6, d - .5)); Q.basket(P(-1.2, -1.6)); Q.picture(P(.55, d - .02, 2), 'paw', 1.6, .5);
    },
    barn(R, P, w, d) { // амбар: сено, мешки с зерном, а наверху сеновал. На него запрыгивают по тюкам
      const L = P(-w + 2.4, -d + 1.5); L.put('wood', box(1, 1, 1), WOOD, [0, 2.24, 0], { s: [4.8, .12, 3] }).ledge(0, 2.18, 0, 4.8, .12, 3); for (const [x, z] of [[2.3, 1.4], [-2.3, 1.4], [0, 1.4]]) L.put('wood', box(1, 1, 1), DARKWOOD, [x, 1.09, z], { s: [.16, 2.18, .16] }).solid(x, 0, z, .16, 2.18, .16);
      for (const [x, z, y] of [[-.7, -3.5, 0], [-.7, -3.5, .7], [.7, -3.5, 0], [-.7, -2.6, 0], [5, -3.6, 0], [3.6, -3.6, 0], [4.3, -3.6, .7], [-5.4, -3.6, 2.17], [-4, -3.7, 2.17], [-5.4, -3.6, 2.87]]) Q.bale(P(x, z, 0, y)); Q.basket(P(-2.6, -2.6, 0, 2.17)); Q.basket(P(-4.6, -2.2, 0, 2.17));
      Q.bed(P(-5.2, -3)); Q.bed(P(-3.4, -3)); Q.bowls(P(-4.3, -1.9)); for (const [x, z] of [[5.7, .2], [5.6, .8], [5.1, .4], [5.7, 1.5]]) Q.sack(P(x, z), 0, 0, '#b09a72'); for (const [x, z, c] of [[-5.6, 2.6, '#7f9a62'], [-4.7, 3.2, '#a8874f'], [5.4, 3.3, '#b5663c']]) { const F = P(x, z); Q.crate(F, .7); for (let i = 0; i < 7; i++) F.put('plain', ball(1, 7), c, [(i % 3 - 1) * .2, .74, (i % 2 - .5) * .28], { s: .13, ao: false }); }
      Q.rack(P(-w + .24, .3, 1), 1.8, 3, shelfOf.cans); Q.rug(P(0, .8), 3, 2.2, '#6d4a34');
    },
    council(R, P, w, d) { // зал, где собираются звери: круглый стол, вокруг лежанки, у стен лавки
      Q.rug(P(0, .4), 5, 4.2, '#4f5f57'); const F = P(0, 0); F.put('wood', cyl(1.15, 1.15, .1, 28), WOOD, [0, .45, 0]).put('wood', cyl(.3, .5, .4, 14), DARKWOOD, [0, .2, 0]).round(0, 0, 0, 1.15, .5); for (const [x, y, r, q] of [[0, .08, .3, .24], [-.42, -.24, .12, .16], [-.16, -.42, .12, .16], [.16, -.42, .12, .16], [.42, -.24, .12, .16]]) F.put('plain', cyl(1, 1, .02, 16), '#5f4936', [x, .505, y], { s: [r, 1, q], ao: false });
      for (let i = 0; i < 6; i++) { const a = i * PI / 3 + PI / 6, G = P(cos(a) * 1.95, sin(a) * 1.75); G.put('plaster', cyl(.42, .46, .16, 18), CLOTH[i], [0, .08, 0]).round(0, 0, 0, .44, .16); }
      for (const s of [-1, 1]) { Q.sofa(P(s * 5, -d + .5), 2); Q.plant(P(s * 3.2, -d + .4)); Q.tree(P(s * 5.7, .9), 2.1); Q.bowls(P(s * 3.6, d - .5)); Q.basket(P(s * 4.4, d - .8)); Q.picture(P(s * 1.25, -d + .02), s > 0 ? 'bone' : 'fish', 2.9, .8); } Q.rack(P(0, -d + .24), 2.2, 3, shelfOf.packs, 1.2); Q.picture(P(0, -d + .02), 'paw', 2.9, 1);
    },
    mill(R, P, w, d) { // мельница: жернова мелют зерно
      const F = P(-.55, -.6); F.put('wood', cyl(.75, .75, .3, 20), DARKWOOD, [0, .15, 0]).put('plain', cyl(.62, .62, .22, 20), '#8f8b83', [0, .41, 0]).put('plain', cyl(.58, .58, .2, 20), '#a09c93', [0, .63, 0]).put('wood', cyl(.09, .09, 1.5, 10), WOOD, [0, 1.48, 0]).round(0, 0, 0, .75, .3).round(0, .3, 0, .6, .43); for (const [x, z] of [[1.2, -1.2], [1.2, -.65], [.7, -1.25]]) Q.sack(P(x, z), 0, 0, '#d2c8b0'); Q.crate(P(-1.25, .9), .45); Q.bowls(P(1.05, .9, 1));
    },
    coop(R, P, w, d) { for (const [x, z, e] of [[-1.1, -.8, 3], [-.35, -.85, 2], [.4, -.85, 4], [1.15, -.8, 0]]) Q.nest(P(x, z), e); const F = P(-1.2, .5); F.put('wood', cyl(.04, .04, 1.1, 8), WOOD, [0, .5, 0], { r: [PI / 2, 0, 0] }); for (const s of [-1, 1]) F.put('wood', cyl(.03, .03, .5, 6), DARKWOOD, [0, .25, s * .45]); Q.sack(P(1.2, .75), 0, 0, '#b09a72'); },
    cabin(R, P, w, d) { // домик в горах: горит очаг, можно переждать мороз
      const F = P(1.4, -d + .3); Q.hearth(F, R.top - R.y); fire(R, F); Q.rug(P(.6, -.5), 2, 1.3, '#8a4f44'); Q.bed(P(-1.5, -.9)); Q.basket(P(-.3, -1.3)); Q.rack(P(-w + .24, .6, 1), 1.3, 2, shelfOf.cans, .95); Q.table(P(1.7, 1.2), .9, .6, .36); Q.can(P(1.7, 1.2, 0, .36), -.2, 0, 0); Q.bowls(P(.5, d - .35)); Q.picture(P(-1, -d + .02), 'fish'); Q.scratch(P(w - .02, .3, 3));
    },
    home(R, P, w, d, S) { // внизу домика живёт собака
      const h = -.26 * (S.w || 8), F = P(h, -d + .3); Q.hearth(F, R.top - R.y); fire(R, F); Q.rug(P(h, -.85), 2.2, 1.5); Q.bed(P(-w + .95, .75)); Q.sofa(P(.3, -d + .45), 1.6); Q.counter(P(w - .32, .95, 3), 1.8); Q.sink(P(w - .32, 1.25, 3)); Q.bowls(P(w - .6, d - .45)); Q.tree(P(-w + .6, d - .65), 1.5); Q.plant(P(-w + .35, -d + .35)); Q.picture(P(-w + .02, -.5, 1), pick(['bone', 'paw', 'ball'])); Q.picture(P(.3, -d + .02), pick(['bone', 'paw'])); Q.toy(P(-.5, 1), 0, 0, 0); Q.bone(P(-1.2, .4), 0, .06, 0, .16);
    },
    den(R, P, w, d) { // наверху живёт кот
      if (R.attic) { Q.rug(P(-.4, 0), 2.4, 1.5); Q.basket(P(-w + 1, .85)); Q.basket(P(.9, .8)); for (const [x, z, k] of [[-1.6, -1.9, .4], [-.9, -1.95, .34], [.6, 1.95, .38], [-1.9, 1.95, .36]]) Q.crate(P(x, z), k); for (let i = 0; i < 4; i++) Q.toy(P(-1 + i * .55, -.75 + i % 2 * .3), 0, 0, 0, .1); return; }
      Q.rug(P(-.3, .3), 2.6, 1.7); Q.tree(P(-w + .7, 1.6), 1.2); Q.basket(P(.2, -d + .7)); Q.basket(P(w - .8, 1.2)); Q.rack(P(-.2, d - .25, 2), 1.4, 2, shelfOf[pick(['fish', 'toys', 'cans'])], .9); Q.scratch(P(w - .02, -.2, 3)); Q.picture(P(-w + .02, .3, 1), pick(['fish', 'paw', 'ball'])); Q.plant(P(-w + .4, d - .4)); Q.bowls(P(-1.3, -d + .5)); for (let i = 0; i < 3; i++) Q.toy(P(-1 + i * .6, .1 + i % 2 * .5), 0, 0, 0, .1);
      for (const [x, y] of [[-1.4, .75], [-.1, 1.15], [1.2, .75]]) { const F = P(x, -d + .28, 0, y); F.put('wood', box(1, 1, 1), WOOD, [0, -.04, 0], { s: [1, .07, .5] }).ledge(0, -.1, 0, 1, .1, .5); } // дорожка из полок по стене
    },
    own() {}, // дом игрока: пустой, мебель ставит он сам (home.js)
    shop(R, P, w, d) { const G = SHOPS[R.shop], who = window.SELLERS[R.shop]; Q.counter(P(.75, -1.35), 2.3); { const F = P(.6, -2.3), h = who.kind === 'cat' ? .3 : .14; F.put('wood', box(1, 1, 1), DARKWOOD, [0, h / 2, 0], { s: [1.1, h, 1.2] }).solid(0, 0, 0, 1.1, h, 1.2).round(0, 0, .2, .26, 1.3).round(0, 0, -.25, .24, 1.2); } /* подставка для продавца */ const C = P(.75, -1.35); C.put('steel', box(1, 1, 1), '#5c6467', [.7, .8, 0], { s: [.4, .24, .32], ao: false }).face('paw', .7, .82, .165, .18, .18); Q.bone(C, -.6, .74, 0, .14); Q.rack(P(-w + .24, -1.4, 1), 1.8, 3, shelfOf[G.left]); Q.rack(P(-w + .24, .9, 1), 1.6, 3, shelfOf[G.left]); Q.rack(P(w - .24, .75, 3), 1.4, 3, shelfOf[G.right]); Q.rug(P(2.45, d - .6), 1.5, .9, '#6d4a34'); Q.plant(P(1.55, d - .35)); G.body(P, R); },
    hall(R, P, w, d) { Q.rug(P(0, 1.2), 2.6, 3.2, '#6d4a34'); for (const s of [-1, 1]) { Q.sofa(P(s * 2.7, -d + .5), 1.8); Q.bed(P(s * 4.9, 1.6)); Q.plant(P(s * 1.5, d - .4)); Q.bowls(P(s * 3.6, 2.7)); Q.basket(P(s * 5.2, -2.2)); } Q.tree(P(-3.6, .3), 1.6); Q.table(P(3.6, .3), 1.3, .8); const F = P(0, -d + .24); Q.rack(F, 2, 3, (f, x, y, z) => rnd() < .6 && Q.pack(f, x, y, z), 1.15); Q.picture(P(-1.35, -d + .02), 'paw', 1.5, .4); Q.picture(P(1.35, -d + .02), 'paw', 1.5, .4); },
    flat(R, P, w, d) { // квартира: справа кухня и диван, слева спальня собаки и кота
      const y = R.top - R.y; for (const [a, b] of [[-d, -.95], [1.05, d]]) { const F = P(1.2, (a + b) / 2); F.put('plaster', box(1, 1, 1), R.tone, [0, y / 2, 0], { s: [.12, y, b - a], at: [0, y / 2, 0] }).solid(0, 0, 0, .12, y, b - a); } { const F = P(1.2, .05); F.put('plaster', box(1, 1, 1), R.tone, [0, y - .12, 0], { s: [.12, .24, 2] }).solid(0, y - .24, 0, .12, .24, 2); }
      Q.sofa(P(3.3, d - .5, 2), 1.8); Q.table(P(3.3, 1.7), 1, .6, .32); Q.toy(P(3.3, 1.7, 0, .32), 0, 0, 0, .1); Q.counter(P(w - .32, .9, 3), 2.2, pick(['#6f7d74', '#7a6c5c', '#66757f'])); Q.sink(P(w - .32, 1.3, 3)); Q.bowls(P(w - .6, 2.9)); Q.rug(P(3.3, .4), 2.2, 1.6); Q.plant(P(1.65, -d + .4)); Q.rack(P(2.6, -d + .24), 1.3, 2, shelfOf[pick(['bone', 'fish', 'cans'])], .95);
      Q.bed(P(-w + 1.05, -d + 1.1)); Q.basket(P(-.2, -d + .8)); Q.tree(P(-w + .75, d - .8), 1.55); Q.rug(P(-2.4, .1), 2.8, 1.8); Q.rack(P(-2.3, -d + .24), 1.5, 2, shelfOf[pick(['toys', 'soft'])], .95); Q.scratch(P(1.13, 2, 3)); Q.picture(P(-w + .02, .2, 1), pick(['bone', 'fish', 'paw', 'ball'])); Q.crate(P(-1.6, d - .5), .45); for (let i = 0; i < 3; i++) Q.toy(P(-3 + i * .7, .5 - i % 2 * .6), 0, 0, 0, .1);
    },
  };

  /* собираем комнату: пол, обои, рамы окон, лампа и мебель */
  const local = (S, x, z) => { const a = S.turn * PI / 2, c = Math.round(cos(a)), s = Math.round(sin(a)), dx = x - S.x, dz = z - S.z; return [dx * c - dz * s, dx * s + dz * c]; };
  let making = null; const fire = (R, F) => { making.fires.push(F); };
  const light = (R, x, y, z, o) => making.lights.push({ x, y, z, first: 60, on: () => R.near ? .7 + .3 * L.night.value : 0, ...o });
  function slab(S, R) { // пол, в нём может быть проём (R.gap), чтобы кот запрыгивал на второй этаж
    const w = R.w, d = R.d, g = R.gap, parts = g ? [[-w, w, -d, g[2]], [-w, w, g[3], d], [-w, g[0], g[2], g[3]], [g[1], w, g[2], g[3]]] : [[-w, w, -d, d]];
    for (const [a, b, e, f] of parts) { if (b - a < .02 || f - e < .02) continue; const p = [(a + b) / 2, 0, (e + f) / 2]; S.put('wood', box(1, 1, 1), R.floor, [p[0], R.y - .03, p[2]], { s: [b - a, .06, f - e], at: p, ao: false }); if (R.y > .5) S.put('plaster', box(1, 1, 1), '#cfc8b8', [p[0], R.y - .09, p[2]], { s: [b - a, .06, f - e], at: p, ao: false }); S.solid(p[0], R.y - .12, p[2], b - a, .12, f - e); }
  }
  function build(R) {
    const S = R.S, m = R.flip || 1; seed = R.seed; making = { fires: [], lights: [], beds: [] }; R.beds = making.beds; const P = (x, z, t = 0, y = 0) => K.site(...S.world(x * m, z), S.turn + (m < 0 && t % 2 ? 4 - t : t), S.y + R.y + y);
    const got = K.capture(.92, list => {
      slab(S, R); const n0 = list.length, W = R.w * 2, D = R.d * 2;
      // высокую комнату красим в два ряда (split — где граница): окна в ней одно над другим
      if (!R.attic) { for (const [y0, y1] of R.split ? [[R.y, R.split], [R.split, R.top]] : [[R.y, R.top]]) run(S, W, D, R.holes, { y0, y1, t: .03, mat: R.mat || 'plaster', tone: R.tone, span: .01 }); run(S, W - .06, D - .06, R.holes, { y0: R.y, y1: R.y + .12, t: .02, mat: 'plain', tone: DARKWOOD, span: .01 }); }
      else for (const s of [-1, 1]) S.put('plaster', s === R.hatch ? K.triHole(D + .4, R.rise, .12, 1.02, .5) : tri(D + .4, R.rise), R.tone, [s * (R.w - .01), R.y - .02, 0], { r: [0, -s * PI / 2, 0], ao: false });
      if (!R.attic && !R.step) S.put(R.ceil ? 'wood' : 'plaster', box(1, 1, 1), R.ceil || '#cfc8b8', [0, R.top - .02, 0], { s: [W - .02, .02, D - .02], at: [0, 0, 0], ao: false }); // потолок
      if (R.attic) for (const s of [-1, 1]) S.put('wood', box(1, 1, 1), '#9a8263', [0, R.y + R.rise / 2 - .14, s * (R.d + .2) / 2], { r: [s * Math.atan(.62), 0, 0], s: [R.w * 2, .04, hypot(R.d + .2, R.rise)], ao: false });
      for (const h of R.holes) if (!h.door && h.y0 > R.y && h.y0 < R.top) { const X = h.side === 'f' || h.side === 'b', c = ((X ? R.d : R.w) + .1) * (h.side === 'f' || h.side === 'r' ? 1 : -1), y = (h.y0 + h.y1) / 2, H = h.y1 - h.y0, bar = (a, yy, w, hh, t = .05) => S.put('plain', box(1, 1, 1), TRIM, X ? [h.at + a, yy, c] : [c, yy, h.at + a], { s: X ? [w, hh, t] : [t, hh, w], ao: false }); bar(0, y, .05, H); bar(0, y + H * .12, h.w, .05); for (const s of [-1, 1]) bar(s * h.w / 2, y, .05, H, .24); bar(0, h.y1, h.w - .012, .05, .24); bar(0, h.y0, h.w + .16, .05, .34); }
      const top = R.attic ? R.y + 1.75 : R.top; for (const [x, z] of R.lamps) { const F = P(x, z); const drop = R.drop || (R.attic ? .25 : .38); Q.lamp(F, top - R.y, drop); light(R, F.x, S.y + top - (R.drop ? drop + .24 : .62), F.z, { color: '#ffcf96', power: 9, far: 8 }); }
      if (R.step) { const [x, z, y] = R.step; S.put('wood', box(1, 1, 1), WOOD, [x, y - .04, z], { s: [1, .07, 1] }).ledge(x, y - .1, z, 1, .1, 1); }
      if (R.sill) { const [x, z, y] = R.sill; S.put('wood', box(1, 1, 1), WOOD, [x, y - .04, z], { s: [.74, .07, 1.1] }).ledge(x, y - .1, z, .8, .1, 1.1); }
      FIT[R.kind](R, P, R.w, R.d, S); for (let i = n0; i < list.length; i++) if (list[i].y1 - list[i].y0 < 1.9) list[i].soft = true; // мебель камеру не толкает
    });
    R.flames = making.fires.map(F => { const [x, z] = [F.x + sin(S.turn * PI / 2) * .04, F.z + cos(S.turn * PI / 2) * .04], f = window.makeFlames(T, [{ x: -.12, y: .12, z: 0, w: .34, h: .5 }, { x: .13, y: .12, z: 0, w: .34, h: .45 }, { x: 0, y: .12, z: .05, w: .42, h: .66 }]); f.position.set(x, F.y, z); scene.add(f); making.lights.push({ x: F.x + sin(S.turn * PI / 2) * .7, y: F.y + .55, z: F.z + cos(S.turn * PI / 2) * .7, first: 50, color: '#ff8a3c', power: 7, far: 7, fire: true, on: () => R.near ? 1 : 0 }); return f; });
    R.meshes = got.meshes; R.boxes = got.boxes; for (const q of got.meshes) scene.add(q); addBoxes(got.boxes); R.sources = making.lights.map(lamps.add); R.ready = true;
  }
  function clear(R) { for (const q of [...R.meshes, ...R.flames]) { scene.remove(q); q.geometry.dispose(); } for (const f of R.flames) f.material.dispose(); removeBoxes(R.boxes); R.sources.forEach(lamps.remove); R.ready = R.near = false; R.meshes = R.boxes = R.flames = R.sources = null; }

  /* двери: на каждый вид две фигуры (левая и правая створка), а поворот у каждой двери свой */
  const M = new T.Matrix4(), A = new T.Matrix4(), B = new T.Matrix4(), kinds = {};
  for (const D of K.doors) (kinds[`${D.look},${D.w},${D.h},${D.round}`] ??= []).push(D);
  const leafMat = K.MATS.face.clone(); leafMat.side = T.DoubleSide; leafMat.polygonOffset = false; leafMat.onBeforeCompile = K.MATS.face.onBeforeCompile;
  // створок две: левая висит на левой петле, правая на правой, и открываются они в разные стороны
  const pose = D => { [1, -1].forEach((s, k) => { M.makeTranslation(D.x, D.y, D.z).multiply(A.makeRotationY(D.yaw)).multiply(B.makeTranslation(-s * (D.w / 2 - .03), 0, 0)).multiply(A.makeRotationY(s * D.a)); D.mesh[k].setMatrixAt(D.i, M); D.mesh[k].instanceMatrix.needsUpdate = true; }); };
  for (const k in kinds) {
    const list = kinds[k], { w, h, look, round } = list[0], R = w / 2 - .03, H = h - .04, gap = .008, c = K.cellOf(look), pair = [1, -1].map(s => {
      const q = new T.Shape(); if (round) q.absarc(0, h / 2, h / 2 - .03, s > 0 ? PI / 2 : -PI / 2, s > 0 ? PI * 1.5 : PI / 2, false);
      else if (s > 0) { q.moveTo(-gap, H); q.absellipse(0, H - R * .8, R, R * .8, PI / 2, PI, false); q.lineTo(-R, .025); q.lineTo(-gap, .025); } else { q.moveTo(gap, .025); q.lineTo(R, .025); q.lineTo(R, H - R * .8); q.absellipse(0, H - R * .8, R, R * .8, 0, PI / 2, false); q.lineTo(gap, H); }
      q.closePath(); const g = new T.ExtrudeGeometry(q, { depth: .05, bevelEnabled: false, curveSegments: 10 }).translate(0, 0, -.025), P = g.attributes.position, U = g.attributes.uv; for (let i = 0; i < P.count; i++) U.setXY(i, c[0] + (P.getX(i) / w + .5) * c[2], c[1] + P.getY(i) / h * c[3]);
      g.setAttribute('color', new T.Float32BufferAttribute(new Float32Array(P.count * 3).fill(1), 3)); g.translate(s * R, 0, 0); const mesh = new T.InstancedMesh(g, leafMat, list.length); mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false; scene.add(mesh); return mesh;
    });
    list.forEach((D, i) => { D.mesh = pair; D.i = i; pose(D); });
  }
  function swing(dt, me) { // кот толкает створки носом, а они потом качаются, пока не успокоятся
    for (const D of K.doors) {
      const dx = me.x - D.x, dz = me.z - D.z; if (abs(dx) + abs(dz) > 5 && !D.a && !D.v) continue; const n = dx * sin(D.yaw) + dz * cos(D.yaw), t = dx * cos(D.yaw) - dz * sin(D.yaw), at = abs(t) < D.w / 2 + .1 && abs(n) < .95 && me.y + .5 > D.y && me.y < D.y + D.h;
      if (at) D.from ||= sign(n) || 1; else D.from = 0; const push = D.from || D.hold, want = D.hold ? D.hold * 1.5 : D.from * 1.4 * ss(.95, .4, abs(n)); D.v += ((want - D.a) * (push ? 160 : 34) - D.v * (push ? 20 : 2.4)) * dt; D.a += D.v * dt; if (!push && abs(D.a) + abs(D.v) < .01) D.a = D.v = 0; pose(D);
    }
  }

  // камера и двери: пока кот в дверях, камера смотрит через проём, а створки распахнуты, чтобы не закрывать кота. Кот отошёл от двери — камера влетает за ним
  function view(o, d, far) {
    let out = far; for (const D of K.doors) {
      D.hold = 0; const dx = o[0] - D.x, dz = o[2] - D.z; if (abs(dx) + abs(dz) > 6) continue;
      const sn = sin(D.yaw), cs = cos(D.yaw), n = dx * sn + dz * cs, v = d[0] * sn + d[2] * cs; if (n * v >= 0) continue; const q = -n / v; if (q > far) continue;
      const t = (dx + d[0] * q) * cs - (dz + d[2] * q) * sn, y = o[1] + d[1] * q - D.y; if (abs(t) > D.w / 2 + .1 || y < -.1 || y > D.h + .1) continue;
      D.hold = -sign(n); out = min(out, q < .5 ? 3.4 - 3 * q : max(1.9, q - .2));
    }
    return out;
  }
  const rooms = K.rooms; let here = null;
  const inside = (R, x, y, z, pad = 0) => { const [a, b] = local(R.S, x, z); return abs(a) < R.w + pad && abs(b) < R.d + pad && y > R.S.y + R.y - .5 && y < R.S.y + R.top - .02; };
  function update(dt, time, me) {
    let left = 1; here = null;
    for (const R of rooms) {
      const dx = me.x - R.S.x, dz = me.z - R.S.z; if (abs(dx) + abs(dz) > 40) { if (R.ready) clear(R); continue; }
      const [a, b] = local(R.S, me.x, me.z), far = max(abs(a) - R.w, abs(b) - R.d), dy = abs(me.y - R.S.y - R.y), close = far < 7 && dy < 3.6;
      if (!R.ready && close && left > 0) { left -= far < 1 ? 0 : 1; build(R); } else if (R.ready && (far > 11 || dy > 6)) clear(R);
      if (!R.ready) continue; R.near = far < .8 && me.y > R.S.y + R.y - .6 && me.y < R.S.y + R.top; if (inside(R, me.x, me.y, me.z)) here = R; for (const f of R.flames) f.material.uniforms.uT.value = time;
    }
    swing(min(dt, .03), me);
  }
  // защита: если мебель вытолкнула кота в стену, а двери рядом нет, возвращаем его в комнату
  function keep(me) {
    if (!here?.ready || me.y < here.S.y + here.y - .5 || me.y > here.S.y + here.top - .02) return; const R = here, S = R.S, [a, b] = local(S, me.x, me.z), w = R.w - .22, d = R.d - .22; if (abs(a) < R.w - .05 && abs(b) < R.d - .05 || hypot(a, b) > R.w + R.d) return;
    if (K.doors.some(D => abs(D.y - me.y) < D.h && hypot(D.x - me.x, D.z - me.z) < D.w / 2 + .6)) return; const [x, z] = S.world(min(w, max(-w, a)), min(d, max(-d, b))); me.x = x; me.z = z;
  }
  // светит ли на кота солнце через окно
  function sunny(x, y, z, sun) {
    if (!here) return false; const S = here.S, a = S.turn * PI / 2, c = Math.round(cos(a)), s = Math.round(sin(a)), [px, pz] = local(S, x, z), dx = sun[0] * c - sun[2] * s, dz = sun[0] * s + sun[2] * c, py = y - S.y;
    return here.holes.some(h => { if (h.door) return false; const X = h.side === 'f' || h.side === 'b', wall = (X ? here.d : here.w) * (h.side === 'f' || h.side === 'r' ? 1 : -1), v = X ? dz : dx; if (v * wall <= 0) return false; const t = (wall - (X ? pz : px)) / v, q = X ? px + dx * t : pz + dz * t, yy = py + sun[1] * t; return abs(q - h.at) < h.w / 2 && yy > h.y0 && yy < h.y1; });
  }
  return { update, view, keep, sunny, rooms, here: () => here, Q, local, add: addBoxes, remove: removeBoxes };
};
