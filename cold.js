// Холод: снежная зона, градусник на экране и лёд по краям экрана.
// Правила (как быстро мёрзнет герой, какой урон) лежат в main.js, а здесь только то, что видно.
{
  const { sin, cos, min, max, abs, hypot, PI } = Math;
  const clamp = (x, a = 0, b = 1) => min(b, max(a, x)), mix = (a, b, t) => a + (b - a) * t, ss = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
  // «Случайные» числа, которые каждый раз одинаковые: поэтому узор льда не прыгает
  const dice = seed => () => (seed = (seed * 16807) % 2147483647) / 2147483647;

  /* ---------- ледяная веточка: ствол и пары иголок, как у снежинки ---------- */
  function fern(g, x, y, angle, size, needles = 6, open = 1.05) {
    const dx = cos(angle), dy = sin(angle);
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + dx * size, y + dy * size);
    for (let i = 1; i < needles; i++) {
      const q = i / needles, l = size * .42 * (1 - q) + size * .05, px = x + dx * size * q, py = y + dy * size * q;
      for (const s of [-1, 1]) { g.moveTo(px, py); g.lineTo(px + cos(angle + s * open) * l, py + sin(angle + s * open) * l); }
    }
    g.stroke();
  }

  /* ---------- пар изо рта ---------- */
  // mouth: где рот и куда он смотрит. null — герою не холодно
  const makeBreath = (T, scene, dot) => {
    const steam = Array.from({ length: 8 }, () => { const s = new T.Sprite(new T.SpriteMaterial({ map: dot, color: '#ffffff', transparent: true, depthWrite: false, opacity: 0 })); s.visible = false; scene.add(s); return { s, age: 9, v: [0, 0, 0] }; }); let next = 0, wait = 0;
    return (dt, mouth) => {
      wait -= dt;
      if (mouth && wait <= 0) { wait = 1.15; for (let i = 0; i < 3; i++) { const p = steam[next++ % steam.length]; p.age = -i * .09; p.s.position.set(mouth.x, mouth.y, mouth.z); p.v = [mouth.dx * (.5 - i * .08), .16 + i * .03, mouth.dz * (.5 - i * .08)]; } }
      for (const p of steam) {
        p.age += dt * 1.1; p.s.visible = p.age > 0 && p.age < 1; if (!p.s.visible) continue;
        const slow = 1 - p.age * .7; p.s.position.x += p.v[0] * dt * slow; p.s.position.y += p.v[1] * dt; p.s.position.z += p.v[2] * dt * slow;
        p.s.scale.setScalar(.06 + p.age * .34); p.s.material.opacity = .5 * sin(PI * Math.sqrt(p.age));
      }
    };
  };
  const snowDot = T => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), q = g.createRadialGradient(32, 32, 0, 32, 32, 31); q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(.45, 'rgba(255,255,255,.8)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); return new T.CanvasTexture(c); };

  /* ================= холод на горе ================= */
  // chill(x, y, z) — сила мороза: 0 — тепло, 1 — такой же мороз, как на тренировочной площадке.
  // Снег не падает на всю гору: снежинки летают в большой коробке вокруг камеры и перепрыгивают вместе с ней.
  window.makeMountainCold = (T, scene, chill) => {
    const rnd = dice(41), N = 1500, W = 26, H = 13, P = [], K = [], dot = snowDot(T); for (let i = 0; i < N; i++) { P.push(rnd() * W, rnd() * H, rnd() * W); K.push(rnd(), i / N); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('k', new T.Float32BufferAttribute(K, 2));
    const snow = new T.Points(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uT: { value: 0 }, uC: { value: new T.Vector3() }, uA: { value: 0 }, uH: { value: 700 }, uAll: window.LIGHT(T).all, uMap: { value: dot } },
      vertexShader: `attribute vec2 k; uniform float uT, uH, uA; uniform vec3 uC; varying float vA; void main(){ vec3 B = vec3(${W}., ${H}., ${W}.), p = position + uT * vec3(2.6 + k.x * 1.4, -1.5 - k.x * 1.2, .9); p.x += sin(uT * (.8 + k.x) + k.x * 40.) * .35; p.z += cos(uT * (.7 + k.x) + k.x * 70.) * .35;
        vec3 q = mod(p - uC, B) - B * .5; vA = step(k.y, uA) * smoothstep(${W / 2}., ${W / 2 - 4}., length(q.xz)); vec4 v = viewMatrix * vec4(q + uC, 1.); gl_Position = projectionMatrix * v; gl_PointSize = min(18., uH * (.022 + k.x * .03) / -v.z); }`,
      fragmentShader: 'uniform sampler2D uMap; uniform vec3 uAll; varying float vA; void main(){ if (vA < .01) discard; gl_FragColor = vec4(vec3(.95, .97, 1.) * uAll, texture2D(uMap, gl_PointCoord).a * vA * .85); }' }));
    snow.frustumCulled = false; snow.renderOrder = 5; scene.add(snow); const breath = makeBreath(T, scene, dot); let a = 0;
    return {
      has: (x, y, z) => chill(x, y, z) > .01, power: chill,
      update(dt, time, mouth, me) { const c = chill(me.x, me.y, me.z); a += (min(1, c * 2.8) - a) * min(1, dt * 1.5); snow.visible = a > .01; const u = snow.material.uniforms; u.uT.value = time; u.uC.value.set(me.x, me.y + 2.5, me.z); u.uA.value = a; u.uH.value = innerHeight; breath(dt, mouth); },
    };
  };

  /* ================= снежная зона ================= */
  // thaw — место, где снег растаял от костра: { x, z, r }
  window.makeColdZone = (T, scene, BOXES, { x, z, r, thaw }) => {
    const rnd = dice(77), root = new T.Group(); root.position.set(x, 0, z); scene.add(root);
    const picture = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d')); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t; };
    const edge = a => r * (1 + .05 * sin(a * 3 + 1) + .045 * sin(a * 7) + .02 * sin(a * 13 + 2)); // край неровный, как у настоящего снега

    // снег на полу: посередине толще, к краям сходит на нет
    const P = [], C = [], I = [], RINGS = 40, SIDES = 120;
    for (let i = 0; i <= RINGS; i++) for (let j = 0; j <= SIDES; j++) {
      const a = j / SIDES * 2 * PI, q = i / RINGS, d = edge(a) * 1.06 * q, px = cos(a) * d, pz = sin(a) * d;
      const bumps = .5 + .25 * sin(px * 2.3 + pz * 1.1) + .25 * sin(pz * 2.9 - px * .7);
      const wet = ss(thaw.r * .72, thaw.r * 1.12, hypot(x + px - thaw.x, z + pz - thaw.z) + .07 * sin(a * 23) + .05 * sin(px * 9 + pz * 7)); // 0 — растаяло, 1 — снег
      P.push(px, .006 + .045 * bumps * ss(1, .8, q) * wet, pz); const k = .93 + .07 * bumps; C.push(k * .95, k * .985, k, ss(1, .86, q) * wet);
      if (i < RINGS && j < SIDES) { const n = i * (SIDES + 1) + j; I.push(n, n + 1, n + SIDES + 1, n + 1, n + SIDES + 2, n + SIDES + 1); }
    }
    const snowGeo = new T.BufferGeometry(); snowGeo.setAttribute('position', new T.Float32BufferAttribute(P, 3)); snowGeo.setAttribute('color', new T.Float32BufferAttribute(C, 4)); snowGeo.setIndex(I); snowGeo.computeVertexNormals();
    const snow = new T.Mesh(snowGeo, new T.MeshLambertMaterial({ vertexColors: true, transparent: true, polygonOffset: true, polygonOffsetFactor: -1 })); snow.receiveShadow = true; root.add(snow);

    // Сугробы и ледяные кристаллы стоят по краю. Видеокарте легче нарисовать один большой предмет,
    // чем сорок маленьких, поэтому склеиваем все кристаллы в один предмет, а все сугробы — в другой.
    const glue = () => {
      const P = [], N = [];
      return {
        add(geo, m) { m.updateMatrix(); const g = geo.toNonIndexed().applyMatrix4(m.matrix); P.push(...g.attributes.position.array); N.push(...g.attributes.normal.array); },
        mesh(material) { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); const m = new T.Mesh(g, material); m.castShadow = true; root.add(m); return m; },
      };
    }, drifts = glue(), crystals = glue();
    const drift = new T.MeshLambertMaterial({ color: '#f1f7fc' }), ball = new T.SphereGeometry(1, 24, 12);
    const ice = new T.MeshStandardMaterial({ color: '#6cc6f7', roughness: .1, metalness: 0, transparent: true, opacity: .86, emissive: '#1670c0', emissiveIntensity: .3, flatShading: true });
    const shard = new T.CylinderGeometry(.62, 1, 1, 6); shard.translate(0, .5, 0); const tip = new T.ConeGeometry(.62, .42, 6); tip.translate(0, 1.21, 0);
    for (let i = 0; i < 8; i++) {
      const a = .35 + i / 8 * 2 * PI + rnd() * .3, d = edge(a) * .93, cx = cos(a) * d, cz = sin(a) * d;
      for (let k = 0; k < 3; k++) { const m = new T.Mesh(ball, drift); m.position.set(cx + (rnd() - .5) * .9, -.03, cz + (rnd() - .5) * .9); m.scale.set(.32 + rnd() * .28, .13 + rnd() * .12, .3 + rnd() * .25); drifts.add(ball, m); }
      if (i % 4 === 3) continue; // тут только сугроб
      for (let k = 0; k < 5; k++) {
        const g = new T.Group(), h = k ? .35 + rnd() * .5 : .95 + rnd() * .45, w = k ? .1 + rnd() * .06 : .19, b = k * 1.35 + rnd(), o = k ? .24 : 0;
        g.position.set(cx + cos(b) * o, -.02, cz + sin(b) * o); g.scale.set(w, h, w); g.rotation.set(sin(b) * o * 2.6, rnd() * 3, -cos(b) * o * 2.6); for (const geo of [shard, tip]) crystals.add(geo, g);
      }
      // ice — сквозь кристалл не пройти, но когтями его не царапаем. soft — камере он не мешает
      BOXES.push({ x0: x + cx - .32, x1: x + cx + .32, y0: 0, y1: 9, z0: z + cz - .32, z1: z + cz + .32, soft: true, ice: true });
    }

    drifts.mesh(drift).receiveShadow = true; crystals.mesh(ice);

    // снегопад: видеокарта сама двигает снежинки, процессор только говорит ей время
    const flakes = new T.BufferGeometry(), F = [], K = [];
    for (let i = 0; i < 640; i++) { const a = rnd() * 2 * PI, d = Math.sqrt(rnd()) * r; F.push(cos(a) * d, rnd() * 5, sin(a) * d); K.push(rnd()); }
    flakes.setAttribute('position', new T.Float32BufferAttribute(F, 3)); flakes.setAttribute('k', new T.Float32BufferAttribute(K, 1));
    const dot = picture(64, 64, g => { const q = g.createRadialGradient(32, 32, 0, 32, 32, 31); q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(.45, 'rgba(255,255,255,.8)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); });
    const fall = new T.Points(flakes, new T.ShaderMaterial({
      transparent: true, depthWrite: false, uniforms: { uT: { value: 0 }, uMap: { value: dot }, uH: { value: 700 } },
      vertexShader: `attribute float k; uniform float uT, uH; varying float vA; void main(){ vec3 p = position; float y = mod(p.y - uT * (.55 + k * .5), 5.);
        p.x += sin(uT * (.7 + k) + k * 40.) * .22; p.z += cos(uT * (.6 + k * .7) + k * 70.) * .22; p.y = y;
        vA = smoothstep(0., .25, y) * smoothstep(5., 3.6, y); vec4 v = modelViewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * v; gl_PointSize = min(14., uH * (.024 + k * .022) / -v.z); }`,
      fragmentShader: 'uniform sampler2D uMap; varying float vA; void main(){ gl_FragColor = vec4(1., 1., 1., texture2D(uMap, gl_PointCoord).a * vA * .95); }',
    })); fall.frustumCulled = false; root.add(fall);

    // морозный туман над снегом и пар изо рта
    const cloud = (color, opacity) => { const s = new T.Sprite(new T.SpriteMaterial({ map: dot, color, transparent: true, depthWrite: false, opacity })); return s; };
    const mist = Array.from({ length: 5 }, (_, i) => { const s = cloud('#d6ecfb', .1), a = i * 2.4, d = r * (.2 + .7 * (i % 4) / 3); s.scale.set(2.2, .7, 1); root.add(s); return { s, a, d }; });
    const breath = makeBreath(T, scene, dot);

    return {
      has: (px, py, pz) => py > -.5 && py < 5 && hypot(px - x, pz - z) < r,
      // hero: где рот и куда он смотрит. null — героя в зоне нет
      update(dt, time, mouth) {
        fall.material.uniforms.uT.value = time; fall.material.uniforms.uH.value = innerHeight;
        mist.forEach((m, i) => { const a = m.a + time * .07 * (i % 2 ? 1 : -1); m.s.position.set(cos(a) * m.d, .3 + .08 * sin(time * .5 + i), sin(a) * m.d); m.s.material.opacity = .09 + .04 * sin(time * .6 + i * 2); });
        breath(dt, mouth);
      },
    };
  };

  /* ================= градусник ================= */
  // warm — сколько тепла (1 — полно, 0 — пусто), ice — сколько льда (0 — нет, 1 — весь замёрз)
  window.makeThermometer = () => {
    const box = document.querySelector('#thermo'), canvas = box.querySelector('canvas'), label = box.querySelector('b'), frost = document.querySelector('#frost');
    const W = 190, H = 430, K = 2; canvas.width = W * K; canvas.height = H * K; const g = canvas.getContext('2d');
    const CX = 95, TOP = 34, BULB = 352, TUBE = 19, BIG = 41, FULL = 48, EMPTY = BULB + BIG - 6; // FULL и EMPTY — высота столбика, когда он полный и пустой
    const rnd = dice(4242), at = part => mix(EMPTY, FULL, part);
    // форма стекла: трубка и шарик внизу. pad — насколько меньше или больше
    const glass = pad => { const w = TUBE - pad, b = BIG - pad, a = Math.asin(w / b); g.beginPath(); g.arc(CX, TOP + TUBE, w, PI, 0); g.arc(CX, BULB, b, -PI / 2 + a, 1.5 * PI - a); g.closePath(); };

    // всё это придумываем один раз, а потом только показываем нужную часть
    const cracks = Array.from({ length: 46 }, (_, i) => { const y = mix(EMPTY, FULL, i / 46 + rnd() * .02), a = rnd() * PI, l = 12 + rnd() * 26, w = 5 + rnd() * 9; return { y, x: CX + (rnd() - .5) * 46, a, l, w, c: rnd() }; });
    const teeth = Array.from({ length: 13 }, (_, i) => ({ x: CX - 45 + i * 7.5, h: 7 + rnd() * 17, s: rnd() * 6 }));
    const ferns = Array.from({ length: 30 }, (_, i) => { const q = i / 30, y = at(q), s = i % 2 ? 1 : -1, inBulb = y > BULB - BIG + 6, half = inBulb ? Math.sqrt(max(0, BIG * BIG - (y - BULB) ** 2)) : TUBE; return { q, x: CX + s * (half + 1), y, a: (s > 0 ? 0 : PI) + (rnd() - .5) * 1.1, l: 13 + rnd() * 17 }; });
    const icicles = Array.from({ length: 6 }, (_, i) => ({ x: CX - 25 + i * 10, l: 12 + rnd() * 20, q: rnd() * .5 }));
    const stars = Array.from({ length: 12 }, () => ({ x: CX + (rnd() - .5) * 60, q: rnd(), s: rnd() * 9 }));
    const bubbles = Array.from({ length: 9 }, () => ({ x: (rnd() - .5) * 22, s: rnd(), v: .1 + rnd() * .16, r: 1.4 + rnd() * 2.2 }));
    const bits = []; // осколки, которые разлетаются, когда лёд дошёл до верха

    // лёд по краям экрана: рисуем один раз, потом меняем только прозрачность
    {
      const w = frost.width = 1280, h = frost.height = 720, f = frost.getContext('2d'), v = f.createRadialGradient(w / 2, h / 2, h * .42, w / 2, h / 2, w * .62);
      v.addColorStop(0, 'rgba(190,228,250,0)'); v.addColorStop(.55, 'rgba(190,228,250,.28)'); v.addColorStop(1, 'rgba(232,247,255,.88)'); f.fillStyle = v; f.fillRect(0, 0, w, h); f.lineCap = 'round';
      for (let i = 0; i < 230; i++) {
        const side = i % 4, q = rnd(), corner = abs(q - .5) * 2, [px, py, a] = side === 0 ? [q * w, 0, PI / 2] : side === 1 ? [q * w, h, -PI / 2] : side === 2 ? [0, q * h, 0] : [w, q * h, PI];
        f.strokeStyle = `rgba(255,255,255,${.3 + rnd() * .5})`; f.lineWidth = .8 + rnd() * 1.6; fern(f, px, py, a + (rnd() - .5) * 1.3, 36 + rnd() * 62 + corner ** 3 * 90, 12, .72);
      }
    }

    let shown = 0, W1 = 1, I1 = 0, was = 0, shake = 0, time = 0, text = '', pause = 1;
    function star(x, y, size, alpha) { g.globalAlpha = alpha; g.fillStyle = '#fff'; g.beginPath(); for (let i = 0; i < 8; i++) { const a = i / 8 * 2 * PI, q = i % 2 ? size * .22 : size; g.lineTo(x + cos(a) * q, y + sin(a) * q); } g.fill(); g.globalAlpha = 1; }

    return {
      // on — показывать ли градусник, cozy — герою всегда тепло, heat — 1: греется у костра, 2: горит, name — кому тепло
      update(dt, { on, warm, ice, cozy, heat, name }) {
        time += dt; shown = clamp(shown + (on ? dt * 4 : -dt * 1.6));
        const pull = 1 - Math.exp(-9 * dt); W1 += (warm - W1) * pull; I1 += (ice - I1) * pull; if (ice === 1 && I1 > .985) I1 = 1; if (ice === 0 && I1 < .004) I1 = 0;
        frost.style.opacity = (I1 * .9 + (I1 === 1 ? .1 * sin(time * 5) : 0)).toFixed(3); frost.style.transform = `scale(${(1.3 - .3 * I1).toFixed(3)})`;
        box.style.opacity = shown; box.style.transform = `translate(${(shown - 1) * 60}px,-50%)`; box.style.visibility = shown ? 'visible' : 'hidden';
        if (!shown) { was = 0; bits.length = 0; return; }
        if (I1 === 1 && was < 1) { shake = 1; for (let i = 0; i < 26; i++) { const a = rnd() * 2 * PI, v = 60 + rnd() * 150; bits.push({ x: CX, y: mix(TOP + 10, BULB, rnd()), vx: cos(a) * v, vy: sin(a) * v - 60, a: rnd() * 6, s: 3 + rnd() * 6, t: 0 }); } }
        was = I1; shake = max(0, shake - dt * 1.8);
        const words = heat === 2 ? 'Горячо!' : cozy ? name + ' тепло' : heat && (ice > 0 || warm < .99) ? 'Греется…' : ice === 1 ? 'Обморожение!' : ice > 0 ? 'Замерзает…' : warm < .35 ? 'Очень холодно' : warm < .8 ? 'Холодно' : 'Тепло';
        if (words !== text) { label.textContent = text = words; box.dataset.now = cozy || heat || (warm >= .8 && !ice) ? 'warm' : ice === 1 ? 'ice' : 'cold'; }

        pause += dt; if (pause < 1 / 32) return; dt = pause; pause = 0; // рисуем градусник 30 раз в секунду: глазу хватает, а компьютеру легче
        g.setTransform(K, 0, 0, K, 0, 0); g.clearRect(0, 0, W, H);
        const tremble = shake * 5 + (I1 === 1 ? .7 : I1 * .35); g.translate(sin(time * 71) * tremble, cos(time * 57) * tremble * .5);
        // тёплое или ледяное сияние вокруг
        { const cold = max(I1, 1 - W1), q = g.createRadialGradient(CX, BULB, 20, CX, BULB, 92), pulse = .75 + .25 * sin(time * (cozy ? 2 : 4)); q.addColorStop(0, `rgba(${mix(255, 120, cold) | 0},${mix(120, 205, cold) | 0},${mix(60, 255, cold) | 0},${.5 * pulse * max(W1, I1)})`); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(0, BULB - 95, W, 175); }
        // стекло
        glass(-5); g.fillStyle = '#0d1a26d0'; g.fill(); g.lineWidth = 3; g.strokeStyle = I1 > 0 ? '#e6f7ff' : '#dbe6ee'; g.stroke();
        // деления
        g.lineCap = 'round'; for (let i = 0; i <= 10; i++) { const y = mix(BULB - BIG - 6, FULL, i / 10), long = i % 5 === 0; g.lineWidth = long ? 3 : 2; g.strokeStyle = '#ffffffcc'; g.beginPath(); g.moveTo(CX + TUBE + 11, y); g.lineTo(CX + TUBE + (long ? 25 : 18), y); g.stroke(); }

        g.save(); glass(3); g.clip(); g.fillStyle = '#142635'; g.fillRect(0, 0, W, H);
        // столбик тепла: чем меньше тепла, тем он бледнее. Верх качается, как вода
        if (W1 > .003) {
          const y = at(W1), hot = clamp(W1 * 1.25), q = g.createLinearGradient(CX - 40, 0, CX + 40, 0), c = (a, b) => `rgb(${a.map((v, i) => mix(b[i], v, hot) | 0)})`;
          q.addColorStop(0, c([190, 24, 18], [70, 88, 160])); q.addColorStop(.42, c([255, 104, 54], [150, 176, 235])); q.addColorStop(1, c([214, 34, 22], [82, 104, 180])); g.fillStyle = q;
          g.beginPath(); g.moveTo(0, H); for (let px = 40; px <= 150; px += 5) g.lineTo(px, y + sin(px * .16 + time * 5) * 2.4 + sin(px * .09 - time * 3.3) * 1.6); g.lineTo(W, H); g.closePath(); g.fill();
          g.fillStyle = '#ffffff70'; for (const b of bubbles) { const k = (time * b.v + b.s) % 1, by = mix(EMPTY, FULL, k); if (by > y + 6) { g.beginPath(); g.arc(CX + b.x * (by > BULB - 30 ? 1.7 : .9) + sin(time * 3 + b.s * 9) * 2, by, b.r, 0, 7); g.fill(); } }
        }
        // лёд растёт снизу вверх: зубцы, трещинки и блеск
        if (I1 > 0) {
          const y = at(I1), q = g.createLinearGradient(0, y - 15, 0, EMPTY); q.addColorStop(0, '#f4fcff'); q.addColorStop(.12, '#b9e8ff'); q.addColorStop(.55, '#6cc0f2'); q.addColorStop(1, '#2f7fd0'); g.fillStyle = q;
          const grow = I1 < 1 ? 1 : 0; g.beginPath(); g.moveTo(0, H); g.lineTo(CX - 50, y);
          for (const s of teeth) { g.lineTo(s.x, y); g.lineTo(s.x + 3.4, y - s.h * (.65 + .35 * sin(time * 6 + s.s)) * grow - 40 * (1 - grow)); } g.lineTo(CX + 52, y); g.lineTo(W, H); g.closePath(); g.fill();
          for (const s of cracks) if (s.y > y + 4) { const k = clamp((s.y - y) / 26); g.globalAlpha = k * (.22 + .3 * s.c); g.fillStyle = s.c > .45 ? '#ffffff' : '#1c63b4'; g.save(); g.translate(s.x, s.y); g.rotate(s.a); g.beginPath(); g.moveTo(-s.l / 2 * k, 0); g.lineTo(0, -s.w / 2); g.lineTo(s.l / 2 * k, 0); g.lineTo(0, s.w / 3); g.fill(); g.restore(); }
          g.globalAlpha = 1; if (grow) { const l = g.createLinearGradient(0, y - 26, 0, y + 16); l.addColorStop(0, '#ffffff00'); l.addColorStop(.6, '#ffffffb0'); l.addColorStop(1, '#ffffff00'); g.fillStyle = l; g.fillRect(0, y - 26, W, 42); }
        }
        g.restore();
        // иней снаружи: веточки вырастают там, куда уже дошёл лёд
        if (I1 > 0) {
          g.lineCap = 'round'; g.strokeStyle = '#eefaff';
          for (const f of ferns) { const k = ss(f.q, f.q + .16, I1 * 1.16); if (k > 0) { g.lineWidth = 1.7; g.globalAlpha = .55 + .45 * k; fern(g, f.x, f.y, f.a, f.l * k, 5); } }
          g.globalAlpha = 1;
          for (const s of icicles) { const k = ss(.35 + s.q, .75 + s.q * .5, I1), y = BULB + Math.sqrt(max(0, (BIG + 5) ** 2 - (s.x - CX) ** 2)) - 3; if (k > 0) { const q = g.createLinearGradient(0, y, 0, y + s.l * k); q.addColorStop(0, '#f2fbff'); q.addColorStop(1, '#7ccbf5'); g.fillStyle = q; g.beginPath(); g.moveTo(s.x - 4.5, y); g.lineTo(s.x + 4.5, y); g.lineTo(s.x + .5, y + s.l * k); g.fill(); } }
          for (const s of stars) { const y = at(s.q); if (s.q < I1) star(s.x, y, 9 * max(0, sin(time * 2.6 + s.s)) ** 6, .95); }
        }
        // блик на стекле
        g.strokeStyle = '#ffffff8c'; g.lineWidth = 5; g.lineCap = 'round'; g.beginPath(); g.moveTo(CX - 9, FULL + 8); g.lineTo(CX - 9, BULB - BIG - 14); g.stroke(); g.beginPath(); g.arc(CX, BULB, BIG - 13, PI * 1.02, PI * 1.32); g.stroke();
        for (let i = bits.length; i--;) { const b = bits[i]; b.t += dt * 1.3; if (b.t > 1) { bits.splice(i, 1); continue; } b.vy += 260 * dt; b.x += b.vx * dt; b.y += b.vy * dt; g.save(); g.globalAlpha = 1 - b.t; g.translate(b.x, b.y); g.rotate(b.a + b.t * 7); g.fillStyle = '#d9f3ff'; g.beginPath(); g.moveTo(0, -b.s); g.lineTo(b.s * .6, b.s * .5); g.lineTo(-b.s * .7, b.s * .4); g.fill(); g.restore(); }
      },
    };
  };
}
