// Мышиные повозки: две мыши везут повозку, а кот правит. Остановки построены в houses.js (stops).
// W — вперёд, S — тормоз и назад, A и D — повороты, F — сесть и выйти. Мыши бегают только по дорогам и сами держатся дороги на поворотах. В мороз на гору они не идут.
window.CART = {
  price: 5,              // сколько искр стоит взять повозку
  speed: { stone: 11, sand: 10, wood: 8, grass: 10, snow: 7 }, // метров в секунду: по дороге быстрее всего
  back: 2.5, cold: 31,   // скорость назад; выше этой высоты мышам холодно
  ram: 3, hurt: 14,      // с какой скорости повозка сбивает и сколько урона добавляет каждый лишний метр в секунду
  away: 130,             // если уйти от повозки так далеко, мыши сами вернутся на остановку
};
window.makeCarts = (T, scene, { world, land, floor, close, purse, toast, dust, mob, onRam }) => { // onRam(кого сбили, урон, куда отбросило)
  const { sin, cos, min, max, abs, hypot, exp, atan, PI, random } = Math, C = window.CART, clamp = (x, a = 0, b = 1) => min(b, max(a, x)), near = (a, b, k, dt) => a + (b - a) * (1 - exp(-k * dt)), wrap = a => Math.atan2(sin(a), cos(a));

  const art = window.makeWagon(T), PAIRS = [['grey', 'brown'], ['sand', 'white'], ['dark', 'grey'], ['ginger', 'sand']]; // каких мышей запрягли на каждой остановке

  /* ---------- повозки стоят на остановках ---------- */
  const list = world.kit.places.stops.map(s => ({ stop: s, x: s.cart[0], z: s.cart[1], y: land(...s.cart), yaw: s.yaw, v: 0, roll: 0, pitch: 0, bank: 0, view: null, paid: false })); let on = null, t = 0, step = 0, rut = 0, stuck = 0, said = -9;
  for (const q of list) setTimeout(() => lie(q, 0), 0);
  const SEAT = .5; let hop = null; // SEAT — на какой высоте сидит кот, hop — прыжок в повозку или из неё
  const say = text => { if (t - said > 2.5) { said = t; toast(text); } };
  const home = q => Object.assign(q, { x: q.stop.cart[0], z: q.stop.cart[1], y: land(...q.stop.cart), yaw: q.stop.yaw, v: 0, paid: false, pitch: 0, bank: 0 }) && lie(q, 0);
  const BODY = [[1.72, .34], [1.1, .36], [0, .62], [-.45, .58]], at = (q, o) => [q.x + sin(q.yaw) * o, q.z + cos(q.yaw) * o];
  const near1 = me => on || me.swim ? null : list.find(q => abs(q.y - me.y) < 1 && BODY.some(([o, r]) => { const [x, z] = at(q, o); return hypot(x - me.x, z - me.z) < r + 1.15; })) || null;
  // повозка лежит на земле: нос поднимается в горку
  function lie(q, dt) {
    const mid = floor(q.x, q.z, q.y + .6), F = floor(...at(q, 1.5), q.y + 1), B = floor(...at(q, -.3), q.y + .6), k = dt ? exp(-14 * dt) : 0; q.pitch = clamp(atan((F - B) / 1.8), -.6, .6) * (1 - k) + (q.pitch || 0) * k; q.y = mid * (1 - k) + q.y * k;
  }
  // повозка и мыши твёрдые: кот их обходит, а не проходит насквозь. rub — круги, из которых сложен кот
  function block(me, rub) {
    if (on) return; for (const q of list) { if (abs(q.x - me.x) + abs(q.z - me.z) > 5 || me.y > q.y + 1 || me.y < q.y - 1) continue; const s = sin(q.yaw), c = cos(q.yaw);
      for (const [x0, z0, r] of rub()) for (const [u, v, w, h] of [[.64, 0, .74, .95], [.48, 1.62, .42, .45], [.06, 1.1, .5, .45]]) { // половина ширины, середина, половина длины, высота: кузов, мыши и дышло
        if (me.y > q.y + h) continue; const dx = x0 - q.x, dz = z0 - q.z, a = dx * c - dz * s, b = dx * s + dz * c - v, ex = a - clamp(a, -u, u), ez = b - clamp(b, -w, w); let d = hypot(ex, ez), nx, nz, k; if (d >= r) continue; if (d > 1e-5) { k = r - d; nx = ex / d; nz = ez / d; } else { const gap = u - abs(a), end = w - abs(b); if (gap < end) { k = gap + r; nx = Math.sign(a) || 1; nz = 0; } else { k = end + r; nx = 0; nz = Math.sign(b) || 1; } }
        const X = nx * c + nz * s, Z = -nx * s + nz * c, go = min(k, .12); me.x += X * go; me.z += Z * go; const into = me.vx * X + me.vz * Z; if (into < 0) { me.vx -= into * X; me.vz -= into * Z; } } }
  }
  // сбили кого-то: он летит вперёд и вбок, повозка вздрагивает и теряет скорость. За это сразу начинается погоня
  function ram(foe, q, s, c, side) {
    const v = q.v, k = side < 0 ? -.5 : .5, d = [s + c * k, c - s * k], l = hypot(...d), damage = Math.round(10 + (v - C.ram) * C.hurt); d[0] /= l; d[1] /= l; q.v *= .55; if (q.view) { q.view.hit = .8; q.view.vp = (q.view.vp || 0) + 1.2; }
    onRam(foe, damage, d, v); dust(foe.at.x, foe.at.y + .3, foe.at.z, 9, 1.1); window.SOUND.cry('mouse', 'hello', { at: q, gap: .3 });
  }
  function push(q) { // стены, заборы и деревья
    for (const [o, r] of BODY) { const [x, z] = at(q, o); for (const b of close(x, z)) {
      if (b.thru || b.ramp || b.y1 <= q.y + .36 || b.y0 >= q.y + 1.2) continue; let dx = x - clamp(x, b.x0, b.x1), dz = z - clamp(z, b.z0, b.z1), d = hypot(dx, dz), k;
      if (b.r) { dx = x - b.cx; dz = z - b.cz; const l = hypot(dx, dz) || 1e-6; d = l - b.r; if (d >= r) continue; k = r - d; dx /= l; dz /= l; } else if (d >= r) continue; else if (d > 1e-6) { k = r - d; dx /= d; dz /= d; }
      else { const e = [[x - b.x0, -1, 0], [b.x1 - x, 1, 0], [z - b.z0, 0, -1], [b.z1 - z, 0, 1]].sort((p, w) => p[0] - w[0])[0]; k = e[0] + r; dx = e[1]; dz = e[2]; }
      k = min(k, .25); q.x += dx * k; q.z += dz * k; const into = (sin(q.yaw) * dx + cos(q.yaw) * dz) * Math.sign(q.v); if (into < -.3) q.v *= 1 + into * .6; } }
  }
  function bad(q) { // почему мыши дальше не пойдут
    if (world.rooms.here() || world.indoor?.() > .1) return 'Повозка сюда не влезет';
    for (const o of q.v < 0 ? [-.7] : [1.9, 1]) { const [x, z] = at(q, o), l = land(x, z), f = floor(x, z, q.y + .5); if (l < .1 && f < .15) return 'Мыши боятся воды!'; if (f > C.cold) return 'Мышам тут холодно! Дальше пешком'; if (f === l) { const [gx, gz] = world.slope(x, z); if ((gx * sin(q.yaw) + gz * cos(q.yaw)) * Math.sign(q.v || 1) > .72) return 'Слишком круто для повозки'; } } return '';
  }
  // мыши держатся дороги: у края сами поворачивают вдоль неё, а съехать с неё нельзя
  function rails(q, dt, f) {
    const way = Math.sign(q.v || f || 1), [ax, az] = at(q, way * (1.6 + abs(q.v) * .22)), A = world.lane(ax, az), L = world.lane(q.x, q.z); if (!A || !L) return;
    const help = (R, k) => { const along = cos(R.yaw - q.yaw) >= 0 ? R.yaw : R.yaw + PI, d = wrap(along - q.yaw); q.side ||= Math.sign(d) || 1; /* начали поворачивать в одну сторону — туда и поворачиваем, иначе на углу мыши не могут выбрать дорогу */ q.yaw = wrap(q.yaw + (Math.sign(d) === q.side ? clamp(abs(d), 0, 1) : .6) * q.side * k * dt); return abs(d); };
    if (A.over > -.35 && (abs(q.v) > .4 || f)) { const d = help(A, clamp(A.over + .6, .2, 1.6) * 2.6); if (A.over > .5 && d > .9) { if (abs(q.v) > 1.5) q.v *= exp(-4 * dt); if (d > 1.1 && A.over > 1) say('Мыши бегают только по дорогам'); } } else q.side = 0;
    // угол между двумя улицами: нос смотрит вдоль новой, а колёса держит старая. Рулим к середине новой
    if (f > 0 && L.over > -.12 && A.over > .2 && hypot(A.x - q.x, A.z - q.z) > .5 && abs(q.v) < 5) { const e = wrap(Math.atan2(A.x - q.x, A.z - q.z) - q.yaw); if (abs(e) < 1.9) q.yaw = wrap(q.yaw + clamp(e, -1, 1) * 3.4 * dt); }
    if (L.over > 0) { const k = min(L.over, 6 * dt + max(0, L.over - .4)) / (L.d || 1); q.x += (L.x - q.x) * k; q.z += (L.z - q.z) * k; }
  }
  function enter(q, me) {
    if (hop) return null; if (!q.paid) { if (!purse.add(-C.price)) return toast(`Нужно ${C.price} искр: мышам на сыр`), null; q.paid = true; }
    for (const p of list) if (p !== q && p.paid) home(p); on = q; q.v = 0; window.SOUND.cry('mouse', 'hello', { at: q }); toast('W — вперёд, A и D — повороты, S — назад, F — выйти'); hop = { q, out: false, t: 0, from: [me.x, me.y, me.z], to: [q.x, q.y, q.z] }; return { cart: q };
  }
  function leave(me) { // выходим туда, где есть место
    if (hop || !on) return; const q = on; q.v = 0; for (const a of [PI / 2, -PI / 2, PI]) { const x = q.x + sin(q.yaw + a) * 1.25, z = q.z + cos(q.yaw + a) * 1.25, f = floor(x, z, q.y + .5); if (abs(f - q.y) < .7 && f > -.2 && !close(x, z).some(b => b.y1 > f + .4 && b.y0 < f + .9 && x > b.x0 - .35 && x < b.x1 + .35 && z > b.z0 - .35 && z < b.z1 + .35)) { Object.assign(me, { x, z, y: f }); break; } }
    const to = { x: me.x, y: me.y, z: me.z }; Object.assign(me, { x: q.x, z: q.z, y: q.y + SEAT, vx: 0, vz: 0, sprint: false }); hop = { q, out: true, t: 0, from: [q.x, q.y + SEAT, q.z], to: [to.x, to.y, to.z] }; on = q;
  }
  // кот запрыгивает в повозку и выпрыгивает из неё. Вернёт true, когда приземлился на землю
  function fly(dt, me) {
    const { from: a, to: b, out } = hop, q = on, T_ = .48; hop.t += dt; const k = min(1, hop.t / T_), up = .42; if (!out) { b[0] = q.x - sin(q.yaw) * .12; b[2] = q.z - cos(q.yaw) * .12; b[1] = q.y + SEAT; }
    const yaw = Math.atan2(b[0] - a[0], b[2] - a[2]); Object.assign(me, { x: a[0] + (b[0] - a[0]) * k, z: a[2] + (b[2] - a[2]) * k, y: a[1] + (b[1] - a[1]) * k + up * 4 * k * (1 - k), vx: 0, vz: 0, vy: ((b[1] - a[1]) + up * 4 * (1 - 2 * k)) / T_, ground: false, fell: 0 }); me.yaw += wrap((k < .7 || out ? yaw : q.yaw) - me.yaw) * (1 - exp(-12 * dt));
    if (k < 1) return false; if (q.view) q.view.hit = out ? -.25 : .55; hop = null; me.ground = true; me.vy = 0; if (out) { on = null; dust(me.x, me.y, me.z, 5, .6); return true; } window.SOUND.nature?.one('wood', .4, { rate: .8 }); return false;
  }
  function drive(dt, me, keys) {
    if (hop) return fly(dt, me); const q = on, f = (keys.KeyW ? 1 : 0) - (keys.KeyS ? 1 : 0), r = (keys.KeyD ? 1 : 0) - (keys.KeyA ? 1 : 0), ground = world.surface(q.x, q.z, q.y), s0 = sin(q.yaw), c0 = cos(q.yaw), [gx, gz] = world.slope(q.x, q.z), up = (gx * s0 + gz * c0) * Math.sign(q.v || 1);
    let top = (C.speed[ground] || 8) * clamp(1 - max(0, up) * .9, .35, 1);
    for (const foe of mob()) if (foe.alive && abs(foe.at.y - q.y) < 1) { const dx = foe.at.x - q.x, dz = foe.at.z - q.z, a = dx * s0 + dz * c0, b = abs(dx * c0 - dz * s0); if (q.v > C.ram && a > .4 && a < 2.5 + q.v * dt && b < .48 + .3 && !foe.still && !foe.room && !((foe.bump || 0) > t)) { foe.bump = t + .9; ram(foe, q, s0, c0, dx * c0 - dz * s0); continue; } // на полном ходу повозка сбивает, а медленная просто отодвигает
      for (const [o, w] of BODY) { const [x, z] = at(q, o), ex = foe.at.x - x, ez = foe.at.z - z, d = hypot(ex, ez) || 1e-6, k = min(w + .3 - d, 4 * dt); if (k > 0 && !foe.room && !foe.still) { foe.at.x += ex / d * k; foe.at.z += ez / d * k; } } }
    const want = f > 0 ? top : f < 0 ? -C.back : 0; q.v = q.v > want ? max(want, q.v - dt * (f < 0 ? 13 : f > 0 ? 9 : 4.5)) : min(want, q.v + dt * (q.v < 0 ? 12 : 5.5));
    const grip = clamp(abs(q.v) / 2.2, 0, 1) * (1.9 - abs(q.v) * .07) || 0; q.steer = near(q.steer || 0, r, 7, dt); q.yaw = wrap(q.yaw - q.steer * dt * (abs(q.v) < .8 && !f ? .9 * abs(r) : grip * (q.v < 0 ? -1 : 1)));
    const old = [q.x, q.z]; q.x += sin(q.yaw) * q.v * dt; q.z += cos(q.yaw) * q.v * dt; push(q); me.x = q.x; me.z = q.z; world.keep?.(q);
    rails(q, dt, f);
    if (abs(q.v) > .05) { const no = bad(q); if (no) { say(no); [q.x, q.z] = old; q.v *= -.15; const L = f && world.lane(q.x, q.z); if (L) { const d = wrap((cos(L.yaw - q.yaw) >= 0 ? L.yaw : L.yaw + PI) - q.yaw); q.yaw = wrap(q.yaw + clamp(d, -2.4 * dt, 2.4 * dt)); } } /* упёрлись в склон — поворачивают вдоль дороги */ }
    // стоим на месте почти секунду, хотя игрок едет: мыши осматриваются и поворачивают туда, где свободная дорога
    if (f > 0 && hypot(q.x - old[0], q.z - old[1]) < .7 * dt) q.stay = (q.stay || 0) + dt; else q.stay = max(0, (q.stay || 0) - dt * .5);
    if (q.stay > .8) { let best = 9, go = 0; for (let i = -7; i <= 8; i++) { const a = i * PI / 8, x = q.x + sin(q.yaw + a) * 3.4, z = q.z + cos(q.yaw + a) * 3.4, L = world.lane(x, z), cost = (L ? max(-1, L.over) : 9) + abs(a) * .25 + (land(x, z) < .1 ? 9 : 0) + (close(x, z).some(b => !b.thru && b.y1 > q.y + .4 && b.y0 < q.y + 1 && x > b.x0 - .5 && x < b.x1 + .5 && z > b.z0 - .5 && z < b.z1 + .5) ? 4 : 0); if (cost < best) { best = cost; go = a; } } q.yaw = wrap(q.yaw + clamp(go * 3, -1, 1) * 3.6 * dt); if (q.stay > 2) q.stay = .5; }
    lie(q, dt);
    const S1 = floor(q.x + cos(q.yaw) * .55, q.z - sin(q.yaw) * .55, q.y + .5), S2 = floor(q.x - cos(q.yaw) * .55, q.z + sin(q.yaw) * .55, q.y + .5); q.bank = near(q.bank, clamp(atan((S1 - S2) / 1.1), -.3, .3) + q.steer * q.v * .008, 9, dt);
    if ((rut += abs(q.v) * dt) > .24) { for (const o of [.6, -.6]) window.PRINTS.wheel(q.x + cos(q.yaw) * o - sin(q.yaw) * .05, q.z - sin(q.yaw) * o - cos(q.yaw) * .05, q.y, q.yaw, rut * 1.04); rut = 0; } // колея
    if ((step += abs(q.v) * dt) > .75) { step = 0; window.SOUND.nature?.one(ground, .2, { rate: 1.45 }); } if (random() < dt * .09 * (abs(q.v) > 3 ? 1 : .2)) window.SOUND.cry('mouse', 'hello', { at: q, gap: 4, gain: .6 });
    Object.assign(me, { x: q.x - sin(q.yaw) * .12, z: q.z - cos(q.yaw) * .12, y: q.y + SEAT + (q.view?.y || 0), vx: sin(q.yaw) * q.v, vz: cos(q.yaw) * q.v, vy: 0, yaw: q.yaw, turn: 0, ground: true, fell: 0, sprint: false, swim: false });
  }
  function update(dt, me) {
    t += dt; for (const q of list) {
      const d = hypot(q.x - me.x, q.z - me.z); if (q !== on && (q.paid && d > C.away || !q.paid && q.v)) home(q); const show = d < 80; if (q.view) q.view.g.visible = show; if (!show) continue; if (!q.view) { q.view = art.build(PAIRS[list.indexOf(q) % 4]); scene.add(q.view.g); } const V = q.view;
      q.roll += q.v * dt; V.g.position.set(q.x, q.y, q.z); V.g.rotation.set(-(q.pitch || 0), q.yaw, -(q.bank || 0)); const e = at(q, 1.6), on_ = q === on && !hop;
      art.animate(V, q, t, dt, { night: world.sky.state.night, on: on_, near: q === on ? 9 : hypot(e[0] - me.x, e[1] - me.z), toCat: wrap(Math.atan2(me.x - e[0], me.z - e[1]) - q.yaw), reins: 1.0 });
      if (q === on && abs(q.v) > 4 && random() < dt * 14) { const o = random() < .5 ? .6 : -.6; dust(q.x + cos(q.yaw) * o - sin(q.yaw) * .3, q.y + .05, q.z - sin(q.yaw) * o - cos(q.yaw) * .3, 1, .5); } // пыль из-под колёс
    }
  }
  const pose = () => { const P = window.CAT_POSES.sit(), q = on; if (!q || hop) return null; P.w = 1; P.neck = [-.06 - .012 * abs(q.v), -.1 * (q.steer || 0), .12 * (q.steer || 0)]; P.chest += .05 * sin(q.roll * 2.2) * clamp(abs(q.v) / 8); P.tail = .1; P.side = -.15 * (q.steer || 0) + .06 * sin(t * 2); P.rise = [.95, .35, .1, -.1, -.3, -.4]; /* хвост трубой: иначе он протыкал бы заднюю стенку */ P.look = [-.5 * (q.steer || 0), .05]; return P; };
  return { list, block, near: near1, enter, leave, drive, update, pose, drop() { hop = null; if (on) { on.v = 0; on = null; } }, get hop() { return hop; }, get on() { return on; } };
};
