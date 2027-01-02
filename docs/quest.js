// Квесты и отряд. Сначала играть можно только первым героем, остальные присоединяются в квестах.
// Пурга живёт в пещере на горе: поговори с ней, и она пойдёт с тобой.
// Алекс попал в беду в тёмном закоулке: прогони псов, поговори с ним, и он тоже пойдёт с тобой.
// Коготь — капитан пиратского корабля: принеси ему рыбу, и он вступит в отряд.
// Подсказок в игре нет: ни меток на карте, ни списка квестов. Игрок находит их сам.

/* ---------- кто уже в отряде ---------- */
window.makeStory = () => {
  const KEY = 'dcm-squad', q = new URLSearchParams(location.search);
  // Отряд надо собирать везде: и на сайте, и на нашем компьютере. А ?all открывает всех героев сразу, это нужно только нам для проверок и на сайте не работает
  const on = !(location.protocol === 'file:' && q.has('all')), READY = ['felix', 'purga', 'alex', 'kogot']; // READY — чьи квесты уже готовы
  let squad = []; try { const s = JSON.parse(SAVE.getItem(KEY)); if (Array.isArray(s)) squad = s.filter(k => READY.includes(k)); } catch {}
  return {
    on, has: look => !on || look === 'felix' || squad.includes(look), needed: look => !on || READY.includes(look), // needed — нужно ли вообще лепить этого героя
    join(look) { if (!squad.includes(look)) squad.push(look); try { SAVE.setItem(KEY, JSON.stringify(squad)); } catch {} },
    // кнопка только для нас: сыграть с самого начала, как новый игрок
    again() { try { SAVE.removeItem(KEY); SAVE.removeItem('dcm-kogot'); SAVE.removeItem('dcm-place'); } catch {} location.search = ''; },
  };
};

/* ---------- облачко с репликой над головой ---------- */
window.makeBubble = (T, scene) => {
  const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = 768; c.height = 256; const map = new T.CanvasTexture(c); map.colorSpace = T.SRGBColorSpace; map.anisotropy = 4;
  const s = new T.Sprite(new T.SpriteMaterial({ map, transparent: true, toneMapped: false, depthWrite: false, fog: false })); s.center.set(.5, 0); s.visible = false; s.renderOrder = 20; /* рисуем в самом конце, иначе море и стёкла закрасят текст */ scene.add(s); let left = 0, fresh = '', voice = '';
  return {
    who: '', get on() { return left > 0; }, // who — чьим голосом мяукать
    front(on) { s.material.depthTest = !on; }, // true — облачко поверх всего: его не закроют ни мачта, ни хвост героя
    say(text, time = 2.4, dog = false, mute = false) { // mute — только надпись, без мяуканья
      left = time; fresh = mute ? '' : text; voice = dog && !this.who ? 'dog' : this.who || 'folk'; g.clearRect(0, 0, 768, 256); g.font = '700 50px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
      const lines = ['']; for (const w of text.split(' ')) { const q = (lines.at(-1) + ' ' + w).trim(); if (g.measureText(q).width > 640) lines.push(w); else lines[lines.length - 1] = q; }
      const w = Math.max(...lines.map(l => g.measureText(l).width)) + 70, h = lines.length * 62 + 34, x = (768 - w) / 2, y = 222 - h; g.fillStyle = dog ? '#3a1712' : '#f6f1e4'; g.strokeStyle = dog ? '#f0a070' : '#22303c'; g.lineWidth = 7; g.lineJoin = 'round';
      g.beginPath(); g.roundRect(x, y, w, h, 34); g.stroke(); g.beginPath(); g.moveTo(360, 220); g.lineTo(384, 250); g.lineTo(408, 220); g.stroke(); g.fill(); g.beginPath(); g.roundRect(x, y, w, h, 34); g.fill();
      g.fillStyle = dog ? '#ffe3cf' : '#16202a'; lines.forEach((l, i) => g.fillText(l, 384, y + 17 + 31 + i * 62 + 3)); map.needsUpdate = true;
    },
    stop() { left = 0; fresh = ''; s.visible = false; },
    update(dt, x, y, z, far) { // far — сколько до камеры: вдалеке облачко крупнее, чтобы его можно было прочитать
      if (fresh) { window.SOUND.say(voice, fresh, { x, y, z }); fresh = ''; } left = Math.max(0, left - dt); s.visible = left > 0 && far < 30 && far > 1.2; if (s.visible) { const k = Math.min(2, Math.max(.3, far / 5.5)); s.position.set(x, y, z); s.scale.set(2.4 * k, .8 * k, 1); s.material.opacity = Math.min(1, left * 5); } },
  };
};

