// Лаборатория Клыка: рычаг и люк в мельнице, спуск, свет, двери и записки. Сами комнаты строит lab.js.
// me — кот, move(x, y, z, yaw) — перенести кота, squad() — собран ли весь отряд, toast — короткая надпись
window.makeLab = (T, scene, { K, lamps, LG, sun, hemi }) => {
  const { sin, cos, min, max, abs, hypot, floor, PI } = Math, A = window.LAB, KEY = 'dcm-lab', near = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
  let state = { open: false, power: false }; try { state = { ...state, ...JSON.parse(localStorage.getItem(KEY)) }; } catch {}
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch {} };
  const outside = scene.children.filter(o => !o.isLight); let seen = null; // всё, что есть на острове: под землёй это рисовать не нужно
  const group = new T.Group(); group.userData.solid = true; group.visible = false; scene.add(group);
  let built = null, inside = false, trip = null, time = 0, room = null, dim = 1, blink = 20, env = { move() {}, squad: () => true, toast() {} }; const doors = {}, fade = document.querySelector('#fade'), page = document.querySelector('#note');

  /* ---------- мельница: рычаг за мешками и люк в полу ---------- */
  const mill = K.rooms.find(r => r.kind === 'mill'), HX = .32, HZ = .38, FY = mill.S.y + mill.y, hatch = new T.Group(), lid = new T.Group(), stick = new T.Group(), part = (to, f, [x, y, z]) => { for (const m of K.capture(.9, f).meshes) { m.geometry.translate(-x, -y, -z); to.add(m); } to.position.set(x, y, z); };
  {
    const S = K.site(mill.S.x, mill.S.z, mill.S.turn, FY), at = (x, y, z) => { const [a, b] = S.world(x, z); return [a, FY + y, b]; }, { box, cyl } = K;
    const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); // нарисованная глубина: лесенка уходит вниз, в зелёную темноту
    g.fillStyle = '#020403'; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 9; i++) { const k = .84 ** i, w = 150 * k, y = 22 + 190 * (1 - k) / (1 - .84 ** 9) * .9, v = 96 * k ** 1.6; g.fillStyle = `rgb(${v * .8},${v * .68},${v * .5})`; g.fillRect(128 - w / 2, y, w, 13 * k); for (const s of [-1, 1]) { g.beginPath(); const n = 150 * .84 ** (i + 1), y2 = 22 + 190 * (1 - .84 ** (i + 1)) / (1 - .84 ** 9) * .9; g.moveTo(128 + s * w / 2, y); g.lineTo(128 + s * (w / 2 - 11 * k), y); g.lineTo(128 + s * (n / 2 - 9 * k), y2); g.lineTo(128 + s * n / 2, y2); g.fill(); } }
    const q = g.createRadialGradient(128, 205, 4, 128, 205, 110); q.addColorStop(0, 'rgba(70,220,130,.5)'); q.addColorStop(1, 'rgba(70,220,130,0)'); g.fillStyle = q; g.fillRect(0, 0, 256, 256); const map = new T.CanvasTexture(c); map.colorSpace = T.SRGBColorSpace;
    const hole = new T.Mesh(new T.PlaneGeometry(.78, .78).rotateX(-PI / 2), new T.MeshBasicMaterial({ map, name: 'glow' })); hole.position.set(...at(HX, .014, HZ)); hatch.add(hole);
    part(lid, () => { const L = K.site(...S.world(HX, HZ), mill.S.turn, FY); for (let i = 0; i < 4; i++) L.box('wood', i % 2 ? '#6c5843' : '#75604a', -.287 + i * .191, .016, 0, .18, .024, .76); for (const z of [-.25, .25]) L.box('wood', '#5a4937', 0, .04, z, .74, .018, .09); L.put('steel', K.ring(.05, .011, 14, 6), '#4b5150', [.2, .05, .1], { r: [PI / 2, 0, 0], ao: false }); }, at(HX, .02, HZ - .38));
    part(stick, () => S.put('steel', cyl(.018, .022, .36, 8), '#565d5b', [1.42, 1.1, -.95], { ao: false }).put('plain', K.ball(.042, 12), '#8f2f26', [1.42, 1.29, -.95], { ao: false }), at(1.42, .93, -.95));
    const base = new T.Group(); part(base, () => S.box('steel', '#3f4644', 1.5, .78, -.95, .08, .3, .2).put('steel', cyl(.05, .05, .12, 12), '#565d5b', [1.43, .93, -.95], { r: [0, 0, PI / 2], ao: false }), at(1.5, .9, -.95)); hatch.add(base);
    hatch.add(lid, stick); scene.add(hatch); outside.push(hatch); hatch.visible = false;
  }
  const LEVER = mill.S.world(1.42, -.95), HOLE = mill.S.world(HX, HZ); let pull = state.open ? 1 : 0, swing = pull, jerk = 0;

  /* ---------- сетка: какие стены рядом ---------- */
  const G = 4, grid = new Map(), id = (i, j) => i * 1000 + j, cell = v => floor(v / G), none = [];
  const put = b => { for (let i = cell(b.x0 - .6); i <= cell(b.x1 + .6); i++) for (let j = cell(b.z0 - .6); j <= cell(b.z1 + .6); j++) { const k = id(i, j); grid.has(k) || grid.set(k, []); grid.get(k).push(b); } };
  const close = (x, z) => grid.get(id(cell(x), cell(z))) || none;
  const along = (x0, z0, x1, z1) => { const out = new Set(); for (let i = cell(min(x0, x1)); i <= cell(max(x0, x1)); i++) for (let j = cell(min(z0, z1)); j <= cell(max(z0, z1)); j++) for (const b of grid.get(id(i, j)) || none) out.add(b); return out; };

  /* ---------- стройка: один раз, пока экран чёрный ---------- */
  // режем большие куски на комнаты, чтобы видеокарта не рисовала то, что не попало в камеру
  function slice(m) {
    const P = m.geometry.attributes.position.array, I = m.geometry.index.array, parts = new Map();
    for (let t = 0; t < I.length; t += 3) { const x = (P[I[t] * 3] + P[I[t + 1] * 3] + P[I[t + 2] * 3]) / 3, z = (P[I[t] * 3 + 2] + P[I[t + 1] * 3 + 2] + P[I[t + 2] * 3 + 2]) / 3, k = id(floor(x / 14), floor(z / 14)); parts.has(k) || parts.set(k, []); parts.get(k).push(I[t], I[t + 1], I[t + 2]); }
    for (const list of parts.values()) {
      const g = new T.BufferGeometry(), b = new T.Box3(), v = new T.Vector3(); for (const n in m.geometry.attributes) g.setAttribute(n, m.geometry.attributes[n]); g.setIndex(list); for (const i of list) b.expandByPoint(v.fromArray(P, i * 3)); g.boundingBox = b; g.boundingSphere = b.getBoundingSphere(new T.Sphere());
      const o = new T.Mesh(g, m.material); o.castShadow = false; o.receiveShadow = false; group.add(o); // солнца под землёй нет, поэтому и теней от него нет
    }
  }
  const NEXT = { entry: ['hall0'], hall0: ['entry', 'hub'], hub: ['hall0', 'hallW', 'laser', 'hallN'], hallW: ['hub', 'wires'], wires: ['hallW', 'store'], store: ['wires', 'closet'], closet: ['store'], laser: ['hub', 'archive'], archive: ['laser', 'freezer'], freezer: ['archive'], hallN: ['hub', 'arena'], arena: ['hallN', 'secret'], secret: ['arena'] };
  const many = (g, mat, n) => { const m = new T.InstancedMesh(g, mat, n); m.userData.skip = true; m.frustumCulled = false; group.add(m); return m; }, M = new T.Matrix4(), C = new T.Color();
  function build() {
    if (built) return; K.MATS.ice ??= new T.MeshLambertMaterial({ vertexColors: true, emissive: '#16303c', name: 'ice' });
    let L = null; const got = K.capture(1, () => { L = window.buildLab(T, K, state); }); got.meshes.forEach(slice); got.boxes.forEach(put); built = L;
    for (const s of L.lamps) { s.room = A.room(s.x, s.z); s.k = 0; s.tone = new T.Color(s.color); s.on = () => s.k; lamps.add(s); }
    const seats = L.lamps.filter(s => s.seat); L.seats = seats; L.glow = many(new T.BoxGeometry(1, 1, 1), new T.MeshBasicMaterial(), seats.length); seats.forEach((s, i) => { const [x, y, z, w, d] = s.seat; L.glow.setMatrixAt(i, M.makeScale(w, .03, d).setPosition(A.x + x, A.y + y, A.z + z)); });
    const leds = L.spots.leds; L.led = many(new T.BoxGeometry(.045, .045, .02), new T.MeshBasicMaterial(), leds.length); leds.forEach((q, i) => L.led.setMatrixAt(i, M.makeTranslation(A.x + q[0], A.y + q[1], A.z + q[2])));
    // вода в колбах и пузырьки
    const tanks = L.spots.tanks, soup = many(new T.CylinderGeometry(.96, .96, 1, 24), new T.MeshBasicMaterial({ transparent: true, opacity: .34, depthWrite: false }), tanks.length); tanks.forEach(([x, z, r, c], i) => { soup.setMatrixAt(i, M.makeScale(r, 1.86, r).setPosition(A.x + x, A.y + 1.33, A.z + z)); soup.setColorAt(i, C.set(c).multiplyScalar(1.15)); });
    L.bubbles = many(new T.SphereGeometry(1, 8, 6), new T.MeshBasicMaterial({ transparent: true, opacity: .5, depthWrite: false }), tanks.length * 9); tanks.forEach(([, , , c], i) => { for (let k = 0; k < 9; k++) L.bubbles.setColorAt(i * 9 + k, C.set(c).lerp(new T.Color('#ffffff'), .4)); });
    // следы огромных когтей на стенах
    const cv = document.createElement('canvas'); cv.width = 256; cv.height = 256; const g = cv.getContext('2d'); g.lineCap = 'round'; for (let i = 0; i < 4; i++) { const x = 46 + i * 50; for (const [w, col, o] of [[17, 'rgba(190,196,190,.55)', 3], [13, 'rgba(8,8,8,.92)', 0]]) { g.fillStyle = col; g.beginPath(); g.moveTo(x + 22 + o, 14 + i * 7); g.quadraticCurveTo(x + w + o, 128, x - 22 + o, 238 - i * 9); g.quadraticCurveTo(x - w * .2 + o, 128, x + 22 + o, 14 + i * 7); g.fill(); } }
    const map = new T.CanvasTexture(cv); map.colorSpace = T.SRGBColorSpace; const scar = new T.MeshLambertMaterial({ map, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }); for (const [x, y, z, n] of L.spots.claws) { const m = new T.Mesh(new T.PlaneGeometry(1.5, 1.5), scar); m.position.set(A.x + x + n[0] * .012, A.y + y, A.z + z + n[1] * .012); m.rotation.y = Math.atan2(n[0], n[1]); m.userData.skip = true; group.add(m); }
    // пылинки в воздухе
    const P = new Float32Array(150 * 3); for (let i = 0; i < P.length; i++) P[i] = Math.random(); const dustG = new T.BufferGeometry(); dustG.setAttribute('position', new T.BufferAttribute(P.slice(), 3)); L.seed = P; L.dust = new T.Points(dustG, new T.PointsMaterial({ color: '#b8c8bc', size: .018, transparent: true, opacity: .5, depthWrite: false })); L.dust.frustumCulled = false; L.dust.userData.skip = true; group.add(L.dust);
    for (const [name, x, z, w, h, side] of A.DOORS) door(name, x, z, w, h, side); notes(); quest.build(); quest.friends();
  }
  // железная дверь: уезжает вверх. Её коробка — та же стена, только двигается
  function door(name, x, z, w, h, side) {
    const g = new T.Group(), flip = side === 'z', got = K.capture(1, () => {
      const S = K.site(A.x + x, A.z + z, flip ? 1 : 0, A.y), { box } = K; S.put('labwall', box(w + .1, h + .04, .12), '#7b8480', [0, h / 2, 0], { ao: false }); for (const s of [-1, 1]) { S.put('steel', box(w + .1, .1, .03), '#3f4644', [0, h * .5, s * .07], { ao: false }).put('steel', box(w + .1, .1, .03), '#3f4644', [0, .07, s * .07], { ao: false }).put('steel', box(w + .1, .1, .03), '#3f4644', [0, h - .07, s * .07], { ao: false }); const n = floor(w / .3); for (let i = 0; i < n; i++) S.put('plain', box(w / n * .52, .13, .02), '#a8842c', [-w / 2 + (i + .5) * w / n, h * .5 - .16, s * .066], { r: [0, 0, .5], ao: false }); }
      S.solid(0, 0, 0, w + .1, h, .14);
    }); for (const m of got.meshes) { m.castShadow = m.receiveShadow = false; g.add(m); } group.add(g); const b = got.boxes[0]; put(b);
    const bulbs = [-1, 1].map(s => { const m = new T.Mesh(new T.SphereGeometry(.07, 10, 8), new T.MeshBasicMaterial()); m.position.set(A.x + x + (flip ? s * .3 : 0), A.y + h + .3, A.z + z + (flip ? 0 : s * .3)); m.userData.skip = true; group.add(m); return m; });
    doors[name] = { name, x: A.x + x, z: A.z + z, g, b, h, k: 0, y0: b.y0, bulbs, open: false };
  }

  /* ---------- записки ---------- */
  const papers = [
    { at: [-3.35, 1.02, 24.6], r: [0, 1.3], who: 'Табличка', text: 'Посторонним вход воспрещён! А если уж спустились — вытирайте лапы. Клык' },
    { at: [-4.4, .83, -7.75], r: [-PI / 2, .3], who: 'Записка Клыка', text: 'Дверь направо работает от тока. Щитовая — налево. И хватит точить когти о стены! Это мои стены, и точить о них когти могу только я.' },
    { at: [-16.6, 1.03, 9.98], r: [-PI / 2, -.2], who: 'Опись склада', text: 'Сосиски: 40 штук. Вторник: 39 штук. Среда: 12 штук. Четверг: 0 штук. Кто это сделал?! P. S. Кажется, это был я.' },
    { at: [-2.35, 1.2, -8.97], r: [0, 0], who: 'Записка на двери', text: 'Код от логова я разделил на четыре цифры и спрятал в разных комнатах, чтобы никто не нашёл. Теперь и сам не найду.' },
    { at: [31.2, 1.25, -7.97], r: [0, 0], who: 'Табличка', text: 'Морозильник. Без тёплой шубы не входить! Вентиль в самом конце.' },
    { at: [-22, .272, 27.2], r: [-PI / 2, .25], who: 'Чей-то дневник', text: 'Он маленький, чёрный, с белыми носочками. Клык говорит, что это секретный опыт. А сам каждый вечер носит ему тёплое молоко.' },
  ]; let reading = null;
  function notes() {
    const cv = document.createElement('canvas'); cv.width = 96; cv.height = 128; const g = cv.getContext('2d'); g.fillStyle = '#d9d0b4'; g.fillRect(0, 0, 96, 128); g.fillStyle = '#4a4436'; for (let i = 0; i < 8; i++) g.fillRect(12, 18 + i * 12, 40 + (i * 37) % 34, 3); g.beginPath(); g.arc(70, 110, 7, 0, 7); g.fill(); for (let i = 0; i < 4; i++) { g.beginPath(); g.arc(61 + i * 6, 98 - (i % 3 ? 3 : 0), 3, 0, 7); g.fill(); } const map = new T.CanvasTexture(cv); map.colorSpace = T.SRGBColorSpace;
    const mat = new T.MeshLambertMaterial({ map, side: T.DoubleSide, emissive: '#2a271f' }), geo = new T.PlaneGeometry(.27, .36); for (const q of papers) { const m = new T.Mesh(geo, mat); m.position.set(A.x + q.at[0], A.y + q.at[1], A.z + q.at[2]); m.rotation.set(q.r[0], q.r[0] ? 0 : q.r[1], q.r[0] ? q.r[1] : 0, 'YXZ'); m.userData.skip = true; group.add(m); }
  }
  const read = q => { reading = q; page.hidden = !q; if (q) { page.querySelector('h2').textContent = q.who; page.querySelector('p').textContent = q.text; } };

  /* ---------- вниз и вверх ---------- */
  const quest = window.makeLabQuest(T, scene, { travel: go => travel(go), leave: () => leave(), A, K, group, state, save, put, close, doors, env: () => env });
  const travel = go => { if (!trip) trip = { t: 0, go, wait: 0 }; };
  function enter() { build(); seen ??= outside.map(o => o.visible); for (const o of outside) o.visible = false; group.visible = inside = true; room = 'entry'; blink = 25; document.body.classList.add('under'); env.move(A.x, A.y, A.z + 27.6, PI); }
  function leave() { if (!inside) return; read(null); outside.forEach((o, i) => { o.visible = seen[i]; }); seen = null; group.visible = inside = false; for (const s of built.lamps) s.k = 0; document.body.classList.remove('under'); }
  const exit = () => { leave(); env.move(HOLE[0], FY, HOLE[1], mill.S.turn * PI / 2); };

  const say = text => () => env.toast(text);
  return {
    state, save, doors, close, along, group, enter, leave, exit, get inside() { return inside; }, get room() { return room; }, get built() { return built; }, get trip() { return trip; }, get reading() { return reading; }, get env() { return env; }, set env(e) { env = e; }, build,
    place: (x, z) => A.ROOMS[A.room(x, z)]?.name || 'Подземелье',
    // что можно сделать рядом с котом: { text, act }
    near(me) {
      if (trip) return null; const l = (x, z) => hypot(me.x - x, me.z - z);
      if (!inside) {
        const pet = quest.kitten?.near(me); if (pet) return pet; if (abs(me.y - FY) > .9 || l(mill.S.x, mill.S.z) > 2) return null;
        if (state.open && swing > .8 && l(...HOLE) < .75) return { text: 'Люк: спуститься', act: () => travel(enter) };
        if (!state.open && l(...LEVER) < 1.25) return { text: 'Рычаг за мешками: потянуть', act: () => { jerk = 1; if (!env.squad()) return env.toast('Рычаг тугой, не сдвинуть. Тут нужен весь отряд!'); state.open = true; save(); } };
        return null;
      }
      const todo = quest.near(me.x - A.x, me.z - A.z); if (todo && !reading) return todo;
      if (reading) return { text: 'Записка: закрыть', act: () => read(null) };
      const x = me.x - A.x, z = me.z - A.z; if (hypot(x, z - 29.2) < 1.5) return { text: 'Лестница: подняться', act: () => travel(exit) };
      const q = papers.find(q => hypot(x - q.at[0], z - q.at[2]) < 1.35); if (q) return { text: q.who + ': прочитать', act: () => read(q) };
      const D = Object.values(doors).find(d => !d.open && l(d.x, d.z) < 1.5); if (D?.name === 'east') return { text: 'Дверь: открыть', act: say('Дверь не открывается: нет тока') }; if (D?.name === 'code') return { text: 'Кодовая дверь: открыть', act: say('Нужен код из четырёх цифр. Замок справа') }; if (D?.name === 'arena') return { text: 'Железные ворота: открыть', act: say('Закрыты! Клык не даст уйти просто так') }; if (D?.name === 'secret') return { text: 'Стена: послушать', act: say('За стеной кто-то тихонько мурчит…') };
      return null;
    },
    quest, get game() { return quest.game; }, key: quest.key, get mob() { return inside ? quest.mob : none; }, boom(...p) { if (inside) quest.boom(...p); }, chill: (x, z) => inside ? quest.chill(x, z) : 0,
    battle(dt, prey, camera) {
      if (inside) return quest.battle(dt, time, prey, camera); if (built) quest.hush(camera);
      if (state.kitten && env.rooms) { const S = env.rooms.rooms.find(r => r.kind === 'own').S; if (hypot(S.x - env.me.x, S.z - env.me.z) < 60) quest.pet(); const h = env.hour(); quest.kitten?.update(dt, env.me, false, h >= 21.5 || h < 6.5, camera); } // котёнок живёт дома
    },
    // вернёт true, если кот под землёй: тогда остров обновлять не нужно
    update(dt, now, me) {
      time = now;
      if (trip) { trip.t += dt; if (!trip.done) { fade.style.opacity = min(1, trip.t / .35); if (trip.t > .42) { trip.done = true; trip.go(); trip.t = 0; } } else { fade.style.opacity = max(0, 1 - (trip.t - .3) / .5); if (trip.t > .85) { trip = null; fade.style.opacity = 0; } } }
      if (!inside) {
        hatch.visible = abs(me.x - mill.S.x) < 16 && abs(me.z - mill.S.z) < 16; if (!hatch.visible) return false; pull = near(pull, state.open ? 1 : 0, 7, dt); jerk = near(jerk, 0, 6, dt); swing = near(swing, pull > .7 ? 1 : 0, 3, dt);
        stick.rotation.set(-.5 + 1.1 * pull + .35 * jerk * (1 - pull) * sin(time * 30), 0, 0); lid.rotation.x = -1.75 * swing; return false;
      }
      room = A.room(me.x, me.z) || room; if (reading && hypot(me.x - A.x - reading.at[0], me.z - A.z - reading.at[2]) > 2) read(null);
      // иногда свет во всей лаборатории на миг гаснет
      if ((blink -= dt) < 0) blink = 24 + Math.random() * 22; dim = near(dim, blink < .7 && sin(blink * 26) > -.55 ? .06 : 1, 30, dt);
      const L = built, next = NEXT[room] || none; for (const s of L.lamps) { const n = sin(time * 13 + s.seed) * sin(time * 7.1 + s.seed * 2) + sin(time * 2.3 + s.seed), flick = s.broken ? n > .9 ? .1 : n > .6 ? .55 : 1 : 1, on = (s.wait && !state.power) ? .26 * dim : /* без тока лампы еле тлеют */ (s.red ? .55 + .45 * sin(time * 2.6) : flick) * dim; s.lit = on; s.k = near(s.k, s.room === room ? on : next.includes(s.room) ? on * .7 : 0, 14, dt); }
      L.seats.forEach((s, i) => L.glow.setColorAt(i, C.copy(s.tone).multiplyScalar(.07 + 1.5 * s.lit))); L.glow.instanceColor.needsUpdate = true;
      L.spots.leds.forEach((q, i) => L.led.setColorAt(i, C.set(q[3]).multiplyScalar(sin(time * (1.5 + i % 7 * .6) + i * 1.9) > -.1 ? 1.3 : .08))); L.led.instanceColor.needsUpdate = true;
      L.spots.tanks.forEach(([x, z, r], i) => { for (let k = 0; k < 9; k++) { const f = (time * (.11 + k % 4 * .035) + k * .37 + i * .21) % 1, a = k * 2.4 + i; L.bubbles.setMatrixAt(i * 9 + k, M.makeScale(1, 1, 1).multiplyScalar(.012 + .018 * ((k * 7 % 5) / 5)).setPosition(A.x + x + sin(a + f * 3) * r * .6, A.y + .45 + f * 1.75, A.z + z + cos(a + f * 2) * r * .6)); } }); L.bubbles.instanceMatrix.needsUpdate = true;
      const P = L.dust.geometry.attributes.position, W = 9, wrap = (v, c) => c - W / 2 + (((v - c) % W) + W) % W; for (let i = 0; i < P.count; i++) P.setXYZ(i, wrap(L.seed[i * 3] * W + time * .07 + sin(time * .3 + i) * .2, me.x), A.y + L.seed[i * 3 + 1] * 3 + sin(time * .4 + i * 2) * .15, wrap(L.seed[i * 3 + 2] * W + sin(time * .23 + i * 3) * .3, me.z)); P.needsUpdate = true;
      quest.update(dt, time); for (const k in doors) { const d = doors[k]; d.k = near(d.k, d.open ? 1 : 0, d.open ? 2.6 : 6, dt); d.g.position.y = d.k * (d.h - .06); d.b.y0 = d.y0 + d.k * (d.h - .06); for (const m of d.bulbs) m.material.color.set(d.open ? '#3dff88' : k === 'east' && !state.power ? '#3a1410' : '#ff3a2a').multiplyScalar(d.open ? 1 : .75 + .25 * sin(time * 4)); }
      // свет: солнца нет, только лампы и слабый отсвет
      const k = (state.power ? 1 : .62) * (.55 + .45 * dim); hemi.color.set('#8fa8a4'); hemi.groundColor.set('#4a4640'); big = room === 'arena' ? 1.7 : 1; /* логово огромное, поэтому отсвета там больше */ hemi.intensity = 2.3 * k * big; sun.intensity = 0; scene.environmentIntensity = .1; LG.night.value = 0; LG.sun.value.setScalar(0); LG.sky.value.set('#8fa8a4').multiplyScalar(1.35 * k * big);
      scene.fog.color.set('#0d1513'); scene.fog.near = 7; scene.fog.far = state.power ? 46 : 34; return true;
    },
  };
};
