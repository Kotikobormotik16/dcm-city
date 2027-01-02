// Достижения. Раз в секунду смотрим, что кот уже успел сделать, и запоминаем это навсегда.
// Если у достижения есть secret, его название видно только после того, как оно открыто: так мы не подсказываем сюжет.
window.ACHIEVEMENTS = {
  spark: { name: 'Первая искра', text: 'Заработать первую искру', is: s => s.sparks > 0 },
  rich: { name: 'Тёплый карман', text: 'Накопить 500 искр', is: s => s.sparks >= 500, part: s => [s.sparks, 500] },
  mail: { name: 'Почтальон', text: 'Разнести 5 посылок', is: s => s.mail >= 5, part: s => [s.mail, 5] },
  top: { name: 'Выше облаков', text: 'Забраться на самую вершину горы', is: s => s.top && s.ground && !s.under },
  swim: { name: 'Кот-моряк', text: 'Проплыть 100 метров', is: s => s.swam >= 100, part: s => [Math.floor(s.swam), 100] },
  run: { name: 'Быстрые лапы', text: 'Пробежать 10 километров', is: s => s.ran >= 10000, part: s => [Math.floor(s.ran / 100) / 10, 10] },
  fish: { name: 'Рыбак', text: 'Поймать 10 рыб', is: s => s.fish >= 10, part: s => [s.fish, 10] },
  storm: { name: 'Гроза нипочём', text: 'Пробыть под грозой целую минуту', is: s => s.storm >= 60, part: s => [Math.floor(s.storm), 60] },
  owl: { name: 'Ночная сова', text: 'Гулять по острову в три часа ночи', is: s => s.hour >= 3 && s.hour < 4 && !s.indoor && !s.under },
  chase: { name: 'Ищи ветра в поле', text: 'Уйти от погони с тремя звёздами', is: s => s.escaped },
  coin: { name: 'Редкая находка', text: 'Получить редкую монету', is: s => s.rare > 0 },
  team: { name: 'Весь отряд', text: 'Собрать вместе всех четырёх героев', secret: true, is: s => s.squad >= 4 },
  kitten: { name: 'Теперь ты дома', text: 'Спасти Звёздочку', secret: true, is: s => s.kitten },
};
window.makeAchieve = ({ look, toast }) => {
  const ALL = window.ACHIEVEMENTS, KEY = 'dcm-done', $ = q => document.querySelector(q), { hypot, min } = Math;
  let have = {}, sum = { ran: 0, swam: 0, storm: 0, fish: 0 }, old = null, wait = 1, dirty = 0, chased = 0, line = [], last = {};
  try { const s = JSON.parse(SAVE.getItem(KEY)); if (s) { have = s.have || {}; Object.assign(sum, s.sum); } } catch { /* память закрыта */ }
  const save = () => { dirty = 0; try { SAVE.setItem(KEY, JSON.stringify({ have, sum: { ran: Math.round(sum.ran), swam: Math.round(sum.swam), storm: Math.round(sum.storm), fish: sum.fish } })); } catch { /* память закрыта */ } };
  const kept = key => { try { return JSON.parse(SAVE.getItem(key)) || {}; } catch { return {}; } };
  const PAW = '<svg viewBox="0 0 32 32" aria-hidden="true"><ellipse cx="16" cy="21" rx="6.5" ry="5.5"/><circle cx="7.5" cy="14.5" r="2.8"/><circle cx="13" cy="9.5" r="3"/><circle cx="19" cy="9.5" r="3"/><circle cx="24.5" cy="14.5" r="2.8"/></svg>';
  const state = () => ({ ...look(), ...sum, mail: kept('dcm-mail').done || 0, kitten: kept('dcm-lab').kitten === 'дома', escaped: chased === 2, rare: Object.values(kept('dcm-bag').rare || {}).reduce((a, b) => a + b, 0) });
  addEventListener('pagehide', save);
  return {
    get have() { return have; }, sum,
    update(dt) {
      const s = look(), d = old ? hypot(s.x - old.x, s.z - old.z) : 0; old = { x: s.x, z: s.z }; if (d < 2) { if (s.swim) sum.swam += d; else if (s.ground && !s.ride) sum.ran += d; } // больше двух метров за кадр — это не бег, а перенос
      if (s.rain > .8 && s.gray > .8 && !s.indoor && !s.under) sum.storm += dt;
      if (s.stars >= 3) chased = 1; else if (chased === 1 && s.ko) chased = 0; else if (chased === 1 && !s.stars) chased = 2;
      if ((wait -= dt) > 0) return; wait = 1; last = state(); dirty++; let fresh = false;
      for (const k in ALL) if (!have[k] && ALL[k].is(last)) { have[k] = 1; fresh = true; line.push(ALL[k].name); } if (chased === 2) chased = 0;
      if (fresh || dirty > 20) save(); if (line.length) { toast(`Достижение: ${line.shift()}!`); wait = 2.5; }
    },
    html() { // картинка для меню
      last = state(); const n = Object.keys(ALL).filter(k => have[k]).length;
      return `<p class="count">Открыто ${n} из ${Object.keys(ALL).length}</p><ul>${Object.entries(ALL).map(([k, a]) => { const ok = have[k], hid = a.secret && !ok, p = !ok && a.part?.(last); return `<li class="${ok ? 'ok' : ''}">${PAW}<div><b>${hid ? '???' : a.name}</b><span>${hid ? 'Тайное достижение' : a.text}</span>${p ? `<i><s style="width:${min(100, p[0] / p[1] * 100)}%"></s></i>` : ''}</div>${p ? `<em>${String(min(p[0], p[1])).replace('.', ',')} из ${p[1]}</em>` : ''}</li>`; }).join('')}</ul>`;
    },
  };
};
