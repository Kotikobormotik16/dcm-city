// Как выглядят мышиная повозка и мыши и как они двигаются. Управление лежит в cart.js.
window.makeWagon = T => {
  const { sin, cos, min, max, abs, exp, PI, random, floor } = Math, clamp = (x, a = 0, b = 1) => min(b, max(a, x)), mix = (a, b, t) => a + (b - a) * t, ss = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); }, bump = (t, a, b, c, d) => ss(a, b, t) * (1 - ss(c, d, t));

  /* ---------- материалы ---------- */
  const NOISE = 'float h3(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); } float n3(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h3(i), h3(i + vec2(1, 0)), f.x), mix(h3(i + vec2(0, 1)), h3(i + vec2(1, 1)), f.x), f.y); }';
  // дерево и ткань: волокна идут вдоль доски. gr — место на детали: вдоль, поперёк и сколько волокон видно
  const grain = new T.MeshStandardMaterial({ vertexColors: true, roughness: .78 });
  grain.onBeforeCompile = o => {
    o.vertexShader = 'attribute vec3 gr; varying vec3 vG;\n' + o.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vG = gr;');
    o.fragmentShader = `varying vec3 vG; ${NOISE}\n` + o.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n float gw = n3(vec2(vG.x * 2.3, vG.y * 46.)) * .6 + n3(vec2(vG.x * 7., vG.y * 130.)) * .4, knot = smoothstep(.80, .92, n3(vec2(vG.x * 3.1 + 7., vG.y * 9.))); diffuseColor.rgb *= mix(1., (.62 + .68 * gw) * (1. - .35 * knot), vG.z);');
  };
  const metal = new T.MeshStandardMaterial({ vertexColors: true, roughness: .38, metalness: .75 }), skin = new T.MeshStandardMaterial({ vertexColors: true, roughness: .62 }), gloss = new T.MeshStandardMaterial({ color: '#0b0808', roughness: .06 });
  const glass = new T.MeshStandardMaterial({ color: '#ffd68a', emissive: '#ffae3c', emissiveIntensity: .2, roughness: .2, transparent: true, opacity: .92 });
  // шёрстка: 12 прозрачных слоёв один над другим, в каждом точки-волоски, и чем выше слой, тем они тоньше
  const LAYERS = 12, fur = new T.MeshStandardMaterial({ vertexColors: true, roughness: .95 });
  fur.onBeforeCompile = o => {
    o.vertexShader = 'attribute float layer; attribute vec2 hair; varying float vL; varying vec2 vH;\n' + o.vertexShader.replace('#include <begin_vertex>', 'float fl = .017 * layer; vec3 transformed = position + normal * fl + vec3(0., -.35, -.75) * fl * layer; vL = layer; vH = hair;');
    o.fragmentShader = `varying float vL; varying vec2 vH; ${NOISE}\n` + o.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n vec2 hc = vH + vec2(n3(vH * .13) * 1.6, 0.), hi = floor(hc), hf = fract(hc) - .5; float hr = h3(hi), long_ = .45 + .55 * hr; if (vL > .01 && (vL > long_ || length(hf) > .62 * (1. - .75 * vL / long_))) discard; diffuseColor.rgb *= (.45 + .62 * vL) * (.82 + .36 * hr);');
  };

  /* ---------- склейка деталей в одну фигуру ---------- */
  const tint = new T.Color(), m4 = new T.Matrix4(), q4 = new T.Quaternion(), eu = new T.Euler();
  function glue(list, mat = grain) { // [фигура, цвет, место, размер, поворот, сколько волокон]
    const P = [], N = [], C = [], G = [];
    for (const [g0, color, p = [0, 0, 0], s = [1, 1, 1], r = [0, 0, 0], w = 1] of list) {
      const g = g0.index ? g0.toNonIndexed() : g0.clone(), A = g.attributes.position; g0.computeBoundingBox(); const B = g0.boundingBox, size = ['x', 'y', 'z'].map((k, i) => (B.max[k] - B.min[k]) * s[i]), long = size.indexOf(max(...size)), rest = [0, 1, 2].filter(i => i !== long), seed = random() * 50;
      for (let i = 0; i < A.count; i++) { const v = [A.getX(i) * s[0], A.getY(i) * s[1], A.getZ(i) * s[2]]; G.push(v[long] + seed, v[rest[0]] + v[rest[1]] + seed * .7, w); }
      m4.compose(new T.Vector3(...p), q4.setFromEuler(eu.set(...r)), new T.Vector3(...s)); g.applyMatrix4(m4); tint.set(color); const k = .94 + .12 * random(); P.push(...g.attributes.position.array); N.push(...g.attributes.normal.array); for (let i = 0; i < A.count; i++) C.push(tint.r * k, tint.g * k, tint.b * k);
    }
    const g = new T.BufferGeometry(); for (const [n, a] of [['position', P], ['normal', N], ['color', C], ['gr', G]]) g.setAttribute(n, new T.Float32BufferAttribute(a, 3)); const m = new T.Mesh(g, mat); m.castShadow = m.receiveShadow = true; return m;
  }
  const ball = new T.SphereGeometry(1, 20, 14), pea = new T.SphereGeometry(1, 10, 8), rod = new T.CylinderGeometry(1, 1, 1, 12), cone = new T.CylinderGeometry(.72, 1, 1, 10), ring = new T.TorusGeometry(1, .1, 8, 32), strapG = new T.TorusGeometry(1, .035, 6, 36), tube = (pts, r, n = 18) => new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p => new T.Vector3(...p))), n, r, 7);
  // доска со скруглёнными краями
  const plank = (() => { const s = new T.Shape(), a = .5, b = .08; s.moveTo(-a + b, -a); s.lineTo(a - b, -a); s.quadraticCurveTo(a, -a, a, -a + b); s.lineTo(a, a - b); s.quadraticCurveTo(a, a, a - b, a); s.lineTo(-a + b, a); s.quadraticCurveTo(-a, a, -a, a - b); s.lineTo(-a, -a + b); s.quadraticCurveTo(-a, -a, -a + b, -a); const g = new T.ExtrudeGeometry(s, { depth: 1, bevelEnabled: false, curveSegments: 3 }); g.translate(0, 0, -.5); return g; })();

  /* ---------- повозка ---------- */
  const OAK = '#9a7448', OLD = '#7c5a36', DARK = '#543b26', IRON = '#6d7276', BRASS = '#d0a04a', RED = '#a93f34', LEATHER = '#6b3d26';
  function wheel() { // обод, железная шина, десять спиц и ступица
    const g = new T.Group(), L = [[ring, OAK, [0, 0, 0], [.325, .325, .42]], [rod, OLD, [0, 0, 0], [.062, .13, .062], [PI / 2, 0, 0]]]; for (let i = 0; i < 10; i++) { const a = i * PI / 5; L.push([cone, i % 2 ? OAK : OLD, [-sin(a) * .18, cos(a) * .18, 0], [.019, .27, .019], [0, 0, a]]); }
    const M = [[ring, IRON, [0, 0, 0], [.358, .358, .34]], [rod, BRASS, [0, 0, .075], [.036, .05, .036], [PI / 2, 0, 0]], [ring, IRON, [0, 0, .05], [.062, .062, .12]], [ring, IRON, [0, 0, -.05], [.062, .062, .12]]]; for (let i = 0; i < 10; i++) { const a = (i + .5) * PI / 5; M.push([pea, IRON, [sin(a) * .325, cos(a) * .325, .045], [.009, .009, .006]]); }
    const t = new T.Group(); t.rotation.y = PI / 2; t.add(glue(L), glue(M, metal)); g.add(t); return g;
  }
  function wagon() {
    const L = [], M = [], board = (c, x, y, z, w, h, d, r = [0, 0, 0]) => L.push([plank, c, [x, y, z], [w, h, d], r]), g = new T.Group();
    for (let i = 0; i < 5; i++) board(i % 2 ? OAK : OLD, -.36 + i * .18, .43, 0, .172, .035, 1.34); for (const z of [-.5, 0, .5]) board(DARK, 0, .395, z, .94, .04, .07); // пол
    for (const s of [-1, 1]) { const lean = s * -.1; for (const [y, c] of [[.53, OLD], [.655, OAK], [.78, OLD]]) board(c, s * (.475 + (y - .5) * .1), y, 0, .026, .112, 1.36 - (y - .5) * .12, [0, 0, lean]); board(DARK, s * .512, .855, -.01, .055, .035, 1.4); for (const z of [-.6, -.2, .2, .6]) { board(DARK, s * .518, .62, z, .032, .46, .055, [0, 0, lean]); for (const y of [.53, .655, .78]) M.push([pea, IRON, [s * (.538 + (y - .5) * .1), y, z], [.008, .012, .012]]); } M.push([tube([[s * .44, .35, -.45], [s * .5, .31, -.05], [s * .44, .35, .35]], .016, 12), IRON], [tube([[s * .44, .37, -.3], [s * .5, .335, -.05], [s * .44, .37, .2]], .014, 12), IRON]); } // борта и рессоры
    for (const [y, c] of [[.53, OAK], [.655, OLD], [.78, OAK], [.9, OLD]]) board(c, 0, y, -.685 - (y - .5) * .08, 1, .112, .026, [.08, 0, 0]); board(DARK, 0, .97, -.725, 1.02, .04, .055); for (const [y, c] of [[.53, OLD], [.64, OAK]]) board(c, 0, y, .68, .98, .1, .026); // спинка и передок
    for (const x of [-.497, .497]) for (const z of [-.685, .675]) { board(DARK, x, z < 0 ? .67 : .57, z, .05, z < 0 ? .64 : .4, .05); for (const y of [.52, .66]) M.push([plank, IRON, [x * 1.02, y, z * 1.012], [.062, .022, .062]]); }
    L.push([rod, DARK, [0, .37, -.05], [.03, 1.1, .03], [0, 0, PI / 2]], [rod, OLD, [0, .37, 1.13], [.027, 1.3, .027], [PI / 2 - .04, 0, 0]], [rod, DARK, [0, .365, 1.34], [.02, .84, .02], [0, 0, PI / 2]]); M.push([ring, IRON, [0, .358, 1.34], [.036, .036, .25]], [ring, IRON, [0, .385, .6], [.036, .036, .25]]); // ось, дышло и перекладина
    L.push([ball, RED, [0, .47, -.1], [.4, .075, .46], [0, 0, 0], .35], [ball, '#c75f49', [0, .5, -.1], [.33, .065, .385], [0, 0, 0], .35]); for (const s of [-1, 1]) for (const z of [-.45, .25]) L.push([pea, '#e8c070', [s * .32, .475, z], [.022, .022, .022], [0, 0, 0], .2]); // подушка с кисточками
    L.push([rod, '#d9b04f', [.24, .5, .5], [.11, .08, .11], [0, 0, 0], .1], [rod, '#e6c264', [-.02, .5, .55], [.08, .07, .08], [0, 0, 0], .1], [ball, '#b99a4a', [-.28, .48, .5], [.15, .07, .12]]); M.push([tube([[.497, .97, -.68], [.497, 1.22, -.7], [.497, 1.3, -.6], [.497, 1.26, -.52]], .012), IRON]); // сыр в дорогу, сено и крюк для фонаря
    g.add(glue(L), glue(M, metal));
    const lamp = new T.Group(); lamp.position.set(.497, 1.255, -.52); const LM = [[rod, IRON, [0, -.03, 0], [.004, .06, .004]], [cone, IRON, [0, -.075, 0], [.05, .035, .05]], [rod, IRON, [0, -.215, 0], [.045, .018, .045]]]; for (let i = 0; i < 4; i++) LM.push([rod, IRON, [sin(i * PI / 2) * .038, -.15, cos(i * PI / 2) * .038], [.004, .12, .004]]); const fire = new T.Mesh(new T.CylinderGeometry(.03, .034, .11, 12), glass); fire.position.y = -.15; lamp.add(glue(LM, metal), fire); g.add(lamp);
    const cloth = new T.PlaneGeometry(.34, .2, 10, 2); cloth.translate(.17, 0, 0); { const P = cloth.attributes.position; for (let i = 0; i < P.count; i++) P.setY(i, P.getY(i) * (1 - P.getX(i) * 2.2)); } const flag = new T.Mesh(cloth, new T.MeshStandardMaterial({ color: RED, side: T.DoubleSide, roughness: .9 })); flag.castShadow = true; const mast = glue([[rod, OLD, [-.497, 1.16, -.7], [.011, .62, .011]], [pea, '#e8c070', [-.497, 1.48, -.7], [.022, .022, .022], [0, 0, 0], 0]]); flag.position.set(-.497, 1.36, -.7); flag.rotation.y = PI / 2; g.add(mast, flag); // флажок
    return { g, lamp, flag };
  }

  /* ---------- мышь ---------- */
  // тело вытягиваем по кольцам: [место вдоль тела, высота, ширина, толщина]
  function loft(rings, back, belly, face) {
    const U = 26, path = new T.CatmullRomCurve3(rings.map(r => new T.Vector3(r[0], r[1], 0))), wide = new T.CatmullRomCurve3(rings.map(r => new T.Vector3(r[2], r[3], 0))), V = 30, P = [], C = [], H = [], I = [], a = new T.Color(back), b = new T.Color(belly), c = new T.Color();
    for (let j = 0; j <= V; j++) { const t = j / V, p = path.getPoint(t), w = wide.getPoint(t); for (let i = 0; i <= U; i++) { const q = i / U * 2 * PI, up = cos(q); P.push(sin(q) * max(0, w.x), p.y + up * max(0, w.y) * (up < 0 ? .9 : 1), p.x); c.copy(a).lerp(b, ss(.05, -.55, up)); if (face) c.lerp(b, .55 * ss(.11, .17, p.x)); else c.multiplyScalar(1 - .12 * ss(.75, 1, up)); C.push(c.r, c.g, c.b); H.push(i / U * 78, t * (face ? 52 : 74)); } }
    for (let j = 0; j < V; j++) for (let i = 0; i < U; i++) { const k = j * (U + 1) + i; I.push(k, k + U + 1, k + 1, k + 1, k + U + 1, k + U + 2); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('color', new T.Float32BufferAttribute(C, 3)); g.setAttribute('hair', new T.Float32BufferAttribute(H, 2)); g.setIndex(I); g.computeVertexNormals(); { const N = g.attributes.normal; for (let j = 0; j <= V; j++) { const k = j * (U + 1), e = k + U, n = new T.Vector3(N.getX(k) + N.getX(e), N.getY(k) + N.getY(e), N.getZ(k) + N.getZ(e)).normalize(); N.setXYZ(k, n.x, n.y, n.z); N.setXYZ(e, n.x, n.y, n.z); } } // шов на спине
    return coated(g);
  }
  // надеваем на фигуру шёрстку
  function coated(g) {
    const G = new T.InstancedBufferGeometry(); for (const k in g.attributes) G.setAttribute(k, g.attributes[k]); G.setIndex(g.index); G.instanceCount = LAYERS; G.setAttribute('layer', new T.InstancedBufferAttribute(new Float32Array(Array.from({ length: LAYERS }, (_, i) => i / (LAYERS - 1))), 1)); G.boundingSphere = new T.Sphere(new T.Vector3(0, .15, 0), .5); const coat = new T.Mesh(G, fur); coat.receiveShadow = true; const base = new T.Mesh(g, skin); base.castShadow = true; base.scale.setScalar(.985); return [base, coat];
  }
  function tuft(color, p, s, rx = 0) { // пушистый верх лапы
    const g = new T.SphereGeometry(1, 18, 14); g.scale(...s); g.rotateX(rx); g.translate(...p); const U = g.attributes.uv, n = U.count, H = [], C = [], c = new T.Color(color); for (let i = 0; i < n; i++) { H.push(U.getX(i) * 34, U.getY(i) * 20); C.push(c.r, c.g, c.b); } g.setAttribute('hair', new T.Float32BufferAttribute(H, 2)); g.setAttribute('color', new T.Float32BufferAttribute(C, 3)); g.deleteAttribute('uv'); return coated(g);
  }
  const PINK = '#dc9f9a', COATS = { grey: ['#8f8a84', '#e4ded4'], brown: ['#7d5a3e', '#dcc4a2'], sand: ['#b98f58', '#f0e2c4'], dark: ['#4a4543', '#a8a09a'], white: ['#d8d4cc', '#f6f2ea'], ginger: ['#a8643a', '#ecd0ae'] };
  function mouse(coat, seed) {
    const [back, belly] = COATS[coat], g = new T.Group(), spine = new T.Group(); spine.position.set(0, .15, -.13); g.add(spine); const torso = new T.Group(); torso.position.set(0, -.15, .13); spine.add(torso); // крутим вокруг задних лап
    torso.add(...loft([[-.245, .15, 0, 0], [-.235, .153, .045, .045], [-.19, .165, .094, .092], [-.11, .178, .12, .12], [-.02, .176, .114, .11], [.07, .18, .097, .095], [.13, .192, .078, .08], [.175, .202, .05, .052], [.19, .205, 0, 0]], back, belly));
    const head = new T.Group(); head.position.set(0, .212, .15); torso.add(head); head.add(...loft([[-.075, 0, 0, 0], [-.06, .002, .05, .05], [-.01, .014, .08, .077], [.045, .016, .075, .07], [.095, .003, .052, .049], [.135, -.008, .034, .031], [.165, -.012, .022, .02], [.18, -.012, 0, 0]], back, belly, true));
    const ears = [-1, 1].map(s => { const e = new T.Group(); e.position.set(s * .052, .066, -.012); const cup = glue([[new T.SphereGeometry(1, 20, 12, 0, 2 * PI, 0, 1.15).rotateX(-PI / 2), back, [0, .05, -.016], [.062, .066, .03]], [new T.SphereGeometry(1, 20, 12, 0, 2 * PI, 0, 1.1).rotateX(-PI / 2).scale(1, 1, -1), PINK, [0, .05, .013], [.054, .058, .012]]], skin); cup.material = ear; e.add(cup); head.add(e); return e; });
    const lids = [-1, 1].map(s => { const e = new T.Group(); e.position.set(s * .056, .034, .062); e.rotation.y = s * .75; const b = new T.Mesh(ball, gloss); b.scale.setScalar(.0165); const shine = new T.Mesh(pea, white); shine.scale.setScalar(.0042); shine.position.set(-s * .004, .0075, .0135); const lid = glue([[new T.SphereGeometry(1, 16, 8, 0, 2 * PI, 0, 1.5), back, [0, 0, 0], [.0182, .0182, .0182]]], skin); e.add(b, shine, lid); head.add(e); return lid; });
    const snout = new T.Group(); snout.position.set(0, -.006, .172); head.add(snout); const S = [[ball, '#d9807f', [0, 0, .004], [.0125, .0105, .01]]]; for (const s of [-1, 1]) for (let i = 0; i < 5; i++) S.push([tube([[s * .014, -.006, -.02], [s * .06, .004 + (i - 2) * .012, -.012 - i * .003], [s * .115, (i - 2) * .024 - .006, -.035 - i * .004]], .0011, 8), '#e9e5dc']); snout.add(glue(S, skin));
    const teeth = glue([[plank, '#f4ecd0', [0, -.03, .152], [.012, .014, .004]]], skin); head.add(teeth);
    const toes = (L, z, y, r) => { for (const x of [-1.2, 0, 1.2]) L.push([pea, PINK, [x * r, y, z], [r * .62, r * .5, r * 1.1]]); };
    const legs = [[-1, 1], [1, 1], [-1, 0], [1, 0]].map(([s, front]) => { const hip = new T.Group(), knee = new T.Group(), A = [], B = [];
      if (front) { hip.position.set(s * .066, .135, .09); A.push(...tuft(back, [0, -.02, 0], [.027, .046, .03])); knee.position.set(0, -.058, 0); B.push([cone, PINK, [0, -.03, .003], [.0135, .062, .0135], [PI, 0, 0]], [ball, PINK, [0, -.066, .014], [.017, .0095, .022]]); toes(B, .037, -.068, .009); } else { hip.position.set(s * .084, .15, -.135); A.push(...tuft(back, [0, -.028, .018], [.038, .066, .064], -.35)); knee.position.set(0, -.085, .01); B.push([cone, PINK, [0, -.02, -.006], [.016, .05, .016], [PI, 0, 0]], [ball, PINK, [0, -.055, .022], [.018, .0095, .048]]); toes(B, .07, -.058, .0095); }
      hip.add(...A); knee.add(glue(B, skin)); hip.add(knee); torso.add(hip); return { hip, knee, front, s }; });
    const tail = []; { let to = new T.Group(); to.position.set(0, .15, -.235); torso.add(to); for (let i = 0; i < 8; i++) { const r = .0135 * (1 - i * .1), l = .062; to.add(glue([[new T.CylinderGeometry(r * .92, r, l + .006, 8), PINK, [0, 0, -l / 2], [1, 1, 1], [-PI / 2, 0, 0]], [pea, '#c98a85', [0, 0, 0], [r * 1.02, r * 1.02, r * .6]]], skin)); tail.push(to); const n = new T.Group(); n.position.z = -l; to.add(n); to = n; } }
    // сбруя: ремни, хомут, пряжки и колокольчик
    torso.add(glue([[strapG, LEATHER, [0, .183, .085], [.112, .112, .42], [.1, 0, 0], .5], [strapG, LEATHER, [0, .176, -.045], [.135, .132, .4], [0, 0, 0], .5], ...[-1, 1].map(s => [tube([[s * .112, .185, .085], [s * .134, .182, .02], [s * .128, .178, -.045], [s * .122, .18, -.14]], .0055), LEATHER, [0, 0, 0], [1, 1, 1], [0, 0, 0], .4])])); torso.add(glue([[ring, BRASS, [.126, .183, .085], [.014, .014, .1], [0, PI / 2, 0]], [ring, BRASS, [-.126, .183, .085], [.014, .014, .1], [0, PI / 2, 0]], [plank, BRASS, [0, .303, -.045], [.03, .008, .024]]], metal));
    const bell = new T.Group(); bell.position.set(0, .078, .1); bell.add(glue([[ball, BRASS, [0, -.014, 0], [.016, .016, .016]], [rod, '#3a2a18', [0, -.022, .009], [.003, .016, .003], [PI / 2, 0, 0]]], metal)); torso.add(bell);
    return { g, spine, torso, head, ears, lids, snout, legs, tail, bell, seed, fine: [torso.children[1], head.children[1], snout, ...legs.map(l => l.hip.children[1])], look: 0 };
  }
  const ear = skin.clone(); ear.side = T.DoubleSide; const white = new T.MeshBasicMaterial({ color: '#fff' });

  /* ---------- как мышь двигается ---------- */
  // go — бежит ли (от 0 до 1), fast — вскачь ли, a — какой сейчас шаг, steer — куда поворачивает, near — как далеко кот, toCat — в какой он стороне
  function moveMouse(m, t, dt, { go, fast, a, steer, near, toCat }) {
    const q = t + m.seed * 7, still = 1 - go, loop = q % 13, wash = still * bump(loop, 3, 3.5, 7.2, 7.8), sniff = still * bump(loop, 8.6, 9, 11.4, 11.9), rub = sin(q * 15), breath = sin(q * 4.2);
    const leap = sin(a), k = go * fast; m.spine.rotation.x = -.95 * wash - .28 * sniff + k * .2 * sin(a + .5) + go * .03 * sin(a * 2); m.g.position.y = k * .055 * max(0, sin(a - .6)) + go * (1 - fast) * .008 * abs(leap) + .0016 * breath * still; m.torso.scale.set(1 + .012 * breath * still, 1 + .014 * breath * still - .05 * k * leap, 1 + .09 * k * leap); // прыгая, мышь вытягивается и сжимается
    const see = still * (1 - wash) * (1 - ss(2.5, 5, near)) * (abs(toCat) < 1.9 ? 1 : 0); m.look += ((see * clamp(toCat, -1, 1) + still * (1 - see) * .35 * sin(q * .6) - steer * .35 * go) - m.look) * min(1, dt * 6);
    m.head.rotation.set(.62 * wash + .1 * rub * wash - .22 * sniff + .05 * sin(q * 9) * sniff - k * .17 * sin(a + .5) - .12 * see, m.look * (1 - wash) + .12 * wash * sin(q * 3), .12 * sin(q * .8) * still - .1 * steer);
    m.ears.forEach((e, i) => { const s = i ? 1 : -1, twitch = bump((q + i * 1.7) % 3.7, 0, .05, .09, .2); e.rotation.set(-.15 - .75 * fast * go + .3 * twitch, s * (.5 + .25 * twitch), -s * (.2 + .25 * fast * go)); });
    const blink = max(bump(q % 3.1, 0, .06, .09, .17), .92 * wash * (.5 + .5 * rub > .3 ? 1 : .6)); for (const l of m.lids) l.rotation.x = mix(-.75, .95, blink); // веко съезжает сверху
    m.snout.scale.set(1 + .1 * sin(q * 31), 1, 1); m.snout.rotation.x = .1 * sin(q * 27) * (.35 + sniff) + .05 * sin(a * 2) * go; m.snout.rotation.y = .06 * sin(q * 23) * (.3 + sniff);
    m.legs.forEach((l, i) => { const left = i % 2 === 0; const gallop = a + (l.front ? 0 : 2.5) + (left ? 0 : .45), trot = a + ((l.front ? left : !left) ? 0 : PI), w = fast > .5 ? gallop : trot, swing = mix(.5, .95, fast) * sin(w) * go, lift = max(0, cos(w)) * go;
      l.hip.rotation.x = -swing + (l.front ? -.55 * wash - .25 * sniff + .28 * rub * wash * (left ? 1 : .9) : .95 * wash + .28 * sniff); l.hip.rotation.z = l.front ? -l.s * .32 * wash : 0; l.knee.rotation.x = l.front ? .95 * lift - 1.25 * wash + .15 * rub * wash - .3 * sniff : -.75 * lift + .1 * wash; });
    m.tail.forEach((s, i) => { s.rotation.y = (.05 + .09 * go) * sin(q * (1.5 + 4 * go) - i * .7) * (1 + i * .25) + .05 * steer; s.rotation.x = i < 2 ? -.16 - .12 * go + .5 * wash : .05 + .06 * go * sin(a - i * .6); }); m.bell.rotation.x = .5 * sin(a * 1.3) * go + .15 * sin(q * 2) * still;
  }

  /* ---------- всё вместе ---------- */
  function build(pair) {
    const g = new T.Group(), tip = new T.Group(); g.rotation.order = 'YXZ'; g.add(tip); const W = wagon(); tip.add(W.g); const wheels = [-1, 1].map(s => { const w = wheel(); w.position.set(s * .6, .37, -.05); if (s < 0) w.scale.x = -1; g.add(w); return w; });
    const mice = pair.map((c, i) => { const m = mouse(c, .37 + i * .61 + random()); const at = new T.Group(); at.position.set(i ? .25 : -.25, 0, 1.58); at.scale.setScalar(1.22); at.add(m.g); g.add(at); return m; });
    const N = 14, strap = [0, 1].map(() => { const b = new T.BufferGeometry(); b.setAttribute('position', new T.BufferAttribute(new Float32Array(N * 12), 3)); const I = []; for (let i = 0; i < N - 1; i++) for (const o of [0, 2]) { const k = i * 4 + o; I.push(k, k + 1, k + 4, k + 1, k + 5, k + 4); } b.setIndex(I); const m = new T.Mesh(b, new T.MeshBasicMaterial({ color: '#4a2c1b', side: T.DoubleSide })); m.frustumCulled = false; g.add(m); return m; }); // вожжи
    const glow = new T.Mesh(new T.CircleGeometry(1.7, 28).rotateX(-PI / 2), new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { k: { value: 0 } }, vertexShader: 'varying vec2 p; void main(){ p = position.xz / 1.7; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'varying vec2 p; uniform float k; void main(){ float r = length(p); gl_FragColor = vec4(vec3(1., .62, .24) * k * pow(max(0., 1. - r), 1.7), 1.); }' })); glow.position.set(.35, .035, -.35); glow.renderOrder = 2; g.add(glow); // пятно света от фонаря
    g.traverse(o => o.userData.skip = true); return { g, tip, W, wheels, mice, strap, glow, N, y: 0, vy: 0, p: 0, vp: 0, sw: 0, vsw: 0, old: 0, hit: 0 };
  }
  // q — повозка из cart.js, t — время, night — ночь ли, cat — где сидит кот и едет ли
  function animate(V, q, t, dt, { night, on, near, toCat, reins }) {
    dt = min(dt, .05); const v = abs(q.v), go = clamp(v / 1.6), fast = ss(3.5, 6, v), a = q.roll * mix(8.5, 4.6, fast), pull = clamp((q.v - V.old) / max(dt, .001) * .02, -.25, .25); V.old = q.v;
    for (const w of V.wheels) w.rotation.x = q.roll / .375;
    // кузов качается на рессорах: толкают его кочки, разгон и прыжок кота
    if (v > .5 && random() < dt * v * 1.3) { V.vy += (random() - .35) * .035 * min(v, 8); V.vp += (random() - .5) * .06 * min(v, 8); } if (V.hit) { V.vy -= V.hit; V.vp -= V.hit * .5; V.hit = 0; }
    V.vy += (-130 * V.y - 9 * V.vy) * dt; V.y = clamp(V.y + V.vy * dt, -.07, .05); V.vp += (-95 * (V.p + pull * .28) - 8 * V.vp) * dt; V.p = clamp(V.p + V.vp * dt, -.09, .09); V.tip.position.y = V.y; V.tip.rotation.set(V.p, 0, (q.steer || 0) * v * .006);
    V.vsw += (-60 * V.sw - 2.2 * V.vsw - pull * 90 - V.vy * 6 * (random() - .3)) * dt; V.sw = clamp(V.sw + V.vsw * dt, -.7, .7); V.W.lamp.rotation.set(V.sw - .04 * sin(t * 1.7), 0, .05 * sin(t * 1.3) + (q.steer || 0) * v * .03); // фонарь
    const P = V.W.flag.geometry.attributes.position, wind = 2 + v * 1.4; for (let i = 0; i < P.count; i++) { const x = P.getX(i); P.setZ(i, x * (.22 * sin(x * 13 - t * wind * 1.6) + .07 * sin(x * 27 - t * wind * 2.7))); } P.needsUpdate = true; V.W.flag.rotation.set(0, PI / 2 + .25 * sin(t * .9) * (1 - go), -.32 * (1 - ss(0, 4, v)));
    for (const m of V.mice) { moveMouse(m, t, dt, { go, fast, a: a + m.seed * 1.3, steer: q.steer || 0, near, toCat }); for (const f of m.fine) f.visible = near < 30; }
    const flick = .85 + .15 * sin(t * 13) * sin(t * 7.3); glass.emissiveIntensity = .15 + 2.4 * night * flick; V.glow.material.uniforms.k.value = .55 * night * flick; V.glow.visible = night > .03;
    // вожжи: от кота к хомутам. На бегу натянуты, стоим — провисают
    for (const [i, s] of V.strap.entries()) { s.visible = !!on; if (!on) continue; const x = i ? 1 : -1, A = [x * .07, reins - .02, .2], B = [x * .25 + x * .1, .245, 1.66], sag = mix(.16, .035, go) + .025 * sin(t * 11 + i) * go, p = s.geometry.attributes.position; for (let n = 0; n < V.N; n++) { const k = n / (V.N - 1), y = mix(A[1], B[1], k) - sag * 4 * k * (1 - k) + .012 * sin(k * 9 - t * 14) * go, X = mix(A[0], B[0], k), z = mix(A[2], B[2], k), o = n * 4, h = .007; p.setXYZ(o, X - h, y, z); p.setXYZ(o + 1, X + h, y, z); p.setXYZ(o + 2, X, y - h, z); p.setXYZ(o + 3, X, y + h, z); } p.needsUpdate = true; }
  }
  return { build, animate };
};
