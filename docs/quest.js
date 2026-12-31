// Квесты и отряд. Сначала играть можно только первым героем, остальные присоединяются в квестах.
// Квест первый — «Дым над горой»: в пещере живёт Пурга. Поговори с ней, и она пойдёт с тобой.

/* ---------- кто уже в отряде ---------- */
window.makeStory = () => {
  const KEY = 'dcm-squad', q = new URLSearchParams(location.search);
  // На сайте отряд надо собирать. А когда игра открыта с диска, это наша мастерская: там сразу открыты все герои. ?story — мастерская «как на сайте»
  const on = location.protocol !== 'file:' || q.has('story'), READY = ['felix', 'purga']; // READY — чьи квесты уже готовы
  let squad = []; try { const s = JSON.parse(localStorage.getItem(KEY)); if (Array.isArray(s)) squad = s.filter(k => READY.includes(k)); } catch {}
  return {
    on, has: look => !on || look === 'felix' || squad.includes(look), needed: look => !on || READY.includes(look), // needed — нужно ли вообще лепить этого героя
    join(look) { if (!squad.includes(look)) squad.push(look); try { localStorage.setItem(KEY, JSON.stringify(squad)); } catch {} },
    // кнопка в мастерской: сыграть с самого начала, как новый игрок на сайте
    again() { try { localStorage.removeItem(KEY); } catch {} location.search = '?story'; }, all() { location.search = ''; },
  };
};

