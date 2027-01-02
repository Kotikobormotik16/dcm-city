// Жители и карта для них: где тротуары, как обойти дом, куда идти дальше.
// Внешность и имена — в folk.js, полиция и звёзды — в wanted.js.

/* ---------- город глазами пешехода ---------- */
// Углы перекрёстков — это точки, а тротуары и зебры — линии между ними. Программисты называют такую сетку «граф».
window.makeTown = (world, { floorAt, close }) => {
  const { sin, cos, min, max, abs, hypot, atan } = Math, { ground, streets: { x: X, z: Z }, roads, kit } = world, SIDE = 3.85; // SIDE — от середины улицы до тротуара
  const clamp = (x, a, b) => min(b, max(a, x)), walls = kit.roofs.filter(r => r[4] !== 'camp'); // дома: [x, z, половина ширины, половина глубины]
  const nodes = [], at = (i, j, sx, sz) => nodes[(j * X.length + i) * 4 + (sx > 0 ? 2 : 0) + (sz > 0 ? 1 : 0)];
  const flat = (x, z) => ground(x, z) > 1.7 && abs(ground(x, z) - 2.6) < .7;
  Z.forEach(z => X.forEach(x => { for (const sx of [-1, 1]) for (const sz of [-1, 1]) nodes.push({ x: x + sx * SIDE, z: z + sz * SIDE, to: [], ok: flat(x + sx * SIDE, z + sz * SIDE), id: nodes.length }); }));
  const link = (a, b) => { if (a?.ok && b?.ok && flat((a.x + b.x) / 2, (a.z + b.z) / 2)) { a.to.push(b); b.to.push(a); } };
  Z.forEach((z, j) => X.forEach((x, i) => { for (const s of [-1, 1]) { link(at(i, j, -1, s), at(i, j, 1, s)); link(at(i, j, s, -1), at(i, j, s, 1)); if (i + 1 < X.length) link(at(i, j, 1, s), at(i + 1, j, -1, s)); if (j + 1 < Z.length) link(at(i, j, s, 1), at(i, j + 1, s, -1)); } }));

  // на площади гуляют вокруг фонтана: восемь точек кольцом, и от каждой второй дорожка к тротуару
  // clear: не проходит ли прямая линия сквозь дом
  const clear = (x0, z0, x1, z1, pad = .4) => {
    const dx = x1 - x0, dz = z1 - z0; for (const [x, z, w, d] of walls) {
      let a = 0, b = 1; for (const [p, v, lo, hi] of [[x0, dx, x - w - pad, x + w + pad], [z0, dz, z - d - pad, z + d + pad]]) { if (abs(v) < 1e-6) { if (p < lo || p > hi) a = 2; continue; } const m = (lo - p) / v, n = (hi - p) / v; a = max(a, min(m, n)); b = min(b, max(m, n)); } if (a < b) return false;
    } return true;
  };
  const ring = [...Array(8)].map((_, i) => ({ x: world.fount.x + sin((i + .5) * Math.PI / 4) * 10.5, z: world.fount.z + cos((i + .5) * Math.PI / 4) * 10.5, to: [], ok: true, id: nodes.length + i })), walk = nodes.filter(n => n.ok && n.to.length);
  ring.forEach((n, i) => { link(n, ring[(i + 1) % 8]); walk.filter(m => clear(n.x, n.z, m.x, m.z)).sort((a, b) => hypot(a.x - n.x, a.z - n.z) - hypot(b.x - n.x, b.z - n.z)).slice(0, 1).forEach(m => link(n, m)); }); nodes.push(...ring);
  const net = nodes.filter(n => n.ok && n.to.length);
  const housed = (x, z, pad = 0) => walls.some(([a, b, w, d]) => abs(x - a) < w + pad && abs(z - b) < d + pad);
  const dry = (x, z) => ground(x, z) > 1 && !(world.water?.(x, z, ground(x, z)) > ground(x, z) + .25); // суша, а не вода
  // можно ли здесь стоять на лапах: песок у самой воды ещё годится, а дальше глубоко
  const firm = (x, z) => ground(x, z) > .15 && !(world.water?.(x, z, ground(x, z)) > ground(x, z) + .25);
  // берег озера: на каком расстоянии от его середины начинается суша, по 48 сторонам
  const P = world.pond, SIDES = 48, bank = Array.from({ length: SIDES }, (_, i) => { const a = i / SIDES * 2 * Math.PI; for (let r = P.r + 14; r > 3; r -= .25) if (!firm(P.x + sin(a) * r, P.z + cos(a) * r)) return r + 1.1; return 3; });
  const shore = a => { const q = (a / (2 * Math.PI) % 1 + 1) % 1 * SIDES, i = Math.floor(q), f = q - i; return bank[i % SIDES] * (1 - f) + bank[(i + 1) % SIDES] * f; }, rim = (a, more = 0) => { const r = shore(a) + more; return [P.x + sin(a) * r, P.z + cos(a) * r]; };
  // прямая дорога идёт через озеро? Тогда бежим вдоль берега в ту сторону, где ближе
  function round(a, x, z) {
    const px = a.x - P.x, pz = a.z - P.z, l = hypot(px, pz), dx = x - a.x, dz = z - a.z, d = hypot(dx, dz); if (l > 70 || d < 1) return null; let wet = false;
    for (let s = 1; s < d && !wet; s += 1.5) { const u = px + dx / d * s, v = pz + dz / d * s, q = hypot(u, v); if (q < 32 && q < shore(Math.atan2(u, v)) - .6) wet = true; } if (!wet) return null;
    const me = Math.atan2(px, pz), to = Math.atan2(x - P.x, z - P.z), turn = Math.atan2(sin(to - me), cos(to - me)); return rim(me + clamp(turn, -.4, .4), 1);
  }
  // ближайшая точка сетки, лучше та, до которой можно дойти по прямой
  const nearest = (x, z) => { let best = null, far = 1e9; for (const n of net) { const l = hypot(n.x - x, n.z - z); if (l < far + 30 && l < 90) { const k = l + (l < 40 && clear(x, z, n.x, n.z, .2) ? 0 : 30); if (k < far) { far = k; best = n; } } } return best; };
  // самый короткий путь по сетке: каждый раз берём ближнюю точку и смотрим, куда из неё можно пойти (алгоритм Дейкстры)
  const route = (a, b) => steps(a, b).map(n => [n.x, n.z]);
  function steps(a, b) {
    const far = new Map([[a, 0]]), from = new Map(), open = new Set([a]); while (open.size) {
      let n = null; for (const q of open) if (!n || far.get(q) < far.get(n)) n = q; if (n === b) break; open.delete(n);
      for (const q of n.to) { const l = far.get(n) + hypot(q.x - n.x, q.z - n.z); if (l < (far.get(q) ?? 1e9)) { far.set(q, l); from.set(q, n); open.add(q); } }
    } if (!far.has(b)) return []; const out = [b]; while (out[0] !== a) out.unshift(from.get(out[0])); return out;
  }
  return {
    net, clear, housed, dry, firm, rim, nearest, route, steps, walls,
    floor: (x, z, y) => floorAt(x, z, min(y, ground(x, z) + .5)),
    // куда бежать, чтобы попасть в x, z. null — прямо. who.trail — запомненный путь
    way(who, x, z) {
      const a = who.at, now = performance.now(), lake = round(a, x, z); if (lake) { who.trail = null; return lake; } if (clear(a.x, a.z, x, z)) { who.trail = null; return null; }
      if (!who.trail || now > who.trail.old || hypot(x - who.trail.x, z - who.trail.z) > 7) { const s = nearest(a.x, a.z), e = nearest(x, z); who.trail = { x, z, old: now + 1500 + Math.random() * 500, list: s && e ? [...route(s, e), [x, z]] : [] }; }
      const L = who.trail.list; while (L.length > 1 && (hypot(L[0][0] - a.x, L[0][1] - a.z) < .9 || clear(a.x, a.z, L[1][0], L[1][1]))) L.shift(); return L[0] || null;
    },
    // шаг: не проходим сквозь дома, лавочки и деревья, не заходим в воду. Возвращает высоту земли под лапами
    step(at, circles, base, hop, wasX, wasZ, dt) {
      for (const [x, z, w, d] of walls) { if (abs(at.x - x) > w + 1 || abs(at.z - z) > d + 1) continue; const px = w + .45 - abs(at.x - x), pz = d + .45 - abs(at.z - z); if (px > 0 && pz > 0) { if (px < pz) at.x += (at.x < x ? -1 : 1) * min(px, 6 * dt); else at.z += (at.z < z ? -1 : 1) * min(pz, 6 * dt); } }
      for (const b of close(at.x, at.z)) {
        if (b.ramp || b.soft || b.y1 <= base + hop + .3 || b.y0 >= base + 1) continue;
        for (const [x, z, r] of circles()) {
          if (b.r) { const dx = x - b.cx, dz = z - b.cz, l = hypot(dx, dz) || 1e-6, k = min(b.r + r - l, 6 * dt); if (k > 0) { at.x += dx / l * k; at.z += dz / l * k; } continue; }
          const dx = x - clamp(x, b.x0, b.x1), dz = z - clamp(z, b.z0, b.z1), l = hypot(dx, dz); if (l > 1e-6 && l < r) { at.x += dx / l * (r - l); at.z += dz / l * (r - l); } else if (l <= 1e-6) { const p = [x - b.x0, b.x1 - x, z - b.z0, b.z1 - z], k = p.indexOf(min(...p)); at[k < 2 ? 'x' : 'z'] += (k % 2 ? 1 : -1) * 5 * dt; }
        }
      }
      if (!firm(at.x, at.z)) {
        if (firm(wasX, wasZ)) { if (firm(at.x, wasZ)) at.z = wasZ; else if (firm(wasX, at.z)) at.x = wasX; else { at.x = wasX; at.z = wasZ; } } // край воды: скользим вдоль берега
        else { search: for (const r of [1.5, 3, 6, 12, 24]) for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8; if (firm(at.x + sin(a) * r, at.z + cos(a) * r)) { at.x = wasX + sin(a) * 5 * dt; at.z = wasZ + cos(a) * 5 * dt; break search; } } } // всё-таки оказался в воде: выбирается на ближайший берег
      }
      const f = max(floorAt(at.x, at.z, base + .5), -.45); // по дну никто не ходит: в воде голова всегда наверху
 return f > base ? min(f, base + 6 * dt) : max(f, base - 8 * dt);
    },
    tilt(at) { const s = sin(at.yaw) * .45, c = cos(at.yaw) * .45, k = (ground(at.x + s, at.z + c) - ground(at.x - s, at.z - c)) / .9; return abs(k) < .06 ? 0 : clamp(atan(k), -.7, .7); },
    roads,
  };
};

