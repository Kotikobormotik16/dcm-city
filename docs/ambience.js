// Звуки природы: прибой, озеро, ветер, сверчки и птицы, а ещё шаги по траве, снегу, песку, дереву и камню.
// Записи настоящие, лежат в nature.js. Длинные звуки (море, ветер) играют по кругу, а мы только меняем громкость: ближе к морю — громче.
window.makeAmbience = (ctx, out) => {
  const { random, min, max } = Math, FILES = [window.NATURE, window.STORM, window.FARM].filter(Boolean), at = {}, home = {}, tapes = [], clamp = (x, a = 0, b = 1) => min(b, max(a, x)), any = (a, b) => a + random() * (b - a);
  /* громкость каждого звука, эти числа можно менять */
  const LEVEL = { sea: .5, lake: .55, wind: .42, cricket: .4, rain: .6, pour: .75 }, THUNDER = 1, STEP = { grass: .34, snow: .42, sand: .34, wood: .2, stone: .13 }, STRIDE = .85; // STRIDE — через сколько метров слышен шаг
  FILES.forEach((f, i) => { for (const k in f.at) { at[k] = f.at[k]; home[k] = i; } }); // home — в каком файле лежит звук
  const count = {}; for (const k in at) { const m = /^([a-z]+)\d+$/.exec(k); if (m) count[m[1]] = (count[m[1]] || 0) + 1; }
  let tape = false, loops = {}, last = {}, wait = 0, walked = 0, stroke = 0, bird = 4, gull = 9, air = true, wet = false, log = [];
  const ready = Promise.all(FILES.map(f => ctx.decodeAudioData(Uint8Array.from(atob(f.data), c => c.charCodeAt(0)).buffer))).then(list => {
    tapes.push(...list); tape = true; for (const k in LEVEL) { if (!at[k]) continue; const s = ctx.createBufferSource(), g = ctx.createGain(), [from, long] = at[k]; s.buffer = tapes[home[k]]; s.loop = true; s.loopStart = from; s.loopEnd = from + long; g.gain.value = 0; s.connect(g).connect(out); s.start(0, from + random() * long); loops[k] = g.gain; }
  });
  // один короткий звук: случайный из похожих, но не тот же, что в прошлый раз, и каждый раз чуть другой высоты
  function one(kind, gain, { rate = 1, side = 0 } = {}) {
    if (!tape || gain < .01 || !count[kind]) return; let i = Math.floor(random() * count[kind]); if (i === last[kind] && count[kind] > 1) i = (i + 1) % count[kind]; last[kind] = i;
    const [from, long] = at[kind + i], s = ctx.createBufferSource(), g = ctx.createGain(), p = ctx.createStereoPanner(); s.buffer = tapes[home[kind + i]]; s.playbackRate.value = rate * any(.9, 1.14); g.gain.value = gain * any(.75, 1.1); p.pan.value = side; s.connect(g).connect(p).connect(out); s.start(0, from, long); s.onended = () => p.disconnect(); log.push(kind); if (log.length > 400) log.shift();
  }
  return {
    ready, one, log, get levels() { return Object.fromEntries(Object.entries(loops).map(([k, g]) => [k, g.value])); },
    // q: speed — скорость, ground — стоит ли на земле, fell — с какой скоростью упал, swim, wade — насколько глубоко в воде, sprint, sneak — крадётся невидимым, floor() — по чему идёт,
    // sea и lake — близко ли вода (от 0 до 1), high — высота, night — ночь ли (от 0 до 1), snow — снег ли кругом, indoor — в доме ли (от 0 до 1), under — под землёй ли
    update(dt, q) {
      if (!tape) return;
      // шаги и приземление
      const soft = q.sneak ? .35 : 1;
      if (q.ground && !q.swim) {
        if (!air && q.speed > .6) { walked += q.speed * dt; if (walked > STRIDE * (q.sprint ? 1.7 : 1)) { walked = 0; q.wade > .08 ? one('drip', .22 * soft) : (k => one(k, STEP[k] * soft * (q.sprint ? 1.5 : 1)))(q.floor()); } } else if (q.speed <= .6) walked = STRIDE * .6;
        if (air) { const k = q.floor(); if (q.fell < -2.5 && q.wade < .08) one(k, STEP[k] * soft * clamp(-q.fell / 5, .6, 1.8), { rate: .85 }); }
      }
      air = !q.ground && !q.swim;
      // плюх в воду и гребки
      const inWater = q.swim || q.wade > .08; if (inWater && !wet) one('splash', clamp(.25 + -q.fell * .09, .25, .8)); wet = inWater;
      if (q.swim && (stroke -= dt) < 0) { stroke = q.speed > .5 ? any(.75, 1.05) : any(1.8, 2.6); one('drip', .3); }
      // длинные звуки: в доме они глухие и тихие, под землёй их нет совсем
      const open = q.under ? 0 : 1 - .8 * q.indoor;
      if ((wait -= dt) < 0) { wait = .2; const want = { sea: q.sea ** 1.6, lake: q.lake, wind: clamp(clamp((q.high - 14) / 55) * .9 + .07 + .4 * clamp((q.wind || 0) - .35)), rain: clamp(q.rain * 1.8) * (q.snow ? 0 : 1), pour: clamp(q.rain * 2.4 - 1.3) * (q.snow ? 0 : 1), cricket: q.night * (q.snow || q.rain > .05 ? 0 : 1) * (1 - .6 * q.sea) * (q.high > 30 ? .2 : 1) }; for (const k in loops) loops[k].setTargetAtTime(LEVEL[k] * want[k] * open, ctx.currentTime, .5); }
      // гром приходит позже молнии: близкий громкий и резкий, далёкий тихий и низкий
      for (let i = q.thunder.length; i--;) if (q.thunder[i].wait < 0) { const far = q.thunder.splice(i, 1)[0].far; one('thunder', THUNDER * (1.1 - far * .18) * (q.under ? .12 : 1 - .6 * q.indoor), { rate: 1.05 - far * .06, side: any(-.5, .5) }); }
      // птицы поют днём и не на снегу, чайки кричат у моря
      if ((bird -= dt) < 0) { bird = any(5, 14); if (q.night < .3 && !q.snow && q.rain < .05) one('bird', .3 * open * any(.4, 1), { side: any(-.8, .8) }); }
      if ((gull -= dt) < 0) { gull = any(9, 24); if (q.night < .5 && q.sea > .35) { const side = any(-.8, .8), n = 1 + Math.floor(random() * 3); for (let i = 0; i < n; i++) setTimeout(() => one('gull', .22 * open * q.sea, { side }), i * 430); } }
    },
  };
};
