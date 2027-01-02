// Деревья и камни острова.
// Крона — это не шарик, а несколько десятков картинок с листьями под разными углами.
// Для далёких деревьев картинок берём меньше: издалека разницы не видно, а видеокарте легче.
window.makePlants = (T, scene, { rnd, noise, SIZE }) => {
  const { sin, cos, min, max, abs, hypot, floor, PI } = Math, mix = (a, b, t) => a + (b - a) * t, HALF = SIZE / 2;

  /* ---------- одна картинка на все растения: листья, еловая ветка, целая ёлка вдалеке и кора ---------- */
  const c = document.createElement('canvas'); c.width = 1024; c.height = 512; const g = c.getContext('2d'), R = (a, b) => a + (b - a) * rnd();
  const leafy = (cx, cy, r, n, size) => { for (let i = 0; i < n; i++) { const a = R(0, 7), d = r * Math.sqrt(rnd()) * (.75 + .25 * sin(a * 5)), x = cx + cos(a) * d, y = cy + sin(a) * d, v = mix(95, 235, i / n) * R(.8, 1.05); g.save(); g.translate(x, y); g.rotate(R(0, 7)); g.fillStyle = `rgb(${v * .93 | 0},${v | 0},${v * .72 | 0})`; g.beginPath(); g.ellipse(0, 0, size * R(.7, 1.2), size * R(.35, .55), 0, 0, 7); g.fill(); g.strokeStyle = 'rgba(30,40,10,.35)'; g.lineWidth = 1; g.beginPath(); g.moveTo(-size, 0); g.lineTo(size, 0); g.stroke(); g.restore(); } };
  leafy(256, 256, 236, 620, 21);
  const needles = (x0, y0, x1, y1, len, n) => { for (let i = 0; i < n; i++) { const t = i / n, x = mix(x0, x1, t), y = mix(y0, y1, t), a = Math.atan2(y1 - y0, x1 - x0), l = len * (1 - t * .75) * R(.7, 1.1); for (const s of [-1, 1]) { const v = R(90, 215); g.strokeStyle = `rgb(${v * .8 | 0},${v | 0},${v * .82 | 0})`; g.lineWidth = R(2, 3.6); g.beginPath(); g.moveTo(x, y); g.lineTo(x + cos(a + s * R(.6, 1)) * l, y + sin(a + s * R(.6, 1)) * l); g.stroke(); } } };
  g.save(); g.beginPath(); g.rect(512, 0, 256, 256); g.clip(); g.strokeStyle = '#6a5a48'; g.lineWidth = 6; g.beginPath(); g.moveTo(640, 0); g.lineTo(640, 236); g.stroke(); needles(640, 0, 640, 250, 112, 95); for (let i = 1; i < 6; i++) for (const s of [-1, 1]) needles(640, i * 34, 640 + s * (112 - i * 14), i * 34 + 46, 34, 26); g.restore();
  g.save(); g.beginPath(); g.rect(768, 0, 256, 512); g.clip(); g.fillStyle = '#6a5a48'; g.fillRect(890, 430, 12, 82); for (let i = 0; i < 26; i++) { const t = i / 25, y = mix(8, 440, t), w = mix(8, 118, Math.pow(t, .85)); for (let k = 0; k < 16; k++) { const s = k % 2 ? 1 : -1; needles(896, y, 896 + s * w * R(.5, 1), y + w * R(.22, .42), 17, 13); } } g.restore();
  g.fillStyle = '#b5aca0'; g.fillRect(512, 256, 256, 256); for (let i = 0; i < 700; i++) { const v = R(60, 220); g.fillStyle = `rgba(${v | 0},${v * .95 | 0},${v * .88 | 0},.35)`; g.fillRect(512 + rnd() * 250, 256 + rnd() * 236, R(2, 6), R(8, 34)); }
  const map = new T.CanvasTexture(c); map.colorSpace = T.SRGBColorSpace; map.anisotropy = 4;
  const CELL = { leaf: [0, 0, .5, 1], branch: [.5, .5, .25, .5], pine: [.75, 0, .25, 1], bark: [.505, .01, .24, .48] };

  // копилка фигур: точки, направления света, картинка и цвет
  const maker = () => { const P = [], N = [], U = [], C = [], I = []; return {
    // листок-картинка: середина, две оси, направление света
    card(m, ax, ay, cell, n, tone) { const o = P.length / 3, [u, v, w, h] = CELL[cell]; for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { P.push(m[0] + ax[0] * a + ay[0] * b, m[1] + ax[1] * a + ay[1] * b, m[2] + ax[2] * a + ay[2] * b); const q = n(P.at(-3), P.at(-2), P.at(-1)); N.push(...q); U.push(u + (a + 1) / 2 * w, v + (b + 1) / 2 * h); const k = tone(P.at(-3), P.at(-2), P.at(-1)); C.push(...k); } I.push(o, o + 1, o + 2, o, o + 2, o + 3); },
    // ствол или сук: труба от точки к точке
    trunk(a, b, r0, r1, color, sides = 6) { const o = P.length / 3, d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = hypot(...d), t = d.map(v => v / l), s = abs(t[1]) > .9 ? [1, 0, 0] : [0, 1, 0], x = [t[1] * s[2] - t[2] * s[1], t[2] * s[0] - t[0] * s[2], t[0] * s[1] - t[1] * s[0]], xl = hypot(...x), e = x.map(v => v / xl), f = [t[1] * e[2] - t[2] * e[1], t[2] * e[0] - t[0] * e[2], t[0] * e[1] - t[1] * e[0]], [u, v, w, h] = CELL.bark;
      for (let k = 0; k < 2; k++) for (let i = 0; i <= sides; i++) { const q = i / sides * 2 * PI, r = k ? r1 : r0, n = [0, 1, 2].map(j => cos(q) * e[j] + sin(q) * f[j]); P.push(...[0, 1, 2].map(j => (k ? b : a)[j] + n[j] * r)); N.push(...n); U.push(u + w * i / sides, v + h * k); const c = k ? 1 : .7; C.push(color[0] * c, color[1] * c, color[2] * c); } for (let i = 0; i < sides; i++) { const q = o + i, z = q + sides + 1; I.push(q, q + 1, z, q + 1, z + 1, z); } },
    done() { const g = new T.BufferGeometry(); for (const [n, a, k] of [['position', P, 3], ['normal', N, 3], ['uv', U, 2], ['color', C, 3]]) g.setAttribute(n, new T.Float32BufferAttribute(a, k)); g.setIndex(I); return g; },
  }; };
  const unit = v => { const l = hypot(...v) || 1; return v.map(x => x / l); };
  // дерево с листьями: кроны-облака balls — [x, y, z, радиус]
  const leafTree = ({ balls, cards, size, low, high, bark, trunk, wide = 1 }) => { const M = maker(), top = max(...balls.map(b => b[1] + b[3])), bottom = min(...balls.map(b => b[1] - b[3])), mid = (top + bottom) / 2;
    if (trunk) { M.trunk([0, -.4, 0], [.05, bottom + 1, 0], .24 * wide, .15 * wide, bark, 7); for (const b of balls) M.trunk([.05, bottom + .7, 0], [b[0] * .8, b[1], b[2] * .8], .11 * wide, .04, bark, 5); }
    const n = (x, y, z) => unit([x, (y - mid) * .9 + .5, z]), tone = (x, y, z) => { const near = min(...balls.map(b => hypot(x - b[0], y - b[1], z - b[2]) / b[3])), k = mix(.5, 1, min(1, max(0, near * .8))) * mix(.72, 1.08, (y - bottom) / (top - bottom)); return low.map((v, i) => mix(v, high[i], (y - bottom) / (top - bottom)) * k); };
    const total = balls.reduce((s, b) => s + b[3] ** 2, 0); for (const b of balls) for (let i = 0, q = Math.round(cards * b[3] ** 2 / total); i < q; i++) { const e = unit([rnd() - .5, rnd() - .42, rnd() - .5]), d = b[3] * R(.45, .88), a = unit([rnd() - .5, (rnd() - .5) * .8, rnd() - .5]), f = unit([a[1] * e[2] - a[2] * e[1], a[2] * e[0] - a[0] * e[2], a[0] * e[1] - a[1] * e[0]]), s = size * R(.8, 1.2); M.card([b[0] + e[0] * d, b[1] + e[1] * d * .85, b[2] + e[2] * d], a.map(v => v * s), f.map(v => v * s), 'leaf', n, tone); } return M.done(); };
  const oak = [[0, 4.3, 0, 1.75], [-1.35, 3.5, .4, 1.25], [1.25, 3.7, -.5, 1.3], [.2, 3.4, 1.3, 1.15], [.1, 5.5, .1, 1.05]], birch = [[0, 4.2, 0, 1.15], [.25, 5.5, .1, .95], [-.25, 3.1, .1, .95], [.05, 6.5, 0, .6]];
  const OAK = { balls: oak, low: [.13, .19, .06], high: [.30, .38, .13], bark: [.33, .27, .22] }, BIRCH = { balls: birch, low: [.18, .24, .08], high: [.42, .46, .18], bark: [.72, .70, .66], wide: .62 };
  const firTree = far => { const M = maker(), low = [.085, .115, .08], high = [.20, .245, .165]; if (far) { for (let k = 0; k < 3; k++) { const a = k * PI / 3; M.card([0, 3.05, 0], [cos(a) * 1.75, 0, sin(a) * 1.75], [0, 3.25, 0], 'pine', (x, y, z) => unit([x, .7, z]), (x, y) => high.map((v, i) => mix(low[i], v, y / 6) * 1.15)); } return M.done(); }
    M.trunk([0, -.4, 0], [0, 6, 0], .2, .03, [.30, .24, .19]); for (let j = 0; j < 12; j++) { const t = j / 11, y = mix(.95, 5.9, t), len = mix(1.75, .35, Math.pow(t, .9)), n = j > 9 ? 4 : 6; for (let i = 0; i < n; i++) { const a = (i / n + j * .137) * 2 * PI + R(-.15, .15), d = [cos(a), 0, sin(a)], drop = mix(.42, .1, t), l = len * R(.88, 1.1); M.card([d[0] * l * .5, y - drop * l * .5, d[2] * l * .5], [-d[2] * l * .46, 0, d[0] * l * .46], [-d[0] * l * .5, drop * l * .5, -d[2] * l * .5], 'branch', (x, y2, z) => unit([x * .8, .75, z * .8]), (x, y2, z) => { const q = min(1, hypot(x, z) / len); return high.map((v, k) => mix(low[k] * .7, v, q) * mix(.8, 1.1, t)); }); } } return M.done(); };
  const stone = (detail = 2) => { const q = new T.IcosahedronGeometry(1, detail), P = q.attributes.position, C = [], U = [], v = new T.Vector3(); for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i); const n = noise(v.x * 1.6 + 9, v.y * 1.6 + v.z * 1.4 + 4), m = noise(v.x * 4 + 3, v.z * 4 + v.y * 3); v.multiplyScalar(1 + (n - .5) * .8 + (m - .5) * .16); P.setXYZ(i, v.x, v.y * .72, v.z); const k = .5 + .3 * m + .2 * v.y; C.push(.62 * k, .6 * k, .57 * k); const [a, b, w, h] = CELL.bark; U.push(a + w * (.5 + .45 * sin(v.x * 2 + v.z)), b + h * (.5 + .45 * sin(v.y * 2 + v.z * 1.3))); } q.setAttribute('color', new T.Float32BufferAttribute(C, 3)); q.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); q.computeVertexNormals(); return q; };
  const SHAPES = { pine: [firTree(false), firTree(true)], leaf: [leafTree({ ...OAK, cards: 62, size: .74, trunk: true }), leafTree({ ...OAK, cards: 15, size: 1.45, trunk: true })], birch: [leafTree({ ...BIRCH, cards: 44, size: .6, trunk: true }), leafTree({ ...BIRCH, cards: 12, size: 1.1, trunk: true })], rock: [stone(), stone(1)] };

  const mat = new T.MeshLambertMaterial({ vertexColors: true, map, alphaTest: .38, side: T.DoubleSide }); mat.name = 'tree'; // по имени игра понимает, что это: от дерева летит кора, от камня крошка
  // свет на листьях считаем по форме всей кроны, поэтому с изнанки листок не переворачивает его
  // ветер: ствол внизу стоит, верхушка наклоняется, листья дрожат. Порыв катится по лесу волной
  const SWAY = `#include <begin_vertex>
    #ifdef USE_INSTANCING
    { vec3 o = instanceMatrix[3].xyz; mat3 im = mat3(instanceMatrix); float hh = clamp(position.y / 6., 0., 1.2), id = fract(o.x * .137 + o.z * .291) * 6.28, gust = .5 + .5 * sin(dot(o.xz, uWind.xy) * .07 - uWind.w * .7), bend = uWind.z * hh * hh;
      vec3 go = vec3(uWind.x, 0., uWind.y) * bend * (.08 + .26 * gust + .1 * sin(uWind.w * 2.1 + id)) + vec3(-uWind.y, 0., uWind.x) * bend * .07 * sin(uWind.w * 1.6 + id * 2.);
      float leaf = 1. - step(.5, uv.x) * step(uv.x, .75) * step(uv.y, .5); go += leaf * uWind.z * .045 * vec3(sin(uWind.w * 5. + position.x * 4. + position.z * 3. + id), .7 * sin(uWind.w * 4.3 + position.y * 5. + id), cos(uWind.w * 4.7 + position.z * 4. + position.y * 2.));
      transformed += transpose(im) * go / dot(im[0], im[0]); }
    #endif`, blow = o => { o.uniforms.uWind = window.WIND(T).uniform; o.vertexShader = 'uniform vec4 uWind;\n' + o.vertexShader.replace('#include <begin_vertex>', SWAY); };
  mat.onBeforeCompile = o => { blow(o); o.fragmentShader = o.fragmentShader.replace('#include <normal_fragment_begin>', 'float faceDirection = 1.; vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;'); };
  const shade = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking, map, alphaTest: .38, side: T.DoubleSide }); shade.onBeforeCompile = blow; // тень качается вместе с деревом
  const rockMat = new T.MeshLambertMaterial({ vertexColors: true, map, name: 'rock' }), blocks = [], forest = [], BLOCK = 46, AREA = 4, NEAR = 62; // AREA — сколько квадратиков в ряду одной большой пачки
  // PLACES: { pine: [[x, y, z, размер, поворот, цвет], …], … }. Одинаковые деревья видеокарта рисует пачкой
  function build(PLACES) {
    const M = new T.Matrix4(), q = new T.Quaternion(), up = new T.Vector3(0, 1, 0), col = new T.Color();
    for (const kind in PLACES) { const cells = {}; for (const p of PLACES[kind]) (cells[floor((p[0] + HALF) / BLOCK) + '_' + floor((p[2] + HALF) / BLOCK)] ??= []).push(p);
      const areas = {}, [close, far = close] = SHAPES[kind], material = kind === 'rock' ? rockMat : mat;
      for (const k in cells) { // квадратик леса: вблизи рисуем его подробно
        const list = cells[k], m = new T.InstancedMesh(close, material, list.length); list.forEach(([x, y, z, s, a, c], i) => { m.setMatrixAt(i, M.compose(new T.Vector3(x, y, z), q.setFromAxisAngle(up, a), new T.Vector3(s, s * (.88 + (a % 1) * .3), s))); m.setColorAt(i, col.set(c)); });
        if (kind !== 'rock') m.customDepthMaterial = shade;
        m.castShadow = m.receiveShadow = true; m.computeBoundingSphere(); scene.add(m); const [i, j] = k.split('_').map(v => floor(v / AREA)), b = { m, n: list.length, c: m.boundingSphere.center, near: null }; (areas[i + '_' + j] ??= []).push(b); blocks.push(b);
      }
      for (const k in areas) { // далёкие квадратики складываем в одну большую пачку: одна команда видеокарте вместо шестнадцати
        const list = areas[k], m = new T.InstancedMesh(far, material, list.reduce((s, b) => s + b.n, 0)), area = { m, list, stale: true }; m.setColorAt(0, col.set('#fff')); m.receiveShadow = true; for (const b of list) b.area = area; fill(area, true); m.computeBoundingSphere(); scene.add(m); forest.push(area);
      }
    }
  }
  // кладём в большую пачку все квадратики, которые сейчас далеко
  function fill(area, all) { let n = 0; const { m, list } = area; for (const b of list) if (all || !b.near) { m.instanceMatrix.array.set(b.m.instanceMatrix.array, n * 16); m.instanceColor.array.set(b.m.instanceColor.array, n * 3); n += b.n; } m.count = n; m.visible = n > 0; m.instanceMatrix.needsUpdate = m.instanceColor.needsUpdate = true; area.stale = false; }
  const update = (x, z) => { for (const b of blocks) { const near = hypot(b.c.x - x, b.c.z - z) < NEAR; if (near !== b.near) { b.near = b.m.visible = near; b.area.stale = true; } } for (const a of forest) if (a.stale) fill(a); };
  return { build, update };
};
