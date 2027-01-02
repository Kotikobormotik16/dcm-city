// Пиратский корабль «Солёный ус» у причала: корпус, палубы, мачты, две каюты и команда котов. Плавать он не умеет: якорь заржавел.
// Каюта капитана — в корме (сзади), каюта команды — на носу. Квест Когтя описан в quest.js.
// x и z внутри корабля считаем от кормы: z = 0 — корма, z = 28 — нос, x = 0 — середина, плюс x — к причалу.
{
  const { min, max, abs, pow, hypot, sin, cos, PI } = Math, clamp = (x, a = 0, b = 1) => min(b, max(a, x)), mix = (a, b, t) => a + (b - a) * t, ss = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
  window.SHIP = {
    x: -7, z: 271, L: 28, deck: 2.1, aft: 4.85, fore: 4.4, // высота палубы, мостика (над каютой капитана) и носовой палубы
    cabin: 7.2, bow: 20,                                   // где кончается каюта капитана и где начинается каюта команды
    gate: [10.7, 12.3],                                    // проход в борту: сюда ведёт трап
    // половина ширины корабля в каждом месте: к носу он сужается
    wide: z => z < 8 ? mix(3.7, 4.4, ss(0, 8, z)) : z < 17 ? 4.4 : 4.4 * max(.04, 1 - pow((z - 17) / 11.2, 2.3)),
    local(x, z) { return [x - this.x, z - this.z]; },
    has(x, z, pad = 0) { const [a, b] = this.local(x, z); return b > -pad && b < this.L + pad && abs(a) < this.wide(clamp(b, 0, this.L)) + pad; },
    // в какой каюте точка: captain, crew или null
    room(x, z, y) { if (!this.has(x, z) || y < this.deck - .3) return null; const b = z - this.z; return b < this.cabin && y < this.aft - .3 ? 'captain' : b > this.bow && y < this.fore - .3 ? 'crew' : null; },
  };
}

