// Внешность собаки-полицейского. Всё, что можно менять, лежит в списках ниже.
// Этим файлом пользуются и игра, и конструктор: какого пса собрал, такой и бегает в игре.

/* ---------- из чего можно собрать пса ---------- */
window.DOG = {
  // окрас: [название, тёмная шерсть (от, до), светлая шерсть (от, до)]
  coats: [
    ['Чёрный и рыжий', [[.010, .009, .008], [.035, .026, .02]], [[.30, .135, .045], [.50, .27, .11]]],
    ['Чёрный и каштановый', [[.007, .007, .009], [.022, .02, .022]], [[.24, .075, .02], [.40, .15, .05]]],
    ['Серый и белый', [[.04, .045, .055], [.13, .14, .16]], [[.58, .58, .56], [.92, .92, .89]]],
    ['Коричневый и белый', [[.10, .035, .012], [.24, .095, .035]], [[.60, .56, .49], [.93, .89, .82]]],
    ['Чёрный и белый', [[.009, .009, .011], [.03, .028, .03]], [[.60, .58, .55], [.93, .91, .88]]],
    ['Песочный', [[.25, .13, .05], [.44, .26, .11]], [[.55, .44, .29], [.80, .70, .52]]],
    ['Полночь и серебро', [[.010, .018, .055], [.03, .05, .13]], [[.30, .36, .46], [.62, .69, .80]]],
    ['Рыжий и белый', [[.34, .10, .02], [.58, .22, .055]], [[.62, .57, .50], [.94, .90, .83]]],
    ['Серый волк', [[.022, .021, .022], [.09, .086, .083]], [[.20, .175, .15], [.50, .46, .40]]],
  ],
  marks: ['Чепрак', 'Подпалины', 'Маска', 'Пятна', 'Тигровый', 'Одного цвета', 'Колли'],
  ears: ['Стоят', 'Одно согнуто', 'Кончики вниз', 'Висят'],
  tails: ['Висит', 'Колечком', 'Короткий', 'Вверх'],
  eyes: [['Карие', '#8a5220', '#2c1407'], ['Янтарные', '#c98a1e', '#6a3206'], ['Голубые', '#a9d2ea', '#3b6f9e'], ['Зелёные', '#93a653', '#3a4d1c'], ['Красные', '#ff5a3a', '#7a0c06'], ['Серые', '#c3ccd4', '#4a5663']],
  hats: ['Без шапки', 'Фуражка', 'Берет', 'Шлем', 'Соломенная'],
  faces: ['Ничего', 'Тёмные очки', 'Визор', 'Шрам'],
  collars: ['Звезда', 'Шипы', 'Бандана', 'Красный ошейник'],
  // жилет: [название, ткань, полоса с надписью, буквы и кант, светится ли]
  vests: [['Синий', '#17336b', '#0c1c40', '#ffffff'], ['Чёрный', '#1d2025', '#0b0c0f', '#ffffff'], ['Красный', '#8f1d18', '#4d0c0a', '#ffffff'], ['Оранжевый', '#d9680f', '#2a2d31', '#ffe27a'], ['Зелёный', '#3c4a2a', '#20290f', '#e9e4c4'], ['Неоновый', '#11151d', '#070a10', '#37f0ff', true], ['Без жилета']],
  // трюки: [название, имя в tricks.js]
  tricks: [['Воет', 'howl'], ['Бьёт о землю', 'slam'], ['Отдаёт честь', 'salute'], ['Ловит хвост', 'chase'], ['Роет землю', 'dig']],
  // пёс по умолчанию. Он и живёт в игре
  look: { coat: 0, mark: 0, ear: 0, tail: 0, eye: 0, hat: 0, face: 0, collar: 0, vest: 6, text: 'ПОЛИЦИЯ', muz: 1, wide: 1, earLen: 1, cheek: 1, head: 1, body: 1, fluff: 1, eyeSize: 1, angry: .3, trick: 2 },
  // Сохранённые псы: где живут и как выглядят
  saved: [
    { name: 'Иней', kind: 'хаски', place: 'Горы', look: { coat: 2, mark: 2, tail: 1, eye: 2, collar: 2, muz: .84, cheek: 1.12, earLen: .82, body: 1.06, fluff: 1.4, eyeSize: 1.05, angry: .35, trick: 0 } },
    { name: 'Клык', kind: 'волк', place: 'Главный босс в миссии', look: { coat: 8, eye: 1, face: 3, collar: 1, muz: 1.04, cheek: 1.18, earLen: .86, body: 1.08, fluff: 1.5, angry: .85, trick: 1 } },
    { name: 'Капитан', kind: 'доберман', place: 'Город', look: { coat: 1, mark: 1, tail: 2, eye: 1, hat: 1, muz: 1.06, wide: .86, earLen: 1.1, cheek: .88, body: .92, fluff: .4, angry: .7, trick: 2 } },
    { name: 'Кекс', kind: 'дворняга', place: 'Город', look: { coat: 7, ear: 1, tail: 1, collar: 0, muz: .84, earLen: .85, cheek: 1.05, body: .95, fluff: .95, eyeSize: 1.2, angry: .15, trick: 3 } },
    { name: 'Трактор', kind: 'колли', place: 'Ферма', look: { coat: 4, mark: 6, ear: 2, collar: 0, muz: .92, earLen: .8, body: .96, fluff: 1.35, eyeSize: 1.15, angry: .15, trick: 4 } },
  ],
  // пределы ползунков
  limits: { muz: [.35, 1.15], wide: [.75, 1.35], earLen: [.55, 1.3], cheek: [.8, 1.3], head: [.88, 1.2], body: [.82, 1.3], fluff: [.35, 1.7], eyeSize: [.8, 1.4], angry: [0, 1] },
  // Проверяем чужие настройки: лишнее выбрасываем, слишком большие числа уменьшаем
  clean(from = {}) {
    const o = { ...this.look }, lists = { coat: 'coats', mark: 'marks', ear: 'ears', tail: 'tails', eye: 'eyes', hat: 'hats', face: 'faces', collar: 'collars', vest: 'vests', trick: 'tricks' };
    for (const k in o) {
      const v = from?.[k]; if (typeof v !== typeof o[k] || Number.isNaN(v)) continue;
      if (k === 'text') o[k] = v.slice(0, 10); else if (lists[k]) o[k] = this[lists[k]][v] ? v : o[k]; else o[k] = Math.min(this.limits[k][1], Math.max(this.limits[k][0], v));
    }
    return o;
  },
  // Конструктор передаёт пса в игру через адрес страницы: index.html#dog=…
  fromAddress() { try { return this.clean(JSON.parse(decodeURIComponent(location.hash.match(/#dog=(.+)/)[1]))); } catch { return this.clean(); } },
};

/* ---------- лепим пса ---------- */
// fine — густота шерсти: 1 — вся, меньше — быстрее собирается
window.makeDogBody = (T, SUN, look, fine = 1, tape) => window.makeBeast(T, SUN, ({ L, max, min, abs, sin, cos, PI, floor, clamp, mix, ss, n3, norm, cap, ell, smin, smax, chain, curve, lerp3, eyeE, socket, eye }) => {
  const D = window.DOG, o = D.clean(look), coat = D.coats[o.coat], vestKind = D.vests[o.vest], dressed = vestKind.length > 1;
  const w = o.body, lw = mix(1, w, .75), wx = p => [p[0] * mix(1, w, .8), p[1], p[2]];
  const FRONT = [[.11, .6, .28], [.115, .36, .21], [.11, .09, .29]].map(wx), HIND = [[.11, .58, -.33], [.125, .37, -.24], [.12, .22, -.46], [.12, .075, -.42]].map(wx);
  const sideOf = (p, s) => [p[0] * s, p[1], p[2]];
  const mz = v => v < .5 ? v : .5 + (v - .5) * o.muz; // длина морды: всё, что впереди глаз, сдвигаем
  const under = ss(.75, .4, o.muz) * .07; // у короткомордых нижняя челюсть выдвинута вперёд

  /* голова: череп, лоб, щёки, скулы, спинка носа и губы, челюсть и горло. Лепим одним куском, а потом разрезаем по линии рта */
  const TIP = mz(1.34), W = o.wide;
  // высота линии рта: спереди чуть выше, в уголке поднимается вверх.
  const lip = z => { const t = (z - .5) / (TIP - .5); return -.235 + .03 * ss(.8, 1, t) + .06 * ss(.18, 0, t); };
  function wholeF(x0, y, z) {
    const x = abs(x0), c = o.cheek;
    let d = ell(x, y, z, 0, .14, -.22, .56, .5, .66);
    d = smin(d, ell(x, y, z, 0, .28, .1, .41, .25, .44), .22);
    d = smin(d, ell(x, y, z, .31 * mix(1, c, .6), -.13, .04, .25 * c, .35, .44), .28);
    d = smin(d, cap(x, y, z, [.32, .02, .25], [.13 * mix(1, W, .5), -.04, mz(.85)], .16, .13 * W), .18);
    d = smin(d, cap(x, y, z, [0, .17, .4], [0, .015, TIP - .02], .2, .125 * W), .16);
    d = smin(d, cap(x, y, z, [.1 * W, -.1, mz(.6)], [.06 * W, -.12, TIP], .18 * W, .13 * W), .1);
    d = smax(d, -L(x * 1.6, (y - .62) * .9, z - .42) + .13, .2); // ложбинка на лбу
    if (y < .25) {
      const g = mix(1, c, .6);
      d = smin(d, ell(x, y, z, 0, -.24, .06, .4 * g, .3, .5), .22); // горло между щеками
      let m = cap(x * .8, y, z, [0, -.36, .15], [0, -.285, TIP - .045 + under], .18 * mix(1, W, .7), .112 * W);
      m = smin(m, cap(x, y, z, [.27 * g, -.27, .22], [.1 * W, -.29, mix(.6, TIP, .45)], .15 * g, .09 * W), .12);
      d = smin(d, m, mix(.07, .2, ss(.85, .4, z)));
    }
    return d;
  }
  const CORNER = .56; // уголок рта: разрез идёт только впереди него, а дальше стенка
  const baseF = (x0, y, z) => smax(wholeF(x0, y, z), min(lip(z) - y, z - CORNER), .025);
  // уши: 0 стоит, 2 кончик загнут вперёд, 3 висит
  const earKind = x0 => o.ear === 1 ? (x0 > 0 ? 0 : 2) : o.ear, H = o.earLen;
  function earF(x0, y, z) {
    const x = abs(x0), k = earKind(x0), zs = 2.1, ez = -.1;
    if (k === 3) return cap(x * 2.2, y, z, [1.08, .46, -.12], [1.5, .46 - .95 * H, .04], .15, .25) / 2.2;
    if (k === 2) {
      const m = .42 + .5 * H, base = cap(x, y, (z - ez) * zs, [.35, .44, 0], [.44, m, 0], .27, .19) / 1.6, q = (z - ez) - (m - y) * .45;
      return smin(base, cap(x, y, q * zs, [.44, m, 0], [.51, m - .42 * H, .1], .2, .05) / 2.5, .16);
    }
    const e = cap(x, y, (z - ez) * zs, [.35, .46, 0], [.47, .42 + .84 * H, 0], .25, .05) / 1.5;
    return smax(e, -cap(x, y, (z - ez - .2) * zs, [.365, .55, 0], [.465, .42 + .7 * H, 0], .185, .03) / 1.5, .05);
  }
  function headF(x0, y, z) {
    const x = abs(x0);
    let d = socket(baseF(x0, y, z), x0, y, z);
    d = smin(d, ell(x, y, z, .28, .385, .37, .14, .062, .11), .14); // брови
    if (y > .2 || (o.ear === 3 && x > .4)) d = smin(d, earF(x0, y, z), .12);
    return d;
  }
  // насколько далеко впереди поверхность морды в этой точке
  const surface = (x, y) => { let z = 1.7; for (let i = 0; i < 160; i++) { const d = headF(x, y, z); if (d < .004) break; z -= max(.003, d * .6); } return z; };
  // челюсть — нижняя часть того же куска. Позади уголка рта она чуть утоплена под щёку, поэтому шва не видно
  const jawF = (x0, y, z) => smax(smax(wholeF(x0, y, z) - .015 * ss(.95, .6, z) + .05 * ss(.5, .38, z), y - lip(max(z, .6)) + .006, .02), .06 - z, .02);
  // место разреза: точка лежит внутри целого куска. Там нёбо и дёсны, шерсти нет
  const cut = (p, deep = .014) => p[2] > .4 && wholeF(...p) < -deep;

  function body(x0, y, z) {
    const s = x0 > 0 ? 1 : -1, f = FRONT.map(p => sideOf(p, s)), b = HIND.map(p => sideOf(p, s));
    const x = abs(x0), wide = mix(1, w, .8);
    let d = cap(x0, y, z, [0, .665, .2], [0, .685, -.3], .135 * w, .125 * w);
    d = smin(d, ell(x0, y, z, 0, .575, .13, .145 * w, .185, .27), .09); // грудная клетка
    d = smin(d, ell(x, y, z, .095 * wide, .62, .23, .07 * lw, .17, .1), .07); // плечи
    d = smin(d, ell(x, y, z, .095 * wide, .55, -.32, .075 * lw, .165, .13), .08); // бёдра
    d = smin(d, ell(x0, y, z, 0, .62, -.34, .125 * w, .13, .125), .09); // круп
    d = smin(d, cap(x0, y, z, [0, .7, .25], [0, .97, .5], .15 * lw, .118 * mix(1, w, .5)), .11);
    d = smin(d, chain(x0, y, z, f, [.075 * lw, .049 * lw, .036 * lw], .03), .06);
    d = smin(d, chain(x0, y, z, b, [.11 * lw, .07 * lw, .036 * lw, .036 * lw], .05), .09);
    for (const p of [f[2], b[3]]) {
      d = smin(d, ell(x0, y, z, p[0], .044, p[2] + .045, .06 * lw, .046, .08), .03);
      for (const i of [-1.5, -.5, .5, 1.5]) d = smin(d, ell(x0, y, z, p[0] + i * .025 * lw, .032, p[2] + .115 - abs(i) * .012, .018 * lw, .028, .03), .012);
    }
    return d;
  }

  /* рисунок на шерсти: 1 — светлая шерстинка, 0 — тёмная */
  const TONE = [
    // чепрак: тёмные спина, морда, уши и верх хвоста
    (part, [x, y, z], n) => {
      if (part === 'jaw') return ss(1.05, .45, z) * .95;
      if (part === 'head') {
        const q = (n3(x * 6, y * 6, z * 6) - .5) * .25;
        const muzzle = ss(.4, 1.15, z + q - abs(y) * .3) * 1.15, top = ss(.3, .55, y + q) * ss(.42, .1, abs(x)) * .95, ear = ss(.6, .85, y) * (n[2] > .25 ? .3 : .95), back = ss(-.35, -.75, z + q) * ss(-.25, .1, y), brow = ss(.14, .06, L(abs(x) - .27, y - .42, (z - .46) * .6));
        return max(1 - max(min(1, muzzle), top, ear, back), brow * .9);
      }
      if (part === 'tail') return n[1] < -.15 || n[2] > .35 ? .8 : .12;
      const q = (n3(x * 14, y * 14, z * 9) - .5) * .13, a = z < .32 ? y - .63 - .1 * ss(-.35, -.5, z) : (y - .75) - (z - .32) * 1.2 + .08;
      return ss(.09, -.07, a + q);
    },
    // подпалины: сам тёмный, светлые брови, бока морды, грудь и лапы
    (part, [x, y, z]) => {
      const ax = abs(x), q = (n3(x * 12, y * 12, z * 12) - .5) * .08;
      if (part === 'jaw') return .9;
      if (part === 'head') return max(ss(.13, .07, L(ax - .27, y - .44, (z - .58) * .6)), ss(.5, .66, z) * ss(.03, -.06, y + q) * ss(.06, .12, ax), max(ss(.2, .32, ax), ss(-.28, -.4, y)) * ss(-.12, -.24, y + q) * ss(-.1, .15, z));
      if (part === 'tail') return .03;
      return max(ss(.36, .27, y + q), ss(.075, .045, L(ax - .075, (y - .64) * .8, 0) + q * .4) * ss(.3, .36, z));
    },
    // маска: белое лицо, тёмная шапочка и полоска на носу
    (part, [x, y, z], n) => {
      const ax = abs(x), q = (n3(x * 9, y * 9, z * 9) - .5) * .12;
      if (part === 'jaw') return 1;
      if (part === 'head') {
        const line = ss(.12, .05, ax + q * .5) * ss(.02, .1, y) * ss(1.15, .8, z), top = ss(.24, .36, y + q - .2 * ss(.1, .26, ax) * ss(.62, .46, ax)), back = ss(.0, -.2, z + q), ear = ss(.6, .7, y) * (n[2] > .3 ? .1 : 1), brow = ss(.13, .07, L(ax - .25, y - .42, (z - .55) * .6));
        return max(1 - max(line, top, back * ss(-.3, -.05, y), ear), brow);
      }
      if (part === 'tail') return n[1] < -.2 ? .9 : .1;
      return max(ss(.6, .52, y + q * .6), ss(.3, .38, z) * ss(.86, .72, y + q));
    },
    // пятна
    (part, [x, y, z]) => {
      if (part === 'jaw') return 1;
      if (part === 'head') return 1 - max(ss(.36, .3, L(x - .33, y - .2, (z - .5) * .8)), ss(.42, .5, y + .25 * ss(.3, .5, abs(x))) * ss(.18, .3, abs(x)));
      if (part === 'tail') return ss(.55, .5, n3(3, y * 7, z * 7));
      return ss(.56, .5, n3(x * 6 + 3, y * 6, z * 6 + 1) * .8 + n3(x * 15, y * 15, z * 15) * .2) * .98;
    },
    // тигровый: полоски
    (part, [x, y, z]) => {
      const k = part === 'head' || part === 'jaw' ? .2 : 1, X = x * k, Y = y * k, Z = z * k, wave = sin((Z * 1 + Y * .28) * 62 + n3(X * 9, Y * 9, Z * 9) * 7);
      if (part === 'head' && z > .72) return 0;
      if (part === 'body') return max(ss(-.1, .5, wave) * .85, ss(.62, .54, y) * ss(.3, .36, z));
      return ss(-.1, .5, wave) * .8;
    },
    () => 0,
    // колли: белые полоска на лбу, морда, воротник, грудь, лапы и кончик хвоста
    (part, [x, y, z]) => {
      const ax = abs(x), q = (n3(x * 10, y * 10, z * 10) - .5) * .1;
      if (part === 'jaw') return ss(.62, .85, z + q - y * .5);
      if (part === 'head') return max(ss(.13, .05, ax + q * .4) * ss(-.05, .15, z) * ss(-.2, -.05, y), ss(.62, .85, z + q - y * .5) * ss(.2, .05, y + q));
      if (part === 'tail') return o.tail === 0 ? ss(.36, .28, y) : o.tail === 3 ? ss(1.08, 1.16, y) : 0;
      return max(ss(.09, .05, abs((y - .84) * .736 + (z - .4) * .677 + q * .4)), ss(.27, .34, z + q * .5) * ss(.86, .76, y), ss(.36, .28, y + q * .5));
    },
  ];
  const tone = (part, p, n) => TONE[o.mark](part, p, n);

  /* шерсть: направление, длина, толщина */
  const F = o.fluff, scarAt = (x, y) => cap(x, y, 0, [.2, .56, 0], [.5, -.16, 0], 0, 0);
  function fur(part, p, n) {
    const [x, y, z] = p, ax = abs(x), s = x > 0 ? 1 : -1;
    if (part === 'tail') return { c: null, l: (o.tail === 1 ? .12 : o.tail === 2 ? .06 : .15) * F, w: 1.1, lift: .55 };
    if (part === 'jaw') return { c: norm([x * .45, -.3, -1]), l: mix(.036, .1, ss(.6, .05, z)) * mix(1, F, .85), w: 1.1, lift: .3 };
    if (part === 'head') {
      let c = norm([x * .45, y > 0 ? .05 : -.3, -1]), l = mix(.036, .1, ss(.6, .05, z)), lift = .3;
      const ruff = ss(.28, .56, ax) * ss(.25, -.15, y) * ss(.25, -.25, z); l = mix(l, .27, ruff); c = lerp3(c, norm([x * .9, -.7, -.6]), ruff * .8); lift = mix(lift, .55, ruff);
      l = mix(l, .24, ss(-.3, -.75, z) * ss(.6, .1, y)); l *= mix(1, F, .85);
      const k = earKind(x);
      if (k === 0) { const e = ss(.5, .75, y) * ss(.2, .36, ax); if (e > 0) { c = lerp3(c, [s * .15, 1, n[2] > .2 ? .2 : -.1], e); l = mix(l, n[2] > .3 ? .15 : .075, e); lift = mix(lift, .3, e); } }
      else { const e = ss(.1, .03, abs(earF(x, y, z))) * ss(.36, .5, ax); if (e > 0) { const down = k === 3 || z > .04; c = lerp3(c, down ? [s * .12, -1, k === 3 ? .1 : .7] : [s * .15, 1, 0], e); l = mix(l, .085, e); lift = mix(lift, .25, e); } }
      const de = eyeE(x, y, z); if (de < 1) { l *= mix(.75, 1, ss(.05, .9, de)); lift = mix(.16, lift, ss(.1, .8, de)); }
      return { c, l, w: 1.1, lift };
    }
    const f = ss(.12, .36, z) * ss(.45, .6, y) * ss(.7, .1, n[1]), g = ss(.52, .34, y);
    let c = lerp3(norm([x * .8, -.45, -1]), norm([x * 1.6, -1, -.2]), f); c = lerp3(c, norm([x * .3, -1, -.25]), g);
    let l = mix(.06, .105, f) * F; l = mix(l, .034 * mix(1, F, .5), g); l = mix(l, .02, ss(.26, .14, y)); l = mix(l, .012, ss(.13, .06, y));
    l += (.05 * ss(-.32, -.44, z) * ss(.4, .5, y) + .025 * ss(.55, .45, y) * (1 - g) * ss(.2, -.5, n[1])) * F * ss(.35, .7, F); // «штаны» и живот
    // на животе шерсть лежит назад, к хвосту
    c = lerp3(c, norm([x * 1.2, -.1, -1]), ss(-.45, -.8, n[1]) * ss(.2, .32, y));
    // у ошейника шерсть примята: шерстинка сверху кончается раньше, чем дотянется до него
    let lift = mix(mix(.34, .46, f), .8, ss(-.3, -.8, n[1]) * ss(.2, .32, y));
    if (o.collar !== 2 && z > .2 && y > .6) { const q = (y - .845) * .736 + (z - .415) * .677; if (q > -.04) { const m = max(.034, q * 1.02); if (l > m) { lift = mix(.2, lift, ss(.0, .16, q)); l = m; } } }
    return { c, l, w: mix(1, .8, g), lift };
  }

  /* жилет с надписью */
  const paintVest = glowOnly => {
    const [, main, band, ink, neon] = vestKind, c = document.createElement('canvas'); c.width = 768; c.height = 640; const g = c.getContext('2d');
    g.fillStyle = glowOnly ? '#000' : main; g.fillRect(0, 0, 768, 640);
    if (!glowOnly) {
      for (let i = 0; i < 640; i += 4) { g.fillStyle = `rgba(255,255,255,${.02 + (i % 8 ? 0 : .025)})`; g.fillRect(0, i, 768, 2); }
      g.fillStyle = band; g.fillRect(0, 372, 768, 168);
    }
    g.fillStyle = neon ? ink : ink === '#ffffff' ? '#d7dee6' : ink; g.fillRect(0, 356, 768, 16); g.fillRect(0, 540, 768, 16);
    if (neon) for (const x of [150, 618]) g.fillRect(x - 5, 0, 10, 356);
    g.fillStyle = ink; g.font = '800 124px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(o.text, 384, 460, 700);
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t;
  };
  const Z0 = -.17, Z1 = .27, Y0 = .5, puff = .034 * mix(1, F, .45);
  const vest = (x, y, z) => smax(smax(body(x, y, z) - puff, max(z - Z1, Z0 - z), .012), Y0 - y, .012);
  const strap = (x, y, z) => smax(body(x, y, z) - puff + .008, max(z - .06, -z), .008);
  const black = new T.MeshLambertMaterial({ color: '#15171b' });
  const clothes = !dressed ? [] : [
    { f: vest, box: [[-.36, .44, -.23], [.36, 1.02, .33]], cell: .0135, material: new T.MeshLambertMaterial({ map: paintVest(false), ...(vestKind[4] ? { emissive: '#ffffff', emissiveMap: paintVest(true), emissiveIntensity: 1.3 } : {}) }), uv: ([x, y, z]) => [x > 0 ? (Z1 - z) / (Z1 - Z0) : (z - Z0) / (Z1 - Z0), (y - .47) / .36] },
    { f: strap, box: [[-.36, .26, -.05], [.36, .95, .11]], cell: .012, material: black, uv: () => [0, 0] },
  ];
  // бандана: полоска вокруг шеи и треугольник на груди
  if (o.collar === 2) {
    const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); g.fillStyle = o.vest === 2 ? '#1d3f8f' : '#b3221c'; g.fillRect(0, 0, 128, 128); g.fillStyle = '#fff';
    for (const [x, y] of [[32, 32], [96, 96]]) { g.beginPath(); g.arc(x, y, 13, 0, 7); g.fill(); }
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping;
    clothes.push({ f: (x, y, z) => { const q = (y - .845) * .736 + (z - .415) * .677, k = min(abs(q) - .036, max(q - .036, abs(x) * .78 - (y - .56) * .62, .36 - z)); return smax(body(x, y, z) - .05 * mix(1, F, .4), k, .01); }, box: [[-.3, .5, .2], [.3, 1.05, .68]], cell: .0125, material: new T.MeshLambertMaterial({ map: t }), uv: ([x, y]) => [x * 9, y * 9] });
  }

  const TAILS = [
    [[0, .67, -.42], [0, .62, -.56], [0, .47, -.67], [0, .32, -.73], [0, .2, -.82]],
    [[0, .7, -.42], [0, .86, -.55], [.01, 1.04, -.53], [.03, 1.09, -.39], [.07, .99, -.3]],
    [[0, .7, -.42], [0, .735, -.47], [0, .765, -.51], [0, .79, -.55], [0, .81, -.58]],
    [[0, .69, -.42], [0, .74, -.58], [0, .9, -.72], [0, 1.08, -.77], [0, 1.25, -.72]],
  ];
  const iris = D.eyes[o.eye], hs = .2 * o.head;

  return {
    lite: fine < .4, size: 1.32, toe: .62, gallop: [3.4, 4.4], tailDown: o.tail === 0, tailStiff: [1, .15, .6, .7][o.tail], roundPupil: true, lying: .17 * w,
    baseF, headF, body, tone, fur,
    soft: true, clump: .16, root: .4, headCell: .04,
    eyes: { er: .108 * o.eyeSize, ex: .302, ey: .21, up: mix(.74, .4, o.angry), lo: .56, sl: mix(.14, .32, o.angry), pup: .5, hl: .75, color: [iris[1], iris[2]] },
    head: { hs, hp: [0, 1.04, .59], rot: [.06, 0, 0] }, headBox: [[-1.2, -.95, -1.1], [1.2, .55 + .95 * max(1, H), 1.7]], box: [[-.36, -.02, -.66], [.36, 1.12, .66]],
    tail: curve(TAILS[o.tail], 14), tailR: [[.05, .032], [.05, .036], [.042, .028], [.046, .014]][o.tail], tailBox: [[-.14, .08, -.95], [.16, 1.4, -.2]],
    hips: [0, .66, -.27], chest: [0, .66, .03], neck: [0, .75, .33], front: FRONT, hind: HIND,
    bend: { split: -.03, top: [.65, .47], hind: [.22 * lw, .14 * lw], front: [.15 * lw, .095 * lw], leg: [.33, .27], mid: [.02, .07], chest: [-.24, .14] },
    dark: coat[1], light: coat[2],
    count: { body: 78000 * fine, tail: (o.tail === 2 ? 5000 : 14000) * fine }, furWidth: [.0037, .0042].map(q => q / Math.sqrt(fine)),
    // где на теле шерсть не нужна: под жилетом и там, где шея уже внутри головы (иначе шерсть торчит во рту)
    under: ([x, y, z]) => (dressed && y > Y0 + .005 && z > Z0 && z < Z1) || (z > .4 && y > .8 && wholeF(x / hs, (y - 1.04) / hs, (z - .59) / hs) < -.05),
    skin(part, p, n) {
      // во рту: нёбо и дёсны розовые, губы чёрные
      if (part === 'head' && p[1] < 0 && (cut(p) || (p[2] > .6 && n[1] < -.4 && p[1] < lip(p[2]) + .06))) return abs(p[0]) < .12 * W ? [.2, .045, .045] : [.012, .01, .01];
      if (part === 'jaw' && p[2] > .45 && p[1] > lip(max(p[2], .6)) - (n[1] > .4 ? .05 : .03)) return abs(p[0]) < .07 * W ? [.2, .045, .045] : [.012, .01, .01];
      const t = tone(part, p, n), k = part === 'head' && p[2] > 0 ? ss(.15, .05, eyeE(...p)) : 0; // кожа вокруг глаз тёмная, как подводка
      return [0, 1, 2].map(i => mix(mix(coat[1][0][i] * 1.3, coat[2][0][i] * .85, t), .01, k));
    },
    headFur: (E, rnd, inBody, noseZ = surface(0, -.02)) => [[78000 * fine, p => inBody(p) || (p[2] > 0 && eyeE(...p) < .1) || (p[1] < 0 && (cut(p, p[2] < .6 ? .007 : .016) || (p[2] > .585 && p[1] < lip(p[2]) + .035))) || (p[2] > noseZ - .07 && abs(p[0]) < .12 * W && p[1] > -.1) || (o.face === 3 && p[2] > .1 && scarAt(p[0], p[1]) < .03) || (o.hat === 3 && p[1] > .47 && abs(p[0]) < .36), .0027 / Math.sqrt(fine)]],
    whiskerTone: 0, whiskerWidth: .0016,
    whiskers(wk, R) { for (const s of [-1, 1]) for (let i = 0; i < 7; i++) wk([s * (.165 + i % 3 * .012) * W, -.08 - i % 3 * .04, mz(1.22 - i * .05)], [s, -.15 + R() * .2, .05], .3 + R() * .2, .4); },
    nose: { own: true },
    clothes,
    extras(g, { mesh, bake, skin, strands, fur: grow }) {
      /* челюсть, язык и зубы */
      const jaw = new T.Group(), py = -.27, pz = .22; jaw.position.set(0, py, pz); g.add(jaw);
      const q = bake(mesh(jawF, [-.62, -.8, 0], [.62, -.14, 1.5], fine < .4 ? .055 : .035), 'head'), inner = new T.Group(); inner.position.set(0, -py, -pz); jaw.add(inner);
      const bone = skin(q, 'jaw'); inner.add(bone); grow(strands(q, 'jaw', 28000 * fine, 1, p => p[2] < .38 || p[1] > lip(max(p[2], .6)) - .035), inner, .0135 / Math.sqrt(fine));
      const pink = new T.MeshPhysicalMaterial({ color: '#c9606a', roughness: .5, clearcoat: .4 }), ivory = new T.MeshStandardMaterial({ color: '#efe6d0', roughness: .4 }), rubber = new T.MeshPhysicalMaterial({ color: '#0c0a0a', roughness: .5, clearcoat: .3 });
      // чёрные губы: ведём валик по краю пасти. f — форма, dy — насколько выше или ниже линии рта
      const lips = (f, dy, r, to, front) => {
        const half = [], z0 = .57;
        for (let i = 0; i <= 22; i++) { // от уголка рта к носу: сначала по бокам, потом по дуге спереди
          const a = i / 22 * PI / 2, cx = z0 + (front - z0) * .82, sideZ = i < 14 ? mix(z0, cx, i / 14) : cx, b = i < 14 ? 0 : (i - 14) / 8 * PI / 2;
          let t = .6; for (let k = 0; k < 120; k++) { const X = cos(b) * t, Z = sideZ + sin(b) * t, v = f(X, lip(max(Z, .6)) + dy, Z); if (v < .003) break; t -= max(.003, v * .7); }
          const X = cos(b) * t, Z = sideZ + sin(b) * t; half.push(new T.Vector3(X, lip(max(Z, .6)) + dy, Z));
        }
        const line = [...half, ...half.slice(0, -1).reverse().map(p => new T.Vector3(-p.x, p.y, p.z))];
        const m = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(line), 90, r, 8), rubber); to.add(m);
      };
      lips(baseF, .018, .017, g, TIP + .1); lips(jawF, -.026, .014, inner, TIP + .03 + under);
      const throat = new T.Mesh(new T.SphereGeometry(1, 20, 14), new T.MeshBasicMaterial({ color: '#0d0203' })); throat.scale.set(.2, .13, .14); throat.position.set(0, -.33, .31); g.add(throat);
      const len = .4 * mix(1, o.muz, .75), tongue = new T.Mesh(new T.SphereGeometry(1, 24, 16), pink); tongue.scale.set(.085 * W, .022, len); tongue.position.set(0, -.262, TIP - .1 + under - len); inner.add(tongue);

      // нос: мочка с ноздрями, прорезями по бокам и бороздкой посередине
      const nk = mix(1, W, .55), noseF = (x0, y, z) => {
        const x = abs(x0); let d = ell(x, y, z, 0, .012, 0, .135, .092, .115);
        d = smin(d, ell(x, y, z, .078, -.008, .02, .072, .066, .078), .045); d = smin(d, cap(x, y, z, [0, -.03, .055], [0, -.115, .03], .042, .028), .04);
        d = smax(d, -ell(x, y, z, .066, -.004, .1, .03, .027, .05), .014); d = smax(d, -cap(x, y, z, [.075, -.012, .1], [.15, -.035, .045], .013, .009), .01);
        d = smax(d, -cap(x, y, z, [0, .015, .128], [0, -.14, .07], .006, .006), .01);
        return d - (n3(x0 * 55 + 9, y * 55, z * 55) - .5) * .0035;
      };
      const nm = mesh(noseF, [-.18, -.17, -.14], [.18, .13, .14], fine < .4 ? .016 : .0085), ng = new T.BufferGeometry(), nc = [];
      for (let i = 0; i < nm.P.length; i += 3) { const x = abs(nm.P[i]), y = nm.P[i + 1], z = nm.P[i + 2], hole = max(ss(1.25, .8, L((x - .066) / .03, (y + .004) / .027, (z - .1) / .06)), ss(.02, .01, cap(x, y, z, [.075, -.012, .1], [.15, -.035, .045], 0, 0))), v = mix(.022, .001, hole); nc.push(v, v * .92, v * .92); }
      ng.setAttribute('position', new T.Float32BufferAttribute(nm.P, 3)); ng.setAttribute('normal', new T.Float32BufferAttribute(nm.N, 3)); ng.setAttribute('color', new T.Float32BufferAttribute(nc, 3)); ng.setIndex(nm.I);
      const nose = new T.Mesh(ng, new T.MeshPhysicalMaterial({ vertexColors: true, roughness: .48, clearcoat: .45, clearcoatRoughness: .35 })); nose.position.set(0, .0, surface(0, 0) - .03); nose.scale.setScalar(1.12 * nk); nose.castShadow = true; g.add(nose);
      { const p = []; for (let i = 0; i <= 5; i++) { const y = mix(-.1, lip(TIP) + .02, i / 5); p.push(new T.Vector3(0, y, surface(0, y) + .002)); } g.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(p), 12, .009, 6), rubber)); }
      const teeth = g.userData.teeth = [], few = fine < .4; let nth = 0; // в закрытой пасти зубы прячутся
      const tooth = (to, x, y, z, r, h, up) => { if (few && r < .03 && nth++ % 3) return; /* прохожему хватит трети мелких зубов */ const c = new T.Mesh(new T.ConeGeometry(r, h, 10), ivory); c.geometry.translate(0, h / 2, 0); c.position.set(x * o.wide, y, mz(z) + (up ? under : 0)); if (!up) c.rotation.x = PI; to.add(c); if (!(up && under > .05 && h > .14)) teeth.push(c); };
      for (const s of [-1, 1]) {
        tooth(g, s * .1, -.2, 1.26, .03, .16, false); tooth(inner, s * .066, -.25, 1.17, .026, .14, true); // у короткомордых нижние клыки видно всегда
        for (let i = 0; i < 5; i++) { tooth(g, s * (.125 + i * .014), -.215, 1.12 - i * .11, .032, .07, false); tooth(inner, s * (.082 + i * .016), -.245, 1.04 - i * .1, .03, .06, true); }
        for (let i = 0; i < 2; i++) { tooth(g, s * (.02 + i * .036), -.2, 1.35 - i * .02, .017, .05, false); tooth(inner, s * (.016 + i * .028), -.24, 1.23 - i * .015, .015, .045, true); }
      }
      g.userData.jaw = jaw;

      /* шапка */
      const add = (geo, mat, x, y, z, to = g) => { const m = new T.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; to.add(m); return m; };
      const gold = new T.MeshStandardMaterial({ color: '#f0bb35', metalness: .45, roughness: .32, side: T.DoubleSide }), glossy = new T.MeshPhysicalMaterial({ color: '#0b0c0f', roughness: .25, clearcoat: 1, side: T.DoubleSide });
      const clothColor = dressed ? vestKind[1] : '#17336b', felt = new T.MeshStandardMaterial({ color: clothColor, roughness: .9, side: T.DoubleSide });
      if (o.hat === 1) {
        const hat = new T.Group(); hat.position.set(0, .55, .1); hat.rotation.x = .04; hat.scale.setScalar(o.ear === 3 ? 1.04 : .78); g.add(hat);
        const top = [[0, .3], [.3, .3], [.5, .27], [.52, .22], [.42, .12], [.37, .1], [.37, -.1]].map(p => new T.Vector2(...p));
        add(new T.LatheGeometry(top, 40), felt, 0, 0, 0, hat); add(new T.CylinderGeometry(.38, .38, .1, 40, 1, true), glossy, 0, .02, 0, hat);
        const peak = add(new T.CircleGeometry(.4, 30, PI, PI), glossy, 0, -.015, .25, hat); peak.rotation.x = -PI / 2 + .22; peak.scale.set(.93, .95, 1);
        const st = new T.Shape(); for (let i = 0; i < 10; i++) { const a = i / 10 * 2 * PI, r = i % 2 ? .035 : .08; st.lineTo(sin(a) * r, cos(a) * r); }
        add(new T.ExtrudeGeometry(st, { depth: .02, bevelEnabled: false }), gold, 0, .165, .465, hat).rotation.x = .7;
      }
      if (o.hat === 2) {
        const hat = new T.Group(); hat.position.set(-.03, .53, .03); hat.rotation.set(-.02, 0, .14); hat.scale.setScalar(o.ear === 3 ? 1.1 : .95); g.add(hat);
        const disk = add(new T.SphereGeometry(1, 36, 20), felt, -.07, .08, 0, hat); disk.scale.set(.5, .13, .47);
        const rim = add(new T.TorusGeometry(.35, .035, 10, 40), glossy, 0, 0, 0, hat); rim.rotation.x = PI / 2;
        const pin = add(new T.CylinderGeometry(.06, .06, .02, 24), gold, .2, .09, .39, hat); pin.rotation.x = PI / 2 - .3;
      }
      if (o.hat === 3) {
        const shell = (x0, y, z) => { const x = abs(x0), d = ell(x, y, z, 0, .12, -.14, .69, .6, .78); return smax(smax(smax(abs(d) - .035, .34 + .1 * ss(.05, .45, z) - y, .02), z - .4, .02), .19 - L((x - .4) * .9, 0, (z + .1) * .8), .03); };
        const h = mesh(shell, [-.95, .3, -1.1], [.95, 1, .7], .035), b = new T.BufferGeometry(); b.setAttribute('position', new T.Float32BufferAttribute(h.P, 3)); b.setAttribute('normal', new T.Float32BufferAttribute(h.N, 3)); b.setIndex(h.I);
        add(b, new T.MeshStandardMaterial({ color: clothColor, roughness: .45, metalness: .3 }), 0, 0, 0);
        add(new T.CylinderGeometry(.075, .085, .14, 20), glossy, 0, .69, .16).rotation.x = 1.25;
        add(new T.CircleGeometry(.06, 20), new T.MeshBasicMaterial({ color: '#eaffff' }), 0, .715, .235).rotation.x = -.3;
      }

      if (o.hat === 4) { // соломенная шляпа с красной лентой
        const hat = new T.Group(); hat.position.set(0, .5, 0); hat.rotation.x = -.08; hat.scale.setScalar(o.ear === 3 ? 1.05 : .9); g.add(hat);
        const c = document.createElement('canvas'); c.width = 256; c.height = 128; const x = c.getContext('2d'); x.fillStyle = '#d8b35a'; x.fillRect(0, 0, 256, 128);
        for (let i = 0; i < 16; i++) for (let j = 0; j < 32; j++) { x.fillStyle = (i + j) % 2 ? 'rgba(110,72,18,.34)' : 'rgba(255,236,170,.34)'; x.fillRect(j * 8, i * 8, 7, 6); }
        const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(5, 3);
        const line = [[0, .3], [.2, .3], [.31, .26], [.36, .16], [.39, 0], [.55, -.03], [.72, -.02], [.84, .05]].map(p => new T.Vector2(...p));
        add(new T.LatheGeometry(line, 56), new T.MeshLambertMaterial({ map: t, side: T.DoubleSide }), 0, 0, 0, hat);
        add(new T.CylinderGeometry(.385, .405, .085, 48, 1, true), new T.MeshLambertMaterial({ color: '#b3221c', side: T.DoubleSide }), 0, .05, 0, hat);
      }

      /* на мордочке */
      const { EC, ER } = eye();
      if (o.face === 1) {
        const dark = new T.MeshPhysicalMaterial({ color: '#08090b', roughness: .08, metalness: .4, clearcoat: 1 }), z = EC[2] + ER * .75 + .1;
        for (const s of [-1, 1]) {
          const lens = add(new T.SphereGeometry(1, 32, 20), dark, s * EC[0], EC[1] - .02, z); lens.scale.set(.285, .225, .04); lens.rotation.y = s * .5;
          const rim = add(new T.TorusGeometry(1, .07, 8, 40), gold, s * EC[0], EC[1] - .02, z); rim.scale.set(.285, .225, .15); rim.rotation.y = s * .5;
          const a = new T.Vector3(s * (EC[0] + .25), EC[1] + .05, z - .14), b = new T.Vector3(s * .7, .28, -.1), arm = add(new T.CylinderGeometry(.014, .014, a.distanceTo(b), 8), gold, 0, 0, 0); arm.position.copy(a).lerp(b, .5); arm.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), b.sub(a).normalize());
        }
        add(new T.TubeGeometry(new T.CatmullRomCurve3([[-.09, EC[1] + .07, z + .12], [0, .33, max(z + .14, surface(0, .33) + .03)], [.09, EC[1] + .07, z + .12]].map(p => new T.Vector3(...p))), 16, .016, 8), gold, 0, 0, 0);
      }
      if (o.face === 2) { // светящаяся полоса поверх глаз
        const N = 48, rad = [], P = [], U = [], I = [];
        for (let i = 0; i <= N; i++) { const a = mix(-1.35, 1.35, i / N); let r = 0; for (const y of [.24, .36]) { let t = 1.5; for (let k = 0; k < 160; k++) { const d = headF(sin(a) * t, y, cos(a) * t); if (d < .004) break; t -= max(.003, d * .6); } r = max(r, t); } rad.push(r); }
        for (let i = 0; i <= N; i++) { let r = 0, c = 0; for (let k = -5; k <= 5; k++) { r += rad[clamp(i + k, 0, N)]; c++; } r = max(r / c, rad[i] * .985) + .06; const a = mix(-1.35, 1.35, i / N), e = .15 - .05 * ss(.7, 1, abs(i / N * 2 - 1)); for (const k of [-1, 1]) { P.push(sin(a) * r, .24 + k * e, cos(a) * r); U.push(i / N, (k + 1) / 2); } if (i < N) { const b = i * 2; I.push(b, b + 2, b + 1, b + 1, b + 2, b + 3); } }
        const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(P, 3)); geo.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); geo.setIndex(I); geo.computeVertexNormals();
        const c = document.createElement('canvas'); c.width = 512; c.height = 64; const x = c.getContext('2d'); x.fillStyle = '#06080c'; x.fillRect(0, 0, 512, 64);
        const k = vestKind[4] ? '#37f0ff' : '#ff3b2f'; x.shadowColor = k; x.shadowBlur = 16; x.fillStyle = k; x.fillRect(70, 26, 372, 12); x.fillStyle = '#fff'; x.shadowBlur = 0; x.fillRect(78, 30, 356, 4); x.fillStyle = '#4b525e'; x.fillRect(0, 0, 512, 5); x.fillRect(0, 59, 512, 5);
        const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; add(geo, new T.MeshBasicMaterial({ map: t, side: T.DoubleSide }), 0, 0, 0);
      }
      if (o.face === 3) { // шрам идёт через бровь и щёку, глаз не задевает
        for (const [a, b] of [[0, .3], [.72, 1]]) { const pts = []; for (let i = 0; i <= 8; i++) { const t = mix(a, b, i / 8), x = mix(.2, .5, t), y = mix(.56, -.16, t); pts.push(new T.Vector3(x, y, surface(x, y) + .006)); } add(new T.TubeGeometry(new T.CatmullRomCurve3(pts), 20, .02, 7), pink, 0, 0, 0); }
      }
    },
    /* ошейник */
    wear(attach) {
      const horn = new T.MeshStandardMaterial({ color: '#17130f', roughness: .45 }), nail = new T.ConeGeometry(.0085, .034, 8); nail.translate(0, .017, 0);
      for (const [bone, p] of [['f%2', FRONT[2]], ['h%3', HIND[3]]]) for (const [side, s] of [['L', 1], ['R', -1]]) {
        const paw = new T.Group(); for (const i of [-1.5, -.5, .5, 1.5]) { const c = new T.Mesh(nail, horn); c.position.set(i * .025 * lw, .03 - p[1], .137 - abs(i) * .012); c.rotation.x = 1.9; paw.add(c); }
        attach(bone.replace('%', side), paw, [p[0] * s, p[1], p[2]]);
      }
      if (o.collar === 2) return;
      const k = mix(1, w, .5) * mix(.92, 1.02, ss(.3, .95, F)), collar = new T.Group(), ring = new T.Mesh(new T.TorusGeometry(.143, .02, 10, 36), o.collar === 3 ? new T.MeshLambertMaterial({ color: '#b3221c' }) : black), gold = new T.MeshStandardMaterial({ color: '#f0bb35', metalness: .45, roughness: .32 });
      ring.scale.set(k, k, 1.8); // гладкому псу ошейник поуже, пушистому пошире
      collar.add(ring); collar.rotation.x = -.86; attach('neck', collar, [0, .845, .415]);
      if (o.collar === 1) {
        const steel = new T.MeshStandardMaterial({ color: '#d4dae2', metalness: .85, roughness: .25 }), cone = new T.ConeGeometry(.02, .085, 12); cone.translate(0, .04, 0);
        for (let i = 0; i < 14; i++) { const a = i / 14 * 2 * PI, c = new T.Mesh(cone, steel); c.position.set(cos(a) * .158 * k, sin(a) * .158 * k, 0); c.rotation.z = a - PI / 2; c.castShadow = true; collar.add(c); }
        return;
      }
      if (o.collar === 3) return;
      const s = new T.Shape(); for (let i = 0; i < 10; i++) { const a = i / 10 * 2 * PI, r = i % 2 ? .026 : .056; s.lineTo(sin(a) * r, cos(a) * r); }
      const star = new T.Mesh(new T.ExtrudeGeometry(s, { depth: .008, bevelEnabled: true, bevelSize: .004, bevelThickness: .004, bevelSegments: 2 }), gold);
      star.rotation.x = .25; star.castShadow = true;
      // звезда висит на колечке, а место считаем от самого ошейника: так она не отрывается ни у худого пса, ни у толстого
      const link = new T.Mesh(new T.TorusGeometry(.015, .0045, 8, 20), gold), ly = .845 - .0933 * k, lz = .415 + .1084 * k; link.rotation.y = PI / 2;
      attach('neck', link, [0, ly - .012, lz + .024]); attach('neck', star, [0, ly - .07, lz + .018]);
    },
  };
}, tape);
