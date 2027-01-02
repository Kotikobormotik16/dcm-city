// Утро: туман над водой и лучи солнца между деревьями.
// И то и другое — плоские полупрозрачные картинки, которые всегда повёрнуты к камере (билборды). Так игра не тормозит.
window.makeMist = (T, scene, { trees, ground, sky, SIZE, HALF }) => {
  const { sin, cos, min, max, hypot, floor } = Math, ss = (a, b, x) => { x = min(1, max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
  /* числа, которые можно менять */
  const DAWN = [4.8, 5.8, 7.6, 9.2];     // во сколько туман появляется, густеет, редеет и пропадает
  const RAYS = [6.2, 6.9, 8.6, 9.8];     // то же самое для лучей утром
  const EVE = [17.6, 18.6, 19.6, 20.2];  // и вечером, перед закатом
  const PUFFS = 220, BEAMS = 70;         // сколько клочьев тумана и сколько лучей рисуем сразу
  const THICK = .95, BRIGHT = .12;         // густота тумана и яркость лучей
  const during = ([a, b, c, d], h) => ss(a, b, h) * ss(d, c, h), rnd = (x, z) => { const q = sin(x * 127.1 + z * 311.7) * 43758.5453; return q - floor(q); };

  const U = { uT: { value: 0 }, uK: { value: 0 }, uR: { value: 0 }, uSun: { value: new T.Vector3(0, 1, 0) }, uTint: { value: new T.Color() }, uGlow: { value: new T.Color() } };
  const cards = (count, vertexShader, fragmentShader, blending) => {
    const g = new T.InstancedBufferGeometry().copy(new T.PlaneGeometry(1, 1)), at = new T.InstancedBufferAttribute(new Float32Array(count * 4), 4), size = new T.InstancedBufferAttribute(new Float32Array(count * 4), 4); g.setAttribute('at', at); g.setAttribute('size', size); g.instanceCount = 0;
    const m = new T.Mesh(g, new T.ShaderMaterial({ uniforms: U, vertexShader, fragmentShader, transparent: true, depthWrite: false, side: T.DoubleSide, blending })); m.frustumCulled = false; m.visible = false; m.renderOrder = 5; scene.add(m);
    return { m, put(list) { list.forEach(([a, b], i) => { at.array.set(a, i * 4); size.array.set(b, i * 4); }); g.instanceCount = list.length; at.needsUpdate = size.needsUpdate = true; } };
  };
  const NOISE = 'float h(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); } float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3. - 2.*f); return mix(mix(h(i), h(i + vec2(1,0)), f.x), mix(h(i + vec2(0,1)), h(i + vec2(1,1)), f.x), f.y); }';

  // клочья тумана: at — место и случайное число, size — ширина, высота и густота на краю
  const puffs = cards(PUFFS, `attribute vec4 at, size; uniform float uT; varying vec2 vP; varying float vA, vS; varying vec3 vV;
    void main(){ vec3 c = at.xyz; c.x += sin(uT * .05 + at.w * 40.) * 3.; c.z += cos(uT * .04 + at.w * 70.) * 3.;
      vec3 v = c - cameraPosition; float d = length(v.xz); vec3 r = vec3(-v.z, 0., v.x) / max(d, .01); vec3 w = c + r * position.x * size.x + vec3(0., (position.y + .5) * size.y, 0.);
      vP = uv; vS = at.w; vV = w - cameraPosition; vA = size.z * smoothstep(5., 20., d) * smoothstep(165., 110., d); gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.); }`,
  `varying vec2 vP; varying float vA, vS; varying vec3 vV; uniform float uT, uK; uniform vec3 uSun, uTint, uGlow; ${NOISE}
    void main(){ vec2 q = vP * vec2(5., 1.6) + vec2(vS * 50. + uT * .045, vS * 9.); float f = n(q) * .6 + n(q * 2.3 + 4.) * .4;
      float side = smoothstep(0., .35, vP.x) * smoothstep(1., .65, vP.x), up = smoothstep(0., .16, vP.y) * smoothstep(1., .2, vP.y + (f - .5) * .5);
      float a = side * up * smoothstep(.12, .75, f) * vA * uK; if (a < .004) discard;
      float s = pow(max(dot(normalize(vV), uSun), 0.), 6.); gl_FragColor = vec4(uTint + uGlow * s * .5, a);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`, T.NormalBlending);
  // лучи: at — где луч касается земли, size — ширина, длина и яркость. Полоска вытянута туда, где солнце
  const beams = cards(BEAMS, `attribute vec4 at, size; uniform vec3 uSun; varying vec2 vP; varying float vA, vS; varying vec3 vV;
    void main(){ vec3 c = at.xyz + uSun * (position.y + .5) * size.y, v = c - cameraPosition, r = normalize(cross(uSun, v) + 1e-5); vec3 w = c + r * position.x * size.x * (1. - .35 * uv.y);
      vP = uv; vS = at.w; vV = v; vA = size.z * smoothstep(1.5, 6., length(v)) * smoothstep(62., 42., length(v)); gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.); }`,
  `varying vec2 vP; varying float vA, vS; varying vec3 vV; uniform float uT, uR; uniform vec3 uSun, uGlow; ${NOISE}
    void main(){ float x = abs(vP.x - .5) * 2., a = pow(1. - x, 1.6) * smoothstep(0., .12, vP.y) * smoothstep(1., .25, vP.y); a *= .6 + .6 * n(vec2(vP.y * 5. - uT * .07, vS * 60.)); // пылинки плывут в луче
      a *= .22 + 1.1 * pow(max(dot(normalize(vV), uSun), 0.), 2.5); gl_FragColor = vec4(uGlow * a * vA * uR, 1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`, T.AdditiveBlending);

  // где туман может лежать: вода у берега и пруд, через каждые 8 метров
  const wet = []; for (let x = -HALF + 5; x < HALF; x += 8) for (let z = -HALF + 5; z < HALF; z += 8) { const X = x + rnd(x, z) * 7, Z = z + rnd(z, x) * 7, y = ground(X, Z); if (y < -.2 && y > -7) wet.push([[X, .02, Z, rnd(X, Z)], [20 + rnd(Z, X) * 14, 3.5 + rnd(X, z) * 4, .55 + rnd(x, Z) * .45, 0]]); }
  // лучи бывают только там, где рядом растёт несколько деревьев
  const gaps = []; for (const [x, y, z, s] of trees) { const near = trees.filter(t => t[0] !== x && hypot(t[0] - x, t[2] - z) < 13).length; if (near < 2) continue; for (let i = 0; i < 2; i++) { const a = rnd(x + i, z) * 6.28, r = 1.4 + rnd(z, x + i) * 3, X = x + sin(a) * r, Z = z + cos(a) * r; gaps.push([[X, ground(X, Z) - .1, Z, rnd(X, Z)], [.5 + rnd(Z, X) * 1.1, 1, .5 + rnd(X, z) * .5, 0], s]); } }
  const nearest = (list, far, count, at) => { const out = []; for (const q of list) { const d = hypot(q[0][0] - at.x, q[0][2] - at.z); if (d < far) out.push([d, q]); } return out.sort((a, b) => a[0] - b[0]).slice(0, count).map(q => q[1]); };
  let wait = 0;
  return {
    U, wet, gaps, puffs: puffs.m, beams: beams.m, hide() { puffs.m.visible = beams.m.visible = false; },
    // open — насколько кот под открытым небом, eye — где камера, weather — погода
    update(dt, time, eye, open, weather) {
      const h = sky.state.hour, clear = max(0, 1 - weather.gray * 1.4) * open, S = U.uSun.value; U.uT.value = time; U.uK.value = during(DAWN, h) * THICK * clear; S.copy(window.LIGHT(T).key.value); U.uR.value = (during(RAYS, h) + during(EVE, h) * .8) * BRIGHT * clear;
      U.uTint.value.copy(scene.fog.color).lerp(U.uGlow.value.setRGB(.9, .93, 1), .45 * (1 - sky.state.night)); U.uGlow.value.setRGB(1, .72, .42); puffs.m.visible = U.uK.value > .004; beams.m.visible = U.uR.value > .004;
      if ((wait -= dt) > 0 || !(puffs.m.visible || beams.m.visible)) return; wait = .5; // два раза в секунду выбираем ближайшие
      if (puffs.m.visible) puffs.put(nearest(wet, 165, PUFFS, eye).reverse()); // сначала рисуем дальние
      if (beams.m.visible) { const long = min(20, 5 / max(.2, S.y)); beams.put(nearest(gaps, 62, BEAMS, eye).map(([a, b]) => [a, [b[0], long, b[2], 0]])); }
    },
  };
};
