// Рыбалка. Удочку продаёт Килька в «Рыбном пире». Подойди к морю, озеру или встань на причал и нажми F.
// Кот садится, держит удочку в зубах и ждёт. Поплавок нырнул — жми левую кнопку, потом тяни рыбу, но не порви леску.
window.FISHING = {
  // часто ли ловится (чем больше число, тем чаще) и насколько рыба сильная: 1 — средняя. long — длина, color и belly — спинка и живот
  sea: { fish: 34, shrimp: 28, mackerel: 22, salmon: 8, boot: 8 },
  lake: { carp: 38, perch: 30, pike: 9, boot: 9, gold: 3 },
  kinds: {
    shrimp: { pull: .55, long: .26, color: '#e08a6a', belly: '#f2c4a8' }, fish: { pull: .8, long: .3, color: '#4f86a8', belly: '#dfe8ea' }, mackerel: { pull: 1, long: .36, color: '#2f6a72', belly: '#e4ecee' }, salmon: { pull: 1.35, long: .55, color: '#7d8f9a', belly: '#f0b9a0' },
    carp: { pull: .75, long: .3, color: '#a8873e', belly: '#ecd9a0' }, perch: { pull: .95, long: .32, color: '#5f7a3a', belly: '#e6dfb8' }, pike: { pull: 1.4, long: .62, color: '#4f6238', belly: '#dcd9b4' },
    gold: { pull: .9, long: .24, color: '#f0a52a', belly: '#ffdf80' }, boot: { pull: .45, long: .3, color: '#5a4434', belly: '#3b2c22' },
  },
  rare: ['salmon', 'pike', 'gold'], // в дождь, на рассвете и на закате редкая рыба клюёт в два раза чаще
};
window.makeFishing = (T, scene, { world, land, floor, bag, purse, toast, onCatch }) => {
  const { random, sin, cos, min, max, hypot, PI } = Math, clamp = (x, a = 0, b = 1) => min(b, max(a, x)), ss = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); }, mix = (a, b, t) => a + (b - a) * t;
  const CONF = window.FISHING, FAR = 3.6, BITE = 1.25; // FAR — на сколько метров кот забрасывает, BITE — сколько секунд есть, чтобы подсечь
  const mat = (color, more) => new T.MeshStandardMaterial({ color, roughness: .6, ...more });

  /* ---------- удочка, леска и поплавок ---------- */
  const rod = new T.Group(); { const a = new T.Mesh(new T.CylinderGeometry(.005, .016, 1.5, 8).translate(0, .6, 0).rotateX(PI / 2), mat('#b58a4c')), b = new T.Mesh(new T.CylinderGeometry(.021, .021, .24, 10).rotateX(PI / 2), mat('#4a352a')), c = new T.Mesh(new T.CylinderGeometry(.04, .04, .035, 14).rotateZ(PI / 2).translate(0, -.045, .15), mat('#8d9aa0', { metalness: .6, roughness: .35 })); a.castShadow = true; rod.add(a, b, c); }
  const GRIP = .13; // на сколько ручка выдвинута вперёд из пасти
  const bob = new T.Group(); { const a = new T.Mesh(new T.SphereGeometry(.05, 14, 10), mat('#f4f1e8')), b = new T.Mesh(new T.SphereGeometry(.051, 14, 8, 0, 7, 0, PI / 2), mat('#d8402c')), c = new T.Mesh(new T.CylinderGeometry(.008, .008, .12, 6).translate(0, .09, 0), mat('#d8402c')); bob.add(a, b, c); }
  const N = 18, points = new Float32Array(N * 3), thread = new T.Line(new T.BufferGeometry(), new T.LineBasicMaterial({ color: '#e8eef0', transparent: true, opacity: .75 })); thread.geometry.setAttribute('position', new T.BufferAttribute(points, 3)); thread.frustumCulled = false;
  for (const o of [rod, bob, thread]) { o.visible = false; o.traverse(m => m.userData.skip = true); scene.add(o); }

  /* ---------- улов: сапог или рыба ---------- */
  function build(kind) {
    const K = CONF.kinds[kind], G = new T.Group(), L = K.long;
    if (kind === 'boot') { const m = mat(K.color); const a = new T.Mesh(new T.CylinderGeometry(.065, .07, .22, 12).translate(0, .11, -.05), m), b = new T.Mesh(new T.SphereGeometry(.075, 12, 8).scale(1, .62, 1.7).translate(0, .03, .03), m), c = new T.Mesh(new T.BoxGeometry(.14, .025, .27).translate(0, -.015, .02), mat(K.belly)); G.add(a, b, c); }
    else if (kind === 'shrimp') { // креветка: согнутое тельце из колечек, хвостик веером, ножки и длинные усы
      const shell = mat(K.color, { roughness: .35 }), band = mat('#c9583c', { roughness: .4 }), pale = mat(K.belly, { roughness: .4 }), black = mat('#120d0c', { roughness: .15 }), ball = new T.SphereGeometry(1, 16, 12), cone = new T.ConeGeometry(1, 1, 8), put = (to, g, m, p, s, r = 0, rz = 0) => { const q = new T.Mesh(g, m); q.position.set(...p.map(v => v * L)); q.scale.set(...s.map(v => v * L)); q.rotation.set(r, 0, rz); to.add(q); return q; };
      const at = a => [0, .34 * cos(a) - .22, .1 - .34 * sin(a)]; // тельце лежит на дуге: голова спереди, хвост загнут вниз
      for (let i = 0; i < 8; i++) { const a = -.55 + i * .36, k = 1 - i * .085, p = at(a); put(G, ball, i % 2 ? shell : band, p, [.125 * k, .14 * k, .105 * max(k, .8)], a); put(G, ball, pale, [0, p[1] - .05 * cos(a) * k, p[2] + .05 * sin(a) * k], [.1 * k, .1 * k, .1 * k], a); if (i > 0 && i < 7) for (const s of [-1, 1]) put(G, cone, pale, [s * .05 * k, p[1] - .15 * cos(a) * k, p[2] + .15 * sin(a) * k], [.014, .12, .014], a + PI, s * .2); }
      put(G, ball, shell, [0, .05, .36], [.11, .115, .17], .5); put(G, cone, band, [0, .1, .55], [.022, .2, .022], PI / 2 - .1); // голова и острый носик
      for (const s of [-1, 1]) { put(G, ball, black, [s * .095, .1, .45], [.03, .03, .03]); for (const [k, up] of [[0, .32], [1, .12]]) { const g = new T.TubeGeometry(new T.CatmullRomCurve3([[s * .04, .04, .5], [s * .14, .1 + up * .6, .78], [s * (.26 + k * .1), up, .7 - k * .25], [s * (.34 + k * .1), up * .5, .25 - k * .3]].map(p => new T.Vector3(...p.map(v => v * L)))), 18, .007 * L, 5); G.add(new T.Mesh(g, band)); } for (const z of [.3, .38, .45]) put(G, cone, pale, [s * .05, -.1, z], [.014, .17, .014], PI - .25, s * .25); }
      const tail = new T.Group(), e = at(-.55 + 7.35 * .36); tail.position.set(0, e[1] * L, e[2] * L); for (const a of [-.7, -.25, .25, .7]) put(tail, ball, band, [sin(a) * .09, -.03, .1 * cos(a)], [.035, .012, .09], 0).rotation.y = a; G.add(tail); G.userData.tail = tail;
    } else {
      const body = new T.SphereGeometry(.5, 20, 14), P = body.attributes.position, C = [], up = new T.Color(K.color), low = new T.Color(K.belly); for (let i = 0; i < P.count; i++) { const z = P.getZ(i), y = P.getY(i), thin = z < 0 ? 1 + z * 1.1 : 1 - z * .35; P.setXYZ(i, P.getX(i) * .3 * thin * L, y * .48 * thin * L, z * L); const q = up.clone().lerp(low, ss(.08, -.16, y)); if (kind === 'perch' && y > -.1 && sin(z * 26) > .45) q.multiplyScalar(.45); if (kind === 'mackerel' && y > .05 && sin(z * 40 + y * 9) > .3) q.multiplyScalar(.5); C.push(q.r, q.g, q.b); }
      body.setAttribute('color', new T.Float32BufferAttribute(C, 3)); body.computeVertexNormals(); G.add(new T.Mesh(body, new T.MeshStandardMaterial({ vertexColors: true, roughness: .28, metalness: kind === 'gold' ? .5 : .15 })));
      const fin = mat(K.color, { side: T.DoubleSide }), tri = (...v) => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(v.map(x => x * L), 3)); g.computeVertexNormals(); return new T.Mesh(g, fin); };
      const tail = new T.Group(); tail.position.z = -.44 * L; tail.add(tri(0, 0, .05, 0, .2, -.2, 0, 0, -.1), tri(0, 0, .05, 0, -.2, -.2, 0, 0, -.1)); G.add(tail, tri(0, .2, .16, 0, .34, -.04, 0, .15, -.16)); G.userData.tail = tail;
      for (const s of [-1, 1]) G.add(new T.Mesh(new T.SphereGeometry(.028 * L, 8, 6).translate(s * .105 * L, .05 * L, .34 * L), mat('#111')));
    }
    G.traverse(m => { m.castShadow = true; m.userData.skip = true; }); return G;
  }

  /* ---------- можно ли тут рыбачить ---------- */
  const wet = (x, z) => land(x, z) < -.3 && !window.SHIP?.has(x, z, .4);
  function spot(me) { // ищем воду впереди, а потом по бокам. Вернёт, куда повернуться
    if (!me.ground || me.swim || me.wade > .2 || me.y > 3.4 || me.y < -.5 || world.lab?.inside || world.rooms.here()) return null;
    if (me.y < land(me.x, me.z) + .06 && hypot(...world.slope(me.x, me.z)) > .7) return null; // на крутом склоне не усидеть, зато на озере есть мостки
    for (const a of [0, .35, -.35, .7, -.7, 1.1, -1.1]) { const yaw = me.yaw + a; if (wet(me.x + sin(yaw) * FAR, me.z + cos(yaw) * FAR) && wet(me.x + sin(yaw) * (FAR - .9), me.z + cos(yaw) * (FAR - .9))) return yaw; } return null;
  }
  const near = me => !go && bag.count('rod') > 0 && hypot(me.vx, me.vz) < 1.5 ? spot(me) !== null : false;

  /* ---------- сама рыбалка ---------- */
  // go.state: cast — забрасывает, wait — ждёт, bite — клюёт, pull — тянет, show — любуется уловом
  let go = null, hold = false; const box = document.querySelector('#fishing'), A = new T.Vector3(), B = new T.Vector3(), M = new T.Vector3(), tip = new T.Vector3();
  const sound = (k, g) => window.SOUND.nature?.one(k, g), set = s => { go.state = s; go.t = 0; };
  const splash = (n = 8) => { world.drops.burst(go.x, 0, go.z, n, 1.3, 0, .3); world.wave.ring(go.x, go.z, .8); };
  const best = () => { const h = world.sky.state.hour; return world.weather?.now.rain > .3 || h > 5 && h < 8 || h > 18 && h < 21; };
  function pick() { const lucky = best(), list = Object.entries(CONF[go.lake ? 'lake' : 'sea']).map(([k, n]) => [k, n * (lucky && CONF.rare.includes(k) ? 2 : 1)]); let r = random() * list.reduce((s, q) => s + q[1], 0); for (const [k, n] of list) if ((r -= n) < 0) return k; return list[0][0]; }
  const again = () => { set('wait'); go.wait = (2.5 + random() * 6) * (best() ? .6 : 1); go.nib = 1 + random() * 2; go.tight = 0; };
  function start(me) {
    const yaw = spot(me); if (yaw === null) return; const P = world.pond; go = { yaw, state: 'cast', t: 0, tight: 0, far: 1, x: me.x + sin(yaw) * FAR, z: me.z + cos(yaw) * FAR, lake: hypot(me.x - P.x, me.z - P.z) < P.r + 14, time: 0, w: 0, at: [me.x, me.y, me.z] }; go.x0 = go.x; go.z0 = go.z; hold = false;
  }
  function stop() { if (!go) return; go.prey?.removeFromParent(); go = null; hold = false; for (const o of [rod, bob, thread]) o.visible = false; box.hidden = true; }
  function press(down) {
    hold = down; if (!go || !down) return;
    if (go.state === 'bite') { set('pull'); go.far = 1; go.tight = .15; go.jerk = 0; go.next = .8; splash(12); sound('splash', .4); }
    else if (go.state === 'wait' && go.t > .5) { toast('Рано! Жди, пока поплавок нырнёт'); splash(4); sound('drip', .3); again(); }
  }
  function land1() { // рыба поймана
    const k = go.kind; go.prey = build(k); scene.add(go.prey); go.bed = [0, .9, -.9, 1.4, -1.4, 2, -2].find(a => [.45, .72, .95].every(d => Math.abs(floor(go.at[0] + sin(go.yaw + a) * d, go.at[2] + cos(go.yaw + a) * d, go.at[1] + .3) - go.at[1]) < .2)) || 0; /* куда упасть: туда, где есть пол */ set('show'); splash(16); sound('splash', .55); let text;
    if (k === 'boot') { const n = 1 + Math.floor(random() * 4); purse.add(n); text = `Старый сапог! А внутри ${n} ${n === 1 ? 'искра' : 'искры'}`; }
    else if (k === 'gold') { purse.add(40); text = 'Золотая рыбка! Ты отпустил её, и она подарила 40 искр'; }
    else text = bag.add(k) ? `${window.ITEMS[k].name}! Но в рюкзаке нет места, рыба уплыла` : `Поймано: ${window.ITEMS[k].name}`;
    toast(text); if (k !== 'boot') onCatch(k);
  }
  function update(dt, me, cat, busy) {
    if (!go) return; if (busy || hypot(me.x - go.at[0], me.y - go.at[1], me.z - go.at[2]) > .6) return stop();
    go.t += dt; go.time += dt; go.w = min(1, go.w + dt * 3.5); const t = go.t; let d = go.yaw - me.yaw; d = Math.atan2(sin(d), cos(d)); me.yaw += d * (1 - Math.exp(-7 * dt));
    let dip = 0, lift = 0;
    if (go.state === 'cast') { if (t >= 1.15) { splash(8); sound('drip', .5); again(); } }
    else if (go.state === 'wait') { // иногда рыба только трогает наживку: поплавок чуть дрожит
      if ((go.nib -= dt) < 0) { go.nib = 1.4 + random() * 2.5; go.shy = .5; world.wave.ring(go.x, go.z, .35); } go.shy = max(0, (go.shy || 0) - dt); dip = .03 * sin(go.shy * 25) * go.shy; if (t > go.wait) { go.kind = pick(); set('bite'); splash(10); sound('splash', .38); }
    } else if (go.state === 'bite') { dip = -.12 * ss(0, .12, t) - .03 * sin(t * 20); if (t > BITE) { toast('Сорвалась! Жми, как только поплавок нырнёт'); again(); } }
    else if (go.state === 'pull') {
      const S = CONF.kinds[go.kind].pull; if ((go.next -= dt) < 0) { go.jerk = go.jerk ? 0 : 1; go.next = go.jerk ? .5 + random() * .7 : .9 + random() * 1.2; if (go.jerk) { splash(7); sound('splash', .25); } }
      go.tight = clamp(go.tight + dt * (hold ? (.12 + .5 * go.jerk) * S + .04 : -.75)); go.far = min(1, go.far + dt * (hold ? -.27 / (.6 + .4 * S) * (go.jerk ? .5 : 1) : .05 * S)); dip = -.08 - .04 * sin(go.time * 17) * (1 + go.jerk);
      const k = mix(.35, 1, go.far), w = .35 * sin(go.time * 2.3) * go.far; const x = me.x + (go.x0 - me.x) * k + cos(go.yaw) * w, z = me.z + (go.z0 - me.z) * k - sin(go.yaw) * w; if (land(x, z) < -.06) { go.x = x; go.z = z; } if (random() < dt * 5) world.wave.ring(go.x, go.z, .5);
      if (go.tight >= 1) { toast('Леска порвалась! Отпускай кнопку, когда рыба дёргает'); splash(12); sound('splash', .4); again(); go.x = go.x0; go.z = go.z0; } else if (go.far <= 0) land1();
    } else if (go.state === 'show' && t > 2.3) { go.prey.removeFromParent(); go.prey = null; go.x = go.x0; go.z = go.z0; set('cast'); }
    if (!go) return;
    /* где что нарисовано */
    const s = sin(me.yaw), c = cos(me.yaw), cast = go.state === 'cast' ? t : 9, back = ss(.05, .4, cast) * (1 - ss(.45, .68, cast)), pull = go.state === 'pull' ? .35 + .5 * go.tight : go.state === 'show' ? .55 * (1 - ss(0, 1, t)) : 0;
    cat.head.updateWorldMatrix(true, false); cat.head.localToWorld(M.set(0, -.42, 1.3)); const pitch = .55 + 1.5 * back + .45 * pull + .02 * sin(go.time * 1.4); /* зубы держат ручку за самый конец, остальное торчит вперёд */ M.x += s * cos(pitch) * GRIP; M.y += sin(pitch) * GRIP; M.z += c * cos(pitch) * GRIP; rod.position.copy(M); rod.rotation.set(-pitch, me.yaw, 0, 'YXZ'); tip.set(M.x + s * cos(pitch) * 1.33, M.y + sin(pitch) * 1.33, M.z + c * cos(pitch) * 1.33); rod.visible = cat.group.visible;
    const fly = ss(.5, 1.12, cast); B.set(go.x, .01 + .014 * sin(go.time * 2.2) + dip, go.z); if (fly < 1) { A.copy(tip); A.y -= .22; B.lerpVectors(A, B, fly); B.y += .9 * sin(PI * fly); }
    if (go.state === 'show') { // дугой вылетает из воды к лапам и трепыхается
      const k = ss(0, .75, t), P = go.prey, flop = t > .75 ? Math.abs(sin((t - .75) * 9)) * Math.exp(-(t - .75) * 1.3) : 0, low = me.y + CONF.kinds[go.kind].long * (go.kind === 'boot' ? .1 : .16); A.set(me.x + sin(me.yaw + go.bed) * .72, low, me.z + cos(me.yaw + go.bed) * .72); P.position.set(mix(go.x, A.x, k), mix(0, A.y, k) + 1.1 * sin(PI * k) + .14 * flop, mix(go.z, A.z, k));
      P.rotation.set(0, me.yaw + PI / 2 + (1 - k) * 5, go.kind === 'boot' ? 0 : (1 - .35 * flop) * k * PI / 2 * .9, 'YXZ'); if (P.userData.tail) P.userData.tail.rotation.y = .6 * sin(go.time * 26) * (flop + 1 - k); P.visible = t < 2.25; B.copy(tip); B.y -= .3; }
    bob.position.copy(B); bob.visible = go.state !== 'show'; thread.visible = rod.visible; const sag = go.state === 'pull' ? .05 : go.state === 'bite' ? .2 : .42; for (let i = 0; i < N; i++) { const k = i / (N - 1); points[i * 3] = mix(tip.x, B.x, k); points[i * 3 + 1] = mix(tip.y, B.y + .1, k) - sag * 4 * k * (1 - k) * .5; points[i * 3 + 2] = mix(tip.z, B.z, k); } thread.geometry.attributes.position.needsUpdate = true;
    const play = go.state === 'pull'; box.hidden = !play; if (play) { const u = box.children; u[1].firstChild.style.width = (1 - go.far) * 100 + '%'; u[3].firstChild.style.width = go.tight * 100 + '%'; box.classList.toggle('hot', go.tight > .68); }
  }
  // кот сидит и держит удочку в зубах, а когда тянет, упирается лапами и откидывается назад
  function pose() {
    if (!go) return null; const P = window.CAT_POSES.sit(), t = go.t, w = go.time, pull = go.state === 'pull' ? 1 : 0, back = go.state === 'cast' ? ss(.05, .4, t) * (1 - ss(.45, .68, t)) : 0, see = go.state === 'show' ? ss(.5, .9, t) : 0, bite = go.state === 'bite' ? 1 : 0; go.lean = (go.lean || 0) + (pull * (.4 + .6 * go.tight) - (go.lean || 0)) * .12;
    P.w = go.w; P.chest += -.14 * back - .12 * go.lean; P.neck = [-.25 * back - .2 * go.lean + .3 * see, .05 * sin(w * .7) + clamp(go.bed || 0, -.8, .8) * see, .04 * sin(w * 9) * go.lean]; P.head = [-.15 * back + .22 * see + .03 * sin(w * 1.1), 0, .05 * sin(w * 11) * go.lean]; P.jaw = .07; P.tail = .15 + .25 * bite; P.side = .5 * sin(w * (1.3 + 3 * bite)); P.pup = .2 + .5 * bite + .4 * pull; P.look = [0, .12 - .3 * see]; return P;
  }
  const hint = () => !go ? '' : go.state === 'bite' ? '<b class="go">Клюёт!</b><kbd>Левая кнопка</kbd>подсечь' : go.state === 'pull' ? '<kbd>Держи левую кнопку</kbd>тянуть. Рыба дёргает — отпусти' : go.state === 'wait' ? 'Жди, пока поплавок нырнёт<kbd>F</kbd>убрать удочку' : '';
  return { build, near, start, stop, press, update, pose, hint, get on() { return !!go; }, get go() { return go; } };
};
