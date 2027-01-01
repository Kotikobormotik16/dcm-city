// Мишень для тренировки: чучело собаки-полицейского. И полоска здоровья — потом пригодится и настоящим собакам.

/* ---------- полоска здоровья над головой ---------- */
window.makeHealthBar = (T, name) => {
  const box = document.createElement('div');
  box.className = 'hp'; box.style.opacity = 0; // пока полоска не нужна, её не видно
  box.innerHTML = `<b>${name}</b><i><u></u><s></s></i><em></em>`;
  document.body.append(box);
  const [late, now, text] = ['u', 's', 'em'].map(q => box.querySelector(q)), v = new T.Vector3();
  let shown = 1;
  return {
    // hp — сколько осталось, full — сколько было сначала, at — точка в мире, над которой висит полоска
    update(hp, full, at, camera, visible, dt, sign = '') { // sign — знак над головой: 'warn' — «!», сейчас нападёт, 'seek' — «?», потерял кота
      for (const s of ['warn', 'seek']) box.classList.toggle(s, sign === s); hp = Math.ceil(hp);
      const part = hp / full;
      shown = part > shown ? part : Math.max(part, shown - dt * .7); // светлый хвостик догоняет не сразу
      now.style.width = part * 100 + '%'; late.style.width = shown * 100 + '%'; text.textContent = `${hp} из ${full}`;
      const far = camera.position.distanceTo(at);
      v.copy(at).project(camera);
      const on = visible && v.z < 1 && far < 16;
      box.style.opacity = on ? Math.min(1, (16 - far) / 4) : 0;
      if (on) box.style.transform = `translate(-50%,-100%) translate(${(v.x + 1) / 2 * innerWidth}px,${(1 - v.y) / 2 * innerHeight}px) scale(${Math.min(1, Math.max(.8, 5 / far))})`;
    },
    // цифра урона, которая подпрыгивает и тает
    number(amount, at, camera, big, who = '') { // who: 'mine' — урон получил сам игрок, 'ice' — урон от холода, 'fire' — от огня, 'coin' — полученные искры. Число меньше нуля — это лечение
      v.copy(at).project(camera); if (v.z > 1) return;
      const n = document.createElement('div'); n.className = 'dmg' + (big ? ' big' : '') + (who ? ' ' + who : '') + (amount < 0 ? ' heal' : ''); n.textContent = who === 'coin' ? '+' + amount : amount < 0 ? '+' + -amount : '−' + amount;
      n.style.left = (v.x + 1) / 2 * innerWidth + (Math.random() - .5) * 60 + 'px'; n.style.top = (1 - v.y) / 2 * innerHeight + 'px';
      document.body.append(n); n.addEventListener('animationend', () => n.remove());
    },
  };
};