/* ---------- все квесты вместе: разговор, кнопки ответов и награда ---------- */
// env: world, town, story, heroes, hero() — кем сейчас играют, bag, purse, onJoin, SUN
// act(шаг) — что случится на этом шаге разговора, ответ 'bye' — уйти, не закончив квест
window.makeQuests = (T, scene, env) => {
  const { story, purse, heroes } = env, { hypot, abs } = Math, REWARD = 50, box = document.querySelector('#say');
  if (!story.on) return null; const list = [window.questPurga(T, scene, env), window.questAlex(T, scene, env), window.questKogot(T, scene, env)].filter(Boolean); if (!list.length) return null;
  let answer = ''; /* что ответил игрок */ let now = null, step = null, over = false, t = 0, talk = null;
  const put = () => {
    const q = talk[step], h = heroes[now.hero]; box.innerHTML = step === 'end'
      ? `<section class="won"><h2>${h.name} теперь в отряде!</h2><dl><dt><kbd>Колёсико</kbd></dt><dd>сменить героя</dd><dt><kbd>Правая кнопка мыши</kbd></dt><dd>${now.skill}</dd></dl><p>${now.fact} <span>${window.coinArt.ember()}+${REWARD} ${purse.word(REWARD)}</span></p><button type="button" data-to="">Вперёд!</button></section>`
      : `<section><h2>${q.who || h.name}</h2><p>${q.p}</p><div>${q.a.map(([text, to]) => `<button type="button" data-to="${to}">${text}</button>`).join('')}</div></section>`;
    box.querySelector('button').focus(); if (step !== 'end') window.SOUND.talk(q.who || h.name, q.p, heroes[env.hero()].look, answer); answer = '';
  };
  box.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.to === 'bye') return api.close(); /* разговор окончен, но квест ещё нет */ if (b.dataset.to) { answer = b.textContent; step = b.dataset.to; t = 0; now.act?.(step); if (step === 'end') { over = true; story.join(heroes[now.hero].look); purse.add(REWARD); env.onJoin(); } put(); } else api.close(); });
  const api = {
    list, get now() { return now; }, get YOU() { return now.YOU; }, get open() { return step !== null; }, get step() { return step; }, get over() { return over; },
    // с кем можно поговорить прямо сейчас
    near: me => list.find(q => !q.done && q.ready() && hypot(me.x - q.HIM.x, me.z - q.HIM.z) < 3 && abs(me.y - q.y) < 1.2),
    start(me) { now = api.near(me); talk = now.talk(heroes[env.hero()].name); step = 'start'; t = 0; over = false; },
    talk() { box.hidden = false; put(); },
    close: () => {}, // заменит main.js: закрыть окно и вернуться в игру
    hide() { step = null; box.hidden = true; box.innerHTML = ''; if (over) { now.done = true; now.end(); } },
    // не даём пройти сквозь того, кто ждёт
    push(me) { for (const q of list) { if (q.done || abs(me.y - q.y) > 1) continue; const dx = me.x - q.HIM.x, dz = me.z - q.HIM.z, l = hypot(dx, dz) || 1e-6; if (l < .62) { me.x = q.HIM.x + dx / l * .62; me.z = q.HIM.z + dz / l * .62; } } },
    get mob() { return list.flatMap(q => q.mob || []); },
    battle(dt, prey, camera) { for (const q of list) if (!q.done || q.busy) q.battle?.(dt, prey, camera); },
    update(dt, me) { t += dt; for (const q of list) if (!q.done || (q === now && step !== null)) q.update(dt, me, q === now && step !== null, t); },
    view(camera) { now.view(camera); },
  };
  return api;
};

