// Как выглядят удары. У каждых перчаток свой: свой взмах лапы, свой след в воздухе и свои искры.
{
  const { sin, cos, min, max, hypot, PI } = Math, TAU = PI * 2;
  const mix = (a, b, t) => a + (b - a) * t, clamp = (x, a, b) => min(b, max(a, x)), R = (a, b) => a + (b - a) * Math.random();

  // move — как идёт лапа: y — высота, z — насколько вперёд, out — насколько в сторону (сначала замах, потом удар).
  // arc — след от одного удара, ring — след от третьего удара, с разворотом.
  // from и to — на какой угол тянется след, high и low — высота в начале и в конце, size — как далеко от кота,
  // lines — сколько полос, gap — расстояние между ними, width — толщина полосы, fire — полоса из огня
  window.STRIKES = {
    // без перчаток
    '': { arc: { from: 1.15, to: -.75, high: .86, low: .4, size: .74, lines: 3, gap: .085, width: .016, color: '#fffae6' }, ring: { from: 0, to: PI * 2.15, high: .95, low: .42, size: .84, lines: 3, gap: .085, width: .016, color: '#ffc93c' } },
    // кожаные: широкий мах сбоку, похожий на порыв ветра
    leather: { move: { y: [.4, .42], z: [.06, .38], out: [1.4, -.95] }, arc: { from: 2.05, to: -1.75, high: .8, low: .6, size: 1.02, lines: 5, gap: .085, width: .036, color: '#fbe3b8' }, ring: { from: 0, to: PI * 2.5, high: .95, low: .35, size: 1.1, lines: 6, gap: .09, width: .042, color: '#fbe3b8' } },
    // железные: тяжёлый удар сверху вниз
    iron: { move: { y: [.74, .1], z: [.2, .4], out: [.35, -.1] }, arc: { from: .85, to: .1, high: 1.75, low: .12, size: .95, lines: 5, gap: .13, width: .026, color: '#dcefff', glint: 1 }, ring: { from: 0, to: PI * 2.5, high: 1.3, low: .25, size: 1.05, lines: 5, gap: .1, width: .028, color: '#dcefff', glint: 1 } },
    // огненные: удар снизу вверх, за лапой тянется огонь
    ember: { move: { y: [.06, .66], z: [.14, .42], out: [.95, -.4] }, arc: { from: 1.75, to: -1, high: .2, low: 1.5, size: 1, lines: 1, gap: 0, width: .3, fire: true }, ring: { from: 0, to: PI * 2.5, high: 1.1, low: .4, size: 1.1, lines: 1, gap: 0, width: .3, fire: true } },
  };

  // след в воздухе: лента, которая появляется вслед за лапой и тает. uP — какая часть удара прошла
  const makeTrail = (T, parent, { from, to, high, low, size, lines, gap, width, color = '#fff', glint = 0, fire = false }) => {
    const P = [], U = [], I = [], N = 64, dA = (to - from) * size, dY = low - high, l = hypot(dA, dY) * (dA < 0 ? -1 : 1), nA = -dY / l, nY = dA / l; // n — направление поперёк следа
    for (let c = 0; c < lines; c++) for (let i = 0; i <= N; i++) {
      const t = i / N, w = width * (fire ? Math.sqrt(sin(PI * t)) : sin(PI * t)), r = size + c * .012;
      for (const e of [-1, 1]) { const o = (c - (lines - 1) / 2) * gap + e * w, a = mix(from, to, t) + o * nA / size; P.push(sin(a) * r, mix(high, low, t) + o * nY, .12 + cos(a) * r); U.push(t, e); }
      if (i < N) { const b = (c * (N + 1) + i) * 2; I.push(b, b + 1, b + 2, b + 2, b + 1, b + 3); }
    }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); g.setIndex(I);
    const m = new T.Mesh(g, new T.ShaderMaterial({
      transparent: true, depthWrite: false, side: T.DoubleSide, uniforms: { uP: { value: 0 }, uT: { value: 0 }, uC: { value: new T.Color(color) } },
      vertexShader: 'varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: !fire ? `varying vec2 vU; uniform float uP; uniform vec3 uC;
        void main(){ float d = uP * 1.7 - vU.x, a = smoothstep(0., .06, d) * (1. - smoothstep(.2, .85, d)); float g = ${glint.toFixed(1)} * smoothstep(0., .03, d) * (1. - smoothstep(.03, .2, d)); gl_FragColor = vec4(mix(uC, vec3(1.), g), min(1., a * .85 + g)); }`
      : `varying vec2 vU; uniform float uP, uT;
        float h(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
        float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3. - 2.*f); return mix(mix(h(i), h(i + vec2(1,0)), f.x), mix(h(i + vec2(0,1)), h(i + vec2(1,1)), f.x), f.y); }
        void main(){ float d = uP * 1.7 - vU.x; vec2 q = vec2(vU.x * 13., vU.y * 2.2 - uT * 5.); float f = n(q) * .6 + n(q * 2.3 + 4.) * .4;
          float s = 1. - abs(vU.y) - f * mix(.25, 1.35, smoothstep(0., .65, d)); // чем старее огонь, тем больше в нём дыр
          float a = smoothstep(0., .16, s) * smoothstep(0., .05, d) * (1. - smoothstep(.45, .95, d)); if (a < .01) discard;
          float heat = clamp(s * 1.5 + .45 - d * .75, 0., 1.);
          vec3 c = mix(vec3(.75,.08,.01), vec3(1.,.42,.03), smoothstep(.08, .38, heat)); c = mix(c, vec3(1.,.80,.20), smoothstep(.36, .7, heat)); c = mix(c, vec3(1.,.97,.8), smoothstep(.72, 1., heat));
          gl_FragColor = vec4(c, a); }`,
    }));
    m.frustumCulled = false; m.visible = false; m.renderOrder = 3; parent.add(m); return m;
  };

  // scene — мир, near — группа, которая ходит вместе с котом, floor(x, z, y) — высота пола
  window.makeStrikes = (T, scene, near, floor) => {
    const LOOK = window.STRIKES, trails = {}; for (const k in LOOK) trails[k] = { arc: makeTrail(T, near, LOOK[k].arc), ring: makeTrail(T, near, LOOK[k].ring) };
    const hide = () => { for (const k in trails) trails[k].arc.visible = trails[k].ring.visible = false; };

    /* искры: у каждой своё место, скорость и срок жизни. Рисуются все сразу, одной командой видеокарте */
    const COUNT = 170, sparks = Array.from({ length: COUNT }, () => ({ p: [0, 0, 0], v: [0, 0, 0], age: 9, life: 1, size: .02, ember: 0 }));
    const g = new T.InstancedBufferGeometry(), at = new T.InstancedBufferAttribute(new Float32Array(COUNT * 3), 3), go = new T.InstancedBufferAttribute(new Float32Array(COUNT * 3), 3), how = new T.InstancedBufferAttribute(new Float32Array(COUNT * 3), 3);
    g.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, -1, 1, 0, 1, 1, 0], 3)); g.setIndex([0, 1, 2, 2, 1, 3]); g.setAttribute('at', at); g.setAttribute('go', go); g.setAttribute('how', how); g.instanceCount = 0;
    const cloud = new T.Mesh(g, new T.ShaderMaterial({
      transparent: true, depthWrite: false, side: T.DoubleSide,
      // быстрая искра вытягивается в чёрточку вдоль своего полёта
      vertexShader: `attribute vec3 at, go, how; varying vec2 vU; varying vec2 vK; void main(){ vU = position.xy; vK = how.xz; vec4 c = viewMatrix * vec4(at, 1.); vec2 d = (viewMatrix * vec4(go, 0.)).xy; float l = length(d); vec2 k = l > .001 ? d / l : vec2(1., 0.);
        c.xy += k * position.x * (how.y + l * mix(.02, .006, how.z)) + vec2(-k.y, k.x) * position.y * how.y; gl_Position = projectionMatrix * c; }`,
      fragmentShader: `varying vec2 vU; varying vec2 vK; void main(){ float r = 1. - dot(vU, vU); if (r <= 0.) discard; float q = vK.x;
        vec3 iron = mix(vec3(1.,.5,.1), vec3(1.,.98,.86), smoothstep(.2, .7, q)), ember = mix(mix(vec3(.8,.1,.01), vec3(1.,.45,.05), smoothstep(.1, .5, q)), vec3(1.,.9,.45), smoothstep(.5, 1., q) * r); gl_FragColor = vec4(mix(iron, ember, vK.y), min(1., r * 2.2) * min(1., q * 4.)); }`,
    }));
    cloud.frustumCulled = false; cloud.renderOrder = 4; scene.add(cloud);
    let next = 0; const spark = (p, v, ember, life, size) => { const s = sparks[next++ % COUNT]; s.p = p; s.v = v; s.ember = ember; s.age = 0; s.life = life; s.size = size; };

    /* вспышка в месте удара: звёздочка, кольцо или огненный шар */
    const picture = draw => { const c = document.createElement('canvas'); c.width = c.height = 128; const q = c.getContext('2d'); q.translate(64, 64); draw(q); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t; };
    const round = (q, stops) => { const r = q.createRadialGradient(0, 0, 0, 0, 0, 63); for (const [k, c] of stops) r.addColorStop(k, c); q.fillStyle = r; q.fillRect(-64, -64, 128, 128); };
    const PICS = {
      leather: picture(q => round(q, [[0, 'rgba(255,244,220,0)'], [.55, 'rgba(255,244,220,.1)'], [.8, 'rgba(255,244,220,.95)'], [.9, 'rgba(255,236,200,.5)'], [1, 'rgba(255,236,200,0)']])),
      iron: picture(q => { round(q, [[0, 'rgba(255,255,255,1)'], [.2, 'rgba(255,246,214,.55)'], [.6, 'rgba(255,230,170,0)']]); q.fillStyle = '#fffdf2'; for (let i = 0; i < 8; i++) { q.rotate(PI / 4); const l = i % 2 ? 34 : 62; q.beginPath(); q.moveTo(0, -l); q.lineTo(5, 0); q.lineTo(-5, 0); q.fill(); } }),
      ember: picture(q => round(q, [[0, 'rgba(255,250,220,1)'], [.25, 'rgba(255,205,80,.95)'], [.55, 'rgba(255,110,15,.65)'], [1, 'rgba(190,30,0,0)']])),
    };
    const flashes = Array.from({ length: 4 }, () => { const s = new T.Sprite(new T.SpriteMaterial({ map: PICS.iron, transparent: true, depthWrite: false, depthTest: false })); s.visible = false; s.renderOrder = 5; scene.add(s); return { s, age: 9, size: 1 }; }); let nextFlash = 0;

    // огненный круг на земле после третьего удара
    const circle = window.makeFlames(T, Array.from({ length: 18 }, (_, i) => ({ x: sin(i / 18 * TAU) * 1.02, y: -.02, z: cos(i / 18 * TAU) * 1.02, w: .36, h: i % 2 ? .42 : .56 }))); circle.visible = false; scene.add(circle); let heat = 0;

    return {
      hide,
      // показать след: style — какие перчатки, p — какая часть следа прошла (0…1), side — левая лапа (1) или правая (−1), room — сколько места впереди
      show(style, spin, p, side, room) { const t = trails[style][spin ? 'ring' : 'arc']; t.visible = true; t.material.uniforms.uP.value = p; t.scale.set((spin ? 1 : side) * mix(1, room, .3), 1, room); },
      // искры, которые сыплются с лапы во время взмаха
      trail(style, x, y, z, dt) { if (style !== 'ember') return; for (let n = dt * 110 + Math.random(); n >= 1; n--) spark([x + R(-.05, .05), y + R(-.05, .05), z + R(-.05, .05)], [R(-.7, .7), R(.2, 1.5), R(-.7, .7)], 1, R(.35, .8), R(.008, .018)); },
      // попали: p — место, n — куда отлетают искры, big — сильный удар
      burst(style, p, n, big) {
        if (!style) return; const f = flashes[nextFlash++ % 4]; f.s.material.map = PICS[style]; f.s.material.rotation = R(0, TAU); f.s.position.set(...p); f.age = 0; f.size = { leather: .75, iron: .85, ember: 1 }[style] * (big ? 1.5 : 1);
        if (style === 'leather') return; const k = style === 'ember' ? 1 : 0;
        for (let i = 0; i < (big ? 44 : 26); i++) { const v = k ? R(.8, 2.6) : R(2, 5.5), a = R(0, TAU), up = R(-.3, 1); spark([...p], [n[0] * v * .8 + sin(a) * v * .6, up * v * .7 + (k ? 1 : .8), n[2] * v * .8 + cos(a) * v * .6], k, k ? R(.5, 1.2) : R(.3, .75), k ? R(.01, .024) : R(.006, .011)); }
      },
      circle(x, y, z) { circle.position.set(x, y, z); heat = 1; for (let i = 0; i < 30; i++) { const a = R(0, TAU); spark([x + sin(a), y + .1, z + cos(a)], [sin(a) * R(.4, 1.6), R(1, 2.6), cos(a) * R(.4, 1.6)], 1, R(.5, 1.1), R(.01, .022)); } },
      get count() { return g.instanceCount; },
      update(dt, time) {
        let n = 0;
        for (const s of sparks) {
          if ((s.age += dt) >= s.life) continue; const { p, v } = s;
          v[1] -= (s.ember ? -.6 : 11) * dt; const slow = Math.exp(-(s.ember ? 1.8 : .6) * dt); v[0] *= slow; v[2] *= slow; for (let i = 0; i < 3; i++) p[i] += v[i] * dt;
          if (!s.ember && v[1] < 0) { const f = floor(p[0], p[2], p[1] + .1) + .01; if (p[1] < f) { p[1] = f; v[1] *= -.45; v[0] *= .7; v[2] *= .7; } } // железные искры отскакивают от пола
          at.setXYZ(n, ...p); go.setXYZ(n, ...v); how.setXYZ(n, 1 - s.age / s.life, s.size, s.ember); n++;
        }
        g.instanceCount = n; cloud.visible = n > 0; if (n) at.needsUpdate = go.needsUpdate = how.needsUpdate = true;
        for (const f of flashes) { f.age += dt; const k = f.age / .2; f.s.visible = k < 1; if (k < 1) { f.s.scale.setScalar(f.size * (.35 + .75 * Math.sqrt(k))); f.s.material.opacity = 1 - k * k; } }
        for (const k in trails) for (const q of ['arc', 'ring']) trails[k][q].material.uniforms.uT.value = time;
        heat = max(0, heat - dt / .95); circle.visible = heat > 0; if (heat) { const u = circle.material.uniforms; u.uT.value = time * 1.3; u.uA.value = clamp(heat * 2.2, 0, 1) * min(1, (1 - heat) * 9 + .3); }
      },
    };
  };
}
