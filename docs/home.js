// Дом игрока: сначала он пустой. Мебель и мячи покупают в магазинах, а потом ставят куда хочется.

/* ---------- что можно поставить ---------- */
// size — сколько места занимает на полу (ширина и глубина), h — высота, flat — коврик: на него можно ставить другие вещи,
// rest — на этой вещи быстро отдыхаешь, ball — это мяч: r — размер, color — цвет, belts — сколько полосок.
// build(F, Q, K) — из каких деталей собрать. Q — мебель из rooms.js, K — фигуры из houses.js
window.FURNITURE = {
  ball: { ball: { r: .15, color: '#c0523a' } },
  ball_blue: { ball: { r: .15, color: '#3f7fa8' } },
  yarn: { ball: { r: .13, color: '#a8557f', belts: 7, thread: '#c97ba2' } },
  ball_big: { ball: { r: .32, color: '#d8a02e' } },
  post: { size: [.62, .62], h: 1, build(F, Q, K) { F.put('plaster', K.box(1, 1, 1), '#4f6b73', [0, .05, 0], { s: [.6, .1, .6] }).solid(0, 0, 0, .6, .1, .6).put('rope', K.cyl(.09, .09, 1, 12), '#b0946a', [0, .5, 0], { s: [1, .82, 1] }).put('plaster', K.cyl(.19, .19, .09, 16), '#4f6b73', [0, .94, 0]).round(0, .1, 0, .12, .88); Q.toy(F, .24, .42, .14, .055, '#c0523a'); F.put('plain', K.cyl(.006, .006, .38, 4), '#dddddd', [.24, .72, .14]).put('plain', K.cyl(.012, .012, .3, 5), '#6d5740', [.12, .91, .07], { r: [0, -.53, Math.PI / 2] }); } },
  board: { size: [1.15, .62], h: .56, build(F, Q, K) { F.put('rope', K.box(1, 1, 1), '#b0946a', [0, .26, 0], { s: [1.14, .06, .54], r: [0, 0, Math.atan(.46)] }); for (const s of [-1, 1]) F.put('wood', K.box(1, 1, 1), '#6d5740', [0, .27, s * .28], { s: [1.16, .09, .05], r: [0, 0, Math.atan(.46)] }); F.put('wood', K.box(1, 1, 1), '#6d5740', [.42, .21, 0], { s: [.07, .42, .5] }).put('wood', K.box(1, 1, 1), '#8a6f54', [0, .02, 0], { s: [1.1, .04, .5] }).slant(-.52, .52, .03, .52, 0, .6); } },
  tree: { size: [1, .95], h: 1.3, build(F, Q) { Q.tree(F, 1.2, '#6d7a4e'); } },
  tower: { size: [1.6, .95], h: 1.45, build(F, Q, K) {
    const C = '#7a5570', L = '#cbbd9e'; F.put('plaster', K.box(1, 1, 1), C, [0, .05, 0], { s: [1.55, .1, .9] }).solid(0, 0, 0, 1.55, .1, .9);
    F.put('plaster', K.rbox(.62, .44, .62, .05), C, [.42, .32, .04]).put('plain', K.cyl(.17, .17, .02, 20), '#1d1613', [.42, .32, .352], { r: [Math.PI / 2, 0, 0], ao: false }).put('plain', K.ring(.17, .025, 20, 5), L, [.42, .32, .355]).solid(.42, .1, .04, .62, .44, .62); // домик с круглым входом
    for (const [x, z, y] of [[-.42, -.1, 1], [.42, -.12, 1.4]]) { F.put('rope', K.cyl(.08, .08, 1, 10), '#b0946a', [x, y / 2, z], { s: [1, y, 1] }).round(x, .1, z, .09, y - .2).put('plaster', K.cyl(.37, .37, .08, 20), C, [x, y - .04, z]).round(x, y - .08, z, .37, .08, true).put('plain', K.ring(.35, .045, 20, 6), L, [x, y + .02, z], { r: [Math.PI / 2, 0, 0] }); }
  } },
  rug: { size: [1.9, 1.3], h: .03, flat: true, build(F, Q) { Q.rug(F, 1.9, 1.3, '#8a4f44'); } },
  basket: { size: [1.02, 1.02], h: .35, rest: true, build(F, Q) { Q.basket(F, '#6d7a4e'); } },
  bed: { size: [1.7, 1.7], h: .3, rest: true, build(F, Q) { Q.bed(F, '#4f6b73', .68); } },
  // вещи странствующего торговца
  aquarium: { size: [1.2, .62], h: 1.05, build(F, Q, K) {
    F.put('wood', K.box(1, 1, 1), '#5a4636', [0, .22, 0], { s: [1.16, .44, .56] }).put('wood', K.box(1, 1, 1), '#3f3026', [0, .46, 0], { s: [1.2, .05, .6] }).put('wood', K.box(1, 1, 1), '#3f3026', [0, 1.02, 0], { s: [1.2, .05, .6] }).solid(0, 0, 0, 1.2, 1.05, .6);
    F.put('plain', K.box(1, 1, 1), '#dcc38a', [0, .52, 0], { s: [1.12, .08, .52], ao: false }); for (const [x, z, h, c] of [[-.42, .1, .3, '#3f8a4a'], [-.36, -.08, .38, '#4f9a52'], [.44, -.1, .26, '#3f8a4a'], [.38, .12, .34, '#62a84e']]) F.put('plain', K.cyl(.006, .018, 1, 6), c, [x, .54 + h / 2, z], { s: [1, h, 1], r: [0, 0, x * .3], ao: false });
    F.put('plain', K.ball(.07, 10), '#8d8a84', [.12, .58, -.1], { s: [1.5, .8, 1], ao: false }); for (const [x, y, z, k, c, r] of [[-.12, .8, .06, 1, '#f08a3a', .3], [.2, .72, .1, .8, '#e0c03e', 2.8], [.02, .9, -.08, .7, '#d4506a', -.2]]) { const a = Math.cos(r), b = -Math.sin(r); F.put('plain', K.ball(.07, 12), c, [x, y, z], { s: [1.5 * k, .85 * k, .5 * k], r: [0, r, 0], ao: false }).put('plain', K.cyl(.002, .055, .08, 4), c, [x - a * .13 * k, y, z - b * .13 * k], { s: [k, k, .3 * k], r: [0, r, -Math.PI / 2], ao: false }); for (const s of [-1, 1]) F.put('plain', K.ball(.011, 6), '#101010', [x + (a * .07 - b * .03 * s) * k, y + .015, z + (b * .07 + a * .03 * s) * k], { ao: false }); }
    F.put('glass', K.box(1, 1, 1), '#58b8d8', [0, .76, 0], { s: [1.14, .5, .54], ao: false });
  } },
  globe: { size: [.6, .6], h: .95, build(F, Q, K) {
    F.put('wood', K.cyl(.24, .27, .06, 20), '#6d4f34', [0, .03, 0]).put('wood', K.cyl(.035, .05, .34, 10), '#8a6f3a', [0, .22, 0]).put('plain', K.ring(.3, .016, 30, 6), '#c9a04a', [0, .66, 0], { r: [0, 0, .4], ao: false }).put('plain', K.ball(.26, 26), '#3f7fa8', [0, .66, 0], { ao: false }).solid(0, 0, 0, .5, .92, .5);
    for (const [a, b, r] of [[.3, .5, .13], [.75, .2, .1], [.55, -.25, .12], [2.2, .35, .15], [2.7, -.05, .1], [3.5, .5, .09], [4.2, -.3, .14], [4.7, .25, .12], [5.5, -.5, .08], [1.4, -.55, .07], [0, 1.45, .1], [0, -1.4, .11]]) F.put('plain', K.ball(1, 14), Math.abs(b) > 1 ? '#e8eef0' : '#6d9a4a', [Math.cos(a) * Math.cos(b) * .2, .66 + Math.sin(b) * .2, Math.sin(a) * Math.cos(b) * .2], { s: [r * .85, r * .7, r * .85], ao: false });
  } },
  mushroom: { size: [.62, .62], h: .62, build(F, Q, K) {
    for (const [x, z, h, r, c] of [[0, 0, .42, .24, '#37b8a8'], [.2, .13, .24, .13, '#58d8c4'], [-.17, .17, .17, .1, '#48c8b6']]) { F.put('plain', K.cyl(.05, .075, 1, 12), '#e6dcc4', [x, h / 2, z], { s: [r * 3.4, h, r * 3.4], ao: false }).put('glow', K.lathe('cap', [[0, .62], [.35, .57], [.68, .4], [.92, .16], [1, 0], [.8, -.05], [0, .02]], 24), c, [x, h, z], { s: r, ao: false }); for (let i = 0; i < 7; i++) { const a = i * 2.4, q = .25 + .09 * i; F.put('glow', K.ball(.1, 8), '#d8fff6', [x + Math.cos(a) * r * q, h + r * (.6 - q * q * .6), z + Math.sin(a) * r * q], { s: [r * .8, r * .35, r * .8], ao: false }); } }
    F.put('plain', K.ball(.3, 14), '#4f6a3a', [0, 0, 0], { s: [1, .2, 1] }).round(0, 0, 0, .22, .5);
  } },
  spyglass: { size: [.8, .9], h: 1.1, build(F, Q, K) {
    for (let i = 0; i < 3; i++) { const a = i * 2.094 + .5; F.put('wood', K.cyl(.018, .024, .86, 8), '#6d4f34', [Math.sin(a) * .17, .39, Math.cos(a) * .17], { r: [-Math.cos(a) * .42, 0, Math.sin(a) * .42] }); }
    const t = [Math.PI / 2 - .35, 0, 0], at = d => [0, .86 + Math.sin(.35) * d, Math.cos(.35) * d]; for (const [d, r, h, c] of [[-.3, .05, .3, '#c9a04a'], [0, .065, .36, '#8a5a2a'], [.28, .08, .24, '#c9a04a'], [.41, .092, .04, '#e0c070'], [-.46, .06, .04, '#4a3a2c']]) F.put('plain', K.cyl(r, r, h, 20), c, at(d), { r: t, ao: false }); F.put('plain', K.ball(.045, 10), '#a87a2e', [0, .79, 0], { ao: false }).solid(0, 0, 0, .3, 1, .3);
  } },
  sofa: { size: [1.75, .86], h: .7, rest: true, build(F, Q) { Q.sofa(F, 1.7, '#8a5a6a'); } },
};

