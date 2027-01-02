// Звук в игре. Остальной код просит: SOUND.cry('felix', 'jump') или SOUND.say('klyk', 'Стойте!', { x, y, z }), а здесь решаем, насколько это громко.
// Браузер разрешает звук только после первого нажатия, поэтому всё включает кнопка «Играть».
{
  const KEY = 'dcm-mute', FAR = 26, NEAR = 3; // дальше FAR метров не слышно, ближе NEAR — в полную громкость
  const PICK = { felix: 0, purga: 1, kogot: 1, alex: 0, kitten: 1, klyk: 2 }; // какой голос из трёх выбран
  const NAMES = { 'Уголёк': 'felix', 'Пурга': 'purga', 'Коготь': 'kogot', 'Алекс': 'alex', 'Звёздочка': 'kitten', 'Котёнок': 'kitten', 'Клык': 'klyk' };
  const LOUD = 1.7; // общая громкость
  // ограничитель: тихое делает слышнее, а слишком громкое прижимает, чтобы не хрипело
  const mixer = ctx => { const g = ctx.createGain(), c = ctx.createDynamicsCompressor(); c.threshold.value = -14; c.knee.value = 8; c.ratio.value = 8; c.attack.value = .002; c.release.value = .12; g.gain.value = LOUD; g.connect(c).connect(ctx.destination); return g; };
  const ear = { x: 0, y: 0, z: 0, yaw: 0 }, last = {}, pitch = {}, log = []; let ctx = null, main = null, voice = null, nature = null, mute = false, held = false;
  try { mute = localStorage.getItem(KEY) === '1'; } catch { /* память закрыта */ }
  const nameOf = who => NAMES[who] || who, voiceFor = (who, id) => { const k = nameOf(who), v = window.VOICE.voiceOf(k, PICK[k]) || window.VOICE.voiceOf('folk'); if (id === undefined) return v; return { ...v, rate: v.rate * (pitch[k + id] ??= .88 + Math.random() * .26) }; }; // у каждого жителя и пса своя высота голоса
  // откуда звук: чем дальше, тем тише, а если сбоку — громче в ту сторону
  function place(at) {
    if (!at) return { gain: 1, where: main }; const dx = at.x - ear.x, dz = at.z - ear.z, far = Math.hypot(dx, dz, (at.y || 0) - ear.y); if (far > FAR) return null;
    const pan = ctx.createStereoPanner(); pan.pan.value = far < .5 ? 0 : .7 * (dx * Math.cos(ear.yaw) - dz * Math.sin(ear.yaw)) / far; pan.connect(main); setTimeout(() => pan.disconnect(), 9000); return { gain: ((FAR - far) / (FAR - Math.min(NEAR, far))) ** 2, where: pan };
  }
  // один зверь не мяукает чаще, чем раз в gap секунд
  const soon = (key, gap) => { const now = performance.now() / 1000; if (now - (last[key] ?? -99) < gap) return true; last[key] = now; return false; };
  const ok = () => ctx && voice && !mute && !held;
  window.SOUND = {
    log, ear, mixer, get mute() { return mute; }, get ready() { return !!voice; },
    async start() { // зовёт кнопка «Играть»
      if (ctx) return ctx.resume(); ctx = new AudioContext(); main = mixer(ctx); if (mute) main.gain.value = 0;
      if (!window.MEOW) await window.loadLater('meow.js'); const v = window.makeVoice(ctx, main); await v.ready; voice = v;
      if (!window.NATURE) await window.loadLater('nature.js'); if (!window.STORM) await window.loadLater('storm.js').catch(() => {}); if (!window.FARM) await window.loadLater('farm.js').catch(() => {}); const a = window.makeAmbience(ctx, main); await a.ready; nature = a;
    },
    get nature() { return nature; }, world(dt, state) { if (nature && !held) nature.update(dt, state); }, // природа и шаги: main.js каждый кадр рассказывает, где кот и что делает
    toggle() { mute = !mute; if (main) main.gain.value = mute ? 0 : LOUD; try { localStorage.setItem(KEY, mute ? '1' : '0'); } catch { /* память закрыта */ } return mute; },
    hold(on) { if (on === held) return; held = on; if (ctx) on ? ctx.suspend() : ctx.resume(); }, // пауза: звук замирает вместе с игрой
    // одно «мяу»: kind — hello, jump, hit, hurt, power, tired, purr. id — номер жителя или пса, gap — не чаще, чем раз в столько секунд
    // звук природы из одного места: чем дальше, тем тише. far — откуда его уже не слышно
    spot(kind, at, gain = 1, { gap = 0, far = FAR, rate = 1 } = {}) { if (!ok() || !nature) return; const dx = at.x - ear.x, dz = at.z - ear.z, d = Math.hypot(dx, dz, (at.y || 0) - ear.y); if (d > far || gap && soon('spot' + kind, gap)) return; nature.one(kind, gain * (1 - Math.max(0, d - NEAR) / far) ** 2, { rate, side: d < .5 ? 0 : .7 * (dx * Math.cos(ear.yaw) - dz * Math.sin(ear.yaw)) / d }); },
    cry(who, kind, { at, id, gap = .35, gain = 1 } = {}) { if (!ok() || soon(nameOf(who) + (id ?? '') + (kind === 'hurt' || kind === 'tired' ? '!' : ''), gap)) return; const p = place(at); if (!p) return; log.push([nameOf(who), kind]); voice.cry(voiceFor(who, id), kind, p.gain * gain, p.where); },
    // реплика: late — начать не сразу, а через столько секунд
    say(who, text, at, late = 0) { if (!ok() || !text) return; const p = place(at); if (!p) return; log.push([nameOf(who), 'say', text.slice(0, 24)]); voice.say(voiceFor(who), text, p.gain, p.where, late); },
    // разговор в окошке: сначала мяукает герой (его ответ), потом собеседник
    talk(who, text, me, answer) { if (!ok()) return; voice.stop(); if (answer) this.say(me, answer); this.say(who, text, null, answer ? 1.1 : .1); },
  };
}
