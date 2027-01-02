// Котомка — странствующий торговец. Каждый настоящий день (по календарю) он разбивает лагерь в новом месте.
// После нескольких сделок собирает вещи и уходит, а вернётся только на следующий день.
window.TRADER = {
  deals: 5, // сколько сделок в день
  who: {
    name: 'Котомка', role: 'странствующий торговец', kind: 'cat', size: 1.04,
    get look() { return window.TRADER.styles[window.TRADER.style].look; },
    hello: ['А-а, путник! Садись к огню, поглядишь мой товар.', 'Сегодня я здесь, а завтра там. Дорога сама зовёт.', 'Этот перец я нёс через три горы. Осторожно, горячий!', 'Старые лапы ещё ходят, старый рюкзак ещё полон.'],
    bye: 'Хватит на сегодня торговать, лапы просятся в путь. Завтра поищи меня в другом месте!', goods: [],
  },
  // как он выглядит. style — какой вариант выбран, pack — цвет рюкзака, trim — цвет клапана и ремней
  style: 'sand',
  fog: ['#e3c78f', '#cda968', '#f0dcae', '#b8935a'], // цвета песчаного тумана, в котором он исчезает
  styles: {
    grey: { name: 'Седой', pack: '#7a5a38', trim: '#4a2f1c', look: { muz: 1.05, ear: 1.3, cheek: .74, wide: 1.2, len: 1, ruff: 1.5, tail: 1.35, dark: [[.13, .125, .12], [.34, .33, .32]], light: [[.56, .55, .52], [.92, .91, .88]], skin: [[.13, .12, .115], [.52, .5, .47]], nose: '#a8706c', eyes: { er: .29, ex: .42, ey: .1, up: .7, lo: .6, sl: .1, pup: .5, hl: .9, color: ['#e8b85a', '#8a5a1a'] } } },
    fox: { name: 'Рыжий', pack: '#3f5a4a', trim: '#4a2f1c', look: { muz: .98, ear: 1.45, cheek: .64, wide: 1.1, len: 1, ruff: 1.35, tail: 1.3, dark: [[.24, .08, .018], [.56, .24, .07]], light: [[.58, .5, .4], [.94, .89, .8]], skin: [[.2, .08, .03], [.52, .44, .36]], nose: '#c9776a', eyes: { er: .29, ex: .42, ey: .1, up: .76, lo: .62, sl: .04, pup: .55, hl: .9, color: ['#9fd05a', '#3f7a1c'] } } },
    night: { name: 'Чёрный', pack: '#8a5a34', trim: '#3a2418', look: { muz: 1, ear: 1.5, cheek: .6, wide: 1.08, len: 1, ruff: 1.6, tail: 1.4, dark: [[.014, .014, .02], [.05, .048, .06]], light: [[.5, .5, .53], [.86, .87, .9]], skin: [[.02, .018, .022], [.45, .45, .47]], nose: '#33262a', eyes: { er: .3, ex: .42, ey: .1, up: .76, lo: .6, sl: .1, pup: .45, hl: .9, color: ['#8fd0f2', '#2c78c0'] } } },
    sand: { name: 'Песочный', pack: '#5a4434', trim: '#33221a', look: { muz: 1.1, ear: 1.6, cheek: .5, wide: 1, len: 1, ruff: 1.2, tail: 1.1, dark: [[.34, .23, .12], [.68, .52, .32]], light: [[.58, .52, .42], [.95, .9, .8]], skin: [[.34, .24, .14], [.54, .47, .38]], nose: '#b8786a', eyes: { er: .29, ex: .42, ey: .1, up: .72, lo: .6, sl: .12, pup: .42, hl: .9, color: ['#f0c545', '#a87a1a'] } } },
  },
  // где он может остановиться: примерное место и что об этом говорят в городе
  places: [[6, -4, 'у перекрёстка за городом'], [76, -34, 'у дороги на ферму'], [150, -62, 'рядом с фермой'], [196, 8, 'на восточном берегу'], [-172, 24, 'на западном берегу'], [-64, -2, 'у подножия горы'], [34, 208, 'недалеко от причала']],
  food: ['pepper', 'mint', 'berry'], recipes: ['r_uha', 'r_pie', 'r_royal'], things: ['aquarium', 'globe', 'mushroom', 'spyglass'],
};
// надеваем на торговца рюкзак: мягкий, лежит на спине, держится на двух ремнях вокруг груди и живота. Y — вариант из TRADER.styles, K — фигуры из houses.js
window.dressTrader = (T, K, body, Y) => {
  const { sin, cos, PI } = Math, m = (color, o = {}) => new T.MeshStandardMaterial({ color, roughness: .85, ...o }), cloth = m(Y.pack), dark = m(Y.trim, { roughness: .65 }), brass = m('#c9a04a', { metalness: .6, roughness: .35 });
  const put = (to, g, mat, [x, y, z], [a, b, c] = [0, 0, 0], s = 1) => { const q = new T.Mesh(g, mat); q.position.set(x, y, z); q.rotation.set(a, b, c); Array.isArray(s) ? q.scale.set(...s) : q.scale.setScalar(s); q.castShadow = true; to.add(q); return q; };
  const soft = (w, h, d, low = 1) => { const g = new T.SphereGeometry(1, 30, 22), P = g.attributes.position, q = v => Math.sign(v) * Math.abs(v) ** .55; for (let i = 0; i < P.count; i++) { const y = q(P.getY(i)), k = y > 0 ? 1 - .14 * y : low; P.setXYZ(i, q(P.getX(i)) * w * k, y * h, q(P.getZ(i)) * d * k); } g.computeVertexNormals(); return g; }; // мягкий мешочек: шар, которому придали форму подушки
  const o = new T.Group(); put(o, soft(.15, .12, .18), cloth, [0, .09, 0]); put(o, soft(.158, .05, .188), dark, [0, .17, 0]); // мешок и клапан сверху
  for (const s of [-1, 1]) { put(o, soft(.045, .07, .11), cloth, [s * .165, .06, -.01]); put(o, soft(.05, .022, .115), dark, [s * .167, .115, -.01]); put(o, K.ball(.012, 8), brass, [s * .214, .1, -.01]); } // карманы по бокам
  for (const s of [-1, 1]) { put(o, K.box(.03, .12, .012), dark, [s * .07, .125, -.186], [.08, 0, 0]); put(o, K.box(.042, .03, .014), brass, [s * .07, .1, -.192], [.08, 0, 0]); } // застёжки
  put(o, K.ring(.035, .009, 16, 6), dark, [0, .215, .06], [0, 0, 0], [1.2, .8, 1]); // петля-ручка
  const belt = (z, low) => { const P = []; for (let i = 0; i < 40; i++) { const a = i * PI / 20; P.push(new T.Vector3(sin(a) * .24, cos(a) * (cos(a) > 0 ? .22 : low), z + .03 * cos(a))); } const g = new T.TubeGeometry(new T.CatmullRomCurve3(P, true), 60, .016, 6, true); return put(new T.Group(), g, dark, [0, 0, 0]).parent; };
  body.load(o, .685); body.load(belt(.13, .235), .53); body.load(belt(-.13, .2), .53);
};
window.makeTrader = (T, SUN, scene, { world, K, rooms, close, toast, dust, fire }) => {
  const { sin, cos, min, max, abs, hypot, atan2, floor, PI, random } = Math, C = window.TRADER, KEY = 'dcm-trader', clamp = (x, a = 0, b = 1) => min(b, max(a, x)), wrap = a => atan2(sin(a), cos(a));

  /* ---------- какой сегодня день и где лагерь ---------- */
  // номер дня по календарю игрока. Из номера получаются «случайные» числа: в один день они всегда одни и те же
  const today = () => { const d = new Date(); return floor((d.getTime() - d.getTimezoneOffset() * 6e4) / 864e5); };
  const dice = n => () => { n = n + 0x6d2b79f5 | 0; let t = Math.imul(n ^ n >>> 15, 1 | n); t ^= t + Math.imul(t ^ t >>> 7, 61 | t); return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const mix = (list, rnd) => { const a = [...list]; for (let i = a.length; --i > 0;) { const j = floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  // места перемешаны, как колода карт: за неделю он побывает во всех, и два дня подряд на одном месте не бывает
  function deck(day) { const n = C.places.length, week = floor(day / n), one = w => mix(C.places.map((_, i) => i), dice(w * 7919 + 13)), now = one(week), was = one(week - 1); if (now[0] === was[n - 1]) [now[0], now[1]] = [now[1], now[0]]; return now[day - week * n]; }
  // ровная сухая полянка рядом с дорогой, где ничего не мешает
  function find(day) {
    const [X, Z, where] = C.places[deck(day)], rnd = dice(day * 104729); let best = null;
    for (let i = 0; i < 500; i++) {
      const a = rnd() * 2 * PI, r = 2 + 24 * Math.sqrt(rnd()), x = X + cos(a) * r, z = Z + sin(a) * r, y = world.ground(x, z), L = world.lane(x, z); if (y < 1.9 || y > 26 || !L || L.over < 3.2 || L.over > 16) continue;
      let low = 99, high = -99; for (let k = 0; k < 16; k++) { const b = k * PI / 8, q = k % 2 ? 1.6 : 3, h = world.ground(x + cos(b) * q, z + sin(b) * q); low = min(low, h); high = max(high, h); }
      let busy = false; for (const dx of [-4, 0, 4]) for (const dz of [-4, 0, 4]) busy ||= close(x + dx, z + dz).some(b => hypot(max(b.x0 - x, 0, x - b.x1), max(b.z0 - z, 0, z - b.z1)) < 3.6 && b.y1 > y - .5); if (busy) continue;
      const cost = (high - low) * 3 + L.over * .03; if (!best || cost < best.cost) best = { cost, x, z, y, where, turn: ((Math.round(atan2(L.x - x, L.z - z) / (PI / 2)) % 4) + 4) % 4 }; // лицом к дороге
    }
    return best;
  }

  /* ---------- что помним: день и сколько сделок было ---------- */
  let saved = { day: 0, sold: 0 }; try { const s = JSON.parse(SAVE.getItem(KEY)); if (s?.day > 0) saved = { day: floor(s.day), sold: clamp(floor(s.sold) || 0, 0, C.deals) }; } catch {}
  const save = () => { try { SAVE.setItem(KEY, JSON.stringify(saved)); } catch {} };
  const turnPage = () => { if (today() <= saved.day) return false; saved = { day: today(), sold: 0 }; save(); return true; }; // часы назад не помогут: нужен день новее прежнего

  /* ---------- лагерь ---------- */
  const q = { road: true, who: C.who, body: null, tag: null, nod: 0, get left() { return max(0, C.deals - saved.sold); }, deal() { saved.sold++; save(); } };
  let fade = 0, S = null, camp = null, flame = null, state = 'нет', at = { x: 0, y: -50, z: 0, yaw: 0, v: 0 }, t = 0, talk = null, told = 0, walk = 0, check = 0, solid = null; const lamp = { x: 0, y: -50, z: 0, color: '#ffb45a', power: 12, far: 9, on: () => state === 'нет' ? 0 : .25 + .75 * window.LIGHT(T).night.value }; world.lamps?.add(lamp);
  const clear = () => { if (!camp) return; for (const o of camp.meshes) { scene.remove(o); o.geometry.dispose(); } rooms.remove(camp.boxes); camp = null; };
  function settle() {
    clear(); if (flame) { fire.drop(flame); flame = null; } world.bald?.(0, 0, 0); S = find(saved.day); if (!S || !q.left) { state = 'нет'; return; }
    const rnd = dice(saved.day * 31 + 5); C.who.goods = [...mix(C.recipes, rnd).slice(0, 2), ...C.food, ...mix(C.things, rnd).slice(0, 2)];
    const F = K.site(S.x, S.z, S.turn, S.y); S.world = F.world; camp = K.capture(1, () => {
      const wood = '#7a6044'; for (let i = 0; i < 5; i++) F.put('wood', K.box(1, 1, 1), i % 2 ? wood : '#6b5238', [0, -.05, .62 + i * .26], { s: [2.1, .22, .25], ao: false }); // настил, на нём коврик с товаром
      F.put('plain', K.box(1, 1, 1), '#8a4f44', [0, .068, 1.14], { s: [1.9, .02, 1.16], ao: false }).put('plain', K.box(1, 1, 1), '#d2c5a6', [0, .072, 1.14], { s: [1.74, .02, 1], ao: false }).put('plain', K.box(1, 1, 1), '#8a4f44', [0, .076, 1.14], { s: [1.6, .02, .86], ao: false });
      const small = (kind, x, z, k) => { const Q = K.site(...F.world(x, z), S.turn, S.y + .085), put0 = Q.put; const P = { put(mat, g, c, p, o = {}) { const s = o.s ?? 1; put0(mat, g, c, p.map(v => v * k), { ...o, s: Array.isArray(s) ? s.map(v => v * k) : s * k }); return P; }, solid: () => P, round: () => P }; window.FURNITURE[kind].build(P, null, K); };
      const things = C.who.goods.filter(k => C.things.includes(k)); things.forEach((k, i) => small(k, i ? .62 : -.62, 1, .5));
      for (const [x, z, c] of [[-.2, 1.34, '#d4362a'], [-.08, 1.42, '#c42c22'], [.06, 1.32, '#d4362a']]) F.put('plain', K.cyl(.006, .035, .17, 8), c, [x, .11, z], { r: [PI / 2, 0, x * 6], ao: false }).put('plain', K.cyl(.01, .016, .05, 6), '#4d7f2c', [x + .1 * sin(x * 6), .115, z - .1 * cos(x * 6)], { r: [PI / 2, 0, x * 6], ao: false });
      for (let i = 0; i < 7; i++) F.put('glow', K.ball(.032, 8), i % 2 ? '#7f98f0' : '#5a72d0', [.3 + .075 * (i % 3), .115 + (i > 5 ? .05 : 0), 1.36 + .07 * floor(i / 3 % 2)], { ao: false }); // ягоды
      for (let i = 0; i < 3; i++) F.put('plain', K.cyl(.035, .035, .3, 10), '#e6d8b4', [-.05 + i * .02, .12 + (i === 2 ? .06 : 0), .84 + (i % 2) * .075], { r: [0, .1 * i, PI / 2], ao: false }).put('plain', K.cyl(.038, .038, .03, 10), '#a8483a', [-.05 + i * .02, .12 + (i === 2 ? .06 : 0), .84 + (i % 2) * .075], { r: [0, .1 * i, PI / 2], ao: false }); // рецепты в свитках
      F.solid(0, -.3, 1.14, 2.1, .36, 1.3);
      F.put('wood', K.cyl(.19, .2, 1.5, 12), '#5f4a35', [-3.1, .12, .15], { r: [PI / 2, 0, 0] }).put('wood', K.cyl(.165, .165, 1.52, 12), '#b0925e', [-3.1, .12, .15], { r: [PI / 2, 0, 0] }).solid(-3.1, -.2, .15, .38, .5, 1.5); // бревно у огня
      F.put('wood', K.cyl(.03, .035, 1.9, 8), '#6d5740', [1.45, .8, .3]).put('wood', K.cyl(.02, .02, .42, 6), '#6d5740', [1.27, 1.68, .3], { r: [0, 0, PI / 2] }).put('plain', K.cyl(.03, .09, .06, 10), '#3a3d40', [1.1, 1.55, .3], { ao: false }).put('glow', K.cyl(.065, .065, .15, 10), '#ffca70', [1.1, 1.44, .3], { ao: false }).put('plain', K.cyl(.09, .09, .03, 10), '#3a3d40', [1.1, 1.35, .3], { ao: false }).round(1.45, 0, .3, .06, 1.7); // фонарь на палке
    });
    for (const o of camp.meshes) scene.add(o); rooms.add(camp.boxes); const [fx, fz] = F.world(-2.05, .15); flame = fire.add(fx, world.ground(fx, fz), fz); world.bald?.(S.x + sin(S.turn * PI / 2) * .5, S.z + cos(S.turn * PI / 2) * .5, 2.9);
    const [x, z] = F.world(0, 0), [lx, lz] = F.world(1.1, .3); at = { x, z, y: world.ground(x, z), yaw: S.turn * PI / 2, v: 0 }; Object.assign(lamp, { x: lx, y: S.y + 1.5, z: lz }); state = 'торгует';
    solid = { x0: x - .36, x1: x + .36, y0: at.y, y1: at.y + 1, z0: z - .36, z1: z + .36, cx: x, cz: z, r: .36, soft: true }; rooms.add([solid]); camp.boxes.push(solid);
  }
  turnPage(); settle();
  // лепим и одеваем кота: look — какой вариант из TRADER.styles
  const model = async style => { const H = window.makeHelper(T, SUN), Y = C.styles[style], body = await H.build('cat', Y.look, .7); H.stop(); body.group.scale.setScalar(C.who.size); window.dressTrader(T, K, body, Y); return body; };
  model(C.style).then(body => { q.tag = window.nameTag(C.who); q.tag.visible = body.group.visible = false; scene.add(body.group, q.tag); q.body = body; });

  /* ---------- песчаный туман: торговца ударили, и он исчез вместе с лагерем ---------- */
  const haze = []; let puff = null;
  function cloud() { // один клуб: мягкое пятно с рваными краями
    const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = c.height = 128; for (let i = 0; i < 26; i++) { const a = i * 2.4, r = 30 * Math.sqrt(i / 26), x = 64 + cos(a) * r, y = 64 + sin(a) * r, q = 16 + 14 * ((i * 7) % 5) / 5, w = g.createRadialGradient(x, y, 0, x, y, q); w.addColorStop(0, 'rgba(255,255,255,.3)'); w.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = w; g.fillRect(0, 0, 128, 128); }
    return new T.CanvasTexture(c);
  }
  function vanish() {
    if (state === 'нет' || fade) return; puff ??= cloud(); const here = state === 'торгует', day = .3 + .7 * (1 - window.LIGHT(T).night.value);
    const blow = (x, y, z, n, wide, size) => { for (let i = 0; i < n; i++) { const a = random() * 2 * PI, r = wide * Math.sqrt(random()), s = new T.Sprite(new T.SpriteMaterial({ map: puff, color: new T.Color(C.fog[i % C.fog.length]).multiplyScalar(day), transparent: true, depthWrite: false, opacity: 0, rotation: random() * 6 })); s.position.set(x + cos(a) * r, y + random() * size, z + sin(a) * r); s.renderOrder = 5; scene.add(s); haze.push({ s, t: -random() * .12, life: 2.4 + random() * 2.4, size: size * (.7 + random() * .6), spin: (random() - .5) * 1.2, a, out: .25 + random() * .5, up: .12 + random() * .35 }); } };
    blow(at.x, at.y + .1, at.z, 30, .45, 1); if (here) { const [x, z] = S.world(0, 1.14), [a, b] = S.world(-2.5, .15); blow(x, S.y, z, 40, 1.1, 1.15); blow(a, S.y, b, 18, .9, 1); } // над ним, над ковром и над костром
    saved.sold = C.deals; save(); fade = .4; // сегодня он больше не придёт
  }
  function drift(dt) {
    if (fade > 0 && (fade -= dt) <= 0) { fade = 0; state = 'нет'; clear(); lamp.y = -50; world.bald?.(0, 0, 0); if (flame) { fire.drop(flame); flame = null; } q.body.group.visible = q.tag.visible = false; } // туман закрыл всё — убираем лагерь и его самого
    for (let i = haze.length; i--;) { const p = haze[i], k = (p.t += dt) / p.life; if (k >= 1) { scene.remove(p.s); p.s.material.dispose(); haze.splice(i, 1); continue; } if (k < 0) continue; const slow = Math.exp(-p.t * 1.1) * dt; p.a += p.spin * dt; p.s.position.x += cos(p.a) * p.out * slow * 2; p.s.position.z += sin(p.a) * p.out * slow * 2; p.s.position.y += p.up * dt; p.s.material.rotation += p.spin * dt * .5; p.s.scale.setScalar(p.size * (.5 + 1.5 * (1 - Math.exp(-p.t * 1.6)))); p.s.material.opacity = min(1, p.t * 7) * (1 - k) ** 1.4 * .95; }
  }

  /* ---------- уходит ---------- */
  function leave(me) {
    state = 'уходит'; walk = 0; clear(); world.bald?.(0, 0, 0); dust(S.x, S.y + .2, S.z, 16, 1.6); toast(`${C.who.name}: «Ну, мне пора. До завтра, путник!»`);
    const L = world.lane(at.x, at.z), a = L.yaw, away = atan2(at.x - me.x, at.z - me.z); at.way = cos(a - away) >= 0 ? 1 : -1; lamp.y = -50;
  }
  function stroll(dt, me) {
    walk += dt; const L = world.lane(at.x, at.z), a = L.yaw + (at.way > 0 ? 0 : PI), x = L.x + sin(a) * 3.2, z = L.z + cos(a) * 3.2; let to = atan2(x - at.x, z - at.z);
    const free = b => { const X = at.x + sin(b) * .9, Z = at.z + cos(b) * .9; return world.ground(X, Z) > .6 && !close(X, Z).some(c => c.y1 > at.y + .35 && c.y0 < at.y + .9 && X > c.x0 - .25 && X < c.x1 + .25 && Z > c.z0 - .25 && Z < c.z1 + .25); };
    for (const k of [0, .5, -.5, 1, -1, 1.5, -1.5]) if (free(to + k)) { to += k; break; }
    const d = wrap(to - at.yaw); at.turn = clamp(d * 3, -2.2, 2.2); at.yaw += at.turn * dt; at.v += ((abs(d) > 1.2 ? .4 : 1.9) - at.v) * min(1, dt * 3); at.x += sin(at.yaw) * at.v * dt; at.z += cos(at.yaw) * at.v * dt; at.y = world.ground(at.x, at.z);
    const far = hypot(at.x - me.x, at.z - me.z); if (far > 60 || (walk > 12 && far > 20 && !seen()) || walk > 90) { if (far < 60 && seen()) dust(at.x, at.y + .5, at.z, 18, 1.4); state = 'нет'; }
  }
  const frustum = new T.Frustum(), view = new T.Matrix4(), ball = new T.Sphere(new T.Vector3(), 1.3); let camera = null; const seen = () => { if (!camera) return true; frustum.setFromProjectionMatrix(view.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)); ball.center.set(at.x, at.y + .7, at.z); return frustum.intersectsSphere(ball); };

  return {
    q, at, find, deck, model, get state() { return state; }, get spot() { return S; }, get saved() { return saved; }, settle, leave, vanish, haze,
    near(me) { if (state !== 'торгует' || fade || !q.body || abs(me.y - at.y) > 1.4) return null; const s = sin(S.turn * PI / 2), c = cos(S.turn * PI / 2), dx = me.x - S.x, dz = me.z - S.z, x = dx * c - dz * s, z = dx * s + dz * c; return abs(x) < 1.7 && z > -.9 && z < 3 ? q : null; },
    talk(on) { const was = talk; talk = on; if (on) this.nod(); else if (was && !q.left && state === 'торгует') leave(at.me); }, nod() { if (q.nod > 0) q.more = true; else q.nod = 1; },
    update(dt, me, cam, eye) {
      camera = cam; at.me = me; t += dt; drift(dt); if ((check -= dt) < 0) { check = 5; const far = !S || hypot(me.x - S.x, me.z - S.z) > 90; if (far && !talk && turnPage()) { told = 0; settle(); } } // наступил новый день — лагерь на новом месте
      if (told < 99 && state === 'торгует' && !talk && (told += dt) > 25) { told = 99; if (hypot(me.x - S.x, me.z - S.z) > 30) toast(`Говорят, старый торговец сегодня ${S.where}`); }
      if (!q.body) return; if (state === 'уходит') stroll(dt, me); const g = q.body.group, far = hypot(me.x - at.x, me.z - at.z), on = state !== 'нет' && far < 75; g.visible = on; q.tag.visible = on && !talk && far < 9; if (!on) return;
      const e = eye || { x: me.x, y: me.y + .7, z: me.z }, to = wrap(atan2(e.x - at.x, e.z - at.z) - at.yaw), near = far < 9 && abs(to) < 1.7 && state === 'торгует'; g.position.set(at.x, at.y + (state === 'торгует' ? .01 : 0), at.z); g.rotation.y = at.yaw;
      q.tag.position.set(at.x, at.y + 1.72 * C.who.size, at.z); q.nod = max(0, q.nod - dt * 1.25); if (!q.nod && q.more) { q.more = false; q.nod = 1; } const bow = sin(q.nod * PI) ** 2, move = state === 'уходит' ? at.v : 0;
      q.body.detail(clamp(5 / max(1, hypot(e.x - at.x, e.z - at.z)), .4, 1)); q.body.animate({ speed: move / C.who.size, vy: 0, ground: true, turn: move ? at.turn : 0, sun: 1, floor: () => 0, step: move ? (x, z, front) => window.PRINTS.step(g, x, z, { front }) : null, lookX: near ? clamp(to, -.75, .75) : sin(t * .4) * .5, lookY: (near ? clamp((e.y - at.y - .8) / max(1, far), -.3, .3) : -.05) - .13 * bow }, dt);
    },
    // камера для разговора: торговец слева, справа окно с товарами
    view(_, cam) { const P = S.world, wide = cam.aspect > 1.2 ? .75 : 0, c = P(.5, 2.55), g = P(wide, 0), y = at.y + .95; cam.position.set(c[0], max(y + .25, world.ground(...c) + .5), c[1]); cam.lookAt(g[0], y - .12, g[1]); cam.fov = 46; cam.updateProjectionMatrix(); },
  };
};
