// Небо, солнце, луна и время суток: общие для острова и площадки.
// dull — насколько погода пасмурная: 0 — ясный день, 1 — серое небо.
// area — на сколько метров вокруг кота видны настоящие тени, fog — где начинается и кончается дымка вдали.
// clock — если есть, время идёт: { minutes — сколько настоящих минут длятся игровые сутки, start — с какого часа начинаем }

// Общий свет. Его читают все: коты, трава, вода и снег. Меняем здесь — меняется везде
window.LIGHT ??= T => window.LIGHT.now ??= { key: { value: new T.Vector3(0, 1, 0) }, sun: { value: new T.Color(1, 1, 1) }, sky: { value: new T.Color(1, 1, 1) }, all: { value: new T.Color(1, 1, 1) }, lampAt: { value: new T.Vector3() }, lamp: { value: new T.Color(0, 0, 0) }, night: { value: 0 }, late: { value: 0 } };

window.makeSky = (T, SUN, scene, { area = 11, fog = [45, 170], dull = 0, clock = null } = {}) => {
  const { sin, cos, min, max, PI, floor, hypot } = Math, ss = (a, b, x) => { x = min(1, max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); }, mix = (a, b, t) => a + (b - a) * t;
  const L = window.LIGHT(T); L.key.value.set(...SUN);
  /* ---------- небо с облаками ---------- */
  const U = { uSun: { value: L.key.value.clone() }, uDull: { value: dull }, uNight: { value: 0 }, uDusk: { value: 0 }, uDisc: { value: clock ? 0 : 1 }, uGray: { value: 0 } };
  const sky = new T.Mesh(new T.SphereGeometry(180, 48, 32), new T.ShaderMaterial({
    side: T.BackSide, depthWrite: false, fog: false, uniforms: U,
    vertexShader: `varying vec3 vD; void main(){ vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
    fragmentShader: `
      varying vec3 vD; uniform vec3 uSun; uniform float uDull, uNight, uDusk, uDisc, uGray;
      float h(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
      float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3. - 2.*f);
        return mix(mix(h(i), h(i + vec2(1,0)), f.x), mix(h(i + vec2(0,1)), h(i + vec2(1,1)), f.x), f.y); }
      float fbm(vec2 p){ float a = .5, s = 0.; for (int i = 0; i < 5; i++){ s += a * n(p); p = p * 2.03 + 7.1; a *= .5; } return s; }
      void main(){
        vec3 d = normalize(vD); float up = clamp(d.y, 0., 1.), low = pow(1. - up, 5.);
        vec3 c = mix(mix(vec3(.62,.80,.93), vec3(.60,.68,.74), uDull), mix(vec3(.10,.32,.68), vec3(.20,.32,.47), uDull), pow(up, .55));
        float s = max(dot(d, uSun), 0.), side = .5 + .5 * dot(normalize(d.xz + 1e-4), normalize(uSun.xz + 1e-4));
        // закат и рассвет: у солнца небо рыжее, напротив — сиреневое
        vec3 dusk = mix(mix(vec3(.34,.30,.44), vec3(.95,.44,.17), side * side), mix(vec3(.09,.12,.26), vec3(.30,.26,.38), side), pow(up, .42));
        c = mix(c, dusk, uDusk);
        c = mix(c, mix(vec3(.030,.043,.082), vec3(.006,.010,.026), pow(up, .5)), uNight);
        c += mix(vec3(1., .78, .48), vec3(1., .42, .14), uDusk) * (pow(s, 8.) * .16 + pow(s, 90.) * .4) * (1. - uNight) + uDisc * vec3(1., .78, .48) * smoothstep(.9993, .9997, s) * 8.;
        // облака сверху и облачное море внизу
        float y = abs(d.y) + .06;
        vec2 q = d.xz / y * (d.y > 0. ? .85 : .6);
        float k = fbm(q), k2 = fbm(q + uSun.xz * .22);
        float m = smoothstep(d.y > 0. ? .50 : .30, d.y > 0. ? .74 : .62, k + uDull * .10) * smoothstep(.0, .16, abs(d.y));
        float edge = clamp(.55 + (k - k2) * 3.2, 0., 1.);
        vec3 cl = mix(vec3(.62,.70,.82), mix(vec3(1.05,1.02,.97), vec3(.86,.87,.88), uDull), edge);
        cl = mix(cl, mix(vec3(.24,.21,.32), mix(vec3(.62,.36,.36), vec3(1.15,.55,.25), side), edge), uDusk);
        cl = mix(cl, mix(vec3(.010,.014,.026), vec3(.052,.064,.098), edge), uNight);
        c = mix(c, cl, m * (d.y > 0. ? .9 : .95));
        // тучи: закрывают всё небо, снизу они темнее и клочьями
        vec3 heavy = mix(vec3(.40,.44,.48), vec3(.20,.225,.26), smoothstep(.3, .75, k + .25 * (k2 - .5)) * smoothstep(0., .35, abs(d.y))) * mix(1., .045, uNight) * mix(vec3(1.), vec3(.95,.72,.66), uDusk * (1. - uNight));
        c = mix(c, heavy, uGray * .94);
        gl_FragColor = vec4(c, 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  }));
  scene.fog = new T.Fog(dull ? '#b3c0c8' : '#b4d0e4', ...fog);

  /* ---------- свет ---------- */
  const hemi = new T.HemisphereLight(dull ? '#ccd8e4' : '#d6e6ff', dull ? '#857a68' : '#a58c6c', 2.1); scene.add(hemi);
  const sun = new T.DirectionalLight(dull ? '#fff1dd' : '#fff0d6', 3.4 - dull * .7);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -area, right: area, top: area, bottom: -area, near: 1, far: 90 });
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.025;
  sun.shadow.radius = 4;
  scene.add(sun, sun.target);

  /* ---------- время суток ---------- */
  // three.js хранит цвета так, как их видит видеокарта, поэтому все цвета ниже подобраны на глаз
  const C = c => new T.Color(c), paint = (out, day, dusk, night, d, n) => out.copy(day).lerp(dusk, d).lerp(night, n);
  const DAY = { sun: C('#fff1dd'), up: C('#ccd8e4'), down: C('#857a68'), fog: C('#b3c0c8'), all: C('#ffffff') };
  const DUSK = { sun: C('#ff9a55'), up: C('#b9a3b4'), down: C('#8a6a55'), fog: C('#b98f80'), all: C('#d9b19c') };
  const NIGHT = { sun: C('#9dbbf0'), up: C('#6f8fd0'), down: C('#2c3346'), fog: C('#1b2336'), all: C('#7486ad') };
  const RISE = 6, SET = 20.5, state = { hour: clock ? clock.start : 13, day: 1, night: 0, dusk: 0, hemi: hemi.intensity, rush: 1 };
  let lights = null, room = null, back = null, eye = null, stage = null, face = 0, wait = 0, cloud = 0;
  if (clock) {
    // солнце, луна и звёзды: рисуем их отдельно, чтобы они двигались плавно
    const glow = (stops, n = 128) => { const c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d'), q = g.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2); stops.forEach(([a, s]) => q.addColorStop(a, s)); g.fillStyle = q; g.fillRect(0, 0, n, n); return [c, g]; };
    const sprite = (c, size, add) => { const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; const m = new T.Sprite(new T.SpriteMaterial({ map: t, transparent: true, depthWrite: false, fog: false, blending: add ? T.AdditiveBlending : T.NormalBlending })); m.scale.setScalar(size); m.renderOrder = -1; scene.add(m); return m; };
    const [sc] = glow([[0, 'rgba(255,252,240,1)'], [.13, 'rgba(255,246,220,1)'], [.17, 'rgba(255,220,160,.5)'], [.45, 'rgba(255,190,110,.12)'], [1, 'rgba(255,170,90,0)']]);
    const [mc, mg] = glow([[0, 'rgba(226,234,250,1)'], [.30, 'rgba(214,224,244,1)'], [.33, 'rgba(150,175,225,.32)'], [.6, 'rgba(120,150,215,.08)'], [1, 'rgba(100,130,200,0)']]);
    for (const [x, y, r] of [[54, 56, 8], [72, 70, 11], [70, 48, 5], [52, 76, 6]]) { mg.fillStyle = 'rgba(150,165,195,.45)'; mg.beginPath(); mg.arc(x, y, r, 0, 7); mg.fill(); }
    const P = [], N = 900; let seed = 77; const R = () => (seed = seed * 16807 % 2147483647) / 2147483647; for (let i = 0; i < N; i++) { const a = R() * PI * 2, y = .08 + R() * .92, r = Math.sqrt(1 - y * y); P.push(cos(a) * r * 900, y * 900, sin(a) * r * 900); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('k', new T.Float32BufferAttribute(Array.from({ length: N }, () => Math.pow(R(), 3)), 1));
    const stars = new T.Points(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { uA: { value: 0 }, uT: { value: 0 } }, vertexShader: 'attribute float k; uniform float uA, uT; varying float vA; void main(){ vA = uA * (.25 + k) * (.8 + .2 * sin(uT * (1. + k * 3.) + position.x)); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); gl_PointSize = 1.3 + k * 2.4; }', fragmentShader: 'varying float vA; void main(){ if (vA < .01) discard; gl_FragColor = vec4(.85, .92, 1., vA * smoothstep(.5, .2, length(gl_PointCoord - .5))); }' })); stars.frustumCulled = false; stars.renderOrder = -2; scene.add(stars);
    lights = { sun: sprite(sc, 150, true), moon: sprite(mc, 78, false), stars };
  }
  const path = a => new T.Vector3(cos(a), sin(a) * .85, .42).normalize(), dirS = new T.Vector3(), dirM = new T.Vector3();
  function setTime() { // по часам считаем, где солнце и какого цвета свет
    const h = state.hour, a = (h - RISE) / (SET - RISE) * PI, b = ((h - SET + 24) % 24) / (24 - SET + RISE) * PI, below = h < RISE || h > SET;
    dirS.copy(path(a)); if (below) dirS.y = -Math.abs(sin((h > SET ? h - SET : h + 24 - SET) / (24 - SET + RISE) * PI)) * .8; dirM.copy(path(b)); if (!below) dirM.y = -.3;
    const y = below ? dirS.y : dirS.y; state.day = ss(-.05, .3, y); state.night = ss(.02, -.32, y); state.dusk = ss(-.3, -.02, y) * ss(.42, .1, y) * (1 - state.night * .6);
    const bright = below ? 1.15 * ss(.0, .25, dirM.y) : (3.4 - dull * .7) * ss(0, .22, dirS.y) * (1 - .28 * cloud), key = below ? dirM : dirS;
    L.key.value.set(key.x, max(.16, key.y), key.z).normalize(); SUN[0] = L.key.value.x; SUN[1] = L.key.value.y; SUN[2] = L.key.value.z; // от этих чисел считаются тени
    const d = state.dusk, n = state.night; if (below) sun.color.copy(NIGHT.sun); else paint(sun.color, DAY.sun, DUSK.sun, DUSK.sun, ss(.5, .08, dirS.y), 0); sun.intensity = bright;
    paint(hemi.color, DAY.up, DUSK.up, NIGHT.up, d, n); paint(hemi.groundColor, DAY.down, DUSK.down, NIGHT.down, d, n); hemi.intensity = state.hemi = mix(mix(2.1, 1.65, d), 1.3, n);
    paint(scene.fog.color, DAY.fog, DUSK.fog, NIGHT.fog, d, n); paint(L.all.value, DAY.all, DUSK.all, NIGHT.all, d, n);
    L.sun.value.copy(sun.color).multiplyScalar(bright / 2.7 * (below ? 1.5 : 1)); if (!below) L.sun.value.lerp(new T.Color(1, 1, 1).multiplyScalar(bright / 2.7), .4); L.sky.value.copy(hemi.color).multiplyScalar(hemi.intensity / 2.1 * mix(1.25, 2.3, n)); L.night.value = ss(.12, -.12, y); L.late.value = below ? ss(23, 25.5, h < 12 ? h + 24 : h) * ss(30, 28.5, h < 12 ? h + 24 : h) : 0;
    if (face === 0) { U.uSun.value.copy(dirS).setY(max(-.08, dirS.y)).normalize(); U.uNight.value = n; U.uDusk.value = d; } // все шесть сторон снимаем с одним и тем же временем, иначе будут видны стыки
  }
  function shoot(renderer, i) { // фотографируем одну сторону неба из шести
    const was = renderer.getRenderTarget(); renderer.setRenderTarget(back, i); renderer.render(stage, eye.children[i]); renderer.setRenderTarget(was);
  }

  return {
    sun, hemi, state, U,
    // Небо рисовать долго, поэтому «фотографируем» его на шесть сторон куба
    // и дальше показываем готовое фото. С него же берём свет для отражений.
    bakeSky(renderer) {
      const make = n => new T.WebGLCubeRenderTarget(n, { type: T.HalfFloatType });
      stage = new T.Scene(); room = make(clock ? 768 : 1536); stage.add(sky); eye = new T.CubeCamera(.1, 300, room);
      if (clock) { const h = state.hour; state.hour = 13; setTime(); eye.update(renderer, stage); state.env = h; } else eye.update(renderer, stage);
      const p = new T.PMREMGenerator(renderer); scene.environment = p.fromCubemap(room.texture).texture; scene.environmentIntensity = .45; p.dispose();
      if (clock) { state.hour = state.env; setTime(); eye.update(renderer, stage); back = make(768); } else { sky.geometry.dispose(); sky.material.dispose(); }
      scene.background = room.texture;
    },
    // время идёт: зовём каждый кадр. rush — во сколько раз быстрее обычного
    tick(dt, time, renderer, at) {
      if (!clock) return; state.hour = (state.hour + dt * 24 / (clock.minutes * 60) * state.rush) % 24; cloud = .5 + .5 * sin(time * .11) * sin(time * .047 + 2); setTime();
      scene.environmentIntensity = .45 * mix(1, .16, state.night) * mix(1, .8, state.dusk);
      for (const [o, d, k] of [[lights.sun, dirS, ss(-.14, .0, dirS.y)], [lights.moon, dirM, ss(-.02, .12, dirM.y)]]) { o.position.set(at.x + d.x * 900, at.y + d.y * 900, at.z + d.z * 900); o.material.opacity = k * max(0, 1 - U.uGray.value * 1.3); o.visible = o.material.opacity > .01; } lights.sun.material.color.setRGB(1, mix(1, .62, state.dusk), mix(1, .34, state.dusk));
      lights.stars.position.set(at.x, at.y, at.z); lights.stars.material.uniforms.uA.value = state.night * max(0, 1 - U.uGray.value * 1.2); lights.stars.material.uniforms.uT.value = time; lights.stars.visible = state.night > .02;
      if ((wait -= dt * (state.rush > 1 ? 9 : 1)) < 0) { wait = .3; shoot(renderer, face); if (++face === 6) { face = 0; [room, back] = [back, room]; scene.background = room.texture; } }
    },
  };
};

