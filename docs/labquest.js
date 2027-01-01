// Головоломки и робосторожи в лаборатории Клыка.
// 1) провода в щитовой включают ток; 2) лазеры пропускают только невидимку; 3) треснувшую стену ломает взрыв;
// 4) в морозильнике не мёрзнет только тёплая шуба; 5) код от двери собирают из четырёх цифр, спрятанных в разных комнатах.
// ctx: A — план комнат, K — строительный набор, group — куда складывать детали, state и save — что уже сделано, put — добавить стену, close — стены рядом, doors — двери, env() — связь с main.js
window.makeLabQuest = (T, scene, ctx) => {
  const { A, K, group, state, save, put, close, doors, env, travel, leave } = ctx, { sin, cos, min, max, abs, hypot, floor, atan2, exp, PI, random } = Math;
  const near = (a, b, k, dt) => a + (b - a) * (1 - exp(-k * dt)), wrap = a => a - 2 * PI * Math.round(a / (2 * PI)), M = new T.Matrix4(), C = new T.Color(), box = document.querySelector('#puzzle');
  if (!Array.isArray(state.digits) || state.digits.length !== 4) { state.digits = Array.from({ length: 4 }, () => floor(random() * 10)); save(); } state.bots ??= [];
  const local = me => [me.x - A.x, me.z - A.z], texture = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t; };

  /* ---------- значки для кода: лапа, рыбка, кость и звезда ---------- */
  const SIGNS = ['лапа', 'рыбка', 'кость', 'звезда'], circle = (g, x, y, a, b = a) => { g.beginPath(); g.ellipse(x, y, a, b, 0, 0, 7); g.fill(); };
  const sign = (g, k, x, y, s) => {
    g.save(); g.translate(x, y); g.scale(s, s);
    if (k === 0) { circle(g, 0, 12, 19, 15); for (const [a, b] of [[-23, -7], [-9, -20], [9, -20], [23, -7]]) circle(g, a, b, 7, 9); }
    if (k === 1) { circle(g, -5, 0, 24, 14); g.beginPath(); g.moveTo(14, 0); g.lineTo(34, -15); g.lineTo(28, 0); g.lineTo(34, 15); g.fill(); g.save(); g.globalCompositeOperation = 'destination-out'; circle(g, -18, -4, 3); g.restore(); }
    if (k === 2) { g.rotate(-.5); g.fillRect(-20, -6, 40, 12); for (const a of [-1, 1]) for (const b of [-1, 1]) circle(g, a * 22, b * 7, 9); }
    if (k === 3) { g.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 12 : 29, a = i * PI / 5; g.lineTo(sin(a) * r, -cos(a) * r); } g.fill(); }
    g.restore();
  };
  const icon = k => { const c = document.createElement('canvas'); c.width = c.height = 80; const g = c.getContext('2d'); g.fillStyle = '#ffd27a'; sign(g, k, 40, 40, 1); return c.toDataURL(); };

  /* ---------- окошко головоломки ---------- */
  let game = null; const open = g => { game = g; box.hidden = false; env().freeze(true); g.draw(); }, shut = () => { if (!game) return; game = null; box.hidden = true; box.innerHTML = ''; page.hidden = true; page.innerHTML = ''; env().freeze(false); };
  box.addEventListener('click', e => { const b = e.target.closest('button'); if (b && game) game.press(b.dataset.n); });

  // провода: кусочки поворачиваются, ток должен дойти слева направо. Стороны кусочка — биты: 1 вверх, 2 вправо, 4 вниз, 8 влево
  function wires() {
    const W = 5, H = 4, STEP = [[0, -1, 1, 4], [1, 0, 2, 8], [0, 1, 4, 1], [-1, 0, 8, 2]], turnOf = m => ((m << 1) | (m >> 3)) & 15, mix = a => { for (let i = a.length - 1; i > 0; i--) { const j = floor(random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
    const from = floor(random() * H), to = floor(random() * H); let path = null; // сначала проводим правильный путь, а уже потом всё перемешиваем
    while (!path) { const way = [[0, from]], been = new Set([from * W]); for (;;) { const [x, y] = way.at(-1); if (x === W - 1 && y === to && way.length > 8) { path = way; break; } const next = mix([...STEP]).map(([a, b]) => [x + a, y + b]).find(([a, b]) => a >= 0 && b >= 0 && a < W && b < H && !been.has(b * W + a)); if (!next || (x === W - 1 && y === to)) break; been.add(next[1] * W + next[0]); way.push(next); } }
    const cells = Array.from({ length: W * H }, () => ({ m: [3, 5, 3, 5, 7][floor(random() * 5)], r: 0 })), side = (a, b) => STEP.find(s => a[0] + s[0] === b[0] && a[1] + s[1] === b[1])[2];
    path.forEach((p, i) => { cells[p[1] * W + p[0]].m = (i ? side(p, path[i - 1]) : 8) | (i < path.length - 1 ? side(p, path[i + 1]) : 2); });
    const turn = q => { q.m = turnOf(q.m); q.r++; }, flow = () => { const on = new Set(); if (cells[from * W].m & 8) { const line = [[0, from]]; on.add(from * W); while (line.length) { const [x, y] = line.pop(); for (const [a, b, out, into] of STEP) { const X = x + a, Y = y + b, k = Y * W + X; if (X < 0 || Y < 0 || X >= W || Y >= H || on.has(k) || !(cells[y * W + x].m & out) || !(cells[k].m & into)) continue; on.add(k); line.push([X, Y]); } } } return { on, win: on.has(to * W + W - 1) && !!(cells[to * W + W - 1].m & 2) }; };
    for (const q of cells) q.first = q.m; do for (const q of cells) { q.m = q.first; q.r = 0; for (let n = floor(random() * 4); n--;) turn(q); } while (flow().win || flow().on.size > 3);
    for (const q of cells) { q.first = q.m; q.r = 0; } let now = from * W, done = false;
    const line = (m) => [[1, 50, 0], [2, 100, 50], [4, 50, 100], [8, 0, 50]].filter(q => m & q[0]).map(([, x, y]) => `M50 50L${x} ${y}`).join('');
    const G = {
      cells, flow, get done() { return done; },
      draw() {
        const f = flow(); if (!box.querySelector('.wires')) box.innerHTML = `<section><header><h2>Щиток</h2><span><kbd>F</kbd> уйти</span></header><p>Поверни кусочки, чтобы ток дошёл от молнии до лампочки.</p><div class="wires"><b class="in" style="grid-row:${from + 1}"><svg viewBox="0 0 24 24"><path d="M13 1L4 14h6l-1 9 10-14h-7z"/></svg></b>${cells.map((q, i) => `<button type="button" data-n="${i}" style="grid-area:${floor(i / W) + 1}/${i % W + 2}" aria-label="кусочек ${i + 1}"><svg viewBox="0 0 100 100"><path d="${line(q.first)}"/><circle cx="50" cy="50" r="11"/></svg></button>`).join('')}<b class="out" style="grid-row:${to + 1}"><svg viewBox="0 0 24 24"><path d="M12 2a7 7 0 0 0-4 12.7V17h8v-2.300A7 7 0 0 0 12 2zM9 19h6v1.500H9zM10 21.500h4v1h-4z"/></svg></b></div></section>`;
        box.querySelectorAll('.wires button').forEach((b, i) => { b.firstChild.style.transform = `rotate(${cells[i].r * 90}deg)`; b.classList.toggle('on', f.on.has(i)); b.classList.toggle('now', i === now); }); box.querySelector('.out').classList.toggle('on', f.win);
        if (f.win && !done) { done = true; state.power = true; save(); setTimeout(() => { shut(); env().toast('Ток включён! Где-то загудела дверь'); env().shake(.6); }, 900); }
      },
      press(n) { if (done) return; now = +n; turn(cells[now]); G.draw(); },
      key(c) { const d = { ArrowUp: -W, KeyW: -W, ArrowDown: W, KeyS: W, ArrowLeft: -1, KeyA: -1, ArrowRight: 1, KeyD: 1 }[c]; if (d) { const n = now + d; if (n >= 0 && n < W * H && (abs(d) > 1 || floor(n / W) === floor(now / W))) now = n; G.draw(); } else if (c === 'Space' || c === 'Enter') G.press(now); },
    }; return G;
  }
  // кодовый замок: под каждым значком своя цифра
  function lock() {
    let typed = '', wrong = false, done = false; const G = {
      draw() {
        box.innerHTML = `<section class="code"><header><h2>Кодовый замок</h2><span><kbd>F</kbd> уйти</span></header><p>${done ? 'Щёлк! Дверь открывается.' : wrong ? 'Не подходит. Попробуй ещё раз.' : 'Под каждым значком должна стоять своя цифра.'}</p><div class="slots ${wrong ? 'no' : done ? 'yes' : ''}">${SIGNS.map((s, k) => `<span><img src="${icon(k)}" alt="${s}"><i>${typed[k] ?? ''}</i></span>`).join('')}</div><div class="keys">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => `<button type="button" data-n="${n}">${n}</button>`).join('')}<button type="button" data-n="x">Стереть</button><button type="button" data-n="0">0</button></div></section>`;
      },
      press(n) { if (done) return; if (wrong) { typed = ''; wrong = false; } if (n === 'x') typed = typed.slice(0, -1); else if (typed.length < 4) typed += n; if (typed.length === 4) { if (typed === state.digits.join('')) { done = true; state.code = true; save(); setTimeout(() => { shut(); env().shake(.8); }, 1000); } else wrong = true; } G.draw(); },
      key(c) { const d = /^(Digit|Numpad)(\d)$/.exec(c); if (d) G.press(d[2]); else if (c === 'Backspace') G.press('x'); },
    }; return G;
  }

  /* ---------- предметы ---------- */
  const BEAMS = [13.2, 16.4, 19.6, 22.6, 25.2], LEVELS = [.22, .62, 1.02, 1.42, 1.82, 2.22, 2.62], CRACK = [-22, 22]; let beams = null, halo = null, valve = null, grip = null, bricks = null, wallBox = null, chunks = null, pad = null, zap = 0, sides = BEAMS.map(() => -1), told = false;
  const add = (f, at) => { const g = new T.Group(), [x, y, z] = at; for (const m of K.capture(1, f).meshes) { m.geometry.translate(-x, -y, -z); m.castShadow = m.receiveShadow = false; g.add(m); } g.position.set(x, y, z); group.add(g); return g; };
  const P = (x, z, t = 0, y = 0) => K.site(A.x + x, A.z + z, t, A.y + y), { cyl, ring, ball } = K;
  function build() {
    // щиток с проводами
    const S = P(-21.2, -5.98); add(() => { S.box('steel', '#5d6864', 0, .55, .08, 1.5, 1.3, .16).box('steel', '#39413f', 0, .65, .17, 1.3, 1.1, .03); for (let i = 0; i < 5; i++) S.put('plain', K.tube([[-.5 + i * .25, .7, .2], [-.4 + i * .2, 1.1, .3], [-.45 + i * .24, 1.65, .2]], .022, 12, 5), ['#c94a3a', '#d8a832', '#4a8fc9', '#5aa864', '#b9b4a8'][i], [0, 0, 0], { ao: false }); S.put('glow', K.box(.5, .1, .02), '#ffb03a', [0, 1.95, .1], { ao: false }); }, [A.x - 21.2, A.y, A.z - 5.98]);
    // лазеры: столбики и лучи
    add(() => { for (const x of BEAMS) for (const s of [-1, 1]) { const Q = P(x, s * 1.93); Q.box('steel', '#2e3533', 0, 0, 0, .18, 2.9, .14); for (const y of LEVELS) Q.put('glow', ball(.035, 8), '#ff3a2a', [0, y, -s * .08], { ao: false }); } }, [A.x, A.y, A.z]);
    const n = BEAMS.length * LEVELS.length, rod = new T.CylinderGeometry(1, 1, 3.8, 6, 1, true).rotateX(PI / 2), many = (r, mat) => { const m = new T.InstancedMesh(rod, mat, n); let i = 0; for (const x of BEAMS) for (const y of LEVELS) m.setMatrixAt(i++, M.makeScale(r, r, 1).setPosition(A.x + x, A.y + y, A.z)); m.userData.skip = true; m.frustumCulled = false; group.add(m); return m; };
    beams = many(.011, new T.MeshBasicMaterial({ color: '#ff6a50', toneMapped: false })); halo = many(.045, new T.MeshBasicMaterial({ color: '#ff2a18', transparent: true, opacity: .3, depthWrite: false, blending: T.AdditiveBlending }));
    // рубильник лазеров в архиве
    const R = P(27.42, 2.2, 1); add(() => R.box('steel', '#4b5552', 0, .85, .06, .42, .6, .12).put('glow', K.box(.12, .05, .02), '#ff3a2a', [0, 1.34, .13], { ao: false }), [A.x + 27.42, A.y, A.z + 2.2]);
    grip = add(() => R.put('steel', cyl(.02, .02, .34, 8), '#8b9491', [0, 1.28, .16], { ao: false }).put('plain', ball(.045, 10), '#b3352a', [0, 1.45, .16], { ao: false }), [A.x + 27.58, A.y + 1.1, A.z + 2.2]);
    // вентиль холода в дальнем углу морозильника
    const V = P(36.4, -29.98); add(() => V.put('steel', cyl(.09, .09, 2.9, 12), '#8fb4c2', [0, 2.55, .2], { ao: false }).put('steel', cyl(.07, .07, .22, 12), '#59605e', [0, 1.1, .12], { r: [PI / 2, 0, 0], ao: false }), [A.x, A.y, A.z]);
    valve = add(() => { V.put('steel', ring(.24, .032, 24, 8), '#b8402f', [0, 1.1, .25], { ao: false }); for (let i = 0; i < 3; i++) V.put('steel', cyl(.018, .018, .48, 6), '#b8402f', [0, 1.1, .25], { r: [0, 0, i * PI / 3], ao: false }); }, [A.x + 36.4, A.y + 1.1, A.z - 29.73]);
    // кодовый замок у двери
    const D = P(2.45, -8.98); pad = add(() => { D.box('steel', '#4b5552', 0, .8, .05, .5, .75, .1); for (let i = 0; i < 12; i++) D.box('plain', '#aeb7b2', -.13 + i % 3 * .13, .88 + floor(i / 3) * .11, .11, .09, .075, .025); D.put('glow', K.box(.38, .11, .02), '#57e08a', [0, 1.42, .105], { ao: false }); }, [A.x, A.y, A.z]);
    // треснувшая стена
    bricks = add(() => { const B = P(CRACK[0], CRACK[1] + .2); let n = 0; for (let j = 0; j < 7; j++) for (let i = 0; i < 4; i++) { const w = 1.9 / 4, x = -.95 + (i + .5) * w + (j % 2 ? .06 : -.06); B.put('brick', K.box(w - .02, 2 / 7 - .015, .3 + (++n * 7 % 5) * .012), ['#8d7c70', '#7a6c62', '#96867a'][n % 3], [x, (j + .5) * 2 / 7, 0], { span: 2 }); } }, [A.x + CRACK[0], A.y, A.z + CRACK[1] + .2]);
    const crack = new T.Mesh(new T.PlaneGeometry(1.9, 2), new T.MeshBasicMaterial({ transparent: true, depthWrite: false, map: texture(256, 270, g => { g.strokeStyle = 'rgba(6,5,4,.95)'; g.lineJoin = 'round'; for (let k = 0; k < 9; k++) { let x = 128, y = 140, a = k * .7 + .2; g.beginPath(); g.moveTo(x, y); for (let i = 0; i < 7; i++) { a += sin(k * 5 + i * 3) * .55; x += cos(a) * 19; y += sin(a) * 19; g.lineTo(x, y); } g.lineWidth = 5 - k % 3; g.stroke(); } g.fillStyle = 'rgba(6,5,4,.9)'; circle(g, 128, 140, 9, 12); }) })); crack.position.set(0, 1, -.235); crack.rotation.y = PI; crack.userData.skip = true; bricks.add(crack);
    wallBox = { x0: A.x + CRACK[0] - 1, x1: A.x + CRACK[0] + 1, y0: A.y, y1: A.y + 2.05, z0: A.z + CRACK[1], z1: A.z + CRACK[1] + .4, cx: A.x + CRACK[0], cz: A.z + CRACK[1] + .2 }; put(wallBox);
    chunks = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1), K.MATS.brick, 30); chunks.geometry.setAttribute('color', new T.Float32BufferAttribute(new Float32Array(72).fill(.55), 3)); chunks.userData.skip = true; chunks.frustumCulled = false; chunks.visible = false; group.add(chunks); chunks.list = [];
    if (state.wall) fall(false);
    // спрятанные цифры: нарисованы мелом рядом со значком
    [[-17.6, .95, 5.985, 0, -1], [-24.985, .9, 25.6, 1, 0], [39.385, .8, .6, -1, 0], [28.2, 1.05, -29.985, 0, 1]].forEach(([x, y, z, nx, nz], k) => { const t = texture(256, 128, g => { g.fillStyle = '#efe3a6'; g.globalAlpha = .9; sign(g, k, 72, 66, 1.35); g.font = '700 104px "Comic Sans MS", "Segoe Print", cursive, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(state.digits[k], 184, 70); g.globalCompositeOperation = 'destination-out'; g.globalAlpha = .5; for (let i = 0; i < 900; i++) g.fillRect(random() * 256, random() * 128, 2, 2); }); const m = new T.Mesh(new T.PlaneGeometry(.72, .36), new T.MeshLambertMaterial({ map: t, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: .16, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 })); m.position.set(A.x + x, A.y + y, A.z + z); m.rotation.y = atan2(nx, nz); m.rotation.z = (k % 2 ? 1 : -1) * .09; m.userData.skip = true; group.add(m); });
    BOTS.forEach((q, i) => bots.push(bot(q, i)));
  }
  const fall = loud => {
    bricks.visible = false; wallBox.y0 = wallBox.y1 = -99; if (!loud) return; chunks.visible = true; chunks.list = Array.from({ length: 30 }, (_, i) => ({ p: [A.x + CRACK[0] + (random() - .5) * 1.8, A.y + random() * 2, A.z + CRACK[1] + .2], v: [(random() - .5) * 4, 1 + random() * 3, (random() - .6) * 5], r: [random() * 6, random() * 6], s: .09 + random() * .16, age: 0 }));
    for (let i = 0; i < 5; i++) env().dust(A.x + CRACK[0] + (i - 2) * .4, A.y + .6, A.z + CRACK[1], 6, 1.6, '#b9aa98'); env().shake(2); env().toast('Стена рухнула! За ней что-то есть…');
  };

  /* ---------- робосторожи: сердитые пылесосы с ушами ---------- */
  // from и to — между чем ездит, size — размер, hp — сила, power — появится только, когда включат ток
  const BOTS = [{ from: [-20.6, 8.2], to: [-20.6, 19.4] }, { from: [-26.3, 8], to: [-26.3, 18.6] }, { from: [-5.6, -1.4], to: [5.8, -1.4], power: true }, { from: [30.6, -5], to: [30.6, 4.6] }, { from: [33, -5.6], to: [37.2, -5.2], size: 1.45, hp: 90 }, { from: [-15, -23], to: [-15, -32], extra: true }, { from: [15, -23], to: [15, -32], extra: true }], bots = [], bars = [0, 1].map(() => window.makeHealthBar(T, 'Робосторож')), BITE = 12, nowhere = new T.Vector3(0, -999, 0);
  const geo = {}, mats = {}; function shapes() {
    if (geo.disc) return; const L = (c, o) => new T.MeshLambertMaterial({ color: c, ...o }); Object.assign(mats, { shell: L('#5b6663'), dark: L('#22292a'), red: L('#8a2f26'), brush: L('#b59a52') });
    geo.disc = new T.LatheGeometry([[0, .07], [.4, .07], [.44, .12], [.44, .24], [.4, .31], [.3, .36], [0, .38]].map(p => new T.Vector2(...p)), 28); geo.rim = new T.TorusGeometry(.44, .03, 8, 30).rotateX(PI / 2); geo.lid = new T.CylinderGeometry(.16, .19, .07, 20); geo.ear = new T.ConeGeometry(.075, .2, 4); geo.eye = new T.BoxGeometry(.13, .045, .03); geo.brush = new T.BoxGeometry(.3, .012, .02); geo.rod = new T.CylinderGeometry(.008, .012, .36, 6).translate(0, .18, 0); geo.tip = new T.SphereGeometry(.028, 10, 8);
  }
  function bot(q, n) {
    shapes(); const g = new T.Group(), in_ = new T.Group(), size = q.size || 1, full = q.hp || 45, part = (G, m, x = 0, y = 0, z = 0) => { const o = new T.Mesh(G, m); o.position.set(x, y, z); in_.add(o); return o; }; g.add(in_); g.scale.setScalar(size); g.userData.skip = true; group.add(g); const glow = new T.MeshBasicMaterial({ color: '#ff3a2a', toneMapped: false });
    part(geo.disc, mats.shell); part(geo.rim, size > 1 ? mats.red : mats.dark, 0, .18); part(geo.lid, mats.dark, 0, .4, -.06); for (const s of [-1, 1]) { const e = part(geo.ear, mats.shell, s * .2, .42, .02); e.rotation.z = -s * .25; const y = part(geo.eye, glow, s * .13, .265, .415); y.rotation.set(-.15, s * .3, s * .32); } const brush = [-1, 1].map(s => part(geo.brush, mats.brush, s * .26, .03, .34)), tail = part(geo.rod, mats.dark, 0, .36, -.26); tail.rotation.x = -.5; const tip = new T.Mesh(geo.tip, glow); tip.position.y = .37; tail.add(tip);
    const at = { x: A.x + q.from[0], y: A.y, z: A.z + q.from[1], yaw: 0, vx: 0, vz: 0 }, chest = new T.Vector3(), top = new T.Vector3(), broken = !q.extra && !!state.bots[n]; let called = false; // extra — помощники Клыка: появляются, только когда он их позовёт
    const b = {
      at, chest, top, metal: true, state: broken ? 'сломан' : 'ездит', t: 0, hp: broken ? 0 : full, full, goal: 1, spin: 0, stuck: 0, g, hitYet: false, seen: 0, burn: 0,
      extra: !!q.extra, get on() { return q.extra ? called : !q.power || state.power; },
      wake() { called = true; b.hp = full; Object.assign(at, { x: A.x + q.from[0], z: A.z + q.from[1], vx: 0, vz: 0 }); b.go('едет'); env().dust(at.x, at.y + .3, at.z, 8, 1, '#8d8478'); }, sleep() { called = false; b.hp = full; b.go('ездит'); }, get alive() { return b.on && b.hp > 0; }, circles: () => [[at.x, at.z, .44 * size]],
      hit(damage, d, strong) { if (!b.alive) return false; b.hp = max(0, b.hp - damage); at.vx += d[0] * (strong ? 7 : 4) / size; at.vz += d[1] * (strong ? 7 : 4) / size; if (b.state === 'ездит') b.go('едет'); if (!b.hp) b.off(); return true; },
      scorch(k) { if (!b.alive) return false; b.hp = max(0, b.hp - k); if (!b.hp) b.off(); return true; },
      go(s) { b.state = s; b.t = 0; }, off(quiet) { if (!b.on || b.state === 'сломан') return; b.hp = 0; b.go('сломан'); if (!q.extra) { state.bots[n] = 1; save(); } if (quiet) return; env().loot(3, b); for (let i = 0; i < 3; i++) env().fly([at.x, at.y + .4, at.z], [0, 1, 0], 'steel', null, true); env().dust(at.x, at.y + .4, at.z, 8, .9, '#3a3d3c'); env().shake(.9); },
      update(dt, time, prey) {
        g.visible = b.on; if (!b.on) return; b.t += dt; const dx = prey.x - at.x, dz = prey.z - at.z, l = hypot(dx, dz) || 1e-6, to = atan2(dx, dz), sees = b.alive && !prey.ko && !prey.hidden && l < 10 && abs(prey.y - at.y) < 1.6 && (b.state !== 'ездит' || l < 3 || abs(wrap(to - at.yaw)) < 1.3) && env().see({ x: at.x, y: at.y - .5, z: at.z }, prey); let want = null, v = 0;
        if (b.state === 'ездит') { const p = b.goal ? q.to : q.from, px = A.x + p[0] - at.x, pz = A.z + p[1] - at.z; want = atan2(px, pz); v = 1.5; if (hypot(px, pz) < .5 || b.stuck > 1.2) { b.goal ^= 1; b.stuck = 0; } if (sees) { b.seen += dt; if (b.seen > .25) b.go('едет'); } else b.seen = 0; }
        else if (b.state === 'едет') { want = to; v = l > 1.2 ? 3.7 : 0; if (!sees && b.t > 2.5) { b.seen = 0; b.go('ездит'); } else if (sees) { if (l < 3.4) b.go('целится'); else if (b.t > 2) b.t = 1; } }
        else if (b.state === 'целится') { want = prey.hidden ? null : to; if (b.t > .6) { b.dir = at.yaw; b.hitYet = false; b.go('таранит'); } }
        else if (b.state === 'таранит') { at.vx = sin(b.dir) * 9.5; at.vz = cos(b.dir) * 9.5; if (!b.hitYet && l < .44 * size + .48 && abs(prey.y - at.y) < .55 * size) { b.hitYet = true; const r = prey.hurt(Math.round(BITE * (size > 1 ? 1.5 : 1)), sin(b.dir), cos(b.dir), 6); if (r === 'щит') b.go('ждёт'); } if (b.t > .42) b.go('ждёт'); }
        else if (b.state === 'ждёт') { if (b.t > 1.1) b.go('едет'); }
        if (want !== null) at.yaw += wrap(want - at.yaw) * (1 - exp(-(b.state === 'целится' ? 9 : 5) * dt)); if (b.state !== 'таранит') { const k = v * max(0, cos(wrap((want ?? at.yaw) - at.yaw))); at.vx = near(at.vx, sin(at.yaw) * k, 6, dt); at.vz = near(at.vz, cos(at.yaw) * k, 6, dt); }
        const ox = at.x, oz = at.z, R = .46 * size; at.x += at.vx * dt; at.z += at.vz * dt; for (const w of close(at.x, at.z)) { if (w.y1 < at.y + .1 || w.y0 > at.y + .5) continue; let ex, ez, push; if (w.r) { ex = at.x - w.cx; ez = at.z - w.cz; const k = hypot(ex, ez) || 1e-6; push = w.r + R - k; ex /= k; ez /= k; } else { ex = at.x - min(w.x1, max(w.x0, at.x)); ez = at.z - min(w.z1, max(w.z0, at.z)); const k = hypot(ex, ez); if (k < 1e-6) { at.x = ox; at.z = oz; at.vx = at.vz = 0; continue; } push = R - k; ex /= k; ez /= k; } if (push > 0) { at.x += ex * push; at.z += ez * push; const into = at.vx * ex + at.vz * ez; if (into < 0) { at.vx -= into * ex * 1.3; at.vz -= into * ez * 1.3; if (into < -6) { env().fly([at.x - ex * R, at.y + .25, at.z - ez * R], [ex, 0, ez], 'steel', null, false); b.go('ждёт'); } } } }
        const moved = hypot(at.x - ox, at.z - oz); b.stuck = v && moved < v * dt * .2 ? b.stuck + dt : 0; b.spin += moved * 9 + dt * (b.alive ? 5 : 0); brush[0].rotation.y = b.spin; brush[1].rotation.y = -b.spin;
        const dead = b.state === 'сломан', aim = b.state === 'целится'; g.position.set(at.x + (aim ? sin(time * 70) * .018 : 0), at.y, at.z); g.rotation.y = at.yaw; in_.rotation.z = near(in_.rotation.z, dead ? 2.9 : 0, 7, dt); in_.position.y = near(in_.position.y, dead ? .36 : 0, 7, dt); in_.rotation.x = near(in_.rotation.x, aim ? -.16 : b.state === 'таранит' ? .12 : 0, 12, dt); tail.rotation.x = -.5 + sin(time * 9 + n) * .14 * (dead ? 0 : 1);
        glow.color.set(dead ? '#1c0f0d' : b.state === 'ездит' ? '#ffb03a' : '#ff2f1e').multiplyScalar(aim ? .6 + .9 * (sin(time * 40) > 0) : 1.1); chest.set(at.x, at.y + .3 * size, at.z); top.set(at.x, at.y + .8 * size, at.z);
      },
    }; return b;
  }

  /* ---------- окно разговора ---------- */
  // tree — шаги разговора: { who, p — что говорит, a — ответы [текст, следующий шаг] }. Шаг end — конец, тогда вызываем done
  const page = document.querySelector('#talk'); page.addEventListener('click', e => { const b = e.target.closest('button'); if (b && game?.live) game.press(b.dataset.to); });
  function talk(tree, done) {
    let who = '', step = 'start', said = ''; const G = { live: true, get step() { return step; },
      draw() { const q = tree[step]; who = q.who || who; page.hidden = false; page.innerHTML = `<section><h2>${who}</h2><p>${q.p}</p><div>${q.a.map(([text, to]) => `<button type="button" data-to="${to}">${text}</button>`).join('')}</div></section>`; page.querySelector('button').focus(); window.SOUND.talk(who, q.p, env().look?.(), said); said = ''; },
      press(to) { said = tree[step].a.find(q => q[1] === to)?.[0] || ''; if (to === 'end') { shut(); done(); } else { step = to; G.draw(); } }, key(c) { if (c === 'KeyF' || c === 'Enter' || c === 'Space') (document.activeElement.closest?.('#talk button') || page.querySelector('button')).click(); else if (c.startsWith('Arrow')) { const B = [...page.querySelectorAll('button')], i = B.indexOf(document.activeElement); B[(i + (c === 'ArrowRight' || c === 'ArrowDown' ? 1 : B.length - 1)) % B.length].focus(); } },
    }; game = G; env().freeze(true); G.draw();
  }
  let boss = null, kitten = null;
  function friends() { boss ??= window.makeBoss(T, scene, { A, state, save, close, doors, bots, talk, env }); boss.load(env().SUN); pet(); }
  function pet() { kitten ??= window.makeKitten(T, scene, { A, group, state, save, talk, travel, leave, rooms: env().rooms, env, farewell: () => boss.goodbye() }); kitten.load(env().SUN); }

  return {
    build, bots, talk, friends, pet, get boss() { return boss; }, get kitten() { return kitten; }, SIGNS, wires, lock, BEAMS, get game() { return game; }, shut, open,
    key(e) { e.preventDefault(); if (e.code === 'Escape' || (e.code === 'KeyF' && !game.live)) shut(); else game.key(e.code); },
    chill: (x, z) => !state.warm && A.room(x, z) === 'freezer' ? 4 : 0,
    get mob() { return boss ? [...bots, ...boss.mob] : bots; },
    near(x, z) {
      const l = (a, b) => hypot(x - a, z - b), say = text => () => env().toast(text);
      if (!state.power && l(-21.2, -5.4) < 1.5) return { text: 'Щиток: соединить провода', act: () => open(wires()) };
      if (!state.code && l(2.45, -8.4) < 1.3) return { text: 'Кодовый замок: ввести код', act: () => open(lock()) };
      if (state.power && !state.beams && l(28, 2.2) < 1.2) return { text: 'Рубильник лазеров: выключить', act() { state.beams = true; save(); env().toast('Лазеры погасли. Теперь пройдёт кто угодно'); env().shake(.4); } };
      if (!state.warm && l(36.4, -29.4) < 1.3) return { text: 'Вентиль холода: закрыть', act() { state.warm = true; save(); env().toast('Шшш… Мороз ушёл. Теперь тут можно гулять'); } };
      if (!state.wall && l(CRACK[0], 21.4) < 1.4) return { text: 'Треснувшая стена: толкнуть', act: say('Крошится, но не падает. Вот бы что-нибудь погромче…') };
      return boss?.near(x, z) || kitten?.near(env().me) || null;
    },
    // взрыв мышки-бомбы рядом со стеной
    boom(x, y, z) { if (!state.wall && hypot(x - A.x - CRACK[0], z - A.z - CRACK[1]) < 2.6 && z < A.z + CRACK[1] + .5) { state.wall = true; save(); fall(true); } },
    update(dt, time) {
      doors.east.open = !!state.power; doors.code.open = !!state.code; const me = env().me, [x, z] = local(me); doors.cold.open = !!state.power && hypot(x - 33, z + 8.2) < 3.4;
      const k = state.beams ? 0 : .75 + .25 * sin(time * 9); beams.visible = halo.visible = !state.beams; halo.material.opacity = .3 * k + zap * .5; zap = max(0, zap - dt * 3); grip.rotation.z = near(grip.rotation.z, 0, 5, dt); grip.rotation.x = near(grip.rotation.x, state.beams ? 0 : 0, 5, dt); grip.scale.y = near(grip.scale.y, state.beams ? -1 : 1, 6, dt); valve.rotation.z = near(valve.rotation.z, state.warm ? 9 : 0, 1.6, dt);
      if (chunks.visible) { chunks.list.forEach((c, i) => { c.age += dt; if (c.p[1] > A.y + c.s * .5 || c.v[1] > 0) { c.v[1] -= 15 * dt; for (let j = 0; j < 3; j++) c.p[j] += c.v[j] * dt; c.r[0] += dt * 6; } else { c.p[1] = A.y + c.s * .5; } const s = c.s * min(1, max(0, 9 - c.age)); chunks.setMatrixAt(i, M.makeRotationFromEuler(new T.Euler(c.r[0], c.r[1], 0)).scale(new T.Vector3(s * 1.5, s, s)).setPosition(...c.p)); }); chunks.instanceMatrix.needsUpdate = true; if (chunks.list[0].age > 9) chunks.visible = false; }
    },
    // лазеры и роботы: каждый кадр, пока кот внизу
    battle(dt, time, prey, camera) {
      const me = env().me, [x, z] = local(me);
      if (!state.beams && A.room(me.x, me.z) === 'laser') BEAMS.forEach((b, i) => {
        if (abs(x - b) > .62) { sides[i] = x < b ? -1 : 1; return; } if (prey.hidden) return; const s = sides[i], edge = b + s * .62; if ((x - edge) * s >= 0) return;
        me.x = A.x + edge; me.vx = s * 5.5; zap = 1; const r = prey.hurt(8, s, 0, 2); if (r) { for (const y of [.3, .7]) env().fly([A.x + b, A.y + y, me.z], [s, 0, 0], 'steel', null, false); if (!told) { told = true; env().toast('Бзззт! Лазер ловит всех, кого видит'); } }
      }); else if (x < 11) sides = BEAMS.map(() => -1); else if (x > 26.5) sides = BEAMS.map(() => 1);
      for (const b of bots) if (hypot(b.at.x - me.x, b.at.z - me.z) < 30) b.update(dt, time, prey);
      boss?.update(dt, prey, camera); kitten?.update(dt, me, true, false, camera); const list = bots.filter(b => b.alive && b.state !== 'ездит').sort((a, b) => hypot(a.at.x - me.x, a.at.z - me.z) - hypot(b.at.x - me.x, b.at.z - me.z)); bars.forEach((h, i) => { const b = list[i]; h.update(b?.hp ?? 0, b?.full ?? 1, b?.top || nowhere, camera, !!b, dt, b?.state === 'целится' ? 'warn' : ''); });
    },
    hush(camera) { boss?.hide(camera); for (const h of bars) h.update(0, 1, nowhere, camera, false, 1); },
  };
};
