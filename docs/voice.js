// Голоса зверей. Это записи настоящих кошек и псов из файла meow.js, а здесь решаем, кто, когда и как мяукает.
// Один и тот же «мяу» можно проиграть быстрее (выйдет тоньше) или медленнее (выйдет ниже): так из одной кошки получаются разные герои.
{
  const { min, max, floor, random, sqrt } = Math, clamp = (x, a, b) => min(b, max(a, x)), any = (a, b) => a + random() * (b - a), one = list => list[floor(random() * list.length)], row = (name, n) => Array.from({ length: n }, (_, i) => name + i);
  /* ---------- голоса: у каждого героя три на выбор ----------
     cat — какие записи берём, rate — во сколько раз быстрее их играем (больше — тоньше голос) */
  const VOICES = {
    felix: { name: 'Уголёк', list: [
      { name: 'Звонкий', about: 'кошка Суши: бодрая и громкая', cat: row('ug', 7), rate: 1 },
      { name: 'Хитрый', about: 'тягучее «мя-я-у» вниз', cat: row('fall', 3), rate: .9 },
      { name: 'Охотник', about: 'ниже и серьёзнее', cat: row('low', 4), rate: 1.02 }] },
    purga: { name: 'Пурга', list: [
      { name: 'Снежная', about: 'чистый и жалобный', cat: row('five', 4), rate: 1 },
      { name: 'Дикая', about: 'резкий, с характером', cat: ['one6', 'one7', 'one8'], rate: 1.1 },
      { name: 'Нежная', about: 'мягкий и певучий', cat: ['one2', 'one4', 'one5'], rate: .96 }] },
    kogot: { name: 'Коготь', list: [
      { name: 'Громила', about: 'очень низкий и злой', cat: row('angry', 4), rate: .66 },
      { name: 'Капитан', about: 'громко требует рыбу', cat: row('food', 6), rate: .7 },
      { name: 'Старый пират', about: 'скрипучий и ворчливый', cat: ['long0', 'wail0', 'wail1'], rate: .74 }] },
    alex: { name: 'Алекс', list: [
      { name: 'Тень', about: 'недовольный и тихий', cat: row('wail', 3), rate: 1.04, soft: .85 },
      { name: 'Быстрый', about: 'короткие «мяк!»', cat: ['one9', 'one10', 'one11'], rate: 1.08 },
      { name: 'Ленивый', about: 'медленный и сонный', cat: ['one0', 'one1', 'one3'], rate: .84 }] },
    kitten: { name: 'Звёздочка', list: [
      { name: 'Малыш', about: 'настоящие маленькие котята', cat: row('kit', 6), rate: 1 },
      { name: 'Милый', about: 'тонкий и нежный', cat: row('cute', 3), rate: 1.02 },
      { name: 'Плюшевый', about: 'чуть ниже, с колокольчиком', cat: row('five', 4), rate: 1.5 }] },
    klyk: { name: 'Клык', dog: true, list: [
      { name: 'Хозяин', about: 'большой и низкий', cat: row('bark', 11).slice(2, 6), rate: .6 },
      { name: 'Ворчун', about: 'хриплый, рычит', cat: ['bark9', 'bark7', 'bark1'], rate: .68 },
      { name: 'Гром', about: 'резкий и гулкий', cat: ['bark0', 'bark6', 'bark8'], rate: .55 }] },
  };
  // остальные звери: один набор на всех, но у каждого чуть-чуть своя высота
  const OTHERS = {
    folk: { name: 'Жители', cat: ['one0', 'one2', 'one4', 'one5', 'one6', 'one7', 'one8', 'one9', 'one10'], rate: 1 },
    dog: { name: 'Псы-полицейские', dog: true, cat: ['bark0', 'bark2', 'bark3', 'bark4', 'bark7', 'bark8'], rate: .85 },
    mouse: { name: 'Мышь', cat: row('mouse', 6), rate: 1, mouse: true },
  };
  // настроение фразы узнаём по знакам и словам: спрашивает, радуется, злится, грустит или просто говорит
  const moodOf = text => /[?]/.test(text) ? 'ask' : /злю|разозл|хватит|прочь|стоять|брысь|не пущу|главный|ррр|гр-р/i.test(text) ? 'angry' : /…|\.\.\./.test(text) ? 'sad' : /[!]/.test(text) ? 'glad' : 'calm';
  // разговор: живая кошка не мяукает на каждое слово. Одно целое «мяу» на реплику, а если она длинная — второе в конце, с настроением последней фразы
  const beats = text => { const parts = (text.match(/[^.!?…]+[.!?…]*/g) || [text]).map(q => q.trim()).filter(q => /[а-яё]/i.test(q)); const first = { mood: moodOf(parts[0] || text), part: 0 }; return text.length > 55 && parts.length > 1 ? [first, { mood: moodOf(parts.at(-1)), part: parts.length - 1 }] : [first]; };
  const voiceOf = (who, n = 0) => { const q = VOICES[who]; return q ? { ...q.list[n], dog: q.dog } : OTHERS[who]; };

  // makeVoice — рот: включает звук. say — фраза, cry — одно «мяу», stop — замолчать. out — куда звучать
  window.makeVoice = (ctx, out) => {
    let live = [], tape = null, last = ''; const at = window.MEOW.at;
    const ready = ctx.decodeAudioData(Uint8Array.from(atob(window.MEOW.data), c => c.charCodeAt(0)).buffer).then(b => { tape = b; });
    // кусочек записи: name — какой, t — через сколько секунд, time — сколько звучит, rate и to — скорость в начале и в конце
    function play(name, { t = 0, time = 9, rate = 1, to = rate, gain = 1, where = out } = {}) {
      if (!tape) return 0; const [from, long] = at[name], mid = (rate + to) / 2, d = min(time, long / mid), start = ctx.currentTime + .01 + t, s = ctx.createBufferSource(), g = ctx.createGain(), fade = min(.07, d * .35);
      s.buffer = tape; s.playbackRate.setValueAtTime(rate, start); s.playbackRate.linearRampToValueAtTime(to, start + d); g.gain.setValueAtTime(0, start); g.gain.linearRampToValueAtTime(gain, start + .006); g.gain.setValueAtTime(gain, start + d - fade); g.gain.linearRampToValueAtTime(0, start + d);
      s.connect(g).connect(where); s.start(start, from, long + .05); s.stop(start + d + .02); live.push(s); s.onended = () => { live = live.filter(q => q !== s); g.disconnect(); }; return d;
    }
    const pick = v => { let n = one(v.cat); for (let i = 0; i < 4 && n === last; i++) n = one(v.cat); return last = n; }; // два раза подряд одно и то же «мяу» не берём
    const CRY = {
      hello(v, r, o) { if (v.dog) { const d = play(pick(v), { rate: r, ...o }); play(pick(v), { ...o, rate: r * .96, t: d + .09 }); } else play(pick(v), { rate: r, ...o }); },
      jump(v, r, o) { v.dog ? play(pick(v), { rate: r * 1.15, time: .14, ...o }) : v.mouse ? play(pick(v), { ...o, rate: r * 1.15 }) : random() < .5 ? play('trill0', { ...o, rate: clamp(r, .7, 1.6), to: clamp(r, .7, 1.6) * 1.2, gain: o.gain * 1.3 }) : play(pick(v), { ...o, rate: r * 1.08, to: r * 1.3, time: .42 }); }, // то «мрр-р!», то короткое «мяв!» вверх
      hit(v, r, o) { if (v.dog || v.mouse) return play(pick(v), { ...o, rate: r * 1.15, time: .3 }); if (random() < .6) play(pick(v), { ...o, rate: r * 1.15, to: r * .95, time: .42, gain: o.gain * 1.25 }); else { play(one(['hiss4', 'hiss5']), { ...o, rate: sqrt(r), time: .45, gain: o.gain * 1.1 }); play(pick(v), { ...o, rate: r * 1.2, time: .25, t: .12 }); } },
      hurt(v, r, o) { play(pick(v), { rate: r * (v.dog ? 2.1 : 1.45), to: r * (v.dog ? 1.5 : 1.05), time: .55, ...o, gain: o.gain * 1.25 }); },
      power(v, r, o) { if (v.dog) { play('long0', { ...o, rate: r * .62, to: r * .7, time: 1.1, gain: o.gain * 1.2 }); play(pick(v), { ...o, rate: r, t: 1.05 }); } else { play(one(['hiss4', 'hiss5']), { ...o, rate: sqrt(r), time: .4, gain: o.gain * .7 }); play(pick(v), { ...o, rate: r * .9, to: r * 1.2, time: .7, t: .26 }); } },
      tired(v, r, o) { play(v.dog ? 'howl0' : pick(v), { ...o, rate: r * (v.dog ? 1.1 : .9), to: r * (v.dog ? .8 : .62), gain: o.gain * .8 }); },
      purr(v, r, o) { v.dog ? play('long0', { ...o, rate: r * .55, time: 1.8, gain: o.gain * .8 }) : play(one(['purr0', 'purr1']), { ...o, rate: clamp(r, .75, 1.35) }); },
    };
    // «мяу» с настроением: записи звучат целиком, меняется только высота в конце и громкость
    const two = (v, r, o, gap) => { const d = play(pick(v), { ...o, rate: r }); return d + gap + play(pick(v), { ...o, rate: r * .97, t: (o.t || 0) + d + gap }); };
    const MOOD = {
      calm: (v, r, o) => play(pick(v), { ...o, rate: r, gain: o.gain * .85 }),
      ask: (v, r, o) => play(pick(v), { ...o, rate: r, to: r * 1.14 }),
      glad: (v, r, o) => v.dog ? two(v, r * 1.06, o, .1) : play(pick(v), { ...o, rate: r * 1.06 }),
      sad: (v, r, o) => play(v.dog ? 'howl0' : pick(v), { ...o, rate: r * .93, to: r * .84, gain: o.gain * .65 }),
      angry(v, r, o) { if (v.dog) { const d = play('long0', { ...o, rate: r * .62, time: 1.1 }); return d + play(pick(v), { ...o, rate: r, t: (o.t || 0) + d }); } play(one(['hiss4', 'hiss5']), { ...o, rate: sqrt(r), time: .35, gain: o.gain * .55 }); return .28 + play(pick(v), { ...o, rate: r * .96, t: (o.t || 0) + .28 }); },
    };
    return {
      ready, play, mood(v, kind, gain = 1, where = out) { MOOD[kind](v, v.rate * any(.97, 1.04), { gain: gain * (v.soft || 1), where }); },
      cry(v, kind, gain = 1, where = out) { CRY[kind](v, v.rate * any(.96, 1.05), { gain: gain * (v.soft || 1), where }); },
      // вернёт, когда какое «мяу» прозвучит: [{ t, mood, part }]
      say(v, text, gain = 1, where = out, late = 0) { let t = late; return beats(text).map(q => { const d = MOOD[q.mood](v, v.rate * any(.97, 1.04), { t, gain: gain * (v.soft || 1), where }) || .5, now = { ...q, t }; t += d + any(.7, 1); return now; }); },
      stop() { for (const s of live) try { s.stop(); } catch { /* уже замолчал */ } live = []; },
    };
  };
  window.VOICE = { VOICES, OTHERS, voiceOf, beats, moodOf };
}