/* ---------- лампы ---------- */
// Настоящих ламп в three.js много ставить нельзя: каждая лишняя лампа замедляет всю картинку.
// Поэтому ламп всего несколько, и они перелетают к тем фонарям, кострам и люстрам, которые ближе всего к коту.
window.makeLamps = (T, scene, count = 3) => {
  const { min, max, hypot, sin } = Math, L = window.LIGHT(T), sources = [], pool = Array.from({ length: count }, () => { const o = new T.PointLight('#ffffff', 0, 9, 1.4); scene.add(o); return { o, src: null, w: 0 }; }), c = new T.Color(); let wait = 0, discs = null, halo = null, posts = [];
  const add = s => { s.tint = new T.Color(s.color || '#ffc27a'); s.power ??= 14; s.far ??= 9; sources.push(s); return s; };
  // у далёких фонарей настоящего света нет, вместо него светлый круг на земле
  function street(list) {
    posts = list.map(p => add({ ...p, on: () => L.night.value })); const n = 128, cv = document.createElement('canvas'); cv.width = cv.height = n; const g = cv.getContext('2d'), q = g.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2); q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(.35, 'rgba(255,255,255,.42)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, n, n); const map = new T.CanvasTexture(cv);
    discs = new T.InstancedMesh(new T.CircleGeometry(5, 24).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false, blending: T.AdditiveBlending, fog: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }), list.length); const M = new T.Matrix4(); posts.forEach((p, i) => { discs.setMatrixAt(i, M.makeTranslation(p.x, p.floor + .05, p.z)); discs.setColorAt(i, c.set(0)); }); discs.frustumCulled = false; scene.add(discs);
    const G = new T.BufferGeometry(); G.setAttribute('position', new T.Float32BufferAttribute(posts.flatMap(p => [p.x, p.y, p.z]), 3)); halo = new T.Points(G, new T.PointsMaterial({ map, size: 1.9, transparent: true, depthWrite: false, blending: T.AdditiveBlending, fog: false, color: '#ffcf90' })); halo.frustumCulled = false; scene.add(halo);
  }
  const show = on => { for (const p of pool) p.o.visible = on; };
  function update(dt, time, at) {
    if ((wait -= dt) < 0) { // четыре раза в секунду смотрим, какие источники важнее
      wait = .25; const best = sources.map(s => { const on = s.on(), d = hypot(s.x - at.x, (s.y - at.y) * 1.4, s.z - at.z); return [on > .02 && d < 26 ? s.power * on * (s.first || 1) / (d * d + 4) : 0, s]; }).filter(q => q[0] > 0).sort((a, b) => b[0] - a[0]).slice(0, count).map(q => q[1]);
      for (const p of pool) p.keep = best.includes(p.src); for (const s of best) if (!pool.some(p => p.src === s)) { const p = pool.find(p => !p.keep && p.w < .02); if (p) { p.src = s; p.keep = true; p.o.position.set(s.x, s.y, s.z); p.o.color.copy(s.tint); p.o.distance = s.far; } }
    }
    for (const s of sources) s.w = 0; L.lamp.value.setRGB(0, 0, 0); let near = 0;
    for (const p of pool) {
      p.w = min(1, max(0, p.w + (p.keep ? dt : -dt) * 3)); if (!p.src) continue; const s = p.src, flick = s.fire ? .82 + .12 * sin(time * 11 + s.x) + .08 * sin(time * 23.7) : 1, on = s.on() * p.w * flick; s.w = p.w; p.o.intensity = s.power * on;
      const d = hypot(s.x - at.x, s.y - at.y - .5, s.z - at.z), k = max(0, 1 - (d / s.far) ** 2) * s.power * on / (2.5 + d * d) * 1.1; if (k > near) { near = k; L.lampAt.value.set(s.x, s.y, s.z); L.lamp.value.copy(s.tint).multiplyScalar(k); } // самую близкую лампу показываем и шерсти кота
    }
    show(pool.some(p => p.w > 0)); // днём лампы выключаем совсем, чтобы видеокарта не считала их зря
    if (discs) { const n = L.night.value; discs.visible = halo.visible = n > .01; if (discs.visible) { posts.forEach((p, i) => { const d = hypot(p.x - at.x, p.z - at.z); discs.setColorAt(i, c.copy(p.tint).multiplyScalar(.30 * n * (1 - p.w) * max(0, 1 - d / 190))); }); discs.instanceColor.needsUpdate = true; halo.material.opacity = n; } }
  }
  return { add, remove: s => { const i = sources.indexOf(s); if (i >= 0) sources.splice(i, 1); for (const p of pool) if (p.src === s) p.keep = false; }, street, update, show, pool, sources };
};
