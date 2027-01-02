// Гора: привалы с кострами вдоль тропы, вешки и пещера.
// Высоту земли считает island.js, а здесь только то, что стоит на горе и что видно в пещере.

/* ---------- привалы ---------- */
// camps — список { x, z, y, kind, turn }: где привал и в какую сторону он повёрнут (к тропе)
window.buildCamps = (T, K, { camps, climb, PEAK, ground, rnd, blocked, house }) => {
  const { sin, cos, abs, hypot, PI, floor } = Math, { site, box, rbox, cyl, ball, tri, tiny } = K, { run, door } = window.makeShell(T, K);
  const LOG = ['#6b5440', '#7a614a'], SNOW = '#dfe6ec';
  // бревно-лавочка: на неё можно запрыгнуть
  const log = (S, x, z, a) => S.put('wood', cyl(.2, .2, 1.7, 9), LOG[0], [x, .18, z], { r: [PI / 2, a, 0, 'YXZ'] }).round(x, 0, z, .24, .36).round(x + Math.sin(a) * .6, 0, z + Math.cos(a) * .6, .24, .36).round(x - Math.sin(a) * .6, 0, z - Math.cos(a) * .6, .24, .36); // три круга в ряд: бревно твёрдое по всей длине
  const wood = (S, x, z) => { for (let j = 0; j < 3; j++) for (let i = 0; i < 5 - j; i++) S.put('wood', cyl(.1, .1, .8, 7), LOG[(i + j) % 2], [x - .42 + i * .21 + j * .105, .1 + j * .175, z], { r: [PI / 2, 0, 0] }); S.solid(x, 0, z, 1.1, .5, .8); };
  const KINDS = {
    // бревенчатый домик
    cabin(top) {
      const S = site(...top.world(0, -4.6), top.turn, top.y), w = 5.4, d = 4.2, holes = [{ side: 'f', at: 1.2, w: 1, y0: .95, y1: 1.85 }]; S.box('plain', '#6f6b66', 0, -1.4, 0, w + .2, 1.47, d + .2);
      door(S, holes, { side: 'f', at: -1, y: .13, w: 1.3, h: 1.6, look: 'door', D: d }); S.box('plain', '#8d8a84', -1, 0, d / 2 + .43, 1.9, .13, .79).solid(-1, 0, d / 2 + .3, 1.9, .13, 1.05);
      // брёвна. Впереди они обрываются у двери и окна
      const put = (a, b, y, z, i) => S.put('wood', cyl(.18, .18, b - a, 8), LOG[i % 2], [(a + b) / 2, y, z], { r: [0, 0, PI / 2] });
      for (let i = 0; i < 7; i++) { const y = .38 + i * .33, L = (w + .3) / 2; put(-L, L, y, -d / 2 + .1, i); let from = -L; for (const [a, b, lo, hi] of [[-1.7, -.3, 0, 1.84], [.7, 1.7, .94, 1.86]]) if (y > lo && y < hi) { put(from, a, y, d / 2 - .1, i); from = b; } put(from, L, y, d / 2 - .1, i); for (const s of [-1, 1]) S.put('wood', cyl(.18, .18, d + .3, 8), LOG[(i + 1) % 2], [s * (w / 2 - .1), y, 0], { r: [PI / 2, 0, 0] }); }
      S.face('old', 1.2, 1.4, d / 2 + .06, 1, .9, 0, K.lit(1)); for (const s of [-1, 1]) S.put('wood', box(.08, .9, .4), '#5a4a3a', [1.2 + s * .52, 1.4, d / 2 - .1]).put('wood', box(1.12, .08, .4), '#5a4a3a', [1.2, 1.4 + s * .49, d / 2 - .1]);
      run(S, w + .1, d + .1, holes.filter(h => h.door), { y0: -1.4, y1: 2.6, t: .3, solid: true, draw: false });
      const half = d / 2 + .5, rise = half * .7; for (const s of [-1, 1]) S.put('wood', box(w + 1, .14, hypot(half, rise) + .05), '#554536', [0, 2.6 + rise / 2, s * half / 2], { r: [s * Math.atan(.7), 0, 0] }).put('plaster', box(w + 1.04, .16, hypot(half, rise) * .93), SNOW, [0, 2.74 + rise / 2, s * half / 2], { r: [s * Math.atan(.7), 0, 0] }).put('wood', tri(d, d * .35), LOG[0], [s * (w / 2 - .06), 2.6, 0], { r: [0, s * PI / 2, 0] });
      for (let i = 0; i < 4; i++) S.solid(0, 2.5 + i * rise / 4, 0, w + .8, rise / 4 + .1, (d + .8) * (1 - i / 4)); S.box('brick', '#77706a', 1.4, 2.6, -1.45, .6, 2.1, .6, true);
      K.rooms.push({ S, kind: 'cabin', name: 'Домик в горах', y: .13, top: 2.45, w: 2.4, d: 1.8, holes, seed: 4711, mat: 'wood', tone: '#a08767', ceil: '#8a7354', floor: '#7c6650', lamps: [[-.4, .3]] });
    },
    // навес из жердей: три стены нет, снег не засыпает
    shelter(S) {
      const z = -3.6; for (const x of [-1.9, 1.9]) { S.box('wood', LOG[1], x, -.3, z + 1.1, .14, 2.6, .14, true).box('wood', LOG[1], x, -.3, z - 1, .14, 1.5, .14, true); } S.put('wood', box(4.5, .1, 2.9), '#5d4d3c', [0, 1.88, z], { r: [-.42, 0, 0] }).put('plaster', box(4.5, .1, 2.7), SNOW, [0, 1.98, z - .05], { r: [-.42, 0, 0] }); for (let i = 0; i < 4; i++) S.box('wood', LOG[i % 2], 0, .02 + i * .3, z - 1.05, 3.9, .26, .1); S.solid(0, 0, z - 1.05, 3.9, 1.2, .15).solid(0, 1.15, z - .9, 4.4, .25, .8).solid(0, 1.6, z, 4.4, .25, .9).solid(0, 2.1, z + .9, 4.4, .25, .9);
      S.box('wood', '#6d5a46', 0, 0, z - .6, 3.4, .3, .7, true);
    },
    // палатка
    tent(S) {
      const z = -3.5, c = '#6c6a4e'; for (const s of [-1, 1]) S.put('cloth', box(.03, 2.35, 3), c, [s * .72, .92, z], { r: [0, 0, s * .66] }); S.put('cloth', tri(2.9, 1.86), '#5c5a42', [0, 0, z - 1.48]).put('cloth', box(2.3, .04, 2.8), '#4c4a3a', [0, .03, z]); for (const s of [-1, 1]) S.put('wood', cyl(.03, .03, 2, 6), LOG[1], [0, .95, z + s * 1.5]).solid(s * .95, 0, z, .7, 1, 2.9); S.put('wood', cyl(.025, .025, 3.1, 6), LOG[1], [0, 1.88, z], { r: [PI / 2, 0, 0] });
    },
    // стенка из камней от ветра на вершине и флаг
    top(S) { for (let i = 0; i < 13; i++) { const a = PI * (1.12 + i / 12 * .76), r = 3.4, h = .55 + rnd() * .35; for (let k = 0; k < 2; k++) S.put('plain', ball(.5, 7), k ? '#76726d' : '#625f5b', [cos(a) * r, .15 + k * .45, sin(a) * r], { s: [1, .6 + rnd() * .2, .85], r: [0, i, 0] }); S.round(cos(a) * r, 0, sin(a) * r, .42, h + .2); } },
  };
  for (const c of camps) {
    const S = site(c.x, c.z, c.turn, c.y); KINDS[c.kind](S); log(S, -2.1, .3, 0); log(S, 2.1, .3, 0); log(S, .9, 2.2, PI / 2 + .1); wood(S, -3.4, -1.6); blocked.push([c.x, c.z, 8]); K.roofs.push([...S.world(0, c.kind === 'cabin' ? -4.6 : -3.5), 2, 2, 'camp']);
    if (c.kind !== 'top') { S.box('wood', LOG[0], -3.4, 0, 2.6, .1, 1.7, .1, true).sign('ПРИВАЛ', -3.4, 1.79, 2.6, 1.3, 0, true); }
  }
  // вешки вдоль тропы: в метель по ним видно, куда идти
  let since = 0; for (let i = 1; i < climb.length - 8; i++) { since += hypot(climb[i][0] - climb[i - 1][0], climb[i][1] - climb[i - 1][1]); if (since < 15) continue; since = 0; const [x, z] = climb[i], a = Math.atan2(z - PEAK.z, x - PEAK.x), px = x + cos(a) * 2.5, pz = z + sin(a) * 2.5; if (ground(px, pz) < 24 || camps.some(c => hypot(c.x - px, c.z - pz) < 7)) continue; tiny(() => site(px, pz).put('wood', cyl(.04, .05, 2.2, 6), '#5f5040', [0, .8, 0]).put('plain', cyl(.055, .055, .35, 6), '#a3542f', [0, 1.6, 0]).round(0, 0, 0, .06, 1.7)); }
  // флаг на вершине
  const top = camps.at(-1), S = site(PEAK.x, PEAK.z); S.put('plain', cyl(.04, .06, 4.4, 8), '#7f8284', [0, 2.2, 0]).round(0, 0, 0, .1, 4.4);
  const flag = new T.Mesh(new T.PlaneGeometry(1.7, 1, 12, 3).translate(.85, 0, 0), new T.MeshLambertMaterial({ color: '#8f3b30', side: T.DoubleSide })), F = flag.geometry.attributes.position; flag.position.set(PEAK.x + .05, S.y + 3.8, PEAK.z); flag.castShadow = true;
  return { flag, wave: () => { const W = window.WIND(T), t = W.clock, a = Math.min(.3, .07 + .12 * W.power); for (let i = 0; i < F.count; i++) { const k = F.getX(i); F.setZ(i, a * k * (sin(k * 3 - t * 5) + .3 * sin(k * 7 - t * 9 + F.getY(i) * 2))); } F.needsUpdate = true; flag.rotation.y = W.yaw; } };
};