/* ---------- Пурга: разговор у костра ---------- */
window.questPurga = (T, scene, { world, story, heroes }) => {
  const { sin, cos, min, max, hypot, atan2, PI } = Math, wrap = a => a - 2 * PI * Math.round(a / (2 * PI)), clamp = (x, a, b) => min(b, max(a, x)); if (story.has('purga') || !world.cave) return null;
  const F = world.cave.fire, body = heroes[1].cat, tag = window.nameTag({ name: 'Незнакомка' }); scene.add(tag); let life = 0;
  const HIM = { x: F.x - .95, z: F.z + 1.5, yaw: PI / 2 }, YOU = { x: F.x + .95, z: F.z + 1.5, yaw: -PI / 2 }; // места у костра: Пурга и герой сидят друг напротив друга
  return {
    hero: 1, who: 'Незнакомка', HIM, YOU, y: F.y, skill: 'ледяной щит', fact: 'Пурга не мёрзнет в горах.', ready: () => true,
    // Каждый шаг: что говорит Пурга (p) и что можно ответить (a). Ответ — [текст, на какой шаг перейти]. name — имя нашего героя
    talk: name => ({
      start: { who: 'Незнакомка', p: 'Стой! Кто тут?.. А, кот. Садись к огню, пока усы не замёрзли.', a: [[`Спасибо! Я ${name}. А ты кто?`, 'who'], ['Ты живёшь тут одна?', 'alone']] },
      who: { p: 'Пурга. Мороз мне не страшен: видишь, какая шерсть? А вот поговорить тут не с кем.', a: [['Пойдём со мной в город!', 'city']] },
      alone: { p: 'Одна. Меня зовут Пурга. Сюда редко кто доходит: все мёрзнут и бегут назад. А ты дошёл!', a: [['Пойдём со мной в город!', 'city']] },
      city: { p: 'В город? И что там хорошего?', a: [['Там рыбный магазин', 'fish'], ['Там погони и приключения', 'chase']] },
      fish: { p: 'Рыбный?! Что же ты сразу не сказал! Я сто лет ем одни сосульки.', a: [['Тогда идём!', 'yes']] },
      chase: { p: 'Погони? Наконец-то! А то я уже с сосульками разговариваю.', a: [['Тогда идём!', 'yes']] },
      yes: { p: 'Решено, я с тобой! Если нападут псы, закрою нас ледяным щитом. Пусть попробуют укусить!', a: [['Добро пожаловать в отряд!', 'end']] },
    }),
    end() { tag.visible = false; },
    update(dt, me, talk, t) {
      life += dt; const far = hypot(me.x - HIM.x, me.z - HIM.z), deep = far < 45 && Math.abs(me.y - F.y) < 14, g = body.group;
      g.visible = deep; if (deep) body.detail(talk ? 1 : clamp(4 / far, .1, 1)); tag.visible = deep && !talk && far < 9 && far > 2.2; tag.position.set(HIM.x + .25, F.y + 1.5, HIM.z); if (!deep) return;
      const to = wrap(atan2(me.x - HIM.x, me.z - HIM.z) - HIM.yaw), see = far < 9 && Math.abs(to) < 1.8, nod = talk ? sin(min(1, t * 1.6) * PI) ** 2 : 0, pose = window.CAT_POSES.sit(); pose.w = 1;
      pose.neck = [pose.neck[0] + .12 * nod, pose.neck[1] + (see ? clamp(to, -1, 1) * .6 : .3 * sin(life * .4)), 0]; // смотрит на гостя, а без него на огонь
      g.position.set(HIM.x, F.y, HIM.z); g.rotation.set(0, HIM.yaw, 0, 'YXZ'); body.animate({ pose, speed: 0, vy: 0, ground: true, turn: 0, sun: .5, floor: () => 0, lookX: 0, lookY: 0 }, dt);
    },
    // камера сбоку: оба кота видны целиком, а между ними горит костёр
    view(camera) { const wide = clamp(1.6 / camera.aspect, 1, 1.8); camera.position.set(F.x + .15, F.y + 1.05, F.z + 1.5 + 3 * wide); camera.lookAt(F.x, F.y + .28, F.z + 1.2); camera.fov = 46; camera.updateProjectionMatrix(); },
  };
};

