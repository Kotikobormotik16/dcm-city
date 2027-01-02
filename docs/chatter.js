// Разговоры жителей: двое встретились, остановились и болтают. А ещё жители замечают, что делает игрок.
// Строчки по очереди говорят первый и второй. {я} — имя того, кто говорит, {ты} — имя того, кто слушает.
// when — когда так говорят: c — что сейчас вокруг (смотри now в makeChatter). Без when — в любое время.
window.TALKS = [
  { when: c => c.part === 'утро', say: ['Доброе утро, {ты}!', 'Доброе! Идёшь за рыбой?', 'Да, пока самую свежую не разобрали.'] },
  { when: c => c.part === 'утро', say: ['{ты}, ты уже на лапах?', 'Солнце разбудило. Прямо в нос светило!'] },
  { when: c => c.part === 'утро', say: ['Видишь, какой туман был над морем?', 'Красота! Корабля совсем не видно было.'] },
  { when: c => c.part === 'утро', say: ['В «Косточке» сегодня очередь.', 'Тогда сначала зайду в «Полную миску».'] },
  { when: c => c.part === 'день', say: ['Как работа, {ты}?', 'Много дел! Даже поспать некогда.', 'Совсем-совсем? Бедняга!'] },
  { when: c => c.part === 'день', say: ['Ты на обед?', 'Да, на две минутки. И обратно.'] },
  { when: c => c.part === 'день', say: ['Кузнец сегодня с утра стучит.', 'Слышу! У меня даже усы дрожат.'] },
  { when: c => c.part === 'день', say: ['Повозка опять мимо проехала.', 'Мыши не виноваты: у них расписание.'] },
  { when: c => c.part === 'вечер', say: ['Хороший вечер, {ты}!', 'Самое время посидеть у фонтана.'] },
  { when: c => c.part === 'вечер', say: ['Смотри, какой закат!', 'Небо рыжее, как лисий хвост.', 'Тише. Давай просто посмотрим.'] },
  { when: c => c.part === 'вечер', say: ['Ну что, по домам?', 'Ещё чуть-чуть. Фонари зажгутся, тогда и пойдём.'] },
  { when: c => c.wet, say: ['Ну и дождь был!', 'У меня до сих пор лапы мокрые.', 'А лужи какие! Обходи по краю.'] },
  { when: c => c.windy, say: ['Ветер сегодня какой!', 'Держи шляпу! Ой, у тебя же нет шляпы.'] },
  { when: c => c.foggy, say: ['Ничего не вижу в этом тумане.', '{я}, это ты? А я думаю, кто тут стоит!'] },
  { when: c => c.trader, say: ['Говорят, за городом видели торговца.', 'С большим рюкзаком? Это Котомка!', 'Завтра его там уже не будет.'] },
  { when: c => c.stars, say: ['Слышишь? Полиция опять за кем-то бежит.', 'Пойдём отсюда подальше.'] },
  { say: ['Привет, {ты}! Как хвост?', 'Пушистый, спасибо!'] },
  { say: ['Представляешь, почту теперь носят коты!', 'Вот почему посылки пахнут рыбой!'] },
  { say: ['{ты}, у тебя пёрышко на ухе.', 'Ой! Это с фермы. Там такие куры!'] },
  { say: ['Вчера в озере кто-то так плескался!', 'Наверное, рыбу ловил.', 'Или рыба ловила его.'] },
  { say: ['Хочу подняться на гору.', 'Возьми тёплую еду. Там очень холодно!'] },
  { say: ['Мне приснилась огромная сосиска.', 'И что было дальше?', 'Дальше я на самом интересном месте просыпаюсь!'], who: 'пёс' },
  { say: ['Угадай, что я больше всего люблю?', 'Спать?', 'Вот это чутьё!'] },
];
// что жители говорят игроку. c — что он сейчас делает. Проверяем сверху вниз, far — за сколько метров это заметно
window.REMARKS = [
  { far: 9, when: c => c.burning, say: ['Ты горишь! Скорее в воду!', 'Огонь! Беги к фонтану!'] },
  { far: 8, when: c => c.stars, say: ['Ой! Это же тебя ищет полиция!', 'Полиция близко! Бежим!', 'Не подходи ко мне!'], act: 'бежит' },
  { far: 3.2, when: c => c.swing, say: ['Эй, осторожнее с когтями!', 'Ай! Ты чего лапами машешь?'], act: 'боится' },
  { far: 11, when: c => c.bath, say: ['Глядите, кто-то купается в фонтане!', 'А вода не холодная?', 'В фонтане же монетки, а не рыба!'] },
  { far: 7, when: c => c.cart, say: ['Счастливого пути!', 'Привет мышам!'] },
  { far: 2.6, when: c => c.fast, say: ['Ух, какая скорость!', 'Осторожнее, тут же ходят!', 'Куда так спешишь?'] },
  { far: 4.5, when: c => c.mail, say: ['О, почта идёт!', 'А для меня письма нет?'] },
  { far: 4, when: c => c.soaked, say: ['Ты весь мокрый! Погрейся у костра.', 'Ой, с тебя капает!'] },
  { far: 3, when: c => c.hero === 'purga', say: ['Какая белая шубка!', 'Ты с самой горы пришла?'] },
  { far: 3, when: c => c.hero === 'kogot', say: ['Ого, вот это лапа! Она золотая?', 'Какой ты большой!'] },
  { far: 3, when: c => c.hero === 'alex', say: ['Ой! Ты так тихо подошёл.', 'Глаза светятся, как фонарики!'] },
  { far: 2.6, when: c => c.calm, say: ['Привет!', 'Хорошего дня!', 'Какие у тебя красивые глаза!'] },
];

