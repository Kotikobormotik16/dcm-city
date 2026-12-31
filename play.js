// Вещи, которые отвечают коту: фонтан с настоящей водой, брызги и мячи, которые можно катать.

/* ---------- брызги: капли взлетают, падают и исчезают ---------- */
window.makeDrops = (T, scene, count = 170) => {
  const P = new Float32Array(count * 3).fill(-99), S = new Float32Array(count), list = Array.from({ length: count }, () => ({ life: 0, v: [0, 0, 0], low: 0 })); let next = 0, busy = false;
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('size', new T.BufferAttribute(S, 1));
  const L = window.LIGHT(T), m = new T.Points(g, new T.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { uH: { value: 700 }, uAll: L.all },
    vertexShader: 'attribute float size; uniform float uH; void main(){ vec4 v = modelViewMatrix * vec4(position, 1.); gl_Position = projectionMatrix * v; gl_PointSize = uH * size / max(.2, -v.z); }',
    fragmentShader: 'uniform vec3 uAll; void main(){ float d = length(gl_PointCoord - .5) * 2.; if (d > 1.) discard; gl_FragColor = vec4(mix(vec3(.55, .72, .80), vec3(1.), smoothstep(.7, .1, length(gl_PointCoord - vec2(.38, .34)) * 2.)) * (.25 + .75 * uAll), (1. - d * d) * .8); }',
  })); m.frustumCulled = false; m.renderOrder = 4; scene.add(m);
  return {
    // n капель из точки, power — как сильно они разлетаются, low — на какой высоте вода или пол
    burst(x, y, z, n, power, low = y - .05, wide = .15) { for (let i = 0; i < n; i++) { const k = next++ % count, q = list[k], a = Math.random() * 6.283, r = Math.random(); q.life = 1.4; q.low = low; q.v = [Math.cos(a) * r * power * .55, power * (.45 + Math.random() * .75), Math.sin(a) * r * power * .55]; P[k * 3] = x + Math.cos(a) * wide * r; P[k * 3 + 1] = y; P[k * 3 + 2] = z + Math.sin(a) * wide * r; S[k] = .012 + Math.random() * .022; } busy = true; },
    update(dt) { if (!busy) return; busy = false; m.material.uniforms.uH.value = innerHeight; list.forEach((q, i) => { if (q.life <= 0) return; busy = true; q.life -= dt; q.v[1] -= 9.8 * dt; for (let k = 0; k < 3; k++) P[i * 3 + k] += q.v[k] * dt; if (q.life <= 0 || q.v[1] < 0 && P[i * 3 + 1] < q.low) { q.life = 0; P[i * 3 + 1] = -99; } }); g.attributes.position.needsUpdate = g.attributes.size.needsUpdate = true; },
  };
};

