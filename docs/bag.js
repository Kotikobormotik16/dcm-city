// Рюкзак: открывается на кнопку E. В нём клетки с вещами и полка для редких монет.
// Какие бывают вещи, написано в goods.js.

// редкие монеты: каждая из своей миссии. all — сколько всего нужно собрать
window.RARE = {
  shard: { name: 'Осколки', all: 4, text: 'Куски древнего диска. Собери все четыре, и диск засветится.', draw: n => window.coinArt.shard({ open: n < 4 }) },
  eye: { name: 'Зырки', text: 'Живая монета-глаз. Днём зрачок узкий, а ночью широкий.', draw: (n, hour) => window.coinArt.eye({ hour: hour < 3 ? hour + 24 : hour }) },
  amber: { name: 'Янтарики', text: 'Древняя смола из океана. Внутри кто-то застыл миллионы лет назад.', draw: () => window.coinArt.amber({ in: 'Стрекоза' }) },
  moon: { name: 'Луники', text: 'Кусочки луны. Месяц стоит 1, половинка 5, полная луна 10.', draw: () => window.coinArt.moon({ v: 1 }) },
  rustle: { name: 'Шорохи', text: 'Застывший звук. Тонкая пластинка, которая шуршит и звенит.', draw: () => window.coinArt.rustle() },
};

