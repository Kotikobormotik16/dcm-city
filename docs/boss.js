// Клык: хозяин лаборатории и самый сильный пёс в игре. Как он двигается и кусает, написано в dog.js, а здесь — его приёмы, правила боя и разговор.
// ctx: A — план комнат, group, state и save — что уже сделано, close — стены рядом, doors, bots — робосторожи, talk — окно разговора, env() — связь с main.js
window.makeBoss = (T, scene, ctx) => {
  const { A, state, save, close, doors, bots, talk, env } = ctx, { sin, cos, min, max, abs, hypot, atan2, PI } = Math, clamp = (x, a, b) => min(b, max(a, x));
  /* числа, которые можно менять */
  const HEALTH = 420;           // здоровье: у обычного полицейского пса 120
  const BIG = 1.22;             // во сколько раз он больше других псов
  const SLAM = 16;              // урон от волны, когда Клык бьёт лапами о землю
  const WAVE = 8, FAR = 15;     // с какой скоростью бежит волна и как далеко
  const PAUSE = [8.5, 7, 5.5];  // сколько секунд между ударами о землю: в начале, в середине и в конце боя
  const START = [0, -49, 0], REST = [3.4, -52.6, .5]; // где он стоит до боя и где сидит потом

  let dog = null, bar = null, hero = null, mode = 'ждёт', t = 0, line = 0, slamWait = 6, phase = 0, lastX = 0, lastZ = 0, second = -1, loading = false, post = { x: 0, z: 0, yaw: 0 };
  const bubble = window.makeBubble(T, scene), helpers = bots.filter(b => b.extra), calm = () => state.boss || state.beat, seat = ([x, z, yaw]) => { post = { x: A.x + x, z: A.z + z, yaw }; };
  bubble.who = 'klyk';
  const within = (x, z, pad = 0) => abs(x - A.x) < 20 - pad && z - A.z < -17 - pad && z - A.z > -57 + pad;

  /* ---------- волна от удара: через неё надо перепрыгнуть или спрятаться за колонной ---------- */
  const ringG = new T.CylinderGeometry(1, 1, 1, 64, 1, true), flatG = new T.RingGeometry(.9, 1, 64).rotateX(-PI / 2), waves = Array.from({ length: 4 }, () => { const mat = new T.MeshBasicMaterial({ color: '#ff9a4a', transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending }), g = new T.Group(), a = new T.Mesh(ringG, mat), b = new T.Mesh(flatG, mat); b.position.y = .03; g.add(a, b); g.visible = false; g.userData.skip = true; scene.add(g); return { g, a, mat, on: false, r: 0, x: 0, z: 0, hit: false }; });
  const wave = (x, z) => { const w = waves.find(w => !w.on); if (w) Object.assign(w, { on: true, r: .6, x, z, hit: false }); };
  const still = () => { for (const w of waves) { w.on = false; w.g.visible = false; } second = -1; };
  function moveWaves(dt, prey) {
    if (second > 0 && (second -= dt) <= 0 && dog) wave(dog.at.x, dog.at.z);
    for (const w of waves) {
      if (!w.on) continue; w.r += WAVE * dt; const k = 1 - w.r / FAR; w.on = w.g.visible = k > 0; if (!w.on) continue;
      w.g.position.set(w.x, A.y, w.z); w.g.scale.set(w.r, 1, w.r); w.a.scale.y = .34 * Math.sqrt(k); w.a.position.y = .17 * Math.sqrt(k); w.mat.opacity = .85 * k;
      const dx = prey.x - w.x, dz = prey.z - w.z, l = hypot(dx, dz) || 1; if (w.hit || abs(l - w.r) > .5) continue; w.hit = true;
      if (prey.ko || env().me.y - A.y > .3 || !env().see({ x: w.x, y: A.y - .5, z: w.z }, prey)) continue; prey.hurt(Math.round(SLAM * (.55 + .45 * k)), dx / l, dz / l, 8);
    }
  }

  // что Клык спрашивает у города (смотри dog.js). Здесь вместо города — его логово
  const rules = {
    lie: 1e9, sun: .25, big: BIG, get quiet() { return mode !== 'бой'; }, get speed() { return phase === 2 ? 1.3 : 1.08; }, get rage() { return phase === 2 ? 1.35 : 1; },
    get known() { return mode === 'бой' && !!hero && !hero.ko && !hero.hidden && within(hero.x, hero.z); }, get wanted() { return mode === 'бой' && !!hero && hero.hidden && !hero.ko; },
    tough: self => self.state === 'бьёт' || self.state === 'рычит', turn: () => true, post: () => post, beat: () => [post.x, post.z], way: () => null, tilt: () => 0, dry: () => true, floor: () => A.y,
    struck() { if (mode === 'ждёт' || mode === 'говорит') fight(); },
    slam: (self, dist) => slamWait <= 0 && dist < 12, slammed(at) { wave(at.x + sin(at.yaw) * .6, at.z + cos(at.yaw) * .6); if (phase === 2) second = .75; slamWait = PAUSE[phase]; env().shake(1.6); env().dust(at.x + sin(at.yaw) * .7, A.y, at.z + cos(at.yaw) * .7, 10, 2, '#8d8478'); },
    step(at, circles) {
      for (const b of close(at.x, at.z)) { if (b.y1 <= A.y + .3 || b.y0 >= A.y + 1) continue; for (const [x, z, r] of circles()) { let dx, dz, l, k; if (b.r) { dx = x - b.cx; dz = z - b.cz; l = hypot(dx, dz) || 1e-6; k = b.r + r - l; } else { dx = x - clamp(x, b.x0, b.x1); dz = z - clamp(z, b.z0, b.z1); l = hypot(dx, dz); if (l < 1e-6) { dx = A.x - x; dz = A.z - 37 - z; l = hypot(dx, dz) || 1; k = .12; } else k = r - l; } if (k > 0) { at.x += dx / l * k; at.z += dz / l * k; } } }
      at.x = clamp(at.x, A.x - 19, A.x + 19); at.z = clamp(at.z, A.z - 56, A.z - 18); return A.y;
    },
  };
  async function load(SUN) { // лепит помощник, пока игрок идёт по лаборатории
    if (loading) return; loading = true; const helper = window.makeHelper(T, SUN), look = window.DOG.clean(window.DOG.saved.find(q => q.name === 'Клык').look), body = await helper.build('dog', look, .6); helper.stop(); body.group.scale.setScalar(BIG);
    dog = window.makePolice(T, SUN, scene, { town: rules, body, look, health: HEALTH }); dog.still = false; dog.voice = 'klyk'; bar = window.makeHealthBar(T, 'Клык'); home();
  }
  function home() { // стоит на своём месте и ждёт
    still(); bubble.stop(); mode = calm() ? 'мир' : 'ждёт'; phase = 0; line = 0; slamWait = 5; const p = calm() ? REST : START; seat(p); dog.place(A.x + p[0], A.z + p[1], p[2]); for (const b of helpers) b.sleep();
  }
  function fight() { mode = 'бой'; t = 0; slamWait = 4; bubble.stop(); }
  const say = (text, time = 2.4) => bubble.say(text, time, true);

  const STORY = {
    start: { who: 'Клык', p: 'Хватит, хватит… Сдаюсь. Давно меня так не валяли. Вы за ним пришли?', a: [['За кем?', 'who'], ['Мы читали дневник. Где котёнок?', 'who']] },
    who: { p: 'Там, за стеной. Нашёл его зимой у мельницы: замёрзший, размером с варежку. Ну и… оставил у себя.', a: [['И ставил на нём опыты?!', 'test']] },
    test: { p: 'Ещё какие! Сорок рецептов тёплого молока. От тридцать девятого он чихал. Хотел вырастить грозного пса, а он мурчит!', a: [['Ему нужен дом, а не подвал', 'home']] },
    home: { p: 'Знаю… Забирайте. Дверь за моей лежанкой открыта. И молоко ему давайте тёплое, слышите? Тёплое!', a: [['Обещаем!', 'end']] },
  };
  // Клык провожает: без него круг на полу — просто рисунок
  const BYE = {
    start: { who: 'Клык', p: 'Стойте! Куда это вы пешком? Через мороз и роботов, с таким маленьким? Ну уж нет!', a: [['А как тогда?', 'pad']] },
    pad: { p: 'Вон там, возле ящиков, зелёный круг. Встаньте в него вместе и сразу окажетесь у себя дома. Я по нему молоко таскал.', a: [['Почему же он не горел?', 'off'], ['Спасибо, Клык!', 'last']] },
    off: { p: 'Так кнопка-то у меня! Мелкий все лапы об неё стёр, сбежать хотел. А я боялся: замёрзнет ведь один…', a: [['Теперь он будет не один', 'last']] },
    last: { p: 'Включаю. Ну, мелкий… молоко пей тёплое. И это… заходите в гости, что ли.', a: [['Обязательно!', 'end']] },
  };
  let bye = false; // идёт ли прощание
  function goodbye() { bye = true; talk(BYE, () => { bye = false; state.pad = true; save(); env().shake(.5); env().toast('Зелёный круг загорелся! Встань в него вместе с котёнком'); }); }
  return {
    load, goodbye, get dog() { return dog; }, get mode() { return mode; }, get phase() { return phase; }, get waves() { return waves; }, get bubble() { return bubble; }, HEALTH,
    get mob() { return dog && mode !== 'мир' && mode !== 'сдался' ? [dog] : []; },
    near(x, z) {
      if (!state.gate && hypot(x, z + 16.8) < 1.9) return { text: 'Железные ворота: постучать', act() { if (!dog) return env().toast('За воротами кто-то просыпается… Подожди чуть-чуть'); state.gate = true; save(); env().shake(.8); env().toast('«КТО ТАМ СТУЧИТ?!» Ворота открываются…'); } };
      if (!dog || hypot(x - dog.at.x + A.x, z - dog.at.z + A.z) > 2.3) return null;
      if (mode === 'сдался' || (mode === 'мир' && !state.boss)) return { text: 'Клык: поговорить', act: () => talk(STORY, () => { state.boss = true; save(); env().loot(50, dog); seat(REST); if (!dog.alive) dog.place(dog.at.x, dog.at.z, dog.at.yaw); mode = 'мир'; env().shake(.5); }) };
      if (mode === 'мир') return { text: 'Клык: поговорить', act: () => say(state.kitten ? 'Как там мелкий? Молоко тёплое?' : 'Чего стоите? Он там один сидит, за стеной!', 3) };
      return null;
    },
    update(dt, prey, camera) {
      doors.arena.open = !!state.gate && (mode === 'ждёт' || mode === 'мир' || mode === 'сдался'); doors.secret.open = !!state.boss; if (!dog) return; hero = prey; t += dt;
      const z = prey.z - A.z, inside = within(prey.x, prey.z, 0); dog.rank = 0;
      if (bye) { post = { x: dog.at.x, z: dog.at.z, yaw: atan2(prey.x - dog.at.x, prey.z - dog.at.z) }; env().face(dog.at.x, dog.at.z, 1 - Math.exp(-4 * dt)); } else if (mode === 'мир' && post.x === dog.at.x) seat(REST);
      if (mode === 'ждёт' && inside && z < -21 && !prey.ko && !prey.hidden) { mode = 'говорит'; t = 0; line = 0; }
      if (mode === 'говорит') { if (line === 0) { line = 1; say('Коты?! В МОЕЙ лаборатории?!', 2.2); } else if (line === 1 && t > 2.3) { line = 2; say('Сейчас узнаете, кто тут главный!', 2); } else if (t > 4.3) fight(); }
      if (mode === 'бой') {
        slamWait -= dt; const part = dog.hp / dog.full;
        if (phase === 0 && part <= .66) { phase = 1; say('Роботы, ко мне!'); for (const b of helpers) b.wake(); }
        if (phase === 1 && part <= .33) { phase = 2; say('Ну всё! Вы меня разозлили!'); slamWait = min(slamWait, 1); }
        if (dog.state === 'лежит') { mode = 'сдался'; t = 0; state.beat = true; save(); still(); env().shake(1.8); for (const b of helpers) b.off(true); }
      }
      if (mode === 'сдался' && t > 1.4 && t - dt <= 1.4) say('Ох… Ладно. Ваша взяла…', 3);
      if (!inside && (mode === 'бой' || mode === 'говорит')) home(); // герой упал без сил и очнулся у лестницы: Клык отдыхает и ждёт снова
      if (!prey.hidden) { lastX = prey.x; lastZ = prey.z; } dog.update(dt, { ...prey, x: lastX, z: lastZ }, camera); moveWaves(dt, prey);
      bar.update(max(0, dog.hp), dog.full, dog.top, camera, mode === 'бой', dt, dog.warn || dog.state === 'бьёт' ? 'warn' : dog.seek ? 'seek' : '');
      bubble.front(true); bubble.update(dt, dog.top.x, dog.top.y + (mode === 'бой' ? .7 : .2), dog.top.z, camera.position.distanceTo(dog.top));
    },
    // кот ушёл из лаборатории: Клыка не рисуем
    hide(camera) { if (!dog) return; if (mode === 'бой' || mode === 'говорит') home(); still(); bubble.stop(); dog.body.group.visible = false; bar.update(0, 1, dog.top, camera, false, 1); },
  };
};