/* ---------- фонтан ---------- */
// Поверхность воды — сетка 64 на 64. Каждая точка тянется к соседям, как пружинка: толкнёшь одну — побегут круги.
window.makeFountain = (T, scene, { x: X, y: Y, z: Z }, drops) => {
  const { sin, cos, hypot, floor, random, min, max } = Math, L = window.LIGHT(T), N = 64, R = 2.72, WIDE = 5.6, LEVEL = Y + .6; // LEVEL — высота воды
  let now = new Float32Array(N * N), old = new Float32Array(N * N); const wet = new Uint8Array(N * N), at = i => ((i + .5) / N - .5) * WIDE, pix = new Uint8Array(N * N * 4).fill(128);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const r = hypot(at(i), at(j)); wet[j * N + i] = r < R && r > .3 && i && j && i < N - 1 && j < N - 1 ? 1 : 0; }
  const tex = new T.DataTexture(pix, N, N, T.RGBAFormat); tex.magFilter = tex.minFilter = T.LinearFilter; tex.needsUpdate = true;
  const U = { uW: { value: tex }, uT: { value: 0 }, uSun: L.key, uSunC: L.sun, uAll: L.all, uNight: L.night, uC: { value: new T.Vector3(X, 0, Z) }, uH: { value: 700 } };
  const noise = 'float h(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); } float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3. - 2.*f); return mix(mix(h(i), h(i + vec2(1,0)), f.x), mix(h(i + vec2(0,1)), h(i + vec2(1,1)), f.x), f.y); }';
  const head = `varying vec3 vW; uniform sampler2D uW; uniform float uT, uNight; uniform vec3 uSun, uSunC, uAll, uC; ${noise} vec2 tilt(vec2 p){ return (texture2D(uW, p / ${WIDE.toFixed(1)} + .5).xy - .5) * 2.; }`, tail = '\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n';
  const vert = 'varying vec3 vW; void main(){ vW = (modelMatrix * vec4(position, 1.)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(vW, 1.); }';
  const mesh = (g, frag, o = {}) => { const m = new T.Mesh(g, new T.ShaderMaterial({ uniforms: U, vertexShader: vert, fragmentShader: head + frag, ...o })); m.position.set(X, 0, Z); scene.add(m); return m; };
  // дно: мозаика и солнечная рябь. Вода искажает рисунок, поэтому плитки дрожат
  mesh(new T.CircleGeometry(2.7, 40).rotateX(-Math.PI / 2), `void main(){ vec2 p = vW.xz - uC.xz, k = tilt(p); vec2 q = p + k * .16, c = q / .17, i = floor(c), f = abs(fract(c) - .5); float r = length(q), v = h(i);
      vec3 col = mix(vec3(.05, .20, .24), vec3(.12, .36, .38), v); col = mix(col, vec3(.55, .52, .42), step(.5, fract(r * 1.1)) * step(.93, fract(r * 1.1 + .2)) + step(.94, v)); col *= mix(1., .55, smoothstep(.44, .5, max(f.x, f.y)));
      vec2 w = q * 2.6 + k * 1.5; float a = n(w + uT * .55) - n(w * 1.3 - uT * .45 + 7.), web = pow(1. - min(1., abs(a) * 3.2), 5.); col = col * (.35 + .65 * uAll) + web * vec3(.26, .34, .30) * (.15 + uSunC * .8); col += uNight * vec3(.02, .16, .20) * (.6 + web * 1.5) * smoothstep(3., .4, r);
      gl_FragColor = vec4(col, 1.); ${tail} }`).position.y = Y + .312;
  // поверхность: под острым углом отражает небо, сверху прозрачная
  const top = r => new T.CircleGeometry(r, 48).rotateX(-Math.PI / 2), surface = `void main(){ vec2 p = vW.xz - uC.xz, k = tilt(p) + (vec2(n(p * 5. + uT * .9), n(p * 5. - uT * .8 + 9.)) - .5) * .13; vec3 N = normalize(vec3(-k.x, 1.15, -k.y)), V = normalize(cameraPosition - vW); float fr = pow(1. - max(dot(N, V), 0.), 4.), r = length(p);
      vec3 d = reflect(-V, N); vec3 sky = mix(vec3(.62, .70, .76), vec3(.24, .40, .56), clamp(d.y * 1.3, 0., 1.)) * uAll; vec3 c = mix(vec3(.10, .30, .34) * uAll, sky, .25 + .75 * fr); float shine = pow(max(dot(d, uSun), 0.), 140.);
      float ring = smoothstep(.17, .0, abs(r - 1.2)) * smoothstep(.35, .75, n(p * 9. + vec2(uT * 2., -uT * 1.4)) + .12), foam = max(ring, smoothstep(.55, .95, length(k)) * .55) + smoothstep(2.62, 2.72, r) * .25; c = mix(c, vec3(.86, .91, .93) * (.2 + .8 * uAll), clamp(foam, 0., .85));
      gl_FragColor = vec4(c + uSunC * shine * .9, clamp(.34 + .6 * fr + foam * .5 + shine, 0., .96)); ${tail} }`, clear = { transparent: true, depthWrite: false };
  const w1 = mesh(top(R), surface, clear), w2 = mesh(top(.93), surface, clear); w1.position.y = LEVEL; w2.position.y = Y + 1.625; w1.renderOrder = w2.renderOrder = 2;
  // вода льётся через край верхней чаши
  const veil = new T.LatheGeometry([[.95, 1.665], [1.06, 1.685], [1.11, 1.6], [1.15, 1.35], [1.18, 1], [1.2, .6]].map(q => new T.Vector2(...q)), 48);
  const v = mesh(veil, `void main(){ vec2 p = vW.xz - uC.xz; float a = atan(p.x, p.y), low = clamp((${(Y + 1.7).toFixed(2)} - vW.y) / 1.1, 0., 1.); float s = n(vec2(a * 14. + sin(a * 5.) * 2., low * 2.2 - uT * 2.6)) * .6 + n(vec2(a * 37., low * 6. - uT * 5.)) * .4, al = smoothstep(.30 + low * .22, .72, s) * .75 + .07;
      gl_FragColor = vec4(mix(vec3(.42, .60, .66), vec3(.93, .97, 1.), s) * (.18 + .82 * uAll) + uNight * vec3(.02, .10, .12), al * smoothstep(1., .93, low)); ${tail} }`, { ...clear, side: T.DoubleSide }); v.position.y = Y; v.renderOrder = 3;
  // струйки сверху и брызги там, где вода падает. Путь каждой капли видеокарта считает сама
  { const g = new T.BufferGeometry(), K = [], C = 210; for (let i = 0; i < C; i++) K.push(random(), random(), random(), i < 120 ? 0 : 1); g.setAttribute('position', new T.Float32BufferAttribute(new Float32Array(C * 3), 3)); g.setAttribute('k', new T.Float32BufferAttribute(K, 4));
    const m = new T.Points(g, new T.ShaderMaterial({ ...clear, uniforms: U, vertexShader: `attribute vec4 k; uniform float uT, uH; uniform vec3 uC; void main(){ float t, a = (k.w < .5 ? floor(k.x * 8.) / 8. + (k.z - .5) * .02 : k.x) * 6.283, r, y; if (k.w < .5) { t = fract(uT * 1.35 + k.y) * .74; r = .06 + t * (.72 + .05 * k.z); y = 2.14 + 2.7 * t - 4.9 * t * t; } else { t = fract(uT * (1.6 + k.z) + k.y) * .42; r = 1.2 + (k.z - .45) * t * 1.3; y = .6 + (1.2 + k.y) * t - 4.9 * t * t; }
      vec4 v = viewMatrix * vec4(uC.x + sin(a) * r, ${Y.toFixed(3)} + y, uC.z + cos(a) * r, 1.); gl_Position = projectionMatrix * v; gl_PointSize = uH * (.016 + .014 * k.z) / max(.2, -v.z); }`,
      fragmentShader: 'uniform vec3 uAll; void main(){ float d = length(gl_PointCoord - .5) * 2.; if (d > 1.) discard; gl_FragColor = vec4(vec3(.90, .96, 1.) * (.25 + .75 * uAll), (1. - d * d) * .75); }' })); m.frustumCulled = false; m.renderOrder = 4; scene.add(m); }
  const poke = (x, z, r, k) => { const c = WIDE / N, i0 = floor((x - X + WIDE / 2 - r) / c), i1 = i0 + Math.ceil(r * 2 / c), j0 = floor((z - Z + WIDE / 2 - r) / c), j1 = j0 + Math.ceil(r * 2 / c); for (let j = max(1, j0); j <= min(N - 2, j1); j++) for (let i = max(1, i0); i <= min(N - 2, i1); i++) { const d = hypot(at(i) + X - x, at(j) + Z - z) / r; if (d < 1 && wet[j * N + i]) now[j * N + i] += k * (1 - d * d); } };
  let rest = 0;
  function step() {
    for (let q = 0; q < 2; q++) { const a = random() * 6.283; poke(X + sin(a) * 1.2, Z + cos(a) * 1.2, .13, -.05 - random() * .06); }
    for (let j = 1; j < N - 1; j++) for (let i = 1; i < N - 1; i++) { const q = j * N + i; if (!wet[q]) continue; const u = now[q], sum = (wet[q - 1] ? now[q - 1] : u) + (wet[q + 1] ? now[q + 1] : u) + (wet[q - N] ? now[q - N] : u) + (wet[q + N] ? now[q + N] : u); old[q] = (u * 2 - old[q] + (sum - 4 * u) * .22) * .984; } // от стенок волна отскакивает
    [now, old] = [old, now];
  }
  return {
    x: X, z: Z, level: LEVEL, poke,
    // на какой высоте вода в этой точке
    water: (x, z, y) => { const r = hypot(x - X, z - Z); return r < .93 && y > Y + 1.3 ? Y + 1.625 : r < R && y < Y + 1.3 ? LEVEL : -99; },
    update(dt, time, x, z) {
      U.uT.value = time % 1000; U.uH.value = innerHeight; if (hypot(x - X, z - Z) > 30) return;
      rest = min(rest + dt, .05); while (rest > 1 / 60) { rest -= 1 / 60; step(); }
      for (let j = 1; j < N - 1; j++) for (let i = 1; i < N - 1; i++) { const q = j * N + i; if (!wet[q]) continue; const u = now[q]; pix[q * 4] = min(255, max(0, 128 + ((wet[q + 1] ? now[q + 1] : u) - (wet[q - 1] ? now[q - 1] : u)) * 420)); pix[q * 4 + 1] = min(255, max(0, 128 + ((wet[q + N] ? now[q + N] : u) - (wet[q - N] ? now[q - N] : u)) * 420)); }
      tex.needsUpdate = true;
    },
  };
};

