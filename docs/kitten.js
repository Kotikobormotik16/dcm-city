// Котёнок Звёздочка: ждёт в тайной комнате, идёт за героем в светящийся круг, а потом живёт дома. Играть за него нельзя.
window.makeKitten = (T, scene, ctx) => {
  const { A, group, state, save, talk, travel, leave, rooms, env, farewell } = ctx, { sin, cos, min, max, abs, hypot, atan2, random, exp, PI } = Math, wrap = a => a - 2 * PI * Math.round(a / (2 * PI)), clamp = (x, a, b) => min(b, max(a, x)), near = (a, b, k, dt) => a + (b - a) * (1 - exp(-k * dt));
  const SIZE = .6, PAD = [-7, -50.5], BED = [1.6, -65.3, .27], own = rooms.rooms.find(r => r.kind === 'own'); // BED — подушка в тайной комнате, PAD — круг в логове Клыка: он переносит домой
  const at = { x: 0, y: 0, z: 0, yaw: 0, vx: 0, vz: 0 }, bubble = window.makeBubble(T, scene); let body = null, loading = false, mode = 'сидит', t = 0, wait = 4, goal = null, w = 1, life = 0, pet = 0, inRoom = false, stuck = 0, pose = null, fresh = false; // fresh — только что перенеслись: мебель дома ещё не загрузилась
  async function load(SUN) { if (loading) return; loading = true; const helper = window.makeHelper(T, SUN); body = await helper.build('cat', window.CATS.kitten, 1.3); helper.stop(); body.group.scale.setScalar(SIZE); body.group.visible = false; scene.add(body.group); settle(); }
  const settle = () => { if (state.kitten) return home(); Object.assign(at, { x: A.x + BED[0], y: A.y + BED[2], z: A.z + BED[1], yaw: 0, vx: 0, vz: 0 }); mode = 'ждёт'; };
  bubble.who = 'kitten';
  const go = m => { mode = m; t = 0; stuck = 0; };

  /* ---------- светящийся круг: переносит домой ---------- */
  const pad = new T.Group(); pad.userData.skip = true; pad.visible = false; group.add(pad); pad.position.set(A.x + PAD[0], A.y, A.z + PAD[1]);
  const glow = (c, o) => new T.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending }), disc = new T.Mesh(new T.CircleGeometry(.85, 40).rotateX(-PI / 2), glow('#3fd8c0', .5)), rim = new T.Mesh(new T.RingGeometry(.8, .9, 48).rotateX(-PI / 2), glow('#c8fff2', 1)), beam = new T.Mesh(new T.CylinderGeometry(.85, .85, 2.6, 40, 1, true), glow('#5fe8d0', .2)); disc.position.y = .03; rim.position.y = .035; beam.position.y = 1.3; pad.add(disc, rim, beam);
  const motes = Array.from({ length: 14 }, (_, i) => { const m = new T.Mesh(new T.SphereGeometry(.02, 6, 4), glow('#d8fff6', 1)); pad.add(m); return { m, a: i * 2.4, s: .3 + random() * .5, f: random() }; });

  /* ---------- дом ---------- */
  const free = (x, z, r = .24) => { const [a, b] = rooms.local(own.S, x, z); if (abs(a) > own.w - .35 || abs(b) > own.d - .35) return false; const y = own.S.y + own.y; if (abs(env().floorAt(x, z, y + .12) - y) > .07) return false; for (const q of env().close(x, z)) if (q.y1 > y + .1 && q.y0 < y + .45 && (q.r ? hypot(x - q.cx, z - q.cz) < q.r + r : x > q.x0 - r && x < q.x1 + r && z > q.z0 - r && z < q.z1 + r)) return false; return true; };
  const clear = (x0, z0, x1, z1) => { const l = hypot(x1 - x0, z1 - z0), n = Math.ceil(l / .15); for (let i = 1; i <= n; i++) if (!free(x0 + (x1 - x0) * i / n, z0 + (z1 - z0) * i / n, .17)) return false; return true; };
  const spot = (x, z, far) => { for (let i = 0; i < 60; i++) { const a = random() * 2 * PI, l = .5 + random() * far, p = [x + sin(a) * l, z + cos(a) * l]; if (free(...p)) return p; } return null; };
  function home() { const S = own.S, p = spot(S.x, S.z, 1.6) || [S.x, S.z]; Object.assign(at, { x: p[0], z: p[1], y: S.y + own.y, yaw: random() * 6, vx: 0, vz: 0 }); go('сидит'); wait = 3; }
  function bring() { // круг сработал: герой и котёнок уже дома
    leave(); const S = own.S, y = S.y + own.y, p = spot(S.x, S.z, 1.2) || [S.x, S.z]; env().move(p[0], y, p[1], S.turn * PI / 2); state.kitten = 'дома'; save(); const k = spot(p[0], p[1], .9) || p; Object.assign(at, { x: k[0], z: k[1], y, yaw: atan2(p[0] - k[0], p[1] - k[1]), vx: 0, vz: 0 }); go('сидит'); wait = 6; inRoom = true; fresh = true; bubble.say('Ого, как тут тепло! Это теперь мой дом?', 4); env().toast('Звёздочка теперь живёт у тебя дома!');
  }

  const STORY = {
    start: { who: 'Котёнок', p: 'Мяу! Вы большие… А молоко есть?', a: [['Найдём! Как тебя зовут?', 'name'], ['Тебя тут не обижали?', 'ok']] },
    ok: { p: 'Не-а! Дядя Клык только рычит громко. А сам сказки читает. Про косточку.', a: [['А как тебя зовут?', 'name']] },
    name: { p: 'Он зовёт меня Опыт Номер Один. А я хочу быть Звёздочкой! Я в щёлку одну видел, настоящую.', a: [['Пойдём к нам домой, Звёздочка', 'go']] },
    go: { p: 'Домой?.. А там тепло? А мячик будет? Тогда бежим! Только я дороги не знаю: дальше логова меня не пускали.', a: [['Бежим!', 'end']] },
  };
  // к точке x, z со скоростью v. Возвращает, сколько ещё идти
  function run(x, z, v, dt) { const l = hypot(x - at.x, z - at.z), a = atan2(x - at.x, z - at.z); at.yaw += clamp(wrap(a - at.yaw), -9 * dt, 9 * dt); const k = v * clamp(1.3 - abs(wrap(a - at.yaw)), .1, 1) * min(1, l * 3); at.vx = near(at.vx, sin(at.yaw) * k, 9, dt); at.vz = near(at.vz, cos(at.yaw) * k, 9, dt); return l; }
  function steps(dt) { const ox = at.x, oz = at.z; at.x += at.vx * dt; at.z += at.vz * dt; for (const b of env().close(at.x, at.z)) { if (b.y1 <= at.y + .12 || b.y0 >= at.y + .45 || b.ramp) continue; let dx, dz, l, k; if (b.r) { dx = at.x - b.cx; dz = at.z - b.cz; l = hypot(dx, dz) || 1e-6; k = b.r + .17 - l; } else { dx = at.x - clamp(at.x, b.x0, b.x1); dz = at.z - clamp(at.z, b.z0, b.z1); l = hypot(dx, dz); if (l < 1e-6) { at.x = ox; at.z = oz; continue; } k = .17 - l; } if (k > 0) { at.x += dx / l * k; at.z += dz / l * k; } } return hypot(at.x - ox, at.z - oz); }

  return {
    load, at, pad, get mode() { return mode; }, get body() { return body; }, get own() { return own; }, free, bring, bubble,
    near(me) {
      if (!body || hypot(me.x - at.x, me.z - at.z) > 1.6 || abs(me.y - at.y) > .8) return null;
      if (state.kitten) return pet > 0 ? null : { text: 'Звёздочка: погладить', act() { pet = 3.2; window.SOUND.cry('kitten', 'purr', { at, gap: 2 }); bubble.say(['Мр-р-р-р…', 'Ещё! За ушком!', 'Мр-р… Ты самый лучший!'][Math.floor(random() * 3)], 2.6); } };
      if (mode === 'ждёт' && state.boss) return { text: 'Котёнок: поговорить', act: () => talk(STORY, () => go('бежит')) };
      return null;
    },
    // me — герой, deep — он сейчас в лаборатории?
    update(dt, me, deep, night, camera) {
      life += dt; t += dt; pet = max(0, pet - dt);
      const ready = deep && (!!state.pad || !!state.kitten); pad.visible = deep; disc.visible = beam.visible = ready; rim.material.opacity = ready ? 1 : .13; for (const q of motes) q.m.visible = ready; if (ready) { const k = .75 + .25 * sin(life * 3); disc.material.opacity = .45 * k; beam.material.opacity = .16 * k; motes.forEach(q => { const f = (life * .35 * q.s * 2 + q.f) % 1; q.m.position.set(sin(q.a + f) * q.s, f * 2.3, cos(q.a + f) * q.s); q.m.material.opacity = 1 - f; }); if (hypot(me.x - A.x - PAD[0], me.z - A.z - PAD[1]) < .62 && (state.kitten || hypot(me.x - at.x, me.z - at.z) < 2.6 && mode === 'бежит') && me.ko <= 0) travel(bring); }
      if (!body) return; const g = body.group, far = hypot(me.x - at.x, me.z - at.z), here = deep ? !state.kitten && far < 30 : !!state.kitten && far < 26; if (!here) { g.visible = false; bubble.update(dt, 0, -99, 0, 99); if (!deep) inRoom = false; if (deep && mode === 'бежит' && A.room(me.x, me.z) !== 'secret') settle(); return; }
      if (fresh && !deep && own.ready) { fresh = false; if (!free(me.x, me.z, .3)) { const p = spot(me.x, me.z, 2); if (p) env().move(p[0], at.y, p[1], own.S.turn * PI / 2); } const k = spot(me.x, me.z, .8); if (k) { at.x = k[0]; at.z = k[1]; at.yaw = atan2(me.x - at.x, me.z - at.z); } }
      let sit = true, sleep = false; const to = atan2(me.x - at.x, me.z - at.z);
      if (deep) { if (mode === 'бежит') { sit = false; if (t < .3) at.y = A.y; const inside = at.z < A.z - 56.5, door = inside !== me.z < A.z - 56.9; /* между ними стена: сначала к двери */ if (far > 1.15) door ? run(A.x, A.z - (inside ? 55.9 : 58.6), 4.2, dt) : run(me.x, me.z, far > 3 ? 4.6 : 2.6, dt); else { at.vx = near(at.vx, 0, 9, dt); at.vz = near(at.vz, 0, 9, dt); at.yaw += wrap(to - at.yaw) * min(1, 5 * dt); sit = hypot(at.vx, at.vz) < .2; } steps(dt); if (!state.pad && !inside && me.ground && me.ko <= 0 && me.z > A.z - 55.4 && far < 6) { bubble.say('Дядя Клык, я ухожу!', 2.5); farewell(); } } }
      else {
        const [a, b] = rooms.local(own.S, me.x, me.z), came = abs(a) < own.w && abs(b) < own.d && abs(me.y - at.y) < 1; if (came && !inRoom && mode !== 'спит') { go('встречает'); bubble.say(['Мяу! Ты пришёл!', 'Ура, ты дома!', 'Мяу! А что ты принёс?'][Math.floor(random() * 3)], 2.6); } inRoom = came;
        at.vx = mode === 'идёт' || mode === 'встречает' ? at.vx : near(at.vx, 0, 10, dt); at.vz = mode === 'идёт' || mode === 'встречает' ? at.vz : near(at.vz, 0, 10, dt);
        if (pet > 0) { at.vx = at.vz = 0; at.yaw += wrap(to - at.yaw) * min(1, 4 * dt); if (mode !== 'спит') go('сидит'); if (random() < dt * 3) env().dust(at.x, at.y + .5, at.z, 1, .3, '#ff9ab8'); }
        else if (mode === 'сидит') { if (night && t > 3) go('спит'); else if (t > wait) { goal = spot(at.x, at.z, 2.6); if (goal && clear(at.x, at.z, ...goal)) go('идёт'); else t = wait - .4; } }
        else if (mode === 'спит') { sleep = true; if (!night) go('сидит'); }
        else { sit = false; const x = mode === 'идёт' ? goal[0] : me.x, z = mode === 'идёт' ? goal[1] : me.z, l = run(x, z, mode === 'идёт' ? .9 : 2.6, dt), went = steps(dt); stuck = went < .2 * dt ? stuck + dt : 0; if (l < (mode === 'идёт' ? .15 : .8) || stuck > .7 || t > 8) { go('сидит'); wait = 3 + random() * 7; } }
      }
      const v = hypot(at.vx, at.vz), want = sit ? 1 : 0, look = wrap(to - at.yaw), sees = far < 5 && abs(look) < 1.7; w = near(w, want, 7, dt); if (sit || !pose) { pose = sleep ? window.CAT_POSES.sleep() : window.CAT_POSES.sit(); if (!sleep) pose.neck = [pose.neck[0] - (pet > 0 ? .1 : sees ? .22 : 0), sees ? clamp(look, -.9, .9) * .6 : .3 * sin(life * .6), 0]; if (pet > 0 && !sleep) { pose.shut = .95; pose.head = [-.1, .15 * sin(life * 3), .22 * sin(life * 2)]; } } pose.w = w;
      g.visible = camera.position.distanceTo(g.position) > .35; g.position.set(at.x, at.y, at.z); g.rotation.set(0, at.yaw, 0, 'YXZ'); body.detail(clamp(3 / max(.5, camera.position.distanceTo(g.position)), .15, 1));
      body.animate({ pose: w > .02 ? pose : null, speed: v / SIZE, vy: 0, ground: true, turn: 0, sun: .3, floor: () => 0, lookX: sees ? look : .4 * sin(life * .5), lookY: sees ? .25 : 0 }, dt); bubble.front(true); bubble.update(dt, at.x, at.y + .75, at.z, camera.position.distanceTo(g.position));
    },
  };
};