/* ---------- чучело ---------- */
window.makeTarget = (T, scene, BOXES, { x, z, health, onFall }) => {
  const { sin, cos, min, max, hypot, exp, PI } = Math;
  const FULL = health, REST = 2.5; // сколько секунд лежит, прежде чем встать
  const root = new T.Group(), pivot = new T.Group();
  root.position.set(x, 0, z); root.add(pivot); scene.add(root);

  const canvas = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d')); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 4; return t; };
  // мешковина: нитки крест-накрест
  const sack = (g, w, h) => {
    g.fillStyle = '#b8935c'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < w; i += 5) { g.fillStyle = `rgba(${Math.random() < .5 ? '70,45,18' : '240,210,150'},${.05 + Math.random() * .13})`; g.fillRect(i, 0, 3, h); }
    for (let i = 0; i < h; i += 5) { g.fillStyle = `rgba(${Math.random() < .5 ? '70,45,18' : '240,210,150'},${.05 + Math.random() * .13})`; g.fillRect(0, i, w, 3); }
  };
  const stitch = (g, pts, color = '#3a2413') => { g.strokeStyle = color; g.lineWidth = 5; g.lineCap = 'round'; for (const [a, b, c, d] of pts) { g.beginPath(); g.moveTo(a, b); g.lineTo(c, d); g.stroke(); } };
  const cloth = canvas(256, 256, g => sack(g, 256, 256));
  const belly = canvas(1024, 512, g => {
    sack(g, 1024, 512);
    [[118, '#b23a2c'], [88, '#efe3cb'], [58, '#b23a2c'], [28, '#efe3cb']].forEach(([r, c]) => { g.globalAlpha = .86; g.fillStyle = c; g.beginPath(); g.arc(512, 270, r, 0, 7); g.fill(); });
    g.globalAlpha = 1;
    // заплатка и шов сбоку
    g.fillStyle = '#6f7f5a'; g.fillRect(700, 150, 110, 96);
    for (let i = 0; i < 6; i++) stitch(g, [[706 + i * 20, 142, 706 + i * 20, 160], [706 + i * 20, 236, 706 + i * 20, 254]]);
    for (let i = 0; i < 16; i++) stitch(g, [[8, 20 + i * 31, 34, 28 + i * 31]]);
  });
  const mats = [];
  const mat = o => { const m = new T.MeshLambertMaterial({ ...o, alphaHash: true }); mats.push(m); return m; };
  const M = { sack: mat({ map: cloth }), belly: mat({ map: belly }), ear: mat({ map: cloth, color: '#8a5a36' }), wood: mat({ color: '#7a5130' }), rope: mat({ color: '#d9bd85' }), dark: mat({ color: '#16120f' }), blue: mat({ color: '#234a86' }), gold: mat({ color: '#e0ad35' }), straw: mat({ color: '#dcb653' }) };
  const add = (geo, m, p, s = [1, 1, 1], r = [0, 0, 0], to = pivot) => { const q = new T.Mesh(geo, m); q.position.set(...p); q.scale.set(...s); q.rotation.set(...r); q.castShadow = q.receiveShadow = true; to.add(q); return q; };
  const ball = new T.SphereGeometry(1, 28, 20), stick = (r, h) => new T.CylinderGeometry(r, r * 1.05, h, 14), ring = (R, r) => new T.TorusGeometry(R, r, 8, 28);

  // подставка (не качается) и палка
  const plank = new T.BoxGeometry(.92, .07, .16);
  add(plank, M.wood, [0, .036, 0], [1, 1, 1], [0, PI / 4, 0], root); add(plank, M.wood, [0, .04, 0], [1, 1, 1], [0, -PI / 4, 0], root);
  add(stick(.036, 1.0), M.wood, [0, .4, 0]);
  add(stick(.027, .92), M.wood, [0, .8, 0], [1, 1, 1], [0, 0, PI / 2]);
  // туловище: крутим кривую вокруг оси, как гончар лепит вазу
  const line = new T.CatmullRomCurve3([[.03, .3], [.17, .31], [.255, .42], [.285, .58], [.25, .76], [.16, .88], [.085, .93]].map(p => new T.Vector3(...p, 0))).getSpacedPoints(26).map(p => new T.Vector2(p.x, p.y));
  add(new T.LatheGeometry(line, 40, -PI), M.belly, [0, 0, 0], [1, 1, .9]);
  for (const y of [.9, .93]) add(ring(.105, .016), M.rope, [0, y, 0], [1, 1, 1], [PI / 2, 0, 0]);
  // лапы-мешочки, из них торчит солома
  for (const s of [-1, 1]) {
    add(ball, M.sack, [s * .43, .8, 0], [.095, .075, .075]); add(ring(.045, .012), M.rope, [s * .345, .8, 0], [1, 1, 1], [0, PI / 2, 0]);
    for (let i = 0; i < 9; i++) add(stick(.0045, .13), M.straw, [s * .3, .8 + sin(i * 2.4) * .035, cos(i * 2.4) * .035], [1, 1, 1], [sin(i * 5) * .5, 0, s * (PI / 2 + cos(i * 3) * .35)]);
  }
  for (let i = 0; i < 14; i++) { const a = i / 14 * 2 * PI; add(stick(.0045, .16), M.straw, [sin(a) * .06, .27, cos(a) * .06], [1, 1, 1], [cos(a) * .5, 0, -sin(a) * .5]); }
  // голова
  add(ball, M.sack, [0, 1.09, 0], [.205, .19, .19]);
  add(ball, M.sack, [0, 1.045, .175], [.1, .075, .115]);
  add(ball, M.dark, [0, 1.085, .275], [.036, .027, .024]);
  for (const s of [-1, 1]) {
    add(ball, M.ear, [s * .2, 1.06, .0], [.045, .135, .085], [0, 0, s * .22]);
    add(stick(.033, .02), M.dark, [s * .083, 1.13, .167], [1, 1, 1], [PI / 2 - .2, 0, -s * .35]);
    for (const e of [-1, 1]) add(ball, M.gold, [s * .083 + e * .01, 1.133, .18], [.004, .004, .004]);
    for (let i = 0; i < 3; i++) add(stick(.0035, .035), M.dark, [s * (.022 + i * .024), 1.012 + i * .009, .278 - i * .02], [1, 1, 1], [0, 0, s * .5]);
  }
  // фуражка
  add(new T.CylinderGeometry(.185, .172, .07, 32), M.blue, [0, 1.225, -.01], [1, 1, 1], [-.1, 0, 0]);
  add(new T.CylinderGeometry(.235, .19, .06, 32), M.blue, [0, 1.285, -.015], [1, 1, 1], [-.1, 0, 0]);
  add(new T.CylinderGeometry(.187, .187, .018, 32), M.dark, [0, 1.2, -.008], [1, 1, 1], [-.1, 0, 0]);
  add(ball, M.dark, [0, 1.2, .14], [.13, .012, .1], [.22, 0, 0]);
  add(ball, M.gold, [0, 1.255, .178], [.032, .036, .012]);

  // склеиваем детали одного цвета в одну фигуру: так видеокарте легче
  for (const g of [root, pivot]) for (const m of mats) {
    const parts = g.children.filter(q => q.isMesh && q.material === m), P = [], N = [], U = [], I = [];
    if (parts.length < 2) continue;
    for (const q of parts) {
      q.updateMatrix(); const e = q.geometry.clone().applyMatrix4(q.matrix), base = P.length / 3;
      P.push(...e.attributes.position.array); N.push(...e.attributes.normal.array); U.push(...e.attributes.uv.array); for (const i of e.index.array) I.push(i + base);
      g.remove(q);
    }
    const e = new T.BufferGeometry(); e.setIndex(I);
    e.setAttribute('position', new T.Float32BufferAttribute(P, 3)); e.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); e.setAttribute('uv', new T.Float32BufferAttribute(U, 2));
    add(e, m, [0, 0, 0], [1, 1, 1], [0, 0, 0], g);
  }

  // место, куда нельзя войти. soft — камера и солнце это место не замечают
  const box = { x0: x - .24, x1: x + .24, y0: 0, y1: 1.3, z0: z - .24, z1: z + .24, soft: true };
  BOXES.push(box);
  const solid = on => { box.y0 = on ? 0 : -60; box.y1 = on ? 1.3 : -59; };

  /* ---------- как оно живёт ---------- */
  let hp = FULL, state = 'стоит', timer = 0, flash = 0;
  let tx = 0, tz = 0, vx = 0, vz = 0;       // наклон и скорость качания
  let fall = 0, fallV = 0, dir = [0, -1];   // падение
  const top = new T.Vector3(x, 1.5, z), chest = new T.Vector3(x, 1.0, z);
  const target = {
    box, top, chest,
    get hp() { return hp; }, get full() { return FULL; }, get state() { return state; },
    burn: 0, // сколько на чучеле огня
    hit(damage, d, strong, sneak, push = 1) { // d — куда толкнули, push — насколько сильно
      if (state !== 'стоит') return false;
      hp = max(0, hp - damage); flash = 1;
      const power = 2.6 * Math.sqrt(damage / 10) * push; vx += d[0] * power; vz += d[1] * power;
      if (hp === 0) { state = 'падает'; dir = d; fall = max(0, tx * d[0] + tz * d[1]); fallV = 1.6; tx = tz = vx = vz = 0; solid(false); }
      return true;
    },
    update(dt, me, camera) {
      if (state === 'стоит') { // пружина: чем сильнее наклонили, тем сильнее тянет обратно
        vx += (-95 * tx - 4.5 * vx) * dt; vz += (-95 * tz - 4.5 * vz) * dt; tx += vx * dt; tz += vz * dt;
      } else if (state === 'падает') {
        fallV += 9 * (sin(fall) + .2) * dt; fall += fallV * dt;
        if (fall > 1.42) { fall = 1.42; if (fallV > 1.2) { onFall(x + dir[0] * .8, z + dir[1] * .8); fallV *= -.28; } else { state = 'лежит'; timer = 0; } }
      } else if (state === 'лежит') {
        timer += dt;
        const near = hypot(me.x - x - dir[0] * .5, me.z - z - dir[1] * .5) < 1.05; // не встаём прямо в кота
        if (timer > REST && !near) state = 'встаёт';
      } else {
        fall *= exp(-7 * dt); hp = min(FULL, hp + Math.ceil(FULL * dt * 1.6));
        if (fall < .03) {
          if (hypot(me.x - x, me.z - z) > .75) { state = 'стоит'; hp = FULL; tx = dir[0] * fall; tz = dir[1] * fall; vx = -dir[0]; vz = -dir[1]; fall = 0; solid(true); }
        }
      }
      const a = state === 'стоит' ? tx : dir[0] * fall, b = state === 'стоит' ? tz : dir[1] * fall, l = hypot(a, b);
      pivot.position.y = .19 * sin(min(l, 1.42));
      if (l > 1e-5) pivot.quaternion.setFromAxisAngle(new T.Vector3(b / l, 0, -a / l), min(l, 1.45)); else pivot.quaternion.identity();
      flash = max(0, flash - dt * 7); 
      // камера подъехала вплотную — чучело становится полупрозрачным, чтобы не загораживать кота
      const see = min(1, max(.12, (camera.position.distanceTo(chest) - 1.1) / 1.1));
      for (const m of mats) { m.emissive.setRGB(flash * .16 + target.burn * .13, flash * .1 + target.burn * .035, flash * .06); m.opacity = state === 'стоит' ? see : 1; }
    },
  };
  return target;
};
