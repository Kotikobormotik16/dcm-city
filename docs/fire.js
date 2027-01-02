// Огонь: костёр и пламя на горящем герое.
// Правила (где греет, какой урон, как потушить) лежат в main.js, а здесь только то, что видно.
{
  const { sin, cos, min, max, PI } = Math;
  const R = (a, b) => a + (b - a) * Math.random();

  // Язык пламени — это плоский листок, который всегда повёрнут к камере. Форму огня рисует видеокарта по формуле.
  // list — языки: x, y, z — где растёт, w и h — ширина и высота, late — насколько позже других загорается (0…1)
  window.makeFlames = (T, list) => {
    const P = [], C = [], S = [], I = [];
    list.forEach(({ x, y, z, w, h, late = 0 }, i) => {
      for (const [u, v] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { P.push(u, v, 0); C.push(x, y, z); S.push(w, h, i * 3.7 + 1, late); }
      const b = i * 4; I.push(b, b + 1, b + 2, b + 2, b + 1, b + 3);
    });
    const g = new T.BufferGeometry(); g.setIndex(I);
    for (const [n, a, k] of [['position', P, 3], ['at', C, 3], ['form', S, 4]]) g.setAttribute(n, new T.Float32BufferAttribute(a, k));
    const m = new T.Mesh(g, new T.ShaderMaterial({
      transparent: true, depthWrite: false, side: T.DoubleSide, uniforms: { uT: { value: 0 }, uA: { value: 1 }, uLean: { value: new T.Vector3() } },
      // uA — сила огня: 0 — погас, 1 — горит вовсю. uLean — куда ветер сдувает верхушки
      vertexShader: `attribute vec3 at; attribute vec4 form; uniform float uA; uniform vec3 uLean; varying vec2 vU; varying float vS, vA;
        void main(){ vU = position.xy; vS = form.z; vA = smoothstep(form.w * .6, form.w * .6 + .4, uA);
          vec3 side = normalize(vec3(viewMatrix[0][0], 0., viewMatrix[2][0])); vec4 w = modelMatrix * vec4(at, 1.);
          w.xyz += side * (position.x - .5) * form.x * (.45 + .55 * vA) + vec3(0., 1., 0.) * position.y * form.y * vA + uLean * position.y * position.y * form.y;
          gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader: `uniform float uT; varying vec2 vU; varying float vS, vA;
        float h(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
        float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3. - 2.*f); return mix(mix(h(i), h(i + vec2(1,0)), f.x), mix(h(i + vec2(0,1)), h(i + vec2(1,1)), f.x), f.y); }
        float fbm(vec2 p){ return n(p) * .55 + n(p * 2.1 + 3.) * .3 + n(p * 4.3 + 9.) * .15; }
        void main(){ float y = vU.y, x = vU.x * 2. - 1.; vec2 q = vec2(x * 1.3 + vS * 17., y * 2.1 - uT * 1.75);
          x += (fbm(q) - .5) * 1.5 * y; // чем выше, тем сильнее пламя качается
          float wide = .78 * pow(1. - y, .8) * smoothstep(-.08, .2, y), d = wide - abs(x) + (fbm(q * 1.9 + 5.) - .56) * 1.05 * y;
          float a = smoothstep(.0, .13, d) * smoothstep(0., .1, vA); if (a < .01) discard;
          float heat = clamp(d * 1.5 + (1. - y) * .28, 0., 1.);
          vec3 c = mix(vec3(.80,.10,.01), vec3(1.,.42,.03), smoothstep(.12, .42, heat)); c = mix(c, vec3(1.,.80,.20), smoothstep(.40, .72, heat)); c = mix(c, vec3(1.,.97,.78), smoothstep(.76, 1., heat));
          gl_FragColor = vec4(c, a * (.72 + .28 * smoothstep(.1, .5, heat))); }`,
    }));
    m.frustumCulled = false; m.renderOrder = 3; return m;
  };

  // Искры: видеокарта сама поднимает их вверх. box — на каком расстоянии от середины они рождаются, high — как высоко летят
  window.makeSparks = (T, count, box, high) => {
    const P = [], K = [];
    for (let i = 0; i < count; i++) { P.push(R(-1, 1) * box[0], R(0, box[1]), R(-1, 1) * box[2]); K.push(Math.random(), Math.random()); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('k', new T.Float32BufferAttribute(K, 2));
    const m = new T.Points(g, new T.ShaderMaterial({
      transparent: true, depthWrite: false, uniforms: { uT: { value: 0 }, uA: { value: 1 }, uH: { value: 700 } },
      vertexShader: `attribute vec2 k; uniform float uT, uA, uH; varying float vL; void main(){ float t = fract(uT * (.35 + k.x * .4) + k.y); vL = (1. - t) * uA;
        vec4 w = modelMatrix * vec4(position, 1.); w.y += t * ${high.toFixed(2)}; w.x += sin(t * 9. + k.x * 40.) * .12 * t; w.z += cos(t * 8. + k.y * 40.) * .12 * t;
        vec4 v = viewMatrix * w; gl_Position = projectionMatrix * v; gl_PointSize = uH * (.010 + .012 * k.x) * vL / -v.z; }`,
      fragmentShader: 'varying float vL; void main(){ float d = length(gl_PointCoord - .5) * 2.; if (d > 1. || vL < .02) discard; gl_FragColor = vec4(mix(vec3(1.,.35,.03), vec3(1.,.9,.45), vL * (1. - d)), min(1., vL * 2.) * (1. - d * d)); }',
    }));
    m.frustumCulled = false; m.renderOrder = 4; return m;
  };

  /* ================= костёр ================= */
  // r — до какого места он греет: это видно по тёплому свету на полу
  window.makeCampfire = (T, scene, { x, y = 0, z, r, land }) => { // land(x, z) — высота земли: по ней стелется тёплый свет
    const root = new T.Group(); root.position.set(x, y, z); scene.add(root);
    const picture = draw => { const c = document.createElement('canvas'); c.width = c.height = 256; draw(c.getContext('2d')); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t; };
    const round = stops => picture(g => { const q = g.createRadialGradient(128, 128, 0, 128, 128, 127); for (const [p, c] of stops) q.addColorStop(p, c); g.fillStyle = q; g.fillRect(0, 0, 256, 256); });
    const disc = (map, size, y, order) => { const m = new T.Mesh(new T.CircleGeometry(size, 48), new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false })); m.rotation.x = -PI / 2; m.position.y = y; m.renderOrder = order; root.add(m); return m; };
    disc(round([[0, 'rgba(14,10,8,.95)'], [.55, 'rgba(24,17,12,.85)'], [1, 'rgba(40,28,20,0)']]), .62, .016, 1); // зола
    const light = disc(round([[0, 'rgba(255,150,40,.75)'], [.35, 'rgba(255,140,40,.42)'], [.86, 'rgba(255,150,60,.16)'], [.93, 'rgba(255,170,80,.2)'], [1, 'rgba(255,170,80,0)']]), r, land ? 0 : .02, 2);
    // свет лежит прямо на земле, со всеми её кочками. Раньше он висел чуть выше, и лапы кота тонули в нём
    if (land) { const g = new T.PlaneGeometry(r * 2, r * 2, 24, 24), P = g.attributes.position; for (let i = 0; i < P.count; i++) P.setZ(i, land(x + P.getX(i), z - P.getY(i)) - y + .008); light.material.polygonOffset = true; light.material.polygonOffsetFactor = light.material.polygonOffsetUnits = -2; light.geometry.dispose(); light.geometry = g; }

    // камни по кругу и поленья шалашиком
    const stone = new T.MeshLambertMaterial({ color: '#6d6a66', flatShading: true }), bark = new T.MeshLambertMaterial({ color: '#4a2f1c' }), cut = new T.MeshLambertMaterial({ color: '#c08a4e' }), rock = new T.DodecahedronGeometry(.1);
    for (let i = 0; i < 11; i++) { const a = i / 11 * 2 * PI, m = new T.Mesh(rock, stone); m.position.set(cos(a) * .5, .045, sin(a) * .5); m.rotation.set(i, i * 2, i * 3); m.scale.set(R(.9, 1.25), R(.65, .9), R(.9, 1.25)); m.castShadow = true; root.add(m); }
    const log = new T.CylinderGeometry(.05, .058, .62, 9);
    for (let i = 0; i < 5; i++) { const a = i / 5 * 2 * PI + .3, m = new T.Mesh(log, [bark, cut, cut]); m.position.set(cos(a) * .15, .17, sin(a) * .15); m.rotation.order = 'YXZ'; m.rotation.y = PI / 2 - a; m.rotation.x = -1.02; m.castShadow = true; root.add(m); }

    const flames = window.makeFlames(T, [
      { x: 0, y: .02, z: 0, w: .8, h: 1.15 }, { x: .13, y: .02, z: .08, w: .55, h: .8 }, { x: -.14, y: .02, z: .05, w: .55, h: .9 }, { x: .02, y: .02, z: -.14, w: .55, h: .75 }, { x: .04, y: .02, z: .17, w: .42, h: .5 },
    ]), sparks = window.makeSparks(T, 26, [.2, .3, .2], 1.9);
    root.add(flames, sparks);
    // дым
    const puff = round([[0, 'rgba(70,66,64,.8)'], [.5, 'rgba(80,76,74,.35)'], [1, 'rgba(90,86,84,0)']]);
    const smoke = Array.from({ length: 6 }, (_, i) => { const s = new T.Sprite(new T.SpriteMaterial({ map: puff, transparent: true, depthWrite: false })); root.add(s); return { s, t: i / 6 }; });

    let flare = 0;
    return {
      x, y, z, r, root,
      flare() { flare = 1; }, // кто-то наступил: пламя вспыхивает
      update(dt, time) {
        flare = max(0, flare - dt * 1.4); const flick = .9 + .1 * sin(time * 11) * sin(time * 7.3) + flare * .55;
        flames.material.uniforms.uT.value = sparks.material.uniforms.uT.value = time; flames.scale.setScalar(1); flames.material.uniforms.uA.value = 1;
        flames.material.uniforms.uLean.value.set(.09 * sin(time * 1.3), flare * .35, .07 * cos(time * 1.1)); sparks.material.uniforms.uH.value = innerHeight;
        light.material.opacity = min(1, .82 * flick); light.scale.setScalar(1 + .015 * sin(time * 9));
        for (const p of smoke) { p.t = (p.t + dt * .22) % 1; p.s.position.set(.15 * sin(time * .6 + p.t * 4) * p.t, .95 + p.t * 1.7, .1 * p.t); p.s.scale.setScalar(.3 + p.t * .75); p.s.material.opacity = .34 * sin(PI * p.t); }
      },
    };
  };

  /* ================= пламя на герое ================= */
  // Огонь поднимается от лап к спине и ушам: у каждого язычка своё опоздание late
  // spots — где растут язычки, если это не кот. own — горит сам игрок: тогда краснеют края экрана
  window.makeBurning = (T, parent, { spots, own = true } = {}) => {
    const list = (spots || [
      [.1, .02, .24, .2, .34, 0], [-.1, .02, .24, .2, .34, .05], [.1, .02, -.28, .22, .36, .02], [-.1, .02, -.28, .22, .36, .08],
      [.13, .3, .05, .28, .42, .3], [-.13, .3, -.08, .28, .42, .34], [0, .52, .16, .34, .5, .5], [0, .55, -.05, .38, .6, .56], [0, .52, -.26, .36, .56, .62],
      [.15, .42, .22, .26, .4, .4], [-.15, .42, .2, .26, .4, .44], [.15, .4, -.24, .28, .42, .36], [-.15, .4, -.26, .28, .42, .42], [.1, .3, .38, .2, .3, .5],
      [.05, .84, .5, .24, .36, .8], [-.06, .84, .42, .24, .4, .85], [0, .6, -.5, .22, .4, .74], [-.05, .85, -.62, .2, .42, .9],
    ]).map(([x, y, z, w, h, late]) => ({ x, y, z, w, h, late }));
    const flames = window.makeFlames(T, list), sparks = window.makeSparks(T, 34, [.2, .7, .5], 1.1), glow = own && document.querySelector('#fire'); parent.add(flames, sparks);
    let power = 0;
    return {
      get power() { return power; },
      // burn — сколько ещё гореть (1 — только загорелся, 0 — не горит), vx и vz — скорость героя: на бегу пламя сдувает назад
      update(dt, time, burn, vx, vz) {
        const want = burn > 0 ? .55 + .45 * burn : 0; power += (want - power) * (1 - Math.exp(-(want > power ? 3.2 : 9) * dt)); if (power < .01) power = 0;
        flames.visible = sparks.visible = power > 0; if (glow) glow.style.opacity = (power * (.72 + .16 * sin(time * 13) * sin(time * 8.1) + .12 * sin(time * 23))).toFixed(3);
        if (!power) return;
        flames.material.uniforms.uT.value = time * 1.25; sparks.material.uniforms.uT.value = time * 1.5; sparks.material.uniforms.uH.value = innerHeight;
        flames.material.uniforms.uA.value = power; sparks.material.uniforms.uA.value = power; flames.material.uniforms.uLean.value.set(-vx * .17, 0, -vz * .17);
      },
    };
  };
}