/* ---------- пещера: свод, стена вокруг входа, сосульки ---------- */
// CAVE: { x, z, y } — середина входа. Пещера идёт от входа влево, в сторону минус x.
// inside(x, z) — насколько глубоко точка внутри (меньше нуля — внутри), vault(x, z) — высота свода, lid(x, z) — высота горы сверху
window.buildCave = (T, scene, K, { CAVE, inside, vault, lid, noise, rnd, BOXES }) => {
  const { sin, cos, min, max, abs, hypot, PI } = Math, clamp = (x, a = 0, b = 1) => min(b, max(a, x)), mix = (a, b, t) => a + (b - a) * t;
  const map = K.MATS.plaster.map, uK = { value: 1 }; // uK — насколько светло внутри: глаза привыкают к темноте
  const stone = side => { const m = new T.MeshBasicMaterial({ vertexColors: true, map, side, name: 'rock' }); m.onBeforeCompile = o => { o.uniforms.uK = uK; o.fragmentShader = 'uniform float uK;\n' + o.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n diffuseColor.rgb *= uK;'); }; return m; };
  // «запечённый» свет: у входа светлее, в глубине темнее. Считаем один раз, поэтому игра не тормозит
  const light = (x, y, z, n) => { const u = CAVE.x - x, door = Math.exp(-max(0, u) / 9) * (.6 + .5 * max(0, n[0])); return .17 + .06 * max(0, n[0]) + .5 * door; };
  const tone = (x, y, z, n) => { const k = light(x, y, z, n) * (.7 + .6 * noise(x * .9 + y * .7, z * .9 - y * .5)), wet = noise(x * .3 + 50, z * .3 + y * .2), f = CAVE.fire, warm = .5 * Math.exp(-((x - f.x) ** 2 + (z - f.z) ** 2 + (y - f.y - .8) ** 2) / 42) * (.6 + .8 * noise(x * 1.3, z * 1.3 + y)); /* тёплый свет костра на стенах */ return [k * mix(.62, .5, wet) + warm, k * mix(.57, .5, wet) + warm * .5, k * mix(.52, .52, wet) + warm * .2]; };
  const build = (P, I, side = T.DoubleSide) => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); const N = g.attributes.normal, C = [], U = []; for (let i = 0; i < N.count; i++) { const p = P.slice(i * 3, i * 3 + 3); C.push(...tone(...p, [N.getX(i), N.getY(i), N.getZ(i)])); U.push((p[0] + p[2] * .7) * .2, (p[1] + p[2] * .5) * .2); } g.setAttribute('color', new T.Float32BufferAttribute(C, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); const m = new T.Mesh(g, stone(side)); scene.add(m); return m; };
  { // свод: сетка, у которой каждая точка поднята на высоту потолка
    const P = [], I = [], S = .45, NX = Math.ceil(36 / S), NZ = Math.ceil(27 / S); for (let j = 0; j <= NZ; j++) for (let i = 0; i <= NX; i++) { const x = CAVE.x - i * S, z = CAVE.z - 14 + j * S, v = vault(x, z); P.push(x, v + (v > CAVE.y ? (noise(x * .8, z * .8) - .5) * .9 + (noise(x * 2.3, z * 2.3) - .5) * .3 : 0), z); }
    for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { const q = j * (NX + 1) + i, all = [q, q + 1, q + NX + 1, q + NX + 2]; if (all.some(k => P[k * 3 + 1] > CAVE.y - .5)) I.push(q, q + 1, q + NX + 1, q + 1, q + NX + 2, q + NX + 1); } build(P, I);
  }
  { // скала вокруг входа
    const P = [], C = [], I = [], W = 7.5, S = .3, N = Math.round(W * 2 / S), H = 12; for (let i = 0; i <= N; i++) { const z = CAVE.z - W + i * S, v = max(vault(CAVE.x - .3, z), CAVE.y - 1), t = max(v + .2, lid(CAVE.x - .1, z) + .25); for (let k = 0; k <= H; k++) { const y = mix(v, t, k / H), b = (noise(z * .7 + 3, y * .7) - .4) * 1.5 * sin(PI * clamp(k / H * .9 + .1)) + .12; P.push(CAVE.x + b, y, z); const c = .2 + .17 * noise(z * 1.7, y * 1.7) + .06 * noise(z * 5, y * 5); C.push(c * 1.04, c, c * .96); if (i < N && k < H) { const q = i * (H + 1) + k; I.push(q, q + H + 1, q + 1, q + 1, q + H + 1, q + H + 2); } } }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('color', new T.Float32BufferAttribute(C, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(P.flatMap((_, i) => i % 3 ? [] : [P[i + 2] * .25, P[i + 1] * .25]), 2)); g.setIndex(I); g.computeVertexNormals(); const m = new T.Mesh(g, new T.MeshLambertMaterial({ vertexColors: true, map, side: T.DoubleSide })); m.castShadow = m.receiveShadow = true; scene.add(m);
  }
  { // сосульки из камня на потолке, столбики на полу и валуны у стен
    const P = [], I = [], spike = (x, z, y, h, r) => { const o = P.length / 3; for (let k = 0; k <= 4; k++) for (let i = 0; i <= 7; i++) { const a = i / 7 * 2 * PI, q = k / 4, w = r * Math.pow(1 - q, .75) * (1 + .25 * (noise(a * 2 + x, q * 3 + z) - .5)); P.push(x + cos(a) * w, y + h * q, z + sin(a) * w); if (k < 4 && i < 7) { const b = o + k * 8 + i; I.push(b, b + 8, b + 1, b + 1, b + 8, b + 9); } } };
    for (let i = 0; i < 260; i++) { const x = CAVE.x - 3 - rnd() * 31, z = CAVE.z - 13 + rnd() * 26, d = inside(x, z); if (d > -.3) continue; const v = vault(x, z), r = .07 + rnd() * .16; if (v - CAVE.y > 2.6) spike(x, z, v + .5, -(.8 + rnd() * min(2, v - CAVE.y - 2)), r); if (d > -1.5 && x < CAVE.x - 12) { const h = .4 + rnd() * 1.3; spike(x, z, CAVE.y - .15, h, r * 1.7); if (r > .13) BOXES.push({ x0: x - r, x1: x + r, y0: CAVE.y, y1: CAVE.y + h * .8, z0: z - r, z1: z + r, cx: x, cz: z, r }); } } build(P, I);
  }
  // дом Пурги: лежанка, коврик, миски, дрова и запасы. aside — чтобы случайные числа города не сдвинулись
  K.aside(4242, 0, () => {
    const { box, cyl, ball, ring } = K, f = CAVE.fire, at = (u, v, turn = 0) => K.site(f.x - u, f.z + v, turn, CAVE.y);
    const R = at(0, -2.9); for (const [w, d, c, y] of [[2.9, 1.9, '#7d3f38', .05], [2.6, 1.6, '#d2c5a6', .06], [2.36, 1.36, '#4d6580', .07]]) R.put('plain', box(1, 1, 1), c, [0, y, 0], { s: [w, .03, d], ao: false }); // коврик
    const B = at(2.9, -1.9); B.put('plain', ring(.8, .2, 26, 9), '#5b7f9c', [0, .16, 0], { r: [PI / 2, 0, 0] }).put('plain', cyl(.8, .8, .12, 26), '#dfe6ea', [0, .08, 0]).put('plain', ball(1, 14), '#eef3f5', [0, .13, 0], { s: [.7, .1, .7] }).round(0, 0, 0, .95, .16); // лежанка
    const M = at(-2.5, -2.6); for (const [x, r, c, h] of [[-.28, .2, '#9fd0e6', .13], [.26, .17, '#8d6a4a', .1]]) M.put('steel', cyl(r, r * .78, h, 16), '#a3a8aa', [x, h / 2 + .02, 0]).put('plain', cyl(r * .84, r * .84, .02, 16), c, [x, h + .015, 0], { ao: false }); M.solid(0, 0, 0, .95, .1, .4); // миски
    const W = at(4.6, 2.2, 1); for (let j = 0; j < 3; j++) for (let i = 0; i < 5 - j; i++) W.put('wood', cyl(.11, .115, 1.1, 9), i % 2 ? '#6d4c30' : '#5c3f28', [(i - (4 - j) / 2) * .235, .13 + j * .2, 0], { r: [PI / 2, 0, 0] }); W.solid(0, 0, 0, 1.2, .65, 1.1); // дрова
    const C = at(4.9, -4.2); C.put('wood', box(1, 1, 1), '#94795a', [0, .3, 0], { s: .56 }).put('wood', box(1, 1, 1), '#866b4e', [.62, .24, .1], { s: .44, r: [0, .3, 0] }).solid(0, 0, 0, .56, .58, .56).solid(.62, 0, .1, .46, .46, .46); for (const y of [.07, .53]) C.put('wood', box(1, 1, 1), '#6d5740', [0, y, 0], { s: [.6, .06, .6] }); // ящики с запасами
    C.put('plain', ball(1, 9), '#8fa3ad', [-.02, .64, 0], { s: [.17, .075, .05], ao: false }).put('plain', cyl(.02, .5, 1, 4), '#8fa3ad', [.18, .64, 0], { r: [0, 0, PI / 2], s: [.15, .12, .034], ao: false }); // последняя рыбка
    const G = at(1.7, -5.2); G.put('plain', ball(1, 12), '#a08a66', [0, .26, 0], { s: [.27, .32, .22] }).put('plain', cyl(.05, .11, .14, 8), '#a08a66', [0, .6, 0]).round(0, 0, 0, .24, .55).put('plain', ball(1, 14), '#b8463c', [-.75, .17, .3], { s: .16, ao: false }).put('plain', ring(1, .09, 16, 5), '#e0d8c2', [-.75, .17, .3], { s: .156, r: [.5, .4, 0], ao: false }); // мешок и мячик
    for (const [u, v] of [[-1.9, .6], [-1.5, -1.3]]) at(u, v).put('plain', cyl(.3, .34, .26, 9), '#5d5a55', [0, .13, 0]).round(0, 0, 0, .33, .26, true); // камни, чтобы сидеть у огня
    K.finish(); // город уже собран раньше, а эти вещи собираем отдельно
  });
  return { uK };
};