/* ---------- Алекс: ссора и драка в тёмном закоулке ---------- */
window.questAlex = (T, scene, { world, town, story, heroes, SUN, loot }) => {
  const { sin, cos, min, max, abs, hypot, atan2, tan, atan, PI } = Math, wrap = a => a - 2 * PI * Math.round(a / (2 * PI)), clamp = (x, a, b) => min(b, max(a, x)); if (story.has('alex') || !town) return null;
  const A = window.ALLEY, Y = A.y, HIM = { x: 36.1, z: 156, yaw: -PI / 2 }, YOU = { x: 34.2, z: 156, yaw: PI / 2 };
  /* числа, которые можно менять */
  const NOTICE = 6.5;  // с какого расстояния псы замечают героя
  const LEASH = 2.5;   // на сколько шагов от закоулка они ещё гонятся. Дальше возвращаются к Алексу
  const BREATH = 1.8;  // сколько секунд псы переводят дух между нападениями: это время, чтобы ударить
  const AWAY = 26;     // если уйти так далеко, псы отдохнут и встанут на свои места
  // псы-задиры: имя, здоровье, где стоят и как выглядят (номера из списков в dogbody.js). Это не полиция, звёзд за них не дают
  const GANG = [
    ['Шрам', 50, [34, 154.5], { coat: 0, mark: 3, ear: 1, eye: 1, face: 3, collar: 1, muz: 1, fluff: 1, angry: .95, trick: 1 }],
    ['Бугай', 65, [33.5, 156.2], { coat: 3, mark: 4, ear: 3, tail: 2, eye: 0, collar: 1, muz: .66, wide: 1.32, cheek: 1.28, head: 1.1, body: 1.26, fluff: .5, angry: .9, trick: 1 }],
    ['Ржавый', 45, [34.3, 157.8], { coat: 7, mark: 2, ear: 2, eye: 3, collar: 2, muz: .96, body: .88, fluff: 1.25, angry: .75, trick: 4 }],
  ];
  // ссора: [кто говорит (−1 — Алекс, 0, 1, 2 — псы), что]
  const ROW = [[0, 'Отдавай нашу рыбу, воришка!'], [-1, 'Я ничего не брал!'], [1, 'А кто? Тут больше никого нет!'], [-1, 'Я просто сидел в тени!'], [2, 'От нас не уйдёшь!'], [-1, 'Помогите! Кто-нибудь!']];
  const body = heroes[3].cat, bubble = window.makeBubble(T, scene), dogs = [], eye = new T.Vector3(); let built = false, late = 0, fight = false, won = false, gone = false, t = 0, line = 0, pause = .5, who = -1, life = 0, lastX = 0, lastZ = 0, hidden = false, hero = null, ready = false;
  let breath = 0; const busy = d => ['рычит', 'прыгает', 'кусает'].includes(d.state), inYard = (x, z, pad) => A.has(x, z, pad), posts = new Map();
  // что псы спрашивают у города (смотри dog.js)
  const rules = {
    ...town, lie: 1e9, speed: 1, get known() { return fight && !won && !!hero && !hero.ko && !hidden && inYard(hero.x, hero.z, LEASH); }, get wanted() { return fight && !won && hidden; },
    turn: self => breath <= 0 && !dogs.some(q => q.dog !== self && busy(q.dog)), // нападают по одному
    struck: (self, ko) => { if (!won) fight = true; if (ko) loot?.(self); }, post: self => posts.get(self), beat: self => [posts.get(self).x, posts.get(self).z], way: () => null,
    step(at, ...a) { const y = town.step(at, ...a); if (!won) { at.x = clamp(at.x, A.x0 + .7, A.x1 - .7); at.z = clamp(at.z, A.z0 + .7, A.z1 - .7); } return y; }, // из закоулка не выходят
  };
  const home = () => { for (const { dog } of dogs) { const p = posts.get(dog); dog.place(p.x, p.z, p.yaw); } fight = false; line = 0; pause = .5; bubble.stop(); };
  (async () => { // псов лепит помощник, пока игрок бегает
    const helper = window.makeHelper(T, SUN); for (const [name, health, [x, z], look] of GANG) { const L = window.DOG.clean(look), b = await helper.build('dog', L, .4), dog = window.makePolice(T, SUN, scene, { town: rules, body: b, look: L, health }); posts.set(dog, { x, z, yaw: atan2(HIM.x - x, HIM.z - z) }); dog.off(); dogs.push({ dog, name }); } helper.stop(); for (const q of dogs) q.bar = window.makeHealthBar(T, q.name); built = true;
  })();
  const shout = (k, text, time) => { who = k; bubble.who = k >= 0 ? 'dog' : 'alex'; bubble.say(text, time, k >= 0); };
  const quest = {
    hero: 3, get who() { return 'Незнакомец'; }, HIM, YOU, y: Y, skill: 'невидимость', fact: 'Алекс бегает быстрее всех и выше всех прыгает.', ready: () => won && gone,
    get mob() { return dogs.map(q => q.dog).filter(d => d.alive); }, get busy() { return dogs.some(q => q.dog.on); }, dogs, get fight() { return fight; }, get won() { return won; },
    talk: name => ({
      start: { who: 'Незнакомец', p: 'Фух, успели! Ещё чуть-чуть, и от меня остались бы одни усы.', a: [['Ты цел?', 'fine'], ['Чего они хотели?', 'why']] },
      fine: { p: `Цел, только лапы дрожат. Я Алекс. А ты?`, a: [[`Я ${name}. Чего они хотели?`, 'why']] },
      why: { p: 'Решили, что я стащил их рыбу. А я просто сидел в тени! Меня в ней не видно, вот никто и не верит.', a: [['Я тебе верю', 'trust'], ['А кто съел рыбу?', 'fish']] },
      fish: { p: 'Да Ржавый и съел! У него весь нос в чешуе. Но попробуй докажи, когда их трое.', a: [['Пойдём вместе: тогда не тронут', 'yes']] },
      trust: { p: 'Правда? Мне ещё никто не верил с первого раза.', a: [['Пойдём вместе: тогда не тронут', 'yes']] },
      yes: { p: 'Идёт! Я умею становиться невидимым: прокрадусь мимо любого пса. Только рыбу на меня не сваливайте!', a: [['Добро пожаловать в отряд!', 'end']] },
    }),
    end() { bubble.stop(); },
    battle(dt, prey, camera) {
      const far = hypot(prey.x - HIM.x, prey.z - HIM.z); eye.copy(camera.position); if (!ready) { if (built && (far > 24 || (late += dt) > 4)) { ready = true; home(); } return; } // не появляются прямо перед носом
      hero = prey; hidden = prey.hidden; if (far > 120) { for (const { dog, bar } of dogs) { if (won) dog.off(); dog.body.group.visible = false; bar.update(0, 1, dog.top, camera, false, dt); } if (fight) home(); return; }
      if (fight && !won && (far > AWAY || (prey.ko && far > 12))) home();
      if (!fight && !won && !prey.ko && !prey.hidden && abs(prey.y - Y) < 2.5 && inYard(prey.x, prey.z, 0) && dogs.some(({ dog }) => hypot(dog.at.x - prey.x, dog.at.z - prey.z) < NOTICE)) { fight = true; shout(0, 'Ты ещё кто? А ну, взять его!', 2.2); }
      if (!won && dogs.every(({ dog }) => dog.state === 'лежит')) { won = true; t = 0; bubble.stop(); }
      if (won && !gone) { const was = t; t += dt; if (was < 1.3 && t >= 1.3) shout(1, 'Ладно, ладно! Мы уходим!', 2.2); dogs.forEach(({ dog }, i) => { if (dog.state === 'лежит' && t > 2.2 + i * .3) dog.leave([[31, 156.6], [21, 157 + (i - 1) * .25], [6, 157], [3.9, 166]]); }); if (t > 3 && dogs.every(({ dog }) => !dog.on || dog.at.x < 25)) { gone = true; shout(-1, 'Ого! Вот это да! Иди сюда!', 3.5); } }
      breath = dogs.some(q => busy(q.dog)) ? BREATH : breath - dt;
      if (rules.known) { lastX = prey.x; lastZ = prey.z; } const seen = { ...prey, x: lastX, z: lastZ };
      dogs.map(q => [q.dog, camera.position.distanceTo(q.dog.chest)]).sort((a, b) => a[1] - b[1]).forEach(([dog], i) => { dog.rank = i; });
      for (const { dog, bar } of dogs) { if (dog.on) dog.update(dt, seen, camera); bar.update(max(0, dog.hp), dog.full, dog.top, camera, dog.alive && (fight || dog.hp < dog.full), dt, dog.warn ? 'warn' : dog.seek ? 'seek' : ''); }
      for (let i = 0; i < dogs.length; i++) for (let j = 0; j < i; j++) { const a = dogs[i].dog, b = dogs[j].dog, dx = a.at.x - b.at.x, dz = a.at.z - b.at.z, l = hypot(dx, dz) || 1e-6, k = (1 - l) * min(1, 5 * dt) / 2; if (k > 0 && a.alive && b.alive) { a.at.x += dx / l * k; a.at.z += dz / l * k; b.at.x -= dx / l * k; b.at.z -= dz / l * k; } }
      if (!fight && !won && far < 26 && !bubble.on && (pause -= dt) < 0) { const [k, text] = ROW[line++ % ROW.length]; shout(k, text, 2.3); pause = .35; }
    },
    update(dt, me, talk, t) {
      life += dt; const far = hypot(me.x - HIM.x, me.z - HIM.z), g = body.group; g.visible = ready && far < 60; if (!g.visible) { bubble.stop(); return; } body.detail(talk ? 1 : clamp(3.5 / far, .05, 1)); // издалека рисуем меньше шерстинок: иначе Алекс за домами тормозит всю площадь
      const scared = !won, to = wrap(atan2(me.x - HIM.x, me.z - HIM.z) - HIM.yaw), see = far < 14 && abs(to) < 1.6, nod = talk ? sin(min(1, t * 1.6) * PI) ** 2 : 0, pose = scared ? window.CAT_POSES.fear() : window.CAT_POSES.sit(); pose.w = 1;
      pose.neck = [pose.neck[0] + .12 * nod, (scared ? .45 * sin(life * 1.3) : 0) + (see && !scared ? clamp(to, -1, 1) * .6 : 0), 0];
      g.position.set(HIM.x, Y, HIM.z); g.rotation.set(0, HIM.yaw, 0, 'YXZ'); body.animate({ pose, speed: 0, vy: 0, ground: true, turn: 0, sun: .3, floor: () => 0, lookX: 0, lookY: 0 }, dt);
      const q = who < 0 ? null : dogs[who]?.dog; bubble.front(A.has(me.x, me.z)); if (talk) bubble.stop(); else bubble.update(dt, q ? q.top.x : HIM.x, q ? q.top.y + .12 : Y + (scared ? .95 : 1.25), q ? q.top.z : HIM.z, eye.distanceTo(q ? q.top : g.position));
    },
    // камера у стены с надписью: за котами видна задняя дверь магазина и лампа
    view(camera) { const wide = clamp(1.6 / camera.aspect, 1, 1.8), d = min(3 * wide, 3.45), x = (HIM.x + YOU.x) / 2; camera.position.set(x - .1, Y + 1.05, HIM.z + d); camera.lookAt(x, Y + .34, HIM.z); camera.fov = 2 * atan(tan(23 * PI / 180) * 3 * wide / d) * 180 / PI; camera.updateProjectionMatrix(); },
  };
  return quest;
};