window.buildShip = (T, K, night) => {
  const { PI, sin, cos, min, max, abs, hypot, atan2, floor } = Math, A = window.SHIP, { deck: D, aft: AFT, fore: FORE, cabin: CAB, bow: BOW, L, wide, gate: [G0, G1] } = A;
  const ss = (a, b, x) => { const t = min(1, max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, mix = (a, b, t) => a + (b - a) * t;
  const HULL = '#5d4331', DARK = '#3b2a20', TRIM = '#8a6a34', PLANK = ['#8d7558', '#846c50', '#967d5f', '#7c664c'], THICK = .16, list = [], doors = [];
  const S = K.site(A.x, A.z, 0, 0), R = K.site(A.x, A.z, 1, 0); // R — то же место, но повёрнутое: в нём горки идут вдоль корабля
  // лист: точки f(i, j) соединяем треугольниками. Так получаются гнутые борта
  const sheet = (ni, nj, f, flip) => { const P = [], I = []; for (let j = 0; j <= nj; j++) for (let i = 0; i <= ni; i++) P.push(...f(i / ni, j / nj)); for (let j = 0; j < nj; j++) for (let i = 0; i < ni; i++) { const a = j * (ni + 1) + i, b = a + 1, c = a + ni + 1, d = c + 1; flip ? I.push(a, c, b, b, c, d) : I.push(a, b, c, b, d, c); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); return g; };
  const put = (mat, g, color, o) => S.put(mat, g, color, [0, 0, 0], o);
  const rod = (mat, color, a, b, r, n = 6, r2 = r) => { // палка или верёвка от точки a до точки b
    const d = new T.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), h = d.length(), e = new T.Euler().setFromQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize())); S.put(mat, K.cyl(r2, r, +h.toFixed(2), n), color, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], { r: [e.x, e.y, e.z], ao: false });
  };
  // борт от z0 до z1 и от y0 до y1: наружная сторона, внутренняя, верх и торцы
  function side(s, z0, z1, y0, y1, color, { off = 0, thick = THICK, inner = true, mat = 'wood' } = {}) {
    const n = Math.ceil((z1 - z0) / .5), z = u => mix(z0, z1, u), o = u => s * (wide(z(u)) + off), i = u => s * max(.01, wide(z(u)) + off - thick);
    put(mat, sheet(n, 1, (u, v) => [o(u), mix(y0, y1, v), z(u)], s > 0), color); if (inner) put(mat, sheet(n, 1, (u, v) => [i(u), mix(y0, y1, v), z(u)], s < 0), color);
    put(mat, sheet(n, 1, (u, v) => [mix(i(u), o(u), v), y1, z(u)], s > 0), color); put(mat, sheet(n, 1, (u, v) => [mix(i(u), o(u), v), y0, z(u)], s < 0), color);
    for (const u of [0, 1]) put(mat, sheet(1, 1, (a, b) => [mix(i(u), o(u), a), mix(y0, y1, b), z(u)], (s > 0) === (u === 0)), color);
  }
  const wall = (s, z0, z1, y0, y1) => { const n = Math.ceil((z1 - z0) / .7), d = (z1 - z0) / n; for (let k = 0; k < n; k++) { const a = z0 + k * d, w = min(wide(a), wide(a + d)) - THICK, o = max(wide(a), wide(a + d)) + .1; S.solid(s * (w + o) / 2, y0, a + d / 2, o - w, y1 - y0, d + .04); } };
  // палуба: доски вдоль корабля, а под ними сплошной настил
  function floorOf(y, z0, z1, { thick = .15, under = false, full = false } = {}) {
    const n = Math.ceil((z1 - z0) / .5); put('wood', sheet(n, 2, (u, v) => [mix(-1, 1, v) * (wide(mix(z0, z1, u)) - .04), y - .03, mix(z0, z1, u)], false), '#4a3a2c', { ao: false }); if (under) put('wood', sheet(n, 2, (u, v) => [mix(-1, 1, v) * (wide(mix(z0, z1, u)) - .04), y - thick, mix(z0, z1, u)], true), '#6d5a45', { ao: false });
    for (let i = -14; i <= 14; i++) { const x = i * .3; let a = null, b = null; for (let z = z0; z <= z1 + 1e-6; z += .1) if (wide(z) - THICK >= abs(x) + .1) { a ??= z; b = z; } if (b - a > .4) S.put('wood', K.box(+(b - a).toFixed(1), .04, .285), PLANK[(i * 7 + 98) % 4], [x, y - .02, (a + b) / 2], { r: [0, PI / 2, 0], ao: false }); }
    const m = Math.ceil((z1 - z0) / .7), d = (z1 - z0) / m; for (let k = 0; k < m; k++) { const w = min(wide(z0 + k * d), wide(z0 + (k + 1) * d)); S.solid(0, full ? -4 : y - thick, z0 + (k + .5) * d, w * 2, full ? y + 4 : thick, d + .04); } // куски чуть заходят друг на друга, чтобы не было щелей
  }
  // лестница вдоль корабля: внизу от (za, ya), вверху у (zb, yb), а там маленькая площадка до z2
  function stairs(x, za, ya, zb, yb, z2) {
    const n = Math.round((yb - ya) / .2), w = 1.3; for (let i = 0; i < n; i++) { const k = (i + .5) / n; S.put('wood', K.box(w, .06, .36), PLANK[i % 4], [x, mix(ya, yb, k) + .02, mix(za, zb, k)]); }
    for (const s of [-1, 1]) { rod('wood', DARK, [x + s * (w / 2), ya - .02, za], [x + s * (w / 2), yb - .06, zb], .07, 5); rod('rope', '#a8946c', [x + s * (w / 2), ya + .75, za], [x + s * (w / 2), yb + .75, zb], .025, 5); rod('wood', DARK, [x + s * (w / 2), ya, za], [x + s * (w / 2), ya + .85, za], .045, 6); }
    R.slant(-za, -zb, ya, yb, x, w); S.box('wood', PLANK[1], x, yb - .1, (zb + z2) / 2, w + .1, .1, abs(z2 - zb) + .02).ledge(x, yb - .12, (zb + z2) / 2, w + .1, .12, abs(z2 - zb) + .1); for (const s of [-1, 1]) S.box('wood', DARK, x + s * .58, ya, zb, .1, yb - ya - .1, .1);
  }

  K.aside(4242, 0, () => {
    const { box, cyl, ball, ring, tiny, rnd } = K;
    /* ---------- корпус ---------- */
    const keel = z => -1.7 + 2.9 * ss(22, 28.4, z) + 1.1 * ss(3.5, 0, z), form = (z, v) => { const y = mix(keel(z), D, v), k = min(1, (y - keel(z)) / (1.3 - keel(z))); return [wide(z) * (.1 + .9 * pow_(sin(max(0, k) * PI / 2), .6)), y, z - ss(20, 28, z) * (D - y) * .55]; };
    function pow_(a, b) { return Math.pow(max(0, a), b); }
    for (const s of [-1, 1]) put('wood', sheet(44, 9, (u, v) => { const [x, y, z] = form(u * L, v); return [s * x, y, z]; }, s > 0), HULL, { span: 2.4 }); put('wood', sheet(8, 8, (u, v) => { const [x, y] = form(0, v); return [(u * 2 - 1) * x, y, 0]; }, true), HULL, { span: 2.4 });
    // дно и форштевень — толстый брус, где борта сходятся на носу. Без них спереди видно щель
    put('wood', sheet(2, 56, (u, v) => { const [x, y, z] = form(v * L, 0); return [(u * 2 - 1) * x, y, z]; }, false), DARK, { ao: false });
    { const k0 = keel(L) - .12, top = FORE + .8, w = wide(L) + .1; put('wood', sheet(3, 12, (u, v) => { const y = mix(k0, top, v), i = Math.round(u * 3); return [(i < 2 ? -1 : 1) * w, y, L - max(0, D - y) * .55 + (i === 0 || i === 3 ? -.45 : .12)]; }, false), DARK); S.box('wood', DARK, 0, top - .08, L - .165, w * 2, .1, .57); }
    for (const s of [-1, 1]) {
      for (const [a, b, y] of s > 0 ? [[0, G0, D + .85], [G1, L, D + .85]] : [[0, L, D + .85]]) side(s, a, b, D - .02, y, '#6b4d38'); wall(s, CAB, s > 0 ? G0 : BOW, D, D + .85); if (s > 0) wall(s, G1, BOW, D, D + .85);
      side(s, 0, CAB, D + .85, AFT + .75, '#6b4d38'); wall(s, 0, CAB, D, AFT + .75); side(s, BOW, L, D + .85, FORE + .7, '#6b4d38'); wall(s, BOW, L, D, FORE + .7);
      // полосы вдоль борта и поручни
      put('wood', sheet(56, 3, (u, v) => { const j = Math.round(v * 3), y = j < 2 ? 1.35 : 1.55, k = keel(u * L), [x, , z] = form(u * L, (y - k) / (D - k)); return [s * (x + (j === 1 || j === 2 ? .06 : -.02)), y, z]; }, s > 0), TRIM); side(s, 0, L, D - .1, D + .04, DARK, { off: .07, thick: .1, inner: false }); side(s, 0, CAB, AFT - .18, AFT - .02, TRIM, { off: .05, thick: .06, inner: false }); side(s, BOW, L, FORE - .18, FORE - .02, TRIM, { off: .05, thick: .06, inner: false });
      for (const [a, b, y] of [...(s > 0 ? [[CAB, G0], [G1, BOW]] : [[CAB, BOW]]).map(q => [...q, D + .85]), [0, CAB, AFT + .75], [BOW, L, FORE + .7]]) side(s, a, b, y, y + .08, DARK, { off: .07, thick: .3 });
    }
    floorOf(D, 0, L, { full: true }); floorOf(AFT, 0, CAB, { under: true }); floorOf(FORE, BOW, L, { under: true });
    for (const [z, y] of [[1.6, AFT], [3.5, AFT], [5.4, AFT], [21.7, FORE], [23.4, FORE]]) S.box('wood', '#5a4634', 0, y - .31, z, wide(z) * 2 - .36, .16, .2); // балки под потолком

    /* ---------- корма: окна каюты, название ---------- */
    const W0 = wide(0), WIN = [-2.44, -1.22, 0, 1.22, 2.44], wy0 = 3.05, wy1 = 4.1, ww = .84;
    const back = (x, y, w, h, c = '#6b4d38') => S.box('wood', c, x, y, .1, w, h, .2); back(0, D - .02, W0 * 2 - .1, wy0 - D + .02); back(0, wy1, W0 * 2 - .1, AFT + .75 - wy1); S.solid(0, D, .08, W0 * 2, AFT + .75 - D, .26);
    const edge = [-W0 + .05, ...WIN.flatMap(x => [x - ww / 2, x + ww / 2]), W0 - .05]; for (let i = 0; i < edge.length; i += 2) back((edge[i] + edge[i + 1]) / 2, wy0, edge[i + 1] - edge[i], wy1 - wy0);
    for (const x of WIN) { S.put('glass', box(ww, wy1 - wy0, .02), '#a9c4cc', [x, (wy0 + wy1) / 2, .1], { ao: false }); tiny(() => { S.box('wood', TRIM, x, wy0, .1, .04, wy1 - wy0, .06).box('wood', TRIM, x, 3.6, .1, ww, .04, .06); for (const z of [-.03, .23]) S.box('wood', TRIM, x, wy0 - .07, z, ww + .14, .07, .08).box('wood', TRIM, x, wy1, z, ww + .14, .07, .08); }); }
    S.box('wood', DARK, 0, AFT + .75, .1, W0 * 2 + .2, .09, .34); for (const s of [-1, 1]) S.put('wood', ball(.17, 10), TRIM, [s * (W0 - .05), AFT + .98, .1]);

    /* ---------- переборки: стены кают со стороны палубы. В каждой проём и два круглых окна ---------- */
    for (const [z, top, dw, dh, out] of [[CAB - .1, AFT - .03, 1.5, 1.95, 1], [BOW + .1, FORE - .03, 1.5, 1.75, -1]]) {
      const w = wide(z) - .1, y = D - .02; for (const s of [-1, 1]) { S.box('wood', '#715340', s * (dw / 2 + w) / 2, y, z, w - dw / 2, top - y, .2).solid(s * (dw / 2 + w) / 2, y, z, w - dw / 2, top - y, .2); for (const q of [1, -1]) S.disc('round', s * (s * out > 0 ? 1.75 : 1.75), D + 1.35, z + q * .1, .3, q > 0 ? 0 : PI, TRIM, K.lit(1)); S.box('wood', DARK, s * (dw / 2 + .06), y, z, .13, dh + .1, .27); }
      S.box('wood', '#715340', 0, D + dh, z, dw, top - D - dh, .2).solid(0, D + dh, z, dw, top - D - dh, .2).box('wood', DARK, 0, D + dh, z, dw + .25, .12, .27);
    }
    stairs(-3.48, 12.2, D, 8.05, AFT, CAB); stairs(3.3, 15.1, D, 19.15, FORE, BOW);
    // перила мостика и носовой палубы: у лестницы проход
    for (const [z, y, a, b] of [[CAB - .08, AFT, -2.75, wide(CAB) - .12], [BOW + .08, FORE, -wide(BOW) + .12, 2.6]]) { S.box('wood', DARK, (a + b) / 2, y + .68, z, b - a, .08, .16).solid((a + b) / 2, y, z, b - a, .76, .14); K.soft(); /* камера перила не замечает */ const n = Math.round((b - a) / .42); for (let i = 0; i <= n; i++) S.put('wood', cyl(.035, .055, .68, 7), '#7a5f45', [mix(a + .05, b - .05, i / n), y + .34, z]); }

    /* ---------- трап с причала ---------- */
    { const z = (G0 + G1) / 2, xa = .1 - A.x, xe = wide(z), xb = xe + .75, ya = 1.05, yb = D, len = hypot(xa - xb, yb - ya), a = atan2(yb - ya, xa - xb); S.put('wood', box(len, .08, 1.4), '#85705a', [(xa + xb) / 2, (ya + yb) / 2, z], { r: [0, 0, -a] }); for (let i = 1; i < 9; i++) S.put('wood', box(.05, .035, 1.3), '#5a4838', [mix(xa, xb, i / 9), mix(ya, yb, i / 9) + .05, z], { r: [0, 0, -a], ao: false }); S.slant(xa, xb, ya, yb, z, 1.4); S.box('wood', '#85705a', (xb + xe) / 2 - .08, yb - .08, z, xb - xe + .2, .08, 1.4).ledge((xb + xe) / 2 - .05, yb - .1, z, xb - xe + .14, .1, 1.4); // наверху ровная площадка, иначе кот упрётся в край палубы
      for (const s of [-1, 1]) { const q = z + s * .72, n = 6; for (let i = 1; i < n; i++) { const a = mix(xa, xb, i / n), b = mix(xa, xb, (i + 1) / n); S.solid((a + b) / 2, .75, q, a - b, mix(ya, yb, (i + 1) / n) + .25 - .75, .08); K.soft(); } for (const k of [.04, .5, .96]) rod('wood', DARK, [mix(xa, xb, k), mix(ya, yb, k), q], [mix(xa, xb, k), mix(ya, yb, k) + .7, q], .035, 6); rod('rope', '#a8946c', [mix(xa, xb, .04), ya + .7, q], [mix(xa, xb, .96), yb + .66, q], .025, 5); } } // верёвочные перила: под трап сбоку не зайти

    /* ---------- мачты, реи, верёвки ---------- */
    for (const [z, h, r] of [[14, 16.4, .25], [22.6, 13.2, .2]]) { S.put('wood', cyl(r * .6, r, h - D, 12), '#7a6249', [0, (h + D) / 2, z]).round(0, D, z, r, 6); K.soft(); /* камера мачту не замечает */ tiny(() => { for (const y of [D + .5, D + 2.1, D + 4]) S.put('steel', cyl(r * 1.03, r * 1.05, .1, 12), '#55504a', [0, y, z]); }); }
    const yard = (y, z, w) => rod('wood', '#66523d', [-w, y, z], [w, y, z], .1, 8); yard(10.6, 14.32, 4.1); yard(14, 14.25, 2.9); yard(9.9, 22.88, 3.4);
    for (const [y, z, w] of [[14, 14.3, 2.7], [9.9, 22.93, 3.2]]) for (let i = 0; i < 9; i++) S.put('cloth', ball(1, 9), '#b9ae95', [mix(-w, w, (i + .5) / 9), y - .2, z + .04], { s: [w / 7.2, .2, .2], ao: false }); // свёрнутые паруса
    S.put('wood', cyl(.72, .58, .12, 14), '#6b543e', [0, 12, 14]).put('wood', cyl(.85, .85, .07, 14), DARK, [0, 12.66, 14]); for (let i = 0; i < 12; i++) S.box('wood', '#7a6249', sin(i * PI / 6) * .74, 12.05, 14 + cos(i * PI / 6) * .74, .09, .62, .09); // «воронье гнездо»: отсюда смотрят вдаль
    rod('wood', '#6b543e', [0, 3.9, 25.6], [0, 6.9, 33], .2, 10, .1); // бушприт: мачта, которая торчит вперёд
    tiny(() => {
      for (const s of [-1, 1]) for (const [z, y, n] of [[14, 11.9, 4], [22.6, 9.8, 3]]) { // ванты: верёвочные лестницы к мачтам
        const at = (i, k) => { const q = z - .9 + i * .62, top = z > 20 ? FORE + .74 : D + .9; return [s * mix(wide(q) - .05, .22, k), mix(top, y, k), mix(q, z, k)]; }; for (let i = 0; i < n; i++) rod('rope', '#4a4036', at(i, 0), at(i, 1), .022, 4); for (let k = .07; k < .85; k += .075) rod('rope', '#5a4e40', at(0, k), at(n - 1, k), .012, 4);
      }
      for (const [a, b] of [[[0, 16.1, 14], [0, 13, 22.6]], [[0, 12.9, 22.6], [0, 6.8, 32.8]], [[0, 9.7, 22.6], [0, 5.6, 30]], [[0, 16, 14], [0, 5.6, .3]], [[-4, 10.6, 14.3], [-3.6, 5.6, 5]], [[4, 10.6, 14.3], [3.6, 5.6, 5]], [[-3.3, 9.9, 22.9], [0, 12.8, 22.6]], [[3.3, 9.9, 22.9], [0, 12.8, 22.6]], [[-4, 10.6, 14.3], [0, 13.6, 14]], [[4, 10.6, 14.3], [0, 13.6, 14]]]) rod('rope', '#4a4036', a, b, .018, 4);
      // швартовы: канаты держат корабль у причала
      for (const [z, q] of [[3, 1], [18.5, 20.5]]) { const x0 = wide(z) + .02, x1 = -1.35 - A.x, P = []; for (let i = 0; i <= 8; i++) { const k = i / 8; P.push([mix(x0, x1, k), mix(D + .5, 1.3, k) - sin(k * PI) * .3, mix(z, q, k)]); } put('rope', K.tube(P, .045, 14, 6), '#9a875f', { ao: false }); S.put('steel', cyl(.14, .11, .42, 12), '#3f4244', [x1, 1.26, q]).put('steel', cyl(.19, .17, .07, 12), '#3f4244', [x1, 1.48, q]).round(x1, 1.05, q, .17, .45).put('rope', ring(.15, .045, 14, 6), '#9a875f', [x1, 1.24, q], { r: [PI / 2, 0, 0] }); }
    });
    for (const s of [-1, 1]) { const x = s * (wide(23) + .2); rod('steel', '#4a4f52', [x, 3.5, 23], [x, 1.5, 23], .06, 8); S.put('steel', ring(.13, .035, 14, 6), '#4a4f52', [x, 3.62, 23], { r: [0, PI / 2, 0] }); rod('steel', '#4a4f52', [x, 3.25, 22.6], [x, 3.25, 23.4], .045, 6); for (const q of [-1, 1]) rod('steel', '#7a4a34', [x, 1.5, 23], [x, 1.95, 23 + q * .55], .07, 6, .02); } // якоря: ржавые

    /* ---------- что лежит на палубе ---------- */
    const barrel = (x, y, z, c = '#7d6248', k = 1) => { S.put('wood', K.lathe('keg', [[0, 0], [.27, 0], [.35, .25], [.37, .42], [.35, .6], [.27, .84], [0, .84]], 18), c, [x, y, z], { s: k }); tiny(() => { for (const [h, r] of [[.17, .33], [.68, .335]]) S.put('steel', ring(r, .018, 20, 5), '#4a4744', [x, y + h * k, z], { r: [PI / 2, 0, 0], s: k }); }); S.round(x, y, z, .36 * k, .84 * k); };
    const crate = (x, y, z, s, r = 0) => { S.put('wood', box(s, s, s), '#8a7254', [x, y + s / 2, z], { r: [0, r, 0] }); tiny(() => { for (const q of [-1, 1]) for (const h of [.08, .92]) S.put('wood', box(s + .04, s * .13, .05), '#6a563f', [x + sin(r) * q * s / 2, y + h * s, z + cos(r) * q * s / 2], { r: [0, r, 0] }).put('wood', box(.05, s * .13, s + .04), '#6a563f', [x + cos(r) * q * s / 2, y + h * s, z - sin(r) * q * s / 2], { r: [0, r, 0] }); }); S.solid(x, y, z, s * 1.05, s, s * 1.05); };
    const coil = (x, y, z, r = .3) => { for (let i = 0; i < 4; i++) S.put('rope', ring(r - (i % 2) * .03, .045, 18, 6), '#a08c64', [x, y + .05 + i * .08, z], { r: [PI / 2, 0, 0] }); S.round(x, y, z, r, .32); };
    const gun = (x, z, s) => { const y = D + .5; S.put('steel', cyl(.12, .19, 1.35, 16), '#2d3033', [x + s * .25, y, z], { r: [0, 0, -s * PI / 2] }).put('steel', cyl(.155, .155, .1, 16), '#2d3033', [x + s * .9, y, z], { r: [0, 0, -s * PI / 2] }).put('steel', ball(.09, 10), '#2d3033', [x - s * .5, y, z]).box('wood', '#6b3f30', x, D + .14, z, .95, .2, .44).box('wood', '#6b3f30', x - s * .2, D + .3, z, .5, .12, .44); for (const a of [-.32, .32]) for (const b of [-1, 1]) S.put('wood', cyl(.13, .13, .07, 14), '#4a382b', [x + a, D + .13, z + b * .25], { r: [PI / 2, 0, 0] }); S.solid(x, D, z, 1.3, .68, .6); S.put('plain', box(.04, .5, .55), '#17120f', [s * (wide(z) + .012), y, z], { ao: false }); };
    gun(-3.5, 14.4, -1); gun(-3.5, 17.2, -1); gun(3.5, 9.2, 1); tiny(() => { for (const [x, z] of [[-3.1, 15.6], [-2.9, 15.75], [-3.05, 15.9]]) S.put('steel', ball(.11, 10), '#26292b', [x, D + .1, z]); });
    barrel(-2.4, D, 7.75); barrel(2.35, D, 7.7, '#8a5a42'); crate(-3.6, D, 9.1, .75, .1); crate(3.75, D, 13.1, .6, .05); barrel(1.5, D, 19.3); barrel(.95, D, 19.45, '#6a5a44', .8); crate(-3.4, D, 19.2, .8, .05); crate(-3.4, D + .8, 19.25, .55, .3); coil(-2.35, D, 19.3); coil(3.6, AFT, .9); coil(-2.9, AFT, 1, .26);
    // люк с решёткой и шпиль, которым поднимают якорь
    S.box('wood', DARK, -.3, D, 17, 1.9, .24, 1.7, true).box('plain', '#14100d', -.3, D + .2, 17, 1.6, .05, 1.4); for (let i = 0; i < 7; i++) S.box('wood', '#7a6249', -.3 - .72 + i * .24, D + .22, 17, .07, .06, 1.42); for (let i = 0; i < 6; i++) S.box('wood', '#7a6249', -.3, D + .225, 17 - .6 + i * .24, 1.62, .06, .07);
    S.put('wood', cyl(.3, .36, .8, 12), '#6b543e', [0, FORE + .4, 25]).round(0, FORE, 25, .38, .85); for (let i = 0; i < 4; i++) { const a = i * PI / 4; rod('wood', '#8a7254', [-cos(a) * .85, FORE + .68, 25 - sin(a) * .85], [cos(a) * .85, FORE + .68, 25 + sin(a) * .85], .035, 6); }
    tiny(() => { S.put('steel', cyl(.2, .15, .3, 14), '#6a7072', [1.9, D + .15, 9.1]).put('plain', cyl(.18, .18, .02, 14), '#4f7f92', [1.9, D + .27, 9.1]); rod('wood', '#9a8260', [2.35, D + .1, 8.9], [2.7, D + 1.35, 8.2], .025, 6); S.put('rope', ball(.16, 8), '#b8ac90', [2.33, D + .1, 8.92], { s: [1, .7, 1] }); }); S.round(1.9, D, 9.1, .2, .3);
    // штурвал на мостике
    { const z = 5.3, y = AFT + .78; S.box('wood', '#6b543e', 0, AFT, z, .34, .62, .3).round(0, AFT, z, .36, 1.1); const wheel = (r, t, c) => S.put('wood', ring(r, t, 26, 7), c, [0, y, z - .22]); wheel(.48, .045, '#7a5c3c'); wheel(.16, .05, TRIM); for (let i = 0; i < 4; i++) { const a = i * PI / 4 + .2; rod('wood', '#8a6a48', [-cos(a) * .66, y - sin(a) * .66, z - .22], [cos(a) * .66, y + sin(a) * .66, z - .22], .026, 6); } }
    // фонари: два на корме, на мачте, над дверями
    const lantern = (x, y, z) => tiny(() => S.put('glow', cyl(.1, .1, .22, 8), '#ffcf86', [x, y, z], { ao: false }).put('steel', cyl(.03, .15, .12, 8), '#4a4033', [x, y + .17, z]).put('steel', cyl(.13, .13, .04, 8), '#4a4033', [x, y - .13, z]));
    for (const s of [-1, 1]) { rod('steel', '#4a4033', [s * 2.6, AFT + .8, .1], [s * 2.6, AFT + 1.3, -.1], .03, 6); lantern(s * 2.6, AFT + 1.5, -.1); } lantern(.42, D + 2.1, 14); lantern(0, D + 2.25, CAB + .2);

    /* ---------- каюта капитана ---------- */
    for (const [w, d, c, h] of [[2.9, 3.5, '#7a2f2a', .01], [2.5, 3.1, '#b08a4a', .016], [2.35, 2.95, '#8a3a32', .022]]) S.box('cloth', c, 0, D + h - .01, 2.95, w, .012, d); // ковёр
    S.box('wood', '#4f3a2b', 0, D, 1.35, 1.25, .14, 1).solid(0, D, 1.35, 1.25, .14, 1).put('cloth', K.rbox(1.1, .16, .86, .07), '#5b2f4a', [0, D + .2, 1.35]); // подушка капитана
    { const x = -2.35, z = 3.2, y = D + .66; S.box('wood', '#6b4d35', x, y - .08, z, 1.25, .08, 2.3); for (const a of [-.5, .5]) for (const b of [-.98, .98]) S.box('wood', '#553c2a', x + a, D, z + b, .12, .6, .12); S.solid(x, D, z, 1.25, .66, 2.3);
      tiny(() => { S.put('plain', cyl(.05, .06, .16, 10), '#e8dcc0', [x - .35, y + .08, z - .9]).put('glow', ball(.035, 8), '#ffd27a', [x - .35, y + .2, z - .9], { s: [1, 1.8, 1], ao: false }); S.put('steel', cyl(.13, .13, .05, 18), TRIM, [x + .3, y + .03, z + .85]).put('plain', cyl(.1, .1, .01, 18), '#e8e0cc', [x + .3, y + .06, z + .85]); S.put('steel', cyl(.09, .07, .2, 12), '#8a8f92', [x - .2, y + .1, z + .9]); for (let i = 0; i < 9; i++) S.put('steel', cyl(.045, .045, .012, 10), '#d8a83a', [x + .35 + (i % 3) * .06, y + .01 + (i % 4) * .013, z - .85 + (i % 2) * .08]); }); }
    // сундук с искрами, сундук поменьше и бочка
    { const x = 2.55, z = .85; S.box('wood', '#6e4b30', x, D, z, 1.1, .5, .62, true); for (const s of [-.42, .42]) S.box('steel', TRIM, x + s, D, z, .08, .51, .65); S.put('wood', cyl(.31, .31, 1.1, 14), '#5f4029', [x, D + .68, z - .38], { r: [0, 0, PI / 2], s: [1, 1, .55] }); for (let i = 0; i < 26; i++) S.put('glow', ball(.055, 6), ['#ffae3a', '#ff8f2a', '#ffd07a'][i % 3], [x - .45 + rnd() * .9, D + .5 + rnd() * .09, z - .2 + rnd() * .42], { ao: false }); }
    { const x = -2.7, z = .9; S.box('wood', '#5a4430', x, D, z, .9, .42, .6, true).put('wood', cyl(.3, .3, .9, 14), '#6a5038', [x, D + .42, z], { r: [0, 0, PI / 2], s: [.55, 1, 1] }); for (const s of [-.3, .3]) S.box('steel', '#4a4744', x + s, D, z, .07, .43, .62); } barrel(-3.1, D, 6.5); barrel(-2.35, D, 6.65, '#8a5a42', .8);
    // кровать капитана
    { const x = 3.1, z = 5.55; S.box('wood', '#5f4631', x, D, z, 1.5, .34, 2.3, true).put('cloth', K.rbox(1.3, .2, 2.1, .08), '#c9bea4', [x, D + .42, z]).put('cloth', K.rbox(1.34, .1, 1.4, .04), '#3f5a6b', [x, D + .5, z - .3]).put('cloth', K.rbox(.9, .18, .42, .08), '#e4dcc8', [x, D + .58, z + .8]).solid(x, D, z, 1.3, .54, 2.1); }
    // полка с книгами и рыбий скелет — память о лучшем ужине
    tiny(() => { const x = -wide(3) + THICK; S.box('wood', '#5f4631', x + .14, D + 2.02, 4.9, .26, .05, 1.5); for (let i = 0; i < 11; i++) S.box('plain', ['#7a3b30', '#3f5a4b', '#8a6a34', '#40506b'][i % 4], x + .13, D + 2.07, 4.3 + i * .1, .18, .24 + (i * 7 % 3) * .03, .075);
      const y = D + 1.5, bone = '#e0d9c6'; S.box('wood', '#4f3a2b', x + .02, y - .34, 3.1, .05, .68, 1.7); S.put('plain', box(.03, .035, 1.05), bone, [x + .08, y, 3.1], { ao: false }); for (let i = 0; i < 7; i++) S.put('plain', box(.025, .4 - i * .045, .03), bone, [x + .08, y, 2.82 + i * .12], { r: [.25, 0, 0], ao: false }); S.put('plain', ball(.14, 12), bone, [x + .1, y, 2.56], { s: [.35, 1, 1.2], ao: false }).put('plain', ball(.03, 8), '#1c1a18', [x + .15, y + .04, 2.53], { ao: false }); for (const q of [-1, 1]) S.put('plain', box(.025, .24, .05), bone, [x + .08, y + q * .09, 3.68], { r: [q * .7, 0, 0], ao: false }); });
    lantern(0, AFT - .75, 3.3); tiny(() => rod('steel', '#4a4033', [0, AFT - .35, 3.3], [0, AFT - .55, 3.3], .015, 5));
    { const x = .95, z = 1.55; S.put('plain', cyl(.24, .17, .05, 18), '#8fa3ad', [x, D + .03, z]).put('plain', box(.26, .012, .02), '#e0d9c6', [x, D + .07, z], { r: [0, .6, 0], ao: false }); for (let i = 0; i < 4; i++) S.put('plain', box(.014, .012, .11 - i * .02), '#e0d9c6', [x - .06 + i * .045, D + .075, z + .04 - i * .03], { r: [0, .6, 0], ao: false }); } // пустая тарелка: рыба кончилась

    /* ---------- каюта команды ---------- */
    for (const s of [-1, 1]) { const x = s * 2.2, P = (u, v) => [x + (v - .5) * .95, D + .95 - .42 * sin(u * PI) + .5 * (1 - sin(u * PI)) + abs(v - .5) * .5 * sin(u * PI), 21 + u * 2.3]; put('cloth', sheet(12, 6, P, false), s > 0 ? '#a39272' : '#7f8a78'); tiny(() => { for (const [u, z] of [[0, 20.3], [1, 24]]) for (const v of [0, .5, 1]) rod('rope', '#a08c64', P(u, v), [x, D + 1.95, z], .012, 4); }); } // гамаки
    barrel(0, D, 25.2); barrel(-.75, D, 24.9, '#8a5a42', .85); barrel(.7, D, 24.85, '#6a5a44', .85); tiny(() => { for (const [x, z, c] of [[-.1, 25.1, '#8a8f92'], [.1, 25.3, '#a8633f']]) S.put('steel', cyl(.08, .065, .15, 12), c, [x, D + .92, z]); }); lantern(0, FORE - .6, 22.2);
  });

  /* ---------- рисунки: кошачий череп, название, карта ---------- */
  const draw = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t; };
  const skull = (g, x, y, k, color, hole) => { // голова кота и две рыбьи кости крест-накрест
    g.save(); g.translate(x, y); g.scale(k, k); g.lineCap = g.lineJoin = 'round'; g.strokeStyle = g.fillStyle = color;
    for (const s of [-1, 1]) { g.save(); g.translate(0, 62); g.rotate(s * .42); g.lineWidth = 11; g.beginPath(); g.moveTo(-118, 0); g.lineTo(104, 0); g.stroke(); g.lineWidth = 8; for (let i = 0; i < 6; i++) { const q = 66 - i * 9; for (const a of [-86 + i * 13]) { g.beginPath(); g.moveTo(a, -q * .5); g.lineTo(a + 8, q * .5); g.stroke(); } } g.beginPath(); g.moveTo(100, 0); g.lineTo(140, -30); g.lineTo(128, 0); g.lineTo(140, 30); g.closePath(); g.fill(); g.restore(); }
    g.lineWidth = 16; g.strokeStyle = hole; const head = () => { g.beginPath(); g.moveTo(-78, -20); g.lineTo(-84, -112); g.lineTo(-34, -72); g.quadraticCurveTo(0, -82, 34, -72); g.lineTo(84, -112); g.lineTo(78, -20); g.quadraticCurveTo(82, 30, 40, 42); g.lineTo(34, 72); g.lineTo(-34, 72); g.lineTo(-40, 42); g.quadraticCurveTo(-82, 30, -78, -20); g.closePath(); }; head(); g.stroke(); g.fill();
    g.fillStyle = hole; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(s * 34, -12, 19, 24, s * .35, 0, 7); g.fill(); } g.beginPath(); g.moveTo(-10, 22); g.lineTo(10, 22); g.lineTo(0, 36); g.closePath(); g.fill(); for (const a of [-17, 0, 17]) g.fillRect(a - 2.5, 48, 5, 26); g.restore();
  };
  const cloth = (map, o = {}) => new T.MeshStandardMaterial({ map, roughness: .95, side: T.DoubleSide, ...o }), place = (m, x, y, z) => { m.position.set(A.x + x, y, A.z + z); list.push(m); return m; };
  const sail = new T.Mesh(new T.PlaneGeometry(7.6, 4.5, 16, 10), cloth(draw(1024, 606, (g, w, h) => { g.fillStyle = '#d3c8ae'; g.fillRect(0, 0, w, h); for (let i = 0; i < 9; i++) { g.fillStyle = i % 2 ? 'rgba(90,70,40,.10)' : 'rgba(255,250,235,.12)'; g.fillRect(i * w / 9, 0, w / 9, h); g.fillStyle = 'rgba(70,55,35,.35)'; g.fillRect(i * w / 9, 0, 2, h); } for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(90,70,45,${.02 + (i % 5) * .012})`; g.beginPath(); g.arc((i * 397) % w, (i * 211) % h, 6 + i % 37, 0, 7); g.fill(); } g.fillStyle = '#8f8467'; for (const [x, y, a] of [[130, 430, .2], [820, 120, -.15]]) { g.save(); g.translate(x, y); g.rotate(a); g.fillRect(0, 0, 90, 74); g.strokeStyle = '#4a4030'; g.setLineDash([8, 7]); g.lineWidth = 3; g.strokeRect(5, 5, 80, 64); g.restore(); } skull(g, w / 2, h / 2 - 4, 2.05, '#26211c', '#d3c8ae'); })));
  sail.castShadow = sail.receiveShadow = true; place(sail, 0, 8.3, 14.45);
  { const P = sail.geometry.attributes.position, q = P.array; for (let i = 0; i < P.count; i++) { const u = q[i * 3] / 7.6, v = q[i * 3 + 1] / 4.5 + .5; q[i * 3] *= 1 + .05 * (1 - v); q[i * 3 + 1] += .32 * (1 - v) * (1 - 4 * u * u); q[i * 3 + 2] = 1.05 * cos(u * PI) * sin(v * PI * .82 + .12) * .9; } sail.geometry.computeVertexNormals(); }
  const flag = new T.Mesh(new T.PlaneGeometry(1.9, 1.2, 14, 6).translate(.95, 0, 0), cloth(draw(512, 324, (g, w, h) => { g.fillStyle = '#15161a'; g.fillRect(0, 0, w, h); skull(g, w / 2, h / 2, 1.12, '#e8e2d2', '#15161a'); }))); flag.castShadow = true; place(flag, .12, 16.3, 14); flag.rotation.y = -.5; const still = flag.geometry.attributes.position.array.slice();
  { const pole = new T.Mesh(new T.CylinderGeometry(.03, .05, 1.4, 6), new T.MeshStandardMaterial({ color: '#5a4836' })); place(pole, 0, 16.6, 14); }
  const name = new T.Mesh(new T.PlaneGeometry(4.6, .58), new T.MeshStandardMaterial({ roughness: .8, map: draw(1024, 128, (g, w, h) => { g.fillStyle = '#2c2019'; g.fillRect(0, 0, w, h); g.strokeStyle = '#b08a3e'; g.lineWidth = 8; g.strokeRect(8, 8, w - 16, h - 16); g.fillStyle = '#dcae4e'; g.font = '800 78px Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('СОЛЁНЫЙ УС', w / 2, h / 2 + 6); }) })); name.rotation.y = PI; place(name, 0, 4.7, -.035);
  const sea = new T.Mesh(new T.PlaneGeometry(.95, 1.35), new T.MeshStandardMaterial({ roughness: 1, map: draw(512, 728, (g, w, h) => { g.fillStyle = '#cdb98c'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(90,70,40,.35)'; for (let i = 1; i < 6; i++) { g.beginPath(); g.moveTo(0, i * h / 6); g.lineTo(w, i * h / 6); g.moveTo(i * w / 6, 0); g.lineTo(i * w / 6, h); g.stroke(); } g.fillStyle = '#9a9a5c'; g.strokeStyle = '#5d4a2c'; g.lineWidth = 5; g.beginPath(); for (let i = 0; i < 40; i++) { const a = i / 40 * 2 * PI, r = 150 + 26 * sin(a * 3) + 14 * sin(a * 7); g.lineTo(w * .5 + cos(a) * r, h * .42 + sin(a) * r * 1.1); } g.closePath(); g.fill(); g.stroke(); g.setLineDash([16, 12]); g.strokeStyle = '#a3382a'; g.beginPath(); g.moveTo(70, h - 70); g.bezierCurveTo(200, h - 260, 60, h * .5, 250, h * .42); g.stroke(); g.setLineDash([]); g.lineWidth = 13; g.beginPath(); g.moveTo(235, h * .42 - 22); g.lineTo(279, h * .42 + 22); g.moveTo(279, h * .42 - 22); g.lineTo(235, h * .42 + 22); g.stroke(); }) })); sea.rotation.set(-PI / 2, 0, .12); sea.receiveShadow = true; place(sea, -2.35, D + .667, 3.15);

  /* ---------- двери: две створки расходятся, когда кот подходит ---------- */
  const leafMat = new T.MeshStandardMaterial({ map: K.MATS.wood.map, color: '#8a5a3a', roughness: .9 }), iron = new T.MeshStandardMaterial({ color: '#4a4033', roughness: .5, metalness: .6 });
  for (const [z, h, out] of [[CAB - .1, 1.93, 1], [BOW + .1, 1.73, -1]]) { const leaves = [-1, 1].map(s => { const p = new T.Group(), m = new T.Mesh(new T.BoxGeometry(.73, h, .07).translate(-s * .365, h / 2, 0), leafMat); m.castShadow = m.receiveShadow = true; p.add(m); for (const y of [.3, h - .3]) p.add(new T.Mesh(new T.BoxGeometry(.5, .07, .09).translate(-s * .25, y, 0), iron)); place(p, s * .745, D, z); return p; }); doors.push({ z, leaves, room: out > 0 ? 'captain' : 'crew', k: 0 }); }

  const inside = { captain: 0, crew: 0 }; // лампы в каютах горят, только если кот внутри или у открытой двери: лишний свет тормозит игру
  return {
    list, lamps: [
      { x: A.x, y: AFT - .8, z: A.z + 3.3, color: '#ffb45e', power: 20, far: 9, first: 3, on: () => inside.captain }, { x: A.x, y: FORE - .65, z: A.z + 22.2, color: '#ffb45e', power: 14, far: 8, first: 2, on: () => inside.crew },
      { x: A.x + .5, y: D + 2.1, z: A.z + 14, color: '#ffb968', power: 15, far: 10, on: night }, { x: A.x, y: D + 2.2, z: A.z + CAB + .4, color: '#ffb968', power: 12, far: 8, on: night }, { x: A.x, y: AFT + 1.5, z: A.z - .1, color: '#ffb968', power: 12, far: 9, on: night }],
    // в каютах темнее, чем на улице: свет даёт только лампа
    gloom: (x, y, z) => A.room(x, z, y) ? .8 : 0,
    place: (x, z, y) => { const r = A.room(x, z, y); return r === 'captain' ? 'Каюта капитана' : r ? 'Каюта команды' : A.has(x, z, .4) ? 'Пиратский корабль' : null; },
    // корабль на карте острова
    chart(g, U, half) { const X = x => U(x + half), P = s => Array.from({ length: 15 }, (_, i) => [A.x + s * wide(i / 14 * L), A.z + i / 14 * L]); g.fillStyle = '#7d5a3c'; g.beginPath(); for (const [x, z] of [...P(1), ...P(-1).reverse()]) g.lineTo(X(x), X(z)); g.closePath(); g.fill(); },
    update(dt, time, x, y, z) {
      const far = hypot(x - A.x, z - A.z - 14); if (far > 170) { inside.captain = inside.crew = 0; return; }
      const wind = window.WIND(T), a = still, b = flag.geometry.attributes.position.array; for (let i = 0; i < a.length; i += 3) b[i + 2] = sin(a[i] * 3.4 - wind.clock * 4.6 + a[i + 1]) * min(.24, .07 + .12 * wind.power) * a[i]; flag.geometry.attributes.position.needsUpdate = true; if (far < 60) flag.geometry.computeVertexNormals(); sail.scale.z = .85 + .4 * min(1.2, wind.power) + .09 * sin(wind.clock * .8) + .04 * sin(wind.clock * 2.1); /* чем сильнее ветер, тем туже надут парус */
      for (const d of doors) { const l = hypot(x - A.x, z - A.z - d.z), open = (l < 2.3 && abs(y - D) < 1) || A.room(x, z, y) === d.room ? 1 : 0; /* пока кот внутри, дверь открыта: через неё смотрит камера */ inside[d.room] = open; if (open && !d.k) d.to = z - A.z > d.z ? -1 : 1; d.k += (open - d.k) * min(1, dt * 7); if (d.k < .004) d.k = 0; d.leaves.forEach((p, i) => { p.rotation.y = (i ? 1 : -1) * (d.to || 1) * d.k * 1.75; }); } // створки открываются от кота
    },
  };
};

/* ---------- команда: пять котов-пиратов. Они не дерутся, а живут на корабле и болтают ---------- */
window.makeCrew = (T, SUN, scene, { story }) => {
  const { PI, sin, cos, min, max, abs, hypot, atan2 } = Math, A = window.SHIP, F = window.FOLK, wrap = a => a - 2 * PI * Math.round(a / (2 * PI)), clamp = (x, a, b) => min(b, max(a, x)), gone = () => story.has('kogot');
  /* имена, места и реплики можно менять. form — какая форма из folk.js, paint — какой окрас, wear — что надето, after — что говорят, когда капитан ушёл в отряд */
  const CREW = [
    { name: 'Штиль', role: 'боцман', form: 4, paint: 0, size: 1.16, wear: { scarf: '#9c2f2a', patch: 1 }, at: [1.9, 13.6, A.deck], yaw: PI * .75, say: ['Добро пожаловать на «Солёный ус»!', 'Мы пираты. Но очень вежливые', 'Почему стоим? Якорь заржавел намертво'], after: ['Капитан ушёл в отряд. Теперь я за старшего!', 'Передай капитану: палуба блестит'] },
    { name: 'Сухарь', role: 'юнга', form: 1, paint: 0, size: .84, wear: { scarf: '#2f6a8a' }, walk: [[-1.7, 9.4], [1, 10], [1.3, 14.9], [-1.7, 14.9]], at: [-1.7, 9.4, A.deck], yaw: 0, say: ['Мою палубу уже третий раз за день!', 'Когда вырасту, стану капитаном', 'Тсс! Капитан сегодня голодный и злой'], after: ['А правда, что теперь капитан с вами?', 'Я тоже хочу в отряд!'] },
    { name: 'Норд', role: 'рулевой', form: 5, paint: 1, size: 1.04, wear: { hat: '#2a2c33', ring: 1 }, at: [0, 4.15, A.aft], yaw: 0, say: ['Держу курс! Правда, мы никуда не плывём', 'Мостик — лучшее место: всё видно'], after: ['Курс прежний: стоим на месте!', 'Капитан обещал привезти нам рыбы'] },
    { name: 'Камбуз', role: 'кок', form: 2, paint: 1, size: 1.1, wear: { scarf: '#d8d2c2' }, at: [.2, 23.7, A.deck], yaw: PI, say: ['Рыба кончилась. Варю суп из верёвки', 'Сети дырявые, вот рыбы и нет', 'Капитан без рыбы ни с кем не дружит'], after: ['Наконец-то никто не кричит «Где рыба?!»', 'Хочешь супа из верёвки? Он вкусный!'] },
    { name: 'Туман', role: 'вперёдсмотрящий', form: 6, paint: 0, size: 1, wear: { scarf: '#4a6a3a', ring: 1 }, sleep: true, at: [-1.5, 22.3, A.fore], yaw: 1.2, say: ['Хр-р-р... вижу землю... хр-р-р', 'Я не сплю... я смотрю... закрытыми глазами'], after: ['Хр-р-р... капитан?.. хр-р-р'] },
  ];
  const list = CREW.map(c => ({ c, body: null, tag: null, at: { x: A.x + c.at[0], y: c.at[2], z: A.z + c.at[1], yaw: c.yaw }, t: Math.random() * 9, go: 0, line: 0, v: 0, look: 0 })), bubble = window.makeBubble(T, scene); bubble.front(true); let begun = false, pause = 0, who = null; const frustum = new T.Frustum(), eye = new T.Matrix4(), ball = new T.Sphere(new T.Vector3(), 1.2);

  // пиратские вещи. Голова у всех котов одного размера: примерно шар радиусом 1
  function dress(head, w) {
    const mat = (color, o = {}) => new T.MeshStandardMaterial({ color, roughness: .85, side: T.DoubleSide, ...o }), add = (g, m, p = [0, 0, 0], r = [0, 0, 0], s = [1, 1, 1]) => { const q = new T.Mesh(g, m); q.position.set(...p); q.rotation.set(...r); q.scale.set(...s); q.castShadow = true; head.add(q); return q; };
    if (w.scarf) { const m = mat(w.scarf); add(new T.SphereGeometry(1, 30, 12, 0, PI * 2, 0, PI * .36), m, [0, .2, -.14], [-.2, 0, 0], [1.01, .8, 1.02]); add(new T.TorusGeometry(.9, .06, 8, 36), m, [0, .46, -.2], [PI / 2 - .2, 0, 0], [1.02, 1.03, 1]); add(new T.SphereGeometry(.13, 10, 8), m, [.3, .2, -1.06]); for (const a of [-.35, .3]) add(new T.ConeGeometry(.15, .62, 8), m, [.36 + a * .3, -.1, -1.16], [.25, 0, a], [1, 1, .35]); }
    if (w.hat) { // шляпа-треуголка
      const m = mat(w.hat), q = new T.Shape(), R = a => .98 + .2 * cos(a * 3); for (let i = 0; i <= 48; i++) { const a = i / 48 * 2 * PI; q[i ? 'lineTo' : 'moveTo'](sin(a) * R(a) * .9, cos(a) * R(a) * .9); } add(new T.ExtrudeGeometry(q, { depth: .05, bevelEnabled: false }), m, [0, .78, -.1], [-PI / 2, 0, 0]); add(new T.SphereGeometry(.56, 22, 10, 0, PI * 2, 0, PI / 2), m, [0, .8, -.14], [0, 0, 0], [1, .85, 1]);
      for (let k = 0; k < 3; k++) { const a = k * 2 * PI / 3 + PI, g = new T.PlaneGeometry(1.4, .42, 10, 1).translate(0, .21, 0), P = g.attributes.position; for (let i = 0; i < P.count; i++) P.setZ(i, -.16 * (P.getX(i) / .7) ** 2); g.computeVertexNormals(); add(g, m, [sin(a) * .72, .8, cos(a) * .72 - .1], [-.12, a, 0, 'YXZ']).rotation.order = 'YXZ'; } add(new T.TorusGeometry(.57, .035, 6, 30), mat('#c79a40', { metalness: .6, roughness: .4 }), [0, .86, -.14], [PI / 2, 0, 0]);
    }
    if (w.patch) { const m = mat('#17130f', { roughness: .6 }); add(new T.SphereGeometry(.33, 18, 12), m, [-.42, .1, .66], [0, -.35, 0], [1, 1, .55]); add(new T.TorusGeometry(.97, .03, 6, 50), m, [0, .2, -.08], [PI / 2 - .05, -.36, 0], [1, 1, 1]); }
    if (w.ring) add(new T.TorusGeometry(.13, .028, 8, 20), mat('#e0b048', { metalness: .9, roughness: .25 }), [.86, .86, -.1], [0, .5, 0]);
  }
  async function build() {
    begun = true; const helper = window.makeHelper(T, SUN); for (const q of list) { const s = F.shapes[q.c.form], body = await helper.build('cat', F.look(s, q.c.paint), .25); dress(body.head, q.c.wear); body.group.scale.setScalar(q.c.size); body.group.visible = false; q.tag = window.nameTag(q.c); q.tag.visible = false; scene.add(body.group, q.tag); q.body = body; } helper.stop();
  }
  return {
    list, bubble, get ready() { return list.every(q => q.body); },
    hush() { bubble.stop(); for (const q of list) if (q.tag) q.tag.visible = false; },
    // сквозь команду пройти нельзя
    push(me) { for (const { at, c, body } of list) { if (!body || abs(me.y - at.y) > .9) continue; const dx = me.x - at.x, dz = me.z - at.z, l = hypot(dx, dz) || 1e-6, r = .55 * c.size; if (l < r) { me.x = at.x + dx / l * r; me.z = at.z + dz / l * r; } } },
    update(dt, me, camera, quiet = false) {
      const far = hypot(me.x - A.x, me.z - A.z - 14); if (!begun && far < 150) build(); if (far > 75) { if (who || list[0].body?.group.visible) { for (const q of list) if (q.body) q.body.group.visible = q.tag.visible = false; bubble.stop(); who = null; } return; }
      frustum.setFromProjectionMatrix(eye.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)); let close = null, best = 4; const cabin = A.room(me.x, me.z, me.y);
      for (const q of list) {
        if (!q.body) continue; const { c, at, body } = q, l = hypot(me.x - at.x, me.z - at.z), same = abs(me.y - at.y) < .9 && A.room(at.x, at.z, at.y) === cabin, near = l < 2.6 && same; q.t += dt; if (same && l < best) { best = l; close = q; }
        let speed = 0, turn = 0, pose = null; const old = at.yaw;
        if (c.walk) { const p = c.walk[q.go], x = A.x + p[0], z = A.z + p[1], d = hypot(x - at.x, z - at.z); q.wait = max(0, (q.wait || 0) - dt); if (d < .25) { q.go = (q.go + 1) % c.walk.length; q.wait = 1.5 + Math.random() * 3; } const want = near || q.wait > 0 ? 0 : 1.15; q.v += (want - q.v) * min(1, dt * 6); const to = near ? atan2(me.x - at.x, me.z - at.z) : atan2(x - at.x, z - at.z); if (near || want) at.yaw += clamp(wrap(to - at.yaw), -3.2 * dt, 3.2 * dt); at.x += sin(at.yaw) * q.v * dt; at.z += cos(at.yaw) * q.v * dt; speed = q.v / c.size; turn = dt > 0 ? wrap(at.yaw - old) / dt : 0; }
        else { pose = c.sleep ? window.CAT_POSES.sleep() : window.CAT_POSES.sit(); pose.w = 1; if (!c.sleep) { const to = wrap(atan2(me.x - at.x, me.z - at.z) - c.yaw), see = l < 7 && same; if (near && abs(to) > 1) at.yaw += clamp(wrap(atan2(me.x - at.x, me.z - at.z) - at.yaw), -2 * dt, 2 * dt); const aim = wrap(atan2(me.x - at.x, me.z - at.z) - at.yaw); q.look += ((see ? clamp(aim, -1, 1) * .6 : .3 * sin(q.t * .45)) - q.look) * min(1, dt * 5); pose.neck = [pose.neck[0], pose.neck[1] + q.look, 0]; } }
        const g = body.group; g.position.set(at.x, at.y, at.z); g.rotation.set(0, at.yaw, 0, 'YXZ');
        // рисуем только тех, кого видно: не за спиной у камеры и не за стеной каюты
        const home = A.room(at.x, at.z, at.y), d = camera.position.distanceTo(g.position); ball.center.set(at.x, at.y + .6, at.z); g.visible = frustum.intersectsSphere(ball) && !(cabin === 'captain' && (home || at.y > A.deck + 1)) && !(home === 'crew' && !cabin && me.z - A.z < A.bow - 6);
        if (g.visible) body.detail(clamp(4.5 / d, .2, 1)); if (g.visible) body.shade(d < 9); if (g.visible) body.animate({ pose, speed, vy: 0, ground: true, turn, sun: A.room(at.x, at.z, at.y) ? .25 : .8, floor: () => 0, lookX: 0, lookY: 0 }, dt);
        q.tag.position.set(at.x, at.y + (c.sleep ? .95 : 1.55) * c.size, at.z); q.tag.visible = !quiet && same && l < 8 && !(who === q && bubble.on);
      }
      if (quiet) return bubble.stop(); if (who && (who !== close && best > 0 && !bubble.on)) who = null; pause -= dt;
      if (close && !bubble.on && pause < 0) { const say = gone() ? close.c.after : close.c.say; who = close; bubble.say(say[close.line++ % say.length], 3.4); pause = 4.6; }
      if (who) { const { at, c } = who; if (hypot(me.x - at.x, me.z - at.z) > 7 || A.room(at.x, at.z, at.y) !== cabin) bubble.stop(); bubble.update(dt, at.x, at.y + (c.sleep ? .8 : 1.3) * c.size, at.z, camera.position.distanceTo(who.body.group.position)); }
    },
  };
};