window.makeHome = (T, scene, K, rooms, { ground, close, trial = false }) => {
  const { sin, cos, min, max, abs, hypot, PI } = Math, KIT = window.FURNITURE, KEY = 'dcm-home', { Q, local } = rooms;
  const own = rooms.rooms.filter(R => R.kind === 'own'); if (!own.length) return null;
  const S = own[0].S, balls = window.makeBalls(T, scene, [], { ground, close, water: () => -99, drops: null, ripple() {} });
  // things — всё, что стоит в доме. kind — что это, r — на каком этаже, x и z — место, t — четверти поворота
  let things = [], carry = null, shown = own.map(() => null);
  if (!trial) try { things = JSON.parse(SAVE.getItem(KEY)).filter(q => KIT[q.kind] && own[q.r]); } catch {}
  const save = () => { if (!trial) try { SAVE.setItem(KEY, JSON.stringify(things.map(({ kind, r, x, z, t }) => ({ kind, r, x: +x.toFixed(3), z: +z.toFixed(3), t })))); } catch {} };
  const half = (kind, t) => { const k = KIT[kind], [w, d] = k.ball ? [k.ball.r * 2, k.ball.r * 2] : k.size; return t % 2 ? [d / 2, w / 2] : [w / 2, d / 2]; };
  const floorY = r => S.y + own[r].y;

  /* мебель этажа складываем в несколько больших фигур, а когда что-то передвинули — собираем заново */
  function undress(r) { const q = shown[r]; if (!q) return; for (const m of q.meshes) { scene.remove(m); m.geometry.dispose(); } rooms.remove(q.boxes); shown[r] = null; }
  function dress(r) {
    undress(r); const got = K.capture(.92, () => { for (const q of things) if (q.r === r && q !== carry?.from && !KIT[q.kind].ball) KIT[q.kind].build(K.site(...S.world(q.x, q.z), S.turn + q.t, floorY(r)), Q, K); });
    for (const b of got.boxes) b.soft = true; for (const m of got.meshes) scene.add(m); rooms.add(got.boxes); shown[r] = got;
  }
  const putBall = q => { const k = KIT[q.kind].ball, [x, z] = S.world(q.x, q.z); q.B = balls.add(x, floorY(q.r), z, k); };
  const takeBall = q => { if (q.B) balls.remove(q.B); q.B = null; };
  // мяч катается, поэтому его место в доме всё время меняется
  function follow() { for (const q of things) if (q.B) { const p = q.B.m.position, [x, z] = local(S, p.x, p.z), R = own.findIndex(R => p.y > S.y + R.y - .3 && p.y < S.y + R.top); if (R >= 0 && abs(x) < own[R].w - .1 && abs(z) < own[R].d - .1) { q.x = x; q.z = z; q.r = R; q.B.home = [p.x, p.y, p.z]; } } }

  /* можно ли поставить вещь сюда. Отвечаем пустой строкой, если можно, или говорим, что мешает */
  const cross = (x, z, [w, d], X, Z, W, D, gap = -.02) => abs(x - X) < w + W + gap && abs(z - Z) < d + D + gap;
  function trouble(kind, r, x, z, t, me) {
    const k = KIT[kind], R = own[r], H = half(kind, t); if (k.ball) return '';
    for (const D of K.doors) { const [a, b] = local(S, D.x, D.z); if (hypot(a, b) > 8 || abs(D.y - S.y - R.y) > 1.5) continue; if (k.flat) continue; if (cross(x, z, H, a, b, D.w / 2 + .1, D.w / 2 + .1, .3)) return 'Здесь дверь'; }
    if (R.gap) { const [a, b, c, d] = R.gap; if (cross(x, z, H, (a + b) / 2, (c + d) / 2, (b - a) / 2, (d - c) / 2, .1)) return 'Здесь лаз вниз'; }
    for (const q of [R.step, R.sill]) if (q && !k.flat && cross(x, z, H, q[0], q[1], .5, .55)) return 'Здесь ступенька';
    for (const q of things) if (q.r === r && q !== carry?.from && !KIT[q.kind].ball && !!KIT[q.kind].flat === !!k.flat && cross(x, z, H, q.x, q.z, ...half(q.kind, q.t))) return 'Здесь уже что-то стоит';
    if (!k.flat) for (const [a, b, rad] of me.circles) { const [p, q] = local(S, a, b); if (hypot(max(0, abs(p - x) - H[0]), max(0, abs(q - z) - H[1])) < rad) return 'Отойди чуть-чуть назад'; }
    return '';
  }

  /* вещь, которую кот сейчас ставит: висит перед ним, под ней зелёное или красное пятно */
  const ghost = new T.Group(), spot = new T.Mesh(new T.PlaneGeometry(1, 1).rotateX(-PI / 2), new T.MeshBasicMaterial({ transparent: true, opacity: .45, depthWrite: false })); ghost.visible = false; spot.position.y = .035; spot.renderOrder = 2; scene.add(ghost);
  function start(kind, from = null) {
    carry = { kind, from, t: from ? from.t : 0, x: 0, z: 0, r: 0, no: 'Это ставят только у себя дома', turn: 0 }; const k = KIT[kind];
    if (k.ball) { const B = balls.make(k.ball); B.position.y = k.ball.r; ghost.add(B); } else for (const m of K.capture(.92, () => k.build(K.site(0, 0, 0, 0), Q, K)).meshes) ghost.add(m);
    ghost.add(spot); if (from) { takeBall(from); if (shown[from.r]) dress(from.r); }
  }
  function stop() { for (const m of [...ghost.children]) { ghost.remove(m); if (m !== spot && !KIT[carry.kind].ball) m.geometry.dispose(); } ghost.visible = false; const c = carry; carry = null; return c; }

  return {
    S, own, balls, get things() { return things; }, get carry() { return carry; },
    get here() { return own.includes(rooms.here()); }, // кот сейчас у себя дома?
    start, turn(k) { if (carry) carry.t = (carry.t + k + 4) % 4; },
    // поставить. Вернёт '' или причину, почему нельзя
    put() { if (!carry) return ''; if (carry.no) return carry.no; const { kind, from, x, z, r, t } = stop(), q = from || { kind }; Object.assign(q, { x, z, r, t }); if (!from) things.push(q); if (KIT[kind].ball) putBall(q); own.forEach((R, i) => { if (shown[i]) dress(i); }); save(); return ''; },
    cancel() { if (!carry) return; const { from } = stop(); if (from) { if (KIT[from.kind].ball) { if (shown[from.r]) putBall(from); } else if (shown[from.r]) dress(from.r); } }, // передумал: вещь возвращается, где была
    away() { if (!carry) return null; const { kind, from } = stop(); if (from) things = things.filter(q => q !== from); save(); return kind; }, // убрать вещь из дома
    // какую вещь кот может взять: ту, что прямо перед ним
    near(me) {
      const r = own.indexOf(rooms.here()); if (r < 0 || carry) return null; const [x, z] = local(S, me.x + sin(me.yaw) * .55, me.z + cos(me.yaw) * .55); let best = null, far = .42;
      for (const q of things) { if (q.r !== r) continue; const [w, d] = half(q.kind, q.t), l = hypot(max(0, abs(q.x - x) - w), max(0, abs(q.z - z) - d)) + (KIT[q.kind].flat ? .3 : 0); if (l < far) { far = l; best = q; } } return best;
    },
    // лежит ли кот на чём-то мягком
    resting(me) { const r = own.indexOf(rooms.here()); if (r < 0) return false; const [x, z] = local(S, me.x, me.z); return things.some(q => { if (q.r !== r || !KIT[q.kind].rest) return false; const [w, d] = half(q.kind, q.t); return abs(q.x - x) < w && abs(q.z - z) < d && me.y > floorY(r) + .06; }); },
    // me: { x, y, z, circles }, yaw — куда смотрит камера
    update(dt, me, yaw) {
      own.forEach((R, i) => { if (R.ready && !shown[i]) { dress(i); if (!things.some(q => q.B)) for (const q of things) if (KIT[q.kind].ball && q !== carry?.from) putBall(q); } else if (!R.ready && shown[i]) { undress(i); if (!shown.some(Boolean)) { follow(); save(); for (const q of things) takeBall(q); } } });
      follow(); if (!carry) return;
      const r = own.indexOf(rooms.here()), dx = -sin(yaw), dz = -cos(yaw), H = half(carry.kind, carry.t), [lx, lz] = local(S, S.x + dx, S.z + dz), far = .85 + abs(lx) * H[0] + abs(lz) * H[1]; /* ближний край вещи всегда у самого носа */ ghost.visible = true;
      if (r < 0) { carry.no = 'Это ставят только у себя дома'; ghost.position.set(me.x + dx * far, me.y, me.z + dz * far); }
      else { const R = own[r], [a, b] = local(S, me.x + dx * far, me.z + dz * far), x = min(R.w - H[0] - .03, max(-R.w + H[0] + .03, a)), z = min(R.d - H[1] - .03, max(-R.d + H[1] + .03, b)), [X, Z] = S.world(x, z); Object.assign(carry, { x, z, r }); carry.no = trouble(carry.kind, r, x, z, carry.t, me); ghost.position.set(X, floorY(r), Z); }
      const want = (S.turn + carry.t) * PI / 2; carry.turn += Math.atan2(sin(want - carry.turn), cos(want - carry.turn)) * (1 - Math.exp(-18 * dt)); ghost.rotation.y = carry.turn;
      const k = KIT[carry.kind], [w, d] = half(carry.kind, 0); spot.scale.set(w * 2 + .3, 1, d * 2 + .3); spot.material.color.set(carry.no ? '#e2452f' : '#7fd44a'); if (k.ball) spot.position.y = .035;
    },
  };
};