/* ---------- Коготь: капитан пиратского корабля просит рыбу ---------- */
window.questKogot = (T, scene, { world, story, heroes, bag }) => {
  const { sin, min, max, abs, hypot, atan2, PI } = Math, wrap = a => a - 2 * PI * Math.round(a / (2 * PI)), clamp = (x, a, b) => min(b, max(a, x)); if (story.has('kogot') || !world.ship) return null;
  /* числа, которые можно менять */
  const FISH = 3;      // сколько рыбок просит Коготь
  const A = window.SHIP, Y = A.deck, SEAT = .28, HIM = { x: A.x, z: A.z + 1.4, yaw: 0 }, YOU = { x: A.x, z: A.z + 3.5, yaw: PI }, KEY = 'dcm-kogot', body = heroes[2].cat, tag = window.nameTag({ name: 'Капитан' }); scene.add(tag);
  let asked = false, life = 0; try { asked = SAVE.getItem(KEY) === 'рыба'; } catch {} // asked — уже попросил рыбу
  const has = () => bag.count('fish') >= FISH, give = ['Вот, держи три рыбки!', 'give'];
  return {
    hero: 2, get who() { return asked ? 'Коготь' : 'Капитан'; }, HIM, YOU, y: Y, skill: 'мышка-бомба', fact: 'Коготь бьёт сильнее всех.', ready: () => true, get asked() { return asked; },
    talk: name => ({
      start: asked
        ? has() ? { p: 'Стой! Чую... чую рыбу! Давай её сюда!', a: [give, ['Потом отдам', 'bye']] } : { p: `Ну? Где моя рыба? Три рыбки, я сказал! Сейчас у тебя ${bag.count('fish') || 'ни одной'}.`, a: [['Уже бегу!', 'bye']] }
        : { who: 'Капитан', p: 'Гр-р-р! Кто вошёл в каюту капитана без стука?!', a: [[`Я ${name}. А ты кто?`, 'who'], ['Пойдём к нам в отряд!', 'squad']] },
      who: { p: 'Капитан Коготь! Гроза семи морей... и одного причала. Чего тебе надо?', a: [['Пойдём к нам в отряд!', 'squad']] },
      squad: { p: 'Ха! Даром пираты даже не чихают. Хочешь чего-то от меня — неси рыбу. Три рыбки!', a: [['А сам почему не поймаешь?', 'why'], ['Ладно, будет тебе рыба', 'deal']] },
      why: { p: 'Сети дырявые, а железная лапа в воде ржавеет! А в магазин пирату нельзя: засмеют.', a: [['Ладно, будет тебе рыба', 'deal']] },
      deal: { p: 'Три рыбки, и ни хвостом меньше! И не вздумай съесть их по дороге.', a: [...(has() ? [give] : []), ['Скоро вернусь!', 'bye']] },
      give: { p: 'Хрум-хрум... М-м-м! Свежая! Ты держишь слово. Уважаю.', a: [['Так ты пойдёшь с нами?', 'yes']] },
      yes: { p: 'Слово пирата крепче якоря! Если кто нападёт, выпущу мышку-бомбу. Бабах! Команда, корабль на вас!', a: [['Добро пожаловать в отряд!', 'end']] },
    }),
    act(step) { if (step === 'deal') { asked = true; try { SAVE.setItem(KEY, 'рыба'); } catch {} } if (step === 'give') bag.take('fish', FISH); },
    end() { tag.visible = false; try { SAVE.removeItem(KEY); } catch {} },
    update(dt, me, talk, t) {
      life += dt; const far = hypot(me.x - HIM.x, me.z - HIM.z), cabin = A.room(me.x, me.z, me.y) === 'captain', on = cabin || (far < 12 && abs(me.y - Y) < 1.5), g = body.group; /* за закрытой дверью его не рисуем */ g.visible = on; if (on) body.detail(talk ? 1 : clamp(4 / far, .2, 1)); tag.visible = on && !talk && far < 7 && far > 1.6 && cabin; tag.position.set(HIM.x, Y + SEAT + 1.65, HIM.z); if (!on) return;
      const to = wrap(atan2(me.x - HIM.x, me.z - HIM.z) - HIM.yaw), see = far < 7 && abs(to) < 1.8, nod = talk ? sin(min(1, t * 1.6) * PI) ** 2 : 0, pose = window.CAT_POSES.sit(); pose.w = 1;
      pose.neck = [pose.neck[0] + .12 * nod, pose.neck[1] + (see ? clamp(to, -1, 1) * .6 : .3 * sin(life * .5)), 0];
      g.position.set(HIM.x, Y + SEAT, HIM.z); g.rotation.set(0, HIM.yaw, 0, 'YXZ'); body.animate({ pose, speed: 0, vy: 0, ground: true, turn: 0, sun: .35, floor: () => 0, lookX: 0, lookY: 0 }, dt);
    },
    // камера сбоку: видно обоих котов, стол с картой и рыбий скелет на стене
    view(camera) { const wide = clamp(1.6 / camera.aspect, 1, 1.5), z = (HIM.z + YOU.z) / 2; camera.position.set(A.x + 3.25, Y + 1.2, z + .25); camera.lookAt(A.x, Y + .55, z + .02); camera.fov = min(75, 52 * wide); camera.updateProjectionMatrix(); },
  };
};
