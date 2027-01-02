// Поведение собаки-полицейского: сторожит, гонится, рычит, прыгает, кусает. Внешность лежит в dogbody.js.

/* ---------- поведение ---------- */
// На площадке пёс сторожит зону: zone, home (точки обхода) и solids (препятствия).
// На острове всё то же самое ему рассказывает town (смотри wanted.js): разыскивают ли кота, где его видели, как пройти, где земля и стены.
window.makePolice = (T, SUN, scene, { zone, home, solids, town = null, body: ready = null, look: own = null, health: HEALTH = 120 }) => {
  const { sin, cos, min, max, abs, hypot, exp, atan2, sign, PI } = Math;
  const clamp = (x, a, b) => min(b, max(a, x)), near = (a, b, k, dt) => a + (b - a) * (1 - exp(-k * dt)), wrap = a => a - 2 * PI * Math.round(a / (2 * PI));

  /* числа, которые можно менять */
  // HEALTH — здоровье собаки: обычно 120, но можно передать другое число (health)
  const WALK = 1.3;         // спокойный шаг
  const CHASE = 4;          // погоня: быстрее бега Уголька (3.3), но медленнее ускорения (6.4)
  const BITE = 7;           // урон от укуса
  const LEAP = 13;          // урон от прыжка
  const GROWL_TIME = .7;    // сколько рычит перед прыжком: это время, чтобы увернуться
  const LEAP_SPEED = 8.5, LEAP_TIME = .42;
  const BITE_TIME = .75;    // сколько длится укус вместе с замахом
  const REST_LEAP = 1.1;    // отдых после прыжка: лучший миг, чтобы ударить
  const REST_BITE = 1;      // отдых после укуса
  const HEAL_WAIT = 3, HEAL = 15; // если кот ушёл, через 3 секунды лечится по 15 в секунду
  const CHILL_TIME = 3;     // сколько секунд пёс замёрзший, если ударил по ледяному щиту
  const CHILL_SLOW = .45;   // во сколько раз медленнее он всё делает (.45 — меньше половины скорости)
  const SEEK_TIME = 7;      // сколько секунд ищет кота, который стал невидимым
  const SPOOK_TIME = 1;     // на сколько секунд пёс замирает от грома
  const STUN_TIME = .55;    // сколько секунд оглушён после сильного удара
  const DAZE_TIME = 1.5;    // сколько секунд растерян, если ударили из невидимости
  const LIE_TIME = 5;       // сколько лежит, когда проиграла

  const look = own || window.DOG.fromAddress(), body = ready || window.makeDogBody(T, SUN, look, .55);
  // трюк этого пса: показывает его, когда сторожит и никого нет рядом или когда победил
  const tricks = window.makeTricks(T, body), TRICK = window.DOG.tricks[look.trick][1], TRICK_TIME = window.TRICKS[TRICK].time;
  scene.add(body.group);
  const at = { x: home?.[0][0] ?? 0, y: 0, z: home?.[0][1] ?? 0, vx: 0, vz: 0, vy: 0, yaw: 0, turn: 0 };
  let base = 0, hop = 0, on = !town, skip = 0, fell = 0; // base — высота земли под псом, hop — на сколько он подпрыгнул, on — на службе ли он сейчас
  let state = 'сторожит', t = 0, hp = HEALTH, point = 0, wait = 1, leapWait = 1.5, quiet = 9, circle = 1, done = false, aim = 0, lost = false, brag = 0, chill = 0, seenX = 0, seenZ = 0, goX = 0, goZ = 0, sniff = 0, stun = STUN_TIME, scared = false, fresh = true; // fresh — кота только что заметили: сначала надо зарычать
  const bark = (kind, gap, gain = 1) => window.SOUND.cry(self?.voice || 'dog', kind, { at, id: self?.voice ? undefined : num, gap, gain }), num = window.dogCount = (window.dogCount || 0) + 1; // num — номер пса: у каждого своя высота голоса
  const go = (name) => { if (on && name !== state) { if (name === 'рычит') bark('purr', 5); else if (name === 'лежит') bark('tired', 2); else if (name === 'гонится' && ['сторожит', 'ищет'].includes(state)) bark('hello', 6); else if (name === 'бьёт') bark('power', 3); } state = name; t = 0; done = false; };
  // ударил по щиту: отлетает назад и замерзает
  const bounce = () => { chill = CHILL_TIME; at.vx = -sin(at.yaw) * 3.5; at.vz = -cos(at.yaw) * 3.5; body.hurt(1); };
  const top = new T.Vector3(), chest = new T.Vector3(), ball = new T.Sphere(new T.Vector3(), 1.3), frustum = new T.Frustum(), view = new T.Matrix4();
  const inside = (x, z, pad = 0) => !!town || x > zone.x0 + pad && x < zone.x1 - pad && z > zone.z0 + pad && z < zone.z1 - pad;
  // собака длинная: круги вдоль тела, [насколько впереди, радиус]
  const CIRCLES = [[0, .27], [.45, .22], [-.4, .24]];
  const BIG = town?.big ?? 1, circles = () => CIRCLES.map(([o, r]) => [at.x + sin(at.yaw) * o * BIG, at.z + cos(at.yaw) * o * BIG, r * BIG]); // BIG — во сколько раз пёс больше обычного
  const mouth = () => [at.x + sin(at.yaw) * .92 * BIG, at.z + cos(at.yaw) * .92 * BIG];

  const self = {
    body, at, chest, top, circles, look,
    get on() { return on; }, get base() { return base; },
    // выйти на службу в точке x, z и уйти со службы
    place(x, z, yaw = 0) { on = true; base = town.floor(x, z, 999); hop = 0; Object.assign(at, { x, z, y: base, vx: 0, vz: 0, vy: 0, yaw }); hp = HEALTH; chill = 0; brag = 0; leapWait = 1; wait = 0; tricks.stop(); go('сторожит'); this.goal = null; this.trail = null; },
    off() { on = false; body.group.visible = false; },
    leave(path) { this.exit = path; tricks.stop(); go('уходит'); }, // проиграл и убегает по точкам path, а потом исчезает
    get hp() { return hp; }, get full() { return HEALTH; }, get state() { return state; }, get alive() { return on && state !== 'лежит' && state !== 'уходит'; }, get warn() { return state === 'рычит'; }, get seek() { return state === 'ищет'; },
    spook() { if (self.alive && ['сторожит', 'гонится', 'ищет', 'рычит'].includes(state)) { tricks.stop(); go('оглушена'); stun = SPOOK_TIME; scared = true; bark('hurt', 1); } }, // рядом ударил гром: пёс вздрогнул и на миг замер
    hit(damage, d, strong, sneak) { // sneak — ударили из невидимости
      if (!self.alive) return false;
      hp = max(0, hp - damage); quiet = 0; if (town) town.struck(self, hp === 0);
      body.hurt(sign(d[0] * cos(at.yaw) - d[1] * sin(at.yaw)) || 1); if (hp > 0 && Math.random() < .5) bark('hurt', 1.5);
      const push = strong ? 5 : 1.6; at.vx += d[0] * push; at.vz += d[1] * push;
      if (hp === 0) { chill = 0; go('лежит'); }
      else if (strong && !town?.tough?.(self) && state !== 'прыгает' && !(state === 'оглушена' && t < stun - STUN_TIME)) { go('оглушена'); scared = false; stun = sneak ? DAZE_TIME : STUN_TIME; } // третий удар сбивает атаку
      return true;
    },
    burn: 0, // сколько на псе огня
    scorch(damage) { // обжёгся: без толчка. Огонь растапливает на нём лёд
      if (!self.alive) return false; hp = max(0, hp - damage); quiet = 0; chill = 0; if (hp === 0) { go('лежит'); town?.struck(self, true); } return true;
    },
    get chill() { return chill; }, get trick() { return tricks.name; },
    // cat: { x, y, z, circles, ko, hurt(урон, направление x, z, сила толчка), quake() — тряхнуть экран }
    update(dt, cat, camera) {
      chill = max(0, chill - dt); const real = dt; if (chill > 0 && hop === 0) dt *= CHILL_SLOW; // замёрз: время для пса течёт медленнее
      t += dt; quiet += real; leapWait = max(0, leapWait - dt);
      if (town ? town.known : !cat.hidden) { seenX = cat.x; seenZ = cat.z; } // помним, где видели кота в последний раз
      const dx = seenX - at.x, dz = seenZ - at.z, dist = hypot(dx, dz) || 1e-6, to = atan2(dx, dz);
      const [mx, mz] = mouth(), gap = min(...cat.circles.map(([x, z, r]) => hypot(x - mx, z - mz) - r)); // от пасти до кота
      const visible = town ? town.known && !cat.ko : inside(cat.x, cat.z) && !cat.ko && !cat.hidden && cat.y > -1, reachable = visible && cat.y - base < .75 && cat.y - base > -1.2;
      if (!visible) fresh = true; // потерял кота из виду: когда увидит снова, сначала предупредит
      let wx = 0, wz = 0, face = null, rate = 7, grip = 8, jaw = 0, wag = 0;
      const walk = (angle, speed) => { wx = sin(angle) * speed; wz = cos(angle) * speed; };
      // путь к точке: если прямо мешает дом, town подскажет, к какому углу бежать сначала
      const head = (x, z) => { const p = town?.way(self, x, z); return p ? atan2(p[0] - at.x, p[1] - at.z) : null; };
      const calm = () => town ? town.wanted && !cat.ko ? 'ищет' : 'сторожит' : cat.hidden && inside(seenX, seenZ) ? 'ищет' : 'сторожит'; // что делать, если кота не видно
      if (!visible && ['гонится', 'рычит'].includes(state)) { go(calm()); wait = 1.2; goX = seenX; goZ = seenZ; }
      const post = town?.siege?.(self); // кот в воде: у каждого пса своё место на берегу
      if (post && ['сторожит', 'гонится', 'рычит', 'ищет'].includes(state)) { tricks.stop(); go('окружает'); } else if (!post && state === 'окружает') { fresh = true; go(visible ? 'гонится' : calm()); wait = .5; goX = seenX; goZ = seenZ; }
      if (cat.ko && !lost && dist < 14) brag = 1; lost = cat.ko; // запомнили, что победили

      if (state === 'сторожит') { // ходит между точками, а если кот рядом с зоной — следит за ним
        if (visible) go('гонится');
        else if (town?.wanted && !cat.ko) { go('ищет'); goX = seenX; goZ = seenZ; wait = 1; }
        else if (brag && hop === 0) { brag = 0; tricks.start(TRICK); wait = TRICK_TIME + .5; } // победил — хвастается
        else if (tricks.busy) wait -= dt;
        else if (!town && dist < 6 && !cat.ko && !cat.hidden) { face = to; rate = 5; }
        else if (town?.post) { // стоит на своём месте и ругается. post — где стоять и куда смотреть
          const p = town.post(self), a = atan2(p.x - at.x, p.z - at.z), l = hypot(p.x - at.x, p.z - at.z); if (l > .35) { walk(a, min(2.4, .6 + l * 1.5) * clamp(1.3 - abs(wrap(a - at.yaw)), .1, 1)); face = a; rate = 6; } else if (town.quiet) { face = p.yaw; rate = 4; } else { face = p.yaw; rate = 4; const q = (t + at.z * 1.7) % 2.1; jaw = q < .14 || (q > .28 && q < .42) ? .6 : .14; }
        } else if (wait > 0) { wait -= dt; wag = .5; }
        else {
          const [px, pz] = town ? town.beat(self) : home[point], a = atan2(px - at.x, pz - at.z);
          if (hypot(px - at.x, pz - at.z) < (town ? town.taken?.(self, px, pz) ? 2.4 : .7 : .3)) { if (town) self.goal = null; else point = (point + 1) % home.length; if (!town || Math.random() < .3) wait = 1.5 + Math.random() * 2; if (Math.random() < (town ? .12 : .6)) { tricks.start(TRICK); wait = TRICK_TIME + .5; } } else { const b = a + (town?.avoid?.(self, a) || 0); walk(b, WALK); face = b; rate = 4; }
        }
        if (quiet > HEAL_WAIT) hp = min(HEALTH, hp + HEAL * dt);
      } else if (state === 'ищет') { // кот пропал: идёт туда, где видел его в последний раз, и всё там обнюхивает
        const a = atan2(goX - at.x, goZ - at.z), l = hypot(goX - at.x, goZ - at.z);
        if (visible) go('гонится'); else if (town ? !town.wanted : t > SEEK_TIME) { go('сторожит'); wait = 1; }
        else if (l < .5) { if ((wait -= dt) <= 0) { wait = .7 + Math.random() * .6; const b = Math.random() * 2 * PI, r = town ? 3 + Math.random() * 11 : 1 + Math.random() * 1.2; goX = seenX + sin(b) * r; goZ = seenZ + cos(b) * r; if (!town) { goX = clamp(goX, zone.x0 + .9, zone.x1 - .9); goZ = clamp(goZ, zone.z0 + .9, zone.z1 - .9); } else if (!town.dry(goX, goZ)) { goX = at.x; goZ = at.z; } } }
        else if (town) { const w = head(goX, goZ) ?? a, far = hypot(seenX - at.x, seenZ - at.z) > 14; walk(w, (far ? 4 : 2.4) * clamp(1.2 - abs(wrap(w - at.yaw)), .15, 1)); face = w; rate = 6; if ((fell += dt) > 9) { fell = 0; goX = at.x; goZ = at.z; } }
        else { walk(a, 1.7 * clamp(1.2 - abs(wrap(a - at.yaw)), .15, 1)); face = a; rate = 5; }
      } else if (state === 'окружает') { // бежит к своему месту, а там следит за котом и лает
        const l = hypot(post[0] - at.x, post[1] - at.z), a = head(post[0], post[1]) ?? atan2(post[0] - at.x, post[1] - at.z); if (l > (done ? 1.6 : .5)) { done = false; face = a; rate = 8; walk(a, min(CHASE * 1.25 * town.speed, .8 + l * 1.6) * clamp(1.3 - abs(wrap(a - at.yaw)), .15, 1)); jaw = .14; }
        else { done = true; face = to; rate = 5; const q = (t + at.x * .7) % 2.4; jaw = q < .15 || (q > .3 && q < .45) ? .6 : .12; if (q < .05) bark('hello', 3 + Math.random() * 3); }
      } else if (state === 'гонится') {
        face = to; jaw = .16;
        const ahead = abs(wrap(to - at.yaw));
        const way = town ? head(seenX, seenZ) : null, fast = CHASE * (town ? town.speed : 1), mine = !town || town.turn(self);
        if (visible && hop === 0 && town?.slam?.(self, dist)) go('бьёт');
        else if (way !== null) { face = way; rate = 8; walk(way, fast * clamp(1.3 - abs(wrap(way - at.yaw)), .2, 1)); }
        else if (!reachable) { // кот залез высоко: ходим вокруг и лаем
          walk(to + circle * 1.7, 1.6); if (dist > 2.2) walk(to, CHASE * .7); if (dist < 1.2) walk(to + PI, 1.6);
          jaw = t % 1.1 < .16 || (t % 1.1 > .3 && t % 1.1 < .44) ? .6 : .1;
        } else if (!mine && dist < 4.6) { // нападают по очереди: остальные кружат рядом и лают
          walk(to + circle * 1.5, 2); if (dist < 2.8) walk(to + PI, 2.2); jaw = (t + self.at.x) % 1.3 < .16 ? .55 : .1;
        } else if ((fresh || leapWait === 0) && dist < 4.2 && ahead < .5) { fresh = false; go('рычит'); }
        else if (fresh && dist < 2.2) rate = 9; // кот появился прямо рядом: сначала поворачивается к нему, а кусать без рыка нельзя
        else if (gap < .3 && ahead < .7) go('кусает');
        else walk(to, fast * clamp((gap + .1) * 1.4, .35, 1));
      } else if (state === 'рычит') { // предупреждает: сейчас прыгнет
        face = to; rate = t < GROWL_TIME * .7 ? 8 : 1.5; grip = 14;
        if (dist < 2.3 && t < GROWL_TIME * .8) walk(to + PI, 3); // кот слишком близко: сначала пятится, чтобы разбежаться
        if (t > GROWL_TIME && leapWait > 0) go('гонится'); // предупредил, но для прыжка ещё не отдохнул: просто бежит кусать
        else if (t > GROWL_TIME) { go('прыгает'); aim = at.yaw; at.vy = 2.9; const v = clamp(dist / LEAP_TIME + .6, 5, LEAP_SPEED); at.vx = sin(aim) * v; at.vz = cos(aim) * v; }
      } else if (state === 'прыгает') {
        grip = 0; jaw = .7;
        if (!done && gap < .22 && abs(cat.y - at.y) < .8 && cat.y > -90) { done = true; if (cat.hurt(LEAP, sin(aim), cos(aim), 6.5) === 'щит') bounce(); else { at.vx *= .35; at.vz *= .35; } }
        if (t > .1 && hop <= 0) { go('отдыхает'); wait = done ? REST_LEAP * .6 : REST_LEAP; leapWait = 3.2; body.land(4); }
      } else if (state === 'кусает') {
        const p = t / BITE_TIME; face = p < .4 ? to : null; rate = 6; grip = 12;
        if (p > .36 && p < .55) walk(at.yaw, 2.2);
        if (!done && p >= .5) { done = true; if (gap < .32 && abs(cat.y - at.y) < .7 && cat.hurt(BITE, sin(at.yaw), cos(at.yaw), 3) === 'щит') { bounce(); go('отдыхает'); wait = REST_BITE; } }
        if (p >= 1) { go('отдыхает'); wait = REST_BITE; circle = Math.random() < .5 ? 1 : -1; }
      } else if (state === 'отдыхает') { // тяжело дышит и отходит вбок
        jaw = .3 + .08 * sin(t * 16); face = to; rate = 3;
        if (t > .3 && visible) walk(to + PI - circle * 1.1, 1.2);
        if (t > wait || brag) { go(visible ? 'гонится' : calm()); goX = seenX; goZ = seenZ; }
      } else if (state === 'бьёт') { // встаёт на задние лапы и бьёт передними о землю (это умеет только Клык)
        if (!done) { done = true; tricks.start('slam'); } face = t < .9 ? to : null; rate = 4; grip = 12; if (t > .3 && !tricks.busy) { go('отдыхает'); wait = 1.5; }
      } else if (state === 'оглушена') { grip = 5; jaw = .2; if (t > stun) go(visible ? 'гонится' : 'сторожит'); }
      else if (state === 'лежит') { grip = 5; if (t > (town ? town.lie ?? 16 : LIE_TIME) && dist > 1.8) { hp = HEALTH; leapWait = 2; go(visible ? 'гонится' : 'сторожит'); } }

      else if (state === 'уходит') { const p = this.exit[0]; if (!p) { this.off(); return; } const a = head(p[0], p[1]) ?? atan2(p[0] - at.x, p[1] - at.z); if (hypot(p[0] - at.x, p[1] - at.z) < .8) this.exit.shift(); walk(a, 6.5 * clamp(1.3 - abs(wrap(a - at.yaw)), .15, 1)); face = a; rate = 8; }

      /* движение */
      if (grip) { at.vx = near(at.vx, wx, grip, dt); at.vz = near(at.vz, wz, grip, dt); }
      const old = at.yaw; if (face !== null) at.yaw += clamp(wrap(face - at.yaw), -rate * dt * 1.6, rate * dt * 1.6); at.turn = wrap(at.yaw - old) / dt;
      const wasX = at.x, wasZ = at.z; at.x += at.vx * dt; at.z += at.vz * dt;
      if (hop > 0 || at.vy > 0) { at.vy -= 14 * dt; hop = max(0, hop + at.vy * dt); if (hop === 0) at.vy = 0; }
      if (town) base = town.step(at, circles, base, hop, wasX, wasZ, dt); at.y = base + hop;
      // не заходим в будку и не выходим из зоны
      for (const b of solids || []) for (const [o, r] of CIRCLES) {
        const x = at.x + sin(at.yaw) * o, z = at.z + cos(at.yaw) * o, qx = x - clamp(x, b.x0, b.x1), qz = z - clamp(z, b.z0, b.z1), l = hypot(qx, qz);
        if (l > 1e-6 && l < r) { at.x += qx / l * (r - l); at.z += qz / l * (r - l); }
        else if (l <= 1e-6) at.x += (x < (b.x0 + b.x1) / 2 ? -1 : 1) * dt * 5;
      }
      if (zone) { at.x = clamp(at.x, zone.x0 + .75, zone.x1 - .75); at.z = clamp(at.z, zone.z0 + .75, zone.z1 - .75); }

      /* показываем */
      if (state !== 'сторожит' && state !== 'бьёт') { tricks.stop(); if (visible) brag = 0; } // не до трюков
      sniff = near(sniff, state === 'ищет' ? 1 : 0, 6, dt); // нюхает: нос у земли, голова ходит туда-сюда
      ball.center.set(at.x, at.y + .7, at.z); frustum.setFromProjectionMatrix(view.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
      const far = camera.position.distanceTo(ball.center), shown = frustum.intersectsSphere(ball);
      const pose = tricks.update(dt * (town?.rage || 1)) || (scared && state === 'оглушена' ? { ...window.DOG_POSES.fear(), w: min(1, t * 9, (stun - t) * 5) } : null) || (sniff > .02 ? { w: sniff, y: -.02, hip: .05, chest: .08, neck: [.55 + .05 * sin(t * 9), .3 * sin(t * 2.3), 0], head: [.3 + .05 * sin(t * 9), .3 * sin(t * 2.3), 0], wag: .3 } : null); if (pose?.hit) { if (dist < 9) cat.quake?.(); if (state === 'бьёт') town?.slammed?.(at); }
      body.group.position.set(at.x, at.y, at.z); body.group.rotation.y = at.yaw;
      top.set(at.x + sin(at.yaw) * .3, at.y + 1.62 * BIG, at.z + cos(at.yaw) * .3); chest.set(at.x + sin(at.yaw) * .3, at.y + 1.1 * BIG, at.z + cos(at.yaw) * .3);
      if (state === 'лежит') top.y = at.y + 1;
      if (town) { body.group.visible = (shown || far < 9) && camera.position.distanceTo(chest) > .95; /* пёс прямо перед камерой закрыл бы весь экран */ body.group.rotation.x = -town.tilt(at); body.shade(far < 16 && !(self.rank > 2)); if (!body.group.visible) return; skip += dt; if (far > 22 && (self.tick = !self.tick)) return; dt = skip; skip = 0; } // далеко — двигаем лапами через кадр
      const look = wrap(to - at.yaw), air = state === 'прыгает';
      body.animate({ step: town ? (x, z, front) => window.PRINTS.step(body.group, x, z, { front, dog: true }) : null, burn: this.burn, frost: min(1, chill * 2) * 1.8, speed: hypot(at.vx, at.vz), vy: at.vy, ground: !air, turn: at.turn, sun: town?.sun ?? 1, floor: () => 0, /* лапы стоят на ровном */ lookX: !pose && dist < 8 && abs(look) < 1.8 ? look : 0, lookY: dist < 8 ? clamp((cat.y - base - .45) / dist, -.4, .5) : 0,
        growl: state === 'рычит', bite: state === 'кусает' ? min(1, t / BITE_TIME) : 0, pose, ko: state === 'лежит', jaw, wag }, dt);
      // если собаку не видно, шерсть не рисуем; издалека рисуем меньше шерстинок
      body.detail(shown ? town ? min(clamp(7 / far, .16, 1), self.rank > 5 ? .2 : self.rank > 1 ? .32 : .56) : clamp(4.2 / far, .22, 1) : 0);
    },
  };
  return self;
};
