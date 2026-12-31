// Тренировочная площадка: пол, ящики и полицейская зона. Небо и солнце лежат в sky.js, а большой остров в island.js.
// Вернёт сцену и список BOXES: по нему игра понимает, где можно стоять и куда нельзя пройти.
window.makeWorld = (T, SUN) => {
  const scene = new T.Scene();
  const BOXES = []; // каждый: { x0, x1, y0, y1, z0, z1 }

  let seed = 11;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

  const { sun, bakeSky } = window.makeSky(T, SUN, scene);

  /* ---------- рисуем текстуры сами, без картинок ---------- */
  function texture(size, draw) {
    const c = document.createElement('canvas');
    c.width = c.height = size;
    draw(c.getContext('2d'), size);
    const t = new T.CanvasTexture(c);
    t.wrapS = t.wrapT = T.RepeatWrapping;
    t.anisotropy = 4;
    return t;
  }
  // дерево: много тонких волнистых линий и несколько сучков
  const drawWood = (g, n) => {
    g.fillStyle = '#d0d0d0'; g.fillRect(0, 0, n, n);
    for (let i = 0; i < 520; i++) {
      const y = rnd() * n, v = Math.floor(70 + rnd() * 185), a = rnd() * 3, amp = 1 + rnd() * 4;
      g.strokeStyle = `rgba(${v},${v},${v},${.08 + rnd() * .22})`; g.lineWidth = .6 + rnd() * 2.4;
      g.beginPath();
      for (let x = 0; x <= n; x += 16) g.lineTo(x, y + Math.sin(x / n * Math.PI * 2 + a) * amp);
      g.stroke();
    }
    for (let i = 0; i < 5; i++) {
      const x = 40 + rnd() * (n - 80), y = 40 + rnd() * (n - 80);
      for (let r = 11; r > 0; r -= 2) { g.fillStyle = `rgba(${40 + r * 9},${36 + r * 8},${32 + r * 8},.5)`; g.beginPath(); g.ellipse(x, y, r * 1.8, r * .8, 0, 0, 7); g.fill(); }
    }
  };
  // камень: пятна и крапинки
  const drawStone = (g, n) => {
    g.fillStyle = '#c4c4c4'; g.fillRect(0, 0, n, n);
    for (let i = 0; i < 9000; i++) {
      const v = Math.floor(110 + rnd() * 145), r = rnd() * rnd() * 5 + .5;
      g.fillStyle = `rgba(${v},${v},${v},${.12 + rnd() * .25})`; g.beginPath(); g.arc(rnd() * n, rnd() * n, r, 0, 7); g.fill();
    }
  };
  const solid = (draw, bump) => {
    const map = texture(512, draw);
    const color = map.clone(); color.colorSpace = T.SRGBColorSpace;
    return new T.MeshLambertMaterial({ map: color, ...(bump ? { bumpMap: map, bumpScale: bump } : {}), vertexColors: true });
  };

  /* ---------- склеиваем много досок в одну фигуру: так видеокарте легче ---------- */
  class Builder {
    constructor(scale) { this.P = []; this.N = []; this.U = []; this.C = []; this.I = []; this.scale = scale; }
    // центр, размеры, цвет, поворот
    box(c, s, color, q) {
      const col = new T.Color(color), shift = [rnd() * 9, rnd() * 9], v = new T.Vector3(), n = new T.Vector3();
      const e = Math.min(.018, Math.min(...s) * .22); // фаска: чуть срезанный край блестит на солнце
      for (let a = 0; a < 3; a++) for (const d of [-1, 1]) {
        let b = (a + 1) % 3, k = (a + 2) % 3;
        if (s[k] > s[b]) [b, k] = [k, b];
        const base = this.P.length / 3;
        const rim = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
        for (const inner of [1, 0]) for (const [x, y] of rim) {
          const p = [0, 0, 0], m = [0, 0, 0];
          p[a] = d * (s[a] / 2 - (inner ? 0 : e * .7)); m[a] = d;
          p[b] = x * (s[b] / 2 - (inner ? e : 0)); p[k] = y * (s[k] / 2 - (inner ? e : 0));
          if (!inner) { m[b] = x * .7; m[k] = y * .7; }
          v.set(...p); n.set(...m).normalize();
          if (q) { v.applyQuaternion(q); n.applyQuaternion(q); }
          this.P.push(v.x + c[0], v.y + c[1], v.z + c[2]); this.N.push(n.x, n.y, n.z);
          this.U.push(p[b] * this.scale + shift[0], p[k] * this.scale + shift[1]);
          const w = inner ? 1 : .72; this.C.push(col.r * w, col.g * w, col.b * w);
        }
        const tri = (i, j, l) => {
          const g = z => new T.Vector3().fromArray(this.P, (base + z) * 3), A = g(i), face = g(j).sub(A).cross(g(l).sub(A));
          face.dot(new T.Vector3().fromArray(this.N, (base + i) * 3)) < 0 ? this.I.push(base + i, base + l, base + j) : this.I.push(base + i, base + j, base + l);
        };
        tri(0, 1, 2); tri(0, 2, 3);
        for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; tri(i, j, j + 4); tri(i, j + 4, i + 4); }
      }
    }
    mesh(material) {
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.Float32BufferAttribute(this.P, 3));
      g.setAttribute('normal', new T.Float32BufferAttribute(this.N, 3));
      g.setAttribute('uv', new T.Float32BufferAttribute(this.U, 2));
      g.setAttribute('color', new T.Float32BufferAttribute(this.C, 3));
      g.setIndex(this.I);
      const m = new T.Mesh(g, material);
      m.castShadow = m.receiveShadow = true;
      scene.add(m);
      return m;
    }
  }
  const wood = new Builder(.55), stone = new Builder(.35), metal = new Builder(1);
  const solidBox = (x, y, z, w, h, d) => BOXES.push({ x0: x - w / 2, x1: x + w / 2, y0: y, y1: y + h, z0: z - d / 2, z1: z + d / 2 });
  const shade = (hex, k) => '#' + new T.Color(hex).multiplyScalar(k * (.86 + rnd() * .28)).getHexString();

  /* ---------- площадка ---------- */
  const HALF = 16, TILE = 2;
  for (let x = -HALF + 1; x < HALF; x += TILE) for (let z = -HALF + 1; z < HALF; z += TILE)
    stone.box([x, -.15 - rnd() * .006, z], [TILE - .035, .3, TILE - .035], shade((x + z) / 2 % 2 ? '#b9a78c' : '#a3957f', 1));
  stone.box([0, -.75, 0], [HALF * 2 - .1, .95, HALF * 2 - .1], '#5d564d');
  BOXES.push({ x0: -HALF, x1: HALF, y0: -1.2, y1: 0, z0: -HALF, z1: HALF });
  // деревянный бортик, чтобы не упасть случайно
  const RIM = .24;
  for (const s of [-1, 1]) for (let i = 0; i < 8; i++) {
    const p = -HALF + 2 + i * 4;
    wood.box([p, RIM / 2, s * (HALF - .15)], [3.96, RIM, .3], shade('#7c5230', 1));
    wood.box([s * (HALF - .15), RIM / 2, p], [.3, RIM, 3.96], shade('#7c5230', 1));
  }
  solidBox(0, 0, HALF - .15, HALF * 2, RIM, .3); solidBox(0, 0, -HALF + .15, HALF * 2, RIM, .3);
  solidBox(HALF - .15, 0, 0, .3, RIM, HALF * 2); solidBox(-HALF + .15, 0, 0, .3, RIM, HALF * 2);

  /* ---------- ящик: доски, рама и железные уголки ---------- */
  function crate(x, y, z, s, color = '#b27a42') {
    const h = s / 2, b = Math.min(.13, s * .13), n = Math.round(s / .24), w = (s - .04) / n;
    wood.box([x, y + h, z], [s - .1, s - .06, s - .1], '#2a1c10');
    for (let i = 0; i < n; i++) {
      const o = -h + .02 + w * (i + .5);
      for (const d of [-1, 1]) {
        wood.box([x + o, y + h, z + d * (h - .045)], [w - .014, s - .06, .035], shade(color, 1));
        wood.box([x + d * (h - .045), y + h, z + o], [.035, s - .06, w - .014], shade(color, 1));
      }
      wood.box([x + o, y + s - .04, z], [w - .014, .045, s - .05], shade(color, 1.08));
    }
    const frame = () => shade(color, .74), t = .05;
    for (const d of [-1, 1]) {
      for (const q of [b / 2, s - b / 2]) {
        wood.box([x, y + q, z + d * (h - t / 2 + .004)], [s, b, t], frame());
        wood.box([x + d * (h - t / 2 + .004), y + q, z], [t, b, s], frame());
      }
      for (const e of [-1, 1]) {
        wood.box([x + e * (h - b / 2), y + h, z + d * (h - t / 2 + .002)], [b, s - b * 2, t], frame());
        wood.box([x + d * (h - t / 2 + .002), y + h, z + e * (h - b / 2)], [t, s - b * 2, b], frame());
      }
      const len = (s - b * 2) * 1.36, turn = new T.Quaternion();
      wood.box([x, y + h, z + d * (h - .026)], [len, b * .9, .03], frame(), turn.clone().setFromAxisAngle(new T.Vector3(0, 0, 1), d * Math.PI / 4));
      wood.box([x + d * (h - .026), y + h, z], [.03, b * .9, len], frame(), turn.clone().setFromAxisAngle(new T.Vector3(1, 0, 0), d * Math.PI / 4));
      for (const e of [-1, 1]) for (const q of [0, 1]) metal.box([x + d * (h - .055), y + (q ? s - .055 : .055), z + e * (h - .055)], [.125, .125, .125], '#4d5157');
    }
    solidBox(x, y, z, s, s, s);
  }
  const RED = '#a8432f', BLUE = '#3f7590', YELLOW = '#c99a35';
  // лесенка из ящиков
  crate(-3.5, 0, -4, .8); crate(-4.6, 0, -4.9, 1.2, BLUE); crate(-6.4, 0, -5.4, 1.4); crate(-6.4, 1.4, -5.4, 1, YELLOW);
  // башня
  crate(4.2, 0, -5, 1.4, RED); crate(5.7, 0, -5.1, 1.4); crate(5.1, 0, -6.6, 1.4, BLUE); crate(5.7, 1.4, -5.1, 1.2); crate(5.3, 1.4, -6.5, 1.3, YELLOW); crate(5.4, 2.7, -6.5, 1.1, RED);
  // дорожка для прыжков с разбега
  crate(-7, 0, 8, 1); crate(-4.4, 0, 8.8, 1.1, RED); crate(-1.6, 0, 8.4, 1.2); crate(1.6, 0, 9, 1.3, BLUE); crate(5.2, 0, 8.6, 1.4, YELLOW);
  // одиночные
  crate(9.5, 0, -.5, .8); crate(-10, 0, -.5, 1.2); crate(-9.3, 0, .9, .7, YELLOW); crate(10.5, 0, 9.5, 1.3);

  /* ---------- полицейская зона: полоса на полу, столбики с мигалками и будка ---------- */
  const ZONE = { x0: -6.5, x1: 6.5, z0: -15.4, z1: -8 };
  const paint = new Builder(1), lamps = [];
  for (const [a, b, along] of [[ZONE.x0, ZONE.x1, 'x'], [ZONE.z0, ZONE.z1, 'z']]) for (const side of [0, 1]) {
    const n = Math.round((b - a) / .5), w = (b - a) / n;
    for (let i = 0; i < n; i++) {
      const p = a + w * (i + .5), color = i % 2 ? '#e9edf2' : '#1f56b8';
      if (along === 'x') paint.box([p, .004, side ? ZONE.z1 : ZONE.z0], [w, .012, .16], color); else paint.box([side ? ZONE.x1 : ZONE.x0, .004, p], [.16, .012, w], color);
    }
  }
  for (const x of [ZONE.x0, ZONE.x1]) for (const z of [ZONE.z0, ZONE.z1]) {
    paint.box([x, .04, z], [.34, .08, .34], '#22262d');
    for (let i = 0; i < 4; i++) paint.box([x, .17 + i * .18, z], [.13, .18, .13], i % 2 ? '#e9edf2' : '#1f56b8');
    const lamp = new T.Mesh(new T.SphereGeometry(.09, 18, 12), new T.MeshLambertMaterial({ color: '#123a8a', emissive: '#2f7bff' }));
    lamp.position.set(x, .84, z); lamp.scale.y = 1.15; scene.add(lamp); lamps.push(lamp);
    solidBox(x, 0, z, .2, .9, .2);
  }
  // будка: стены из досок, вход спереди, плоская крыша
  const BX = 4.3, BZ = -14, BW = 1.9, BD = 1.7, BH = 1.35, HOUSE = '#3a5f94';
  for (let i = 0; i < 6; i++) {
    const y = .1 + i * .22, c = () => shade(HOUSE, 1);
    for (const s of [-1, 1]) wood.box([BX + s * (BW / 2 - .04), y + .06, BZ], [.07, .21, BD], c());
    wood.box([BX, y + .06, BZ - BD / 2 + .04], [BW - .1, .21, .07], c());
    if (y > .95) wood.box([BX, y + .06, BZ + BD / 2 - .04], [BW - .1, .21, .07], c());
    else for (const s of [-1, 1]) wood.box([BX + s * (BW / 2 - .27), y + .06, BZ + BD / 2 - .04], [.44, .21, .07], c());
  }
  wood.box([BX, .5, BZ - .1], [BW - .3, .9, BD - .4], '#0b0d10'); // темнота внутри
  wood.box([BX, BH + .04, BZ + .04], [BW + .24, .1, BD + .3], '#22364f');
  for (const s of [-1, 1]) wood.box([BX + s * .53, .52, BZ + BD / 2 + .01], [.08, 1.04, .06], '#e9edf2');
  wood.box([BX, 1.04, BZ + BD / 2 + .01], [1.14, .08, .06], '#e9edf2');
  solidBox(BX, 0, BZ, BW, BH + .09, BD); const booth = BOXES[BOXES.length - 1];
  {
    const c = document.createElement('canvas'); c.width = 512; c.height = 96; const g = c.getContext('2d');
    g.fillStyle = '#17336b'; g.fillRect(0, 0, 512, 96); g.fillStyle = '#fff'; g.font = '800 68px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('ПОЛИЦИЯ', 256, 52);
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4;
    const sign = new T.Mesh(new T.PlaneGeometry(1.3, .23), new T.MeshLambertMaterial({ map: t })); sign.position.set(BX, 1.2, BZ + BD / 2 + .01); scene.add(sign);
  }
  paint.mesh(new T.MeshLambertMaterial({ vertexColors: true })).castShadow = false;

  wood.mesh(solid(drawWood, 1.1));
  stone.mesh(solid(drawStone, 0));
  metal.mesh(new T.MeshStandardMaterial({ vertexColors: true, metalness: .85, roughness: .42 }));

  return {
    scene, BOXES, sun, ZONE, booth,
    // мигалки мигают по очереди
    blink(time) { lamps.forEach((l, i) => l.material.emissiveIntensity = (time * 2.2 + (i % 2) * .5) % 1 < .5 ? 2.6 : .15); },
    bakeSky,
  };
};
