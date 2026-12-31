// Искры — главная валюта города. Уголёк от первого костра на горе: огонь внутри него не гаснет.
// На земле искры не валяются: их зарабатывают. Здесь кошелёк со счётчиком в углу. Рисунок монеты — в coinart.js.

/* ---------- кошелёк: счётчик в углу. Он помнит монеты, даже если закрыть игру ---------- */
// endless — бесконечные искры для пробной версии: ничего не тратится, а настоящий счёт остаётся как был
window.makePurse = ({ endless = false } = {}) => {
  const KEY = 'dcm-sparks', box = document.querySelector('#coins'), about = document.querySelector('#about'); let have = 0, timer = 0;
  try { const s = JSON.parse(localStorage.getItem(KEY)); if (s) have = s.have || 0; } catch {} // память браузера
  box.innerHTML = window.coinArt.ember() + '<b></b>'; about.querySelector('i').innerHTML = window.coinArt.ember();
  const word = n => n % 10 === 1 && n % 100 !== 11 ? 'искра' : [2, 3, 4].includes(n % 10) && ![12, 13, 14].includes(n % 100) ? 'искры' : 'искр'; // 1 искра, 2 искры, 5 искр
  const show = () => { box.querySelector('b').textContent = endless ? '∞ искр' : `${have} ${word(have)}`; }; show();
  return {
    get have() { return endless ? Infinity : have; }, get text() { return endless ? '∞' : String(have); }, word,
    // получить искры (n больше нуля) или потратить (n меньше нуля). Если искр не хватает, вернёт false
    add(n) {
      if (endless) { box.classList.remove('jump'); void box.offsetWidth; box.classList.add('jump'); return true; }
      if (have + n < 0) return false; const first = !have && n > 0; have += n; try { localStorage.setItem(KEY, JSON.stringify({ have })); } catch {}
      show(); box.classList.remove('jump'); void box.offsetWidth; box.classList.add('jump');
      if (first) { about.classList.add('on'); clearTimeout(timer); timer = setTimeout(() => about.classList.remove('on'), 11000); } return true;
    },
  };
};
