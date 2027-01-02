// Тёмный закоулок за магазином «Рыбный пир»: стены, хлам, мигающая лампа и пар. Здесь начинается квест Алекса (quest.js).
// has — стоит ли точка в закоулке. Войти можно через проход с улицы или по узкой дорожке между многоэтажками
window.ALLEY = { x0: 19.8, x1: 38.5, z0: 152.2, z1: 159.7, y: 2.6, has(x, z, pad = 0) { return x > this.x0 - pad && x < this.x1 + pad && z > this.z0 - pad && z < this.z1 + pad; } };

window.buildAlley = (T, K) => {
  const { PI, sin, cos, min, max, hypot } = Math, A = window.ALLEY, CX = 30, CZ = 156, X = x => x - CX, Z = z => z - CZ; // X и Z: из места на острове в место внутри закоулка
  const BRICK = '#6b4d40', CAP = '#57524c', list = [], vents = [];
  K.aside(7171, 0, () => {
    const { box, cyl, ball, ring, tiny, rnd } = K, S = K.site(CX, CZ);
    // стены: [от x, от z, до x, до z]
    for (const [x0, z0, x1, z1] of [[19.7, 159.9, 38.85, 159.9], [38.7, 151.85, 38.7, 159.75], [34.65, 152, 38.55, 152], [19.7, 152, 21.8, 152], [24.4, 152, 26.55, 152]]) {
      const w = max(.3, x1 - x0), d = max(.3, z1 - z0), x = X((x0 + x1) / 2), z = Z((z0 + z1) / 2); S.box('brick', BRICK, x, -.1, z, w, 2.8, d, true).box('plain', CAP, x, 2.7, z, w + .1, .1, d + .1);
    }
    for (const x of [21.8, 24.4]) S.box('brick', '#5a4036', X(x), -.1, Z(152), .42, 3.1, .42, true).box('plain', CAP, X(x), 3, Z(152), .54, .1, .54); // столбы у входа
    tiny(() => {
      // мусорные баки
      for (const [x, z, c, open] of [[28.1, 153, '#3d4f47', 0], [37.7, 157.9, '#4a4f56', 1]]) { const side = x > 35, w = side ? .95 : 1.7, d = side ? 1.7 : .95; S.box('steel', c, X(x), .1, Z(z), w, .95, d).solid(X(x), 0, Z(z), w, 1.12, d); S.put('steel', box(w + .08, .07, d + .08), '#2e3a36', [X(x) + (open ? .28 : 0), open ? 1.3 : 1.09, Z(z)], { r: [0, 0, open ? -.9 : 0] }); for (const a of [-1, 1]) for (const b of [-1, 1]) S.put('plain', cyl(.07, .07, .06, 8), '#1d1f21', [X(x) + a * (w / 2 - .12), .06, Z(z) + b * (d / 2 - .12)], { r: [PI / 2, 0, 0] }); }
      // чёрные мешки, бочка, шины
      for (const [x, z, s] of [[29.5, 153, .34], [29.95, 152.95, .26], [37.9, 156.5, .33], [25.2, 159.2, .36], [25.8, 159.35, .28]]) S.put('plain', ball(1, 9), '#23262a', [X(x), s * .75, Z(z)], { s: [s, s * .85, s] }).put('plain', cyl(.02, .07, .14, 6), '#23262a', [X(x), s * 1.6, Z(z)]).round(X(x), 0, Z(z), s * .8, s * 1.3);
      S.put('steel', cyl(.34, .34, .95, 16), '#7a4630', [X(27.3), .48, Z(159.2)]).round(X(27.3), 0, Z(159.2), .34, .95); for (const y of [.3, .66]) S.put('steel', ring(.345, .02, 18, 5), '#5c3424', [X(27.3), y, Z(159.2)], { r: [PI / 2, 0, 0] });
      for (const [y, a] of [[.11, 0], [.33, .1]]) S.put('plain', ring(.33, .12, 20, 8), '#1f2022', [X(21 + a), y, Z(159)], { r: [PI / 2, 0, 0] }); S.round(X(21), 0, Z(159), .44, .45);
      // ящики из-под рыбы у задней двери магазина: из-за них и вышла ссора
      const crate = (x, y, z, r, full) => { const c = ['#8d7558', '#80694e', '#97805f'][Math.floor(rnd() * 3)]; for (const s of [-1, 1]) { for (const q of [.1, .28]) { S.put('wood', box(.86, .13, .03), c, [X(x) + sin(r) * s * .28, y + q, Z(z) + cos(r) * s * .28], { r: [0, r, 0] }); S.put('wood', box(.03, .13, .56), c, [X(x) + cos(r) * s * .42, y + q, Z(z) - sin(r) * s * .42], { r: [0, r, 0] }); } } S.put('wood', box(.84, .03, .54), '#5e4d3a', [X(x), y + .03, Z(z)], { r: [0, r, 0] });
        if (full) for (let i = 0; i < 5; i++) { const a = r + .2 * (rnd() - .5), u = (i - 2) * .15; S.put('plain', ball(1, 8), i % 2 ? '#8fa3ad' : '#7d929e', [X(x) + cos(a) * u, y + .3, Z(z) - sin(a) * u], { s: [.06, .05, .2], r: [0, a, 0] }).put('plain', cyl(.005, .08, .12, 4), '#8fa3ad', [X(x) + cos(a) * u + sin(a) * .24, y + .3, Z(z) - sin(a) * u + cos(a) * .24], { r: [-PI / 2, 0, 0], s: [1, 1, .3] }); } };
      crate(33.9, 0, 152.85, .05, 0); crate(33.9, .38, 152.85, -.08, 1); crate(34.95, 0, 152.9, .2, 1); S.solid(X(33.9), 0, Z(152.85), .9, .78, .6).solid(X(34.95), 0, Z(152.9), .95, .38, .7); crate(37.7, 0, 153.2, .6, 0); S.solid(X(37.7), 0, Z(153.2), .95, .38, .95);
      // рыбий скелет на земле
      S.put('plain', box(.34, .012, .016), '#d9d4c4', [X(32.3), .02, Z(157.7)], { r: [0, .5, 0], ao: false }); for (let i = 0; i < 5; i++) S.put('plain', box(.014, .012, .17 - i * .022), '#d9d4c4', [X(32.3) + cos(.5) * (i * .055 - .1), .022, Z(157.7) - sin(.5) * (i * .055 - .1)], { r: [0, .5, 0], ao: false }); S.put('plain', ball(.055, 8), '#d9d4c4', [X(32.3) - cos(.5) * .2, .03, Z(157.7) + sin(.5) * .2], { s: [1.2, .5, 1], ao: false });
      // доски у стены, картон, обрывки бумаги
      for (const [x, r, h] of [[35.2, .16, 1.9], [35.5, -.1, 1.6], [35.75, .05, 2.1]]) S.put('wood', box(.17, h, .03), '#6f5d49', [X(x), h / 2 - .02, Z(159.56)], { r: [-.13, 0, r] });
      S.put('plain', box(1.5, .03, 1), '#8a7455', [X(23.2), .02, Z(158.7)], { r: [0, .3, 0], ao: false }); for (let i = 0; i < 12; i++) S.put('plain', box(.16, .008, .22), ['#b9b3a2', '#a39c8a', '#c4beb0'][i % 3], [X(21 + rnd() * 16.5), .012 + i * .0006, Z(153.6 + rnd() * 5.4)], { r: [0, rnd() * 3, 0], ao: false });
      // решётки в земле: из них идёт пар
      for (const [x, z] of [[24.6, 154.6], [36.9, 154.9]]) { S.put('plain', box(.72, .02, .72), '#15171a', [X(x), .012, Z(z)], { ao: false }); for (let i = 0; i < 6; i++) S.put('steel', box(.7, .025, .045), '#5d6266', [X(x), .028, Z(z) - .3 + i * .12], { ao: false }); vents.push([x, A.y + .05, z]); }
      // трубы на стенах, лампа над задней дверью магазина
      S.put('steel', cyl(.06, .06, 2.7, 8), '#63584d', [X(26.95), 1.35, Z(152.52)]).put('steel', cyl(.045, .045, 8.6, 8), '#63584d', [X(34.1), 2.35, Z(159.7)], { r: [0, 0, PI / 2] });
      S.put('plain', box(.06, .06, .45), '#2b2826', [X(32.2), 2.5, Z(152.62)]).put('steel', cyl(.06, .24, .16, 14), '#3c4440', [X(32.2), 2.44, Z(152.86)]);
      // верёвки с бельём над проходом
      const wash = [];
      for (const [z, y, L] of [[151.1, 3.9, [[-.9, .9, .7, '#8d9aa3'], [.2, .6, .5, '#a08a74'], [1.1, .8, .8, '#7b8a78']]], [149.2, 4.6, [[-1.2, .7, .6, '#a59d8c'], [-.1, .9, .75, '#6f7d8c'], [1.2, .6, .5, '#9a7a6c']]]]) { S.put('rope', cyl(.012, .012, 7, 5), '#8a8375', [X(23.1), y, Z(z)], { r: [0, 0, PI / 2], ao: false }); for (const [u, w, h, c] of L) wash.push([23.1 + u * 1.5, A.y + y, z, w, h, c]); } list.push(window.hangCloth(T, wash)); // само бельё качается на ветру
    });
  });

  /* рисунки на стене: лапа, косточка и надпись псов */
  {
    const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = 1024; c.height = 256; g.lineCap = g.lineJoin = 'round';
    g.translate(0, 8); g.font = '900 italic 128px system-ui, sans-serif'; g.textBaseline = 'middle'; g.save(); g.rotate(-.03); g.lineWidth = 16; g.strokeStyle = '#1c1a18'; g.strokeText('НАШ ДВОР', 30, 142); g.fillStyle = '#c9a23a'; g.fillText('НАШ ДВОР', 30, 142); g.restore();
    g.fillStyle = '#b9502f'; g.beginPath(); g.ellipse(880, 150, 46, 38, 0, 0, 7); g.fill(); for (const [a, b] of [[-58, -12], [-23, -50], [23, -50], [58, -12]]) { g.beginPath(); g.ellipse(880 + a, 138 + b, 17, 24, a * .01, 0, 7); g.fill(); }
    for (const x of [770, 800, 250, 480]) { g.fillRect(x, 180, 5, 30 + x % 40); } g.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 900; i++) { g.globalAlpha = .5; g.beginPath(); g.arc((i * 397) % 1024, (i * 131) % 256, 1 + i % 4, 0, 7); g.fill(); }
    const map = new T.CanvasTexture(c); map.colorSpace = T.SRGBColorSpace; map.anisotropy = 4; const m = new T.Mesh(new T.PlaneGeometry(5, 1.25), new T.MeshStandardMaterial({ map, transparent: true, roughness: 1, polygonOffset: true, polygonOffsetFactor: -2 })); m.position.set(30.6, A.y + 1.35, 159.74); m.rotation.y = PI; m.receiveShadow = true; list.push(m);
  }

  /* лужи: гладкие, поэтому в них отражается небо */
  {
    const wet = new T.MeshStandardMaterial({ color: '#7d8a94', roughness: .04, metalness: .95, transparent: true, opacity: .8, polygonOffset: true, polygonOffsetFactor: -2, envMapIntensity: 1.9 });
    for (const [x, z, r] of [[26.2, 156.6, .95], [30.6, 154.4, .6], [35.9, 158.6, .55], [22, 155, .5]]) { const P = [new T.Vector2()]; P.length = 0; for (let i = 0; i < 36; i++) { const a = i / 36 * 2 * PI, q = r * (1 + .18 * sin(a * 2 + x) + .1 * sin(a * 3 + z) + .05 * sin(a * 5)); P.push(new T.Vector2(cos(a) * q * 1.25, sin(a) * q * .8)); } const m = new T.Mesh(new T.ShapeGeometry(new T.Shape(P)), wet); m.rotation.x = -PI / 2; m.position.set(x, A.y + .015, z); m.receiveShadow = true; list.push(m); }
  }

  /* пар: мягкие облачка поднимаются и тают */
  const puffs = []; {
    const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), q = g.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, 'rgba(255,255,255,.9)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); const map = new T.CanvasTexture(c);
    for (const v of vents) for (let i = 0; i < 7; i++) { const s = new T.Sprite(new T.SpriteMaterial({ map, color: '#aab2b8', transparent: true, depthWrite: false, opacity: 0 })); s.visible = false; list.push(s); puffs.push({ s, v, p: i / 7, a: i * 2.4 }); }
  }
  const bulb = new T.Mesh(new T.SphereGeometry(.085, 12, 8), new T.MeshBasicMaterial({ color: '#ffd89a', toneMapped: false })); bulb.position.set(32.2, A.y + 2.36, 152.86); list.push(bulb);
  // старая лампа: светит, но иногда мигает
  const shine = () => { const t = performance.now() / 1000, q = t % 7.3; return (q > 5.9 && q < 6.02) || (q > 6.15 && q < 6.2) || (q > 6.5 && q < 6.75) ? .12 : .92 + .08 * sin(t * 31); };
  return {
    list, lamps: [{ x: 32.2, y: A.y + 2.15, z: 153.15, color: '#ffb765', power: 17, far: 10, first: 3, on: shine }, { x: 23.1, y: A.y + 2.4, z: 156.6, color: '#7fa8c8', power: 5, far: 8, on: () => .8 }],
    // насколько темно в точке: 0 — обычная улица, 1 — середина закоулка
    gloom(x, y, z) { if (y > A.y + 3.2) return 0; const d = max(A.x0 - x, x - A.x1, A.z0 - z, z - A.z1); return min(1, max(0, (1.5 - d) / 3)); },
    update(dt, x, z) {
      const near = hypot(x - CX, z - CZ) < 60; if (near) bulb.material.color.set('#ffd89a').multiplyScalar(.25 + .75 * shine());
      for (const q of puffs) { q.s.visible = near; if (!near) continue; q.p = (q.p + dt * .22) % 1; const k = q.p; q.s.position.set(q.v[0] + sin(q.a + k * 3) * .22 * k, q.v[1] + k * 1.9, q.v[2] + cos(q.a * 1.7 + k * 2) * .2 * k); q.s.scale.setScalar(.35 + k * 1.05); q.s.material.opacity = .2 * sin(k * PI) ** .8; }
    },
  };
};
