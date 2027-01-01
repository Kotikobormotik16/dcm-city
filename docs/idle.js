// Бездействие: что делает кот, когда игрок нажал Shift. У каждого героя своё.
// Поза описана так же, как трюки псов (смотри начало tricks.js), но здесь t — секунды от начала, и всё повторяется по кругу.
{
  const { sin, cos, min, max, abs, PI } = Math;
  const clamp = (x, a = 0, b = 1) => min(b, max(a, x)), mix = (a, b, t) => a + (b - a) * t, ss = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
  const bump = (t, a, b, c, d) => ss(a, b, t) * (1 - ss(c, d, t)); // вырастает от a до b, убывает от c до d

  // кот сидит: с этого начинаются все три анимации
  const sit = () => ({
    y: -.27, hip: -.62, deep: 1, chest: -.12, neck: [.05, 0, 0], head: [0, 0, 0], tail: -.2,
    feet: { fL: { z: -.06, y: 0 }, fR: { z: -.06, y: 0 }, hL: { z: .33, y: .05, curl: -.35, push: -1.15, out: .16 }, hR: { z: .33, y: .05, curl: -.35, push: -1.15, out: .16 } },
  });

  // позы для горожан: сидит, спит клубком, прижался от страха
  window.CAT_POSES = {
    sit, sleep: () => ({ y: -.33, hip: .02, chest: .05, bend: .5, neck: [.5, .55, 0], head: [.35, .5, .1], shut: 1, tail: -.5, side: 1, feet: { fL: { z: .13, y: .02 }, fR: { z: .1, y: .02 }, hL: { z: .16, y: .02, push: -.9 }, hR: { z: .16, y: .02, push: -.9 } } }),
    fear: () => ({ y: -.17, hip: .12, chest: .1, neck: [.35, 0, 0], head: [-.1, 0, 0], tail: -.6, pup: .4, shake: .5, feet: { fL: { z: .05, y: 0 }, fR: { z: .05, y: 0 }, hL: { z: .08, y: 0 }, hR: { z: .08, y: 0 } } }),
  };
  const IDLE = {
    // Уголёк: вылизывает лапу, а потом умывается ею
    lick: {
      loop: 7.2,
      pose(t, q) { // q — секунды внутри одного круга
        const P = sit(), up = bump(q, .3, .9, 6.1, 6.7), licking = bump(q, .8, 1.1, 3.6, 3.9), wash = bump(q, 3.8, 4.2, 5.8, 6.2), beat = q * 2 * PI * 1.9, stroke = .5 + .5 * sin(beat), rub = (q - 4) * 2 * PI * 1.25;
        P.feet.fR = { z: mix(-.06, .275 + .015 * wash, up), y: up * (.435 + .075 * wash + .045 * sin(rub) * wash), curl: up * (-1.05 - .1 * wash), out: up * (-.13 + (.13 + .06 * cos(rub)) * wash) };
        P.neck = [.05 + .5 * up - .1 * wash, -.12 * up, 0]; P.chest += .06 * up;
        P.head = [.22 * up + licking * (.16 - .3 * stroke) + wash * (.1 - .1 * sin(rub)), -.16 * up + .12 * wash, -.12 * up - .22 * wash - .06 * sin(rub) * wash];
        P.shut = .62 * licking * (.6 + .4 * stroke) + .95 * wash; P.tongue = licking * ss(.05, .5, stroke); P.look = [-.2 * up, -.3 * up];
        return P;
      },
    },
    // Пурга: следит за снежинкой, та садится ей на нос, и кошка чихает
    snow: {
      loop: 8, fall: [.6, 4.2], sneeze: 6.25,
      pose(t, q) {
        const P = sit(), see = bump(q, .3, .9, 5.9, 6.2), down = ss(.6, 4.1, q), on = bump(q, 4.15, 4.4, 5.8, 6), tickle = bump(q, 5.3, 6, 6.12, 6.22), snap = bump(q, 6.18, 6.27, 6.45, 6.9), shake = bump(q, 6.7, 6.8, 7.1, 7.35), sway = sin(q * 2.3) * (1 - down) * see;
        P.neck = [mix(-.34, .05, down) * see + .05 - .14 * tickle + .3 * snap, .14 * sway, 0];
        P.head = [mix(-.42, .06, down) * see + .05 * on - .3 * tickle + .42 * snap, .2 * sway + .4 * sin(q * 38) * shake, .1 * sway + .1 * on * sin(q * 1.7)];
        P.chest -= .05 * tickle; P.cross = on; P.shut = max(.95 * snap, .55 * tickle, .7 * shake); P.look = [.3 * sway, mix(.3, -.1, down) * see]; P.tail = -.2 + .2 * on;
        return P;
      },
    },
    // Коготь: выпускает механическую мышку и следит, как она бегает
    mouse: {
      loop: 1e9, out: .75,
      pose(t, q, eye) { // eye — где сейчас мышка: [поворот к ней, расстояние, куда повёрнута голова]
        const put = bump(t, .1, .45, .8, 1.15), P = sit(), s = ss(.95, 1.6, t), near = eye ? ss(1.25, .8, eye[1]) * ss(.9, .4, abs(eye[0])) : 0, yaw = eye ? eye[2] : 0;
        P.y = mix(-.05 * put, P.y, s); P.hip = mix(.1 * put, P.hip, s); P.chest = mix(.08 * put, P.chest, s);
        P.feet.hL = s > 0 ? { z: .33 * s, y: .05 * s, curl: -.35 * s, push: -1.15 * s, out: .16 * s } : { z: 0, y: 0 }; P.feet.hR = { ...P.feet.hL };
        P.feet.fL = { z: mix(.1 * put, -.06 + .1 * near, s), y: .07 * sin(PI * clamp((t - .1) / .45)) + s * near * (.13 + .05 * sin(t * 9)), curl: .3 * near * s }; P.feet.fR.z *= s;
        P.neck = [.3 * put + s * .14, .5 * yaw * s, 0]; P.head = [.28 * put + s * .16, .55 * yaw * s, .1 * sin(t * 1.3) * s]; P.look = [clamp(yaw, -.6, .6) * s, -.25]; P.tail = -.2 * s; P.wag = .5 * s;
        return P;
      },
    },
  };

  // Алекс ловит солнечного зайчика. Это «конечный автомат»: q — секунды внутри круга, и каждый кусочек круга — своё состояние:
  // 0 зайчик убежал, а кот ещё ищет его под лапой → 1.1 заметил → 1.5 крадётся → 2.9 прыжок → 3.3 поймал! → 4.7 всё сначала
  const SUN_LOOP = 4.7, LEAP = [2.9, 3.32];
  // first — самый первый круг (под лапой ещё ничего нет), eye — где зайчик: [поворот к нему, расстояние], step — перебирает ли лапами
  function sunPose(q, t, first, eye, step) {
    const seen = first ? ss(.2, .6, q) : ss(.95, 1.25, q), stalk = bump(q, 1.4, 1.9, 2.86, 2.96), wig = bump(q, 2.05, 2.25, 2.72, 2.84), fly = clamp((q - LEAP[0]) / (LEAP[1] - LEAP[0])), air = sin(PI * fly);
    const held = max(ss(3.2, 3.32, q), first ? 0 : 1 - ss(.95, 1.25, q)), hit = bump(q, 3.28, 3.34, 3.4, 3.6), peek = max(bump(q, 4.05, 4.3, 4.6, 4.7), first ? 0 : 1 - ss(.75, 1, q)), pat = bump(q, 3.5, 3.6, 3.9, 4);
    const yaw = clamp(eye[0], -1.1, 1.1) * seen * (1 - held), lift = .3 * air, w = sin(q * 2 * PI * 2.6) * wig, reach = max(ss(.25, .75, fly) * (q < 4.7 ? 1 : 0) * ss(2.9, 3, q), held);
    const walk = k => step * .05 * max(0, sin(t * 13 + k));
    const P = { y: lift - .1 * stalk - .1 * hit - .05 * held, hip: .16 * stalk + .1 * held - .3 * bump(fly, 0, .3, .45, .8) + .12 * hit, chest: .06 * stalk + .1 * held, bend: .16 * w, tail: .5 * stalk + .7 * wig + .3 * held, wag: .9 * stalk + .35 * held, pup: .5 * max(stalk, air) + .2 * held };
    const paw = .2 * reach, push = .55 * bump(fly, .02, .2, .5, .9);
    P.feet = {
      fL: { z: paw - .02 * stalk, y: lift * 1.05 + walk(0) + .035 * max(0, sin(q * 15)) * pat, curl: .8 * air * (1 - fly), out: -.1 * reach },
      fR: { z: paw - .02 * stalk + .03 * peek, y: lift * 1.05 + walk(PI) + .035 * max(0, -sin(q * 15)) * pat + .15 * peek, curl: .8 * air * (1 - fly) + .5 * peek, out: -.1 * reach + .16 * peek },
      hL: { z: .05 * stalk - .16 * bump(fly, 0, .25, .5, .8) + .1 * bump(fly, .5, .8, 1, 1.01), y: lift * .9 + walk(PI) + .02 * max(0, w), push }, hR: { z: .05 * stalk - .16 * bump(fly, 0, .25, .5, .8) + .1 * bump(fly, .5, .8, 1, 1.01), y: lift * .9 + walk(0) + .02 * max(0, -w), push },
    };
    const low = clamp(.5 / max(.4, eye[1])) * seen * (1 - held);
    P.neck = [.16 * stalk + .22 * low + .42 * held + .12 * peek - .2 * air, .45 * yaw - .08 * peek, 0];
    P.head = [.12 * low - .12 * stalk + .3 * held + .1 * peek, .55 * yaw - .1 * peek, .3 * peek + .12 * sin(t * 1.4) * (1 - held) * (1 - stalk)]; // peek — заглядывает под лапу, наклонив голову
    P.look = [clamp(yaw, -.6, .6), -.3]; return P;
  }

  // mouse — механическая мышка из mouse.js. free(x, z) — может ли она тут пробежать, safe(x, z) — можно ли туда прыгать Алексу
  window.makeIdle = (T, scene, { mouse, free, safe, floor = (x, z, y) => y }) => { // floor — на какой высоте пол под мышкой и зайчиком
    // язычок Уголька
    const tongue = new T.Mesh(new T.SphereGeometry(1, 20, 14), new T.MeshStandardMaterial({ color: '#e0707c', roughness: .45 })); tongue.visible = false;
    // снежинка: рисуем один луч и поворачиваем его шесть раз
    const c = document.createElement('canvas'); c.width = c.height = 256;
    { const g = c.getContext('2d'); g.translate(128, 128); g.lineCap = 'round'; for (const [col, w] of [['#3f9fe0', 17], ['#ffffff', 9]]) { g.strokeStyle = col; for (let k = 0; k < 6; k++) { g.rotate(PI / 3); g.lineWidth = w; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, 108); for (const [y, l] of [[42, 24], [72, 30]]) for (const s of [-1, 1]) { g.moveTo(0, y); g.lineTo(s * l, y + l * .7); } g.stroke(); } } }
    const map = new T.CanvasTexture(c); map.colorSpace = T.SRGBColorSpace;
    const sprite = () => { const s = new T.Sprite(new T.SpriteMaterial({ map, transparent: true, depthWrite: false })); s.visible = false; s.renderOrder = 5; scene.add(s); return s; };
    const flake = sprite(), bits = Array.from({ length: 12 }, () => ({ s: sprite(), t: 1, v: new T.Vector3() })), nose = new T.Vector3(), from = new T.Vector3();
    // солнечный зайчик: яркое пятно на полу и мягкое сияние над ним
    const ray = (stops) => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), r = g.createRadialGradient(64, 64, 0, 64, 64, 64); for (const [k, a] of stops) r.addColorStop(k, `rgba(255,255,255,${a})`); g.fillStyle = r; g.fillRect(0, 0, 128, 128); return new T.CanvasTexture(c); };
    const light = (color, stops) => ({ map: ray(stops), color, transparent: true, depthWrite: false, blending: T.AdditiveBlending, toneMapped: false });
    const bunny = new T.Mesh(new T.PlaneGeometry(1, 1).rotateX(-PI / 2), new T.MeshBasicMaterial({ ...light('#ffe9a0', [[0, 1], [.42, .95], [.62, .45], [.8, .12], [1, 0]]), polygonOffset: true, polygonOffsetFactor: -4 }));
    const halo = new T.Sprite(new T.SpriteMaterial(light('#ffdf8a', [[0, .55], [.4, .2], [1, 0]]))); bunny.visible = halo.visible = false; bunny.renderOrder = 3; halo.renderOrder = 6; scene.add(bunny, halo);
    const sun = { n: -1, x: 0, z: 0, ox: 0, oz: 0, tx: 0, tz: 0, hx: 0, hz: 0, ax: 0, az: 0, bx: 0, bz: 0, far: 1, glow: 0, y: 0, step: 0 };
    const turnTo = (x, z, me) => { const a = Math.atan2(x - me.x, z - me.z) - me.yaw; return a - 2 * PI * Math.round(a / (2 * PI)); };
    // куда зайчику убежать: пробуем случайные места, пока не найдём такое, куда Алексу можно прыгнуть
    function hop(me, size) {
      const paws = .43 * size; sun.ox = sun.x; sun.oz = sun.z;
      for (let i = 0; i < 40; i++) {
        const a = me.yaw + (Math.random() < .5 ? -1 : 1) * (.45 + Math.random() * 1.7), r = i < 28 ? 1.05 + Math.random() * .4 : .75, d = r - paws, s = sin(a), c = cos(a), x = me.x + s * r, z = me.z + c * r;
        if (Math.hypot(me.x + s * d - sun.hx, me.z + c * d - sun.hz) > 1.1) continue; // далеко от начала не уходим
        let ok = true; for (let k = 0; k <= r + .3 && ok; k += .15) for (const w of [-.25, 0, .25]) if (!safe(me.x + s * k + c * w, me.z + c * k - s * w)) { ok = false; break; }
        if (ok) { sun.tx = x; sun.tz = z; return; }
      }
      sun.tx = me.x + sin(me.yaw) * paws * 1.3; sun.tz = me.z + cos(me.yaw) * paws * 1.3; // тесно: ловим на месте
    }
    function chase(dt, me, size) {
      const n = Math.floor(t / SUN_LOOP), q = t - n * SUN_LOOP, first = n === 0;
      if (n !== sun.n) { if (first) { sun.hx = me.x; sun.hz = me.z; } sun.n = n; sun.pounce = false; hop(me, size); if (first) { sun.ox = sun.tx; sun.oz = sun.tz; } }
      // зайчик: удирает рывком, потом дрожит на месте, а перед прыжком замирает
      const run = ss(0, .5, q), calm = 1 - ss(2.3, 2.8, q), jig = run * calm * (1 - .6 * ss(1.4, 1.8, q));
      sun.x = mix(sun.ox, sun.tx, run) + .11 * sin(t * 5.3) * jig; sun.z = mix(sun.oz, sun.tz, run) + .11 * sin(t * 7.1 + 1) * jig; sun.y = floor(sun.x, sun.z, me.y);
      // кот: поворачивается к зайчику, потом прыгает
      let yaw = turnTo(sun.x, sun.z, me); const seek = q > (first ? .3 : 1.05) && q < LEAP[0], rate = seek ? 1 - Math.exp(-7 * dt) : 0;
      me.yaw += yaw * rate; sun.step += ((seek ? min(1, abs(yaw) * 4) : 0) - sun.step) * (1 - Math.exp(-14 * dt)); yaw *= 1 - rate;
      const far = Math.hypot(sun.x - me.x, sun.z - me.z);
      if (q >= LEAP[0]) {
        if (!sun.pounce) { const d = max(0, far - .43 * size); sun.pounce = true; sun.ax = me.x; sun.az = me.z; sun.bx = me.x + sin(me.yaw) * d; sun.bz = me.z + cos(me.yaw) * d; sun.last = 0; }
        const k = ss(0, 1, clamp((q - LEAP[0]) / (LEAP[1] - LEAP[0]))); me.x += (sun.bx - sun.ax) * (k - sun.last); me.z += (sun.bz - sun.az) * (k - sun.last); sun.last = k;
      }
      return sunPose(q, t, first, [yaw, far], sun.step);
    }
    let name = null, t = 0, fade = 0, pose = null, burst = -1, run = 0, turn = 0, pace = 1, out = false; const gaze = { yaw: 0, v: 0 }; // gaze — куда повёрнута голова и как быстро она поворачивается

    return {
      free, sun, get on() { return !!name; }, get time() { return t; },
      start(n) { name = n; t = 0; sun.n = -1; sun.step = 0; fade = 1; burst = -1; out = false; },
      stop() { if (!name) return; name = null; if (out) mouse.hide(); out = false; },
      // вызываем каждый кадр ДО cat.animate. me — герой, size — его размер
      update(dt, cat, me, size) {
        const K = IDLE[name]; let eye = null;
        if (name === 'sun') { t += dt; pose = chase(dt, me, size); pose.w = ss(0, .3, t); }
        else if (K) {
          t += dt; const q = t % K.loop;
          if (name === 'mouse' && t > K.out) { // мышка бегает кругами, иногда останавливается и встаёт на задние колёса
            if (!out) { out = true; run = 0; turn = me.yaw + .1; pace = 1; gaze.yaw = gaze.v = 0; }
            const live = t - K.out, stand = live > 2.4 && live % 3.4 > 2.5 ? 1 : 0; run += dt * (1 - ss(2.35, 2.55, live % 3.4) * (live > 2 ? 1 : 0)) * ss(0, .5, live);
            const at = k => { const a = turn + run * 1.75 + .5 * sin(run * 1.1), r = (mix(.62, 1.2, ss(0, .8, run)) + .24 * sin(run * 2.3)) * k; return [me.x + sin(a) * r, me.z + cos(a) * r]; };
            const ok = free(...at(pace + .12)); pace = clamp(pace + (ok ? .5 : -2.5) * dt, .5, 1); // рядом ящик — бежит ближе к коту
            const [x, z] = at(pace); mouse.walk(dt, x, floor(x, z, me.y), z, ss(0, .35, live), stand);
            const dx = x - me.x, dz = z - me.z, a = Math.atan2(dx, dz) - me.yaw; const side = a - 2 * PI * Math.round(a / (2 * PI));
            // За спину кот не смотрит: чем дальше мышка ушла назад, тем прямее он держит голову, а потом встречает мышку с другой стороны.
            // Голова движется как на мягкой пружинке, поэтому не дёргается
            const want = clamp(side, -1.15, 1.15) * (1 - ss(1.5, 2.7, abs(side))); for (let i = 0; i < 2; i++) { gaze.v += (36 * (want - gaze.yaw) - 12 * gaze.v) * dt / 2; gaze.yaw += gaze.v * dt / 2; }
            eye = [side, Math.hypot(dx, dz), gaze.yaw];
          }
          pose = K.pose(t, q, eye); pose.w = ss(0, .55, t);
        } else if (pose) { fade = max(0, fade - dt * 5); if (!fade) pose = null; }
        /* язык */
        const lick = name === 'lick' && pose ? pose.tongue : 0; tongue.visible = lick > .02;
        if (tongue.visible) { if (tongue.parent !== cat.head) cat.head.add(tongue); tongue.position.set(0, -.45 - .05 * lick, .98 + .16 * lick); tongue.rotation.x = .55; tongue.scale.set(.1, .035, .05 + .2 * lick); }
        /* солнечный зайчик */
        sun.glow += ((name === 'sun' ? 1 : 0) - sun.glow) * (1 - Math.exp(-(name === 'sun' ? 6 : 9) * dt)); bunny.visible = halo.visible = sun.glow > .02;
        if (bunny.visible) {
          const k = sun.glow * (.93 + .07 * sin(performance.now() * .009)); bunny.position.set(sun.x, sun.y + .014, sun.z); bunny.rotation.y = .5 * sin(performance.now() * .0011); bunny.scale.set(.42 * size, 1, .34 * size); bunny.material.opacity = k;
          halo.position.set(sun.x, sun.y + .07, sun.z); halo.scale.setScalar(.62 * size); halo.material.opacity = .7 * k;
        }
        /* снежинка */
        flake.visible = false;
        if (name === 'snow') {
          const q = t % K.loop, [a, b] = K.fall, k = clamp((q - a) / (b - a)), left = 1 - k; cat.head.localToWorld(nose.set(0, -.03, 1.3));
          if (q > a && q < K.sneeze) {
            const s = sin(me.yaw), z = cos(me.yaw), side = .32 * sin(q * 2.3) * left, ahead = .42 * left; flake.visible = true;
            flake.position.set(nose.x + s * ahead + z * side, nose.y + 1.25 * left, nose.z + z * ahead - s * side); flake.material.rotation = .9 * sin(q * 1.5) * left + q * .25; flake.scale.setScalar(.09 * size * ss(0, .1, k) * (1 + .12 * sin(PI * clamp((q - b) / .25)))); flake.material.opacity = ss(0, .08, k); from.copy(flake.position);
          } else if (q >= K.sneeze && burst !== Math.floor(t / K.loop)) { // апчхи!
            burst = Math.floor(t / K.loop);
            for (const p of bits) { p.t = 0; p.s.position.copy(from); p.v.set(sin(me.yaw) * 1.5 + (Math.random() - .5) * 1.6, Math.random() * 1.3, cos(me.yaw) * 1.5 + (Math.random() - .5) * 1.6); }
          }
        }
        for (const p of bits) { p.s.visible = p.t < 1; if (p.t < 1) { p.t += dt * .9; p.v.multiplyScalar(Math.exp(-2.5 * dt)); p.v.y -= .5 * dt; p.s.position.addScaledVector(p.v, dt); p.s.material.rotation += dt * 5; p.s.material.opacity = 1 - p.t; p.s.scale.setScalar(.055 * (1 - .4 * p.t)); } }
        return pose && { ...pose, w: pose.w * fade };
      },
    };
  };

  // Бросок мышки: Коготь замахивается золотой лапой. p идёт от 0 до 1
  window.tossPose = p => {
    const go = ss(.22, .45, p);
    return { w: bump(p, 0, .15, .7, 1), y: .02, hip: -.3 * bump(p, 0, .25, .6, 1), chest: mix(-.12, .06, go), neck: [.1, 0, 0], head: [0, 0, 0], feet: { fL: { z: mix(-.1, .34, go), y: mix(.42, .5, go) - .3 * ss(.55, 1, p), curl: mix(1.4, -.5, go), out: .1 } } };
  };
}