window.makeChatter = (T, scene, { list, go, seen, me, world, deeds, part }) => {
  const { hypot, random, floor, max } = Math, pick = a => a[floor(random() * a.length)];
  /* числа, которые можно менять */
  const MEET = 2.7, HEAR = 24;          // с какого расстояния начинают разговор и как далеко от игрока он вообще бывает
  const AGAIN = 50, REST = 7, FORGET = 40; // через сколько секунд житель снова болтает, пауза между словами игроку и когда один и тот же житель снова что-то скажет
  const bubbles = [0, 1, 2].map(() => ({ b: window.makeBubble(T, scene), q: null })), talks = []; let slow = 0, quiet = 5, last = null;
  const now = () => { const W = world.weather?.now || {}, d = deeds(); return { ...d, part: part(), wet: W.wet > .4 && W.rain < .05, windy: world.wind?.power > .6, foggy: W.fog > .6, trader: d.trader, fast: d.speed > 4.5, calm: d.speed < .6 }; };
  function speak(q, text, time, mute) { const s = bubbles.find(s => s.q === q) || bubbles.find(s => !s.b.on) || null; if (!s) return; s.q = q; s.b.who = q.dog ? 'dog' : 'folk'; s.b.say(text, time, false, mute); q.says = time; }
  const stop = k => { for (const q of [k.a, k.b]) { q.mate = null; q.chatted = q.life + AGAIN * (.7 + random() * .6); if (q.state === 'болтает') { go(q, 'идёт'); } } talks.splice(talks.indexOf(k), 1); };
  function start(a, b, c) {
    const fit = window.TALKS.filter(k => k !== last && (!k.when || k.when(c)) && (!k.who || (a.dog && b.dog))), special = fit.filter(k => k.when), k = last = pick(special.length && random() < .7 ? special : fit);
    for (const [q, p] of [[a, b], [b, a]]) { q.mate = p; q.wait = 0; q.sits = random() < .4; go(q, 'болтает'); } talks.push({ a, b, lines: k.say, i: 0, wait: .9 });
  }
  const free = q => q.on && !q.room && q.state === 'идёт' && !(q.chatted > q.life);
  return {
    talks, bubbles, start: (a, b) => start(a, b, now()),
    update(dt, eye) {
      for (const k of [...talks]) { // говорят по очереди
        if (k.a.state !== 'болтает' || k.b.state !== 'болтает' || !k.a.on || !k.b.on) { stop(k); continue; } if ((k.wait -= dt) > 0) continue;
        if (k.i >= k.lines.length) { stop(k); continue; } const q = k.i % 2 ? k.b : k.a, p = q.mate, text = k.lines[k.i].replace('{я}', q.name).replace('{ты}', p.name), time = 1.7 + text.length * .045; if (hypot(q.at.x - me.x, q.at.z - me.z) < 15) speak(q, text, time, k.i > 0 && random() < .6); k.i++; k.wait = time + .35;
      }
      if ((slow -= dt) < 0) {
        slow = .4; quiet -= .4; const c = now(), out = list.filter(q => q.on && !q.room && hypot(q.at.x - me.x, q.at.z - me.z) < HEAR);
        if (talks.length < 3) search: for (const a of out) if (free(a)) for (const b of out) if (b !== a && free(b) && hypot(a.at.x - b.at.x, a.at.z - b.at.z) < MEET) { if (random() < .5) start(a, b, c); else a.chatted = a.life + 6; break search; }
        if (quiet < 0 && !me.hidden && me.ko <= 0) { // заметили игрока
          const near = out.filter(q => ['идёт', 'болтает'].includes(q.state) && !(q.noticed > q.life) && Math.abs(q.at.y - me.y) < 3).map(q => [hypot(q.at.x - me.x, q.at.z - me.z), q]).sort((a, b) => a[0] - b[0]);
          for (const r of window.REMARKS) { if (!r.when(c)) continue; const w = near.find(([l, q]) => l < r.far && seen(q.at.x, q.at.y, q.at.z)); if (!w) continue; const q = w[1]; quiet = REST; q.noticed = q.life + FORGET; q.stare = q.life + 2.2; speak(q, pick(r.say), 2.4); if (r.act) go(q, r.act); break; }
        }
      }
      for (const s of bubbles) { const q = s.q; if (!q) continue; if (!q.on || q.state === 'лежит') s.b.stop(); const far = hypot(eye.x - q.at.x, eye.y - q.at.y, eye.z - q.at.z); s.b.update(dt, q.top.x, q.top.y + (q.tag?.visible ? .42 : .12), q.top.z, far < 17 && seen(q.at.x, q.at.y, q.at.z) ? far : 99); if (!s.b.on) s.q = null; }
    },
  };
};
