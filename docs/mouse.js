// Механическая мышка Когтя: бегает, летит и взрывается. Урон и радиус взрыва лежат в main.js.
window.makeMouse = (T, scene) => {
  const { sin, cos, min, max, abs, hypot, atan2, exp, PI } = Math, R = (a, b) => a + (b - a) * Math.random();
  const K = window.makeKogot(T), M = K.MM, SIZE = 1.3;

  /* ---------- сама мышка: нос смотрит вперёд, вдоль z ---------- */
  const root = new T.Group(), body = new T.Group(), key = new T.Group(); root.scale.setScalar(SIZE); root.visible = false; scene.add(root); root.add(body);
  const add = (geo, m, p, s = [1, 1, 1], r = [0, 0, 0], to = body) => { const q = new T.Mesh(geo, m); q.position.set(...p); q.scale.set(...s); q.rotation.set(...r); to.add(q); return q; };
  const ball = new T.SphereGeometry(1, 28, 20), rod = (r, h) => new T.CylinderGeometry(r, r, h, 12);
  add(ball, M.main, [0, .08, -.01], [.072, .066, .115]); add(ball, M.main, [0, .074, .085], [.046, .042, .062]); // тело и мордочка
  for (const [z, r] of [[-.045, .069], [.03, .067]]) add(new T.TorusGeometry(r, .005, 8, 40), M.acc, [0, .08, z], [1.03, .96, 1]); // швы
  for (let i = 0; i < 7; i++) { const a = (i / 6 - .5) * 2.4; add(ball, M.steel, [sin(a) * .0745, .08 + cos(a) * .068, -.008], [.006, .006, .006]); } // заклёпки
  add(ball, M.dark, [0, .078, .146], [.013, .012, .012]);
  const eyes = new T.MeshBasicMaterial({ color: new T.Color('#ff3b1e').multiplyScalar(1.6) });
  for (const s of [-1, 1]) {
    add(ball, eyes, [s * .031, .098, .11], [.0105, .0115, .009]);
    add(rod(.036, .009), M.acc, [s * .046, .148, .035], [1, 1, 1], [PI / 2 - .25, 0, -s * .3]); add(rod(.025, .012), M.cop, [s * .046, .148, .036], [1, 1, 1], [PI / 2 - .25, 0, -s * .3]); // уши
    for (let i = 0; i < 3; i++) add(rod(.0012, .075), M.steel, [s * .055, .07 + i * .009, .125], [1, 1, 1], [0, s * .35, PI / 2 + s * (i - 1) * .25]); // усы
  }
  { const p = []; for (let i = 0; i <= 60; i++) { const t = i / 60, a = t * PI * 9; p.push(new T.Vector3(sin(a) * .011 * (1 - t * .6), .075 + .09 * t * t + cos(a) * .011 * (1 - t * .6), -.115 - .17 * t)); } add(new T.TubeGeometry(new T.CatmullRomCurve3(p), 150, .0032, 6), M.cop, [0, 0, 0]); } // хвост-пружинка
  K.glue(body);
  const wheels = [-1, 1].flatMap(s => [[-.045, .046, 14], [.055, .03, 10]].map(([z, r, n]) => { const g = new T.Group(); g.position.set(s * .072, r, z); g.rotation.y = PI / 2; body.add(g); return [add(K.gear(r * .93, n, .012, r > .04 ? 5 : 0), M.acc, [0, 0, 0], [1, 1, 1], [0, 0, 0], g), r]; }));
  key.position.set(0, .14, -.045); key.rotation.x = -.25; body.add(key); // ключик заводит пружину
  add(rod(.006, .06), M.steel, [0, .025, 0], [1, 1, 1], [0, 0, 0], key); for (const s of [-1, 1]) add(new T.TorusGeometry(.021, .006, 8, 24), M.steel, [s * .021, .068, 0], [1, 1, 1], [0, 0, 0], key);
  body.traverse(q => { if (q.isMesh) q.castShadow = true; });

  /* ---------- взрыв ---------- */
  const soft = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), q = g.createRadialGradient(64, 64, 0, 64, 64, 63); q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(.45, 'rgba(255,255,255,.7)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 128, 128); return new T.CanvasTexture(c); })();
  const puffs = Array.from({ length: 34 }, () => { const s = new T.Sprite(new T.SpriteMaterial({ map: soft, transparent: true, depthWrite: false })); s.visible = false; s.renderOrder = 4; scene.add(s); return { s, t: 1, life: 1, a: .2, b: 1, v: [0, 0, 0], hot: false }; }); let np = 0;
  const puff = (x, y, z, v, a, b, life, hot, wait = 0) => Object.assign(puffs[np++ % puffs.length], { t: -wait, v, a, b, life, hot }).s.position.set(x, y, z);
  const cogs = new T.InstancedMesh(K.gear(1, 8, .3, 0), M.acc, 26); cogs.frustumCulled = false; cogs.visible = false; scene.add(cogs);
  const parts = Array.from({ length: 26 }, () => ({ t: 1, p: [0, 0, 0], v: [0, 0, 0], s: .03, r: 0, f: 0 })), o = new T.Object3D();
  const flat = (geo, color, map) => { const m = new T.Mesh(geo, new T.MeshBasicMaterial({ color, map: map || null, transparent: true, depthWrite: false })); m.rotation.x = -PI / 2; m.visible = false; m.renderOrder = 2; scene.add(m); return m; };
  const wave = flat(new T.RingGeometry(.8, 1, 64), '#ffd08a'), scorch = flat(new T.CircleGeometry(1, 40), '#120c08', soft); let boomAt = 9, wide = 1;
  const HOT = ['#fffbe0', '#ffc23a', '#ff6a14', '#5a2414', '#2a2624'].map(c => new T.Color(c)), tint = new T.Color();

  let mode = '', yaw = 0, old = null, speed = 0, spin = 0, blink = 0, fly = null;
  const smoke = (x, y, z, n) => { for (let i = 0; i < n; i++) puff(x, y + .06, z, [R(-.4, .4), R(.1, .5), R(-.4, .4)], .1, .32, .5, false); };
  return {
    get flying() { return !!fly; }, get at() { return root.position; }, get mode() { return mode; },
    // бегает по полу. part — насколько уже появилась, stand — встала на задние колёса
    walk(dt, x, y, z, part, stand) {
      if (fly) return; if (mode !== 'бегает') { mode = 'бегает'; old = [x, z]; smoke(x, y, z, 5); yaw = 0; body.rotation.x = 0; }
      const dx = x - old[0], dz = z - old[1], l = hypot(dx, dz); old = [x, z]; speed += (l / max(dt, .001) - speed) * (1 - exp(-12 * dt));
      if (l > 1e-4) { const d = atan2(dx, dz) - yaw; yaw += (d - 2 * PI * Math.round(d / (2 * PI))) * (1 - exp(-16 * dt)); }
      const up = body.rotation.x += (-.75 * stand - body.rotation.x) * (1 - exp(-9 * dt)); body.position.y = -up * .035 + abs(sin(blink * 24)) * .006 * min(1, speed);
      root.visible = true; root.position.set(x, y, z); root.rotation.set(0, yaw + sin(blink * 21) * .07 * stand, 0); root.scale.setScalar(SIZE * part);
    },
    hide() { if (mode !== 'бегает') return; smoke(root.position.x, root.position.y, root.position.z, 6); mode = ''; root.visible = false; },
    // летит, пока check(x, y, z) не скажет, что она во что-то врезалась. done(x, y, z) — тут взрыв
    toss(p, v, check, done) { mode = 'летит'; fly = { v, check, done, t: 0 }; root.position.set(...p); root.rotation.set(0, atan2(v[0], v[2]), 0); body.rotation.x = 0; body.position.y = -.05; root.scale.setScalar(SIZE); root.visible = true; },
    boom(x, y, z, floor, r) {
      boomAt = 0; wide = r; for (const m of [wave, scorch]) m.position.set(x, floor + (m === wave ? .05 : .03), z);
      puff(x, y + .1, z, [0, 0, 0], r * 1.1, r * 1.9, .24, true);
      for (let i = 0; i < 12; i++) { const a = R(0, 2 * PI), v = R(.8, 2.8); puff(x, y + .1, z, [sin(a) * v, R(.6, 2.6), cos(a) * v], .4, R(.95, 1.5), R(.5, .85), true); }
      for (let i = 0; i < 8; i++) { const a = R(0, 2 * PI), v = R(.2, .8); puff(x + sin(a) * .25, y + .25, z + cos(a) * .25, [sin(a) * v, R(.6, 1.3), cos(a) * v], .4, R(.9, 1.4), R(1, 1.6), false, .12); }
      for (const c of parts) { const a = R(0, 2 * PI), v = R(1.5, 5); Object.assign(c, { t: 0, p: [x, y + .1, z], v: [sin(a) * v, R(2, 6), cos(a) * v], s: R(.018, .05), r: R(0, 6), f: floor }); }
    },
    update(dt, time) {
      blink = time;
      if (mode) { spin += dt * (mode === 'летит' ? 30 : speed * 1.1); for (const [w, r] of wheels) w.rotation.z = -spin * .05 / r; key.rotation.y = time * (mode === 'летит' ? 22 : 5); eyes.color.set('#ff3b1e').multiplyScalar(mode === 'летит' ? 1.4 + 1.4 * sin(time * 50) : 1.6); }
      if (fly) {
        const f = fly, n = Math.ceil(dt / .008), p = root.position; f.t += dt; root.rotation.x += dt * 11;
        for (let i = 0; i < n && fly; i++) { const h = dt / n; f.v[1] -= 13 * h; p.x += f.v[0] * h; p.y += f.v[1] * h; p.z += f.v[2] * h; if (f.check(p.x, p.y, p.z) || f.t > 4) { fly = null; mode = ''; root.visible = false; if (p.y > -4) f.done(p.x, p.y, p.z); } }
        if (fly && Math.random() < dt * 60) puff(p.x, p.y + .05, p.z, [0, .2, 0], .07, .16, .35, true);
      }
      for (const q of puffs) { const s = q.s; if (q.t >= 1) { s.visible = false; continue; } q.t += dt / q.life; s.visible = q.t > 0; if (!s.visible) continue;
        const k = exp(-3 * dt); q.v[0] *= k; q.v[1] *= k; q.v[2] *= k; s.position.x += q.v[0] * dt; s.position.y += q.v[1] * dt; s.position.z += q.v[2] * dt; s.scale.setScalar(q.a + (q.b - q.a) * (1 - (1 - q.t) ** 2));
        if (q.hot) { const h = q.t * 3.99, i = h | 0; s.material.color.copy(tint.copy(HOT[i]).lerp(HOT[i + 1] || HOT[4], h - i)); } else s.material.color.set(q.a > .2 ? '#4a4442' : '#d8cfc0'); s.material.opacity = (q.hot ? 1 : .6) * min(1, (1 - q.t) * 1.8); }
      boomAt += dt; const w = boomAt / .38; wave.visible = w < 1; if (w < 1) { wave.scale.setScalar(wide * (.15 + .95 * (1 - (1 - w) ** 2))); wave.material.opacity = .9 * (1 - w); }
      scorch.visible = boomAt < 6; if (scorch.visible) { scorch.scale.setScalar(wide * .62); scorch.material.opacity = .8 * min(1, (6 - boomAt) / 2.5); }
      cogs.visible = parts[0].t < 1; if (!cogs.visible) return;
      parts.forEach((c, i) => { c.t += dt * .7; c.v[1] -= 13 * dt; for (let j = 0; j < 3; j++) c.p[j] += c.v[j] * dt; if (c.p[1] < c.f + .02 && c.p[1] > c.f - .3) { c.p[1] = c.f + .02; c.v[1] *= -.4; c.v[0] *= .6; c.v[2] *= .6; }
        o.position.set(...c.p); o.rotation.set(c.r + c.t * 14, c.r, c.t * 9); o.scale.setScalar(c.s * (1 - max(0, c.t - .7) / .3 * (c.t < 1 ? 1 : 0)) * (c.t < 1 ? 1 : 0)); o.updateMatrix(); cogs.setMatrixAt(i, o.matrix); }); cogs.instanceMatrix.needsUpdate = true;
    },
  };
};
