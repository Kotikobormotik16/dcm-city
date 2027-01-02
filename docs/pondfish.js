// Рыбы в пруду на ферме: плавают стайкой у самой поверхности, удирают от кота в воде и иногда выпрыгивают.
window.makePondFish = (T, scene, { world, land, me, build }) => {
  const { sin, cos, min, max, hypot, PI, random } = Math, P = world.pond, KINDS = ['carp', 'carp', 'perch', 'perch', 'perch', 'pike', 'carp', 'perch', 'carp', 'perch', 'carp'], wrap = a => Math.atan2(sin(a), cos(a)), near = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
  const list = KINDS.map((kind, i) => ({ kind, x: P.x + sin(i * 2.4) * (2 + i * .6), z: P.z + cos(i * 2.4) * (2 + i * .6), yaw: i * 2, want: i, v: .5, deep: .12 + i % 3 * .07, t: random() * 4, life: i * 3, size: kind === 'pike' ? 1 : .9 + i % 4 * .12, jump: 0 })), wet = (x, z) => land(x, z) < -.55;
  let leap = 6;
  function update(dt) {
    const far = hypot(P.x - me.x, P.z - me.z) > 62; if (far) { for (const q of list) if (q.g) q.g.visible = false; return; }
    if ((leap -= dt) < 0) { leap = 7 + random() * 14; const q = list[Math.floor(random() * list.length)]; if (q.g && !q.jump) { q.jump = .001; q.yaw = q.want; world.wave.ring(q.x, q.z, .6); } }
    for (const q of list) {
      if (!q.g) { q.g = new T.Group(); q.g.rotation.order = 'YXZ'; const f = q.f = build(q.kind); f.scale.setScalar(q.size * 1.25); q.g.add(f); scene.add(q.g); return; } q.g.visible = true; q.life += dt;
      const dx = q.x - me.x, dz = q.z - me.z, d = hypot(dx, dz), scared = d < 3.2 && (me.swim || me.wade > .1); let top = .35 + .25 * sin(q.life * .4) ** 2; if (scared) { q.want = Math.atan2(dx, dz); top = 3; q.deep = .55; } else if ((q.t -= dt) < 0) { q.t = 2 + random() * 5; q.want += (random() - .5) * 1.8; q.deep = .1 + random() * .17; const o = list[0]; if (random() < .4) q.want = Math.atan2(o.x - q.x, o.z - q.z) + (random() - .5); } // иногда подплывают к вожаку стаи
      if (q.jump) { q.jump += dt / .85; const k = min(1, q.jump); q.x += sin(q.yaw) * 1.5 * dt; q.z += cos(q.yaw) * 1.5 * dt; q.g.position.set(q.x, -.2 + 3.1 * k * (1 - k), q.z); q.g.rotation.set(-(1 - 2 * k) * 1.1, q.yaw, .5 * sin(k * PI)); q.f.userData.tail.rotation.y = .6 * sin(q.life * 30); if (k >= 1) { q.jump = 0; world.drops.burst(q.x, .02, q.z, 9, 1.1, 0, .22); world.wave.ring(q.x, q.z, .8); window.SOUND.spot?.('splash', { x: q.x, y: 0, z: q.z }, .3, {}); } continue; }
      if (!wet(q.x + sin(q.yaw) * 1.1, q.z + cos(q.yaw) * 1.1)) { q.want = Math.atan2(P.x - q.x, P.z - q.z) + .5 * sin(q.life); if (!scared) q.t = 1.5; top = min(top, 1); } // впереди берег: разворачивается
      q.v = near(q.v, top, 3, dt); q.yaw += wrap(q.want - q.yaw) * min(1, dt * (scared ? 7 : 2)); const x = q.x + sin(q.yaw) * q.v * dt, z = q.z + cos(q.yaw) * q.v * dt; if (wet(x, z)) { q.x = x; q.z = z; }
      q.y = near(q.y ?? -q.deep, -q.deep, 1.5, dt); q.beat = (q.beat || 0) + dt * (4 + q.v * 9); q.g.position.set(q.x, max(q.y, land(q.x, q.z) + .1), q.z); q.g.rotation.set(0, q.yaw + .1 * sin(q.beat + .9), 0); q.f.userData.tail.rotation.y = .5 * sin(q.beat);
    }
  }
  return { list, update };
};
