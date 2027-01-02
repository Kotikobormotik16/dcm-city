// Большой остров: земля, океан, дороги и трава. Дома лежат в houses.js, привалы и пещера в mountain.js, деревья в plants.js.
// Верх карты — это минус z, лево — минус x. Слева вверху горы, справа вверху ферма, внизу город.
window.makeIsland = (T, SUN, clock) => {
  const { sin, cos, min, max, abs, hypot, floor, pow, sqrt, PI, exp } = Math;
  const clamp = (x, a = 0, b = 1) => min(b, max(a, x)), mix = (a, b, t) => a + (b - a) * t, ss = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
  const scene = new T.Scene(), BOXES = [];
  const FOG = [110, 640], sky = window.makeSky(T, SUN, scene, { area: 18, fog: FOG, dull: .75, clock }), { sun, hemi, bakeSky } = sky, LG = window.LIGHT(T);

  /* ---------- случайные числа: каждый раз одинаковые, поэтому остров не меняется ---------- */
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const hash = (i, j) => { let h = Math.imul(i, 374761393) + Math.imul(j, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  // шум: плавные случайные холмики. fbm складывает крупные и мелкие
  const noise = (x, z) => { const i = floor(x), j = floor(z); let u = x - i, v = z - j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); return mix(mix(hash(i, j), hash(i + 1, j), u), mix(hash(i, j + 1), hash(i + 1, j + 1), u), v); };
  const fbm = (x, z, n = 4) => { let a = .5, s = 0; for (let k = 0; k < n; k++) { s += a * noise(x, z); x = x * 2.03 + 17.1; z = z * 2.03 + 9.7; a *= .5; } return s; };

  /* ---------- места на карте ---------- */
  const SIZE = 648, CELLS = 432, CELL = SIZE / CELLS, HALF = SIZE / 2;
  const PEAK = { x: -135, z: -126 }, WIDE = 150, TALL = 100; // вершина горы, ширина горы и её высота в метрах
  const HILLS = [[-50, -205, 62, 36], [-235, -45, 55, 26]];  // горы поменьше: x, z, ширина, высота
  const PLAZA = { x: 0, z: 119 };                            // главная площадь города
  const CROSS = { x: 0, z: 0 };                              // перекрёсток
  const POND = { x: 226, z: -130, r: 15 };                   // пруд на ферме
  const CITY_Y = 2.6, FARM_Y = 3.4;                          // высота города и фермы над морем
  const FIELDS = [[92, -168, 128, -128, 'wheat'], [134, -172, 166, -136, 'cabbage'], [90, -118, 114, -94, 'potato']];
  const STREETS = { x: [-132, -88, -44, 0, 44, 88, 132], z: [62, 100, 138, 176] }; // улицы города
  // улицы из кирпича: [x0, z0, x1, z1]. Улица x = 0 прерывается: там площадь
  const ASPHALT = [...STREETS.z.map(z => [-132, z, 132, z]), ...STREETS.x.filter(x => x).map(x => [x, 62, x, 176]), [0, 62, 0, 100], [0, 138, 0, 226]];
  const rect = (x, z, x0, z0, x1, z1, soft) => ss(soft, 0, max(x0 - x, x - x1, z0 - z, z - z1, 0)); // 1 внутри прямоугольника, 0 снаружи

  // дороги: список точек, по которым идёт плавная линия
  const climb = r => TALL * pow(clamp(1 - max(0, r - 9) / (WIDE - 9)), 1.35); // высота горы на расстоянии r от вершины
  const curve = (pts, step = .8) => { const c = new T.CatmullRomCurve3(pts.map(([x, z]) => new T.Vector3(x, 0, z)), false, 'centripetal'); return c.getSpacedPoints(Math.ceil(c.getLength() / step)).map(p => [p.x, p.z]); };
  const TURN = 3 * PI, START_A = 1.1;                        // тропа делает вокруг горы полтора оборота
  const spiral = Array.from({ length: 90 }, (_, i) => { const k = i / 89, a = START_A + k * TURN, r = mix(120, 3, pow(k, .92)); return [PEAK.x + cos(a) * r, PEAK.z + sin(a) * r]; });
  const FORK = spiral.reduce((b, p) => abs(p[0] + 133) < abs(b[0] + 133) && p[1] > PEAK.z + 90 ? p : b); // где дорога с берега выходит на тропу
  const ROADS = [
    { w: 2.8, p: curve([[0, 62], [3, 44], [-4, 20], [0, 0]]) },                                                           // город — перекрёсток
    { w: 2.8, p: curve([[0, 0], [30, -16], [68, -26], [104, -54], [140, -70], [160, -78]]) },                              // перекрёсток — ферма
    { w: 2.8, p: curve([[0, 0], [-22, -8], [-50, -10], spiral[0]]) },                                                      // перекрёсток — горы
    { w: 2.3, p: curve([[132, 64], [160, 40], [196, 10], [206, -30], [190, -60], [172, -80]]) },                           // город — ферма вдоль берега
    { w: 2.3, p: curve([[-132, 64], [-160, 44], [-178, 22], [-166, 6], [-147, 2], FORK]) },                                 // город — горы вдоль берега. К тропе подходит сбоку, как перекрёсток
    { w: 2, p: curve(spiral), climb: true },                                                                              // тропа на вершину
  ];
  const TRAIL = ROADS[5].p;
  // Ближайшая дорога: over — на сколько метров точка вылезла за её край (меньше нуля — ещё на дороге), x и z — середина дороги, yaw — куда она идёт
  const LANES = [...ASPHALT.map(([a, b, c, d]) => ({ w: 2.2, p: [[a, b], [c, d]] })), ...ROADS.map(R => ({ w: R.w * .55, p: R.p.filter((_, i, l) => i % 2 === 0 || i === l.length - 1) })), { w: 1.3, p: [[160, -78], [172, -80]] }];
  const lane = (x, z) => { let best = null; for (const { w, p } of LANES) for (let i = 1; i < p.length; i++) { const [a, b] = p[i - 1], dx = p[i][0] - a, dz = p[i][1] - b; if (p.length > 2 && abs(a - x) + abs(b - z) > 24) continue; const k = clamp(((x - a) * dx + (z - b) * dz) / (dx * dx + dz * dz)), X = a + dx * k, Z = b + dz * k, d = hypot(x - X, z - Z), over = d - w; if (!best || over < best.over) best = { over, d, x: X, z: Z, yaw: Math.atan2(dx, dz) }; } return best; };

  /* ---------- пещера ---------- */
  // Вход на восточном склоне, там, где тропа проходит во второй раз. Пещера идёт от входа к середине горы, в сторону минус x.
  const CAVE = { x: -90, z: PEAK.z, y: 0 };                  // y — высота пола, посчитаем позже по тропе
  // inside: меньше нуля — внутри пещеры, больше — в камне. Пещера склеена из коридора, большого зала и боковой ниши
  function inside(x, z) {
    const u = CAVE.x - x, v = z - CAVE.z + sin(u * .35) * .7, k = 1.6;
    const a = hypot(u - clamp(u, -12, 13), v) - 2.8, b = (hypot((u - 21.5) / 10.5, (v - 1) / 8.5) - 1) * 8.5, c = hypot(u - 25, v + 9.5) - 4.2;
    const join = (p, q) => { const h = clamp(.5 + .5 * (q - p) / k); return mix(q, p, h) - k * h * (1 - h); };
    return join(join(a, b), c) + (noise(x * .55 + 7, z * .55) - .5) * 1.3 * ss(0, 3, u);
  }
  function vault(x, z) { // высота свода
    const d = inside(x, z); if (d > .05) return CAVE.y - 1.5; const k = ss(10, 17, CAVE.x - x), R = mix(2.8, 6.5, k), top = mix(4, 8.6, k), q = 1 - clamp(-d / R);
    return CAVE.y - .2 + top * sqrt(max(0, 1 - q * q));
  }

  /* ---------- высота земли ---------- */
  // в каждой точке сетки помним, далеко ли дорога и на какой она высоте
  const NV = CELLS + 1, H = new Float32Array(NV * NV), roadD = new Float32Array(NV * NV).fill(99), roadH = new Float32Array(NV * NV), roadW = new Float32Array(NV * NV);
  function coast(x, z) { // больше нуля — суша, меньше — море
    const a = 1 - hypot(x / 292, (z - 22) / 235), b = (1 - hypot(x - PEAK.x, z - PEAK.z) / 172) * .6, c = (1 - hypot((x - 160) / 135, (z + 115) / 118)) * .55, k = .06;
    const h1 = clamp(.5 + .5 * (a - b) / k), m = mix(b, a, h1) + k * h1 * (1 - h1), h2 = clamp(.5 + .5 * (m - c) / k);
    return mix(c, m, h2) + k * h2 * (1 - h2) + (fbm(x * .012 + 5, z * .012) - .47) * .16;
  }
  const cityAt = (x, z) => rect(x, z, -148, 46, 148, 192, 26), farmAt = (x, z) => rect(x, z, 84, -178, 214, -66, 26);
  function wild(x, z) { // высота без дорог
    const c = coast(x, z), land = ss(.02, .1, c);
    let h = c < 0 ? max(-7, c * 105) : min(2.2, c * 42);
    h += land * (.4 + max(0, fbm(x * .013, z * .013) * 15 - 5) + (fbm(x * .06, z * .06, 3) - .45) * 1.1) * (1 - .98 * cityAt(x, z));
    h = mix(h, CITY_Y, cityAt(x, z) * ss(.01, .05, c)); h = mix(h, FARM_Y, .95 * farmAt(x, z) * ss(.01, .05, c));
    const r = hypot(x - PEAK.x, z - PEAK.z), ridge = 1 - abs(2 * fbm(x * .02 + 3, z * .02 + 8) - 1), u = CAVE.x - x, v = abs(z - CAVE.z);
    const calm = 1 - ss(26, 16, v) * ss(-14, -4, u) * ss(48, 34, u); // над пещерой скалы ровнее, чтобы свод не вылез наружу
    h += climb(r) * ss(-.01, .08, c) + calm * ss(8, 30, r) * ss(WIDE + 4, WIDE * .62, r) * (pow(ridge, 2.4) * 21 - 8 + (fbm(x * .1, z * .1, 4) - .45) * 7) * ss(.01, .1, c);
    if (u > -.01) h += 9 * ss(13, 8, v) * ss(32, 14, u); // скала над входом в пещеру
    for (const [a, b, w, t] of HILLS) h += t * pow(clamp(1 - hypot(x - a, z - b) / w), 1.3) * (.7 + .6 * ridge) * ss(0, .07, c);
    const pond = hypot(x - POND.x, (z - POND.z) * 1.15) + (noise(x * .3, z * .3) - .5) * 2; h = mix(h, -1.3, ss(POND.r + 4.5, POND.r - 4, pond));
    return h;
  }
  const at = i => -HALF + i * CELL;
  for (let j = 0; j < NV; j++) for (let i = 0; i < NV; i++) H[j * NV + i] = wild(at(i), at(j));
  for (const R of ROADS) {
    // высота дороги — сглаженная высота земли под ней, чтобы не было ям и кочек
    let h = R.p.map(([x, z]) => R.climb ? climb(hypot(x - PEAK.x, z - PEAK.z)) + 2.4 : max(2, wild(x, z)));
    { const [x, z] = R.p.at(-1); if ([spiral[0], FORK].some(p => hypot(x - p[0], z - p[1]) < 1)) h[h.length - 1] = climb(hypot(x - PEAK.x, z - PEAK.z)) + 2.4; } // дороги к горе приходят на ту же высоту, что у тропы
    for (let k = 0; k < (R.climb ? 60 : 420); k++) h = h.map((v, i) => i && i < h.length - 1 ? (h[i - 1] + v * 2 + h[i + 1]) / 4 : v);
    R.h = h; const near = new Map(); // near: для каждой точки сетки — как далеко эта дорога и какая там высота
    R.p.forEach(([x, z], n) => {
      const far = R.w + 7, a = floor((x - far + HALF) / CELL), b = floor((x + far + HALF) / CELL), c = floor((z - far + HALF) / CELL), d = floor((z + far + HALF) / CELL);
      for (let j = max(0, c); j <= min(CELLS, d); j++) for (let i = max(0, a); i <= min(CELLS, b); i++) { const q = j * NV + i, l = hypot(at(i) - x, at(j) - z) - R.w; if (l < 7 && !(near.get(q)?.[0] <= l)) near.set(q, [l, h[n]]); }
    });
    // где встречаются две дороги, высота плавно переходит от одной к другой: чем ближе дорога, тем она важнее
    for (const [q, [l, y]] of near) { const k = pow(7 - l, 4); roadH[q] = (roadH[q] * roadW[q] + y * k) / (roadW[q] + k); roadW[q] += k; roadD[q] = min(roadD[q], l); }
  }
  for (let q = 0; q < H.length; q++) if (roadD[q] < 7) H[q] = mix(roadH[q], H[q], ss(.6, 6.5, roadD[q]));
  // площадки: земля вокруг точки становится ровной
  const level = (x, z, y, r0, r1) => { for (let j = max(0, floor((z - r1 + HALF) / CELL)); j <= min(CELLS, Math.ceil((z + r1 + HALF) / CELL)); j++) for (let i = max(0, floor((x - r1 + HALF) / CELL)); i <= min(CELLS, Math.ceil((x + r1 + HALF) / CELL)); i++) { const q = j * NV + i, r = hypot(at(i) - x, at(j) - z); if (r < r1) H[q] = mix(y, H[q], ss(r0, r1, r)); } };
  level(PEAK.x, PEAK.z, climb(3) + 2.4, 6.5, 12);
  // Привалы у тропы. k — какая часть пути пройдена: 0 — подножие, 1 — вершина. Между кострами на холоде не больше 100 метров
  const camps = [[.2, 'cabin'], [.37, 'shelter'], [.515, 'tent'], [.74, 'shelter']].map(([k, kind]) => {
    const a = START_A + k * TURN, r = mix(120, 3, pow(k, .92)), n = TRAIL.reduce((best, p, i) => { const d = hypot(p[0] - PEAK.x - cos(a) * r, p[1] - PEAK.z - sin(a) * r); return d < best[0] ? [d, i] : best; }, [1e9, 0])[1], [px, pz] = TRAIL[n], y = ROADS[5].h[n];
    const x = px + cos(a) * 8, z = pz + sin(a) * 8; level(x, z, y, 7.5, 14); return { x, z, y, kind, turn: abs(cos(a)) > abs(sin(a)) ? (cos(a) > 0 ? 3 : 1) : (sin(a) > 0 ? 2 : 0) };
  });
  camps.push({ x: PEAK.x + 4.4, z: PEAK.z + 1.5, y: climb(3) + 2.4, kind: 'top', turn: 0 });

  /* ---------- вырезаем пещеру ---------- */
  // В таблице высот на каждое место только одно число, поэтому дырку в горе ей не сделать.
  // Выход: два слоя. H — пол пещеры, TOP — гора сверху. LID — клетки, где есть оба слоя.
  const TOP = H.slice(), LID = new Uint8Array(NV * NV);
  CAVE.y = ROADS[5].h[TRAIL.reduce((best, p, i) => { const d = hypot(p[0] - CAVE.x - 7.5, p[1] - CAVE.z); return d < best[0] ? [d, i] : best; }, [1e9, 0])[1]];
  for (let j = 0; j < NV; j++) for (let i = 0; i < NV; i++) { const x = at(i), z = at(j), u = CAVE.x - x; if (u < -12 || u > 42 || abs(z - CAVE.z) > 24) continue; const d = inside(x, z), q = j * NV + i; if (d < 2.4) H[q] = mix(CAVE.y + (noise(x * .7, z * .7) - .5) * .16 * ss(2, 6, u), H[q], ss(.3, 2.4, d)); }
  for (let j = 0; j < CELLS; j++) for (let i = 0; i < CELLS; i++) { const u = CAVE.x - at(i + 1); if (u < -.01 || u > 42 || abs(at(j) - CAVE.z) > 24) continue; const q = j * NV + i; if ([q, q + 1, q + NV, q + NV + 1].some(k => H[k] !== TOP[k])) LID[q] = 1; }
  let below = false; // кот ниже свода пещеры — значит, под ним пол, а не крыша
  const onLid = (x, z) => { const i = floor((x + HALF) / CELL), j = floor((z + HALF) / CELL); return i >= 0 && j >= 0 && i < CELLS && j < CELLS && LID[j * NV + i] === 1; };
  CAVE.fire = { x: CAVE.x - 22, z: CAVE.z + 1, y: CAVE.y }; // костёр в большом зале: рядом с ним живёт Пурга
  const ceiling = (x, z) => below && x < CAVE.x && onLid(x, z) ? max(CAVE.y + .9, vault(x, z)) : 1e9; // высота потолка над точкой
  // в пещере стены из камня: не даём пройти сквозь них
  function keep(me) { const u = CAVE.x - me.x; if (!below || u < .2 || u > 42 || abs(me.z - CAVE.z) > 24 || me.y < CAVE.y - 3) return; const d = inside(me.x, me.z) + .85; if (d <= 0 || d > 1.8) return; const e = .15, gx = inside(me.x + e, me.z) - inside(me.x - e, me.z), gz = inside(me.x, me.z + e) - inside(me.x, me.z - e), l = hypot(gx, gz) || 1, k = min(d, .4); me.x -= gx / l * k; me.z -= gz / l * k; const v = (me.vx * gx + me.vz * gz) / l; if (v > 0) { me.vx -= gx / l * v; me.vz -= gz / l * v; } }

  // высота в любой точке: та же пара треугольников, которую рисует видеокарта, поэтому лапы не проваливаются
  function ground(x, z) {
    const u = clamp((x + HALF) / CELL, 0, CELLS - .001), v = clamp((z + HALF) / CELL, 0, CELLS - .001), i = floor(u), j = floor(v), a = u - i, b = v - j, q = j * NV + i, L = !below && LID[q] ? TOP : H;
    const p = L[q], r = L[q + 1], s = L[q + NV], t = L[q + NV + 1];
    return a + b < 1 ? p + (r - p) * a + (s - p) * b : t + (s - t) * (1 - a) + (r - t) * (1 - b);
  }
  // насколько крутой склон ещё держит лапы (1 — это 45 градусов). На горе в стороне от тропы камни и снег скользкие, поэтому срезать путь нельзя
  const inCave = (x, z) => below && x < CAVE.x + 1 && onLid(x, z);
  const hold = (x, z) => { const i = clamp(floor((x + HALF) / CELL + .5), 0, CELLS), j = clamp(floor((z + HALF) / CELL + .5), 0, CELLS), y = ground(x, z); return inCave(x, z) || y < 12 ? 1 : mix(1.1, mix(1, .9, ss(12, 24, y)), ss(.5, 3, roadD[j * NV + i])); };
  const onPath = (x, z) => inCave(x, z) || ground(x, z) < 13 || roadD[clamp(floor((z + HALF) / CELL + .5), 0, CELLS) * NV + clamp(floor((x + HALF) / CELL + .5), 0, CELLS)] < 1.5; // на тропе или внизу, где лазать можно
  const slope = (x, z) => [(ground(x + .5, z) - ground(x - .5, z)), (ground(x, z + .5) - ground(x, z - .5))]; // насколько круто и в какую сторону вверх

  /* ---------- раскраска: где мостовая, где грунтовая дорога, где вспаханное поле ---------- */
  const MASK = 2048, paint = document.createElement('canvas'); paint.width = paint.height = MASK;
  const pg = paint.getContext('2d', { willReadFrequently: true }), px = m => m / SIZE * MASK, X = x => px(x + HALF);
  pg.fillStyle = '#000'; pg.fillRect(0, 0, MASK, MASK); pg.globalCompositeOperation = 'lighter'; pg.lineCap = pg.lineJoin = 'round';
  // край делаем мягким: несколько линий одна в другой
  const soft = (color, width, draw) => { for (let k = 0; k < 8; k++) { pg.strokeStyle = pg.fillStyle = `rgba(${color},.125)`; draw(width + (k - 3.5) * .22); } };
  const line = (pts, w) => { pg.lineWidth = px(w); pg.beginPath(); for (const [x, z] of pts) pg.lineTo(X(x), X(z)); pg.stroke(); };
  for (const R of ROADS) soft('0,255,0', R.w * 2, w => line(R.p, w));
  const street = (list, w) => { pg.fillStyle = '#f00'; for (const [a, b, c, d] of list) pg.fillRect(X(a - w), X(b - w), px(c - a + w * 2), px(d - b + w * 2)); };
  street(ASPHALT, 4.9); street([[-37, 106, 37, 132]], 1.5);
  const disc = (color, x, z, r) => soft(color, r, w => { pg.beginPath(); pg.arc(X(x), X(z), px(w), 0, 7); pg.fill(); });
  disc('0,255,0', CROSS.x, CROSS.z, 7); disc('0,255,0', 166, -80, 12); for (const c of camps) disc('0,255,0', c.x, c.z, c.kind === 'top' ? 5 : 5.5);
  for (const [a, b, c, d] of FIELDS) { pg.fillStyle = '#00f'; pg.fillRect(X(a), X(b), px(c - a), px(d - b)); }
  for (let z = -22; z < 22; z += .5) for (let u = -1.5; u < 40; u += .5) { const x = CAVE.x - u; if (inside(x, CAVE.z + z) < .6) { pg.fillStyle = '#f0f'; pg.fillRect(X(x - .3), X(CAVE.z + z - .3), px(.6), px(.6)); } } // красный с синим — пол пещеры
  const house = (x0, z0, x1, z1) => { pg.fillStyle = 'rgba(255,0,0,.75)'; pg.fillRect(X(x0), X(z0), px(x1 - x0), px(z1 - z0)); }; // под домом травы нет

  /* ---------- дома и всё остальное, что построили звери ---------- */
  const boulders = [], blocked = []; // [x, z, радиус]: здесь дерево не посадить
  const kit = window.makeKit(T, scene, BOXES, ground, rnd);
  const life = window.buildTown(T, kit, { PLAZA, CROSS, STREETS, FIELDS, POND, ROADS, CITY_Y, ground, coast, rnd, blocked, house });
  const camp = window.buildCamps(T, kit, { camps, climb: TRAIL, PEAK, ground, rnd, blocked, house });
  const ALLEY = window.ALLEY, alley = window.buildAlley(T, kit); // тёмный закоулок за «Рыбным пиром»
  const ship = window.buildShip(T, kit, () => LG.night.value); // пиратский корабль у причала
  kit.finish(); for (const o of [...life.list, ...alley.list, ...ship.list]) scene.add(o); scene.add(camp.flag);
  for (const [x, z, s] of [[2.2, 5.4, 1.5], [3.4, -5, 1.2], [1, -5.8, 1.7], [4.6, 6.6, .7], [5.2, -5.6, .6]]) boulders.push([CAVE.x + x, CAVE.z + z, s]);
  blocked.push([CAVE.x + 4, CAVE.z, 9], [CAVE.x - 8, CAVE.z, 12]);
  const cave = window.buildCave(T, scene, kit, { CAVE, inside, vault, lid: (x, z) => { const u = (x + HALF) / CELL, v = (z + HALF) / CELL, i = floor(u), j = floor(v), a = u - i, b = v - j, q = j * NV + i; return mix(mix(TOP[q], TOP[q + 1], a), mix(TOP[q + NV], TOP[q + NV + 1], a), b); }, noise, rnd, BOXES });

  const maskTex = new T.CanvasTexture(paint); maskTex.flipY = false; maskTex.anisotropy = 4;
  const maskData = pg.getImageData(0, 0, MASK, MASK).data;
  // пол закоулка красим уже после этого: деревья смотрят в maskData, и весь остальной лес остаётся на своих местах
  pg.fillStyle = 'rgba(255,0,0,.8)'; pg.fillRect(X(20), X(152), px(18.6), px(7.9)); pg.fillRect(X(4.5), X(155.9), px(15.5), px(2.3)); for (const [x, z, r] of [[24, 158, 1], [29.5, 156.5, 1.3], [35.5, 154.4, 1.1], [33, 158.6, .9], [12, 157, .8]]) disc('0,255,0', x, z, r);
  const mask = (x, z) => { const q = (clamp(floor(X(z)), 0, MASK - 1) * MASK + clamp(floor(X(x)), 0, MASK - 1)) * 4; return [maskData[q] / 255, maskData[q + 1] / 255, maskData[q + 2] / 255]; };

  /* ---------- мелкий узор земли: травинки, камешки, булыжники и песок в одной картинке ---------- */
  const detail = (() => {
    const n = 512, out = new Uint8Array(n * n * 4), c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d', { willReadFrequently: true });
    const wrapDraw = f => { for (const ox of [-n, 0, n]) for (const oy of [-n, 0, n]) { g.save(); g.translate(ox, oy); f(); g.restore(); } };
    const layer = (k, draw) => { g.globalAlpha = 1; draw(); const d = g.getImageData(0, 0, n, n).data; for (let i = 0; i < n * n; i++) out[i * 4 + k] = d[i * 4]; };
    const grey = (v, a = 1) => `rgba(${v | 0},${v | 0},${v | 0},${a})`;
    layer(0, () => { g.fillStyle = grey(118); g.fillRect(0, 0, n, n); for (let i = 0; i < 5200; i++) { const x = rnd() * n, y = rnd() * n, a = rnd() * 7, l = 6 + rnd() * 13; g.strokeStyle = grey(50 + rnd() * 200, .5); g.lineWidth = 1 + rnd() * 1.8; wrapEdge(x, y, l, () => { g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(cos(a) * l * .5 + 2, sin(a) * l * .5, cos(a) * l, sin(a) * l); g.stroke(); }); } });
    function wrapEdge(x, y, r, f) { for (const ox of x < r ? [0, n] : x > n - r ? [0, -n] : [0]) for (const oy of y < r ? [0, n] : y > n - r ? [0, -n] : [0]) { g.save(); g.translate(x + ox, y + oy); f(); g.restore(); } }
    layer(1, () => { g.fillStyle = grey(120); g.fillRect(0, 0, n, n); for (let i = 0; i < 2600; i++) { const r = 1 + pow(rnd(), 4) * 17, v = 70 + rnd() * 150; wrapEdge(rnd() * n, rnd() * n, r + 2, () => { g.fillStyle = grey(v * .55, .5); g.beginPath(); g.ellipse(1.5, 2, r, r * .75, rnd(), 0, 7); g.fill(); g.fillStyle = grey(v, .8); g.beginPath(); g.ellipse(0, 0, r, r * .75, 1, 0, 7); g.fill(); }); } });
    layer(2, () => { // тротуар и площадь: каменные плитки
      g.fillStyle = grey(40); g.fillRect(0, 0, n, n); const m = 8, s = n / m;
      for (let j = 0; j < m; j++) for (let i = 0; i < m; i++) { const v = 165 + hash(i, j) * 45, x = (i + (j % 2) / 2 + .5) * s, y = (j + .5) * s; wrapEdge(x % n, y, s, () => { for (const [k, w, o] of [[1, .62, 3], [.93, 1, 0], [.7, 1.07, -2]]) { g.fillStyle = grey(min(255, v * w)); g.beginPath(); g.roundRect(-s * .485 * k, -s * .475 * k + o * .4, s * .97 * k, s * .95 * k, s * .06); g.fill(); } }); }
      for (let i = 0; i < 5000; i++) { g.fillStyle = grey(rnd() * 255, .07); g.fillRect(rnd() * n, rnd() * n, 3, 3); }
    });
    layer(3, () => { g.fillStyle = grey(128); g.fillRect(0, 0, n, n); for (let i = 0; i < 26000; i++) { g.fillStyle = grey(rnd() * 255, .16); g.fillRect(rnd() * n, rnd() * n, 2, 2); } });
    const t = new T.DataTexture(out, n, n, T.RGBAFormat); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
  })();

  /* ---------- земля ---------- */
  const weather = window.makeWeather(T, scene, { sky, ground, BOXES, SIZE, HALF });
  const landU = { ...weather.uniforms, uMask: { value: maskTex }, uDet: { value: detail }, uCave: { value: .3 }, uRoad: { value: ASPHALT.map(q => new T.Vector4((q[0] + q[2]) / 2, (q[1] + q[3]) / 2, (q[2] - q[0]) / 2, (q[3] - q[1]) / 2)) } };
  // Краску земли считает видеокарта для каждой точки экрана: по высоте, крутизне и по карте дорог
  const landMat = lid => {
    const mat = new T.MeshLambertMaterial(); mat.name = 'land'; mat.customProgramCacheKey = () => 'land' + lid;
    mat.onBeforeCompile = o => {
      Object.assign(o.uniforms, landU);
      o.vertexShader = 'varying vec3 vW; varying vec3 vGN;\n' + o.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vW = position; vGN = normal;');
      o.fragmentShader = `varying vec3 vW; varying vec3 vGN; float gWet = 0., gPool = 0., gSnow = 0.; uniform sampler2D uMask, uDet; uniform vec3 uShine; uniform float uCave, uWet, uRain, uTime; float h2(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); } float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y); } uniform vec4 uRoad[${ASPHALT.length}];\n` + o.fragmentShader.replace('#include <color_fragment>', `
        vec2 p = vW.xz; vec3 w = ${lid ? 'vec3(0.)' : `texture2D(uMask, p / ${SIZE.toFixed(1)} + .5).rgb`};
        vec4 d = texture2D(uDet, p * .33), e = texture2D(uDet, p * .041 + .3), f = texture2D(uDet, p * .009), m = texture2D(uDet, p * .013 + .7, 3.5);
        float up = normalize(vGN).y, big = clamp((m.r - .46) * 2.2 + (m.g - .45) * 1.6 + .42, 0., 1.) + (e.a - .5) * .3, y = vW.y;
        vec3 c = mix(vec3(.062, .092, .028), vec3(.165, .195, .075), clamp(big, 0., 1.)) * (.55 + .95 * d.r);                  // трава
        c = mix(c, vec3(.215, .19, .10) * (.6 + .8 * d.r), smoothstep(.45, .62, m.g + (d.g - .5) * .12) * .5);                         // сухая трава
        float cold = smoothstep(15., 27., y + (e.g - .5) * 12.);
        c = mix(c, vec3(.15, .145, .10) * (.55 + .9 * d.g), cold * .85);
        vec3 rock = mix(vec3(.115, .11, .105), vec3(.29, .275, .26), e.g * .7 + d.g * .4) * (.62 + .7 * texture2D(uDet, vec2(p.x + p.y, y * 1.7) * .16).g);
        c = mix(c, rock, smoothstep(.80, .70, up + (d.g - .5) * .12));                                                          // камень на крутых местах
        float snow = smoothstep(29., 36., y + (m.r - .5) * 40. + (e.g - .5) * 5. + (d.g - .5) * 2.5) * smoothstep(.50, .66, up + (d.g - .5) * .1);
        c = mix(c, vec3(.70, .755, .82) * (.86 + .1 * d.a + .12 * e.a), snow);                                                               // снег на вершинах
        vec3 sand = mix(vec3(.40, .335, .235), vec3(.54, .47, .35), e.a * .5 + d.a * .6);
        c = mix(c, sand, smoothstep(1.75, 1.15, y + (e.g - .5) * .9) * smoothstep(.72, .85, up));                              // пляж
        float dirt = smoothstep(.38, .62, w.g + (d.g - .5) * .5) * (1. - snow * .35);
        c = mix(c, mix(vec3(.225, .18, .13), vec3(.50, .52, .55), smoothstep(26., 36., y) * .6) * (.5 + .9 * d.g), dirt);                                                                // грунтовая дорога
        float soil = smoothstep(.4, .6, w.b); c = mix(c, vec3(.135, .095, .062) * (.6 + .5 * d.g) * (.72 + .42 * sin(p.x * 7.)), soil);     // вспаханное поле
        float cave = smoothstep(.4, .6, min(w.r, w.b)), pave = smoothstep(.45, .55, w.r) * (1. - cave);
        if (pave > 0.) {
          vec3 slab = vec3(.30, .29, .275) * (.42 + .72 * texture2D(uDet, p * .21).b) * (.8 + .4 * e.g); c = mix(c, slab, pave);
          float near = 99., second = 99.; vec2 line = vec2(9.);                                                                 // ближайшая улица и вторая по близости
          for (int i = 0; i < ${ASPHALT.length}; i++) { vec2 q = abs(p - uRoad[i].xy) - uRoad[i].zw; float r = max(q.x, q.y); if (r < near) { second = near; near = r; vec2 o = p - uRoad[i].xy; line = uRoad[i].z > uRoad[i].w ? o.yx : o; } else second = min(second, r); }
          float px = fwidth(near) + .001, tar = 1. - smoothstep(3.15 - px, 3.15 + px, near), patchy = smoothstep(.3, .75, m.a * .5 + m.g * .5);
          // кирпичная мостовая: поперёк улицы — ряды кирпичей со сдвигом, на перекрёстке они лежат наискосок, по краям — полоса вдоль
          bool edge = near > 2.55 && near < 3.15, turn = second < 3.15; vec2 b = turn ? mat2(.7071, .7071, -.7071, .7071) * p : edge ? vec2(line.y, abs(line.x)) : line; b /= vec2(.44, .22); float row = floor(b.y); b.x += .5 * mod(row, 2.); vec2 id = vec2(floor(b.x), row), q = abs(fract(b) - .5), aw = fwidth(b) + .001; float far_ = smoothstep(.25, .9, max(aw.x, aw.y)), gap = max(smoothstep(.455 - aw.x, .485 + aw.x, q.x), smoothstep(.41 - aw.y, .47 + aw.y, q.y)), r1 = h2(id + 3.), r2 = h2(id * 1.7 + 11.);
          vec3 brick = mix(mix(vec3(.235, .098, .062), vec3(.335, .165, .098), r1), vec3(.20, .135, .115), step(.82, r2)) * (.78 + .4 * r2) * (.72 + .5 * texture2D(uDet, p * .9).a); if (edge && !turn) brick *= .72;
          vec3 road = mix(mix(brick, vec3(.115, .10, .085) * (.7 + .5 * d.g), gap * .85), vec3(.225, .115, .078) * (.72 + .5 * d.a), far_ * .9) * mix(1.1, .88, patchy);
          c = mix(c, road, tar * pave);
          c = mix(c, vec3(.36, .355, .34) * (.7 + .4 * d.g), smoothstep(.17, .13, abs(near - 3.3)) * pave); c *= 1. - .45 * smoothstep(.1, .0, abs(near - 3.1)) * pave; // бордюр и тень от него
        }
        c = mix(c, vec3(.19, .175, .16) * (.4 + .9 * d.g) * uCave, cave);                                                         // пол пещеры
        c *= mix(.45, 1., smoothstep(-.1, .22, y));                                                                             // мокрый песок темнее
        gSnow = snow;
        // дождь: земля темнеет, а в ямках и на дороге собираются лужи
        gWet = ${lid ? '0.' : 'uWet * (1. - snow) * (1. - cave)'}; if (gWet > .01) { float flat_ = smoothstep(.985, .998, up), hole = n2(p * .33 + 40.) * .68 + n2(p * .95 + 9.) * .24 + n2(p * 3.1) * .08; gPool = smoothstep(.97 - .29 * gWet, 1.0 - .29 * gWet, hole + .04 * pave + .05 * dirt) * flat_ * smoothstep(1.2, 2., y) * (1. - soil); c *= mix(1., .62, gWet * max(.55, pave)); c = mix(c, c * .5, gPool); }
        diffuseColor.rgb = c;`).replace('#include <opaque_fragment>', `
        if (gWet > .01) { vec3 V = normalize(cameraPosition - vW); vec2 q = vW.xz * 4.5, ce = floor(q), fr = fract(q) - .5; float h = fract(sin(dot(ce, vec2(12.99, 78.23))) * 43758.5), a = fract(uTime * 1.3 + h), r = length(fr + (vec2(h, fract(h * 17.)) - .5) * .4), ring = sin((r - a * .5) * 34.) * smoothstep(.09, 0., abs(r - a * .5)) * (1. - a) * uRain;
          float look = pow(1. - max(V.y, 0.), 3.); outgoingLight = mix(outgoingLight, uShine * (.85 + ring * .5), gPool * (.22 + .68 * look) + gWet * (1. - gPool) * look * .22); }
        // на рассвете и закате рыжий свет делал снег коричневым. Поэтому снегу оставляем только каплю тепла
        if (gSnow > .01) { float l = dot(outgoingLight, vec3(.3, .59, .11)), warm = smoothstep(0., .1, (outgoingLight.r - outgoingLight.g) / max(l, .01)); outgoingLight = mix(outgoingLight, l * vec3(1., 1.01, 1.12) * 1.6, gSnow * warm * .92); }
        #include <opaque_fragment>`);
    };
    return mat;
  };
  const LANDS = [], landDetail = (x, z) => { for (const q of LANDS) { const l = max(abs(q.x - x), abs(q.z - z)), g = l < 36 + 60 ? q.near : q.far; if (q.o.geometry !== g) q.o.geometry = g; } };
  {
    const mat = landMat(false);
    // режем землю на 81 кусок: те, что за спиной у камеры, видеокарта не рисует
    const parts = 9, m = CELLS / parts, N = new Float32Array(H.length * 3);
    for (let j = 0; j < NV; j++) for (let i = 0; i < NV; i++) { const q = j * NV + i, h = (a, b) => H[clamp(b, 0, CELLS) * NV + clamp(a, 0, CELLS)], nx = h(i - 1, j) - h(i + 1, j), nz = h(i, j - 1) - h(i, j + 1), l = hypot(nx, 2 * CELL, nz); N.set([nx / l, 2 * CELL / l, nz / l], q * 3); }
    for (let b = 0; b < parts; b++) for (let a = 0; a < parts; a++) {
      const P = [], Q = [];
      for (let j = 0; j <= m; j++) for (let i = 0; i <= m; i++) { const q = (b * m + j) * NV + a * m + i; P.push(at(a * m + i), H[q], at(b * m + j)); Q.push(N[q * 3], N[q * 3 + 1], N[q * 3 + 2]); }
      // step — через сколько точек брать углы треугольников: вблизи 1, вдалеке 2. Там треугольников вчетверо меньше, а глазу разница не видна
      const net = step => { const I = []; for (let j = 0; j < m; j += step) for (let i = 0; i < m; i += step) { const q = j * (m + 1) + i, r = q + step * (m + 1); I.push(q, r, q + step, q + step, r, r + step); } return I; };
      // «юбка»: край куска загибается вниз, чтобы между подробным и простым куском не было щелей
      const edge = []; for (let i = 0; i <= m; i++) edge.push([i, 0]); for (let j = 1; j <= m; j++) edge.push([m, j]); for (let i = m - 1; i >= 0; i--) edge.push([i, m]); for (let j = m - 1; j >= 0; j--) edge.push([0, j]);
      const low = P.length / 3; for (const [i, j] of edge) { const q = (j * (m + 1) + i) * 3; P.push(P[q], P[q + 1] - 1.6, P[q + 2]); Q.push(Q[q], Q[q + 1], Q[q + 2]); } const skirt = []; for (let k = 0; k + 1 < edge.length; k++) { const a = edge[k][1] * (m + 1) + edge[k][0], b = edge[k + 1][1] * (m + 1) + edge[k + 1][0]; skirt.push(a, b, low + k, b, low + k + 1, low + k); }
      const pos = new T.Float32BufferAttribute(P, 3), nor = new T.Float32BufferAttribute(Q, 3), shape = step => { const g = new T.BufferGeometry(); g.setAttribute('position', pos); g.setAttribute('normal', nor); g.setIndex([...net(step), ...skirt]); return g; };
      const o = new T.Mesh(shape(1), mat); o.receiveShadow = true; o.renderOrder = 1; /* землю рисуем после домов: то, что они закрыли, красить не нужно */ scene.add(o); LANDS.push({ o, near: o.geometry, far: m % 2 ? o.geometry : shape(2), x: at(a * m + m / 2), z: at(b * m + m / 2) });
    }
    // второй слой: гора над пещерой
    const P = [], I = [], M = new Map(), put = q => { if (!M.has(q)) { M.set(q, P.length / 3); P.push(at(q % NV), TOP[q], at(floor(q / NV))); } return M.get(q); };
    for (let q = 0; q < LID.length; q++) if (LID[q]) I.push(put(q), put(q + NV), put(q + 1), put(q + 1), put(q + NV), put(q + NV + 1));
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals();
    const o = new T.Mesh(g, Object.assign(landMat(true), { shadowSide: T.DoubleSide })); o.castShadow = o.receiveShadow = true; scene.add(o);
  }

  /* ---------- океан ---------- */
  // высоту дна кладём в картинку: по ней вода знает, где мелко, где глубоко и где пена
  const depth = new T.DataTexture(new Uint8Array(NV * NV).map((_, q) => clamp((H[q] + 6) / 8) * 255), NV, NV, T.RedFormat); depth.unpackAlignment = 1; depth.magFilter = depth.minFilter = T.LinearFilter; depth.needsUpdate = true;
  const seaU = { uT: { value: 0 }, uDepth: { value: depth }, uDet: { value: detail }, uSun: LG.key, uAll: LG.all, uSunC: LG.sun, uFog: { value: scene.fog.color }, uFar: { value: new T.Vector2(...FOG) } };
  const sea = new T.Mesh(new T.CircleGeometry(1100, 72).rotateX(-PI / 2), new T.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: seaU,
    vertexShader: 'varying vec3 vW; void main(){ vW = (modelMatrix * vec4(position, 1.)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(vW, 1.); }',
    fragmentShader: `varying vec3 vW; uniform float uT; uniform sampler2D uDepth, uDet; uniform vec3 uSun, uFog, uAll, uSunC; uniform vec2 uFar;
      void main(){
        vec2 p = vW.xz, uv = ((p + ${HALF.toFixed(1)}) / ${CELL.toFixed(2)} + .5) / ${NV.toFixed(1)};
        float inMap = step(abs(p.x), ${HALF.toFixed(1)}) * step(abs(p.y), ${HALF.toFixed(1)}), deep = mix(6., 6. - texture2D(uDepth, uv).r * 8., inMap);
        vec2 a = texture2D(uDet, p * .045 + uT * vec2(.012, .008)).ga, b = texture2D(uDet, p * .11 - uT * vec2(.016, -.011)).ga, l = texture2D(uDet, p * .012 + uT * .003).ga;
        float dist = distance(cameraPosition, vW), calm = exp(-dist * .012);
        vec3 N = normalize(vec3((a.x - .5) * .5 + (b.x - .5) * .4 + (l.x - .5) * .4, 1.6 + (1. - calm) * 2., (a.y - .5) * 1.4 + (b.y - .5) * .9 + (l.y - .5))), V = normalize(cameraPosition - vW);
        float fres = pow(1. - max(dot(N, V), 0.), 4.);
        vec3 c = mix(vec3(.12, .27, .26), vec3(.022, .085, .125), smoothstep(.1, 4.5, deep)); c = mix(c, vec3(.42, .52, .60), .12 + .75 * fres);
        vec3 shine = uSunC * .8 * pow(max(dot(reflect(-V, N), uSun), 0.), 180.);
        float wave = sin(deep * 9. + uT * 1.3 + (a.x + b.x) * 5.), foam = smoothstep(.42, .0, deep) * smoothstep(-.1, .5, wave + (b.x - .5) * 2.) + smoothstep(.12, .02, deep);
        c = mix(c, vec3(.80, .84, .86), clamp(foam, 0., 1.) * .8);
        c = c * uAll + shine; float al = mix(.35, .94, smoothstep(0., 2.2, deep)); al = max(al, clamp(foam, 0., 1.) * .85); al = mix(al, 1., fres * .6);
        gl_FragColor = vec4(c, al);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        vec3 fg = pow(uFog, vec3(1. / 2.2)); gl_FragColor.rgb = mix(gl_FragColor.rgb, fg, smoothstep(uFar.x, uFar.y, dist)); gl_FragColor.a = mix(gl_FragColor.a, 1., smoothstep(uFar.x, uFar.y, dist));
      }`,
  }));
  sea.renderOrder = 1; scene.add(sea);
  const surf = window.makeSurf(T, scene, { H, NV, CELL, HALF, ground, uniforms: seaU, skip: (x, z) => hypot(x - POND.x, z - POND.z) < POND.r + 12 || window.SHIP.has(x, z, 1.2) }), wave = window.makeWave(T, scene, seaU, () => LG.all.value.g), log = window.makeLog(T, scene, () => LG.all.value.g, ground);

  /* ---------- деревья и камни ---------- */
  const PLACES = { pine: [], leaf: [], birch: [], rock: [] }, plants = window.makePlants(T, scene, { rnd, noise, SIZE });
  const free = (x, z, r) => { const w = mask(x, z); return w[0] + w[1] + w[2] < .05 && ![[r, 0], [-r, 0], [0, r], [0, -r]].some(([a, b]) => { const q = mask(x + a, z + b); return q[0] + q[1] + q[2] > .3; }) && !blocked.some(b => hypot(b[0] - x, b[1] - z) < b[2] + r); };
  const round = (x, y, z, r, h) => BOXES.push({ x0: x - r, x1: x + r, y0: y, y1: y + h, z0: z - r, z1: z + r, cx: x, cz: z, r });
  const plant = (kind, x, z, s, color) => { if (ALLEY.has(x, z, .6)) { rnd(); blocked.push([x, z, 1.5 * s]); return; } /* в закоулке деревья не растут */ const y = ground(x, z); PLACES[kind].push([x, y - (kind === 'rock' ? s * .25 : .12), z, s, rnd() * 7, color]); blocked.push([x, z, kind === 'rock' ? s : 1.5 * s]); if (kind === 'rock') { round(x, y - 1, z, s * .86, 1 + s * .3); round(x, y - 1, z, s * .5, 1 + s * .47); } else round(x, y - .5, z, .24 * s, 3.2 * s); };
  for (let i = 0; i < 17000; i++) {
    const x = (rnd() - .5) * SIZE, z = (rnd() - .5) * SIZE, y = ground(x, z), [gx, gz] = slope(x, z), steep = hypot(gx, gz), grove = noise(x * .03 + 40, z * .03);
    if (y < 2.3) continue;
    const r = hypot(x - PEAK.x, z - PEAK.z), hill = r < WIDE * .9 || HILLS.some(q => hypot(x - q[0], z - q[1]) < q[2] * .85), town = cityAt(x, z), farm = farmAt(x, z);
    if (rnd() < (hill ? .16 : .05) && steep < 1.1 && !town && !farm) { const s = hill ? .4 + rnd() * rnd() * 3.2 : .25 + rnd() * .6; if (free(x, z, s + .5)) plant('rock', x, z, s, y > 33 ? '#e4e8ee' : '#ffffff'); continue; }
    if (steep > .8) continue;
    const dull = ['#ffffff', '#e6e2cc', '#dcd6b8', '#d8e2d0'][floor(rnd() * 4)];
    if (hill) { if (y < 40 && rnd() < .75 + (grove - .5) - ss(24, 40, y) * .55 && free(x, z, 1.2)) plant('pine', x, z, .75 + rnd() * .85, y > 32 ? '#dbe4ea' : dull); }
    else if (rnd() < (town ? .2 : farm ? .05 : .06 + ss(.45, .7, grove) * .9) && free(x, z, town ? 1.2 : 1.5)) plant(rnd() < .3 ? 'birch' : !town && rnd() < .18 ? 'pine' : 'leaf', x, z, town ? .62 + rnd() * .3 : .8 + rnd() * .55, dull);
  }
  for (const [x, z, s] of boulders) if (hypot(...slope(x, z)) < 1) plant('rock', x, z, s, '#d8d8d8'); // валуны у входа в пещеру
  plants.build(PLACES);
  const mists = window.makeMist(T, scene, { trees: [...PLACES.pine, ...PLACES.leaf, ...PLACES.birch], ground, sky, SIZE, HALF }); // утренний туман и лучи

  /* ---------- трава вокруг кота ---------- */
  // Травы на весь остров не хватило бы никакой видеокарты. Поэтому кустики есть только рядом с котом
  // и незаметно перепрыгивают вперёд, когда он бежит.
  const heightTex = new T.DataTexture(H, NV, NV, T.RedFormat, T.FloatType); heightTex.needsUpdate = true;
  const AREA = 34, TUFTS = 13000, wind = window.WIND(T), grassU = { uWind: wind.uniform, uT: { value: 0 }, uC: { value: new T.Vector3() }, uMask: landU.uMask, uDet: landU.uDet, uH: { value: heightTex }, uAll: LG.all, uBald: { value: new T.Vector3() } }; // uBald — вытоптанная полянка: x, z и радиус, травы там нет
  {
    const g = new T.InstancedBufferGeometry(), P = [], B = [], I = [];
    for (let b = 0; b < 4; b++) { const a = b * 1.7 + .3, dx = cos(a), dz = sin(a), lean = .1 + b * .03, h = .2 + (b % 3) * .06, o = P.length / 3; for (const [w, t] of [[-.02, 0], [.02, 0], [-.013, .55], [.013, .55], [0, 1]]) { P.push(dx * w + dz * (lean * t * t + .03 * b), h * t, dz * w - dx * (lean * t * t + .03 * b)); B.push(t); } I.push(o, o + 1, o + 2, o + 2, o + 1, o + 3, o + 2, o + 3, o + 4); }
    g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('aT', new T.Float32BufferAttribute(B, 1)); g.setIndex(I);
    const S = new Float32Array(TUFTS * 4); for (let i = 0; i < S.length; i++) S[i] = rnd(); g.setAttribute('aS', new T.InstancedBufferAttribute(S, 4)); g.instanceCount = TUFTS;
    const m = new T.Mesh(g, new T.ShaderMaterial({ side: T.DoubleSide, uniforms: grassU,
      vertexShader: `attribute float aT; attribute vec4 aS; uniform float uT; uniform vec4 uWind; uniform vec3 uC, uBald; uniform sampler2D uMask, uDet, uH; varying vec3 vC;
        float hAt(ivec2 q){ return texelFetch(uH, clamp(q, 0, ${CELLS}), 0).r; }
        void main(){
          vec2 p = mod(aS.xy * ${AREA.toFixed(1)} - uC.xz, ${AREA.toFixed(1)}) - ${(AREA / 2).toFixed(1)} + uC.xz, u = (p + ${HALF.toFixed(1)}) / ${CELL.toFixed(2)}, f = fract(u); ivec2 i = ivec2(floor(u));
          float a = hAt(i), b = hAt(i + ivec2(1, 0)), c = hAt(i + ivec2(0, 1)), d = hAt(i + 1), y = f.x + f.y < 1. ? a + (b - a) * f.x + (c - a) * f.y : d + (c - d) * (1. - f.x) + (b - d) * (1. - f.y);
          vec3 w = textureLod(uMask, p / ${SIZE.toFixed(1)} + .5, 0.).rgb; float steep = max(abs(b - a), abs(c - a)) / ${CELL.toFixed(2)}, big = clamp((textureLod(uDet, p * .013 + .7, 3.5).r - .46) * 2.2 + (textureLod(uDet, p * .013 + .7, 3.5).g - .45) * 1.6 + .42, 0., 1.);
          float s = step(w.r + w.g + w.b, .18 + aS.w * .15) * smoothstep(1.7, 2.3, y) * smoothstep(28., 20., y) * smoothstep(.75, .5, steep) * smoothstep(${(AREA / 2).toFixed(1)}, ${(AREA / 2 - 5).toFixed(1)}, distance(p, uC.xz)) * (.65 + aS.z * .8) * smoothstep(uBald.z - .5, uBald.z + .3, distance(p, uBald.xy) + step(uBald.z, 0.) * 9.);
          float r = aS.w * 6.28; vec3 q = position * s; q.xz = mat2(cos(r), sin(r), -sin(r), cos(r)) * q.xz; float gust = .5 + .5 * sin(dot(p, uWind.xy) * .42 - uWind.w * 1.9 + .8 * sin(dot(p, vec2(-uWind.y, uWind.x)) * .3)); q.xz += uWind.xy * aT * aT * s * uWind.z * (.03 + .2 * gust + .035 * sin(uWind.w * 5. + aS.z * 6.)); // по траве бегут волны
          vec2 away = p - uC.xz; q.xz += normalize(away + .001) * aT * s * .16 * smoothstep(.55, .1, length(away)); // под лапами трава приминается
          float flower = step(.99, aS.z) * step(.9, aT); vec3 pet = aS.w < .5 ? vec3(.62, .6, .54) : vec3(.5, .42, .14);
          vC = mix(vec3(.035, .055, .015), mix(vec3(.11, .165, .045), vec3(.27, .285, .115), clamp(big + (aS.z - .5) * .4, 0., 1.)), aT); vC = mix(vC, pet, flower);
          gl_Position = projectionMatrix * viewMatrix * vec4(p.x + q.x, y + q.y, p.y + q.z, 1.);
        }`,
      fragmentShader: `varying vec3 vC; uniform vec3 uAll; void main(){ gl_FragColor = vec4(vC * 1.35 * uAll, 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` }));
    m.frustumCulled = false; scene.add(m);
  }

  /* ---------- быстрый поиск: какие стены и крыши рядом ---------- */
  // На острове больше тысячи предметов. Проверять все на каждом шагу долго, поэтому раскладываем их по клеткам карты.
  const GRID = 6, NG = Math.ceil(SIZE / GRID), cells = Array.from({ length: NG * NG }, () => []), none = [];
  const cellOf = v => clamp(floor((v + HALF) / GRID), 0, NG - 1);
  for (const b of BOXES) for (let j = cellOf(b.z0 - .6); j <= cellOf(b.z1 + .6); j++) for (let i = cellOf(b.x0 - .6); i <= cellOf(b.x1 + .6); i++) cells[j * NG + i].push(b);
  const spots = (b, f) => { for (let j = cellOf(b.z0 - .6); j <= cellOf(b.z1 + .6); j++) for (let i = cellOf(b.x0 - .6); i <= cellOf(b.x1 + .6); i++) f(cells[j * NG + i]); };
  const close = (x, z) => abs(x) < HALF && abs(z) < HALF ? cells[cellOf(z) * NG + cellOf(x)] : none;
  const along = (x0, z0, x1, z1) => { const out = new Set(); for (let j = cellOf(min(z0, z1)); j <= cellOf(max(z0, z1)); j++) for (let i = cellOf(min(x0, x1)); i <= cellOf(max(x0, x1)); i++) for (const b of cells[j * NG + i]) out.add(b); return out; };

  /* ---------- карта в углу экрана ---------- */
  const drawChart = N2 => { // N2 — сколько точек в ширину: для угла экрана мало, для большой карты много
    const chart = document.createElement('canvas'); chart.width = chart.height = N2;
    const g = chart.getContext('2d'), im = g.createImageData(N2, N2);
    for (let j = 0; j < N2; j++) for (let i = 0; i < N2; i++) {
      const x = -HALF + (i + .5) * SIZE / N2, z = -HALF + (j + .5) * SIZE / N2, y = ground(x, z), w = mask(x, z), l = .82 + clamp((ground(x + 1.5, z) - ground(x - 1.5, z)) * -.12 + .18, -.2, .4);
      let c = y < 0 ? [mix(38, 84, clamp(1 + y / 5)), mix(76, 122, clamp(1 + y / 5)), mix(98, 134, clamp(1 + y / 5))] : y < 1.5 ? [190, 174, 138] : y > 33 ? [222, 228, 234] : y > 20 ? [128, 124, 116] : [104, 120, 76];
      if (w[2] > .5) c = [150, 126, 74]; if (w[1] > .4) c = [170, 148, 116]; if (w[0] > .4 && w[2] < .4) c = [158, 92, 68];
      const q = (j * N2 + i) * 4, k = y < 0 ? 1 : l; im.data.set([c[0] * k, c[1] * k, c[2] * k, 255], q);
    }
    g.putImageData(im, 0, 0);
    const U = m => m / SIZE * N2; g.fillStyle = '#7d4a3c'; for (const [x, z, a, b] of kit.roofs) g.fillRect(U(x + HALF - a), U(z + HALF - b), max(2, U(a * 2)), max(2, U(b * 2)));
    ship.chart(g, U, HALF); for (const c of camps) { g.fillStyle = '#e08a2e'; g.beginPath(); g.arc(U(c.x + HALF), U(c.z + HALF), N2 / 75, 0, 7); g.fill(); } g.fillStyle = '#16181a'; g.beginPath(); g.arc(U(CAVE.x + HALF), U(CAVE.z + HALF), N2 / 66, 0, 7); g.fill(); // рыжие точки — костры, чёрная — пещера
    return chart;
  }, chart = drawChart(224);
  // как называется место, где стоит кот
  let high = 0; const place = (x, z, y = high) => rooms.here() ? rooms.here().name : ship.place(x, z, y) || (ALLEY.has(x, z) ? 'Тёмный закоулок' : dark > .5 ? 'Пещера' : camps.some(c => hypot(c.x - x, c.z - z) < 8 && c.kind !== 'top') ? 'Привал' : hypot(x - POND.x, z - POND.z) < POND.r + 5 ? 'Озеро на ферме' : ground(x, z) < 1.4 && !cityAt(x, z) ? 'Берег океана' : hypot(x - PEAK.x, z - PEAK.z) < 9 ? 'Вершина горы' : ground(x, z) > 14 ? 'Горы' : farmAt(x, z) > .3 || hypot(x - POND.x, z - POND.z) < 24 ? 'Ферма' : abs(x - PLAZA.x) < 38 && abs(z - PLAZA.z) < 14 ? 'Главная площадь' : cityAt(x, z) > .3 ? 'Город' : hypot(x, z) < 12 ? 'Перекрёсток' : 'Дорога и луга');
  // мороз: начинается там, где лежит снег, и к вершине крепчает. В пещере ветра нет, поэтому там не мёрзнут
  const EYE = new T.Vector3(); // где камера: её каждый кадр сообщает main.js
  const chill = (x, y, z) => rooms.here() || y < 30 || y - ground(x, z) > 12 || (below && x < CAVE.x - 1 && onLid(x, z)) ? 0 : ss(30, 36, y) * mix(.2, .36, ss(40, 95, y));
  let dark = 0, storm = 0; const lamps = window.makeLamps(T, scene); lamps.street(kit.lights);
  const rooms = window.makeRooms(T, scene, kit, { lamps, add: list => { for (const b of list) spots(b, c => c.push(b)); }, remove: list => { for (const b of list) spots(b, c => { const i = c.indexOf(b); if (i >= 0) c.splice(i, 1); }); } }); for (const l of [...alley.lamps, ...ship.lamps]) lamps.add(l); let indoor = 0, gloom = 0; const WARM = new T.Color(.8, .66, .5);

  // вода: фонтан, пруд и берег океана. water(x, z, y) — на какой высоте здесь вода (−99 — воды нет)
  const drops = window.makeDrops(T, scene), fount = window.makeFountain(T, scene, kit.places.fountain, drops);
  const water = (x, z, y) => { const f = fount.water(x, z, y); return f > -9 ? f : y < .5 && ground(x, z) < 0 ? 0 : -99; };
  const balls = window.makeBalls(T, scene, kit.balls, { ground, close, water, drops, ripple: fount.poke });
  // подземная лаборатория: стоит за краем острова, поэтому для неё свои стены, пол и свет
  const lab = window.makeLab(T, scene, { K: kit, lamps, LG, sun, hemi }), deep = window.LAB.has;

  const surface = (x, z, y) => {
    if (deep(x)) return 'stone'; const h = ground(x, z); if (rooms.here() || y > h + .15) return 'wood'; if (inCave(x, z)) return 'stone';
    const [a, b, c] = mask(x, z), s = slope(x, z); if (a > .4) return 'stone'; if (h > 31 && hypot(...s) < 1.3) return 'snow'; if (b > .45 || c > .5 || h < 1.5) return 'sand'; return hypot(...s) > .9 ? 'stone' : 'grass';
  };
  return {
    water: (x, z, y) => deep(x) ? -99 : water(x, z, y), drops, wave, surf, log, pond: POND, fount, balls, kit, ship, lab, drawChart, streets: STREETS,
    lane, paths: ROADS, bald: (x, z, r) => grassU.uBald.value.set(x, z, r), scene, BOXES, sun, bakeSky, ground: (x, z) => deep(x) ? window.LAB.y : ground(x, z), slope: (x, z) => deep(x) ? [0, 0] : slope(x, z), hold: (x, z) => deep(x) ? 1 : hold(x, z), onPath: (x, z) => deep(x) || onPath(x, z), close: (x, z) => deep(x) ? lab.close(x, z) : close(x, z), along: (a, b, c, d) => deep(a) ? lab.along(a, b, c, d) : along(a, b, c, d), chart, place: (x, z, y) => deep(x) ? lab.place(x, z) : place(x, z, y), SIZE, far: 1100, roads: ROADS.map(R => R.p), houses: kit.roofs, doors: kit.doors, camps, chill: (x, y, z) => deep(x) ? lab.chill(x, z) : chill(x, y, z), keep, ceiling, cave: { ...CAVE, inside }, dark: () => lab.inside ? 1 : dark, sky, lamps, rooms, indoor: () => indoor,
    // по чему идёт кот: от этого зависит звук шагов. И близко ли море (1 — у самой воды, 0 — далеко)
    weather, mists, wind, eye: EYE, surface, seaside: (x, z) => deep(x) ? 0 : clamp(1 - (coast(x, z) - .03) * 4.2, 0, 1),
    start: [0, ground(0, 129), 129],
    blink() {},
    // игра зовёт это в начале каждого шага: ground должен знать, под сводом кот или на горе
    layer(y) { below = y < CAVE.y + 6; },
    update(dt, time, x, y, z) {
      if (lab.update(dt, time, { x, y, z })) { mists.hide(); lamps.update(dt, time, { x, y, z }); return; } // кот под землёй: остров отдыхает
      seaU.uT.value = grassU.uT.value = time; grassU.uC.value.set(x, y, z); life(dt, time); fount.update(dt, time, x, z); drops.update(dt); surf.near(x, z); wave.update(dt); log.update(dt); camp.wave(time); kit.update(x, z); plants.update(x, z); landDetail(x, z);
      weather.update(dt, x, y, z, (1 - dark) * (rooms.here() ? 0 : 1), EYE); wind.update(dt, weather.now, y);
      rooms.update(dt, time, { x, y, z }); indoor += ((rooms.here() ? 1 : 0) - indoor) * min(1, dt * 6); if (indoor > .01) { LG.sky.value.lerp(WARM, .6 * indoor); hemi.color.lerp(WARM, .6 * indoor); hemi.groundColor.lerp(WARM, .35 * indoor); } // в доме свет тёплый
      const u = CAVE.x - x, deep = below && u > 0 && u < 42 && onLid(x, z) && inside(x, z) < .5 ? ss(0, 9, u) : 0; dark += (deep - dark) * min(1, dt * 2.5);
      hemi.intensity = mix(sky.state.hemi, .6, dark); scene.environmentIntensity *= 1 - .8 * dark; sun.intensity *= 1 - .95 * dark; /* в глубину пещеры солнце не попадает */
      high = y; gloom += ((rooms.here() ? 0 : max(alley.gloom(x, y, z), ship.gloom(x, y, z))) - gloom) * min(1, dt * 3); alley.update(dt, x, z); ship.update(dt, time, x, y, z); if (gloom > .01) { const k = 1 - .5 * gloom; hemi.intensity *= k; scene.environmentIntensity *= k; sun.intensity *= 1 - .72 * gloom; LG.sky.value.multiplyScalar(k); LG.sun.value.multiplyScalar(1 - .72 * gloom); } // между домами мрачно даже днём
      lamps.update(dt, time, { x, y, z }); landU.uCave.value = mix(.3, 1.7, dark); cave.uK.value = mix(.55, 1.5, dark);
      storm += (min(1, chill(x, y, z) * 2.6) - storm) * min(1, dt); const mist = weather.now.fog * (1 - indoor); scene.fog.near = mix(mix(FOG[0], 30, storm), 4, mist); scene.fog.far = mix(mix(FOG[1], 330, storm), 95, Math.sqrt(mist) * mist + (mist - Math.sqrt(mist) * mist) * .6); seaU.uFar.value.set(scene.fog.near, scene.fog.far); // в метель видно хуже
      mists.update(dt, time, EYE, (1 - dark) * (1 - indoor) * (1 - storm), weather.now);
    },
  };
};
