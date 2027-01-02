// Как герой падает без сил. У каждого по-своему, t — секунды от начала. Из чего складывается поза, написано в начале tricks.js.
// lift — поднять или опустить всего кота. fall — насколько кот уже лежит на боку (0 — стоит, 1 — лежит), peek — подглядывает одним глазом.
{
  const { sin, min, max, PI, exp } = Math, clamp = (x, a = 0, b = 1) => min(b, max(a, x)), mix = (a, b, t) => a + (b - a) * t, ss = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
  const bump = (t, a, b, c, d) => ss(a, b, t) * (1 - ss(c, d, t)), tip = (a, b, t) => clamp((t - a) / (b - a)) ** 2.4; // tip — падает всё быстрее и быстрее, как в жизни
  const bounce = (t, at, k) => t < at ? 0 : k * exp(-(t - at) * 9) * Math.abs(sin((t - at) * 17)); // подпрыгнул от удара об пол
  const seated = (k, P = window.CAT_POSES.sit()) => { P.y *= k; P.hip *= k; P.deep *= k; P.chest *= k; for (const n in P.feet) { const f = P.feet[n]; for (const q in f) f[q] *= k; } return P; }; // k — насколько сидит
  window.FAINT = {
    // Уголёк: настоящий актёр. Садится, прижимает лапу ко лбу, валится на бок, а потом подглядывает: все видели?
    felix: { thud: 1.72, pose(t) {
      const fall = tip(1.25, 1.72, t), up = bump(t, .25, .6, 1.2, 1.5), P = seated(ss(0, .35, t) * (1 - fall)), peek = bump(t, 2.5, 2.7, 3.2, 3.35), swoon = up * sin((t - .3) * 5);
      if (up > .01) P.feet.fR = { z: mix(-.06, .2, up), y: .6 * up, curl: -1.7 * up, out: -.16 * up };
      P.neck = [-.12 * up + .1 * fall - .14 * peek, .12 * swoon, .1 * up]; P.head = [-.12 * up - .12 * peek, .14 * swoon, .24 * up]; P.tail = .8 * up - .5 * fall; P.lift = bounce(t, 1.72, .06) - .03 * fall;
      P.fall = fall; P.shut = ss(.3, .5, t); P.peek = peek; return P;
    } },
    // Пурга: кружится голова, глаза собираются в кучку, и она шлёпается на живот пушистым блинчиком
    purga: { thud: 1.45, pose(t) {
      const k = ss(0, .3, t), flat = tip(1.1, 1.45, t), sway = sin(t * 5.2) * k * (1 - flat), b = bounce(t, 1.45, .06);
      const leg = (s, front) => ({ z: (front ? .24 : -.26) * flat + .03 * sway * s, y: .015 * flat, out: .12 * k + .62 * flat, push: front ? 0 : .9 * flat });
      return { y: -.05 * k * (1 - flat) - .315 * flat + b, hip: .02 * flat, chest: .06 * flat, bend: .28 * sway, tail: -.3 * k - .5 * flat, neck: [.12 * k + .36 * flat, .35 * sway, .1 * sway], head: [.05 * k + .06 * flat, .2 * sway, .32 * sway + .1 * flat], cross: bump(t, .15, .4, 1.4, 1.5), shut: ss(1.42, 1.52, t), jaw: .22 * flat, feet: { fL: leg(1, true), fR: leg(-1, true), hL: leg(1, false), hR: leg(-1, false) } };
    } },
    // Коготь: не сдаётся. Колени подгибаются, он упирается железной лапой, дрожит, почти встаёт… и рушится
    kogot: { thud: 2.1, shake: 1, pose(t) {
      const drop = ss(0, .3, t), rise = bump(t, .75, 1.3, 1.5, 1.72), fall = tip(1.72, 2.1, t), low = drop * (1 - .7 * rise) * (1 - fall), try_ = bump(t, .5, .7, 1.55, 1.75), twitch = t > 2.5 ? max(0, sin((t - 2.5) * 24)) * (t < 2.9 ? 1 : 0) : 0;
      return { y: -.16 * low, lift: bounce(t, 2.1, .06) - .03 * fall, hip: .22 * low, chest: .26 * low, shake: .7 * try_, tail: -.3 * drop, neck: [.34 * low - .1 * rise, -.1 * try_, 0], head: [.1 * low - .1 * rise, 0, .07 * sin(t * 7) * try_], shut: max(.45 * drop, ss(1.75, 2, t)), jaw: .3 * try_ + .15 * fall, fall, feet: fall > .5 ? { fL: { z: .12, y: .1 }, fR: { z: .12 + .06 * twitch, y: .1 + .09 * twitch, curl: .5 * twitch } } : { fR: { z: .12 * drop * (1 - fall), y: .1 * fall, out: .08 * drop }, fL: { z: -.1 * low, y: .05 * low + .1 * fall, curl: .7 * low } } };
    } },
    // Алекс: тихо садится, закрывает глаза и медленно валится набок, как дощечка. Даже поза не меняется
    alex: { thud: 1.9, pose(t) {
      const fall = tip(.8, 1.9, t), P = seated(ss(0, .4, t)); P.y *= 1 - fall; P.lift = bounce(t, 1.9, .05) - .1 * fall; for (const n of ['hL', 'hR']) P.feet[n].out *= 1 - fall; P.neck = [.06 + .22 * ss(.4, .8, t) * (1 - fall), 0, 0]; P.head = [.1 * ss(.4, .8, t), 0, .05 * sin(t * 3) * (1 - fall)]; P.tail = -.3 + .9 * bump(t, 1.9, 2.05, 2.1, 2.7); P.shut = ss(.35, .8, t); P.fall = fall; return P;
    } },
  };
}
