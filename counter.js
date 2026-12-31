// Счётчик игроков: сколько людей играло и сколько играют сейчас.
// Числа хранит бесплатный сервис Abacus. Мы отправляем ему только «прибавь один»: ни имён, ни прогресса в игре.
// Работает только на сайте. Когда игра открыта с диска или её проверяет робот, никто не считается.
{
  const test = /[?&]count=test\b/.test(location.search), site = location.hostname === 'kotikobormotik16.github.io' && !/Headless/.test(navigator.userAgent);
  const NAME = test ? 'dcm-city-game-test' : 'dcm-city-game', SLOT = 10 * 60e3; // «сейчас» — это последние 10 минут
  const box = document.querySelector('#players');
  // hit прибавляет один, get только смотрит. Если сервис не ответил, игра просто работает без счётчика
  const ask = async (what, key) => { try { const r = await fetch(`https://abacus.jasoncameron.dev/${what}/${NAME}/${key}`, { signal: AbortSignal.timeout(8000), referrerPolicy: 'no-referrer', credentials: 'omit' }); return r.ok ? (await r.json()).value : r.status === 404 ? 0 : null; } catch { return null; } };
  // браузер помнит, что его уже посчитали: один игрок — один раз
  const once = (name, value) => { try { if (localStorage.getItem('dcm-count-' + name) === value) return false; localStorage.setItem('dcm-count-' + name, value); return true; } catch { return false; } };
  const slot = () => Math.floor(Date.now() / SLOT), day = () => new Date().toISOString().slice(0, 10);

  const show = async () => {
    const early = Date.now() % SLOT < 60e3, [now, before, all] = await Promise.all([ask('get', 'now-' + slot()), early ? ask('get', 'now-' + (slot() - 1)) : 0, ask('get', 'players')]);
    if (all === null || now === null) return; box.textContent = `Сейчас играют: ${Math.max(now, before || 0)} · Всего игроков: ${all}`; box.hidden = false;
  };
  const beat = async () => { if (window.dcm?.playing && !document.hidden && once('now', String(slot()))) await ask('hit', 'now-' + slot()); };
  if (test || site) {
    show(); setInterval(beat, 20e3); setInterval(() => { if (!document.querySelector('#menu').hidden && !document.hidden) show(); }, 60e3);
    document.querySelector('#go').addEventListener('click', async () => {
      ask('hit', 'launches'); if (once('player', '1')) ask('hit', 'players'); if (once('day', day())) ask('hit', 'day-' + day()); beat();
    }, { once: true }); // «Продолжить» после паузы — это та же кнопка, поэтому считаем только первое нажатие
  }
}
