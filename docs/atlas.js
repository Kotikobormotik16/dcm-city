// Значки на карте: магазины и дом игрока. На маленькой карте они в углу экрана, а кнопка M открывает большую карту с названиями.
window.makeAtlas = world => {
  if (!world.chart) return null; const { ITEMS } = window, $ = q => document.querySelector(q), map = $('#map i'), big = $('#atlas');
  const HOUSE = '<path d="M100 16L188 96H164V178H36V96H12Z" fill="#ffc23d" stroke="#1a1408" stroke-width="14" stroke-linejoin="round"/>';
  // значок, цвет кружка и что там делают
  const SHOPS = { 'КОСТОЧКА': ['bone', '#a5673f', 'мясо и косточки'], 'РЫБНЫЙ ПИР': ['fish', '#3f79a8', 'рыба'], 'ПОЛНАЯ МИСКА': ['soup', '#6a6f7c', 'готовая еда и повар'], 'МЯЧИКИ': ['ball', '#a8893c', 'мячи для дома'], 'ЛАПА ПОМОЩИ': ['kit', '#3e8f74', 'аптечки'], 'СТАЛЬНАЯ ЛАПА': ['iron_felix', '#a14a42', 'перчатки на когти'], 'КОГТЕТОЧКИ': ['post', '#6d8a45', 'когтеточки для дома'], 'МЯГКИЙ БОК': ['bed', '#5a72a8', 'лежанки и диваны'], 'НЮХ-ПОЧТА': ['letter', '#8a5fa8', 'посылки'] };
  const spots = world.rooms.rooms.filter(R => R.kind === 'shop' && SHOPS[R.shop]).map(R => ({ x: R.S.x, z: R.S.z, name: R.name.slice(1, -1), art: ITEMS[SHOPS[R.shop][0]].draw, color: SHOPS[R.shop][1], text: SHOPS[R.shop][2] }));
  const own = world.kit.places.own; spots.push({ x: own.x, z: own.z, name: 'Мой дом', art: HOUSE, color: '', text: 'мебель и отдых' });
  for (const s of world.kit.places.stops) spots.push({ x: s.x, z: s.z, name: `Повозки: ${s.name.toLowerCase()}`, art: '<ellipse cx="108" cy="118" rx="58" ry="42" fill="#d9d4cc"/><circle cx="62" cy="78" r="26" fill="#d9d4cc"/><circle cx="62" cy="78" r="15" fill="#dca0a0"/><path d="M72 92L20 126L70 146Z" fill="#d9d4cc"/><circle cx="22" cy="126" r="8" fill="#d98d8d"/><circle cx="56" cy="114" r="7" fill="#111"/><path d="M164 126C190 126 192 92 176 78" fill="none" stroke="#dca0a0" stroke-width="10" stroke-linecap="round"/>', color: '#6b5236', text: 'мыши довезут' });
  const pin = q => { const u = (q.x / world.SIZE + .5) * 100, v = (q.z / world.SIZE + .5) * 100; return `<span class="pin${q.color ? '' : ' own'}" style="left:${u.toFixed(2)}%;top:${v.toFixed(2)}%;${q.color ? `background:${q.color}` : ''}"><svg viewBox="0 0 200 200" aria-hidden="true">${q.art}</svg></span>`; }, pins = spots.map(pin).join('');
  map.insertAdjacentHTML('beforeend', pins); let drawn = false;
  return {
    spots, get open() { return !big.hidden; },
    show(on) {
      if (on && !drawn) { drawn = true; big.querySelector('i').append(world.drawChart(720)); big.querySelector('i').insertAdjacentHTML('beforeend', pins); big.querySelector('ul').innerHTML = spots.map(q => `<li><span class="pin${q.color ? '' : ' own'}" style="${q.color ? `background:${q.color}` : ''}"><svg viewBox="0 0 200 200" aria-hidden="true">${q.art}</svg></span><b>${q.name}</b><em>${q.text}</em></li>`).join(''); }
      big.hidden = !on;
    },
    // стрелка игрока и зелёная точка посылки на большой карте
    update(me, job) { if (big.hidden) return; const put = (el, x, z, more = '') => { el.style.left = (x / world.SIZE + .5) * 100 + '%'; el.style.top = (z / world.SIZE + .5) * 100 + '%'; el.style.transform = more; }; put(big.querySelector('u'), me.x, me.z, `rotate(${(180 - me.yaw * 180 / Math.PI).toFixed(1)}deg)`); const s = big.querySelector('s'); s.hidden = !job; if (job) put(s, job.x, job.z); },
  };
};
