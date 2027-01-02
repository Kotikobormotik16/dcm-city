// Главный файл игры: управление, физика, камера и подсказки.
window.startGame = (T) => {
  const $ = q => document.querySelector(q);
  const { sin, cos, min, max, abs, hypot, exp, PI } = Math;
  const clamp = (x, a, b) => min(b, max(a, x)), mix = (a, b, t) => a + (b - a) * t;
  const near = (a, b, speed, dt) => mix(a, b, 1 - exp(-speed * dt)); // плавно приближаемся к числу
  const wrap = a => a - 2 * PI * Math.round(a / (2 * PI));

  /* ---------- числа, которые можно менять ---------- */
  const RUN = 3.3;          // обычная скорость
  const SPRINT = 6.4;       // скорость после двойного W
  const JUMP = 7.9;         // сила прыжка
  const GRAVITY = 17;       // как сильно тянет вниз
  const DOUBLE_TAP = 350;   // сколько миллисекунд есть на второе нажатие W

  const ATTACK_TIME = .36;  // сколько секунд длится один удар
  const ATTACK_PAUSE = .2;  // передышка после удара, чтобы нельзя было просто закликать
  const COMBO_TIME = .62;   // сколько длится третий удар
  const COMBO_WAIT = .8;    // если не бить дольше этого, счёт ударов начинается заново
  const ATTACK_HIT = .42;   // в какой миг удара проверяем попадание (0 — начало, 1 — конец)
  const ATTACK_REACH = 1.2; // как далеко достаёт лапа

  const DAMAGE = 10;        // урон от удара одной лапой
  const COMBO_DAMAGE = 15;  // урон от третьего удара подряд, с разворотом
  const JUMP_DAMAGE = 20;   // урон от удара в прыжке двумя лапами
  const HEALTH = 100;       // здоровье героя
  const HEAL_WAIT = 5;      // сколько секунд нельзя получать урон, чтобы здоровье начало возвращаться
  const HEAL = 2;           // сколько здоровья возвращается за секунду
  const REST_HEAL = 10;     // а сколько — на лежанке, в корзинке или на диване у себя дома
  const REST_BACK = 15;     // и на сколько быстрее там возвращается энергия
  const SAFE_FALL = 10.5;   // с такой скоростью падать ещё не больно (это высота примерно 3 метра)
  const FALL_DAMAGE = 6;    // урон за каждую лишнюю единицу скорости
  const VOID_DAMAGE = 25;   // урон, если упал с площадки
  const KO_TIME = 4.2;      // сколько секунд герой лежит без сил
  const STAMINA = 100;      // энергия героя, то есть запас сил
  const SPRINT_COST = 5;    // сколько энергии уходит за секунду ускорения
  const JUMP_COST = 3;      // сколько энергии уходит на один прыжок
  const ATTACK_COST = 4;    // энергия за обычный удар
  const COMBO_COST = 8;     // энергия за третий удар
  const JUMP_ATTACK_COST = 6; // энергия за удар в прыжке
  const DASH_COST = 25;     // энергия за рывок
  const DASH_SPEED = 13.5;  // скорость рывка
  const DASH_TIME = .22;    // сколько секунд длится рывок
  const DASH_WAIT = 3;      // сколько секунд рывок перезаряжается
  // ледяной щит Пурги
  const SHIELD_COST = 30;   // энергия за щит
  const SHIELD_TIME = 3;    // сколько секунд держится щит
  const SHIELD_WAIT = 6;    // сколько секунд щит перезаряжается, когда растаял
  // мышка-бомба Когтя
  const MOUSE_COST = 30;    // энергия за бросок
  const MOUSE_WAIT = 5;     // сколько секунд Коготь собирает новую мышку
  const LOOT_FOLK = 2;      // сколько искр даёт победа над жителем
  const LOOT_THUG = 3;      // над псом-задирой из квеста
  const LOOT_DOG = 5;       // над полицейским псом
  const LOOT_WAIT = 300;    // через сколько секунд за того же самого дадут снова
  const MOUSE_DAMAGE = 25;  // урон в середине взрыва. На краю — вдвое меньше
  const MOUSE_RADIUS = 1.8; // на каком расстоянии взрыв ещё достаёт
  const MOUSE_SPEED = 9.5;  // скорость броска
  const TOSS_TIME = .5;     // сколько длится бросок
  // невидимость Алекса
  const HIDE_COST = 30;     // энергия за невидимость
  const HIDE_TIME = 4;      // сколько секунд Алекса не видно
  const HIDE_WAIT = 7;      // сколько секунд невидимость перезаряжается
  const HIDE_POWER = 2;     // во сколько раз сильнее первый удар из невидимости
  const STAMINA_BACK = 10;  // сколько энергии возвращается за секунду, если стоять или бежать обычно
  const STAMINA_START = 10; // сколько энергии нужно, чтобы начать ускорение
  const TARGET_HEALTH = 100; // здоровье мишени
  // холод: сначала уходит тепло, потом нарастает лёд, и только потом холод отнимает здоровье
  const WARM_TIME = 8;      // за сколько секунд на холоде кончается тепло
  const ICE_TIME = 6;       // за сколько секунд после этого градусник зарастает льдом
  const MELT_TIME = 2.5;    // за сколько секунд лёд тает, если выйти из холода
  const REWARM_TIME = 4;    // за сколько секунд возвращается тепло
  const FROST_SLOW = .25;   // насколько медленнее бегает замёрзший герой (.25 — на четверть)
  const FROST_DAMAGE = 4;   // сколько здоровья в секунду отнимает обморожение
  // костёр и огонь
  const FIRE_WARM = 1.9;    // на каком расстоянии от костра тепло (в метрах)
  const CAMP_WARM = 3.6;    // а на привалах в горах костры побольше и греют дальше
  const FIRE_TOUCH = .5;    // ближе этого — наступил в огонь и загорелся
  const FIRE_MELT = 1.5;    // за сколько секунд у костра тает лёд
  const FIRE_REWARM = 2.5;  // за сколько секунд у костра возвращается тепло
  const BURN_TIME = 8;      // сколько секунд горит герой, если просто ждать
  const BURN_RUN = 3;       // во сколько раз быстрее огонь гаснет, если бежать с ускорением
  const FOE_BURN_TIME = 4;  // сколько секунд горит враг после удара огненной перчаткой
  const FOE_BURN_DAMAGE = 3; // сколько здоровья в секунду он теряет
  const BURN_DAMAGE = 5;    // сколько здоровья в секунду отнимает огонь

  // время суток на острове
  const DAY_MINUTES = 10;   // сколько настоящих минут длятся игровые сутки
  const DAY_START = 15;     // с какого часа начинается игра (15 — это три часа дня)
  const DAY_RUSH = 50;      // во сколько раз быстрее бежит время, если держать N

  /* ---------- сцена ---------- */
  const SUN = new T.Vector3(-.5, .72, .48).normalize().toArray();
  const renderer = new T.WebGLRenderer({ canvas: $('#game'), antialias: true, powerPreference: 'high-performance' });
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFShadowMap;
  // Карт две: остров и тренировочная площадка (её открывает адрес со словами ?map=yard)
  const YARD = new URLSearchParams(location.search).get('map') === 'yard';
  const world = (YARD ? window.makeWorld : window.makeIsland)(T, SUN, { minutes: DAY_MINUTES, start: DAY_START }), { scene, BOXES, sun, bakeSky, ZONE, booth, blink } = world;
  const land = world.ground || (() => -Infinity);        // высота земли. На площадке земли нет, только пол из ящика
  const close = world.close || (() => BOXES);            // какие стены и крыши рядом с точкой
  bakeSky(renderer);
  /* ---------- герои ---------- */
  // look — внешность из cats.js, size — размер, tired — «устал» или «устала», dust — цвет пыли из-под лап.
  // speed — скорость (1 — обычная), fur — тёплая шерсть: такой герой не мёрзнет.
  // jump — во сколько раз сильнее прыжок (если не написано, то 1).
  // power — во сколько раз сильнее бьёт лапой (если не написано, то 1).
  // skill — что делает правая кнопка мыши: 'dash' — рывок, 'shield' — ледяной щит, 'mouse' — мышка-бомба, 'hide' — невидимость.
  // idle — что герой делает по Shift: анимации лежат в idle.js.
  // Нет внешности — герой пока закрыт. Когда появятся миссии, новых героев будем открывать в них.
  const HEROES = [
    { name: 'Уголёк', look: 'felix', size: 1, speed: 1, skill: 'dash', idle: 'lick', tired: 'устал', dust: '#d9c7a8' },
    { name: 'Пурга', look: 'purga', size: 1.08, speed: .9, skill: 'shield', idle: 'snow', fur: true, tired: 'устала', dust: '#f2f9ff' }, // у Пурги вместо пыли снег
    { name: 'Коготь', look: 'kogot', size: 1.12, speed: .85, power: 1.3, skill: 'mouse', idle: 'mouse', tired: 'устал', dust: '#d9c7a8' },
    { name: 'Алекс', look: 'alex', size: .94, speed: 1.15, jump: 1.12, power: .85, skill: 'hide', idle: 'sun', tired: 'устал', dust: '#d9c7a8' },
  ];
  let carts = null, lookedAt = 0; // мышиные повозки; когда игрок последний раз крутил камеру
  let fishing = null; // рыбалка, появится ниже, когда готов остров
  const story = window.makeStory(); // кто уже в отряде
  for (const h of HEROES) if (h.look && story.needed(h.look)) { h.cat = window.makeCat(T, SUN, window.CATS[h.look]); h.cat.group.scale.setScalar(h.size); scene.add(h.cat.group); }
  let hero = 0, cat = HEROES[0].cat; // кем играем сейчас
  const effects = new T.Group(); scene.add(effects); // следы когтей и полосы рывка: они общие для всех героев
  const camera = new T.PerspectiveCamera(55, 1, .05, world.far || 400);
  // Ступеньки качества. Если компьютеру тяжело, игра сама спускается на ступеньку ниже.
  // sharp — чёткость картинки, fur — сколько шерстинок оставить, crowd — сколько ещё убрать у далёких жителей, shade — раз во сколько кадров обновлять тени
  const STEPS = [{ sharp: 1, fur: 1, crowd: .8, shade: 2 }, { sharp: 1, fur: .7, crowd: .7, shade: 2 }, { sharp: .85, fur: .6, crowd: .6, shade: 2 }, { sharp: .72, fur: .5, crowd: .5, shade: 3 }, { sharp: .6, fur: .4, crowd: .4, shade: 3 }];
  let level = 0, beat = 0; try { level = clamp(+localStorage.getItem('dcm-level') || 0, 0, STEPS.length - 1); } catch {} // какое качество подошло этому компьютеру в прошлый раз
  window.TUNE = STEPS[level]; const setLevel = n => { level = n; window.TUNE = STEPS[n]; resize(); try { localStorage.setItem('dcm-level', n); } catch {} };
  renderer.shadowMap.autoUpdate = false; scene.onBeforeRender = () => { if (beat++ % window.TUNE.shade === 0) renderer.shadowMap.needsUpdate = true; };
  // Где стоит каждый предмет, three.js пересчитывает каждый кадр, даже если предмет спрятан. Мы спрятанные пропускаем, пока они не появятся
  const plain = T.Object3D.prototype.updateMatrixWorld, place = (o, force) => {
    if (!o.visible) { o.stale = true; return; } if (o.stale) { o.stale = false; force = true; } if (o.updateMatrixWorld !== plain) { o.updateMatrixWorld(force); return; }
    if (o.matrixAutoUpdate) o.updateMatrix(); if (o.matrixWorldNeedsUpdate || force) { if (o.parent) o.matrixWorld.multiplyMatrices(o.parent.matrixWorld, o.matrix); else o.matrixWorld.copy(o.matrix); o.matrixWorldNeedsUpdate = false; force = true; }
    for (const c of o.children) place(c, force);
  };
  scene.updateMatrixWorld = force => { for (const c of scene.children) place(c, force); };
  const resize = () => { renderer.setPixelRatio(min(devicePixelRatio, 1.5) * window.TUNE.sharp); renderer.setSize(innerWidth, innerHeight, false); camera.aspect = innerWidth / innerHeight; };
  resize(); addEventListener('resize', resize);

  // мягкое пятно под котом: по нему видно, куда приземлишься
  const spot = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 128;
    const g = c.getContext('2d'), r = g.createRadialGradient(64, 64, 4, 64, 64, 62);
    r.addColorStop(0, 'rgba(0,0,0,1)'); r.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128);
    const m = new T.Mesh(new T.PlaneGeometry(1, 1.6), new T.MeshBasicMaterial({ map: new T.CanvasTexture(c), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }));
    m.rotation.order = 'YXZ'; m.rotation.x = -PI / 2; scene.add(m); return m;
  })();

  /* ---------- пыль из-под лап ---------- */
  const PUFF = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 64;
    const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 2, 32, 32, 31);
    r.addColorStop(0, 'rgba(255,255,255,.9)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64);
    return new T.CanvasTexture(c);
  })();
  const puffs = Array.from({ length: 26 }, () => {
    const s = new T.Sprite(new T.SpriteMaterial({ color: '#d9c7a8', transparent: true, depthWrite: false, opacity: 0 }));
    s.material.map = PUFF;
    s.visible = false; scene.add(s); return { s, age: 1, v: [0, 0, 0] };
  });
  let nextPuff = 0;
  function dust(x, y, z, count, power, color = '#d9c7a8') {
    for (let i = 0; i < count; i++) {
      const p = puffs[nextPuff++ % puffs.length], a = Math.random() * 2 * PI, r = power * (.4 + Math.random() * .6);
      p.age = 0; p.s.material.color.set(color); p.v = [cos(a) * r, .25 + Math.random() * .35, sin(a) * r]; p.s.position.set(x + cos(a) * .1, y + .05, z + sin(a) * .1); p.s.visible = true;
    }
  }

  /* ---------- полосы скорости во время рывка ---------- */
  const streaks = (() => {
    const P = [], U = [], I = [];
    for (let i = 0; i < 9; i++) {
      const a = i / 9 * PI * 2, x = cos(a) * (.24 + i % 3 * .05), y = .5 + sin(a) * (.3 + i % 2 * .08), z = -.1 - i % 4 * .16, l = 1.1 + i % 3 * .4, w = .012, b = P.length / 3;
      P.push(x - w, y, z, x + w, y, z, x - w, y, z - l, x + w, y, z - l, x, y - w, z, x, y + w, z, x, y - w, z - l, x, y + w, z - l);
      U.push(0, 0, 0, 0, 1, 0, 1, 0, 0, 0, 0, 0, 1, 0, 1, 0); for (const k of [0, 4]) I.push(b + k, b + k + 1, b + k + 2, b + k + 2, b + k + 1, b + k + 3);
    }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); g.setIndex(I);
    const m = new T.Mesh(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, uniforms: { uA: { value: 0 } },
      vertexShader: 'varying float vU; void main(){ vU = uv.x; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: 'varying float vU; uniform float uA; void main(){ gl_FragColor = vec4(.8, .94, 1., (1. - vU) * smoothstep(0., .12, vU) * uA * .8); }' }));
    m.frustumCulled = false; m.visible = false; effects.add(m); return m;
  })();

  /* ---------- царапины и кусочки от ударов: marks.js ---------- */
  const hits = window.makeMarks(T, scene, { floorAt: (x, z, y) => floorAt(x, z, y), dust }), marks = hits.marks;
  function moveEffects(dt) { hits.update(dt); }

  /* ---------- мишень ---------- */
  // На острове пока никто не живёт. Вместо пса, чучела, костра и холода — «пустышки»: они ничего не делают,
  // зато остальной код может обращаться к ним как обычно.
  const FAR = 1e6, nowhere = new T.Vector3(FAR, 0, FAR);
  const target = !YARD ? { box: { x0: FAR, z0: FAR }, state: 'лежит', top: nowhere, chest: nowhere, hp: 0, full: 1, hit: () => false, update() {} } : window.makeTarget(T, scene, BOXES, { x: 0, z: -3.6, health: TARGET_HEALTH, onFall: (x, z) => { dust(x, 0, z, 10, 1.1); shake = .8; } });
  let mob = []; // все живые рядом: их можно ударить, и сквозь них нельзя пройти. На площадке это только пёс
  const targetBar = window.makeHealthBar(T, 'Чучело');

  /* ---------- собака-полицейский ---------- */
  const dog = !YARD ? { at: { x: FAR, y: 0, z: FAR }, alive: false, top: nowhere, chest: nowhere, hp: 0, full: 1, circles: () => [], hit: () => false, update() {} } : window.makePolice(T, SUN, scene, { zone: ZONE, home: [[2.2, -11], [-4.2, -13.4], [-4, -9.8]], solids: [booth] });
  const dogBar = window.makeHealthBar(T, 'Полицейский');

  /* ---------- зона лечения ---------- */
  const heal = !YARD ? { has: () => false, flash() {}, update() {} } : window.makeHealZone(T, scene, { x: 3.6, z: -.8, r: 1.15 });

  /* ---------- холод и костёр ---------- */
  // На острове костров несколько: по одному на каждом привале. fire — тот, который сейчас ближе всех
  const fires = YARD ? [window.makeCampfire(T, scene, { x: 12.2, z: 5.2, r: FIRE_WARM })] : [...world.camps, world.cave.fire].map(c => window.makeCampfire(T, scene, { x: c.x, y: c.y, z: c.z, r: CAMP_WARM, land: c === world.cave.fire ? null : world.ground })); let fire = fires[0]; if (world.lamps) world.lamps.add({ x: world.cave.fire.x, y: world.cave.fire.y + .8, z: world.cave.fire.z, color: '#ff9a4c', power: 30, far: 15, fire: true, on: () => 1 }); if (world.lamps) for (const c of world.camps) world.lamps.add({ x: c.x, y: c.y + .75, z: c.z, color: '#ff8a3c', power: 22, far: 13, fire: true, on: () => .3 + .7 * window.LIGHT(T).night.value });
  const cold = !YARD ? window.makeMountainCold(T, scene, world.chill) : window.makeColdZone(T, scene, BOXES, { x: 10.9, z: 4.1, r: 4.2, thaw: { x: fire.x, z: fire.z, r: 1.15 } });
  const burning = window.makeBurning(T, effects);
  // враги тоже могут загореться — от огненных перчаток. x, y, z, ширина и высота каждого язычка, опоздание
  const DOG_FIRE = [[.14, .02, .34, .26, .42, 0], [-.14, .02, .34, .26, .42, .05], [.14, .02, -.4, .28, .44, .02], [-.14, .02, -.4, .28, .44, .08], [.2, .5, .1, .36, .52, .3], [-.2, .5, -.08, .36, .52, .34], [0, .86, .22, .44, .6, .5], [0, .88, -.04, .46, .68, .56], [0, .84, -.32, .44, .62, .62], [.2, .66, .3, .34, .5, .4], [-.2, .66, .28, .34, .5, .44], [.2, .62, -.32, .36, .52, .36], [-.2, .62, -.34, .36, .52, .42], [.06, 1.28, .56, .3, .44, .8], [-.07, 1.28, .5, .3, .46, .85], [0, .8, -.62, .28, .46, .74]];
  // на острове врагов много, поэтому огонь не у каждого свой: есть 4 запасных, и загоревшийся берёт свободный
  const spare = dogs => { const q = { foe: null, dogs, spots: dogs ? DOG_FIRE : undefined, x: () => q.foe?.at.x ?? FAR, z: () => q.foe?.at.z ?? FAR, y: () => q.foe?.at.y ?? 0, yaw: () => q.foe?.at.yaw ?? 0, on: () => !!q.foe?.alive, scorch: n => q.foe.scorch(n) }; return q; };
  const foes = !YARD ? [spare(true), spare(true), spare(true), spare(false), spare(false)] : [
    { foe: target, x: () => target.box.x0 + .24, z: () => target.box.z0 + .24, y: () => 0, yaw: () => 0, on: () => target.state === 'стоит', scorch: n => target.hit(n, [sin(me.yaw), cos(me.yaw)], false, false, .3),
      spots: [[0, .3, .24, .4, .5, 0], [.2, .35, .08, .34, .5, .05], [-.2, .35, .08, .34, .5, .08], [0, .35, -.24, .4, .5, .04], [.12, .62, .24, .3, .46, .3], [-.12, .62, .22, .3, .46, .34], [.45, .8, .04, .26, .4, .45], [-.45, .8, .04, .26, .4, .5], [0, 1.28, .05, .42, .55, .6], [.16, 1.1, .1, .26, .42, .65], [-.16, 1.1, .1, .26, .42, .7]] },
    { foe: dog, x: () => dog.at.x, z: () => dog.at.z, y: () => dog.at.y, yaw: () => dog.at.yaw, on: () => dog.alive, scorch: n => dog.scorch(n),
      spots: DOG_FIRE },
  ];
  for (const q of foes) { q.group = new T.Group(); scene.add(q.group); q.flames = window.makeBurning(T, q.group, { spots: q.spots, own: false }); q.left = q.sear = q.soot = 0; }
  const ignite = foe => { let q = foes.find(q => q.foe === foe); if (!q && !YARD) { q = foes.find(q => q.dogs === !(foe.person && !foe.dog) && !q.left); if (q) q.foe = foe; } if (!q || !q.on()) return; if (!q.left) q.sear = 0; q.left = FOE_BURN_TIME; };
  function burnFoes(dt, time) {
    for (const q of foes) {
      if (!q.on()) q.left = 0;
      if (q.left > 0) {
        q.left = max(0, q.left - dt); q.sear += dt; q.soot += dt;
        if (q.sear >= 1 - 1e-6) { q.sear -= 1; if (q.scorch(FOE_BURN_DAMAGE)) targetBar.number(FOE_BURN_DAMAGE, q.foe.chest, camera, false, 'fire'); }
        if (q.soot > .14) { q.soot = 0; dust(q.x(), q.y() + 1, q.z(), 1, .3, '#4a4543'); }
      }
      const vx = q.foe?.at?.vx || 0, vz = q.foe?.at?.vz || 0; q.group.position.set(q.x(), q.y(), q.z()); q.group.rotation.y = q.yaw(); q.flames.update(dt, time, q.left / FOE_BURN_TIME, vx, vz); if (q.foe) q.foe.burn = q.flames.power;
    }
  }
  const thermo = window.makeThermometer(), nose = new T.Vector3();
  // me.cold — как сильно замёрз герой: 0 — тепло, 1 — тепло кончилось, 2 — весь во льду
  const iced = () => clamp(me.cold - 1, 0, 1);
  // me.burn — сколько огня на герое: 1 — только что загорелся, 0 — не горит
  function burn(dt, time) {
    for (const f of fires) { const d = hypot(me.x - f.x, me.z - f.z); if (d < hypot(me.x - fire.x, me.z - fire.z)) fire = f; f.root.visible = d < 170; }
    const far = hypot(me.x - fire.x, me.z - fire.z), above = me.y - fire.y;
    if (far < FIRE_TOUCH && abs(above) < .7 && me.ko <= 0) {
      if (!me.burn) { me.sear = 1; fire.flare(); shake = max(shake, 1); toast(`${HEROES[hero].name} горит! Беги с ускорением, чтобы потушить огонь`); }
      me.burn = 1;
    } else if (me.burn > 0) {
      const fast = clamp((hypot(me.vx, me.vz) - RUN - .3) / 1, 0, 1); // 0 — стоит или бежит обычно, 1 — бежит быстро
      me.burn = max(0, me.burn - dt / BURN_TIME * mix(1, BURN_RUN, fast));
      if (!me.burn) { dust(me.x, me.y + .4, me.z, 10, .7, '#5a5552'); toast('Огонь погас!'); }
    }
    if (me.burn > 0) {
      me.sear += dt; if (me.sear >= 1) { me.sear -= 1; loseHealth(BURN_DAMAGE, 'fire'); if (me.ko > 0) me.burn = 0; }
      me.soot += dt; if (me.soot > .16) { me.soot = 0; dust(me.x - me.vx * .06, me.y + .7, me.z - me.vz * .06, 1, .25, '#4a4543'); } // дымок
    }
    $('#burn').hidden = !me.burn; if (me.burn) showBar('#burn', me.burn, 1, Math.ceil(me.burn * 100));
    burning.update(dt, time, me.burn, me.vx, me.vz); fire.update(dt, time);
    return far < fire.r && abs(above) < 2.5;
  }
  // мокрая шерсть: all — намокла вся (дождь или кот плыл), low — намокли лапы и живот, line — до какой высоты. 0 — сухая, 1 — насквозь
  const SOAK_RAIN = 14, DRY = 45, DRY_FIRE = 9, soak = { all: 0, low: 0, line: 0 }; // за сколько секунд промокает под дождём, сохнет сама и сохнет у огня
  function soaking(dt, hot) {
    const rain = world.weather && !world.lab?.inside && !(world.indoor() > .5) && !(world.dark() > .5) && !world.weather.under(me.x, me.y, me.z) ? world.weather.now.rain : 0, dry = dt / (hot ? DRY_FIRE : DRY);
    if (me.swim || ride && !ride.cart) soak.all = min(1, max(soak.all, .55) + dt / 3); else soak.all = rain > .05 ? min(1, soak.all + dt * rain / SOAK_RAIN) : max(0, soak.all - dry);
    if (me.wade > .04) { soak.line = soak.low > 0 ? max(soak.line, me.wade) : me.wade; soak.low = 1; } else soak.low = max(0, soak.low - dry);
  }
  function climate(dt, time) {
    const hot = burn(dt, time) || me.burn > 0; // греется у костра или горит сам
    soaking(dt, hot);
    const here = cold.has(me.x, me.y, me.z), fur = HEROES[hero].fur, frost = cold.power ? cold.power(me.x, me.y, me.z) : 1; // frost — сила мороза
    if (hot) me.cold = max(0, me.cold - dt / (me.cold > 1 ? FIRE_MELT : FIRE_REWARM));
    else if (here && !fur && me.ko <= 0 && !(me.boost.warm > 0)) me.cold = min(2, me.cold + dt * frost / (me.cold < 1 ? WARM_TIME : ICE_TIME));
    else me.cold = max(0, me.cold - dt / (me.cold > 1 ? MELT_TIME : REWARM_TIME));
    if (iced() > 0) me.calm = 0; // пока на герое лёд, здоровье само не возвращается
    // обморожение: раз в секунду отнимает здоровье
    me.bite = me.cold === 2 ? me.bite + dt : 0;
    if (me.bite >= 1) { me.bite -= 1; loseHealth(FROST_DAMAGE, 'ice'); }
    thermo.update(dt, { on: started && (here || (me.cold > 0 && !fur)), warm: fur ? .94 : 1 - min(1, me.cold), ice: fur ? 0 : iced(), cozy: fur, heat: me.burn > 0 ? 2 : hot ? 1 : 0, name: 'Пурге' });
    let mouth = null;
    if (here && me.ko <= 0) { cat.head.localToWorld(nose.set(0, -.35, 1.3)); mouth = { x: nose.x, y: nose.y, z: nose.z, dx: sin(me.yaw) + me.vx * .5, dz: cos(me.yaw) + me.vz * .5 }; }
    cold.update(dt, time, mouth, me);
  }

  /* ---------- состояние кота ---------- */
  const START = world.start || [0, 0, 1.5];
  const me = { boost: { speed: 0, power: 0, warm: 0, jump: 0, endless: 0 }, wade: 0, wet: 0, fell: 0, cold: 0, bite: 0, burn: 0, sear: 0, soot: 0, calm: 99, safe: 0, ko: 0, hp: HEALTH, stamina: STAMINA, x: START[0], y: START[1], z: START[2], vx: 0, vy: 0, vz: 0, yaw: PI, turn: 0, ground: true, sprint: false, sinceGround: 0, sinceJumpKey: 9, step: 0 };
  let camYaw = 0, camPitch = .26, camDist = 3.4, camSpan = 3.4, camY = START[1];

  /* ---------- клавиатура ---------- */
  // e.code — это место клавиши, а не буква. Поэтому всё работает и с русской раскладкой.
  const keys = {};
  let playing = false, started = false, lastW = -9999, upW = -9999;
  addEventListener('keydown', e => {
    if (!playing || e.ctrlKey || e.metaKey || e.altKey) return;
    if (['KeyW', 'KeyA', 'KeyS', 'KeyD', 'Space'].includes(e.code)) e.preventDefault();
    if (e.repeat) return; // клавишу просто держат, это не новое нажатие
    keys[e.code] = true;
    if (e.code === 'KeyW') {
      // второе нажатие считаем и от первого нажатия, и от момента, когда W отпустили на бегу
      if (e.timeStamp - lastW < DOUBLE_TAP || e.timeStamp - upW < DOUBLE_TAP * .6) {
        if (me.stamina >= STAMINA_START) me.sprint = true; else toast(`${HEROES[hero].name} ${HEROES[hero].tired}, нужно немного отдохнуть`);
      }
      lastW = e.timeStamp;
    }
    if (e.code === 'Space') me.sinceJumpKey = 0;
    if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') startIdle();
  });
  addEventListener('keyup', e => { keys[e.code] = false; if (e.code === 'KeyW') { me.sprint = false; upW = e.timeStamp; } });
  const release = () => { again = false; for (const k in keys) keys[k] = false; me.sprint = false; };
  addEventListener('blur', release);

  /* ---------- мышь ---------- */
  const canvas = $('#game'), menu = $('#menu');
  let drag = false, noLock = false;
  const play = () => { playing = started = true; menu.hidden = true; $('#bars').hidden = false; chart.hidden = !world.chart; canvas.focus(); };
  const pause = () => { playing = false; pausedAt = performance.now(); atlas?.show(false); home?.cancel(); release(); $('#menu h1').textContent = 'Пауза'; $('#go').textContent = 'Продолжить'; if (!$('#done').hidden) page('done'); /* список достижений остался открытым: рисуем его заново, иначе там старые числа */ menu.hidden = false; $('#go').focus(); };
  // «Захват мыши»: курсор прячется, и камеру можно крутить без конца
  const capture = async () => { try { await canvas.requestPointerLock(); } catch { noLock = true; } };
  // После Esc браузер не даёт сразу спрятать курсор: он ждёт, пока игрок нажмёт кнопку. Поэтому игра уже идёт,
  // камера крутится и без захвата, а мышь мы ловим, как только браузер разрешит
  let pausedAt = 0, relock = false;
  setInterval(() => { if (document.pointerLockElement || !playing) relock = false; else if (relock && navigator.userActivation?.isActive) capture(); }, 300);
  const resume = () => { play(); capture(); relock = true; };
  $('#go').onclick = () => { play(); capture(); window.SOUND.start().catch(() => {}); };
  const mute = $('#mute'), muteText = () => { mute.textContent = window.SOUND.mute ? 'Звук: выключен' : 'Звук: включён'; }; mute.hidden = false; muteText(); mute.onclick = () => { window.SOUND.toggle(); muteText(); };
  // страницы меню: вторая кнопка закрывает ту, что открыта. Управление, достижения, помощь
  const tabs = [...document.querySelectorAll('#menu [data-page]')], page = name => { if (name === 'done') $('#done .list').innerHTML = deeds ? deeds.html() : '<p>Достижения открываются на острове.</p>'; $('#page').hidden = !name; for (const b of tabs) { const on = b.dataset.page === name; b.setAttribute('aria-expanded', on); $('#' + b.dataset.page).hidden = !on; } };
  for (const b of tabs) b.onclick = () => page(b.getAttribute('aria-expanded') === 'true' ? '' : b.dataset.page);
  $('#copy').onclick = async () => { const url = 'https://kotikobormotik16.github.io/dcm-city/'; try { await navigator.clipboard.writeText(url); $('#copy').textContent = 'Ссылка скопирована'; } catch { $('#copy').textContent = url; } setTimeout(() => $('#copy').textContent = 'Скопировать ссылку', 4000); };
  $('#other').textContent = YARD ? 'На остров' : 'Тренировочная площадка'; $('#other').hidden = false;
  $('#other').onclick = () => { location.search = YARD ? '' : '?map=yard'; };
  if (location.protocol === 'file:' && !YARD) { const b = $('#mode'); b.hidden = false; b.textContent = 'Начать историю заново'; b.onclick = () => story.again(); } // кнопка только для нас: на сайте её нет
  document.addEventListener('pointerlockchange', () => {
    if (document.pointerLockElement) noLock = false;
    else if (playing) pause();
  });
  document.addEventListener('pointerlockerror', () => noLock = true);
  canvas.addEventListener('mousedown', e => {
    drag = true;
    // левая кнопка — удар. Но если мышь ещё не захвачена, первый клик только захватывает её
    const ready = playing && (noLock || document.pointerLockElement);
    if (home?.carry && ready) { if (e.button === 0) putThing(); if (e.button === 2) awayThing(); return; } // в лапах мебель: ставим её или убираем
    if (fishing?.on && ready) { if (e.button === 0) fishing.press(true); return; } // рыбачим: левая кнопка подсекает и тянет
    if (e.button === 0 && ready) click();
    if (e.button === 2 && ready) startSkill(); // правая кнопка — способность героя
    if (playing && !document.pointerLockElement) capture(); // не вышло в прошлый раз — пробуем снова
  });
  addEventListener('mouseup', e => { drag = false; if (e.button === 0) fishing?.press(false); });
  addEventListener('contextmenu', e => e.preventDefault()); // чтобы на правую кнопку не вылезало меню браузера
  addEventListener('keydown', e => {
    if (e.code !== 'Escape' || e.repeat || bag.open || trade.open || quest?.open) return;
    if (atlas?.open) return atlas.show(false);
    if (playing) { if (noLock || !document.pointerLockElement) pause(); }
    else if (started && !menu.hidden && performance.now() - pausedAt > 250) { e.preventDefault(); resume(); } // второй раз Esc — снова играем
  });
  addEventListener('resize', () => { if (bag.open || (started && !playing && !menu.hidden)) renderer.render(scene, camera); if (talking) host(talking).view(talking, camera); }); // окно поменяло размер, а игра стоит: рисуем кадр заново
  // рюкзак на кнопку E. Пока он открыт, время в игре стоит, а мышка свободна
  const openBag = on => { if (on) { playing = false; atlas?.show(false); home?.cancel(); release(); bag.show(true); if (document.pointerLockElement) document.exitPointerLock(); } else { bag.show(false); resume(); } };
  // разговор с продавцом на кнопку F: игра стоит, камера смотрит на продавца, а кота на время прячем
  let talking = null;
  const openTrade = q => {
    if (q) { playing = false; atlas?.show(false); release(); idle.stop(); talking = q; host(q).talk(q); trade.show(q, HEROES[hero].look); $('#hint').hidden = true; for (const id of ['#bars', '#heroes', '#coins', '#map', '#boosts']) $(id).classList.add('away'); cat.group.visible = false; host(q).view(q, camera); if (document.pointerLockElement) document.exitPointerLock(); }
    else { trade.show(null); host(talking).talk(null); talking = null; for (const el of document.querySelectorAll('.away')) el.classList.remove('away'); cat.group.visible = true; resume(); }
  };
  const host = q => q?.road ? trader : sellers; // кто хозяин разговора: продавец в магазине или торговец у дороги
  const talkFrame = dt => { sellers.update(dt, me, camera.position); trader?.update(dt, me, camera, camera.position); renderer.render(scene, camera); };
  // блюда повара действуют не вечно: считаем, сколько секунд осталось
  let boostText = '', resting = false; // resting — кот лежит дома на мягком
  const countBoost = dt => {
    const b = me.boost; for (const k in b) b[k] = me.ko > 0 ? 0 : max(0, b[k] - dt); const text = (resting && (me.hp < HEALTH || me.stamina < STAMINA) ? '<span>Отдых</span>' : '') + (b.speed > 0 ? `<span>Скорость: ${Math.ceil(b.speed)} с</span>` : '') + (b.power > 0 ? `<span class="power">Сила: ${Math.ceil(b.power)} с</span>` : '') + (b.warm > 0 ? `<span class="power">Тепло: ${Math.ceil(b.warm)} с</span>` : '') + (b.jump > 0 ? `<span>Прыжок: ${Math.ceil(b.jump)} с</span>` : '') + (b.endless > 0 ? `<span>Энергия не кончается: ${Math.ceil(b.endless)} с</span>` : ''); if (b.endless > 0) me.stamina = STAMINA; if (text !== boostText) $('#boosts').innerHTML = boostText = text; resting = false;
  };
  // подсказка внизу: кто или что рядом. beside — продавец, thing — вещь в своём доме, которую можно взять
  let beside = null, thing = null, door = null, hint = ''; // door — кому можно отдать посылку
  const lookAround = () => {
    const free = playing && me.ko <= 0; beside = free && sellers ? sellers.near(me) || trader?.near(me) || null : null; door = free && !home?.carry && mail ? mail.near(me, beside) : null; thing = free && !beside && home ? home.near(me) : null; let text = '';
    if (fishing?.on) text = playing ? fishing.hint() : ''; else if (ride?.cart) text = playing && abs(ride.cart.v) < 1 && !carts.hop ? '<kbd>F</kbd>выйти из повозки' : ''; else if (home?.carry && playing) text = home.carry.no ? `<b class="no">${home.carry.no}</b><kbd>Правая кнопка</kbd>в рюкзак` : '<kbd>Левая кнопка</kbd>поставить<kbd>Колёсико</kbd>повернуть<kbd>Правая кнопка</kbd>в рюкзак';
    else if (free && world.lab?.near(me)) text = `<kbd>F</kbd>${world.lab.near(me).text}`; else if (door) text = `<kbd>F</kbd>${door.who}: отдать посылку`; else if (beside) text = `<kbd>F</kbd>${beside.who.name}: поговорить`; else if (free && quest?.near(me)) text = `<kbd>F</kbd>${quest.near(me).who}: поговорить`; else if (thing) text = `<kbd>F</kbd>${window.ITEMS[thing.kind].name}: взять`; else if (free && fishing?.near(me)) text = '<kbd>F</kbd>закинуть удочку'; else if (free && carts?.near(me)) text = `<kbd>F</kbd>сесть в повозку${carts.near(me).paid ? '' : `: ${window.CART.price} искр`}`;
    if (text !== hint) { hint = text; if (text) $('#hint').innerHTML = text; } $('#hint').hidden = !text;
  };
  /* ---------- свой дом: ставим, двигаем и убираем вещи ---------- */
  const circles = () => BODY.map(([o, r]) => [me.x + sin(me.yaw) * o, me.z + cos(me.yaw) * o, r]);
  function putThing() { const { kind, from, no } = home.carry; if (no) { toast(no); return; } if (!from && !bag.take(kind)) { home.cancel(); return; } home.put(); dust(me.x + sin(me.yaw) * .9, me.y, me.z + cos(me.yaw) * .9, 6, .6); }
  function awayThing() { const { kind, from } = home.carry; if (from && bag.space(kind) < 1) { toast('В рюкзаке нет места'); home.cancel(); return; } home.away(); if (from) { bag.add(kind); toast(`${window.ITEMS[kind].name}: в рюкзаке`); } }
  addEventListener('keydown', e => {
    if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
    if (world.lab?.game) return world.lab.key(e);
    if (trade.open) { if (e.code === 'KeyF' || e.code === 'Escape') { e.preventDefault(); openTrade(null); } return; }
    if (quest?.open) { if (e.code === 'KeyF') { e.preventDefault(); (document.activeElement.closest('#say button') || $('#say button')).click(); } else if (e.code === 'Escape') { e.preventDefault(); quest.close(); } return; }
    if (ride?.cart) { if (e.code === 'KeyF' && playing) carts.leave(me); else if (e.code === 'KeyM' && playing && atlas) atlas.show(!atlas.open); else if (e.code === 'KeyE' && playing && !bag.open) openBag(true); else if (bag.open && (e.code === 'KeyE' || e.code === 'Escape')) { e.preventDefault(); openBag(false); } return; }
    if (fishing?.on && ['KeyF', 'KeyE', 'KeyM', 'Space', 'ShiftLeft', 'ShiftRight'].includes(e.code)) { fishing.stop(); if (e.code === 'KeyF') return; }
    if (e.code === 'KeyF' && playing && me.ko <= 0 && world.lab?.near(me)) return world.lab.near(me).act();
    if (e.code === 'KeyF' && playing && me.ko <= 0 && quest?.near(me)) return startTalk();
    if (e.code === 'KeyM' && playing && atlas) return world.lab?.inside ? toast('Под землёй карта не поможет') : atlas.show(!atlas.open);
    if (e.code === 'KeyF' && playing && door) { idle.stop(); mail.give(); if (beside) host(beside).nod(beside); return; }
    if (e.code === 'KeyF' && playing && beside) return openTrade(beside);
    if (e.code === 'KeyF' && playing && thing) { attack = null; again = false; idle.stop(); return home.start(thing.kind, thing); }
    if (e.code === 'KeyF' && playing && me.ko <= 0 && !home?.carry && fishing?.near(me)) { if (mail?.chew) return toast('В зубах письмо! Сначала отнеси его'); attack = null; again = false; idle.stop(); return fishing.start(me); }
    if (e.code === 'KeyF' && playing && me.ko <= 0 && !home?.carry && !me.swim && carts?.near(me)) { attack = null; again = false; dash.left = 0; idle.stop(); ride = carts.enter(carts.near(me), me); return; }
    if (bag.open && (e.code === 'KeyE' || e.code === 'Escape')) { e.preventDefault(); openBag(false); }
    else if (e.code === 'KeyE' && playing) { if (me.ko > 0) return; openBag(true); }
  });
  addEventListener('mousemove', e => {
    if (!playing || !(document.pointerLockElement || drag || relock)) return;
    lookedAt = time; camYaw -= clamp(e.movementX, -200, 200) * .0026;
    camPitch = clamp(camPitch + clamp(e.movementY, -200, 200) * .0022, -.25, 1.25);
  });

  /* ---------- атака ---------- */
  // attack — удар, который идёт прямо сейчас. again — игрок уже кликнул ещё раз.
  // rest — сколько секунд передышки осталось.
  // combo — счётчик ударов подряд, sinceHit — сколько секунд кот не бьёт.
  let combo = 0, sinceHit = 9;
  const strikes = window.makeStrikes(T, scene, effects, (x, z, y) => floorAt(x, z, y)), pawAt = new T.Vector3();
  // какой сейчас удар: зависит от перчаток. На левой, железной лапе Когтя перчатки нет, поэтому она всегда бьёт как железная
  const styleOf = (paw, both) => { const look = HEROES[hero].look, kind = bag.worn[look]; return !kind ? '' : !both && paw === 'L' && window.WEARERS[look].one ? 'iron' : window.ITEMS[kind].metal; };
  let attack = null, again = false, rest = 0, nextPaw = 'R', shake = 0;
  // мяукает тот, кем играют. Не на каждое действие, иначе надоест: chance — как часто, gap — сколько секунд потом молчит
  const hush = {}; const meow = (kind, gap, chance = 1) => { if (time < (hush[kind] || 0) || Math.random() > chance) return; hush[kind] = time + gap; window.SOUND.cry(HEROES[hero].look, kind, { gap: .45 }); };
  // сменили героя: здоровается только тот, на ком остановились. Пока крутишь колёсико, все молчат
  let greet = 0; const sayHello = dt => { if (greet > 0 && (greet -= dt) <= 0) meow('hello', 2.5); };
  function startAttack() {
    // считаем удары подряд: каждый третий — с разворотом. Для него нужны силы
    if (sinceHit > COMBO_WAIT || !me.ground) combo = 0;
    if (me.ground) combo++;
    const spin = combo >= 3 && me.stamina >= COMBO_COST;
    if (combo >= 3) combo = 0;
    const cost = spin ? COMBO_COST : me.ground ? ATTACK_COST : JUMP_ATTACK_COST;
    attack = { p: 0, paw: nextPaw, both: !me.ground, spin, tired: me.stamina < cost, time: spin ? COMBO_TIME : ATTACK_TIME, hitAt: spin ? .6 : ATTACK_HIT, done: false };
    meow('hit', 2.2, spin ? .9 : .4);
    attack.style = styleOf(attack.paw, attack.both || spin); attack.move = window.STRIKES[attack.style].move;
    me.stamina = max(0, me.stamina - cost);
    nextPaw = nextPaw === 'R' ? 'L' : 'R'; again = false;
    const go = keys.KeyW || keys.KeyA || keys.KeyS || keys.KeyD;
    attack.room = null; // сколько места перед котом: чтобы след от когтей не прятался в ящике
    attack.yaw = go ? null : camYaw + PI; // стоим — повернуться туда, куда смотрит камера
    // противник рядом и примерно впереди? Тогда сам поворачиваемся к ближайшему
    let close = 2;
    for (const [x, z, alive] of [[target.box.x0 + .24, target.box.z0 + .24, target.state === 'стоит'], ...mob.filter(q => !q.person || wanted?.stars).map(q => [q.at.x, q.at.z, q.alive])]) { // мирных жителей сам не бьёт: только если целишься
      const tx = x - me.x, tz = z - me.z, aim = Math.atan2(tx, tz);
      if (!go && alive && hypot(tx, tz) < close && abs(wrap(aim - camYaw - PI)) < 1.3) { close = hypot(tx, tz); attack.yaw = aim; }
    }
    if (me.ground && !go) { me.vx += sin(attack.yaw) * 2.4; me.vz += cos(attack.yaw) * 2.4; } // маленький выпад вперёд
  }
  // Клик: бьём сразу или, если лапа ещё занята, запоминаем один удар на потом
  function click() { if (me.ko > 0 || ride) return; if (attack || rest > 0 || dash.left > 0) again = true; else startAttack(); }
  function moveAttack(dt) {
    strikes.hide();
    if (dash.left > 0) return;
    sinceHit = attack ? 0 : sinceHit + dt;
    if (!attack) { rest = max(0, rest - dt); if (again && rest === 0) startAttack(); else return; }
    attack.p += dt / attack.time;
    if (!attack.done && attack.p >= attack.hitAt) { attack.done = true; if (attack.spin) { dust(me.x + sin(me.yaw) * .5, me.y, me.z + cos(me.yaw) * .5, 10, 1.3); shake = 1.2; if (attack.style === 'ember') strikes.circle(me.x, me.y, me.z); } tryHit(); }
    if (attack.p >= 1) { attack = null; rest = ATTACK_PAUSE; return; }
    if (attack.room === null && attack.p > .22) { const h = findHit(); attack.room = h ? clamp((h.t - .05) / .9, .62, 1) : 1; }
    const room = attack.room ?? 1;
    if (attack.p > .2 && attack.p < .75) for (const paw of attack.both || attack.spin ? ['L', 'R'] : [attack.paw]) if (attack.style !== 'ember' || paw === 'R' || !window.WEARERS[HEROES[hero].look].one) { cat.paw(paw, pawAt); strikes.trail(attack.style, pawAt.x, pawAt.y, pawAt.z, dt); }
    if (attack.spin) { if (attack.p > .12) strikes.show(attack.style, true, clamp((attack.p - .12) / .62, 0, 1), 1, room); }
    else if (attack.p > .24 && attack.p < .85) strikes.show(attack.style, false, clamp((attack.p - .24) / .55, 0, 1), attack.paw === 'L' ? 1 : -1, room);
  }

  /* ---------- здоровье героя ---------- */
  // calm — сколько секунд никто не бил, safe — сколько ещё нельзя ударить снова, ko — сколько ещё лежать без сил
  const painAt = new T.Vector3(); let pain = 0, fallen = false;
  // без сил: поза из faint.js. В момент удара об пол летит пыль
  function moveFaint() {
    if (me.ko <= 0) return null; const F = window.FAINT[HEROES[hero].look], t = KO_TIME - me.ko; if (!F || me.swim) return null;
    if (!fallen && t > F.thud) { fallen = true; dust(me.x, me.y + .05, me.z, 14, 1, HEROES[hero].dust); shake = max(shake, F.shake || .35); } return { ...F.pose(t), w: 1 };
  }
  function loseHealth(amount, from = '') { // from: 'ice' — холод, 'fire' — огонь: такой урон без красной вспышки и толчка
    amount = Math.ceil(amount); me.hp = max(0, me.hp - amount); me.calm = 0;
    if (!from) { pain = 1; shake = max(shake, 1.1); cat.hurt(Math.random() < .5 ? 1 : -1); if (me.hp > 0) meow('hurt', 1, .85); }
    targetBar.number(amount, painAt.set(me.x, me.y + 1, me.z), camera, false, from || 'mine');
    if (me.hp === 0) { if (ride) { ride = null; carts?.drop(); world.wave.put(0, -9, 0, 0, 0); } me.ko = KO_TIME; fallen = false; meow('tired', 1); attack = null; again = false; dash.left = 0; me.sprint = false; meltShield(); endHide(); home?.cancel(); }
    idle.stop(); // больно — не до отдыха
  }
  // Кто-то ударил героя. Во время рывка и полсекунды после удара урон не проходит.
  // Если включён щит, отвечаем 'щит': тот, кто ударил, сам замёрзнет
  function hurt(amount, x, z, push) {
    if (shield.left > 0 && me.ko <= 0) { shieldView.hit(-x, -z); shake = max(shake, .45); return 'щит'; }
    if (me.ko > 0 || me.safe > 0 || dash.left > 0) return false;
    me.safe = .5; me.vx += x * push; me.vz += z * push; loseHealth(amount); return true;
  }
  // где герой приходит в себя: перед дверью ближайшей «Лапы помощи», мордочкой к ней. На площадке больницы нет, там — в середине
  const CURE = 10; // сколько искр берёт доктор за лечение
  function wakeUp() {
    if (world.lab?.inside) { const A = window.LAB; me.hp = HEALTH; setTimeout(() => toast('Отряд оттащил тебя к лестнице. Попробуй ещё раз!'), 500); return [A.x, A.y, A.z + 27.6, 0]; } // упал в лаборатории: там и очнулся
    const list = world.rooms ? world.rooms.rooms.filter(R => R.shop === 'ЛАПА ПОМОЩИ') : []; if (!list.length) return [...START, 0];
    const far = R => hypot(R.S.x - me.x, R.S.z - me.z), S = list.reduce((a, b) => far(a) < far(b) ? a : b).S, [x, z] = S.world(2.3, 6), cost = min(CURE, purse.have);
    if (cost > 0) purse.add(-cost); setTimeout(() => toast(cost > 0 ? `Доктор Бинтик тебя вылечил! Лечение стоило ${cost} ${purse.word(cost)}` : 'Доктор Бинтик вылечил тебя бесплатно'), 500);
    world.layer?.(999); return [x, floorAt(x, z, land(x, z) + 1), z, S.turn * PI / 2];
  }
  function health(dt) {
    me.calm += dt; me.safe = max(0, me.safe - dt); pain = max(0, pain - dt * 2.2);
    if (me.ko > 0) {
      me.ko -= dt;
      if (me.ko <= 0) { // очнулся у больницы с полным здоровьем
        const [x, y, z, turn] = wakeUp();
        Object.assign(me, { cold: 0, burn: 0, ko: 0, hp: HEALTH, stamina: STAMINA, x, y, z, vx: 0, vy: 0, vz: 0, yaw: turn + PI, ground: true, calm: 99, safe: 2 });
        camYaw = turn; camPitch = .26; camY = y; pain = 0;
      }
    } else if (me.hp < HEALTH && heal.has(me.x, me.y, me.z)) { // зашёл в зелёный круг — здоровье сразу полное
      const back = Math.ceil(HEALTH - me.hp); me.hp = HEALTH; pain = 0; heal.flash();
      targetBar.number(-back, painAt.set(me.x, me.y + 1, me.z), camera);
    } else if (home?.resting(me) && hypot(me.vx, me.vz) < .4 && !attack) { me.hp = min(HEALTH, me.hp + REST_HEAL * dt); me.stamina = min(STAMINA, me.stamina + REST_BACK * dt); resting = true; }
    else if (me.calm > HEAL_WAIT) me.hp = min(HEALTH, me.hp + HEAL * dt);
    $('#pain').style.opacity = me.ko > 0 ? .75 : pain * .8;
    $('#black').style.opacity = me.ko > 0 ? clamp((.7 - me.ko) / .5, 0, 1) : 0; // перед возвращением экран темнеет
    $('#ko').hidden = me.ko <= 0;
  }

  /* ---------- рывок ---------- */
  // left — сколько ещё длится рывок, wait — сколько ещё перезаряжается, x и z — куда летим
  // Ледяной щит: left — сколько ещё держится, wait — сколько ещё перезаряжается
  const shield = { left: 0, wait: 0 }, shieldView = window.makeShield(T, scene);
  function startShield() {
    if (shield.left > 0 || shield.wait > 0 || me.ko > 0) return;
    if (me.stamina < SHIELD_COST) { toast(`Мало сил: для щита нужно ${SHIELD_COST} энергии`); return; }
    meow('power', 1); shield.left = SHIELD_TIME; me.stamina -= SHIELD_COST; cat.land(5); dust(me.x, me.y + .1, me.z, 14, 1.6, '#e8f7ff');
  }
  function meltShield() { if (shield.left > 0) { shield.left = 0; shield.wait = SHIELD_WAIT; } }
  function moveShield(dt, time) {
    if (shield.left > 0) { if (shield.left <= dt) meltShield(); else shield.left -= dt; } else shield.wait = max(0, shield.wait - dt);
    shieldView.update(dt, time, me.x, me.y, me.z, max(-20, floorUnder(me.y + .1)), shield.left);
  }
  // Невидимость: left — сколько ещё не видно, wait — сколько ещё перезаряжается, k — насколько растворился (0…1)
  const hide = { left: 0, wait: 0, k: 0 };
  function startHide() {
    if (hide.left > 0 || hide.wait > 0 || me.ko > 0) return;
    if (me.burn > 0) { toast('Огонь выдаёт Алекса! Сначала потуши его'); return; }
    if (me.stamina < HIDE_COST) { toast(`Мало сил: для невидимости нужно ${HIDE_COST} энергии`); return; }
    meow('purr', 1); /* тихонько: его не должны услышать */ hide.left = HIDE_TIME; me.stamina -= HIDE_COST; attack = null; again = false; // начатый удар отменяем, а то он сразу выдаст Алекса
    dust(me.x, me.y + .25, me.z, 14, 1.3, '#26303a');
  }
  function endHide() { if (hide.left > 0) { hide.left = 0; hide.wait = HIDE_WAIT; dust(me.x, me.y + .25, me.z, 10, 1, '#26303a'); } }
  function moveHide(dt, time) {
    if (hide.left > 0) { if (hide.left <= dt || me.burn > 0) endHide(); else hide.left -= dt; } else hide.wait = max(0, hide.wait - dt);
    hide.k = near(hide.k, hide.left > 0 ? 1 : 0, hide.left > 0 ? 7 : 12, dt); if (hide.k < .01) hide.k = 0;
    const soon = hide.left > 0 && hide.left < .9 ? .3 * (.5 + .5 * sin(time * 22)) : 0; // скоро станет видно — мерцает
    cat.ghost(hide.k * (1 - soon)); $('#shade').style.opacity = hide.k;
  }
  // Мышка-бомба: toss — бросок, который идёт прямо сейчас, wait — сколько ещё собирать новую
  const mouse = window.makeMouse(T, scene), bomb = { wait: 0, toss: null };
  function startMouse() {
    if (bomb.toss || bomb.wait > 0 || mouse.flying || me.ko > 0 || attack) return;
    if (me.stamina < MOUSE_COST) { toast(`Мало сил: для мышки нужно ${MOUSE_COST} энергии`); return; }
    idle.stop(); meow('power', 1); window.SOUND.cry('mouse', 'hello', { at: me, gap: 1 }); me.stamina -= MOUSE_COST; bomb.wait = MOUSE_WAIT; bomb.toss = { p: 0, yaw: camYaw + PI, foe: null, done: false };
    // помогаем прицелиться: если противник почти на линии броска, кидаем точно в него
    let best = .4;
    for (const [foe, x, z, alive] of [[target, target.top.x, target.top.z, target.state === 'стоит'], ...mob.map(q => [q, q.at.x, q.at.z, q.alive])]) {
      const dx = x - me.x, dz = z - me.z, a = Math.atan2(dx, dz), off = abs(wrap(a - bomb.toss.yaw)); if (alive && off < best && hypot(dx, dz) < 9) { best = off; bomb.toss.foe = foe; }
    }
  }
  // врезалась ли мышка во что-нибудь
  function crash(x, y, z) {
    if (y < -6 || y < land(x, z) + .05) return true; // улетела с площадки или упала на землю
    for (const b of close(x, z)) if (y > (b.ramp ? topAt(b, x, z) - .2 : b.y0) - .06 && y < topAt(b, x, z) + .06 && inside(b, x, z, .07)) return true;
    return mob.some(q => q.alive && y > q.at.y - .2 && y < q.at.y + 1.15 && q.circles().some(([a, b, r]) => hypot(a - x, b - z) < r + .1));
  }
  function boom(x, y, z) {
    const f = floorAt(x, z, y + .2); mouse.boom(x, y, z, f > -9 ? f : y - 50, MOUSE_RADIUS); shake = max(shake, 2.2 * clamp(1.3 - hypot(x - me.x, z - me.z) / 9, .2, 1));
    world.lab?.boom(x, y, z); for (const foe of [...mob, target]) {
      const at = foe.chest, l = hypot(at.x - x, at.z - z), far = max(0, l - .3); if (far > MOUSE_RADIUS || abs(at.y - y) > 2) continue;
      const damage = Math.round(MOUSE_DAMAGE * mix(1, .5, far / MOUSE_RADIUS)), d = l > .05 ? [(at.x - x) / l, (at.z - z) / l] : [sin(me.yaw), cos(me.yaw)];
      if (foe.hit(damage, d, true)) targetBar.number(damage, at, camera, true);
    }
  }
  function moveMouse(dt, time) {
    const q = bomb.toss; bomb.wait = max(0, bomb.wait - dt);
    if (q) {
      q.p += dt / TOSS_TIME; const at = q.foe && q.foe.chest, yaw = at ? Math.atan2(at.x - me.x, at.z - me.z) : q.yaw; me.yaw += wrap(yaw - me.yaw) * (1 - exp(-22 * dt));
      if (!q.done && q.p > .36) {
        q.done = true; const s = sin(yaw), c = cos(yaw), p = [me.x + s * .62 + c * .1, me.y + .75, me.z + c * .62 - s * .1];
        let v = MOUSE_SPEED, up = clamp(3.2 - (camPitch - .26) * 7, -3, 7);
        if (at) { const far = max(.2, hypot(at.x - p[0], at.z - p[2])), t = clamp(far / v, .12, 1.2); v = far / t; up = (at.y - .35 - p[1]) / t + 6.5 * t; } // чтобы долетела точно в цель
        mouse.toss(p, [s * v, up, c * v], crash, boom);
      }
      if (q.p >= 1 || me.ko > 0) bomb.toss = null;
    }
    mouse.update(dt, time);
  }
  /* ---------- бездействие: Shift ---------- */
  // free — может ли мышка тут пробежать: пол на той же высоте и нет ящика
  const inZone = (x, z) => YARD && x > ZONE.x0 && x < ZONE.x1 && z > ZONE.z0 && z < ZONE.z1;
  const idle = window.makeIdle(T, scene, { mouse, floor: (x, z, y) => YARD ? y : floorAt(x, z, y + .4), free: (x, z) => abs(floorAt(x, z, me.y + (YARD ? .1 : .4)) - me.y) < (YARD ? .06 : .3) && !close(x, z).some(b => b.y0 < me.y + .3 && b.y1 > me.y + .1 && inside(b, x, z, .16)),
    // Алексу нельзя прыгать к краю, к костру, в холод и к псу. Но если он уже в такой зоне, то внутри неё можно
    safe: (x, z) => idle.free(x, z) && hypot(x - fire.x, z - fire.z) > 1.4 && cold.has(x, me.y, z) === cold.has(me.x, me.y, me.z) && inZone(x, z) === inZone(me.x, me.z) }); let idleYaw = 0;
  const busy = () => keys.KeyW || keys.KeyA || keys.KeyS || keys.KeyD || attack || ride || shaking > 0 || me.swim || bomb.toss || dash.left > 0 || me.ko > 0 || me.burn > 0 || !me.ground || hypot(me.vx, me.vz) > 1.5;
  function startIdle() { if (idle.on) idle.stop(); else if (!busy()) { idle.start(HEROES[hero].idle); idleYaw = camYaw + .25; } } // поворачивается к нам мордочкой
  function moveIdle(dt) {
    if (idle.on && busy()) idle.stop();
    if (idle.on && idle.time < (HEROES[hero].idle === 'sun' ? .3 : 1.2)) me.yaw += wrap(idleYaw - me.yaw) * (1 - exp(-6 * dt));
    const pose = idle.update(dt, cat, me, HEROES[hero].size); return bomb.toss ? window.tossPose(bomb.toss.p) : pose;
  }
  const SKILLS = { dash: startDash, shield: startShield, mouse: startMouse, hide: startHide }, startSkill = () => ride || SKILLS[HEROES[hero].skill]();
  function skillBar() { // третья полоска: у каждого героя своя способность
    const skill = HEROES[hero].skill, ice = skill === 'shield'; $('#dash b').textContent = { dash: 'Рывок', shield: 'Щит', mouse: 'Мышка', hide: 'Тень' }[skill]; $('#dash').classList.toggle('ice', ice); $('#dash').classList.toggle('gold', skill === 'mouse'); $('#dash').classList.toggle('shadow', skill === 'hide');
    if (skill === 'mouse') showBar('#dash', MOUSE_WAIT - bomb.wait, MOUSE_WAIT, bomb.wait > 0 ? Math.ceil(bomb.wait) + ' с' : 'готова');
    else if (skill === 'hide') { if (hide.left > 0) showBar('#dash', hide.left, HIDE_TIME, Math.ceil(hide.left) + ' с'); else showBar('#dash', HIDE_WAIT - hide.wait, HIDE_WAIT, hide.wait > 0 ? Math.ceil(hide.wait) + ' с' : 'готова'); }
    else if (!ice) showBar('#dash', DASH_WAIT - dash.wait, DASH_WAIT, dash.wait > 0 ? Math.ceil(dash.wait) + ' с' : 'готов');
    else if (shield.left > 0) showBar('#dash', shield.left, SHIELD_TIME, Math.ceil(shield.left) + ' с');
    else showBar('#dash', SHIELD_WAIT - shield.wait, SHIELD_WAIT, shield.wait > 0 ? Math.ceil(shield.wait) + ' с' : 'готов');
  }
  const dash = { left: 0, wait: 0, x: 0, z: 0, glow: 0 };
  function startDash() {
    if (dash.left > 0 || dash.wait > 0 || me.ko > 0) return;
    if (me.stamina < DASH_COST) { toast(`Мало сил: для рывка нужно ${DASH_COST} энергии`); return; }
    const f = (keys.KeyW ? 1 : 0) - (keys.KeyS ? 1 : 0), r = (keys.KeyD ? 1 : 0) - (keys.KeyA ? 1 : 0), l = hypot(f, r);
    // держишь клавишу — летим туда, не держишь — туда, куда смотрит кот
    dash.x = l ? (-sin(camYaw) * f + cos(camYaw) * r) / l : sin(me.yaw); dash.z = l ? (-cos(camYaw) * f - sin(camYaw) * r) / l : cos(me.yaw);
    meow('jump', 2.5, .6); dash.left = DASH_TIME; dash.wait = DASH_WAIT; me.stamina -= DASH_COST;
    attack = null; again = false; rest = 0; // рывок прерывает удар
    if (me.ground) dust(me.x, me.y, me.z, 8, .9);
  }

  // Пускаем три луча вперёд из груди: прямо и чуть в стороны. Берём ближайшее попадание.
  function findHit() {
    let best = null;
    for (const side of [0, -.35, .35]) for (const up of attack.both ? [.5, .28, 0] : [.5, .28]) {
      const a = me.yaw + side, o = [me.x, me.y + up, me.z], d = [sin(a), 0, cos(a)];
      for (const b of close(me.x + d[0] * .6, me.z + d[2] * .6)) {
        if (b.ice || b.y1 - b.y0 < .5 || o[1] < b.y0 || o[1] > b.y1 || b.x1 - b.x0 > (YARD ? 9 : 14)) continue;
        let t = -1, n = null;
        if (b.r) { // круглая стена: ищем, где луч входит в круг
          const cx = o[0] - b.cx, cz = o[2] - b.cz, k = cx * d[0] + cz * d[2], q = k * k - cx * cx - cz * cz + b.r * b.r; if (q < 0) continue;
          t = -k - Math.sqrt(q); if (t < 0 || t > ATTACK_REACH) continue; const x = o[0] + d[0] * t, z = o[2] + d[2] * t;
          if (!best || t < best.t - .05) best = { t, n: [(x - b.cx) / b.r, 0, (z - b.cz) / b.r], box: b, p: [x, o[1], z], o, d }; continue;
        }
        for (const [k, lo, hi] of [[0, b.x0, b.x1], [2, b.z0, b.z1]]) if (abs(d[k]) > 1e-6) {
          const q = ((d[k] > 0 ? lo : hi) - o[k]) / d[k]; if (q > t) { t = q; n = [0, 0, 0]; n[k] = -Math.sign(d[k]); }
        }
        const x = o[0] + d[0] * t, z = o[2] + d[2] * t;
        if (t < 0 || t > ATTACK_REACH || !inside(b, x, z, .001)) continue;
        if (!best || t < best.t - .05) best = { t, n, box: b, p: [x, o[1], z], o, d };
      }
    }
    // собака — не ящик: проверяем расстояние до неё и то, что она впереди
    for (const foe of mob) if (foe.alive && abs(foe.at.y - me.y) < 1.1) for (const [x, z, r] of foe.circles()) {
      const dx = x - me.x, dz = z - me.z, l = hypot(dx, dz) || 1e-6, t = max(.1, l - r);
      if (t < ATTACK_REACH && abs(wrap(Math.atan2(dx, dz) - me.yaw)) < 1.05 && (!best || t < best.t)) best = { t, foe, n: [-dx / l, 0, -dz / l], p: [me.x + dx / l * t, me.y + .6, me.z + dz / l * t] };
    }
    return best;
  }
  function tryHit() {
    const best = findHit();
    if (!best) return;
    const strong = attack.both || attack.spin, style = attack.style, thing = best.foe || best.box === target.box ? null : hits.surface(best.p, best.o, best.d); if (thing?.best) { best.p = thing.best.p; best.n = thing.best.n; } // thing — что именно под когтями: дерево, железо, камень
    strikes.burst(style, best.p, best.n, strong); if (style === 'leather') dust(best.p[0], best.p[1] - .1, best.p[2], strong ? 9 : 5, 1.2, '#efe2c8');
    if (best.foe || best.box === target.box) {
      const foe = best.foe || target, full = attack.both ? JUMP_DAMAGE : attack.spin ? COMBO_DAMAGE : DAMAGE, sneak = hide.left > 0, damage = Math.ceil(full * (HEROES[hero].power || 1) * (me.boost.power > 0 ? window.BOOST.power : 1) * bag.power(HEROES[hero].look) * (sneak ? HIDE_POWER : 1) / (attack.tired ? 2 : 1)); // без сил бьём вдвое слабее
      if (foe.hit(damage, [sin(me.yaw), cos(me.yaw)], attack.spin || sneak, sneak)) targetBar.number(damage, foe.chest, camera, strong || sneak);
      if (style === 'ember') ignite(foe);
      endHide(); // ударил — и его заметили
      hits.fly(best.p, best.n, !best.foe ? 'hay' : best.foe.metal ? 'steel' : 'fur', null, strong); shake = attack.both || attack.spin ? 1.5 : 1; return;
    }
    hits.scratch(thing, attack.paw === 'L' ? -1 : 1, style === 'ember'); hits.fly(best.p, best.n, thing.best?.kind || 'stone', thing.best?.color, strong); shake = 1;
  }

  /* ---------- герои: колёсиком переключаемся только на открытых ---------- */
  // Здоровье и энергия у героев общие, поэтому переключением нельзя вылечиться.
  let toastTimer = 0, wheelAt = 0;
  const toast = text => { const t = $('#toast'); t.textContent = text; t.classList.add('on'); clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('on'), 2200); };
  const bar = () => $('#heroes').innerHTML = HEROES.map((h, i) => `<li class="${i === hero ? 'now' : ''} ${story.has(h.look) ? '' : 'shut'}">${h.name}${story.has(h.look) ? '' : '<small>не в отряде</small>'}</li>`).join('');
  bar();
  function choose(i) {
    if (i === hero || !HEROES[i].cat || !story.has(HEROES[i].look) || me.ko > 0) return;
    endHide(); hide.k = 0; cat.ghost(0); meltShield(); idle.stop(); fishing?.stop(); bomb.toss = null; // щит умеет держать только Пурга, а мышка есть только у Когтя
    hero = i; cat = HEROES[i].cat; bar(); if (started) greet = .4;
    for (const h of HEROES) if (h.cat) h.cat.group.visible = h.cat === cat;
    $('#ko').textContent = HEROES[i].name + ' без сил…';
  }
  addEventListener('wheel', e => {
    e.preventDefault();
    if (!playing || abs(e.deltaY) < 2 || performance.now() - wheelAt < 200) return;
    wheelAt = performance.now(); if (home?.carry) return home.turn(e.deltaY > 0 ? 1 : -1);
    const step = e.deltaY > 0 ? 1 : HEROES.length - 1;
    let i = hero;
    do i = (i + step) % HEROES.length; while (!HEROES[i].cat || !story.has(HEROES[i].look));
    choose(i);
  }, { passive: false });

  /* ---------- полоски здоровья и энергии внизу экрана ---------- */
  // Полоски только показывают числа me.hp и me.stamina. Поменяется число — поменяется и полоска.
  const showBar = (id, value, full, text = Math.ceil(value)) => {
    const bar = $(id), part = clamp(value / full, 0, 1) * 100 + '%';
    if (bar.dataset.now === part + text) return; // ничего не изменилось, перерисовывать незачем
    bar.dataset.now = part + text; bar.querySelector('s').style.width = part; bar.querySelector('em').textContent = text;
  };

  /* ---------- физика ---------- */
  // кот длинный, поэтому это три круга: зад, середина и голова
  const BODY = [[0, .24], [-.3, .2], [.42, .2]], TALL = .95, STEP = .14;
  const topAt = (b, x, z) => { if (!b.ramp) return b.y1; const [alongX, h0, h1] = b.ramp; return mix(h0, h1, clamp(alongX ? (x - b.x0) / (b.x1 - b.x0) : (z - b.z0) / (b.z1 - b.z0), 0, 1)); }, // высота верха. У горки в каждом месте своя
    inside = (b, x, z, r = 0) => b.r ? hypot(x - b.cx, z - b.cz) < b.r + r : x > b.x0 - r && x < b.x1 + r && z > b.z0 - r && z < b.z1 + r;
  function floorAt(x, z, y) { // самая высокая опора под точкой, но не выше y
    let f = land(x, z);
    for (const b of close(x, z)) { const t = topAt(b, x, z); if (t <= y && t > f && inside(b, x, z)) f = t; }
    return f;
  }
  function floorUnder(y) {
    const s = sin(me.yaw), c = cos(me.yaw);
    let f = bed(me.x, me.z); // на склоне высоту земли берём под серединой кота, а крыши и ящики — под всеми лапами
    for (const o of [.24, 0, -.26]) { const x = me.x + s * o, z = me.z + c * o; for (const b of close(x, z)) { const t = topAt(b, x, z); if (t <= y && t > f && inside(b, x, z)) f = t; } }
    return f;
  }
  function pushOut(dt) {
    let hit = false;
    for (const [o, r] of BODY) for (const b of close(me.x, me.z)) {
      if (b.thru || b.y1 <= me.y + STEP || b.y0 >= me.y + TALL || (b.hop && !me.ground && me.vy > 0)) continue; // hop — низ кольца: пока кот взлетает, он не мешает
      // сквозь полку (thru) можно пролететь снизу
      const x = me.x + sin(me.yaw) * o, z = me.z + cos(me.yaw) * o;
      if (b.ramp) { const t = topAt(b, x, z); if (t <= me.y + .36 || t - .2 >= me.y + TALL) continue; } // по горке идём, а не упираемся в неё
      let dx = x - clamp(x, b.x0, b.x1), dz = z - clamp(z, b.z0, b.z1), d = hypot(dx, dz), push;
      if (b.r) { dx = x - b.cx; dz = z - b.cz; const l = hypot(dx, dz) || 1e-6; d = l - b.r; if (d >= r) continue; push = r - d; dx /= l; dz /= l; }
      if (d >= r) continue;
      if (b.r) { /* круглая стена: уже посчитали */ } else if (d > 1e-6) { push = r - d; dx /= d; dz /= d; }
      else { // круг оказался внутри ящика: выходим через ближайшую сторону
        const side = [[x - b.x0, -1, 0], [b.x1 - x, 1, 0], [z - b.z0, 0, -1], [b.z1 - z, 0, 1]].sort((p, q) => p[0] - q[0])[0];
        push = side[0] + r; dx = side[1]; dz = side[2];
      }
      if (o) push = min(push, 9 * dt);
      me.x += dx * push; me.z += dz * push;
      const into = me.vx * dx + me.vz * dz;
      if (into < 0) { if (into < -hypot(me.vx, me.vz) * .75) hit = true; me.vx -= into * dx; me.vz -= into * dz; }
    }
    return hit;
  }
  /* ---------- земля острова: склоны и вода ---------- */
  const FLOAT = .5, SWIM_COST = 7, SWIM_SLOW = .5; // глубже FLOAT метров кот плывёт. SWIM_COST — сколько энергии в секунду это отнимает, SWIM_SLOW — во сколько раз медленнее бега
  const bed = (x, z) => { const h = land(x, z); return world.water && h < -FLOAT ? -FLOAT : h; }; // опора под котом: земля, а на глубине — вода
  const OFF_TRAIL = 8;      // на сколько метров вверх можно забраться по горе без тропы
  let base = 0, baseAt = [1e9, 0], moved = true, slipTime = 0; // base — высота, на которой кот сошёл с тропы
  let dryAt = [START[0], START[2], START[1]], dryWait = 0, wetToast = 0;
  // насколько крутой склон держит лапы прямо сейчас: чем выше кот залез без тропы, тем хуже
  const grips = (x, z) => mix(world.hold(x, z), .12, clamp((land(x, z) - base) / OFF_TRAIL * 2 - 1, 0, 1)), slippery = (x, z) => land(x, z) - base > OFF_TRAIL * .4 && hypot(...world.slope(x, z)) > grips(x, z); // невысоко прыгать можно, иначе из ямы не выбраться
  const touch = () => { if (moved || world.onPath(me.x, me.z)) base = me.y; else base = min(base, me.y); moved = false; }; // лапы коснулись земли
  /* волна-спасатель: подхватывает уставшего кота и несёт к ближайшему берегу */
  let ride = null, mustShake = false /* вылезет на берег — отряхнётся */, shaking = 0, stroke = 0, ringWait = 0, wetK = 0, wetPose = null; const SHAKE_TIME = 1.7;
  const landing = ({ x, z } = me) => { // ищем ближайший берег, до которого нет преград
    let best = null; for (let i = 0; i < 40; i++) { const a = i / 40 * 2 * PI, dx = sin(a), dz = cos(a); let r = 1; while (r < (best ? best.r : 170) && land(x + dx * r, z + dz * r) < .3) r += .6; if (r >= (best ? best.r : 170)) continue; let e = .9; while (e < 5 && hypot(...world.slope(x + dx * (r + e), z + dz * (r + e))) > .75) e += .4; if (e >= 5 || land(x + dx * (r + e), z + dz * (r + e)) > 2 || r + e >= (best ? best.r : 175)) continue; // на крутом берегу кот съедет обратно в воду: ищем место поровнее
      if (rayHit([x, .6, z], [dx, 0, dz], r + e + .5, .35) >= r + e + .5) best = { r: r + e, a }; }
    return best;
  };
  const wayOut = () => { // кот под причалом: доски над головой не дают волне подняться. Ищем рядом открытую воду
    for (const pad of [.3, .1, .02]) /* сначала ищем широкий проход, потом узкую щель */ for (const r of [2, 2.7, 3.5, 4.5, 6, 8]) for (let i = 0; i < 16; i++) { const a = i / 16 * 2 * PI, p = { x: me.x + sin(a) * r, z: me.z + cos(a) * r, a, r }; if (land(p.x, p.z) > -FLOAT || rayHit([me.x, 0, me.z], [sin(a), 0, cos(a)], r, pad) < r) continue; const to = landing(p); if (to) return { ...p, to }; }
    return null;
  };
  function catchWave() {
    let to = landing(); const out = to ? null : wayOut(); if (out) to = out.to; dash.left = 0; attack = null; again = false; bomb.toss = null; idle.stop(); Object.assign(me, { vx: 0, vy: 0, vz: 0, burn: 0, swim: false, ground: true, sprint: false }); wetToast = 6;
    if (!to) { [me.x, me.z] = dryAt; me.y = floorAt(me.x, me.z, dryAt[2] + .3); camY = me.y; shaking = SHAKE_TIME; return; } // берег не нашли: просто просыпается на последнем сухом месте
    const log = !!world.pond && hypot(me.x - world.pond.x, me.z - world.pond.z) < world.pond.r + 9; // в озере вместо волны — бревно
    ride = { log, x: out ? out.x : me.x, z: out ? out.z : me.z, out: out && { x: me.x, z: me.z, a: out.a, t: 0, time: out.r / 2.6 }, a: to.a, r: to.r, t: 0, time: clamp(to.r / 9, 1.3, 6) + .7, yaw: me.yaw, wet: 0 }; toast(log ? 'Силы кончились! Но тут всплыло старое бревно' : 'Силы кончились! Но волна несёт кота к берегу');
  }
  // Бревно в озере. Всплывает сбоку → кот подплывает и хватается лапами → плывут рядом → на мелком месте бревно останавливается, и кот его отпускает
  const RISE = 1.1, GRAB = .7, BESIDE = 1.15, HOLD = .4, LOG_SPEED = 2; // сколько секунд всплывает, за сколько кот хватается, на каком расстоянии всплывает и на каком кот держится
  function moveLog(R, dt) {
    const s = sin(R.a), c = cos(R.a), L = world.log.LONG, depth = (x, z) => Math.max(land(x, z), land(x + s * L, z + c * L), land(x - s * L, z - c * L));
    if (!R.side) { // с какой стороны глубже, там и всплывёт
      R.side = depth(R.x + c * BESIDE, R.z - s * BESIDE) < depth(R.x - c * BESIDE, R.z + s * BESIDE) ? 1 : -1; R.v = 0; R.lx = R.x + c * BESIDE * R.side; R.lz = R.z - s * BESIDE * R.side; for (let i = 0; i < 12 && depth(R.lx, R.lz) > -.75; i++) { R.lx -= s * .25; R.lz -= c * .25; }
    }
    R.t += dt; const up = clamp(R.t / RISE, 0, 1), g = R.g = clamp((R.t - RISE) / GRAB, 0, 1), e = g * g * (3 - 2 * g), tip = land(R.lx + s * L, R.lz + c * L);
    if (g === 1) { R.v = min(LOG_SPEED, R.v + dt * 1.6, .35 + max(0, -.3 - tip) * 2.2); R.lx += s * R.v * dt; R.lz += c * R.v * dt; }
    world.log.put(R.lx, R.lz, R.a, up);
    const x = mix(R.x, R.lx - c * HOLD * R.side - s * .1, e), z = mix(R.z, R.lz + s * HOLD * R.side - c * .1, e);
    me.vx = (x - me.x) / dt; me.vz = (z - me.z) / dt; me.x = x; me.z = z; me.y = max(land(x, z), mix(-FLOAT, .2 - .5 * HEROES[hero].size, e)) /* лапы ложатся на бревно и у большого Когтя, и у маленького Алекса */; me.turn = 0; me.ground = true; me.wet = WET_TIME;
    me.yaw += wrap(R.a + R.side * mix(PI / 2, .95, e) - me.yaw) * (1 - exp(-5 * dt)); // сначала поворачивается к бревну, потом немного вперёд
    if ((R.wet -= dt) < 0) { R.wet = up < 1 ? .12 : .4; world.wave.ring(R.lx - s * L * R.v * .3, R.lz - c * L * R.v * .3, up < 1 ? .9 : 1.2); if (up < 1) { const k = (Math.random() * 2 - 1) * L; world.drops.burst(R.lx + s * k, 0, R.lz + c * k, 4, 1.3, 0, .25); } }
    if (g === 1 && (tip > -.32 || land(x, z) > -FLOAT + .06 || R.t > 20)) { ride = null; mustShake = true; me.vx = s * .8; me.vz = c * .8; me.stamina = max(me.stamina, 30); world.drops.burst(me.x, 0, me.z, 10, 1.5, 0, .3); toast('Берег уже близко! Дальше сам'); } // управление сразу у игрока
  }
  function moveRide(dt) {
    const R = ride;
    if (R.out) { const o = R.out; o.t += dt; const k = clamp(o.t / o.time, 0, 1), e = k * k * (3 - 2 * k), x = mix(o.x, R.x, e), z = mix(o.z, R.z, e); me.vx = (x - me.x) / dt; me.vz = (z - me.z) / dt; me.x = x; me.z = z; me.y = -FLOAT; me.yaw += wrap(o.a - me.yaw) * (1 - exp(-5 * dt)); me.turn = 0; me.ground = true; me.wet = WET_TIME; if (k >= 1) R.out = null; return; } // сначала течение выносит из-под причала
    if (R.log) return moveLog(R, dt);
    R.t += dt; const q = clamp((R.t - .7) / (R.time - .7), 0, 1), k = q * q * (3 - 2 * q) * .5 + q * .5, high = clamp(R.t / .7, 0, 1) * clamp((1 - q) / .16, 0, 1), s = sin(R.a), c = cos(R.a), x = R.x + s * R.r * k, z = R.z + c * R.r * k; // .7 секунды волна растёт под котом, потом бежит
    me.vx = (x - me.x) / dt; me.vz = (z - me.z) / dt; me.x = x; me.z = z; me.yaw += wrap(R.a - me.yaw) * (1 - exp(-4 * dt)); me.turn = 0; const h = land(x, z);
    me.y = max(h, -FLOAT + high * (.95 + .08 * sin(R.t * 7))); me.ground = true; me.wet = WET_TIME;
    world.wave.put(x - s * .25, max(-.05, h - .05), z - c * .25, R.a, high); if ((R.wet -= dt) < 0) { R.wet = .05; const o = (Math.random() - .5) * 3.4; world.drops.burst(x + s * .5 + c * o, max(0, h) + .8 * high, z + c * .5 - s * o, 3, 1.6, max(0, h), .3); }
    if (q < 1) return; world.wave.put(0, -9, 0, 0, 0); ride = null; shaking = SHAKE_TIME; Object.assign(me, { vx: 0, vz: 0, y: floorAt(me.x, me.z, me.y + .3) }); touch(); world.drops.burst(me.x, me.y + .2, me.z, 30, 2.2, me.y, .6);
  }
  // какую позу показывает мокрый кот: плывёт, едет на волне или отряхивается
  function moveWet(dt) {
    if (!world.wave) return null; const speed = hypot(me.vx, me.vz);
    if (ride && !ride.out && !ride.cart) { wetK = 1; return wetPose = ride.log ? window.SWIM_POSES.log(ride.t, ride.g || 0, clamp((ride.v || 0) / 2, 0, 1)) : window.SWIM_POSES.ride(ride.t, clamp((ride.t - .7) / (ride.time - .7), 0, 1)); }
    if (shaking > 0) { if (me.ko > 0 || shaking < SHAKE_TIME * .7 && (attack || !me.ground || speed > 1.2)) shaking = 0; else { shaking -= dt; const p = 1 - shaking / SHAKE_TIME; if (p > .34 && p < .88) for (const o of [-.3, .1, .4]) world.drops.burst(me.x + sin(me.yaw) * o, me.y + .45, me.z + cos(me.yaw) * o, 1, 2.6, me.y, .2); wetK = 1; if (shaking > 0) return wetPose = window.SWIM_POSES.shake(p, time); } }
    if (me.swim || ride?.out) {
      stroke += dt * (4 + 2.6 * speed); wetK = near(wetK, attack ? 0 : 1, 7, dt); idle.stop(); wetPose = window.SWIM_POSES.swim(stroke, clamp(speed / 1.6, 0, 1));
      if ((ringWait -= dt) < 0) { ringWait = speed > .5 ? .26 : .8; world.wave.ring(me.x + sin(me.yaw) * .2, me.z + cos(me.yaw) * .2, speed > .5 ? .8 : 1); } if (me.stamina < 25 && Math.random() < dt * 5) world.drops.burst(me.x + sin(me.yaw) * .4, 0, me.z + cos(me.yaw) * .4, 5, 1.5, 0, .25); // силы кончаются: барахтается и брызгает
    } else wetK = near(wetK, 0, 9, dt);
    return wetK > .02 && wetPose ? { ...wetPose, w: (wetPose.w ? 1 : 0) * wetK } : null;
  }
  function walkLand(dt, ox, oz) {
    dryWait -= dt; wetToast -= dt; const h = land(me.x, me.z);
    if (me.ground && dryWait < 0 && floorAt(me.x, me.z, me.y + .1) > .35) { dryWait = .5; dryAt = [me.x, me.z, me.y]; } // запоминаем последнее сухое место
    me.slip = false; if (h > .6 && !me.ground && h < me.y) return;
    if (hypot(ox - baseAt[0], oz - baseAt[1]) > 3) moved = true; baseAt = [me.x, me.z]; if (me.ground) touch(); // moved — кота перенесло в другое место
    const STEEP = grips(me.x, me.z), [gx, gz] = world.slope(me.x, me.z), steep = hypot(gx, gz) || 1e-6, nx = gx / steep, nz = gz / steep, onLand = me.ground && me.y < land(ox, oz) + .12;
    const stop = dir => { const go = ((me.x - ox) * nx + (me.z - oz) * nz) * dir, v = (me.vx * nx + me.vz * nz) * dir; if (go > 0) { me.x -= nx * go * dir; me.z -= nz * go * dir; } if (v > 0) { me.vx -= nx * v * dir; me.vz -= nz * v * dir; } }; // не пускаем вверх (1) или вниз (−1) по склону
    // прыгнул в скалу: дальше неё не пускаем. Раньше игра сама поднимала кота на высоту скалы, и по стене можно было «допрыгать» до вершины
    if (!me.ground && h > me.y && steep > STEEP) { stop(1); if (land(me.x, me.z) > me.y) { me.x = ox; me.z = oz; } }
    if (onLand && steep > STEEP) { slipAt = time; stop(1); const k = min(6, 1.2 + (steep - STEEP) * 9) * dt; me.x -= nx * k; me.z -= nz * k; me.slip = slippery(me.x, me.z); me.sprint = false; if ((slipTime += dt) > .7 && wetToast < 0) { wetToast = 8; toast('Слишком круто и скользко! Иди по тропе'); } } else if (onLand) slipTime = 0; // слишком круто: съезжает и оттолкнуться не может
    // глубоко: лапы не достают до дна, и кот плывёт. Плыть медленно и тяжело, силы кончаются, и тогда волна выносит его на берег
    if (mustShake && h > .05 && me.ground && !me.swim) { mustShake = false; shaking = SHAKE_TIME; }
    const was = me.swim; me.swim = me.ground && h < -FLOAT && me.y < -FLOAT + .1 && me.ko <= 0;
    if (me.swim) {
      me.sprint = false; me.stamina = max(0, me.stamina - (hypot(me.vx, me.vz) > .5 ? SWIM_COST : SWIM_COST * .6) * dt);
      if (!was && wetToast < 0) { wetToast = 12; toast('Коты не любят плавать! Но раз надо…'); }
      if (me.stamina <= 0 || max(abs(me.x), abs(me.z)) > world.SIZE / 2 - 8) {
        catchWave();
      }
    }
  }
  /* ---------- крутая скала: кот держится когтями ---------- */
  const soft = { x: 0, y: 0, z: 0 }; let slipAt = -9, sway = 0, slideWait = 0, cling = 0, scrape = 0, pebble = 0; // cling — насколько распластался по скале (от 0 до 1), scrape — съезжает ли
  function moveCling(dt) {
    const on = world.ground && me.ground && !me.swim && !ride && me.ko <= 0 && dash.left <= 0 && me.y < land(me.x, me.z) + .06, [gx, gz] = on ? world.slope(me.x, me.z) : [0, 0], steep = hypot(gx, gz), keys4 = keys.KeyW || keys.KeyA || keys.KeyS || keys.KeyD, over = on && (steep > grips(me.x, me.z) || time - slipAt < .12); slideWait = over ? .35 : max(0, slideWait - dt); const slide = on && slideWait > 0; /* на бугорках не переключается туда-сюда */ sway += dt * (1 + 1.2 * scrape);
    const want = !on || attack ? 0 : slide ? 1 : keys4 ? 0 : clamp((steep - .72) / .3, 0, 1); cling = near(cling, want, want > cling ? 7 : 10, dt); scrape = near(scrape, slide ? 1 : 0, 8, dt); if (cling < .02) { cling = 0; return null; }
    if (want > .1) { me.yaw += wrap(Math.atan2(gx, gz) - me.yaw) * (1 - exp(-7 * want * dt)); me.turn = 0; idle.stop(); } // носом к скале
    if (slide && (pebble -= dt) < 0) { pebble = .09; const s = sin(me.yaw), c = cos(me.yaw), o = (Math.random() - .5) * .5, l = (Math.random() - .5) * .6, x = me.x + s * l + c * o, z = me.z + c * l - s * o; dust(x, land(x, z) + .03, z, 1, .5, Math.random() < .5 ? '#8d8a84' : '#6f6b64'); } // камешки и пыль из-под когтей
    return window.clingPose(time, sway, cling, scrape);
  }
  /* ---------- вода: брызги, круги и мокрая шерсть ---------- */
  const WADE_SLOW = .72, WET_TIME = 6; // во сколько раз в воде медленнее и сколько секунд с кота капает
  let paddle = 0, drip = 0, bathed = false;
  function moveWater(dt) {
    if (!world.water) return; const sea = world.water(me.x, me.z, me.y), deep = max(0, sea - me.y), was = me.wade, speed = hypot(me.vx, me.vz); me.wade = deep;
    if (deep > .06) {
      if (was <= .06) { const hard = min(1, .35 + abs(me.fell) * .11 + speed * .05); world.drops.burst(me.x, sea, me.z, Math.round(8 + 34 * hard), 1.4 + 2.2 * hard, sea, .3); world.fount.poke(me.x, me.z, .55, -.5 * hard); } // плюх!
      if (me.burn > 0) { me.burn = 0; dust(me.x, me.y + .5, me.z, 14, .8, '#e8eef0'); toast('Пшшш! Вода потушила огонь'); }
      else if (!bathed && sea > 1) { bathed = true; toast('Плюх! В фонтане можно купаться'); }
      if (me.ground && speed > .5 && (paddle -= dt * speed) < 0) { paddle = .55; world.drops.burst(me.x + sin(me.yaw) * .3, sea, me.z + cos(me.yaw) * .3, me.sprint ? 7 : 4, .7 + speed * .22, sea, .2); }
      for (const [o, r] of BODY) world.fount.poke(me.x + sin(me.yaw) * o, me.z + cos(me.yaw) * o, r + .08, -min(.05, speed * .011) - .002);
      me.wet = WET_TIME;
    } else if (me.wet > 0) { me.wet -= dt; if ((drip -= dt) < 0) { drip = .05 + .3 * (1 - me.wet / WET_TIME); const o = Math.random() - .5; world.drops.burst(me.x + sin(me.yaw) * o, me.y + .3, me.z + cos(me.yaw) * o, 1, .15, me.y, .12); } } // вылез — с шерсти капает
    me.fell = me.vy;
    for (const B of [world.balls, home?.balls]) B?.update(dt, { x: me.x, y: me.y, z: me.z, vx: me.vx, vz: me.vz, dir: [sin(me.yaw), cos(me.yaw)], hit: !!attack && attack.p > .25 && attack.p < .75, circles: BODY.map(([o, r]) => [me.x + sin(me.yaw) * o, me.z + cos(me.yaw) * o, r]) });
  }
  function physics(dt) {
    if (ride?.cart) { if (carts.drive(dt, me, playing ? keys : {})) { ride = null; touch(); return; } if (time - lookedAt > 1.4 && abs(ride.cart.v) > 1) camYaw += wrap(me.yaw + PI - camYaw) * (1 - exp(-2 * dt)); return; }
    if (ride) return moveRide(dt);
    world.layer?.(me.y); // в пещере под лапами пол, а не крыша горы
    // куда хочет игрок: вперёд — это туда, куда смотрит камера
    const on = me.ko > 0 ? 0 : 1; // без сил кнопки не работают
    const f = on * ((keys.KeyW ? 1 : 0) - (keys.KeyS ? 1 : 0)), r = on * ((keys.KeyD ? 1 : 0) - (keys.KeyA ? 1 : 0)), l = hypot(f, r) || 1;
    const wx = (-sin(camYaw) * f + cos(camYaw) * r) / l, wz = (-cos(camYaw) * f - sin(camYaw) * r) / l, want = f || r;
    if (f <= 0) me.sprint = false;
    const pace = (me.sprint ? SPRINT : RUN) * (me.swim ? SWIM_SLOW : me.wade > .08 ? WADE_SLOW : 1) * HEROES[hero].speed * (me.boost.speed > 0 ? window.BOOST.speed : 1) * (1 - FROST_SLOW * iced()); // у каждого героя своя скорость, а лёд её уменьшает
    const speed = want ? pace : 0, grip = me.ground ? (want ? 9 : 12) : (want ? 6 : 2.5);
    const before = me.yaw, dashing = dash.left > 0;
    dash.wait = max(0, dash.wait - dt);
    if (dashing) {
      dash.left -= dt; const v = dash.left > 0 ? DASH_SPEED : pace; // в конце тормозим до обычной скорости
      me.vx = dash.x * v; me.vz = dash.z * v; me.yaw += wrap(Math.atan2(dash.x, dash.z) - me.yaw) * (1 - exp(-30 * dt));
    } else { me.vx = near(me.vx, wx * speed, grip, dt); me.vz = near(me.vz, wz * speed, grip, dt); }
    if (want && !dashing) me.yaw += wrap(Math.atan2(wx, wz) - me.yaw) * (1 - exp(-(me.ground ? 11 : 6) * dt));
    if (attack && attack.yaw !== null && !want && me.ground) me.yaw += wrap(attack.yaw - me.yaw) * (1 - exp(-22 * dt));
    me.turn = wrap(me.yaw - before) / dt;

    // прыжок: прощаем нажатие чуть раньше или чуть позже, чем нужно
    me.sinceJumpKey += dt; me.sinceGround = me.ground && !me.slip ? 0 : me.sinceGround + dt;
    if (on && me.sinceJumpKey < .13 && me.sinceGround < .1) { me.vy = JUMP * (me.boost.jump > 0 ? window.BOOST.jump : 1) * (HEROES[hero].jump || 1) * (me.swim ? .7 : 1); me.ground = false; me.stamina = max(0, me.stamina - JUMP_COST); me.sinceGround = me.sinceJumpKey = 9; dust(me.x, me.y, me.z, 4, .5); meow('jump', 3, .5); }

    // энергия: ускорение тратит, отдых и обычный бег возвращают. В воздухе не меняется
    if (me.ground && !dashing) {
      if (me.sprint && hypot(me.vx, me.vz) > RUN) me.stamina -= SPRINT_COST * dt;
      else if (!me.sprint && !attack && !me.swim) me.stamina += STAMINA_BACK * dt;
      me.stamina = clamp(me.stamina, 0, STAMINA);
      if (me.stamina === 0) me.sprint = false; // силы кончились: дальше бежим обычно
    }

    const ox = me.x, oz = me.z; me.x += me.vx * dt; me.z += me.vz * dt; if (world.ground) walkLand(dt, ox, oz);
    // коты и собаки не проходят друг сквозь друга
    if (dash.left <= 0) for (const foe of mob) if (foe.alive && !foe.still && abs(me.y - foe.at.y) < .85 && hypot(me.x - foe.at.x, me.z - foe.at.z) < 1.6) for (const [o, r] of BODY) for (const [x, z, q] of foe.circles()) {
      const dx = me.x + sin(me.yaw) * o - x, dz = me.z + cos(me.yaw) * o - z, d = hypot(dx, dz) || 1e-6, over = r + q - d;
      if (over > 0) { const k = min(over, 5 * dt) / d; me.x += dx * k * .6; me.z += dz * k * .6; if (!foe.room) { foe.at.x -= dx * k * .4; foe.at.z -= dz * k * .4; } }
    }
    world.keep?.(me);
    const hit = pushOut(dt); world.rooms?.keep(me);
    if (hit) { me.sprint = false; dash.left = 0; } // врезались — ускорение закончилось, как в Майнкрафте

    const old = me.y;
    if (me.ground) {
      const fl = floorUnder(me.y + STEP);
      if (fl > me.y - STEP) me.y = fl === land(me.x, me.z) && abs(fl - me.y) < .3 ? fl : near(me.y, fl, 25, dt); else { me.ground = false; me.vy = 0; }
    } else {
      if (dashing) me.vy = max(0, me.vy) * exp(-20 * dt); else me.vy -= GRAVITY * dt; // во время рывка не падаем
      me.y += me.vy * dt;
      if (me.vy > 0) for (const b of close(me.x, me.z)) if (!b.ramp && !b.thru && inside(b, me.x, me.z, .1) && old + TALL <= b.y0 && me.y + TALL > b.y0) { me.y = b.y0 - TALL; me.vy = 0; }
      if (world.ceiling) { const top = world.ceiling(me.x, me.z) - TALL; if (me.y > top && me.vy > 0) { me.y = max(old, top); me.vy = 0; } } // свод пещеры
      const fl = floorUnder(old + .06); if (me.vy > 0 && me.y < fl && fl === land(me.x, me.z) && !slippery(me.x, me.z)) me.y = fl; // прыгнул в пологий склон
      if (me.vy <= 0 && me.y <= fl) {
        cat.land(-me.vy); if (-me.vy > SAFE_FALL && me.ko <= 0 && !(land(me.x, me.z) < -FLOAT && fl <= -FLOAT)) /* в глубокую воду падать не больно */ loseHealth((-me.vy - SAFE_FALL) * FALL_DAMAGE);
        if (me.vy < -4 && !(world.water?.(me.x, me.z, fl) > fl + .05)) dust(me.x, fl, me.z, 7, 1); me.y = fl; me.vy = 0; me.ground = true; if (world.ground) touch(); if (world.ground && fl === land(me.x, me.z)) me.slip = slippery(me.x, me.z); } // на скользкое приземлился — оттолкнуться нельзя
    }
    if (me.y < -14) {
      dash.left = 0; Object.assign(me, { x: START[0], y: 2, z: START[2], vx: 0, vy: 0, vz: 0, sprint: false }); camY = 2;
      toast('Упал! Начинаем с середины площадки'); if (me.ko <= 0) loseHealth(VOID_DAMAGE);
    }
  }

  /* ---------- камера ---------- */
  // Луч от кота к камере: если на пути ящик, камера подъезжает ближе
  function rayHit(o, d, far, pad) {
    let best = far;
    for (const b of world.along ? world.along(o[0], o[2], o[0] + d[0] * far, o[2] + d[2] * far) : BOXES) {
      if (b.soft) continue;
      let t0 = 0, t1 = best;
      for (const [p, v, a, c] of [[o[0], d[0], b.x0 - pad, b.x1 + pad], [o[1], d[1], b.y0 - pad, b.y1 + pad], [o[2], d[2], b.z0 - pad, b.z1 + pad]]) {
        if (abs(v) < 1e-7) { if (p < a || p > c) t0 = Infinity; continue; }
        const q = (a - p) / v, w = (c - p) / v; t0 = max(t0, min(q, w)); t1 = min(t1, max(q, w));
      }
      if (t0 <= t1 && t0 < best) best = t0;
    }
    return best;
  }
  // ближайшая к камере точка кота: спина от хвоста до носа или поднятый хвост
  let inCat = false; const nearAt = new T.Vector3(), nearTail = new T.Vector3();
  function bodyNear(p) {
    const k = HEROES[hero].size, a = sin(me.yaw), c = cos(me.yaw), t = clamp((p.x - me.x) * a + (p.z - me.z) * c, -.45 * k, .62 * k), up = clamp(p.y - me.y, .25 * k, (t > .25 ? .95 : .62) * k); nearAt.set(me.x + a * t, me.y + up, me.z + c * t);
    nearTail.set(me.x - a * .55 * k, me.y + clamp(p.y - me.y, .5 * k, 1.3 * k), me.z - c * .55 * k); return p.distanceTo(nearTail) + .18 < p.distanceTo(nearAt) ? nearTail : nearAt;
  }
  function moveCamera(dt) {
    if (!started) { // в меню камера смотрит на мордочку
      camera.position.set(me.x - 1.05, me.y + .85, me.z - 1.75); camera.lookAt(me.x + .55, me.y + .68, me.z); camera.fov = 45; camera.updateProjectionMatrix(); return;
    }
    const speed = hypot(me.vx, me.vz);
    camY = near(camY, me.y, me.ground ? 12 : 9, dt);
    const o = [me.x, max(camY, me.y - .6) + .78, me.z], d = [sin(camYaw) * cos(camPitch), sin(camPitch), cos(camYaw) * cos(camPitch)];
    camDist = rayHit(o, d, ride?.cart ? 4.9 : 3.4, .14);
    // склон или стена пещеры на пути: камера тоже подъезжает ближе. Небольшую кочку просто облетает сверху
    if (world.ground) for (let q = .3; q < camDist; q += .15) { const x = o[0] + d[0] * q, y = o[1] + d[1] * q, z = o[2] + d[2] * q; if (land(x, z) > y + .55 || world.ceiling(x, z) < y + .25) { camDist = max(.3, q - .2); break; } }
    const free = camDist; if (world.rooms) camDist = world.rooms.view(o, d, camDist);
    camSpan = camDist < camSpan ? near(camSpan, camDist, 30, dt) : near(camSpan, camDist, 5, dt);
    if (world.dark && (world.dark() > .1 || world.indoor() > .1)) camSpan = min(camSpan, free); // в пещере и в доме камера сразу отскакивает от стены
    const s = max(world.ground ? .35 : .5, camSpan);
    camera.position.set(o[0] + d[0] * s, o[1] + d[1] * s, o[2] + d[2] * s);
    camera.position.y = max(camera.position.y, max(land(camera.position.x, camera.position.z), world.ground ? 0 : -99) + .22); // не проваливаемся под землю
    shake = max(0, shake - dt * 5); const q = shake * shake * .035;
    camera.position.x += (Math.random() - .5) * q; camera.position.y += (Math.random() - .5) * q;
    // стена прижала камеру к коту: поднимаем её над спиной и смотрим вперёд поверх головы, чтобы не оказаться внутри кота
    const tight = clamp((1.25 - s) / .8, 0, 1), up = tight ? min(tight, max(0, rayHit([camera.position.x, camera.position.y, camera.position.z], [0, 1, 0], 1.2, .1) - .05)) : 0; camera.position.y += up;
    camera.lookAt(o[0] - d[0] * tight * 1.4, o[1] - .35 * tight, o[2] - d[2] * tight * 1.4);
    bodyNear(camera.position); inCat = camera.position.distanceTo(nearAt) < (inCat ? .44 : .38) || camera.position.distanceTo(nearTail) < (inCat ? .3 : .24); // всё равно слишком близко: кота на миг не рисуем
    camera.fov = near(camera.fov, dash.left > 0 ? 76 : speed > 4.6 ? 64 : 55, dash.left > 0 ? 16 : 5, dt); camera.updateProjectionMatrix();
  }

  /* ---------- один кадр ---------- */
  let time = 0, tilt = 0, bank = 0; // tilt — наклон кота на склоне
  /* карта в углу: рисунок острова один раз, а стрелка-кот двигается */
  const chart = $('#map'); let placeWait = 0;
  if (world.chart) { chart.querySelector('i').append(world.chart); chart.dataset.on = 1; }
  function moveMap(dt) {
    if (!world.chart) return;
    const arrow = chart.querySelector('u'); arrow.style.transform = `translate(${((me.x / world.SIZE + .5) * 190).toFixed(1)}px,${((me.z / world.SIZE + .5) * 190).toFixed(1)}px) rotate(${(180 - me.yaw * 180 / PI).toFixed(1)}deg)`;
    if ((placeWait -= dt) < 0) { placeWait = .4; const h = world.sky.state.hour, name = `${world.place(me.x, me.z)}\n${Math.floor(h)}:${String(Math.floor(h % 1 * 6) * 10).padStart(2, '0')}`, b = chart.querySelector('b'); if (b.textContent !== name) b.textContent = name; }
  }
  // на тренировочной площадке рюкзак пробный: в нём уже лежат вещи, и он ничего не запоминает
  const bag = window.makeBag({ me, trial: YARD, onPlace: kind => { if (!home?.here) return 'Это ставят только у себя дома. Он отмечен на карте жёлтым домиком'; openBag(false); home.start(kind); return ''; }, onWear: (who, kind) => HEROES.find(h => h.look === who)?.cat?.gear(kind && window.ITEMS[kind].look), hour: () => world.sky?.state.hour ?? 13, onUse: () => { showBar('#hp', me.hp, HEALTH); showBar('#stamina', me.stamina, STAMINA); } });
  if (YARD) { bag.add('fish', 12); bag.add('bone', 5); bag.add('ball', 2); bag.add('patch', 3); for (const k in window.ITEMS) if (window.ITEMS[k].metal) bag.add(k); bag.add('key'); }
  const home = world.rooms ? window.makeHome(T, scene, world.kit, world.rooms, { ground: world.ground, close }) : null;
  const sellers = world.rooms ? window.makeSellers(T, SUN, scene, world.rooms.rooms) : null;
  const purse = window.makePurse(); // кошелёк с искрами: purse.add(5) — получить, purse.add(-5) — потратить
  // жители и полиция
  // победил — получил немного искр. С одного и того же жителя или пса — не чаще раза в пять минут
  const paid = new Map(); function loot(n, foe) { const now = performance.now(); if (now - (paid.get(foe) ?? -1e9) < LOOT_WAIT * 1000) return; paid.set(foe, now); purse.add(n); targetBar.number(n, foe.chest, camera, true, 'coin'); }
  const town = world.rooms ? window.makeTown(world, { floorAt, close }) : null; if (town) town.under = floorAt;
  const people = town ? window.makePeople(T, SUN, scene, { world, town, me, crime: (n, q) => { victim = q; wanted.crime(n); if (n === 3) loot(LOOT_FOLK, q); }, hour: () => world.sky.state.hour, sellersReady: () => sellers.ready,
    // что сейчас делает игрок: жители это замечают
    deeds: () => ({ stars: wanted?.stars || 0, burning: me.burn > 0, swing: !!attack, bath: me.wade > .06 && hypot(me.x - world.fount.x, me.z - world.fount.z) < 4, cart: !!ride?.cart, speed: hypot(me.vx, me.vz), mail: !!mail?.chew, soaked: soak.all > .5, hero: HEROES[hero].look, trader: trader && trader.state !== 'нет' }) }) : null;
  // видит ли пёс героя: летит ли луч от его глаз до кота, не задев стену
  const see = (a, b) => { const o = [a.x, a.y + 1, a.z], d = [b.x - a.x, b.y + .5 - o[1], b.z - a.z], l = hypot(...d) || 1; return rayHit(o, d.map(v => v / l), l, 0) > l - .4; };
  const wanted = town ? window.makeWanted(T, SUN, scene, { world, town, people, me, see, toast, loot: q => loot(LOOT_DOG, q), makeBar: name => window.makeHealthBar(T, name) }) : null;
  let victim = null; const victimBar = town && window.makeHealthBar(T, 'Житель');
  // продавцов тоже нельзя обижать: силы они не теряют, но полицию вызовут
  const keepers = town ? sellers.list.map(q => ({ person: true, still: true, at: { x: 0, y: 0, z: 0, yaw: 0 }, chest: new T.Vector3(), get alive() { return !!q.room && !!q.body; }, circles() { return [[this.at.x, this.at.z, .34]]; }, hit() { q.body.hurt(1); wanted.crime(1); toast(`${q.who.name}: «Эй! Я зову полицию!»`); return false; }, scorch: () => false, sync() { if (q.body) { const p = q.body.group.position; Object.assign(this.at, { x: p.x, y: p.y, z: p.z }); this.chest.set(p.x, p.y + .7, p.z); } } })) : [];
  function gather() { if (YARD) { mob = [dog]; return; } for (const k of keepers) if (k.alive) k.sync(); mob = [...(world.lab?.mob || []), ...wanted.list, ...(quest?.mob || []), ...people.near(12), ...keepers].filter(q => q.alive && hypot(q.at.x - me.x, q.at.z - me.z) < 12); victimBar.update(victim?.hp ?? 0, 60, victim?.top || nowhere, camera, !!victim?.alive && victim.hp < 60, .016); }
  const trade = window.makeTrade({ bag, purse, happy: q => host(q).nod(q), mail: () => mail, squad: story.has });
  const mail = world.rooms ? window.makeMail(T, scene, { world, bag, purse, sellers }) : null, atlas = window.makeAtlas(world);
  if (world.surface) window.makePrints(T, scene, { ground: land, slope: world.slope, surface: world.surface, SUN });
  const trader = world.rooms ? window.makeTrader(T, SUN, scene, { world, K: world.kit, rooms: world.rooms, close, toast, dust,
    fire: { add(x, y, z) { const f = window.makeCampfire(T, scene, { x, y, z, r: CAMP_WARM, land: world.ground }); fires.push(f); return f; }, drop(f) { const i = fires.indexOf(f); if (i >= 0) fires.splice(i, 1); scene.remove(f.root); if (fire === f) fire = fires[0]; } } }) : null;
  if (trader && town) keepers.push({ person: true, still: true, at: trader.at, chest: new T.Vector3(), get alive() { return !!trader.q.body && trader.state !== 'нет'; }, circles() { return [[trader.at.x, trader.at.z, .36]]; }, hit() { trader.vanish(); toast('Котомка рассыпался песчаным туманом…'); return false; }, scorch() { trader.vanish(); return false; }, sync() { this.at = trader.at; this.chest.set(trader.at.x, trader.at.y + .7, trader.at.z); } });
  carts = world.rooms && world.kit.places.stops ? window.makeCarts(T, scene, { world, land, floor: floorAt, close, purse, toast, dust, onRam: (foe, damage, d, v) => { if (foe.hit(damage, d, true)) targetBar.number(damage, foe.chest, camera, v > 7); hits.fly([foe.at.x, foe.at.y + .5, foe.at.z], [-d[0], .4, -d[1]], 'fur', null, true); shake = 1.5; }, mob: () => mob }) : null;
  fishing = world.rooms && world.pond ? window.makeFishing(T, scene, { world, land, floor: floorAt, bag, purse, toast, onCatch: () => { deeds.sum.fish++; } }) : null;
  const hens = world.rooms ? window.makeHens(T, scene, { world, land, close, me }) : null, pondfish = fishing ? window.makePondFish(T, scene, { world, land, me, build: fishing.build }) : null;
  /* ---------- квесты: Пурга в пещере, Алекс в закоулке и Коготь на корабле ---------- */
  const quest = YARD ? null : window.makeQuests(T, scene, { world, town, story, heroes: HEROES, hero: () => hero, bag, purse, onJoin: bar, SUN, loot: q => loot(LOOT_THUG, q) });
  // поставить героя в другое место: люк, круг домой, возвращение в игру
  const putCat = (x, y, z, yaw) => { atlas?.show(false); idle.stop(); attack = null; dash.left = 0; Object.assign(me, { x, y, z, yaw, vx: 0, vy: 0, vz: 0, turn: 0, ground: true, slip: false }); camYaw = yaw + PI; camPitch = .2; camY = y; world.layer?.(y); touch(); };
  if (world.lab) world.lab.env = { SUN, rooms: world.rooms, floorAt, close, hour: () => world.sky.state.hour, toast, me, see, dust, look: () => HEROES[hero].look, fly: hits.fly, face: (x, z, k) => { camYaw += wrap(Math.atan2(x - me.x, z - me.z) + PI - camYaw) * k; }, loot, shake: k => { shake = max(shake, k); }, freeze: on => { if (on) { playing = false; atlas?.show(false); release(); idle.stop(); attack = null; $('#hint').hidden = true; if (document.pointerLockElement) document.exitPointerLock(); } else resume(); }, squad: () => HEROES.every(h => story.has(h.look)), move: putCat };
  const crew = world.ship ? window.makeCrew(T, SUN, scene, { story }) : null; // команда пиратского корабля
  function startTalk() {
    quest.start(me); playing = false; atlas?.show(false); release(); idle.stop(); attack = null; again = false; endHide(); $('#hint').hidden = true; for (const id of ['#bars', '#heroes', '#coins', '#map', '#boosts']) $(id).classList.add('away');
    const p = quest.YOU; Object.assign(me, { x: p.x, z: p.z, y: floorAt(p.x, p.z, me.y + .5), yaw: p.yaw, vx: 0, vy: 0, vz: 0, turn: 0, ground: true }); if (document.pointerLockElement) document.exitPointerLock(); quest.talk();
  }
  if (quest) quest.close = () => { const won = quest.over, q = quest.now, H = HEROES[q.hero]; quest.hide(); for (const el of document.querySelectorAll('.away')) el.classList.remove('away'); if (won) { H.cat.group.visible = cat === H.cat; dust(q.HIM.x, me.y + .3, q.HIM.z, 14, 1, H.dust); } resume(); };
  function sayFrame(dt) { // пока идёт разговор, игра стоит, но огонь горит, а коты дышат
    time += dt; world.sky.state.rush = 0; world.sky.tick(dt, time, renderer, camera.position); world.eye?.copy(camera.position); world.update?.(dt, time, me.x, me.y, me.z); fire.update(dt, time); cat.group.position.set(me.x, me.y, me.z); cat.group.rotation.set(0, me.yaw, 0, 'YXZ'); spot.visible = false;
    cat.detail(1); cat.animate({ pose: { ...window.CAT_POSES.sit(), w: 1 }, speed: 0, vy: 0, ground: true, turn: 0, sun: .4, floor: () => 0, lookX: 0, lookY: .05 }, dt); quest.update(dt, me); quest.view(camera); crew?.update(dt, me, camera, true); renderer.render(scene, camera);
  }
  function frame(dt) {
    const n = Math.ceil(dt / (1 / 90)); for (let i = 0; i < n; i++) physics(dt / n); moveWater(dt);
    sayHello(dt); moveAttack(dt); moveEffects(dt); burnFoes(dt, time); strikes.update(dt, time); target.update(dt, me, camera); health(dt); moveCamera(dt);
    cat.group.visible = !inCat; const prey = { x: me.x, y: me.y, z: me.z, ko: me.ko > 0, hidden: hide.left > 0, hurt, quake: () => { shake = max(shake, .9); }, circles: circles() }; me.hidden = prey.hidden;
    dog.update(dt, prey, camera); if (people) { wanted.update(dt, prey, camera); people.update(dt, camera); } quest?.battle(dt, prey, camera); world.lab?.battle(dt, prey, camera); gather();
    blink(time += dt); if (world.sky) { world.sky.state.rush = keys.KeyN && playing ? DAY_RUSH : 1; world.sky.tick(dt, time, renderer, camera.position); world.eye?.copy(camera.position); } world.update?.(dt, time, me.x, me.y, me.z); moveMap(dt); heal.update(dt, time); climate(dt, time); moveShield(dt, time); moveMouse(dt, time); moveHide(dt, time); const faint = moveFaint(), pose = faint || moveWet(dt) || moveCling(dt) || (ride?.cart ? carts.pose() : null) || (fishing?.on ? fishing.pose() : null) || (mail?.busy && !attack && dash.left <= 0 ? mail.pose() : null) || moveIdle(dt);
    const speed = hypot(me.vx, me.vz), s = sin(me.yaw), c = cos(me.yaw);
    const size = HEROES[hero].size;
    // на склоне кот наклоняется: сравниваем высоту земли под носом и под хвостом
    const flat = !world.ground || !me.ground || me.swim || me.y > land(me.x, me.z) + .06, rise = flat ? 0 : (land(me.x + s * .35, me.z + c * .35) - land(me.x - s * .35, me.z - c * .35)) / .7; tilt = near(tilt, clamp(Math.atan(rise), -.75 - .5 * cling, .75 + .5 * cling), 12, dt); const lean = Math.tan(tilt), cross = flat ? 0 : land(me.x + c * .2, me.z - s * .2) - land(me.x - c * .2, me.z + s * .2); bank = near(bank, clamp(Math.atan(cross / .4), -.5, .5) * .8, 10, dt); const over = Math.tan(bank); // bank — наклон вбок, когда идёт поперёк склона
    { const calm = cling > .05 && hypot(me.x - soft.x, me.y - soft.y, me.z - soft.z) < 1.5 ? 1 - exp(-mix(40, 11, cling) * dt) : 1; for (const k of ['x', 'y', 'z']) soft[k] += (me[k] - soft[k]) * calm; } // на скале кот скользит плавно, а не дрожит на каждом бугорке
    for (const g of [cat.group, effects]) { g.position.set(soft.x, soft.y + (me.swim ? .05 * sin(time * 3.1) : 0), soft.z); /* на воде кот качается */ g.rotation.set(-tilt, me.yaw, bank, 'YXZ'); }
    const look = wrap(camYaw + PI - me.yaw);
    const lit = (rayHit([me.x, me.y + .55, me.z], SUN, 30, 0) >= 30 || world.rooms?.sunny(me.x, me.y + .4, me.z, SUN) ? 1 : .22) * (world.dark ? 1 - .75 * world.dark() : 1);
    dash.glow = near(dash.glow, dash.left > 0 ? 1 : 0, dash.left > 0 ? 40 : 9, dt); streaks.visible = dash.glow > .02; streaks.material.uniforms.uA.value = dash.glow;
    hear(dt); deeds?.update(dt); cat.detail(clamp(2.3 / camSpan, .55, 1)); // камера отъехала — шерстинок меньше, но они толще
    cat.animate({ pose, wet: [soak.all, soak.low, me.y + soak.line], burn: burning.power, frost: HEROES[hero].fur ? 0 : iced(), ko: me.ko > 0 && !faint, dash: dash.left > 0, attack, speed: ride?.cart ? 0 : speed / size * (1 - cling), vy: me.vy, ground: me.ground, turn: me.turn, sun: lit, step: me.swim || ride || cling > .3 ? null : (x, z, front) => window.PRINTS.step(cat.group, x, z, { front, wet: me.wet / WET_TIME * 1.4 }), lookX: pose?.look ? pose.look[0] : started ? (abs(look) < 1.9 ? look * (1 - cling) : 0) : .35, lookY: pose?.look ? pose.look[1] : -camPitch * .6 + .12,
      floor: (x, z) => me.swim || ride ? 0 : ((floorAt(me.x + (c * x + s * z) * size, me.z + (c * z - s * x) * size, me.y + (YARD ? .1 : .4)) - me.y) / size - z * lean - x * over) * (1 - cling) }, dt);
    if (me.ground && speed > 5) { me.step += dt; if (me.step > .13) { me.step = 0; dust(me.x - s * .35, me.y, me.z - c * .35, 1, .3, HEROES[hero].dust); } }
    for (const p of puffs) if (p.age < 1) {
      p.age += dt * 1.9; const o = p.s.position; o.x += p.v[0] * dt; o.y += p.v[1] * dt; o.z += p.v[2] * dt;
      p.s.scale.setScalar(.16 + p.age * .42); p.s.material.opacity = max(0, 1 - p.age) * .38; p.s.visible = p.age < 1;
    }
    const f = floorUnder(me.y + .1), up = me.y - f;
    spot.visible = f > -9; spot.position.set(me.x, f + .012, me.z); spot.rotation.y = me.yaw; spot.rotation.x = -PI / 2 - tilt; spot.scale.setScalar(1 + up * .12); spot.material.opacity = .5 / (1 + up * .55);
    const high = YARD ? 0 : me.y, away = YARD ? 28 : 45; sun.target.position.set(me.x, high, me.z); sun.position.set(me.x + SUN[0] * away, high + SUN[1] * away, me.z + SUN[2] * away);
    sellers?.update(dt, me); trader?.update(dt, me, camera); home?.update(dt, { x: me.x, y: me.y, z: me.z, yaw: me.yaw, circles: circles() }, camYaw); mail?.update(dt, me, cat, HEROES[hero].look, hide.k); carts?.update(dt, me); hens?.update(dt, dust); pondfish?.update(dt); window.PRINTS.update(dt, me, world.weather?.now.rain); fishing?.update(dt, me, cat, !!(attack || ride || idle.on || me.ko > 0 || me.swim || !me.ground && me.vy > 1 || dash.left > 0 || keys.KeyW || keys.KeyA || keys.KeyS || keys.KeyD)); atlas?.update(me, mail?.job && mail.place(mail.job.id)); quest?.push(me); if (!ride) carts?.block(me, circles); quest?.update(dt, me); crew?.push(me); crew?.update(dt, me, camera); lookAround(); countBoost(dt); renderer.render(scene, camera);
    showBar('#hp', me.hp, HEALTH); showBar('#stamina', me.stamina, STAMINA); skillBar();
    targetBar.update(target.hp, target.full, target.top, camera, started && target.state !== 'лежит', dt);
    dogBar.update(dog.hp, dog.full, dog.top, camera, started && dog.alive, dt, dog.warn ? 'warn' : dog.seek ? 'seek' : '');
  }

  // если компьютеру тяжело, делаем картинку чуть менее чёткой, зато игра идёт плавно
  let last = 0, slow = 0, quick = 0, ups = 3; // ups — сколько раз можно вернуться на ступеньку выше, чтобы качество не прыгало туда-сюда
  function loop(now) {
    const real = (now - last) / 1000, dt = min(.05, real); last = now;
    if (!document.hidden && real < .5) { slow = real > 1 / 40 ? slow + real : max(0, slow - real * 2); quick = real < 1 / 55 ? quick + real : max(0, quick - real * 4); if (slow > 1.5 && level < STEPS.length - 1) { setLevel(level + 1); slow = quick = 0; } else if (quick > 20 && level && ups) { ups--; setLevel(level - 1); quick = 0; } }
    const paused = started && !playing && !menu.hidden; // нажали Esc: время стоит, картинка замерла
    window.SOUND.hold(paused || document.hidden); { const E = window.SOUND.ear; E.x = me.x; E.y = me.y; E.z = me.z; E.yaw = camYaw; }
    if (dt > 0 && !dcm.stop && !paused && !bag.open && (!world.lab?.game || world.lab.game.live)) { quest?.open ? sayFrame(dt) : talking ? talkFrame(dt) : frame(dt); if (started) memo?.update(dt); }
    requestAnimationFrame(loop);
  }
  // что сейчас вокруг кота — для звуков природы
  let fellBy = 0;
  function hear(dt) {
    if (!world.surface || !window.SOUND.nature) return; const P = world.pond, high = land(me.x, me.z), under = !!world.lab?.inside;
    window.SOUND.world(dt, { speed: ride ? 0 : hypot(me.vx, me.vz), ground: me.ground, fell: fellBy, swim: me.swim || !!ride && !ride.cart, wade: me.wade, sprint: me.sprint, sneak: hide.left > 0, floor: () => world.surface(me.x, me.z, me.y),
      sea: world.seaside(me.x, me.z), lake: clamp(1.25 - max(0, hypot(me.x - P.x, me.z - P.z) - P.r) / 16, 0, 1), high: me.y, night: world.sky.state.night, snow: !under && high > 31, indoor: world.indoor(), under: under || world.dark() > .5, rain: world.weather.now.rain, wind: world.wind?.power || 0, thunder: world.weather.thunder });
    if (!me.ground) fellBy = me.vy; else fellBy = 0;
  }
  const deeds = YARD ? null : window.makeAchieve({ toast, look: () => ({ x: me.x, z: me.z, top: world.camps.some(c => c.kind === 'top' && hypot(c.x - me.x, c.z - me.z) < 9), /* стоит у флага на вершине */ ground: me.ground, swim: me.swim, ride: !!ride, ko: me.ko > 0, sparks: purse.have, squad: HEROES.filter((h, i) => story.has(h.look)).length, stars: wanted?.stars || 0, hour: world.sky.state.hour, indoor: world.indoor() > .5, under: !!world.lab?.inside, rain: world.weather.now.rain, gray: world.weather.now.gray }) });
  const memo = YARD ? null : window.makePlace(me, {
    hero: () => hero, choose, hour: () => world.sky.state.hour, setHour: h => { world.sky.state.hour = h; }, move: putCat, cam: () => camYaw, lab: world.lab,
    floorAt: (x, z, y) => { world.layer?.(y); return floorAt(x, z, y); }, solid: (x, y, z) => close(x, z).some(b => b.y0 < y + .35 && b.y1 > y + .25 && inside(b, x, z)),
    busy: () => !started || dcm.stop || me.ko > 0 || !!ride || dash.left > 0 || !!world.lab?.trip || talking,
  });
  // пульт для проверок. На сайте снаружи видно только, идёт ли игра: иначе в консоли можно выдать себе что угодно
  const dcm = { soak, trader, get carts() { return carts; }, get ride() { return ride; }, get fishing() { return fishing; }, hens, pondfish, memo, hits, scene, bodyNear, setLevel, quest, crew, story, startTalk, sayFrame, people, wanted, town, get mob() { return mob; }, mail, atlas, get camYaw() { return camYaw; }, get playing() { return playing; }, get door() { return door; }, home, putThing, awayThing, strikes, foes, ignite, get attack() { return attack; }, world, purse, bag, openBag, sellers, openTrade, get trade() { return trade; }, get talking() { return talking; }, talkFrame, fires, land, floorAt, BOXES, heal, cold, fire, dog, hurt, ZONE, target, dash, startDash, shield, startSkill, bomb, mouse, idle, startIdle, hide, combo: () => combo, hit: click, marks, state: () => attack, climbBase: () => base, me, keys, frame, HEROES, choose, get cat() { return cat; }, get hero() { return HEROES[hero].name; }, renderer, camera, play, cam: (y, p) => { camYaw = y; camPitch = p; }, quality: () => quality, stop: false }; // для проверок
  window.dcm = window.SITE && !/Headless/.test(navigator.userAgent) ? Object.freeze({ get playing() { return playing; } }) : dcm;
  // первые кадры рисуем со всеми героями сразу, чтобы потом они переключались и исчезали без задержки
  frame(.016); for (const k of [.5, 0]) { HEROES[3].cat?.ghost(k); renderer.render(scene, camera); }
  // картинку с лампами и без ламп видеокарта готовит отдельно. Готовим обе заранее, чтобы вечером игра не дёрнулась
  if (world.lamps) for (const on of [true, false]) { world.lamps.show(on); renderer.compile(scene, camera); }
  for (const h of HEROES) if (h.cat) h.cat.group.visible = h.cat === cat;
  // возвращаем героя туда, где игрок остановился в прошлый раз
  memo?.load();
  requestAnimationFrame(t => { last = t; requestAnimationFrame(loop); });
};
