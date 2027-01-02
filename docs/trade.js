// Окно магазина: слева видно продавца, справа товары. У повара есть вторая вкладка — «Приготовить».
window.makeTrade = ({ bag, purse, happy, mail, squad = () => true }) => { // squad — есть ли этот кот в отряде: перчатки для остальных пока не показываем
  // happy — продавец радуется покупке
  const { ITEMS, RECIPES } = window, root = document.querySelector('#trade'), $ = q => root.querySelector(q); let who = null, tab = 'buy', pick = null, note = '', bad = false, says = 0;
  const icon = kind => `<svg viewBox="0 0 200 200" aria-hidden="true">${ITEMS[kind].draw}</svg>`, spark = window.coinArt.ember(), price = n => `<span class="cost">${spark}${n}</span>`;
  const enough = r => Object.entries(r.need).every(([k, n]) => bag.count(k) >= n);
  const goodsOf = w => w.byCat ? w.goods.filter(k => ITEMS[k].cat === tab) : w.goods; // у кузнеца на вкладке кота только его перчатки
  const greet = () => window.SOUND.talk('folk', who.who.hello[says]);
  function show() {
    const w = who.who; $('h2').textContent = w.name; $('.role').textContent = w.role + (who.left === undefined ? '' : `. Сделок на сегодня: ${who.left}`); $('.says').textContent = '«' + w.hello[says] + '»'; $('.have').innerHTML = spark + `<b>${purse.text}</b>`; $('.tabs').hidden = !w.cook && !w.byCat; $('.tabs').innerHTML = (w.byCat ? Object.entries(window.WEARERS).filter(([k]) => squad(k)).map(([k, c]) => [k, c.name]) : [['buy', 'Купить'], ['cook', 'Приготовить']]).map(([k, t]) => `<button type="button" data-tab="${k}">${t}</button>`).join(''); $('.bar').hidden = !w.goods.length; $('.info').classList.toggle('soon', !w.goods.length);
    for (const b of $('.tabs').children) b.setAttribute('aria-pressed', b.dataset.tab === tab);
    const cook = tab === 'cook', list = cook ? Object.keys(RECIPES) : goodsOf(w); $('.goods').innerHTML = list.map(k => { const know = !cook || bag.knows(k), id = cook ? RECIPES[k].gives : k; return `<button type="button" data-k="${k}" class="${know ? '' : 'lock '}${pick === k ? 'now' : ''}">${icon(id)}<b>${know ? ITEMS[id].name : 'Рецепта нет'}</b>${know ? price(cook ? RECIPES[k].fee : ITEMS[k].price) : '<span class="cost">?</span>'}</button>`; }).join('');
    if (w.mail && mail()) return showMail(mail());
    const info = $('.info'), say = `<p class="note${bad ? ' bad' : ''}" role="status">${note}</p>`;
    if (!list.length) info.innerHTML = `<p>${w.soon}</p>`;
    else if (who.left === 0) { info.innerHTML = `<h3>Пора в дорогу</h3><p>${w.bye}</p>${say}`; for (const b of $('.goods').children) b.disabled = true; } // торговец распродал всё, что хотел
    else if (!pick) info.innerHTML = `<p>${cook ? 'Выбери блюдо. Продукты для него должны лежать в рюкзаке.' : 'Нажми на товар, чтобы узнать о нём.'}</p>`;
    else if (cook) { const r = RECIPES[pick], I = ITEMS[r.gives]; info.innerHTML = !bag.knows(pick) ? '<h3>Неизвестный рецепт</h3><p>Повар приготовит это блюдо, когда ты найдёшь рецепт. Рецепты дают за квесты, а некоторые продаёт странствующий торговец.</p>' : `<h3>${I.name}</h3><p>${I.text}</p><ul>${Object.entries(r.need).map(([k, n]) => `<li class="${bag.count(k) >= n ? 'ok' : ''}">${icon(k)}${ITEMS[k].name}<em>${Math.min(bag.count(k), n)} из ${n}</em></li>`).join('')}</ul><div class="do"><button type="button" class="go" data-do="cook"${enough(r) ? '' : ' disabled'}>Приготовить ${price(r.fee)}</button></div>${say}`; }
    else if (ITEMS[pick].power) { const I = ITEMS[pick], own = bag.count(pick); info.innerHTML = `<h3>${I.name}</h3><p>${I.text}</p><div class="do"><button type="button" class="go" data-do="1"${own ? ' disabled' : ''}>${own ? 'Уже куплено' : 'Купить ' + price(I.price)}</button>${own && !bag.isOn(pick) ? '<button type="button" class="go" data-do="wear">Надеть</button>' : ''}</div>${own && !note ? `<p class="own">${bag.isOn(pick) ? 'Уже надето' : 'Лежит в рюкзаке: раздел «Оружие и инструменты»'}</p>` : !own && window.WEARERS[I.cat].one ? `<p class="own">Коготь: «${window.IRON_PAW}»</p>` : ''}${say}`; }
    else if (ITEMS[pick].recipe) { const I = ITEMS[pick], own = bag.knows(I.recipe); info.innerHTML = `<h3>${I.name}</h3><p>${I.text}</p><div class="do"><button type="button" class="go" data-do="1"${own ? ' disabled' : ''}>${own ? 'Ты его уже знаешь' : 'Купить ' + price(I.price)}</button></div><p class="own">Готовит повар в «Полной миске»</p>${say}`; }
    else { const I = ITEMS[pick]; info.innerHTML = `<h3>${I.name}</h3><p>${I.text}</p><div class="do"><button type="button" class="go" data-do="1"${I.one && bag.count(pick) ? ' disabled' : ''}>${I.one && bag.count(pick) ? 'Уже куплено' : 'Купить ' + price(I.price)}</button>${I.stack < 5 ? '' : `<button type="button" data-do="5">Купить 5 ${price(I.price * 5)}</button>`}</div><p class="own">В рюкзаке: ${bag.count(pick)}${I.place ? '. Твой дом — жёлтый домик на карте' : ''}</p>${say}`; }
  }
  // почта: вместо товаров — три заказа на выбор. Если посылка уже у игрока, показываем только её
  function showMail(M) {
    const J = M.job, all = J ? [J] : M.offers, i = J ? 0 : +pick || 0, q = all[i], a = M.info(q), say = `<p class="note${bad ? ' bad' : ''}" role="status">${note}</p>`;
    $('.goods').innerHTML = all.map((o, n) => `<button type="button" data-k="${n}" class="${n === i ? 'now' : ''}">${icon(o.kind)}<b>${M.info(o).who}</b>${price(o.pay)}</button>`).join('');
    $('.info').innerHTML = `<h3>${ITEMS[q.kind].name}: ${a.who}</h3><p>${a.where}. Бежать ${a.far} м.${a.more > 30 ? ` Там мороз: ${squad('purga') ? 'возьми Пургу или грейся' : 'грейся'} у костров.` : ''}</p><div class="do">${J ? '<button type="button" data-do="back">Вернуть посылку</button>' : `<button type="button" class="go" data-do="carry">Взять и отнести</button>`}</div><p class="own">${J ? 'Эта посылка у тебя. Отнеси её, и я дам новую' : `Доставлено посылок: ${M.done}`}</p>${say}`;
  }
  const tell = (text, wrong = false) => { note = text; bad = wrong; };
  function buy(n) { const I = ITEMS[pick]; if (who.left === 0 || (I.recipe && bag.knows(I.recipe)) || ((I.power || I.one) && bag.count(pick))) return; if (!I.recipe && bag.space(pick) < n) tell('В рюкзаке нет места', true); else if (!purse.add(-I.price * n)) tell('Не хватает искр', true); else { I.recipe ? bag.learn(I.recipe) : bag.add(pick, n); who.deal?.(); tell(I.recipe ? 'Рецепт выучен! Неси продукты повару' : n > 1 ? `Куплено: ${I.name}, ${n} штук` : `Куплено: ${I.name}`); happy(who); } }
  function cook() {
    const r = RECIPES[pick]; if (!bag.knows(pick) || !enough(r)) return tell('Не хватает продуктов', true); if (purse.have < r.fee) return tell('Не хватает искр', true);
    for (const k in r.need) bag.take(k, r.need[k]);
    if (bag.space(r.gives) < 1) { for (const k in r.need) bag.add(k, r.need[k]); return tell('В рюкзаке нет места', true); } // вернули продукты назад
    purse.add(-r.fee); bag.add(r.gives); tell(`Готово! ${ITEMS[r.gives].name} в рюкзаке`); happy(who);
  }
  root.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return; const act = b.dataset.do; if (b.dataset.tab) { tab = b.dataset.tab; pick = who.who.byCat ? goodsOf(who.who)[0] : null; note = ''; } else if (b.dataset.k) { pick = b.dataset.k; note = ''; } else if (act === 'carry') { const no = mail().take(+pick || 0); pick = 0; if (no) tell(no, true); else { tell('Посылка у тебя на спине. Беги к столбу света!'); happy(who); } } else if (act === 'back') { mail().refuse(); pick = 0; tell('Хорошо, отнесёт кто-нибудь другой'); } else if (act === 'cook') cook(); else if (act === 'wear') tell(bag.wear(pick)); else if (act) buy(+act); else return;
    show(); (root.querySelector(act ? `[data-do="${act}"]` : b.dataset.k ? `[data-k="${pick}"]` : `[data-tab="${tab}"]`) || root.querySelector('.now'))?.focus();
  });
  return { get open() { return !!who; }, get who() { return who; }, show(q, hero) { who = q; root.hidden = !q; if (!q) return; tab = q.who.byCat ? hero : 'buy'; pick = q.who.mail ? 0 : goodsOf(q.who)[0] || null; note = ''; says = Math.floor(Math.random() * q.who.hello.length); show(); greet(); } };
};