window.makeQuest = (T, scene, { world, story, purga, name, purse, onJoin }) => {
  const { sin, cos, min, max, hypot, atan2, round, PI } = Math, $ = q => document.querySelector(q), wrap = a => a - 2 * PI * Math.round(a / (2 * PI)), clamp = (x, a, b) => min(b, max(a, x));
  if (!story.on || story.has('purga') || !world.cave) return null;
  const F = world.cave.fire, REWARD = 50;
  const HER = { x: F.x - .95, z: F.z + 1.5, yaw: PI / 2 }, YOU = { x: F.x + .95, z: F.z + 1.5, yaw: -PI / 2 }; // места у костра: Пурга и герой сидят друг напротив друга

  /* ---------- разговор ---------- */
  // Каждый шаг: что говорит Пурга (p) и что можно ответить (a). Ответ — [текст, на какой шаг перейти]
  const TALK = {
    start: { p: 'Стой! Кто тут?.. А, кот. Садись к огню, пока усы не замёрзли.', a: [[`Спасибо! Я ${name}. А ты кто?`, 'who'], ['Ты живёшь тут одна?', 'alone']] },
    who: { p: 'Пурга. Мороз мне не страшен: видишь, какая шерсть? А вот поговорить тут не с кем.', a: [['Пойдём со мной в город!', 'city']] },
    alone: { p: 'Одна. Меня зовут Пурга. Сюда редко кто доходит: все мёрзнут и бегут назад. А ты дошёл!', a: [['Пойдём со мной в город!', 'city']] },
    city: { p: 'В город? И что там хорошего?', a: [['Там рыбный магазин', 'fish'], ['Там погони и приключения', 'chase']] },
    fish: { p: 'Рыбный?! Что же ты сразу не сказал! Я сто лет ем одни сосульки.', a: [['Тогда идём!', 'yes']] },
    chase: { p: 'Погони? Наконец-то! А то я уже с сосульками разговариваю.', a: [['Тогда идём!', 'yes']] },
    yes: { p: 'Решено, я с тобой! Если нападут псы, закрою нас ледяным щитом. Пусть попробуют укусить!', a: [['Добро пожаловать в отряд!', 'end']] },
  };
  const box = $('#say'); let step = null, over = false, t = 0;
  const put = () => {
    const q = TALK[step]; box.innerHTML = step === 'end'
      ? `<section class="won"><h2>Пурга теперь в отряде!</h2><dl><dt><kbd>Колёсико</kbd></dt><dd>сменить героя</dd><dt><kbd>Правая кнопка мыши</kbd></dt><dd>ледяной щит</dd></dl><p>Пурга не мёрзнет в горах. <span>${window.coinArt.ember()}+${REWARD} ${purse.word(REWARD)}</span></p><button type="button" data-to="">Вперёд!</button></section>`
      : `<section><h2>${step === 'start' ? 'Незнакомка' : 'Пурга'}</h2><p>${q.p}</p><div>${q.a.map(([text, to]) => `<button type="button" data-to="${to}">${text}</button>`).join('')}</div></section>`;
    box.querySelector('button').focus();
  };
  box.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.to) { step = b.dataset.to; t = 0; if (step === 'end') { over = true; story.join('purga'); purse.add(REWARD); onJoin(); } put(); } else api.close(); });

  /* ---------- куда идти: табло, золотая точка на карте и столб света ---------- */
  const board = $('#quest'), at = (x, size) => ((x / size + .5) * 100).toFixed(2) + '%'; let tick = 0; const dots = [...document.querySelectorAll('.goal')];
  for (const d of dots) { d.style.left = at(world.cave.x - 6, world.SIZE); d.style.top = at(world.cave.z, world.SIZE); d.hidden = false; }
  const glow = (() => { const c = document.createElement('canvas'); c.width = 4; c.height = 128; const g = c.getContext('2d'), q = g.createLinearGradient(0, 0, 0, 128); q.addColorStop(0, 'rgba(255,255,255,0)'); q.addColorStop(1, 'rgba(255,255,255,1)'); g.fillStyle = q; g.fillRect(0, 0, 4, 128); return new T.CanvasTexture(c); })();
  const beam = new T.Mesh(new T.CylinderGeometry(1, 1, 60, 28, 1, true), new T.MeshBasicMaterial({ map: glow, color: '#ffc23d', transparent: true, depthWrite: false, side: T.DoubleSide, toneMapped: false, fog: false, opacity: .5 })); beam.position.set(world.cave.x + 2.5, world.cave.y + 30, world.cave.z); scene.add(beam);

  const tag = window.nameTag({ name: 'Незнакомка' }); scene.add(tag); const body = purga.cat; let life = 0;
  const api = {
    HER, YOU, get open() { return step !== null; }, get step() { return step; }, get over() { return over; },
    near: me => !over && hypot(me.x - HER.x, me.z - HER.z) < 3 && Math.abs(me.y - F.y) < 1.2,
    talk() { step = 'start'; t = 0; box.hidden = false; put(); },
    close: () => {}, // заменит main.js: закрыть окно и вернуться в игру
    hide() { step = null; box.hidden = true; box.innerHTML = ''; if (over) { tag.visible = beam.visible = false; board.hidden = true; for (const d of dots) d.hidden = true; } },
    // не даём пройти сквозь Пургу
    push(me) { if (over || Math.abs(me.y - F.y) > 1) return; const dx = me.x - HER.x, dz = me.z - HER.z, l = hypot(dx, dz) || 1e-6; if (l < .62) { me.x = HER.x + dx / l * .62; me.z = HER.z + dz / l * .62; } },
    update(dt, me, near) {
      if (over && step === null) return; life += dt; t += dt; const far = hypot(me.x - HER.x, me.z - HER.z), deep = far < 45 && Math.abs(me.y - F.y) < 14, talk = step !== null, g = body.group;
      g.visible = deep; tag.visible = deep && !talk && far < 9 && far > 2.2; tag.position.set(HER.x + .25, F.y + 1.5, HER.z); beam.visible = !deep; beam.material.opacity = .5 * clamp((far - 24) / 30, .15, 1);
      if (deep) {
        const to = wrap(atan2(me.x - HER.x, me.z - HER.z) - HER.yaw), see = far < 9 && Math.abs(to) < 1.8, nod = talk ? sin(min(1, t * 1.6) * PI) ** 2 : 0, pose = window.CAT_POSES.sit(); pose.w = 1;
        pose.neck = [pose.neck[0] + .12 * nod, pose.neck[1] + (see ? clamp(to, -1, 1) * .6 : .3 * sin(life * .4)), 0]; // смотрит на гостя, а без него на огонь
        g.position.set(HER.x, F.y, HER.z); g.rotation.set(0, HER.yaw, 0, 'YXZ'); body.animate({ pose, speed: 0, vy: 0, ground: true, turn: 0, sun: .5, floor: () => 0, lookX: 0, lookY: 0 }, dt);
      }
      if ((tick -= dt) < 0) { tick = .25; const m = hypot(world.cave.x - me.x, world.cave.z - me.z), html = `<b>Дым над горой</b><p>${deep && far < 26 ? 'В пещере кто-то есть. Подойди к костру' : 'Из пещеры на горе идёт дым. Узнай, кто там. По дороге грейся у костров'}</p>${deep && far < 26 ? '' : `<em>${round(m)} м</em>`}`; if (board.dataset.now !== html) board.innerHTML = board.dataset.now = html; board.hidden = false; }
    },
    // камера сбоку: оба кота видны целиком, а между ними горит костёр
    view(camera) { const wide = clamp(1.6 / camera.aspect, 1, 1.8); camera.position.set(F.x + .15, F.y + 1.05, F.z + 1.5 + 3 * wide); camera.lookAt(F.x, F.y + .28, F.z + 1.2); camera.fov = 46; camera.updateProjectionMatrix(); },
  };
  return api;
};