/* ---------- мячи: кот толкает их, а они катятся, прыгают и плавают ---------- */
window.makeBalls = (T, scene, list, { ground, close, water, drops, ripple }) => {
  const { hypot, max, min, abs } = Math, R = .24, skin = new T.SphereGeometry(R, 20, 14), belt = new T.TorusGeometry(R * .985, .016, 5, 28), white = new T.MeshLambertMaterial({ color: '#e6dfcb' }), axis = new T.Vector3(), turn = new T.Quaternion();
  // мяч нужного размера и цвета: belts — сколько полосок, thread — их цвет
  const make = ({ r = R, color, belts = 2, thread }) => { const m = new T.Mesh(skin, new T.MeshLambertMaterial({ color })), line = thread ? new T.MeshLambertMaterial({ color: thread }) : white; for (let i = 0; i < belts; i++) { const a = i * 1.2, b = new T.Mesh(belt, line); b.rotation.set(a, a * .6, 0); m.add(b); } m.scale.setScalar(r / R); m.castShadow = m.receiveShadow = true; return m; };
  const add = (x, y, z, look) => { const m = make(look), r = look.r || R; m.position.set(x, y + r, z); scene.add(m); const B = { m, r, home: [x, y + r, z], v: [0, 0, 0], hit: 0, wet: false }; balls.push(B); return B; };
  const balls = []; for (const [x, y, z, color] of list) add(x, y, z, { color });
  const top = (b, x, z) => { if (!b.ramp) return b.y1; const [X, a, c] = b.ramp; return a + (c - a) * min(1, max(0, X ? (x - b.x0) / (b.x1 - b.x0) : (z - b.z0) / (b.z1 - b.z0))); };
  function step(B, dt) {
    const p = B.m.position, v = B.v; let floor = ground(p.x, p.z);
    for (const b of close(p.x, p.z)) {
      const t = top(b, p.x, p.z), over = b.r ? hypot(p.x - b.cx, p.z - b.cz) < b.r : p.x > b.x0 && p.x < b.x1 && p.z > b.z0 && p.z < b.z1; if (over && t <= p.y - B.r + .12) floor = max(floor, t);
      if (b.thru || b.ramp || t <= p.y - B.r + .12 || b.y0 >= p.y + B.r) continue;
      let dx, dz, push; if (b.r) { dx = p.x - b.cx; dz = p.z - b.cz; const l = hypot(dx, dz) || 1e-6; push = b.r + B.r - l; dx /= l; dz /= l; } else { dx = p.x - min(b.x1, max(b.x0, p.x)); dz = p.z - min(b.z1, max(b.z0, p.z)); const l = hypot(dx, dz); if (l < 1e-6) { const s = [[p.x - b.x0, -1, 0], [b.x1 - p.x, 1, 0], [p.z - b.z0, 0, -1], [b.z1 - p.z, 0, 1]].sort((a, c) => a[0] - c[0])[0]; push = s[0] + B.r; dx = s[1]; dz = s[2]; } else { push = B.r - l; dx /= l; dz /= l; } }
      if (push > 0) { p.x += dx * push; p.z += dz * push; const k = v[0] * dx + v[2] * dz; if (k < 0) { v[0] -= dx * k * 1.6; v[2] -= dz * k * 1.6; } } // отскок от стены
    }
    const sea = water(p.x, p.z, p.y), deep = sea - (p.y - B.r); v[1] -= 14 * dt;
    if (deep > 0) { if (!B.wet && v[1] < -1) { drops.burst(p.x, sea, p.z, 14, 2.4, sea); ripple(p.x, p.z, .4, -.35); } B.wet = true; v[1] += min(deep / B.r, 1.4) * 26 * dt; const k = Math.exp(-2.2 * dt); v[0] *= k; v[1] *= k * k; v[2] *= k; if (hypot(v[0], v[2]) > .3) ripple(p.x, p.z, .25, -.02); } else if (deep < -.1) B.wet = false;
    p.x += v[0] * dt; p.y += v[1] * dt; p.z += v[2] * dt;
    if (p.y < floor + B.r) { p.y = floor + B.r; v[1] = v[1] < -1.2 ? -v[1] * .55 : 0; const k = Math.exp(-.8 * dt); v[0] *= k; v[2] *= k; const e = .3, gx = ground(p.x + e, p.z) - ground(p.x - e, p.z), gz = ground(p.x, p.z + e) - ground(p.x, p.z - e); if (floor === ground(p.x, p.z) && hypot(gx, gz) > .03) { v[0] -= gx * 10 * dt; v[2] -= gz * 10 * dt; } if (hypot(v[0], v[2]) < .06) v[0] = v[2] = 0; }
    const s = hypot(v[0], v[2]); if (s > .02) B.m.quaternion.premultiply(turn.setFromAxisAngle(axis.set(v[2] / s, 0, -v[0] / s), s * dt / B.r));
  }
  return {
    balls, add, make, remove(B) { scene.remove(B.m); balls.splice(balls.indexOf(B), 1); },
    // cat: { y, vx, vz, circles: три круга, из которых состоит кот, hit: бьёт ли он лапой }
    update(dt, cat) {
      for (const B of balls) {
        const p = B.m.position; if (hypot(p.x - cat.x, p.z - cat.z) > 60 && hypot(p.x - B.home[0], p.z - B.home[2]) > 1 || p.y < -4) { p.set(...B.home); B.v = [0, 0, 0]; continue; } // убежал далеко — мяч возвращается на площадку
        if (hypot(p.x - cat.x, p.z - cat.z) > 60) continue; B.hit -= dt;
        for (const [x, z, r] of cat.circles) { const dx = p.x - x, dz = p.z - z, d = hypot(dx, dz) || 1e-6, over = r + B.r - d; if (over <= 0 || p.y - B.r > cat.y + .9 || p.y + B.r < cat.y) continue; const nx = dx / d, nz = dz / d, go = max(0, cat.vx * nx + cat.vz * nz), was = B.v[0] * nx + B.v[2] * nz; p.x += nx * over; p.z += nz * over; if (was < go * 1.25 + .4) { const k = go * 1.25 + .4 - was; B.v[0] += nx * k; B.v[2] += nz * k; if (B.hit < 0 && go > 2) { B.v[1] += go * .28; B.hit = .25; } } }
        if (cat.hit && B.hit < 0) { const dx = p.x - cat.x, dz = p.z - cat.z, d = hypot(dx, dz) || 1e-6; if (d < 1.35 && abs(p.y - cat.y) < 1.1 && dx * cat.dir[0] + dz * cat.dir[1] > .35 * d) { B.v = [dx / d * 7, 3.6, dz / d * 7]; B.hit = .4; } } // ударил лапой — мяч взлетает
        const n = Math.ceil(dt * 90); for (let i = 0; i < n; i++) step(B, dt / n);
      }
    },
  };
};
