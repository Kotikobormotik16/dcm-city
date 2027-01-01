// Следы от когтей и кусочки, которые летят от удара.
// Царапину вырезаем прямо из поверхности предмета, поэтому она не бывает шире него и не висит в воздухе.
// Из чего сделан предмет, узнаём по краске: от дерева летят щепки, от железа искры, от камня крошка.
window.makeMarks = (T, scene, { floorAt, dust }) => {
  const { sin, cos, min, max, abs, hypot, PI, random } = Math, mix = (a, b, t) => a + (b - a) * t, clamp = (x, a, b) => min(b, max(a, x)), q = () => random() - .5;

  /* ---------- из чего сделано ---------- */
  // size — длина, толщина и ширина кусочка, fall — как быстро падает, drag — как сильно мешает воздух, own — красить в цвет самого предмета
  const STUFF = {
    wood: { n: 10, size: [.06, .012, .016], colors: ['#c79558', '#a87a44', '#dbb27a'] },
    bark: { n: 9, size: [.05, .016, .028], colors: ['#6e5841', '#8a7156', '#4f3f2f'], leaves: 4 },
    stone: { n: 11, size: [.026, .022, .024], colors: ['#8f8f8c', '#b1b0aa', '#6f706e'], dust: '#b9b7b0' },
    brick: { n: 11, size: [.026, .022, .024], colors: ['#9c5f4b', '#b4775f', '#7c4a3b'], dust: '#b98a78' },
    plaster: { n: 9, size: [.03, .01, .026], colors: ['#d8d0be', '#c4bba7', '#e8e2d4'], dust: '#ddd6c6' },
    steel: { n: 18, spark: true, colors: ['#ffe9a8', '#ffc14d', '#ff9430', '#fff6da'] },
    glass: { n: 10, size: [.03, .004, .022], colors: ['#d8eef4', '#b3d9e6', '#f2fbff'] },
    paint: { n: 9, size: [.032, .006, .022], own: true },
    cloth: { n: 8, size: [.045, .003, .004], own: true, fall: 1.6, drag: 3.2, life: 2.2 },
    fur: { n: 9, size: [.05, .003, .004], colors: ['#cbb79a', '#e9dfcf', '#8d7860'], fall: 1.6, drag: 3.2, life: 2 },
    hay: { n: 12, size: [.085, .005, .006], colors: ['#e3c063', '#cda648', '#f0d78c'], fall: 7 },
    ice: { n: 12, size: [.034, .02, .022], colors: ['#dff4ff', '#b5e0f6', '#ffffff'], dust: '#e8f7ff' },
  };
  // как называется краска в коде и что это на самом деле
  const KIND = { brick: 'brick', plaster: 'plaster', tile: 'stone', wood: 'wood', steel: 'steel', rope: 'cloth', glow: 'glass', glass: 'glass', plain: 'paint', cloth: 'cloth', face: 'wood', sign: 'wood', tree: 'bark', rock: 'stone', ice: 'ice', labwall: 'steel', labfloor: 'stone' };
  const kindOf = m => KIND[m.name] || (m.metalness > .5 ? 'steel' : m.name ? 'paint' : 'wood');

  /* ---------- ищем поверхность ---------- */
  const a = new T.Vector3(), b = new T.Vector3(), c = new T.Vector3(), e = new T.Vector3(), f = new T.Vector3(), M = new T.Matrix4(), R = .36;
  // все маленькие треугольники рядом с точкой p. Из них и сделаны предметы
  function around(p) {
    const out = [], take = (m, mat, inst) => {
      const G = m.geometry, P = G.attributes.position, I = G.index, U = mat.name === 'tree' ? G.attributes.uv : null, arr = P.array, n = I ? I.count : P.count, still = !inst && m.matrixWorld.elements.every((v, i) => v === (i % 5 ? 0 : 1));
      const C = G.attributes.color, color = i => C ? [C.getX(i), C.getY(i), C.getZ(i)] : mat.color ? mat.color.toArray() : [1, 1, 1]; if (!P.isBufferAttribute || P.isInterleavedBufferAttribute) return;
      for (let t = 0; t < n; t += 3) {
        const i = I ? I.array[t] : t, j = I ? I.array[t + 1] : t + 1, k = I ? I.array[t + 2] : t + 2;
        if (U && !(U.getX(i) > .5 && U.getX(i) < .75 && U.getY(i) < .5)) continue; // листья не царапаем, только ствол
        if (still) { // предмет уже стоит на месте: сразу отбрасываем далёкие треугольники
          const x0 = arr[i * 3], x1 = arr[j * 3], x2 = arr[k * 3]; if (min(x0, x1, x2) > p[0] + R || max(x0, x1, x2) < p[0] - R) continue;
          const z0 = arr[i * 3 + 2], z1 = arr[j * 3 + 2], z2 = arr[k * 3 + 2]; if (min(z0, z1, z2) > p[2] + R || max(z0, z1, z2) < p[2] - R) continue;
          const y0 = arr[i * 3 + 1], y1 = arr[j * 3 + 1], y2 = arr[k * 3 + 1]; if (min(y0, y1, y2) > p[1] + R || max(y0, y1, y2) < p[1] - R) continue;
          out.push({ v: [[x0, y0, z0], [x1, y1, z1], [x2, y2, z2]], mat, color: color(i) }); continue;
        }
        a.fromBufferAttribute(P, i).applyMatrix4(M); b.fromBufferAttribute(P, j).applyMatrix4(M); c.fromBufferAttribute(P, k).applyMatrix4(M);
        if (min(a.x, b.x, c.x) > p[0] + R || max(a.x, b.x, c.x) < p[0] - R || min(a.y, b.y, c.y) > p[1] + R || max(a.y, b.y, c.y) < p[1] - R || min(a.z, b.z, c.z) > p[2] + R || max(a.z, b.z, c.z) < p[2] - R) continue;
        out.push({ v: [a.toArray(), b.toArray(), c.toArray()], mat, color: color(i) });
      }
    };
    const look = m => {
      const mat = Array.isArray(m.material) ? m.material[0] : m.material, G = m.geometry; if (!mat || mat.isShaderMaterial || mat.name === 'land' || m.userData.skip || (mat.transparent && mat.name !== 'glass') || !G?.attributes.position) return;
      if (m.isInstancedMesh) { // много одинаковых предметов: берём только те, что рядом
        if (!G.boundingSphere) G.computeBoundingSphere(); const r = G.boundingSphere, E = m.instanceMatrix.array;
        for (let i = 0; i < m.count; i++) { const o = i * 16, s = hypot(E[o], E[o + 1], E[o + 2]) || 1; if (hypot(E[o + 12] - p[0], E[o + 14] - p[2]) > (r.radius + r.center.length()) * s + R) continue; M.fromArray(E, o).premultiply(m.matrixWorld); take(m, mat, true); }
        return;
      }
      if (!G.boundingSphere) G.computeBoundingSphere(); e.copy(G.boundingSphere.center).applyMatrix4(m.matrixWorld); const s = m.matrixWorld.getMaxScaleOnAxis(); if (hypot(e.x - p[0], e.y - p[1], e.z - p[2]) > G.boundingSphere.radius * s + R) return;
      M.copy(m.matrixWorld); take(m, mat, false);
    };
    for (const o of scene.children) { if (!o.visible || o.userData.skip) continue; if (o.isMesh) look(o); else if (o.isGroup && o.userData.solid) o.traverseVisible(m => m.isMesh && look(m)); } // solid — группа, которую тоже можно поцарапать
    return out;
  }
  // куда попадает луч удара: из точки o в сторону d
  const ray = new T.Ray(), hitAt = new T.Vector3();
  function surface(p, o, d) {
    const list = around(p); ray.origin.set(...o); ray.direction.set(...d); let best = null, far = 1e9;
    for (const t of list) { if (t.mat.name === 'glass') continue; a.set(...t.v[0]); b.set(...t.v[1]); c.set(...t.v[2]); if (!ray.intersectTriangle(a, b, c, t.mat.side !== T.DoubleSide, hitAt)) continue; const l = hitAt.distanceTo(ray.origin); if (l < far) { far = l; T.Triangle.getNormal(a, b, c, e); if (e.dot(ray.direction) > 0) e.negate(); best = { p: hitAt.toArray(), n: e.toArray(), kind: kindOf(t.mat), color: t.color }; } }
    return { list, best };
  }

  /* ---------- царапины ---------- */
  const SCRATCH = (() => {
    const cv = document.createElement('canvas'); cv.width = cv.height = 128; const g = cv.getContext('2d'); g.lineCap = 'round';
    for (let i = 0; i < 4; i++) {
      const x = 34 + i * 20, top = 14 + abs(i - 1.5) * 9, end = 112 - abs(i - 1.5) * 10;
      for (const [color, w, o] of [['rgba(255,226,176,.75)', 7, 1.6], ['rgba(28,14,6,.95)', 4.6, 0]]) {
        for (let k = 0; k < 20; k++) { const t = k / 20, u = (k + 1) / 20, at = v => [x + o + 16 - 32 * v + 7 * sin(v * PI), mix(top, end, v)]; g.strokeStyle = color; g.lineWidth = w * (.25 + sin((t + .025) * PI)); g.beginPath(); g.moveTo(...at(t)); g.lineTo(...at(u)); g.stroke(); }
      }
    }
    const t = new T.CanvasTexture(cv); t.colorSpace = T.SRGBColorSpace; return t;
  })();
  // такая же царапина, но белая: после огненных когтей она сначала светится
  const HOT = (() => { const cv = document.createElement('canvas'); cv.width = cv.height = 128; const g = cv.getContext('2d'); g.drawImage(SCRATCH.image, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = '#fff'; g.fillRect(0, 0, 128, 128); return new T.CanvasTexture(cv); })();
  const SIZE = .42, HALF = SIZE / 2, DEEP = .17, LIFE = 14; // DEEP — насколько глубоко наклейка огибает предмет
  const marks = Array.from({ length: 24 }, () => { const m = new T.Mesh(new T.BufferGeometry(), new T.MeshBasicMaterial({ map: SCRATCH, transparent: true, depthWrite: false, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 })); m.visible = false; m.frustumCulled = false; m.userData = { age: 99, skip: true }; scene.add(m); return m; });
  let nextMark = 0;
  // отрезаем от многоугольника всё, что вылезло за край k·axis ≤ h
  const cut = (poly, axis, k, h) => { const out = []; for (let i = 0; i < poly.length; i++) { const A = poly[i], B = poly[(i + 1) % poly.length], x = h - k * A[axis], y = h - k * B[axis]; if (x >= 0) out.push(A); if (x >= 0 !== y >= 0) { const t = x / (x - y); out.push(A.map((v, j) => v + (B[j] - v) * t)); } } return out; };
  function scratch({ list, best }, mirror, hot) {
    if (!best || best.kind === 'cloth' || abs(best.n[1]) > .8) return false;
    const N = e.set(...best.n).normalize(), X = a.set(0, 1, 0).cross(N).normalize().toArray(), Z = N.toArray(), Y = b.set(...Z).cross(c.set(...X)).toArray(), P = [], U = [], dot = (v, w) => v[0] * w[0] + v[1] * w[1] + v[2] * w[2], sub = v => [v[0] - best.p[0], v[1] - best.p[1], v[2] - best.p[2]];
    for (const t of list) {
      if (t.mat.name === 'glass') continue; a.set(...t.v[0]); b.set(...t.v[1]); c.set(...t.v[2]); T.Triangle.getNormal(a, b, c, f); let face = f.x * Z[0] + f.y * Z[1] + f.z * Z[2]; if (t.mat.side === T.DoubleSide && face < 0) { f.negate(); face = -face; } if (face < .2) continue; // сбоку и сзади не рисуем
      let poly = t.v.map(v => { const s = sub(v); return [dot(s, X), dot(s, Y), dot(s, Z)]; }); for (const [axis, k, h] of [[0, 1, HALF], [0, -1, HALF], [1, 1, HALF], [1, -1, HALF], [2, 1, DEEP], [2, -1, DEEP]]) { poly = cut(poly, axis, k, h); if (poly.length < 3) break; } if (poly.length < 3) continue;
      const at = v => { for (let i = 0; i < 3; i++) P.push(best.p[i] + X[i] * v[0] + Y[i] * v[1] + Z[i] * v[2] + [f.x, f.y, f.z][i] * .006); U.push(.5 + mirror * v[0] / SIZE, .5 + v[1] / SIZE); };
      for (let i = 2; i < poly.length; i++) { at(poly[0]); at(poly[i - 1]); at(poly[i]); }
    }
    if (!P.length) return false; const m = marks[nextMark++ % marks.length]; m.geometry.dispose(); m.geometry = new T.BufferGeometry(); m.geometry.setAttribute('position', new T.Float32BufferAttribute(P, 3)); m.geometry.setAttribute('uv', new T.Float32BufferAttribute(U, 2));
    m.visible = true; m.userData.age = 0; m.userData.hot = hot; m.material.map = hot ? HOT : SCRATCH; m.material.color.set('#fff'); return true;
  }

  /* ---------- кусочки ---------- */
  const many = (n, mat) => { const m = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1), mat, n), col = new T.Color(); for (let i = 0; i < n; i++) m.setColorAt(i, col); m.frustumCulled = false; m.userData.skip = true; scene.add(m); return { m, next: 0, list: Array.from({ length: n }, () => ({ p: new T.Vector3(0, -99, 0), v: new T.Vector3(), r: new T.Euler(), s: [0, 0, 0], age: 9, life: 1, fall: 12, drag: 0 })) }; };
  const bits = many(70, new T.MeshLambertMaterial()), sparks = many(60, new T.MeshBasicMaterial({ toneMapped: false })), paint = new T.Color(), box = new T.Object3D(), to = new T.Vector3();
  function throwOne(pool, p, color, v, s, o) { const i = pool.next++ % pool.list.length, k = pool.list[i]; Object.assign(k, { age: 0, s, life: 1.4, fall: 12, drag: 0, ...o }); k.p.set(...p); k.v.set(...v); k.r.set(q() * 6, q() * 6, q() * 6); pool.m.setColorAt(i, color); pool.m.instanceColor.needsUpdate = true; }
  // p — куда попали, n — куда смотрит поверхность, kind — из чего она, color — её цвет
  function fly(p, n, kind = 'wood', color = null, strong = false) {
    const S = STUFF[kind] || STUFF.wood, count = Math.round(S.n * (strong ? 1.5 : 1));
    for (let i = 0; i < count; i++) {
      if (S.own && color) paint.setRGB(...color).multiplyScalar(.8 + random() * .5); else paint.set((S.colors || STUFF.paint.colors || ['#b9b2a4'])[i % (S.colors?.length || 1)]);
      const at = [p[0] + q() * .2, p[1] + q() * .22, p[2] + q() * .2], push = 1 + random() * 1.6;
      if (S.spark) { paint.multiplyScalar(1.6); throwOne(sparks, [p[0] + q() * .08, p[1] + q() * .12, p[2] + q() * .08], paint, [n[0] * push * 2 + q() * 5, .4 + random() * 3.4, n[2] * push * 2 + q() * 5], [.05 + random() * .07, .007, .007], { life: .28 + random() * .4, fall: 9 }); }
      else throwOne(bits, at, paint, [n[0] * push + q() * 2, 1 + random() * 2.2, n[2] * push + q() * 2], S.size.map(v => v * (.6 + random() * .9)), { fall: S.fall ?? 12, drag: S.drag ?? 0, life: S.life ?? 1.4 });
    }
    for (let i = 0; i < (S.leaves || 0); i++) { paint.set(['#5f7a34', '#7f9a45', '#4c6630'][i % 3]); throwOne(bits, [p[0] + q() * 1.6, p[1] + 1.4 + random(), p[2] + q() * 1.6], paint, [q(), -.2, q()], [.07, .004, .045], { fall: 1.5, drag: 1.6, life: 3 }); } // с дерева осыпается пара листьев
    if (S.dust) dust(p[0], p[1] - .1, p[2], strong ? 8 : 5, .7, S.dust);
  }
  function update(dt) {
    for (const pool of [bits, sparks]) {
      const hot = pool === sparks; pool.list.forEach((k, i) => {
        k.age += dt; const on = k.age < k.life;
        if (on) { k.v.y -= k.fall * dt; if (k.drag) k.v.multiplyScalar(Math.exp(-k.drag * dt)); k.p.addScaledVector(k.v, dt); const y = floorAt(k.p.x, k.p.z, k.p.y + .1) + .01; if (k.p.y < y) { k.p.y = y; k.v.set(k.v.x * .3, -k.v.y * (hot ? .45 : .25), k.v.z * .3); } else if (!hot) { k.r.x += dt * (k.drag ? 3 : 9); k.r.z += dt * (k.drag ? 2 : 7); } }
        box.position.copy(k.p); if (hot) { box.quaternion.setFromUnitVectors(to.set(1, 0, 0), e.copy(k.v).normalize()); } else box.rotation.copy(k.r); const s = on ? min(1, (k.life - k.age) * 4 / (hot ? k.life : 1)) : 0; box.scale.set(k.s[0] * s, k.s[1] * s, k.s[2] * s); box.updateMatrix(); pool.m.setMatrixAt(i, box.matrix);
      }); pool.m.instanceMatrix.needsUpdate = true;
    }
    for (const m of marks) if (m.visible) { const u = m.userData; u.age += dt; m.material.opacity = clamp((LIFE - u.age) / 3, 0, 1); if (u.hot) { const k = u.age / 2.6; if (k < 1) m.material.color.setRGB(1, .75 * (1 - k) ** 2 + .02, .3 * (1 - k) ** 5).multiplyScalar(1 - k * .75); else { u.hot = false; m.material.map = SCRATCH; m.material.color.set('#fff'); } } m.visible = u.age < LIFE; }
  }
  return { marks, bits, sparks, surface, scratch, fly, update, STUFF };
};
