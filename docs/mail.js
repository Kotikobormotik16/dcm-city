// Почта: Марка из «Нюх-почты» даёт посылку, а игрок относит её по адресу и получает искры.
// Посылка едет у кота на спине. Куда бежать, показывают зелёная точка на карте и столб света у двери.
window.makeMail = (T, scene, { world, bag, purse, sellers }) => {
  const { hypot, round, floor, random, sin, PI } = Math, KEY = 'dcm-mail', POST = 'НЮХ-ПОЧТА';
  const post = world.rooms.rooms.find(R => R.shop === POST); if (!post) return null;

  /* ---------- адреса ---------- */
  // улицы идут слева направо. Номера домов растут туда же
  const STREETS = [[62, 'Хвостатая улица'], [100, 'улица Мягких Лап'], [138, 'Косточкина улица'], [176, 'Мурлыкина улица']];
  const NAMES = ['Бублик', 'Тучка', 'Пират', 'Ириска', 'Граф', 'Плюша', 'Гром', 'Фантик', 'Кнопка', 'Батон', 'Искорка', 'Жук', 'Вафля', 'Черныш', 'Пончик', 'Лапша', 'Барон', 'Ягодка', 'Шнурок', 'Клякса', 'Рыжик', 'Умка', 'Боцман', 'Пуговка', 'Зефир', 'Стрелка', 'Тишка', 'Груша', 'Космос', 'Персик'];
  const THANKS = ['Ура, моя посылка! Спасибо!', 'Гав! То есть спасибо!', 'Мур-р, как быстро!', 'Ты лучший курьер на острове!', 'Наконец-то! Мы так ждали!', 'Ой, что там внутри? Спасибо!'];
  const SHOP_THANKS = { 'КОСТОЧКА': 'Свежие косточки! Спасибо, курьер!', 'РЫБНЫЙ ПИР': 'Осторожно, там лёд! Спасибо!', 'ПОЛНАЯ МИСКА': 'Это же мои новые поварёшки!', 'МЯЧИКИ': 'МЯЧИКИ! Целая коробка! Спасибо!', 'ЛАПА ПОМОЩИ': 'Бинты приехали. Ты очень помог!', 'СТАЛЬНАЯ ЛАПА': 'Железо! Тяжёлое, да? Молодец.', 'КОГТЕТОЧКИ': 'О, верёвка для когтеточек. Спасибо!', 'МЯГКИЙ БОК': 'Пух для лежанок… Спасибо… хр-р…' };
  // уличная дверь дома — та, что внизу и ближе всего к передней стене
  const doorOf = R => { let best = null, far = 1e9; for (const d of world.doors) { if (Math.abs(d.y - R.S.y - .13) > .5) continue; const [x, z] = world.rooms.local(R.S, d.x, d.z), k = hypot(x, z - 3.2); if (hypot(x, z) < 8 && z > .5 && k < far) { far = k; best = [x, z]; } } if (!best) return null; const [x, z] = R.S.world(best[0], best[1] + .75); return { x, z, y: world.ground(x, z) }; };
  const list = []; { // дома в городе, потом магазины и дальние места
    const homes = world.rooms.rooms.filter(R => R.kind === 'home' || R.kind === 'hall').sort((a, b) => a.S.x - b.S.x), nums = STREETS.map(() => 0);
    for (const R of homes) { const s = STREETS.reduce((a, b, i) => Math.abs(b[0] - R.S.z) < Math.abs(STREETS[a][0] - R.S.z) ? i : a, 0), at = doorOf(R); nums[s]++; if (at) list.push({ id: `дом ${s}-${nums[s]}`, who: (R.kind === 'home' ? R.owner : world.rooms.rooms.find(q => q.S === R.S && q.kind === 'flat')?.owner) || NAMES[list.length % NAMES.length], where: `${STREETS[s][1]}, дом\u00a0${nums[s]}`, ...at }); }
    for (const q of sellers.list) if (q.shop !== POST) { const at = doorOf(q.rooms[0]); if (at) list.push({ id: q.shop, shop: q.shop, who: q.who.name, where: q.rooms[0].name, ...at }); }
    const FAR = { barn: ['Хозяин амбара', 'Амбар на ферме', 10], mill: ['Мельник', 'Мельница на ферме', 10], cabin: ['Смотритель гор', 'Домик в горах', 40], store: ['Кладовщик', 'Склад корма у причала', 0], council: ['Секретарь Совета', 'Совет лап на площади', 0] };
    for (const k in FAR) { const R = world.rooms.rooms.find(q => q.kind === k), at = R && doorOf(R); if (at) list.push({ id: k, who: FAR[k][0], where: FAR[k][1], more: FAR[k][2], ...at }); }
  }
  const P = post.S, KINDS = ['letter', 'parcel', 'parcel_big'];
  // награда: 10 искр и ещё по одной за каждые 8 метров. За письмо чуть меньше, за большую посылку больше, за горы доплата
  const paid = (q, kind) => round((10 + hypot(q.x - P.x, q.z - P.z) / 8 + (q.more || 0) + (kind === 'letter' ? -4 : kind === 'parcel_big' ? 6 : 0)) / 5) * 5 || 5;
  const make = (q, kind) => ({ id: q.id, kind, pay: paid(q, kind) }), place = id => list.find(q => q.id === id);

  /* ---------- что помним ---------- */
  let job = null, done = 0, offers = [];
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify({ job, done })); } catch {} };
  try { const s = JSON.parse(localStorage.getItem(KEY)); if (s) { done = s.done > 0 ? floor(s.done) : 0; if (s.job && place(s.job.id) && KINDS.includes(s.job.kind)) job = make(place(s.job.id), s.job.kind); } } catch {}
  for (const k of KINDS) while (bag.count(k) && !(job?.kind === k && bag.count(k) === 1)) bag.take(k); // посылка в рюкзаке и заказ всегда вместе
  if (job && !bag.count(job.kind) && bag.add(job.kind)) job = null;
  // три заказа на выбор: близкий, средний и далёкий
  function offer() {
    const far = q => hypot(q.x - P.x, q.z - P.z), all = [...list].filter(q => far(q) > 20).sort((a, b) => far(a) - far(b)), n = all.length, one = (a, b) => all[floor(n * a + random() * n * (b - a))];
    offers = [make(one(0, .35), 'letter'), make(one(.35, .75), 'parcel'), make(one(.75, 1), random() < .5 ? 'parcel' : 'parcel_big')];
  }
  offer();

  /* ---------- как выглядит посылка ---------- */
  const shapes = {}; {
    const m = color => new T.MeshLambertMaterial({ color }), add = (g, geo, mat, x = 0, y = 0, z = 0) => { const o = new T.Mesh(geo, mat); o.position.set(x, y, z); o.castShadow = true; g.add(o); return o; }, B = (...a) => new T.BoxGeometry(...a);
    const paper = m('#b98a55'), tape = m('#e3cf9f'), white = m('#eee6d2'), line = m('#c9b793'), red = m('#c0392b'), blue = m('#3f7fa8');
    for (const [kind, w, h, d] of [['parcel', .26, .18, .24], ['parcel_big', .34, .28, .32]]) { const g = shapes[kind] = new T.Group(); add(g, B(w, h, d), paper, 0, h / 2); const c = kind === 'parcel' ? tape : blue; add(g, B(.04, h + .008, d + .008), c, 0, h / 2); add(g, B(w + .008, h + .008, .04), c, 0, h / 2); for (const s of [-1, 1]) add(g, new T.TorusGeometry(.035, .011, 8, 18), c, s * .035, h + .025, 0).rotation.set(0, 0, s * .5); }
    const g = shapes.letter = new T.Group(); add(g, B(.27, .035, .19), white, 0, .018); for (const s of [-1, 1]) add(g, B(.15, .004, .012), line, s * .062, .037, -.03).rotation.y = s * .62; add(g, new T.CylinderGeometry(.026, .026, .012, 18), red, 0, .038, .015);
  }
  // высота спины у каждого кота своя: Пурга пушистая, а Алекс маленький
  const BACK = { felix: .7, purga: .69, kogot: .68, alex: .66 };
  let worn = null, where = null; // worn — посылка на спине, where — у какого кота
  function wear(cat, look) { if (worn && (where !== cat || worn.name !== job?.kind)) { worn.removeFromParent(); worn = null; } if (job && !worn) { worn = shapes[job.kind].clone(); worn.name = job.kind; cat.load(worn, BACK[look]); where = cat; } }
  let gift = null; // посылка, которую оставили у двери

  /* ---------- столб света у нужной двери ---------- */
  const glow = (() => { const c = document.createElement('canvas'); c.width = 4; c.height = 128; const g = c.getContext('2d'), q = g.createLinearGradient(0, 0, 0, 128); q.addColorStop(0, 'rgba(255,255,255,0)'); q.addColorStop(1, 'rgba(255,255,255,1)'); g.fillStyle = q; g.fillRect(0, 0, 4, 128); return new T.CanvasTexture(c); })();
  const light = o => new T.MeshBasicMaterial({ color: '#8dff5a', transparent: true, depthWrite: false, side: T.DoubleSide, toneMapped: false, fog: false, ...o });
  const mark = new T.Group(), beam = new T.Mesh(new T.CylinderGeometry(.55, .55, 26, 28, 1, true), light({ map: glow, opacity: .5 })), ring = new T.Mesh(new T.RingGeometry(.62, .8, 40), light({ opacity: .85 })), arrow = new T.Mesh(new T.ConeGeometry(.2, .42, 4), light({ opacity: 1, transparent: false }));
  beam.position.y = 13; ring.rotation.x = -PI / 2; ring.position.y = .07; arrow.rotation.x = PI; mark.add(beam, ring, arrow); mark.visible = false; scene.add(mark);

  /* ---------- табло и точка на карте ---------- */
  const box = document.querySelector('#job'), dot = document.querySelector('#map s'), icon = kind => `<svg viewBox="0 0 200 200" aria-hidden="true">${window.ITEMS[kind].draw}</svg>`;
  let t = 0, tick = 0, thanks = 0;
  const board = me => {
    if (thanks > 0) return; box.hidden = !job; if (!job) return; const q = place(job.id), m = hypot(q.x - me.x, q.z - me.z), html = `${icon(job.kind)}<b>${q.who}</b><p>${q.where}</p><em>${m < 1000 ? round(m) : 999} м</em>`; box.classList.remove('done'); if (box.dataset.now !== html) box.innerHTML = box.dataset.now = html;
  };

  const api = {
    list, place, get job() { return job; }, get done() { return done; }, get offers() { return offers; }, get gift() { return gift; }, mark,
    info: q => ({ ...place(q.id), far: round(hypot(place(q.id).x - P.x, place(q.id).z - P.z)) }),
    take(i) { if (job) return 'Сначала отнеси ту посылку, которая у тебя'; if (bag.add(offers[i].kind)) return 'В разделе «Сюжет» нет места'; job = offers[i]; thanks = 0; save(); return ''; },
    refuse() { if (!job) return; bag.take(job.kind); job = null; offer(); save(); },
    // можно ли отдать посылку прямо сейчас. beside — продавец, с которым кот стоит рядом
    near(me, beside) { if (!job) return null; const q = place(job.id); if (q.shop) return beside?.shop === q.shop ? q : null; return hypot(me.x - q.x, me.z - q.z) < 2 && Math.abs(me.y - q.y) < 1.4 ? q : null; },
    give() {
      const q = place(job.id), { kind, pay } = job, say = q.shop ? SHOP_THANKS[q.shop] : THANKS[floor(random() * THANKS.length)]; bag.take(kind); purse.add(pay); done++; job = null; offer(); save();
      if (!q.shop) { gift?.removeFromParent(); gift = shapes[kind].clone(); gift.position.set(q.x, q.y + .02, q.z); gift.rotation.y = .3; scene.add(gift); }
      box.innerHTML = box.dataset.now = `${window.coinArt.ember()}<b>+${pay} ${purse.word(pay)}</b><p>${q.who}: «${say}»</p>`; box.classList.add('done'); box.hidden = false; thanks = 6; return q;
    },
    update(dt, me, cat, look, ghost) {
      t += dt; wear(cat, look); if (worn) worn.visible = ghost < .5; if (thanks > 0) thanks -= dt; if ((tick -= dt) < 0) { tick = .2; board(me); }
      if (gift && hypot(gift.position.x - me.x, gift.position.z - me.z) > 40) { gift.removeFromParent(); gift = null; } // отошли далеко: посылку забрали в дом
      mark.visible = dot.dataset.on = !!job; dot.hidden = !job; if (!job) return;
      const q = place(job.id), seller = q.shop && sellers.list.find(s => s.shop === q.shop), inside = seller && world.rooms.here() === seller.rooms[0]; let x = q.x, y = q.y, z = q.z;
      if (inside) { const R = seller.rooms[0]; [x, z] = R.S.world(.55, -.55); y = R.S.y + R.y; } // внутри магазина показываем место у прилавка
      const near = hypot(x - me.x, z - me.z); mark.position.set(x, y, z); beam.visible = !inside; beam.material.opacity = .5 * Math.min(1, Math.max(.12, (near - 2) / 14)); arrow.visible = !inside; /* внутри стрелка закрыла бы имя продавца */ ring.scale.setScalar(1 + .12 * sin(t * 4)); arrow.position.y = 1.75 + .12 * sin(t * 3); arrow.rotation.y = t * 1.6;
      dot.style.transform = `translate(${((q.x / world.SIZE + .5) * 190).toFixed(1)}px,${((q.z / world.SIZE + .5) * 190).toFixed(1)}px)`;
    },
  };
  return api;
};
