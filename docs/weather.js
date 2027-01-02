// Погода: ясно, дождь, гроза и туман. Снега в городе нет, он только на горе.
// Погода меняется сама и плавно. Капли двигает видеокарта: процессор говорит ей только время и место.
window.makeWeather = (T, scene, { sky, ground, BOXES, SIZE, HALF, seed = Math.random }) => {
  const { min, max, random, exp, floor, ceil, sin } = Math, L = window.LIGHT(T), clamp = (x, a = 0, b = 1) => min(b, max(a, x)), mix = (a, b, t) => a + (b - a) * t;
  /* какой бывает погода: gray — насколько небо серое, rain — сколько капель, fog — туман, bolt — бывают ли молнии, long — сколько минут длится, often — как часто выпадает */
  const KINDS = {
    clear: { gray: 0, rain: 0, fog: 0, long: [4, 7], often: 0 },
    rain: { gray: .7, rain: .6, fog: .22, long: [2, 3.5], often: 5 },
    storm: { gray: 1, rain: 1, fog: .32, bolt: true, long: [1.5, 2.5], often: 3 },
    fog: { gray: .35, rain: 0, fog: 1, long: [1.5, 2.5], often: 3 },
  };
  const now = { kind: 'clear', gray: 0, rain: 0, fog: 0, wet: 0, flash: 0, boom: 0 }, U = { uWet: { value: 0 }, uRain: { value: 0 }, uTime: { value: 0 }, uShine: { value: new T.Color() } };
  let left = (KINDS.clear.long[0] * .6 + seed() * 2) * 60, bolt = 6, beat = [], thunder = [];
  const choose = kind => { now.kind = kind; const [a, b] = KINDS[kind].long; left = (a + seed() * (b - a)) * 60; bolt = 5 + random() * 5; };
  // после любой погоды снова проясняется, а после ясной выпадает случайная
  const next = () => { if (now.kind !== 'clear') return choose('clear'); let r = seed() * 11; for (const k in KINDS) if ((r -= KINDS[k].often) < 0 && KINDS[k].often) return choose(k); choose('rain'); };

  /* карта крыш: для каждого метра острова помним, на какой высоте дождь обо что-то ударится */
  const N = floor(SIZE), top = new Float32Array(N * N).fill(-99), cell = x => clamp(floor((x + HALF) / SIZE * N), 0, N - 1); let map = null;
  function roofs() {
    for (const b of BOXES) { if (b.ice || b.y1 - b.y0 < .02 || b.x0 > HALF) continue; const x0 = cell(b.x0 + .3), x1 = cell(b.x1 - .3), z0 = cell(b.z0 + .3), z1 = cell(b.z1 - .3); for (let j = z0; j <= z1; j++) for (let i = x0; i <= x1; i++) if (b.y1 > top[j * N + i]) top[j * N + i] = b.y1; }
    map = new T.DataTexture(top, N, N, T.RedFormat, T.FloatType); map.needsUpdate = true; fall.material.uniforms.uTop.value = rings.material.uniforms.uTop.value = map;
  }
  const roof = (x, z) => top[cell(z) * N + cell(x)], under = (x, y, z) => roof(x, z) > y + 1.2;

  /* капли: тонкие чёрточки в кубе вокруг камеры. Улетел из куба с одной стороны — появился с другой */
  const DROPS = 2600, WIDE = 26, HIGH = 16, P = new Float32Array(DROPS * 4 * 3), C = new Float32Array(DROPS * 4 * 2), I = [];
  for (let i = 0; i < DROPS; i++) { const a = random() * WIDE, b = random() * HIGH, c = random() * WIDE; for (let k = 0; k < 4; k++) { P.set([a, b, c], (i * 4 + k) * 3); C.set([k % 2 ? 1 : -1, k > 1 ? 1 : 0], (i * 4 + k) * 2); } const q = i * 4; I.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); }
  const G = new T.BufferGeometry(); G.setAttribute('position', new T.BufferAttribute(P, 3)); G.setAttribute('c', new T.BufferAttribute(C, 2)); G.setIndex(I);
  const common = { uTop: { value: null }, uTime: U.uTime, uC: { value: new T.Vector3() }, uRain: U.uRain, uAll: L.all, uFlash: { value: 0 } };
  const fall = new T.Mesh(G, new T.ShaderMaterial({
    transparent: true, depthWrite: false, side: T.DoubleSide, uniforms: common,
    vertexShader: `attribute vec2 c; uniform float uTime, uRain; uniform vec3 uC; uniform sampler2D uTop; varying float vA; varying vec2 vC;
      void main(){ vec3 w = vec3(${WIDE}., ${HIGH}., ${WIDE}.), p = position; float k = fract(position.x * 7.31 + position.z * 3.17), fast = 11. + k * 4.; p.y -= uTime * fast; p.x += uTime * 1.3;
        p = mod(p - uC, w) + uC - w * vec3(.5, .4, .5); float roof = texture2D(uTop, (p.xz + ${HALF.toFixed(1)}) / ${SIZE.toFixed(1)}).r; vec3 dir = normalize(vec3(1.3, -fast, 0.)), eye = normalize(p - cameraPosition), side = normalize(cross(dir, eye)); float d = distance(p, cameraPosition);
        vC = c; vA = step(fract(position.y * 5.7), uRain) * step(roof, p.y) * smoothstep(.5, 2., d) * smoothstep(13., 7., d); p += side * c.x * (.006 + d * .0009) - dir * c.y * (.38 + k * .3);
        gl_Position = vA < .01 ? vec4(2., 2., 2., 1.) : projectionMatrix * viewMatrix * vec4(p, 1.); }`,
    fragmentShader: 'uniform vec3 uAll; uniform float uFlash; varying float vA; varying vec2 vC; void main(){ gl_FragColor = vec4(vec3(.66, .74, .82) * (.3 + .7 * uAll) + uFlash * .5, vA * (1. - abs(vC.x)) * sin(3.14 * vC.y) * .8); }',
  }));
  /* круги там, где капля ударилась о землю или крышу */
  const RINGS = 420, g2 = new T.InstancedBufferGeometry().copy(new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2)), at = new Float32Array(RINGS * 4); g2.instanceCount = RINGS; const spots = new T.InstancedBufferAttribute(at, 4); g2.setAttribute('at', spots);
  const rings = new T.Mesh(g2, new T.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { ...common, uTop: { value: null } }, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
    vertexShader: 'attribute vec4 at; uniform float uTime; varying vec2 vC; varying float vA; void main(){ float a = (uTime - at.w) / .38; vA = a < 0. || a > 1. ? 0. : 1. - a; vC = position.xz * 2.; gl_Position = vA <= 0. ? vec4(2., 2., 2., 1.) : projectionMatrix * viewMatrix * vec4(at.xyz + position * (.05 + a * .2), 1.); }',
    fragmentShader: 'uniform vec3 uAll; varying vec2 vC; varying float vA; void main(){ float r = length(vC); gl_FragColor = vec4(vec3(.74, .81, .87) * (.25 + .75 * uAll), smoothstep(.5, .8, r) * smoothstep(1., .85, r) * vA * .55); }',
  }));
  for (const m of [fall, rings]) { m.frustumCulled = false; m.renderOrder = 5; m.visible = false; scene.add(m); }

  const GRAY = new T.Color('#8b949b'), FOGGY = new T.Color('#b9c1c5'), c1 = new T.Color(); let ring = 0, turn = 0;
  return {
    now, KINDS, uniforms: U, roof, under, thunder,
    set(kind, fast) { choose(kind); if (fast) { const K = KINDS[kind]; Object.assign(now, { gray: K.gray, rain: K.rain, fog: K.fog, wet: K.rain ? 1 : 0 }); } },
    // open: 1 — кот под открытым небом, 0 — в доме или в пещере
    update(dt, x, y, z, open, eye) {
      if (!map) roofs(); if ((left -= dt) < 0) next(); const K = KINDS[now.kind], k = 1 - exp(-dt / 9);
      now.gray += (K.gray - now.gray) * k; now.fog += (K.fog - now.fog) * k; now.rain += ((now.gray > K.gray * .55 ? K.rain : 0) - now.rain) * (1 - exp(-dt / 5)); now.wet = clamp(now.wet + dt * (now.rain > .1 ? now.rain / 16 : -1 / 75)); // мокнет быстро, сохнет долго
      U.uTime.value = (U.uTime.value + dt) % 1000; if (U.uTime.value < dt) at.fill(-9); U.uWet.value = now.wet; U.uRain.value = now.rain < .02 ? 0 : now.rain;
      // молния: две-три вспышки подряд, а гром приходит позже. Чем дальше молния, тем дольше ждать
      if (K.bolt && now.gray > .8 && (bolt -= dt) < 0) { bolt = 7 + random() * 13; const far = .5 + random() * 3.5; beat = [[0, 1], [.09, .25], [.16, .8], [.3, 0]].map(([t, v]) => [t, v * (1.15 - far * .17)]); beat.t = 0; thunder.push({ wait: far, far }); }
      let want = 0; if (beat.length) { beat.t += dt; for (const [t, v] of beat) if (beat.t >= t) want = v; if (beat.t > .7) beat = []; } now.flash += (want - now.flash) * min(1, dt * (want > now.flash ? 40 : 9));
      for (let i = thunder.length; i--;) { const t = thunder[i]; if (t.wait >= 0 && t.wait < dt && t.far < 2.4) now.boom++; if ((t.wait -= dt) < -1) thunder.splice(i, 1); } // boom — сколько раз гремело совсем рядом: от этого пугаются звери
      // снег на горе вместо дождя: там свои снежинки
      const cold = clamp((y - 24) / 8), show = U.uRain.value > 0 && cold < 1; fall.visible = rings.visible = show && open > .02; common.uC.value.copy(eye); common.uFlash.value = now.flash;
      if (rings.visible) { turn += dt * 620 * now.rain * (1 - cold); for (; turn > 1; turn--) { const i = ring++ % RINGS, a = eye.x + (random() - .5) * 20, b = eye.z + (random() - .5) * 20, h = max(ground(a, b), roof(a, b), 0); at.set([a, h + .02, b, U.uTime.value - random() * dt], i * 4); } spots.needsUpdate = true; }
      // свет: солнце прячется за тучи, вокруг всё серее. Молния на миг освещает весь остров
      const s = sky.state, day = 1 - s.night, g = now.gray, lit = (.35 + .65 * day);
      sky.sun.intensity *= 1 - .82 * g; L.sun.value.multiplyScalar(1 - .75 * g); sky.hemi.intensity = s.hemi *= 1 - .2 * g; L.sky.value.multiplyScalar(1 - .22 * g); L.all.value.multiplyScalar(1 - .2 * g); scene.environmentIntensity *= 1 - .25 * g;
      const f = max(g * .8, now.fog * .9); scene.fog.color.lerp(c1.copy(now.fog > .6 ? FOGGY : GRAY).multiplyScalar(mix(.13, 1, day) * (1 - s.dusk * .35)), f); sky.U.uGray.value = max(g, now.fog);
      const F = now.flash * open; if (F > .01) { s.hemi = sky.hemi.intensity += F * 3.2; L.sky.value.addScalar(F * .9); L.all.value.lerp(c1.setRGB(1, 1, 1), F * .6); scene.fog.color.lerp(c1.setRGB(.8, .86, 1), F * .55); } U.uShine.value.copy(scene.fog.color); scene.backgroundIntensity = 1 + F * (1 + 5 * s.night);
    },
  };
};