/* ---------- жители ---------- */
window.makePeople = (T, SUN, scene, { world, town, me, crime, hour, sellersReady, deeds = () => ({}) }) => {
  const { sin, cos, min, max, abs, hypot, atan2, sign, floor, random, PI } = Math, F = window.FOLK, wrap = a => a - 2 * PI * Math.round(a / (2 * PI)), clamp = (x, a, b) => min(b, max(a, x)), near = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
  /* числа, которые можно менять */
  const CROWD = { утро: 14, день: 11, вечер: 14 }; // сколько прохожих гуляет рядом с игроком. Днём многие на работе
  const NOON = 10.5, EVENING = 17; // когда начинается рабочий день и когда вечер
  const BED = 21.5, UP = 6.5;     // во сколько жители уходят домой и во сколько снова выходят. Ночью на улице только полиция
  const HEALTH = 60, FLEE = 7;    // здоровье жителя и сколько секунд он убегает
  const LIE = 10;                 // сколько лежит без сил
  const LOOK = 3;                 // за сколько метров житель замечает препятствие
  const SEE = 62;                 // дальше этого прохожих не видно, там их и нет

  const late = () => { const h = hour(); return h >= BED || h < UP; }, part = () => { const h = hour(); return h < NOON ? 'утро' : h < EVENING ? 'день' : 'вечер'; };
  // дождь и гроза: все бегут по домам, на улице никто не остаётся. Гром пугает тех, кто не успел
  const pours = () => { const W = world.weather?.now; return !!W && (W.rain > .12 || ((W.kind === 'rain' || W.kind === 'storm') && W.gray > .35)); }, hides = () => late() || pours(); // пора домой: ночь, дождь или гроза. Уходят, как только потемнело небо, и выходят, когда капли почти кончились
  // ближайшая дверь на улицу: [точка перед дверью, сама дверь]. К ней житель идёт спать
  const porches = []; for (const d of world.doors) { if (abs(d.y - world.ground(d.x, d.z)) > .7) continue; for (const s of [1, -1]) { const x = d.x + sin(d.yaw) * s * 1.05, z = d.z + cos(d.yaw) * s * 1.05; if (!town.housed(x, z, .1) && town.dry(x, z) && town.housed(d.x - sin(d.yaw) * s * .8, d.z - cos(d.yaw) * s * .8)) { porches.push({ x, z, d, s }); break; } } }
  const porch = at => porches.reduce((a, b) => hypot(b.x - at.x, b.z - at.z) < hypot(a.x - at.x, a.z - at.z) ? b : a, porches[0]);

  /* ---------- распорядок дня ---------- */
  // Утром — в магазин, днём — на работу, вечером — на площадь. Остальные просто гуляют
  const shops = world.rooms.rooms.filter(R => R.kind === 'shop').map(R => porches.filter(p => hypot(p.x - R.S.x, p.z - R.S.z) < 8).sort((a, b) => hypot(a.x - R.S.x, a.z - R.S.z) - hypot(b.x - R.S.x, b.z - R.S.z))[0]).filter(Boolean).filter(p => world.ground(p.x, p.z) < 5), square = town.net.filter(n => hypot(n.x - world.fount.x, n.z - world.fount.z) < 12);
  function plan(q) { // куда идти. У каждого свой список улиц: q.path
    q.goal = null; q.path = null; q.bored = q.life + 20 + random() * 30; const now = part(), a = q.node || town.nearest(q.at.x, q.at.z); if (!a) return;
    const close = l => l.filter(p => { const d = hypot(p.x - q.at.x, p.z - q.at.z); return d > 6 && d < 65; }), any = l => l[floor(random() * l.length)]; let what = null, p = null;
    if (now === 'утро' && random() < .7) { what = 'магазин'; p = any(close(shops)); } else if (now === 'день' && random() < .6) { what = 'работа'; p = any(close(random() < .5 ? shops : porches)); } else if (now === 'вечер' && random() < .75) { what = 'площадь'; p = any(close(square)); }
    if (!p) return; const b = what === 'площадь' ? p : town.nearest(p.x, p.z), way = b ? town.steps(a, b) : []; if (way.length < 1) return; q.node = a; q.goal = { what, p }; q.path = way.slice(1);
  }
  function arrive(q) { // пришёл
    const { what, p } = q.goal; q.goal = null; q.path = null; q.bored = q.life + 25;
    if (what === 'площадь') { q.wait = 12 + random() * 20; q.sits = random() < .75; q.eyes = [world.fount.x, world.fount.z]; q.bored = q.life + q.wait + 5; }
    else if (what === 'работа' || random() < .6) { go(q, 'домой'); q.errand = true; q.porch = p; q.trail = null; q.lost = 0; } // заходит внутрь
    else { q.wait = 5 + random() * 8; q.sits = random() < .3; q.eyes = [p.d.x, p.d.z]; } // разглядывает витрину
  }

  /* ---------- кто где живёт ---------- */
  const homes = world.rooms.rooms.filter(R => ['home', 'den', 'flat'].includes(R.kind)); { // сначала даём имена тем, кому носят посылки: у них имена не повторяются
    const first = homes.filter(R => R.kind === 'home' || (R.kind === 'flat' && homes.find(q => q.S === R.S && q.kind === 'flat') === R)); [...first, ...homes.filter(R => !first.includes(R))].forEach((R, i) => { R.owner = F.names[i % F.names.length]; });
  }
  const lairs = { cat: homes.filter(R => R.kind !== 'home'), dog: homes.filter(R => R.kind === 'home') };

  /* ---------- лепим тела ---------- */
  const list = [], cops = []; let left = 0; {
    const jobs = []; F.shapes.forEach((s, k) => jobs.push({ s, k, order: k % 8 + (k > 7 ? .5 : 0) })); F.cops.forEach((s, k) => jobs.push({ s, cop: true, order: k < 2 ? .2 + k * 3 : 4 + k })); jobs.sort((a, b) => a.order - b.order); left = jobs.length;
    const wait = ms => new Promise(r => setTimeout(r, ms)), work = async late => {
      while (late && !sellersReady()) await wait(300); const H = window.makeHelper(T, SUN);
      while (jobs.length) {
        const { s, cop } = jobs.shift(), tape = await H.shape(s.kind, F.look(s, 0), F.fine), n = cop ? s.count : (s.paints || s.coats).length;
        for (let i = 0; i < n; i++) { const body = H.make(s.kind, F.look(s, i), F.fine, tape); body.group.scale.setScalar(s.size); body.group.visible = false; scene.add(body.group); if (cop) cops.push({ s, body }); else list.push(person(s, body)); await wait(60); } left--;
      } H.stop();
    }; work(false); work(true);
  }

  function person(s, body) {
    const dog = s.kind === 'dog', at = { x: 0, y: 0, z: 0, vx: 0, vz: 0, yaw: 0 }, chest = new T.Vector3(), top = new T.Vector3(), poses = dog ? window.DOG_POSES : window.CAT_POSES;
    const C = dog ? [[0, .24], [.4, .2], [-.36, .22]] : [[0, .22], [.36, .18], [-.28, .19]], circles = () => C.map(([o, r]) => [at.x + sin(at.yaw) * o, at.z + cos(at.yaw) * o, r * s.size]);
    const q = {
      s, body, dog, at, chest, top, circles, on: false, state: 'идёт', t: 0, hp: HEALTH, full: HEALTH, base: 0, node: null, prev: null, wait: 0, pace: 1, life: random() * 9, pose: null, w: 0, name: '', tag: null, burn: 0, room: null, stuck: 0,
      get alive() { return q.on && q.state !== 'лежит'; }, person: true,
      hit(damage, d, strong) {
        if (!q.alive) return false; q.hp = max(0, q.hp - damage); body.hurt(sign(d[0] * cos(at.yaw) - d[1] * sin(at.yaw)) || 1); const push = strong ? 4 : 1.6; at.vx += d[0] * push; at.vz += d[1] * push;
        go(q, q.hp ? q.room ? 'боится' : 'бежит' : 'лежит'); crime(q.hp ? 1 : 3, q); for (const p of list) if (p !== q && p.alive && !p.room && hypot(p.at.x - at.x, p.at.z - at.z) < 9) go(p, 'бежит'); return true; // соседи всё видели и тоже убегают
      },
      scorch(n) { if (!q.alive) return false; q.hp = max(0, q.hp - n); if (!q.hp) { go(q, 'лежит'); crime(3, q); } return true; },
    };
    q.poses = poses; return q;
  }
  const go = (q, state) => { q.state = state; q.t = 0; if (['бежит', 'лежит', 'боится', 'домой'].includes(state)) { q.goal = q.path = q.eyes = null; q.wait = 0; } q.node = state === 'бежит' ? null : q.node; };
  const label = (q, name) => { if (q.name === name) return; q.name = name; if (q.tag) { scene.remove(q.tag); q.tag.material.map.dispose(); q.tag.material.dispose(); q.tag = null; } };
  const off = q => { q.on = false; q.room = null; q.body.group.visible = false; if (q.tag) q.tag.visible = false; };
  // видит ли сейчас игрок эту точку
  const ball = new T.Sphere(new T.Vector3(), 1.4), frustum = new T.Frustum(), view = new T.Matrix4(); let eye = null;
  const seen = (x, y, z) => { ball.center.set(x, y + .6, z); return frustum.intersectsSphere(ball) && town.clear(eye.x, eye.z, x, z, 0); };

  // житель выходит из двери дома
  function emerge(q) {
    const list2 = porches.filter(p => { const l = hypot(p.x - me.x, p.z - me.z); return l > 9 && l < SEE - 14 && town.nearest(p.x, p.z) && world.ground(p.x, p.z) < 5 && !list.some(o => o.on && hypot(o.at.x - p.x, o.at.z - p.z) < 3); }); if (!list2.length) return false;
    const p = list2[floor(random() * list2.length)], d = p.d, x = d.x - sin(d.yaw) * p.s * .85, z = d.z - cos(d.yaw) * p.s * .85, y = town.floor(x, z, d.y + .5); Object.assign(q.at, { x, z, y, vx: 0, vz: 0, yaw: atan2(p.x - x, p.z - z) });
    Object.assign(q, { on: true, room: null, base: y, node: null, prev: null, hp: HEALTH, wait: 0, pace: .95 + random() * .7, stuck: 0, hello: 0, pass: 0, jam: 0, climb: 0, went: 1, pose: null, w: 0, porch: p, ...NEW }); go(q, 'выходит'); d.v += p.s * 7; const L = lairs[q.s.kind]; label(q, L[(list.indexOf(q) * 7 + floor(random() * 3) * 5) % L.length].owner); return true;
  }
  const NEW = { goal: null, path: null, bored: 0, errand: false, eyes: null, mate: null, says: 0, stare: 0, noticed: 0, chatted: 0 }; // дела и разговоры начинаются заново
  // выпускаем прохожего на улицу. first — игра только началась: можно появиться и на виду
  function spawn(first) {
    const free = list.filter(q => !q.on); if (!free.length) return; const q = free[floor(random() * free.length)]; if (!first && random() < .5 && emerge(q)) return;
    for (let i = 0; i < 14; i++) {
      const a = town.net[floor(random() * town.net.length)], b = a.to[floor(random() * a.to.length)], k = random(), x = a.x + (b.x - a.x) * k, z = a.z + (b.z - a.z) * k, l = hypot(x - me.x, z - me.z);
      if (l > SEE - 6 || l < (first ? 7 : 16) || (!first && l < 48 && seen(x, me.y, z)) || !town.dry(x, z) || list.some(p => p.on && hypot(p.at.x - x, p.at.z - z) < 4)) continue;
      const y = town.floor(x, z, 99); Object.assign(q.at, { x, z, y, vx: 0, vz: 0, yaw: atan2(b.x - a.x, b.z - a.z) }); Object.assign(q, { on: true, room: null, base: y, node: b, prev: a, hp: HEALTH, wait: 0, pace: .95 + random() * .7, stuck: 0, hello: 0, pass: 0, jam: 0, climb: 0, went: 1, pose: null, w: 0, ...NEW }); go(q, 'идёт');
      const L = lairs[q.s.kind], i0 = list.indexOf(q); label(q, L[(i0 * 7 + floor(random() * 3) * 5) % L.length].owner); return;
    }
  }
  /* ---------- кто сидит дома ---------- */
  function settle(R) { // игрок подошёл к дому: сажаем туда хозяина
    const kind = R.kind === 'home' ? 'dog' : R.kind === 'den' ? 'cat' : homes.indexOf(R) % 2 ? 'cat' : 'dog', mine = list.filter(q => q.s.kind === kind), start = homes.indexOf(R) * 5; let q = null;
    for (let i = 0; i < mine.length && !q; i++) { const p = mine[(start + i) % mine.length]; if (!p.on || (!p.room && p.state === 'идёт' && hypot(p.at.x - me.x, p.at.z - me.z) > 18 && !seen(p.at.x, p.at.y, p.at.z))) q = p; } if (!q) return;
    const S = R.S, y = S.y + R.y, night = late(), bed = R.beds?.[0], doors = world.doors.filter(d => hypot(d.x - S.x, d.z - S.z) < 12 && abs(d.y - y) < 1);
    const roomy = (x, z) => !R.boxes.some(b => b.y1 > y + .06 && b.y0 < y + .8 && (b.r ? hypot(x - b.cx, z - b.cz) < b.r + .42 : x > b.x0 - .42 && x < b.x1 + .42 && z > b.z0 - .42 && z < b.z1 + .42)) && !doors.some(d => hypot(d.x - x, d.z - z) < 1.4) && !(R.holes || []).some(o => o.floor && false);
    let spot = null, far = 1e9; if (night && bed) spot = [bed[0], bed[2], .1]; else for (let i = -R.w + .7; i <= R.w - .7; i += .45) for (let j = -R.d + .7; j <= R.d - .7; j += .45) { const [x, z] = S.world(i, j), k = hypot(x - (bed ? bed[0] : S.x), z - (bed ? bed[2] : S.z)); if (k < far && k > .3 && roomy(x, z) && steady(R, x, z, y)) { far = k; spot = [x, z, 0]; } }
    if (!spot) return; off(q); Object.assign(q.at, { x: spot[0], z: spot[1], y: y + spot[2], vx: 0, vz: 0, yaw: atan2(S.x - spot[0], S.z - spot[1]) || 0 }); Object.assign(q, { on: true, room: R, base: y + spot[2], hp: HEALTH, w: 1 }); go(q, night && bed ? 'спит' : 'дома'); q.home = q.state; R.guest = q; R.night = night; label(q, R.owner);
  }
  // под лапами пол, а не дыра лестницы
  const steady = (R, x, z, y) => [[.3, 0], [-.3, 0], [0, .3], [0, -.3]].every(([a, b]) => abs(town.under(x + a, z + b, y + .1) - y) < .08);

  let slow = 0, begun = false, boom = 0; const chatter = window.makeChatter(T, scene, { list, go, seen, me, world, deeds, part });
  return {
    chatter, part, plan, shops, square, list, cops, homes, get ready() { return !left; }, off, seen, spawn, settle, avoid, taken,
    near: r => list.filter(q => q.on && hypot(q.at.x - me.x, q.at.z - me.z) < r),
    update(dt, camera) {
      eye = camera.position; frustum.setFromProjectionMatrix(view.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
      if ((slow -= dt) < 0) { // решаем, кого впустить и кого отпустить, несколько раз в секунду
        slow = .25; const out = list.filter(q => q.on && !q.room), night = late(), want = !night && town.nearest(me.x, me.z) ? pours() ? 0 : CROWD[part()] : 0;
        for (const q of out) { const l = hypot(q.at.x - me.x, q.at.z - me.z); if (l > SEE + 8 || (l > (night ? 14 : 34) && (out.length > want || l > SEE - 8) && !seen(q.at.x, q.at.y, q.at.z))) off(q); }
        const start = !begun && list.length > 5; for (let i = out.length; i < min(want, list.length - 4) && i < out.length + (start ? 6 : 1); i++) spawn(!begun); if (left === 0 || out.length > 8) begun = true;
        for (const R of homes) { const here = R.ready && !R.own; if (R.guest?.room === R && R.night !== night && R.guest.alive && !seen(R.guest.at.x, R.guest.at.y, R.guest.at.z)) { off(R.guest); R.guest = null; } /* стемнело или рассвело: хозяин лёг спать или проснулся, пока никто не смотрит */ if (R.guest && (!here || R.guest.room !== R)) { if (R.guest.room === R) off(R.guest); R.guest = null; } if (here && !R.guest && abs(me.x - R.S.x) + abs(me.z - R.S.z) < 16) settle(R); }
      }
      if (world.weather && boom !== world.weather.now.boom) { boom = world.weather.now.boom; if (boom) for (const q of list) if (q.on && !q.room && ['идёт', 'домой'].includes(q.state)) { q.wait = 0; go(q, 'боится'); } }
      for (const q of list) if (q.on) move(q, dt, camera); chatter.update(dt, eye);
    },
  };

  // обойти того, кто стоит на пути: игрока, другого жителя. Возвращает, на сколько свернуть от направления a
  function avoid(q, a) {
    const s = sin(a), c = cos(a), at = q.at; let turn = 0, best = 0;
    const check = (x, z, r) => {
      const dx = x - at.x, dz = z - at.z, ahead = dx * s + dz * c, side = dx * c - dz * s; if (ahead < -.25 || ahead > LOOK || abs(side) > r) return; // сзади, далеко или сбоку — не мешает
      const k = (1 - .6 * abs(side) / r) * (1 - .75 * max(0, ahead) / LOOK); if (k < best) return; best = k;
      if (abs(side) > .4 || !q.pass) q.pass = abs(side) < .12 ? -1 : -sign(side); // с какой стороны обходим. Почти прямо впереди — сторону не меняем, чтобы не топтаться
      turn = q.pass * (.35 + 1.15 * k);
    };
    if (abs(me.y - at.y) < 1.2) check(me.x, me.z, 1.05); for (const p of list) if (p !== q && p.on && !p.room && abs(p.at.x - at.x) < LOOK && abs(p.at.z - at.z) < LOOK) check(p.at.x, p.at.z, .85);
    if (!best) q.pass = 0; return turn;
  }
  // занята ли точка, к которой идёт житель: тогда к ней не протискиваемся, а сразу идём к следующей
  function taken(q, x, z) { return hypot(me.x - x, me.z - z) < 1.3 || list.some(p => p !== q && p.on && !p.room && hypot(p.at.x - x, p.at.z - z) < 1); }

  function move(q, dt, camera) {
    const { at, body } = q; q.t += dt; q.life += dt; const dx = me.x - at.x, dz = me.z - at.z, l = hypot(dx, dz) || 1e-6, to = atan2(dx, dz), still = q.room, close = l < 5 && abs(me.y - at.y) < 1.6; let wx = 0, wz = 0, face = null, rate = 5, pose = null, jaw = 0, wag = 0;
    const walk = (a, v) => { const k = clamp(1.25 - abs(wrap(a - at.yaw)), .1, 1); wx = sin(a) * v * k; wz = cos(a) * v * k; face = a; };
    if (['идёт', 'болтает'].includes(q.state) && !q.room && porches.length && hides(q)) { go(q, 'домой'); q.errand = false; q.porch = porch(at); q.trail = null; q.lost = 0; }
    if (q.state === 'домой') { // вечер: идёт к ближайшей двери, заходит и ложится спать
      const p = q.porch, far = hypot(p.x - at.x, p.z - at.z); if (!hides(q) && !q.errand) { go(q, 'идёт'); q.node = q.prev = null; } else if (far < .55) { go(q, 'входит'); p.d.v -= p.s * 7; } // толкает дверь
      else { const w = town.way(q, p.x, p.z), a = w ? atan2(w[0] - at.x, w[1] - at.z) : atan2(p.x - at.x, p.z - at.z); walk(a + (q.dodge || (far > 2 ? avoid(q, a) : 0)), q.pace * (pours() ? 2.3 : 1.45)); rate = 7; if ((q.went ?? 9) < q.pace * .3) { if ((q.stuck += dt) > 1) { q.stuck = 0; q.dodge = q.dodge ? -q.dodge : (random() < .5 ? 1.1 : -1.1); q.dodgeT = .9; if (++q.lost > 4) { q.lost = 0; q.climb = 1.3; } } } else q.stuck = max(0, q.stuck - dt); if (q.dodge && (q.dodgeT -= dt) < 0) q.dodge = 0; }
    } else if (q.state === 'входит') { const d = q.porch.d, a = atan2(d.x - sin(d.yaw) * q.porch.s * .9 - at.x, d.z - cos(d.yaw) * q.porch.s * .9 - at.z); walk(a, 1.3); rate = 9; if (q.t > 1.25) return off(q);
    } else if (q.state === 'выходит') { walk(atan2(q.porch.x - at.x, q.porch.z - at.z), 1.3); rate = 9; if (hypot(q.porch.x - at.x, q.porch.z - at.z) < .3 || q.t > 2) { go(q, 'идёт'); q.node = q.prev = null; }
    } else if (q.state === 'болтает') { // стоит рядом с другом и разговаривает
      const p = q.mate; if (!p) go(q, 'идёт'); else { const d = hypot(p.at.x - at.x, p.at.z - at.z), a = atan2(p.at.x - at.x, p.at.z - at.z); if (d > 1.75) walk(a, .9); else if (d < 1.15) { wx = -sin(a) * .5; wz = -cos(a) * .5; } face = a; if (q.sits && d < 1.9 && q.t > 1) pose = q.poses.sit(); wag = q.dog ? .6 : 0; }
    } else if (q.state === 'идёт') {
      if (q.wait > 0) { q.wait -= dt; if (q.eyes) { face = atan2(q.eyes[0] - at.x, q.eyes[1] - at.z); rate = 3; if (q.wait <= 0) q.eyes = null; } if (q.sits) pose = q.poses.sit(); if (l < 2.2 && close) { face = to; wag = q.dog ? .7 : 0; } }
      else if (l < 1.7 && close && !me.hidden && !(q.hello > q.life) && list.filter(p => p.on && p.wait > 0 && p.hello > p.life && hypot(p.at.x - me.x, p.at.z - me.z) < 3).length < 2) { q.wait = 1.5 + random() * 1.5; q.sits = false; q.hello = q.life + 45; if (random() < .6) window.SOUND.cry(q.dog ? 'dog' : 'folk', 'hello', { at, id: 'ж' + list.indexOf(q), gain: q.dog ? .5 : .8 }); } // встретил игрока: остановился посмотреть. Здоровается один раз, а потом идёт дальше
      else {
        q.node ??= town.nearest(at.x, at.z); if (!q.goal && q.bored < q.life) plan(q); /* надоело гулять: придумывает себе дело */ const n = q.node; if (!n) return off(q); const p = q.prev || n, a0 = atan2(n.x - p.x, n.z - p.z), px = n.x - cos(a0) * .3 * (p === n ? 0 : 1), pz = n.z + sin(a0) * .3 * (p === n ? 0 : 1); // держимся правой стороны
        const left = hypot(px - at.x, pz - at.z); if (left < .6 || (left < 2.4 && taken(q, px, pz))) { if (q.goal && !q.path.length) arrive(q); else { const next = n.to.filter(m => m !== q.prev), m = q.path?.shift() || next[floor(random() * next.length)] || n.to[0]; q.prev = n; q.node = m; if (!q.goal && random() < .22 && l > 4) { q.wait = 3 + random() * 7; q.sits = random() < .6; } } }
        else { const a = atan2(px - at.x, pz - at.z); walk(a + (q.dodge || avoid(q, a)), q.pace * (q.dog ? 1.1 : 1)); }
        if ((q.went ?? 9) < q.pace * .3) { if ((q.jam = (q.jam || 0) + dt) > 5) { q.jam = 0; q.climb = 1.3; } /* застрял надолго, например между столбом и скамейкой: перелезает */ if ((q.stuck += dt) > .9) { q.stuck = 0; q.dodge = q.dodge ? -q.dodge : (random() < .5 ? 1.1 : -1.1); q.dodgeT = 1.1; if (random() < .3) [q.node, q.prev] = [q.prev || q.node, q.node]; } } else { q.stuck = max(0, q.stuck - dt); q.jam = max(0, (q.jam || 0) - dt * .5); } if (q.dodge && (q.dodgeT -= dt) < 0) q.dodge = 0;
      }
    } else if (q.state === 'бежит') { // убегает от игрока по улице
      if (!q.node || hypot(q.node.x - at.x, q.node.z - at.z) < .9) { const from = q.node || town.nearest(at.x, at.z); if (from) q.node = (q.node ? from.to : [from, ...from.to]).reduce((a, b) => { const k = n => hypot(n.x - me.x, n.z - me.z) - (abs(wrap(atan2(n.x - at.x, n.z - at.z) - to)) < .8 ? 30 : 0); return k(b) > k(a) ? b : a; }); }
      walk(q.t < .35 || !q.node ? to + PI : atan2(q.node.x - at.x, q.node.z - at.z), q.dog ? 5 : 4.6); rate = 10; jaw = .3; if (q.t > FLEE && l > 9) { go(q, 'идёт'); q.prev = null; }
    } else if (q.state === 'боится') { pose = q.poses.fear(); if (q.room) { face = to + PI * .75; if (q.t > 5 && !(l < 2)) go(q, q.home || 'дома'); } else if (q.t > 1.1) go(q, 'идёт'); } // на улице испугался грома: присел и пошёл дальше
    else if (q.state === 'лежит') { if (q.t > LIE) { q.hp = HEALTH; go(q, q.room ? 'боится' : 'бежит'); } }
    else if (q.state === 'спит') pose = q.poses.sleep();
    else { pose = q.poses.sit(); if (close && l < 4) { face = to; rate = 2; wag = q.dog ? .5 : 0; } } // дома: сидит и поворачивается к гостю
    if (q.says > 0) { q.says -= dt; jaw = max(jaw, .22 + .22 * sin(q.life * 13)); } if (q.stare > q.life && close && ['идёт', 'болтает'].includes(q.state)) { face = to; rate = 6; if (q.state === 'идёт') wx = wz = 0; } // говорит, и смотрит на того, кому говорит
    /* движение */
    const grip = q.state === 'лежит' ? 5 : 8; at.vx = near(at.vx, wx, grip, dt); at.vz = near(at.vz, wz, grip, dt); const old = at.yaw; if (face !== null) at.yaw += clamp(wrap(face - at.yaw), -rate * dt, rate * dt); const turn = dt > 0 ? wrap(at.yaw - old) / dt : 0, x0 = at.x, z0 = at.z;
    if (still) { at.vx = at.vz = 0; } else {
      at.x += at.vx * dt; at.z += at.vz * dt; for (const p of list) if (p !== q && p.on && !p.room) { const a = at.x - p.at.x, b = at.z - p.at.z, d = hypot(a, b) || 1e-6; if (d < .7) { at.x += a / d * (.7 - d) * min(1, dt * 6); at.z += b / d * (.7 - d) * min(1, dt * 6); } }
      if (q.climb > 0 || q.state === 'входит' || q.state === 'выходит') { q.climb -= dt; const f = town.floor(at.x, at.z, q.base + .6); q.base += (f - q.base) * min(1, dt * 10); } else q.base = town.step(at, q.circles, q.base, 0, x0, z0, dt); at.y = q.base;
      if (dt > 0) q.went = near(q.went ?? 1, hypot(at.x - x0, at.z - z0) / dt, 6, dt); // с какой скоростью на самом деле идёт: упёрся в столб — почти ноль
    }
    /* показываем */
    const k = q.s.size, up = q.dog ? 1.5 : 1.15, far = hypot(eye.x - at.x, eye.y - at.y, eye.z - at.z); q.chest.set(at.x + sin(at.yaw) * .25, at.y + (q.dog ? .9 : .65) * k, at.z + cos(at.yaw) * .25); q.top.set(at.x + sin(at.yaw) * .3, at.y + up * k, at.z + cos(at.yaw) * .3);
    ball.center.set(at.x, at.y + .6, at.z); const shown = frustum.intersectsSphere(ball), g = body.group; g.visible = shown || far < 7; g.position.set(at.x, at.y, at.z); g.rotation.set(still ? 0 : -town.tilt(at), at.yaw, 0, 'YXZ'); body.shade(far < 15);
    const named = l < 4.5 && close && q.state !== 'лежит' && !me.hidden; if (named && !q.tag) { q.tag = window.nameTag({ name: q.name }); q.tag.scale.multiplyScalar(.8); scene.add(q.tag); } if (q.tag) { q.tag.visible = named; q.tag.position.copy(q.top); q.tag.position.y += .12; }
    if (!g.visible) return; q.late = (q.late || 0) + dt; q.beat = (q.beat || 0) + 1; if (q.beat % (far > 30 ? 3 : far > 15 ? 2 : 1)) return; const step = q.late; q.late = 0; // далёкие шевелятся через кадр: так быстрее
    if (pose) q.pose = pose; q.w = near(q.w, pose ? 1 : 0, 5, step); const P = q.w > .02 && q.pose ? { ...q.pose, w: q.w } : null, look = wrap(to - at.yaw), sees = close && abs(look) < 1.7 && q.state !== 'спит' && !me.hidden;
    if (P && q.state !== 'спит') P.neck = [P.neck[0], P.neck[1] + (sees ? clamp(look, -.9, .9) * .5 : .25 * sin(q.life * .5)), 0];
    body.animate({ step: still ? null : (x, z, front) => window.PRINTS.step(g, x, z, { front, dog: q.dog }), burn: q.burn, speed: hypot(at.vx, at.vz) / k, vy: 0, ground: true, turn, sun: still ? .25 : 1, floor: () => 0, lookX: P ? 0 : sees ? look : .5 * sin(q.life * .45), lookY: sees ? .1 : 0, pose: P, ko: q.state === 'лежит', jaw, wag }, step);
    body.detail(shown ? clamp(6.5 / far, .14, 1) * (far > 5 ? window.TUNE?.crowd ?? 1 : 1) : 0); // на слабом компьютере у далёких жителей шерстинок меньше, но они толще
  }
};