/* ---------- сам рюкзак ---------- */
// разделы: в каждом свои 24 клетки. В какой раздел попадёт вещь, написано у неё в goods.js (sec)
const SECTIONS = [['food', 'Еда и лечение'], ['weapon', 'Оружие и инструменты'], ['home', 'Для дома'], ['quest', 'Сюжет']];
const EMPTY = { food: 'Здесь пока пусто. Еду продают в «Рыбном пире» и «Косточке», а аптечки — в «Лапе помощи».', weapon: 'Здесь пока пусто. Перчатки на когти продаёт кузнец в «Стальной лапе», а удочку — Килька в «Рыбном пире».', home: 'Здесь пока пусто. Мебель и мячи продают в «Мягком боку», «Когтеточках» и «Мячиках».', quest: 'Здесь будут лежать важные предметы из квестов. Их нельзя потерять или выбросить.' };
// me — герой (на него действуют вещи), hour — который час в игре, onUse — вещь использовали, onWear — кто-то надел или снял перчатки, trial — пробный рюкзак: не запоминаем
window.makeBag = ({ me, hour, onUse, onWear, onPlace, trial = false }) => { // onWear(кот, перчатки), onPlace(вещь) — поставить дома: ответит, что мешает
  const SLOTS = 24, KEY = 'dcm-bag', { ITEMS, RARE } = window, root = document.querySelector('#bag'), $ = q => root.querySelector(q), secOf = kind => ITEMS[kind].sec || 'food';
  const secs = {}; for (const [k] of SECTIONS) secs[k] = Array(SLOTS).fill(null); // что лежит в каждом разделе
  let sec = 'food', rare = {}, recipes = [...window.KNOWN], worn = {}, bin = null, pick = null, note = '', open = false; // pick — что выбрано: номер клетки или название монеты, worn — кто какие перчатки надел (например, worn.purga), bin — что лежит в корзине
  const save = () => { if (!trial) try { SAVE.setItem(KEY, JSON.stringify({ secs, rare, recipes, worn })); } catch {} };
  const icon = kind => `<svg viewBox="0 0 200 200" aria-hidden="true">${ITEMS[kind].draw}</svg>`;
  const grid = $('.grid'), shelf = $('.rare'), info = $('.info'), tabs = $('.tabs'), trash = $('.trash');
  grid.innerHTML = Array.from({ length: SLOTS }, (_, i) => `<button type="button" data-i="${i}"></button>`).join('');

  function put(kind, n) { // сначала добавляем к таким же, потом занимаем пустые клетки. Вернёт, сколько не поместилось
    const a = secs[secOf(kind)], max = ITEMS[kind].stack; for (const q of a) if (q?.kind === kind && n) { const k = Math.min(n, max - q.n); q.n += k; n -= k; } for (let i = 0; i < SLOTS && n; i++) if (!a[i]) { const k = Math.min(n, max); a[i] = { kind, n: k }; n -= k; } return n;
  }
  if (!trial) try { // вспоминаем, что лежало. В старом рюкзаке разделов не было (s.slots): раскладываем его вещи по местам
    const s = JSON.parse(SAVE.getItem(KEY)); if (s) { rare = s.rare || {}; recipes = [...new Set([...recipes, ...(s.recipes || [])])]; for (const k in secs) s.secs?.[k]?.forEach((q, i) => { if (q && ITEMS[q.kind] && i < SLOTS && secOf(q.kind) === k) secs[k][i] = q; }); for (const k in secs) s.secs?.[k]?.forEach(q => { if (q && ITEMS[q.kind] && secOf(q.kind) !== k) put(q.kind, q.n); }); /* вещь переехала в другой раздел (как удочка) — перекладываем */ s.slots?.forEach(q => { if (q && ITEMS[q.kind]) put(q.kind, q.n); }); if (s.worn && typeof s.worn === 'object') worn = s.worn; }
  } catch {}
  const count = kind => secs[secOf(kind)].reduce((s, q) => s + (q?.kind === kind ? q.n : 0), 0);
  for (const c in worn) if (!ITEMS[worn[c]] || !count(worn[c])) delete worn[c];
  const isOn = kind => !!ITEMS[kind].power && worn[ITEMS[kind].cat] === kind, takeOff = kind => { if (isOn(kind)) { delete worn[ITEMS[kind].cat]; onWear(ITEMS[kind].cat, null); } };
  function wear(kind) { // надеть перчатки. Вернёт, что сказать игроку
    const I = ITEMS[kind], C = window.WEARERS[I.cat]; worn[I.cat] = kind; onWear(I.cat, kind); save(); return C.one ? `${C.name}: «${window.IRON_PAW}» Перчатка надета на живую лапу` : `${C.name} ${C.she ? 'надела' : 'надел'} перчатки. Удар стал сильнее!`;
  }

  function show() {
    const slots = secs[sec]; tabs.innerHTML = SECTIONS.map(([k, name]) => { const n = secs[k].filter(Boolean).length; return `<button type="button" data-sec="${k}" aria-pressed="${k === sec}">${name}${n ? `<em>${n}</em>` : ''}</button>`; }).join('');
    [...grid.children].forEach((b, i) => { const q = slots[i]; b.innerHTML = q ? icon(q.kind) + (q.n > 1 ? `<em>${q.n}</em>` : isOn(q.kind) ? '<em class="on">надето</em>' : '') : ''; b.className = (q ? 'full' : '') + (pick === i ? ' now' : ''); b.setAttribute('aria-label', q ? `${ITEMS[q.kind].name}, ${q.n}` : 'Пустая клетка'); });
    shelf.innerHTML = Object.entries(RARE).map(([k, r]) => { const n = rare[k] || 0; return `<button type="button" data-k="${k}" class="${n ? 'have' : ''}${pick === k ? ' now' : ''}">${r.draw(n, hour())}<b>${r.name}</b><em>${n}${r.all ? ' из ' + r.all : ''}</em></button>`; }).join('');
    const q = typeof pick === 'number' ? slots[pick] : null, r = RARE[pick], say = `<p class="note" role="status">${note}</p>`;
    if (q) { const I = ITEMS[q.kind], act = I.power ? isOn(q.kind) ? 'Снять' : 'Надеть' : I.place ? 'Поставить' : I.use ? I.verb || 'Использовать' : ''; info.innerHTML = `<div class="pic">${icon(q.kind)}</div><h3>${I.name}</h3><p>${I.text}</p><div class="do">${act ? `<button type="button" class="use">${act}</button>` : ''}${I.quest ? '' : '<button type="button" class="throw">Выбросить</button>'}</div>${say}`; }
    else if (r) { const n = rare[pick] || 0; info.innerHTML = `<div class="pic${n ? '' : ' dark'}">${r.draw(n, hour())}</div><h3>${r.name}</h3><p>${n ? r.text : 'Пока не найдены. Такие монеты можно получить только в особой миссии.'}</p>`; }
    else info.innerHTML = `<p class="empty">${slots.some(Boolean) ? 'Нажми на вещь, чтобы узнать, что это. Вещи можно перетаскивать мышкой.' : EMPTY[sec]}</p>${say}`;
    trash.innerHTML = bin ? `${icon(bin.kind)}<span>${ITEMS[bin.kind].name}${bin.n > 1 ? ', ' + bin.n : ''}<b>Нажми, чтобы вернуть</b></span>` : '<svg viewBox="0 0 200 200" aria-hidden="true"><path d="M50 66H150L140 170C139 178 134 182 126 182H74C66 182 61 178 60 170Z" fill="#6f8494"/><path d="M80 86L85 162M100 86V162M120 86L115 162" stroke="#33475a" stroke-width="8" stroke-linecap="round"/><path d="M40 50H160" stroke="#9db1c0" stroke-width="16" stroke-linecap="round"/><path d="M82 42C82 24 118 24 118 42" fill="none" stroke="#9db1c0" stroke-width="10"/></svg><span>Корзина<b>Перетащи сюда ненужную вещь</b></span>'; trash.classList.toggle('full', !!bin);
  }
  function use() {
    const slots = secs[sec], q = slots[pick]; if (!q) return; const I = ITEMS[q.kind];
    if (I.power) { if (isOn(q.kind)) { takeOff(q.kind); save(); note = window.WEARERS[I.cat].one ? 'Перчатка снята' : 'Перчатки сняты'; } else note = wear(q.kind); }
    else if (I.place) { const no = onPlace(q.kind); if (!no) return; note = no; } // рюкзак закроется, и вещь повиснет перед котом
    else if (I.use) { const r = I.use(me); if (r.no) note = r.no; else { note = r; if (--q.n < 1) { slots[pick] = null; pick = null; } save(); onUse(r); } } else return;
    show(); $('.use')?.focus();
  }
  // корзина хранит последнюю выброшенную вещь, пока рюкзак открыт: если ошибся, её можно вернуть. Сюжетные вещи она не берёт
  function toss(i) {
    const q = secs[sec][i]; if (!q) return; if (ITEMS[q.kind].quest) { pick = i; note = 'Это сюжетный предмет. Его нельзя выбросить'; return; }
    bin = q; secs[sec][i] = null; pick = null; note = `${ITEMS[q.kind].name}: теперь в корзине`; takeOff(q.kind); save();
  }
  function back() { if (!bin) return; const left = put(bin.kind, bin.n); sec = secOf(bin.kind); note = left ? 'Не хватает места' : `${ITEMS[bin.kind].name}: снова в рюкзаке`; if (left) bin.n = left; else bin = null; pick = null; save(); show(); }

  /* перетаскивание: взял вещь, отпустил над другой клеткой — они поменялись местами, а одинаковые сложились */
  let hold = null; const ghost = $('.ghost');
  grid.addEventListener('pointerdown', e => { const b = e.target.closest('button'); if (!b || e.button) return; const i = +b.dataset.i, q = secs[sec][i]; pick = q ? i : null; note = ''; hold = q ? { i, x: e.clientX, y: e.clientY, far: false } : null; show(); });
  addEventListener('pointermove', e => { if (!hold) return; if (!hold.far && Math.hypot(e.clientX - hold.x, e.clientY - hold.y) < 6) return; if (!hold.far) { hold.far = true; ghost.innerHTML = icon(secs[sec][hold.i].kind); ghost.hidden = false; grid.children[hold.i].classList.add('gone'); } ghost.style.transform = `translate(${e.clientX}px,${e.clientY}px)`; trash.classList.toggle('over', !!document.elementFromPoint(e.clientX, e.clientY)?.closest?.('#bag .trash')); });
  const drop = to => { // to — клетка, над которой отпустили, или 'bin' — корзина
    if (!hold) return; const { i, far } = hold, slots = secs[sec]; hold = null; ghost.hidden = true; trash.classList.remove('over'); if (!far) return;
    if (to === 'bin') toss(i); else if (to !== null && to !== i) { const a = slots[i], b = slots[to], max = ITEMS[a.kind].stack; if (b && b.kind === a.kind && b.n < max) { const k = Math.min(a.n, max - b.n); b.n += k; a.n -= k; if (!a.n) slots[i] = null; } else { slots[to] = a; slots[i] = b; } pick = to; save(); } show();
  };
  addEventListener('pointerup', e => { if (!hold) return; const at = document.elementFromPoint(e.clientX, e.clientY), b = at?.closest?.('#bag .grid button'); if (hold.far && at?.closest?.('#bag .trash')) dropped = performance.now(); drop(b ? +b.dataset.i : at?.closest?.('#bag .trash') ? 'bin' : null); });
  let dropped = -999; // только что бросили вещь в корзину: этот же щелчок не должен её вернуть
  addEventListener('pointercancel', () => drop(null));
  grid.addEventListener('click', e => { if (e.detail === 0) { const i = +e.target.closest('button')?.dataset.i; pick = secs[sec][i] ? i : null; note = ''; show(); grid.children[i]?.focus(); } }); // выбрали клавиатурой
  grid.addEventListener('dblclick', use); trash.addEventListener('click', () => { if (performance.now() - dropped > 250) back(); });
  tabs.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; sec = b.dataset.sec; pick = null; note = ''; show(); tabs.querySelector(`[data-sec=${sec}]`).focus(); });
  shelf.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; pick = b.dataset.k; note = ''; show(); shelf.querySelector(`[data-k=${pick}]`).focus(); });
  info.addEventListener('click', e => { if (e.target.closest('.use')) use(); else if (e.target.closest('.throw')) { toss(pick); show(); } });

  for (const c in worn) onWear(c, worn[c]);
  return {
    get open() { return open; }, get slots() { return secs[sec]; }, secs, rare: k => rare[k] || 0, count, get worn() { return worn; }, isOn, wear(kind) { const say = wear(kind); if (open) show(); return say; }, get bin() { return bin; },
    power: cat => worn[cat] ? ITEMS[worn[cat]].power : 1, // во сколько раз перчатки усиливают удар
    show(on) { open = on; root.hidden = !on; pick = null; note = ''; bin = null; drop(null); if (on) { if (!secs[sec].some(Boolean)) sec = SECTIONS.find(([k]) => secs[k].some(Boolean))?.[0] || 'food'; show(); } }, // закрыли рюкзак — корзина опустела
    add(kind, n = 1) { n = put(kind, n); save(); if (open) show(); return n; }, // положить n вещей. Вернёт, сколько не поместилось
    space: kind => secs[secOf(kind)].reduce((s, q) => s + (q ? q.kind === kind ? ITEMS[kind].stack - q.n : 0 : ITEMS[kind].stack), 0), // сколько таких вещей ещё поместится
    knows: r => recipes.includes(r), learn(r) { if (!recipes.includes(r)) { recipes.push(r); save(); } }, // рецепты
    // забрать n вещей. Если столько нет, не забираем ничего и отвечаем false
    take(kind, n = 1) { if (count(kind) < n) return false; const a = secs[secOf(kind)]; for (let i = SLOTS - 1; i >= 0 && n; i--) { const q = a[i]; if (q?.kind !== kind) continue; const k = Math.min(n, q.n); q.n -= k; n -= k; if (!q.n) a[i] = null; } if (!count(kind)) takeOff(kind); save(); if (open) show(); return true; },
    addRare(k, n = 1) { rare[k] = Math.min(RARE[k].all || Infinity, (rare[k] || 0) + n); save(); if (open) show(); },
  };
};
