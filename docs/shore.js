// Море у берега: прибой, круги от плывущего кота и волна, которая выносит уставшего кота на сушу.
{
  const SEA = `varying vec3 vW; uniform vec3 uSun, uFog, uAll, uSunC; uniform vec2 uFar; uniform sampler2D uDet; uniform float uT;
      vec3 water(vec3 N, float fres){ vec3 V = normalize(cameraPosition - vW); return mix(vec3(.10, .25, .25), vec3(.42, .52, .60), .12 + .75 * fres) * uAll + uSunC * .7 * pow(max(dot(reflect(-V, N), uSun), 0.), 120.); }
      float lace(vec2 p){ return texture2D(uDet, p * .21 + uT * vec2(.01, -.013)).g * .6 + texture2D(uDet, p * .53 - uT * vec2(.017, .009)).a * .4; }`,
    END = `
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        gl_FragColor.rgb = mix(gl_FragColor.rgb, pow(uFog, vec3(1. / 2.2)), smoothstep(uFar.x, uFar.y, distance(cameraPosition, vW)));`;

  /* ---------- прибой ---------- */
  // Волна рождается за 8 метров от берега, растёт, бежит к песку, накатывает на него и уходит обратно.
  // H — таблица высот земли (NV на NV точек через CELL метров), skip(x, z) — где волн нет: пруд и корабль
  window.makeSurf = (T, scene, { H, NV, CELL, HALF, ground, uniforms, skip }) => {
    const { min, max, abs, hypot, floor, sin } = Math, FAR = 8.5, DRY = 5, STEP = .75, B = 9, bins = new Map(), key = (i, j) => i * 4096 + j, at = i => -HALF + i * CELL;
    // линия берега: там, где земля в таблице высот переходит через ноль
    const cells = new Set(), add = (a, b) => { const q = [...a, ...b], i = floor((a[0] + HALF) / B), j = floor((a[1] + HALF) / B), k = key(i, j); bins.has(k) || bins.set(k, []); bins.get(k).push(q); const n = Math.ceil(FAR / STEP), ci = floor((a[0] + HALF) / STEP), cj = floor((a[1] + HALF) / STEP); for (let u = -n; u <= n; u++) for (let v = -n; v <= n; v++) if (u * u + v * v <= n * n) cells.add((ci + u) * 4096 + cj + v); };
    for (let j = 0; j < NV - 1; j++) for (let i = 0; i < NV - 1; i++) {
      const a = H[j * NV + i], b = H[j * NV + i + 1], c = H[(j + 1) * NV + i + 1], d = H[(j + 1) * NV + i]; if ((a < 0) === (b < 0) && (b < 0) === (c < 0) && (c < 0) === (d < 0)) continue; if (skip(at(i), at(j))) continue;
      const P = [], cut = (p, q, x0, z0, x1, z1) => { if ((p < 0) !== (q < 0)) { const k = p / (p - q); P.push([x0 + (x1 - x0) * k, z0 + (z1 - z0) * k]); } }; cut(a, b, at(i), at(j), at(i + 1), at(j)); cut(b, c, at(i + 1), at(j), at(i + 1), at(j + 1)); cut(c, d, at(i + 1), at(j + 1), at(i), at(j + 1)); cut(d, a, at(i), at(j + 1), at(i), at(j)); for (let k = 0; k + 1 < P.length; k += 2) add(P[k], P[k + 1]);
    }
    // насколько точка далеко от берега и куда от него море
    const reach = (x, z) => { let best = 1e9, n = [0, 0]; const i = floor((x + HALF) / B), j = floor((z + HALF) / B); for (let u = -1; u <= 1; u++) for (let v = -1; v <= 1; v++) for (const [x0, z0, x1, z1] of bins.get(key(i + u, j + v)) || []) { const dx = x1 - x0, dz = z1 - z0, k = min(1, max(0, ((x - x0) * dx + (z - z0) * dz) / (dx * dx + dz * dz || 1))), a = x - x0 - dx * k, b = z - z0 - dz * k, l = hypot(a, b); if (l < best) { best = l; n = [a / (l || 1), b / (l || 1)]; } } return [best, n]; };
    const points = new Map(), point = (i, j) => { const k = i * 4096 + j; let p = points.get(k); if (!p) { const x = -HALF + i * STEP, z = -HALF + j * STEP, g = ground(x, z), [l, n] = reach(x, z), s = g < 0 ? 1 : -1; points.set(k, p = { x, z, g, d: l * s, n: [n[0] * s, n[1] * s], ok: (s > 0 ? l < FAR : l < DRY && g < .7) && !skip(x, z) }); } return p; };
    const tiles = new Map(); for (const k of cells) { const i = floor(k / 4096), j = k % 4096, q = [point(i, j), point(i + 1, j), point(i, j + 1), point(i + 1, j + 1)]; if (!q.every(p => p.ok)) continue; const t = key(floor(i / 64), floor(j / 64)); let D = tiles.get(t); if (!D) tiles.set(t, D = { id: new Map(), P: [], A: [], N: [], I: [] }); const v = q.map(p => { if (!D.id.has(p)) { D.id.set(p, D.P.length / 3); D.P.push(p.x, 0, p.z); D.A.push(p.d, p.g, .5 * sin(p.x * .043 + p.z * .031) + .3 * sin(p.x * .117 - p.z * .083 + 2) + p.x * .004, .72 + .28 * sin(p.x * .071 - p.z * .057)); D.N.push(...p.n); } return D.id.get(p); }); D.I.push(v[0], v[2], v[1], v[1], v[2], v[3]); }
    const mat = new T.ShaderMaterial({
      transparent: true, depthWrite: false, side: T.DoubleSide, uniforms,
      vertexShader: `attribute vec4 a; attribute vec2 n; varying vec3 vW, vN; varying vec4 vF; uniform float uT;
        float crest, x; float h(float d, float f, float k){ crest = mix(8.2, -1.6, f); x = d - crest; float big = .36 * k * smoothstep(8.2, 2.6, crest) * smoothstep(-1.6, .9, crest); return big * (x < 0. ? exp(-x * x / .16) : exp(-x * x / 1.5)) + .25 * k * (smoothstep(.72, .98, f) + 1. - smoothstep(0., .55, f)) * smoothstep(2.6, .2, d); }
        void main(){ float f = fract(uT / 6.5 + a.z), y = h(a.x, f, a.w), e = (h(a.x + .08, f, a.w) - y) / .08; h(a.x, f, a.w); vec3 p = position; p.y = y + .012; vW = p; vN = normalize(vec3(-e * n.x, 1., -e * n.y));
          vF = vec4(y, y + .012 - a.y, smoothstep(5.2, 1.6, crest) * smoothstep(-1.5, -.2, crest + .6) * (smoothstep(-.42, -.12, x) * smoothstep(2.6, .1, x)), a.x); gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); }`,
      fragmentShader: `varying vec3 vN; varying vec4 vF; ${SEA}
        void main(){ if (vF.y < 0.) discard; vec3 N = normalize(vN), V = normalize(cameraPosition - vW); float l = lace(vW.xz), fres = pow(1. - max(dot(N, V), 0.), 4.), edge = smoothstep(.07, .0, vF.y) * step(vF.w, .6) * smoothstep(.02, .07, vF.x);
          float foam = clamp(smoothstep(.75 - vF.z * .62, .95 - vF.z * .5, l + .12) * step(.02, vF.z) + edge * smoothstep(.3, .6, l + .15), 0., 1.); vec3 c = water(N, fres); c = mix(c, vec3(.16, .40, .37) * uAll, smoothstep(.10, .34, vF.x) * .55); c = mix(c, vec3(.86, .90, .92) * uAll, foam * .9);
          gl_FragColor = vec4(c, max(smoothstep(.015, .16, vF.x) * .78, foam * .9) * smoothstep(0., .02, vF.y)); ${END} }`,
    });
    const meshes = []; for (const D of tiles.values()) { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(D.P, 3)); g.setAttribute('a', new T.Float32BufferAttribute(D.A, 4)); g.setAttribute('n', new T.Float32BufferAttribute(D.N, 2)); g.setIndex(D.I); g.computeBoundingSphere(); g.boundingSphere.radius += .5; const m = new T.Mesh(g, mat); m.renderOrder = 2; m.userData.skip = true; scene.add(m); meshes.push(m); }
    return { meshes, near(x, z) { for (const m of meshes) { const s = m.geometry.boundingSphere; m.visible = hypot(s.center.x - x, s.center.z - z) < s.radius + 130; } } };
  };

  /* ---------- волна-спасатель и круги на воде ---------- */
  window.makeWave = (T, scene, uniforms, day) => {
    const { PI, sin, abs, min, max } = Math, U = 28, prof = [[-2.8, 0], [-2, .12], [-1.3, .4], [-.7, .74], [-.25, .95], [.1, 1], [.36, .95], [.52, .8], [.5, .6], [.38, .4], [.36, .18], [.5, 0]], V = prof.length, P = [], K = [], I = [];
    for (let i = 0; i <= U; i++) { const u = i / U * 2 - 1, s = Math.pow(1 - u * u, .7); prof.forEach(([z, y], j) => { P.push(u * 3, y * s, z * (.45 + .55 * s) - u * u * 1.3); K.push(j / (V - 1), s); if (i < U && j < V - 1) { const q = i * V + j; I.push(q, q + 1, q + V, q + 1, q + V + 1, q + V); } }); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('k', new T.Float32BufferAttribute(K, 2)); g.setIndex(I); g.computeVertexNormals();
    const wave = new T.Mesh(g, new T.ShaderMaterial({ transparent: true, side: T.DoubleSide, uniforms: { ...uniforms, uK: { value: 0 } },
      vertexShader: 'attribute vec2 k; varying vec3 vW, vN; varying vec2 vK; uniform float uT; void main(){ vK = k; vec3 p = position; p.y += sin(uT * 7. + p.x * 2.3) * .05 * k.y * p.y; vec4 w = modelMatrix * vec4(p, 1.); vW = w.xyz; vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * w; }',
      fragmentShader: `varying vec3 vN; varying vec2 vK; uniform float uK; ${SEA} void main(){ vec3 N = normalize(vN), V = normalize(cameraPosition - vW); if (dot(N, V) < 0.) N = -N; float l = lace(vec2(vW.x + vK.x * 2., vW.z + vK.x * 2. - uT * .8)), top = smoothstep(.30, .46, vK.x) * smoothstep(.95, .6, vK.x) + smoothstep(.86, 1., vK.x), foam = smoothstep(.72 - top * .42, .9 - top * .3, l + .1);
        vec3 c = mix(water(N, pow(1. - max(dot(N, V), 0.), 4.)), vec3(.14, .42, .40) * uAll, .4 * vK.x); c = mix(c, vec3(.88, .92, .94) * uAll, foam * .92); gl_FragColor = vec4(c, max(.86, foam) * smoothstep(0., .3, vK.y) * smoothstep(0., .12, vK.x) * uK); ${END} }` })); wave.visible = false; wave.renderOrder = 3; wave.frustumCulled = false; wave.userData.skip = true; scene.add(wave);
    const cv = document.createElement('canvas'); cv.width = cv.height = 128; const q = cv.getContext('2d'); for (const [r, w, a] of [[54, 5, .9], [42, 3, .45]]) { q.strokeStyle = `rgba(255,255,255,${a})`; q.lineWidth = w; q.beginPath(); q.arc(64, 64, r, 0, 7); q.stroke(); } const map = new T.CanvasTexture(cv), flat = new T.PlaneGeometry(1, 1).rotateX(-PI / 2);
    const rings = Array.from({ length: 16 }, () => { const m = new T.Mesh(flat, new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false })); m.visible = false; m.renderOrder = 3; m.userData.skip = true; scene.add(m); return { m, age: 9, size: 1 }; }); let next = 0;
    return {
      wave, ring(x, z, size) { const r = rings[next++ % rings.length]; r.age = 0; r.size = size; r.m.position.set(x, .03 + next % 16 * .0008, z); },
      // k — высота волны от 0 до 1, yaw — куда она бежит
      put(x, y, z, yaw, k) { wave.visible = k > .02; wave.position.set(x, y, z); wave.rotation.y = yaw; wave.scale.set(1, max(.02, 1.15 * k), 1); wave.material.uniforms.uK.value = min(1, k * 2.5); },
      update(dt) { const light = .25 + .75 * day(); for (const r of rings) { r.age += dt; r.m.visible = r.age < 1.5; if (!r.m.visible) continue; const k = r.age / 1.5; r.m.scale.setScalar(r.size * (.5 + 1.9 * Math.sqrt(k))); r.m.material.opacity = .5 * (1 - k) ** 1.5; r.m.material.color.setScalar(light); } },
    };
  };

  /* ---------- старое бревно: в маленьком озере волн нет, поэтому уставшего кота везёт оно ---------- */
  window.makeLog = (T, scene, day, H) => {
    const cv = document.createElement('canvas'); cv.width = 256; cv.height = 128; const q = cv.getContext('2d'); q.fillStyle = '#6b5138'; q.fillRect(0, 0, 256, 128); for (let i = 0; i < 150; i++) { q.fillStyle = ['#4a3726', '#7d6246', '#5a4330', '#8a7050'][i % 4]; q.globalAlpha = .55; q.fillRect(Math.random() * 256, Math.random() * 128, 20 + Math.random() * 60, 1 + Math.random() * 3); } q.globalAlpha = .7; q.fillStyle = '#5f7a3a'; for (let i = 0; i < 26; i++) { q.beginPath(); q.ellipse(Math.random() * 256, 20 + Math.random() * 30, 5 + Math.random() * 12, 3 + Math.random() * 5, 0, 0, 7); q.fill(); } // кора и мох
    const map = new T.CanvasTexture(cv); map.colorSpace = T.SRGBColorSpace; map.wrapS = map.wrapT = T.RepeatWrapping; const shade = g => { const N = g.attributes.normal, C = new Float32Array(N.count * 3); for (let i = 0; i < N.count; i++) C.fill(.42 + .58 * Math.max(0, N.getY(i) * .8 + .2), i * 3, i * 3 + 3); g.setAttribute('color', new T.BufferAttribute(C, 3)); return g; };
    const log = new T.Group(), bark = new T.MeshBasicMaterial({ map, vertexColors: true }), end = new T.MeshBasicMaterial({ color: '#b08a5c' }), dark = new T.MeshBasicMaterial({ color: '#7d5c3a' }), body = new T.CylinderGeometry(.21, .25, 1.9, 14, 1, true); body.rotateX(Math.PI / 2); log.add(new T.Mesh(shade(body), bark)); // лежит вдоль пути
    for (const s of [-1, 1]) for (const [r, m, o] of [[s > 0 ? .21 : .25, end, 0], [.13, dark, .004], [.09, end, .008]]) { const c = new T.Mesh(new T.CircleGeometry(r, 16), m); c.position.z = s * (.95 + o); if (s < 0) c.rotation.y = Math.PI; log.add(c); } // срез с кольцами
    const twig = new T.CylinderGeometry(.03, .05, .34, 7); twig.rotateZ(-.9); twig.translate(.3, .08, .5); log.add(new T.Mesh(shade(twig), bark)); log.visible = false; log.userData.skip = true; scene.add(log); let up = 0, used = false, t = 0, alone = 0, drift = 0; const base = [bark, end, dark].map(m => m.color.clone());
    return {
      log, LONG: .95, // половина длины
      put(x, z, yaw, k) { used = true; alone = drift = 0; up = k; log.position.x = x; log.position.z = z; log.rotation.y = yaw; },
      update(dt) { t += dt;
        if (!used && up > 0) { // кот отпустил: бревно само отплывает назад, на глубину, и тонет только там. На мелком месте оно ушло бы в дно
          const P = log.position, s = Math.sin(log.rotation.y), c = Math.cos(log.rotation.y), deep = [-.95, 0, .95].every(k => H(P.x + s * k, P.z + c * k) < -1); alone += dt;
          if (alone > .6 && up === 1 && !deep && alone < 14) { drift = Math.min(.7, drift + dt * .4); P.x -= s * drift * dt; P.z -= c * drift * dt; } else if (alone > .6) { up = Math.max(0, up - dt * .4); drift *= 1 - Math.min(1, dt); P.x -= s * drift * dt; P.z -= c * drift * dt; }
        }
        used = false; log.visible = up > .01; if (!log.visible) return; log.position.y = -.05 - .6 * (1 - up) + .02 * Math.sin(t * 2.2); log.rotation.z = .06 * Math.sin(t * 1.7); const l = .25 + .75 * day(); [bark, end, dark].forEach((m, i) => m.color.copy(base[i]).multiplyScalar(l)); },
    };
  };

  /* ---------- позы мокрого кота ---------- */
  const { sin, cos, max, min, PI } = Math, ss = (a, b, x) => { const t = min(1, max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const HOLD = { y: .5, z: .36, up: .02, hip: -.2, chest: -.14 }; // где лапы, когда кот держится за бревно
  window.SWIM_POSES = {
    // плывёт: лапы гребут по кругу, накрест, как у собачек. q — на каком месте круга лапы, v — насколько быстро плывёт (0 — стоит на месте)
    swim(q, v) {
      const foot = (k, front) => { const a = q + k, A = front ? .11 + .06 * v : .08 + .06 * v, up = max(0, sin(a)); return { z: (front ? .09 : -.03) - A * cos(a), y: (front ? .13 : .1) + (front ? .09 : .06) * sin(a), curl: .2 + .9 * up, push: front ? 0 : -.35 + .5 * sin(a), out: front ? .1 : .06 }; };
      return { w: 1, y: -.02 + .012 * sin(q * 2), hip: -.1 - .05 * (1 - v), chest: -.05, neck: [-.16 + .03 * sin(q * 2), .05 * sin(q), 0], head: [-.05, 0, .03 * sin(q)], tail: .2, side: .35 * sin(q * .5), pup: .15, roll: .05 * sin(q), feet: { fL: foot(0, true), fR: foot(PI, true), hL: foot(PI, false), hR: foot(0, false) } };
    },
    // едет на гребне волны: лапы в стороны, глаза круглые. k — какая часть пути пройдена
    ride(t, k) {
      const land = ss(.9, 1, k), s = a => .05 * sin(t * 11 + a);
      return { w: 1, y: .02 - .27 * land, hip: (-.14 + .16 * sin(t * 4.3)) * (1 - land), chest: -.12 * (1 - land), neck: [-.22 + .5 * land, .2 * sin(t * 3.1), 0], head: [-.12 + .2 * land, .15 * sin(t * 5), 0], tail: .5 * (1 - land), pup: .5, jaw: .35 * (1 - land), roll: .3 * sin(t * 3.7) * (1 - land), shut: land * .9,
        feet: { fL: { z: .24 + s(0), y: .17 * (1 - land), out: .42, curl: -.2 }, fR: { z: .2 + s(2), y: .2 * (1 - land), out: .42, curl: -.2 }, hL: { z: -.2 + s(4), y: .13 * (1 - land), out: .34, push: .5 }, hR: { z: -.23 + s(1), y: .1 * (1 - land), out: .34, push: .5 } } };
    },
    // держится за бревно: передние лапы закинул на него, грудь прижал, а задними гребёт. g — насколько уже ухватился (от 0 до 1)
    log(t, g, v) {
      const q = this.swim(t * 6, v), s = sin(t * 1.9), mix = (a, b) => a + (b - a) * g, hold = (k, z) => ({ z: mix(q.feet[k].z, z), y: mix(q.feet[k].y, HOLD.y), curl: mix(q.feet[k].curl, .5), push: 0, out: mix(q.feet[k].out, .07) });
      return { w: 1, y: mix(q.y, HOLD.up), hip: mix(q.hip, HOLD.hip), chest: mix(q.chest, HOLD.chest), neck: [mix(q.neck[0], .02), .2 * sin(t * 1.1) * g, 0], head: [mix(q.head[0], .05), .25 * sin(t * .8) * g, 0], tail: .25, side: .5 * s, pup: .35, roll: .04 * s, feet: { fL: hold('fL', HOLD.z), fR: hold('fR', HOLD.z - .05), hL: q.feet.hL, hR: q.feet.hR } };
    },
    // встал и отряхивается: сначала голова, потом волна бежит по спине к хвосту. p — от 0 до 1
    shake(p, t) {
      const up = ss(0, .3, p), on = ss(.28, .36, p) * (1 - ss(.86, .97, p)), f = t * 38, lie = 1 - up;
      return { w: 1 - ss(.9, 1, p), y: -.25 * lie - .03 * on, hip: .03 * on, chest: .04 * on, neck: [.28 * lie + .2 * on, .28 * sin(f) * on, .2 * sin(f) * on], head: [.1 * lie, .22 * sin(f - .6) * on, .5 * sin(f - .6) * on], roll: .13 * sin(f - 1.4) * on, shut: max(lie * .9, on), tail: .3 * on, side: 1.1 * sin(f - 2.6) * on,
        feet: { fL: { z: .02 + .2 * lie, y: 0, out: .1 * on + .3 * lie }, fR: { z: .02 + .18 * lie, y: 0, out: .1 * on + .3 * lie }, hL: { z: -.14 * lie, y: 0, out: .1 * on + .2 * lie }, hR: { z: -.14 * lie, y: 0, out: .1 * on + .2 * lie } } };
    },
  };
}
