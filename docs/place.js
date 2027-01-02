// Где остановился игрок. Каждые две секунды записываем место, время на часах, здоровье и героя,
// а когда страницу открыли заново, кот появляется там же, а не на площади.
// me — герой, api: hero() и choose(номер), hour(), setHour(час), move(x, y, z, поворот), cam(), solid(x, y, z) — стоит ли там стена, floorAt, lab, busy() — сейчас записывать нельзя
window.makePlace = (me, api) => {
  const KEY = 'dcm-place', { abs, hypot } = Math; let wait = 2, dry = null;
  const num = (...a) => a.every(v => Number.isFinite(v)), short = v => +v.toFixed(2);
  function save() {
    if (api.busy()) return; if (me.ground && !me.swim && !me.slip) dry = { x: short(me.x), y: short(me.y), z: short(me.z), lab: !!api.lab?.inside }; // в воде и на обрыве запоминаем последнее сухое и ровное место
    if (dry) try { SAVE.setItem(KEY, JSON.stringify({ ...dry, yaw: short(me.yaw), cam: short(api.cam()), hour: short(api.hour()), hp: Math.round(me.hp), hero: api.hero() })); } catch { /* память закрыта */ }
  }
  addEventListener('pagehide', save); document.addEventListener('visibilitychange', () => { if (document.hidden) save(); });
  return {
    save, update(dt) { if ((wait -= dt) < 0) { wait = 2; save(); } },
    load() { // true — кот стоит там, где был
      let s = null; try { s = JSON.parse(SAVE.getItem(KEY)); } catch { /* запись испортилась */ } if (!s || !num(s.x, s.y, s.z, s.yaw, s.hour, s.hp)) return false;
      api.setHour(((s.hour % 24) + 24) % 24); me.hp = Math.min(me.hp, Math.max(1, s.hp)); if (Number.isInteger(s.hero)) api.choose(s.hero);
      if (s.lab) { const L = api.lab; if (!L?.state.open) return false; L.enter(); const S = L.state; if (!S.beat && !S.boss && window.LAB.room(s.x, s.z) === 'arena') return true; /* посреди боя с Клыком не появляемся: начинаем от лестницы */ api.move(s.x, s.y, s.z, s.yaw); return true; }
      // мир мог измениться: вдруг там теперь стена или нет пола
      if (api.solid(s.x, s.y, s.z) || abs(api.floorAt(s.x, s.z, s.y + .3) - s.y) > .6) return false; api.move(s.x, s.y, s.z, s.yaw); return true;
    },
  };
};
