// Трюки псов: у каждого свой. Здесь написано, какая поза у пса в каждый миг трюка.
// p — сколько трюка прошло: 0 — начало, 1 — конец. Лапы до нужного места дотягивает код в beast.js.
//
// Что можно менять в позе:
//   w — насколько поза главнее обычной стойки (0 — совсем нет, 1 — полностью)
//   y — на сколько поднять или опустить таз, hip и chest — наклон таза и груди (минус — нос вверх)
//   bend — изгиб тела вбок, neck и head — наклон шеи и головы [вверх-вниз, вбок, набок]
//   feet — куда поставить лапы: fL, fR — передние левая и правая, hL, hR — задние
//   yaw — поворот всего пса, run — с какой скоростью перебирать лапами
{
  const { sin, cos, min, max, abs, PI } = Math;
  const clamp = (x, a = 0, b = 1) => min(b, max(a, x)), mix = (a, b, t) => a + (b - a) * t, ss = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
  // плавно вырастает от a до b и убывает от c до d
  const bump = (p, a, b, c, d) => ss(a, b, p) * (1 - ss(c, d, p));

  // пёс сидит. Из этой позы делаем и вой, и «честь имею»
  const sit = () => ({
    y: -.315, hip: -.66, deep: 1, chest: -.06, neck: [0, 0, 0], head: [0, 0, 0],
    feet: { fL: { z: -.12, y: 0 }, fR: { z: -.12, y: 0 }, hL: { z: .38, y: .085, curl: -.4, push: -1.15, out: .22 }, hR: { z: .38, y: .085, curl: -.4, push: -1.15, out: .22 } },
  });

  window.DOG_POSES = {
    sit, sleep: () => ({ y: -.44, hip: .02, chest: .04, neck: [.62, .25, 0], head: [.12, .15, 0], shut: 1, feet: { fL: { z: .24, y: .02, out: .1 }, fR: { z: .24, y: .02, out: .1 }, hL: { z: .2, y: .03, push: -.9, out: .15 }, hR: { z: .2, y: .03, push: -.9, out: .15 } } }),
    fear: () => ({ y: -.2, hip: .16, chest: .08, neck: [.4, 0, 0], head: [-.15, 0, 0], shake: .5, feet: { fL: { z: .06, y: 0 }, fR: { z: .06, y: 0 }, hL: { z: .1, y: 0 }, hR: { z: .1, y: 0 } } }),
  };
  window.TRICKS = {
    // Иней: садится, набирает воздух и воет на луну
    howl: {
      title: 'Воет', time: 5,
      pose(p, t) {
        const P = sit(), breath = bump(p, .13, .2, .22, .28), up = bump(p, .22, .34, .82, .92), voice = bump(p, .29, .36, .74, .84);
        P.w = bump(p, 0, .13, .9, 1);
        P.chest += -.1 * breath - .05 * up; P.neck[0] = .16 * breath - .5 * up; P.head[0] = .14 * breath - .62 * up + .03 * sin(t * 3) * up;
        P.head[1] = .12 * sin(t * 1.3) * up; P.jaw = .36 * voice + .03 * sin(t * 21) * voice; P.shut = .75 * up; P.tail = .25 * up;
        return P;
      },
    },
    // Клык: встаёт на задние лапы и бьёт передними о землю
    slam: {
      title: 'Бьёт о землю', time: 3, hit: .56,
      pose(p, t) {
        const crouch = bump(p, 0, .12, .14, .26), rise = ss(.14, .36, p) * (1 - ss(.47, .56, p)), land = bump(p, .5, .56, .66, .9), roar = max(bump(p, .24, .34, .46, .54), bump(p, .6, .66, .82, .92));
        const paw = s => ({ z: mix(.05 * land, .02 + .05 * sin(t * 9 + s), rise), y: .74 * rise + .02 * s * rise, curl: .9 * rise });
        return {
          w: bump(p, 0, .08, .9, 1), y: -.12 * crouch + .015 * rise - .12 * land, hip: .1 * crouch - 1.02 * rise + .16 * land, chest: -.12 * rise + .06 * land,
          neck: [.25 * crouch + .18 * rise + .2 * land, 0, 0], head: [-.1 * crouch + .16 * rise - .22 * land, .05 * sin(t * 30) * roar, 0], jaw: .62 * roar, tail: -.15 * rise, shake: land * (1 - ss(.56, .8, p)),
          feet: { fL: paw(1), fR: paw(-1), hL: { z: .1 * rise, y: 0, push: 0 }, hR: { z: .02 * rise, y: 0, push: 0 } },
        };
      },
    },
    // Капитан: садится смирно и отдаёт честь
    salute: {
      title: 'Отдаёт честь', time: 4.2, hit: .33,
      pose(p, t) {
        const P = sit(), up = ss(.22, .32, p) * (1 - ss(.74, .84, p)), snap = up + .1 * sin(clamp((p - .3) / .1) * PI * 2) * (1 - ss(.3, .42, p)) * up, proud = bump(p, .12, .22, .84, .92);
        P.w = bump(p, 0, .13, .9, 1);
        P.chest -= .1 * proud; P.neck[0] = -.06 * proud + .16 * up; P.head[0] = .06 * proud - .1 * up; P.head[2] = -.1 * up;
        P.feet.fR = { z: mix(-.12, .05, snap), y: .98 * snap, curl: -.75 * snap, out: .2 * up }; P.still = 1;
        return P;
      },
    },
    // Кекс: гоняется за хвостом, а потом у него кружится голова
    chase: {
      title: 'Ловит хвост', time: 5.2,
      pose(p, t) {
        const spin = bump(p, .02, .1, .56, .64), dizzy = bump(p, .6, .68, .86, .94), shake = bump(p, .86, .9, .95, 1), k = clamp((p - .05) / .57);
        // четыре оборота: сначала разгоняется, в конце тормозит
        const e = .14, turn = 8 * PI * (k < e ? k * k / (2 * e * (1 - e)) : k > 1 - e ? 1 - (1 - k) * (1 - k) / (2 * e * (1 - e)) : (k - e / 2) / (1 - e));
        return {
          w: bump(p, 0, .06, .93, 1), y: -.05 * spin - .03 * dizzy, hip: .02, chest: 0, bend: .72 * spin, yaw: turn, pivot: .3, run: 3 * spin,
          neck: [.12 * spin + .1 * dizzy + .1 * sin(t * 4) * dizzy, .95 * spin + .28 * cos(t * 4) * dizzy, 0], head: [.12 * spin + .12 * sin(t * 4) * dizzy, .75 * spin + .2 * cos(t * 4) * dizzy + .5 * sin(t * 34) * shake, .3 * sin(t * 4) * dizzy],
          jaw: spin * (.1 + .3 * max(0, sin(t * 11))) + .2 * dizzy, side: spin, wag: .5 * dizzy, roll: .07 * sin(t * 4) * dizzy, shut: .45 * dizzy,
        };
      },
    },
    // Трактор: роет землю, только комья летят
    dig: {
      title: 'Роет землю', time: 4.8,
      pose(p, t) {
        const work = bump(p, .06, .16, .72, .8), proud = bump(p, .8, .86, .93, 1), beat = t * 21;
        const paw = s => { const a = beat + (s > 0 ? 0 : PI), c = cos(a), up = max(0, sin(a)); return { z: (.06 + .15 * c) * work, y: .15 * up * work, curl: (.9 * up - .25 * (1 - up)) * work }; };
        return {
          w: bump(p, 0, .08, .92, 1), y: .01 * work + .012 * sin(beat) * work, hip: .3 * work - .05 * proud, chest: .14 * work - .06 * proud,
          neck: [.42 * work - .2 * proud, .05 * sin(beat / 2) * work, 0], head: [.3 * work - .06 * proud, .3 * sin(t * 30) * bump(p, .82, .85, .88, .92), 0], tail: .35 * work, wag: .9 * work + .6 * proud, jaw: .12 * work + .3 * proud,
          feet: { fL: paw(1), fR: paw(-1), hL: { z: -.03 * work, y: 0, push: 0 }, hR: { z: -.03 * work, y: 0, push: 0 } },
        };
      },
    },
  };

  /* ---------- всё, что летит и светится во время трюка: пар, пыль, комья, звёзды ---------- */
  window.makeTricks = (T, body) => {
    const fx = new T.Group(); body.group.add(fx);
    const paint = draw => { const c = document.createElement('canvas'); c.width = c.height = 64; draw(c.getContext('2d')); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t; };
    const soft = paint(g => { const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,255,.9)'); r.addColorStop(.5, 'rgba(255,255,255,.35)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); });
    const starry = thin => paint(g => { g.translate(32, 32); g.fillStyle = thin ? '#fffbe0' : '#ffd23c'; g.strokeStyle = '#8a5a00'; g.lineWidth = 3; g.beginPath(); const n = thin ? 8 : 10; for (let i = 0; i < n; i++) { const a = i / n * 2 * PI - PI / 2, r = i % 2 ? (thin ? 5 : 12) : 29; g.lineTo(cos(a) * r, sin(a) * r); } g.closePath(); g.fill(); if (!thin) g.stroke(); });
    // облачка: одни и те же 24 штуки используем снова и снова, чтобы не создавать новые
    const clouds = Array.from({ length: 24 }, () => { const m = new T.Sprite(new T.SpriteMaterial({ map: soft, transparent: true, depthWrite: false })); m.visible = false; fx.add(m); return { m, v: new T.Vector3(), age: 9, life: 1, size: .1, grow: 1, alpha: 1 }; });
    const lumpShape = new T.DodecahedronGeometry(1), lumpPaint = new T.MeshLambertMaterial({ color: '#5b3d22' });
    const lumps = Array.from({ length: 36 }, () => { const m = new T.Mesh(lumpShape, lumpPaint); m.visible = false; m.castShadow = true; fx.add(m); return { m, v: new T.Vector3(), age: 9, size: .02 }; });
    const stars = Array.from({ length: 3 }, () => { const m = new T.Sprite(new T.SpriteMaterial({ map: starry(false), transparent: true, depthWrite: false })); m.visible = false; fx.add(m); return m; });
    const glint = new T.Sprite(new T.SpriteMaterial({ map: starry(true), transparent: true, depthWrite: false, depthTest: false, blending: T.AdditiveBlending })); glint.visible = false; fx.add(glint);
    const flat = (geo, color, y) => { const m = new T.Mesh(geo, new T.MeshBasicMaterial({ color, transparent: true, depthWrite: false })); m.rotation.x = -PI / 2; m.position.y = y; m.visible = false; fx.add(m); return m; };
    const waves = [0, 1].map(() => flat(new T.RingGeometry(.86, 1, 64), '#fff1d0', .012)), pit = flat(new T.CircleGeometry(1, 28), '#3a2614', .006);
    let nc = 0, nl = 0, name = null, p = 0, t = 0, fade = 0, pose = null, drop = 0, struck = false;
    const R = (a, b) => a + (b - a) * Math.random(), at = new T.Vector3();
    const inHead = (x, y, z) => fx.worldToLocal(body.head.localToWorld(at.set(x, y, z)));
    const cloud = (q, v, size, grow, life, alpha, color = '#ffffff') => { const c = clouds[nc++ % clouds.length]; c.m.position.copy(q); c.v.set(...v); Object.assign(c, { age: 0, life, size, grow, alpha }); c.m.material.color.set(color); };
    const lump = (x, y, z, v, size) => { const c = lumps[nl++ % lumps.length]; c.m.position.set(x, y, z); c.v.set(...v); c.age = 0; c.size = size; c.m.rotation.set(R(0, 6), R(0, 6), 0); };

    return {
      get name() { return name; }, get busy() { return !!name; }, get part() { return p; },
      start(n) { if (!window.TRICKS[n]) return; name = n; p = 0; fade = 1; struck = false; drop = 0; },
      stop() { name = null; }, // поза исчезнет плавно
      // вызываем каждый кадр ДО body.animate: возвращает позу или null
      update(dt) {
        t += dt; const K = window.TRICKS[name]; let hit = false;
        if (K) { p += dt / K.time; if (p >= 1) { name = null; pose = null; } else { pose = K.pose(p, t); if (K.hit && !struck && p >= K.hit) hit = struck = true; } }
        else if (pose) { fade = max(0, fade - dt * 6); if (!fade) pose = null; else if (pose.yaw) pose.yaw = Math.atan2(sin(pose.yaw), cos(pose.yaw)); }
        const on = name && pose ? name : '';
        /* пар изо рта у Инея */
        if (on === 'howl' && pose.jaw > .2) { drop -= dt; if (drop <= 0) { drop = .11; body.group.updateMatrixWorld(true); const a = inHead(0, -.2, 1.45).clone(), b = inHead(0, -.05, 2.2).sub(a).multiplyScalar(2.6); cloud(a, [b.x + R(-.05, .05), b.y, b.z + R(-.05, .05)], .07, 3.4, 1.3, .75, '#eaf6ff'); } }
        /* удар Клыка: волна, пыль и камешки */
        if (on === 'slam' && hit) {
          for (let i = 0; i < 16; i++) { const a = i / 16 * 2 * PI + R(-.1, .1), v = R(.8, 1.5); cloud(at.set(sin(a) * .16, .05, .4 + cos(a) * .16), [sin(a) * v, R(.1, .45), cos(a) * v], .13, 2.6, R(.7, 1.1), .6, '#cdb894'); }
          for (let i = 0; i < 14; i++) { const a = R(0, 2 * PI), v = R(.5, 1.4); lump(sin(a) * .15, .03, .4 + cos(a) * .15, [sin(a) * v, R(1.4, 2.8), cos(a) * v], R(.012, .026)); }
        }
        waves.forEach((m, i) => { const q = on === 'slam' ? clamp((p - window.TRICKS.slam.hit) / .2 - i * .22) : 0; m.visible = q > 0 && q < 1; if (m.visible) { m.position.z = .4; m.scale.setScalar(.15 + 1.25 * (1 - (1 - q) * (1 - q))); m.material.opacity = (1 - q) * .85; } });
        /* блик на фуражке Капитана */
        { const q = on === 'salute' ? clamp((p - .33) / .12) : 0; glint.visible = q > 0 && q < 1; if (glint.visible) { body.group.updateMatrixWorld(true); glint.position.copy(inHead(0, .69, .6)); glint.scale.setScalar(.3 * sin(PI * q)); glint.material.rotation = q * 1.2; } }
        /* звёзды кружатся над Кексом, а пока он бежит — пыль */
        const dz = on === 'chase' ? bump(p, .62, .68, .84, .9) : 0;
        stars.forEach((m, i) => { m.visible = dz > 0; if (dz) { body.group.updateMatrixWorld(true); const c = inHead(0, 1.15, 0), a = t * 4.5 + i / 3 * 2 * PI; m.position.set(c.x + cos(a) * .2, c.y + .03 * sin(a * 2), c.z + sin(a) * .2); m.scale.setScalar(.1 * dz); } });
        if (on === 'chase' && pose.run > 2) { drop -= dt; if (drop <= 0) { drop = .09; const a = R(0, 2 * PI); cloud(at.set(.25 + cos(a) * .45, .04, sin(a) * .45), [R(-.2, .2), R(.1, .3), R(-.2, .2)], .13, 2.4, .7, .75, '#d9c7a4'); } }
        /* комья земли летят из-под лап Трактора назад */
        const work = on === 'dig' ? bump(p, .1, .16, .7, .76) : 0;
        if (work > .5) { drop -= dt; if (drop <= 0) { drop = .05; const s = Math.random() < .5 ? 1 : -1; lump(s * .1 + R(-.03, .03), .05, .22, [R(-.5, .5), R(1.5, 2.9), R(-2.4, -1.2)], R(.012, .032)); if (Math.random() < .35) cloud(at.set(s * .1, .05, .2), [R(-.2, .2), R(.2, .5), R(-.7, -.2)], .08, 2.6, .8, .45, '#a98a62'); } }
        const hole = on === 'dig' ? bump(p, .12, .6, .9, 1) : 0; pit.visible = hole > 0; if (hole) { pit.position.z = .34; pit.scale.set(.27 * hole, .2 * hole, 1); pit.material.opacity = .85 * hole; }

        for (const c of clouds) { c.age += dt; const q = c.age / c.life; c.m.visible = q < 1; if (q < 1) { c.v.multiplyScalar(Math.exp(-2.2 * dt)); c.m.position.addScaledVector(c.v, dt); c.m.scale.setScalar(c.size * (1 + c.grow * q)); c.m.material.opacity = c.alpha * (1 - q) * min(1, q * 8); } }
        for (const c of lumps) { c.age += dt; c.m.visible = c.age < 1.6; if (c.m.visible) { c.v.y -= 9 * dt; c.m.position.addScaledVector(c.v, dt); if (c.m.position.y < c.size * .6) { c.m.position.y = c.size * .6; c.v.set(c.v.x * .3, abs(c.v.y) > .8 ? abs(c.v.y) * .25 : 0, c.v.z * .3); } else { c.m.rotation.x += 9 * dt; c.m.rotation.z += 7 * dt; } c.m.scale.setScalar(c.size * (1 - ss(1.2, 1.6, c.age))); } }
        if (!pose) return null;
        return { ...pose, w: pose.w * fade, hit };
      },
    };
  };
}
