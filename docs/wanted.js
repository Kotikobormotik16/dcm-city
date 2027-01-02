// Розыск: за удар по жителю дают звёзды, и приходит полиция. Чем больше звёзд, тем больше псов.
// Сам пёс (как он гонится, рычит и кусает) описан в dog.js, а здесь — сколько их, откуда они приходят и когда уходят.
window.makeWanted = (T, SUN, scene, { world, town, people, me, see, toast, loot, makeBar }) => {
  const { sin, cos, min, max, abs, hypot, floor, random, PI } = Math;
  /* числа, которые можно менять */
  const COPS = [0, 2, 3, 5, 7, 10];     // сколько псов гонится за игроком при 0, 1, 2, 3, 4 и 5 звёздах
  const HEAT = [1, 4, 8, 14, 22];       // сколько нужно «плохих очков» для каждой звезды. Удар — 1 очко, житель без сил — 3
  const TURNS = [1, 1, 2, 2, 3, 3];     // сколько псов нападает сразу, остальные ждут очереди
  const SPEED = [1, 1, 1.06, 1.12, 1.2, 1.3]; // во сколько раз быстрее они бегут
  const PATROL = { город: 2, горы: 1, ферма: 1 }; // сколько полицейских гуляет рядом, когда всё спокойно
  const RUN = 8;                        // столько секунд даём полиции, чтобы добежать после вызова
  const DOWN = 5, REST = 60;            // сколько секунд побеждённый пёс лежит, прежде чем убежать, и сколько потом не выходит на службу
  const HIDE = 6, COOL = 7;             // сколько секунд нужно прятаться, чтобы звёзды замигали, и сколько — чтобы погасла одна

  const box = document.querySelector('#stars'); box.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1.8l3.1 6.6 7.1.9-5.2 5 1.3 7.2L12 18l-6.3 3.5L7 14.3l-5.2-5 7.1-.9z"/></svg>'.repeat(5);
  let heat = 0, stars = 0, lost = 0, slow = 0, wasKo = false, boom = 0; const units = [], known = { x: 0, z: 0 };
  const place = () => { const y = world.ground(me.x, me.z); return y > 14 ? 'горы' : hypot(me.x - 175, me.z + 85) < 75 ? 'ферма' : 'город'; };
  const show = () => { [...box.children].forEach((s, i) => s.classList.toggle('on', i < stars)); box.hidden = !stars; box.setAttribute('aria-label', `Розыск: ${stars} из 5`); };
  const set = n => { if (n === stars) return; const up = n > stars; stars = n; show(); if (up) { box.classList.remove('jump'); void box.offsetWidth; box.classList.add('jump'); } };
  function crime(points) {
    if (me.ko > 0) return; if (!stars) toast('Тебя разыскивает полиция! Убеги и спрячься'); heat = min(HEAT[4] + 6, heat + points); set(HEAT.filter(h => heat >= h).length); lost = min(lost, 0) || (T0.known ? 0 : -RUN); T0.known = true; known.x = me.x; known.z = me.z;
  }
  const calm = () => { heat = 0; lost = 0; T0.known = false; set(0); };

  // что полицейский спрашивает у города
  const T0 = {
    ...town, lie: 1e9 /* сам не встаёт: проиграл — значит проиграл */, known: false, get wanted() { return stars > 0; }, get speed() { return SPEED[stars]; },
    turn: self => { const busy = units.filter(u => u.dog.on && ['рычит', 'прыгает', 'кусает'].includes(u.dog.state)); return busy.some(u => u.dog === self) || busy.length < TURNS[stars]; },
    avoid: (self, a) => people.avoid(self, a), taken: (self, x, z) => people.taken(self, x, z), // на обходе полицейский тоже обходит игрока и жителей
    struck: (self, ko) => { crime(ko ? 3 : 1); if (ko) loot(self); },
    // обход: следующая точка на тротуаре или на тропе
    beat(self) {
      if (self.goal) return self.goal; if (self.path) { const { p } = self.path; self.path.i += self.path.d; if (self.path.i < 0 || self.path.i >= p.length) { self.path.d *= -1; self.path.i += self.path.d * 2; } return self.goal = p[self.path.i]; }
      const n = self.node || town.nearest(self.at.x, self.at.z); if (!n) return self.goal = [self.at.x + (random() - .5) * 8, self.at.z + (random() - .5) * 8]; const next = n.to.filter(m => m !== self.prev), m = next[floor(random() * next.length)] || n.to[0]; self.prev = n; self.node = m; return self.goal = [m.x, m.z];
    },
  };
  /* ---------- кот в воде: псы окружают ---------- */
  // Места на берегу. У озера — ровным кругом, у моря — дугой вдоль берега, как можно дальше друг от друга
  const ring = { n: 0, x: 0, z: 0, lake: false, spots: [], t: 0 };
  function circle(n, x, z) {
    const P = world.pond, lake = hypot(x - P.x, z - P.z) < P.r + 8; if (ring.n === n && ring.lake === lake && (lake || hypot(ring.x - x, ring.z - z) < 7)) return; Object.assign(ring, { n, x, z, lake });
    if (lake) { const a = Math.atan2(x - P.x, z - P.z); ring.spots = Array.from({ length: n }, (_, i) => town.rim(a + i / n * 2 * PI, .5)); }
    else {
      const all = []; for (let i = 0; i < 36; i++) { const a = i * PI / 18; for (let r = 1; r < 50; r++) if (town.firm(x + sin(a) * r, z + cos(a) * r)) { const q = r + 1.4, X = x + sin(a) * q, Z = z + cos(a) * q; if (town.firm(X, Z) && !town.housed(X, Z, .6)) all.push([X, Z, r]); break; } }
      all.sort((a, b) => a[2] - b[2]); const good = all.filter(q => q[2] < (all[0]?.[2] || 0) + 16); ring.spots = good.splice(0, 1); while (ring.spots.length < n && good.length) { const far = q => min(...ring.spots.map(s => hypot(s[0] - q[0], s[1] - q[1]))), i = good.reduce((b, q, i) => far(q) > far(good[b]) ? i : b, 0); if (far(good[i]) < 1.6) break; ring.spots.push(good.splice(i, 1)[0]); }
    }
    // каждый бежит к своему месту: сначала выбирает тот, кому ближе всех
    const dogs = units.filter(u => u.dog.alive).map(u => u.dog), free = [...ring.spots]; for (const d of dogs) d.spot = null; while (dogs.length && free.length) { let best = [1e9]; dogs.forEach((d, i) => free.forEach((s, j) => { const l = hypot(d.at.x - s[0], d.at.z - s[1]); if (l < best[0]) best = [l, i, j]; })); dogs.splice(best[1], 1)[0].spot = free.splice(best[2], 1)[0]; }
  }
  // где сейчас стоять псу. null — кот на суше, окружать не надо
  T0.siege = self => ring.on ? self.spot || null : null;
  function surround() {
    const x = T0.known ? me.x : known.x, z = T0.known ? me.z : known.z; ring.on = stars > 0 && me.ko <= 0 && !world.lab?.inside && !world.rooms.here() && !town.firm(x, z) && world.ground(x, z) < .15; if (!ring.on) { ring.n = 0; return; }
    const dogs = units.filter(u => u.dog.alive); circle(dogs.length, x, z); if (dogs.some(u => !u.dog.spot) && ring.spots.length >= dogs.length) { ring.n = 0; circle(dogs.length, x, z); }
  }
  const own = () => { for (const c of people.cops.splice(0)) { const dog = window.makePolice(T, SUN, scene, { town: T0, body: c.body, look: window.DOG.clean(c.s.base) }), first = !units.some(u => u.s === c.s); dog.off(); units.push({ dog, s: c.s, bar: Object.assign(makeBar(first ? c.s.name : 'Полицейский'), { up: true }) }); } };

  // откуда прийти: не на глазах у игрока, но и не слишком далеко
  function spot(from, to) {
    const list = town.net.filter(n => { const l = hypot(n.x - me.x, n.z - me.z); return l > from && l < to; }).map(n => ({ x: n.x, z: n.z, node: n }));
    if (list.length < 3) for (const r of town.roads) r.forEach(([x, z], i) => { const l = hypot(x - me.x, z - me.z); if (l > from && l < to) list.push({ x, z, path: { p: r, i, d: random() < .5 ? 1 : -1 } }); });
    for (let i = 0; i < 12 && stars; i++) { const a = random() * 2 * PI, r = from + random() * (to - from), x = me.x + sin(a) * r, z = me.z + cos(a) * r; if (list.length < 3 && town.dry(x, z) && !town.housed(x, z, 1) && abs(world.ground(x, z) - me.y) < 16) list.push({ x, z }); }
    const good = list.filter(q => town.dry(q.x, q.z) && !people.seen(q.x, world.ground(q.x, q.z), q.z) && !units.some(u => u.dog.on && hypot(u.dog.at.x - q.x, u.dog.at.z - q.z) < 2)); return good[floor(random() * good.length)] || null;
  }
  // побеждённый пёс больше не дерётся: полежал, встал и убежал подальше от игрока
  function retreat(dt) {
    for (const u of units) {
      if (!u.dog.on || u.dog.alive) { u.down = 0; u.rest = max(0, (u.rest || 0) - dt); continue; }
      u.rest = REST; u.down = (u.down || 0) + dt; const { at } = u.dog, far = (x, z) => hypot(x - me.x, z - me.z), l = far(at.x, at.z);
      if (u.dog.state === 'лежит' && u.down > DOWN) {
        const a = Math.atan2(at.x - me.x, at.z - me.z), goals = town.net.filter(n => { const q = hypot(n.x - at.x, n.z - at.z); return q > 25 && q < 75; }).map(n => [n.x, n.z]), run = goals.length ? goals.reduce((p, q) => far(...q) > far(...p) ? q : p) : [at.x + sin(a) * 60, at.z + cos(a) * 60];
        u.dog.trail = null; u.dog.leave([run]);
      } else if (u.down > DOWN + 2 && (l > 45 || (l > 14 && !people.seen(at.x, at.y, at.z)) || u.down > DOWN + 25)) u.dog.off();
    }
  }
  function call(from, to) { // вызываем ещё одного: сначала того, кто служит в этом месте
    const here = place(), free = units.filter(u => !u.dog.on && !u.rest), pick = free.filter(u => u.s.place === here), rest = stars ? free : []; const pool = pick.length ? pick : rest; if (!pool.length) return false;
    const p = spot(from, to); if (!p) return false; const names = units.filter(u => u.dog.on).map(u => u.s.name), u = pool.reduce((a, b) => names.filter(n => n === b.s.name).length < names.filter(n => n === a.s.name).length ? b : a); // чтобы Капитанов и Кексов было поровну
    u.dog.place(p.x, p.z, Math.atan2(me.x - p.x, me.z - p.z)); Object.assign(u.dog, { node: p.node || null, prev: null, path: p.path || null, goal: null }); return true;
  }
  show();
  return {
    units, crime, calm, get stars() { return stars; }, get known() { return T0.known; }, get heat() { return heat; }, get place() { return place(); }, call,
    get list() { return units.filter(u => u.dog.on).map(u => u.dog); },
    update(dt, cat, camera) { // cat — всё, что псу нужно знать о герое (смотри dog.js)
      own(); retreat(dt); const active = units.filter(u => u.dog.on); if (world.weather && boom !== world.weather.now.boom) { boom = world.weather.now.boom; if (boom) for (const u of active) u.dog.spook(); } if (cat.ko && !wasKo) calm(); wasKo = cat.ko;
      if ((slow -= dt) < 0) {
        slow = .2; const inside = !!world.rooms.here();
        if (stars) { // видит ли игрока хоть один пёс
          T0.known = !cat.hidden && !inside && !cat.ko && active.some(({ dog }) => { if (!dog.alive) return false; const l = hypot(dog.at.x - me.x, dog.at.z - me.z); return l < 4 || (l < 38 && see(dog.at, me)); }); if (T0.known) { known.x = me.x; known.z = me.z; }
        }
        const want = stars ? COPS[stars] : world.rooms.here() ? 0 : PATROL[place()];
        for (const u of active) { const l = hypot(u.dog.at.x - me.x, u.dog.at.z - me.z), hid = !people.seen(u.dog.at.x, u.dog.at.y, u.dog.at.z); if (l > 85 || (l > (stars ? 62 : 30) && hid && (stars || active.length > want || l > 65))) { u.dog.off(); break; } }
        const n = units.filter(u => u.dog.on && (!stars || u.dog.alive)).length; if (n < want) call(stars ? 20 : 26, stars ? 46 : 58);
      }
      if (stars) { if (T0.known) lost = 0; else if ((lost += dt) > HIDE + COOL) { lost = HIDE; set(stars - 1); heat = stars ? HEAT[stars - 1] : 0; if (!stars) { calm(); toast('Полиция тебя потеряла'); } } } box.classList.toggle('blink', stars > 0 && lost > HIDE - 2);
      surround(); const seenCat = { ...cat, x: T0.known ? me.x : known.x, z: T0.known ? me.z : known.z };
      // когда псов много, густая шерсть и тень достаются только ближним: так игра не тормозит
      active.map(u => [u.dog, camera.position.distanceTo(u.dog.chest)]).sort((a, b) => a[1] - b[1]).forEach(([dog], i) => { dog.rank = i; });
      for (const { dog } of active) if (dog.on) dog.update(dt, { ...seenCat, circles: cat.circles }, camera);
      for (let i = 0; i < active.length; i++) for (let j = 0; j < i; j++) { const a = active[i].dog, b = active[j].dog, dx = a.at.x - b.at.x, dz = a.at.z - b.at.z, l = hypot(dx, dz) || 1e-6, k = (.95 - l) * min(1, 5 * dt) / 2; if (k > 0 && a.alive && b.alive) for (const [d, s] of [[a, 1], [b, -1]]) { const X = d.at.x + s * dx / l * k, Z = d.at.z + s * dz / l * k; if (town.firm(X, Z)) { d.at.x = X; d.at.z = Z; } } } // не стоят друг в друге
      for (const u of units) if (u.dog.on || u.bar.up) { u.bar.up = u.dog.on; u.bar.update(max(0, u.dog.hp), u.dog.full, u.dog.top, camera, u.dog.alive && (u.dog.hp < u.dog.full || (stars > 0 && (u.dog.warn || u.dog.seek))), dt, u.dog.warn ? 'warn' : u.dog.seek ? 'seek' : ''); }
    },
  };
};
