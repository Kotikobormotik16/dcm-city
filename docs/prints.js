// Следы: отпечатки лап и колея от повозки. Остаются на песке, на снегу и на грунтовой дороге, а мокрые лапы печатают и на камнях, и на досках.
// Кто-то наступил — зовём PRINTS.step(группа, x, z, { dog, wet }), где x и z — место лапы у самого зверя. Повозка зовёт PRINTS.wheel(...).
{
  const MAX = 1400, FAR = 34; // сколько следов хранится: новый ложится на место самого старого. Дальше FAR метров новых не печатаем
  const LIFE = { snow: 110, sand: 75, wet: 11, surf: 6 }, DEEP = { snow: 1, sand: .85, road: .5, wet: .62 }; // сколько секунд живёт след и насколько он тёмный
  const none = { step() {}, wheel() {}, update() {}, count: () => 0 }; window.PRINTS = none;
  window.makePrints = (T, scene, { ground, slope, surface, SUN }) => {
    const { sin, cos, min, hypot } = Math, g = new T.InstancedBufferGeometry(), eye = { x: 0, z: 0 };
    g.setAttribute('position', new T.Float32BufferAttribute([-1, 0, -1, 1, 0, -1, 1, 0, 1, -1, 0, 1], 3)); g.setIndex([0, 2, 1, 0, 3, 2]);
    const attr = (name, n) => { const a = new T.InstancedBufferAttribute(new Float32Array(MAX * n), n); a.setUsage(T.DynamicDrawUsage); g.setAttribute(name, a); return a; };
    const P = attr('p', 4), R = attr('r', 3), F = attr('f', 3), K = attr('k', 4); // p — место и время рождения, r и f — куда у следа право и перёд, k — вид, сколько живёт, темнота, на чём он
    for (let i = 0; i < MAX; i++) K.setXYZW(i, 0, 0, 0, 0);
    const uniforms = { uT: { value: 0 }, uC: { value: new T.Vector3() }, uSun: { value: new T.Vector3(...SUN).normalize() }, uFar: { value: FAR * 1.5 } };
    // картинку не рисуем поверх, а умножаем: земля под следом становится темнее. Поэтому он одинаково хорош и днём, и ночью
    const mat = new T.ShaderMaterial({ uniforms, transparent: true, depthWrite: false, blending: T.MultiplyBlending, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3,
      vertexShader: `attribute vec4 p, k; attribute vec3 r, f; uniform float uT, uFar; uniform vec3 uC, uSun; varying vec2 vP, vL; varying float vA; varying vec2 vK;
        void main(){ vec3 w = p.xyz + r * position.x + f * position.z; float age = uT - p.w; vP = position.xz; vK = k.xw; vL = vec2(dot(normalize(r), uSun), dot(normalize(f), uSun));
          vA = k.z * smoothstep(k.y, k.y * .55, age) * smoothstep(uFar, uFar * .6, distance(w, uC)); gl_Position = vA < .004 ? vec4(2., 2., 2., 1.) : projectionMatrix * viewMatrix * vec4(w, 1.); }`,
      fragmentShader: `varying vec2 vP, vL, vK; varying float vA;
        float spot(vec2 p, vec2 c, vec2 s, float a){ p -= c; p = vec2(p.x * cos(a) + p.y * sin(a), p.y * cos(a) - p.x * sin(a)) / s; return 1. - smoothstep(.55, 1.15, length(p)); }
        float paw(vec2 p){ p.x = abs(p.x); float d = max(spot(p, vec2(0., -.30), vec2(.40, .30), 0.), spot(p, vec2(.20, -.46), vec2(.21, .20), .3)); // большая подушечка из трёх бугорков
          d = max(d, spot(p, vec2(.20, .44), vec2(.17, .24), -.12)); d = max(d, spot(p, vec2(.53, .10), vec2(.16, .22), -.45)); // и четыре пальца
          if (vK.x > .5) { d = max(d, .8 * spot(p, vec2(.22, .80), vec2(.055, .12), -.1)); d = max(d, .8 * spot(p, vec2(.66, .40), vec2(.055, .12), -.5)); } return d; } // у собак видны когти: прятать их они не умеют
        float line(vec2 p, vec2 b){ float h = clamp(dot(p, b) / dot(b, b), 0., 1.); return 1. - smoothstep(.05, .14, length(p - b * h)); }
        float shape(vec2 p){ if (vK.x < 1.5) return paw(p); if (vK.x > 2.5) { p.y += .2; p.x = abs(p.x); return max(line(p, vec2(0., .95)), max(line(p, vec2(.62, .62)), line(p, vec2(0., -.45)))); } // куриная лапка: три пальца вперёд и один назад
          return (1. - smoothstep(.55, .95, abs(p.x))) * (.8 + .2 * step(.5, fract(p.y * 2.))); } // а это колея
        void main(){ float d = shape(vP); if (d * vA < .01) discard; float light = vK.y > 1.5 ? 0. : clamp((d - shape(vP + vL * .13)) * .9, -.35, .6); // край ямки со стороны солнца в тени
          vec3 tint = vK.y > 1.5 ? vec3(.55, .58, .62) : vK.y > .5 ? vec3(.60, .69, .84) : vec3(.58, .49, .40); float a = clamp(d * .8 + light * .5, 0., 1.) * vA; gl_FragColor = vec4(mix(vec3(1.), tint, a), 1.); }`,
    });
    const mesh = new T.Mesh(g, mat); g.instanceCount = MAX; mesh.frustumCulled = false; mesh.renderOrder = 1; mesh.userData.skip = true; scene.add(mesh);
    let next = 0, time = 0, all = 0;
    // на чём стоит лапа: снег, песок, грунт или мокрый след на твёрдом. Ничего — значит следа не будет
    const under = (x, z, y, wet) => { const h = ground(x, z), k = surface(x, z, y); if (h < .04 && k !== 'wood') return null; if (k === 'snow') return ['snow', DEEP.snow, LIFE.snow, 1]; if (k === 'sand') return h < .42 ? ['sand', DEEP.sand, LIFE.surf, 0] : ['sand', h < 1.5 ? DEEP.sand : DEEP.road, LIFE.sand, 0]; return wet > 0 && k !== 'grass' ? ['wet', DEEP.wet * min(1, wet), LIFE.wet, 2] : null; }; // у самой воды след скоро смоет волна
    function put(x, z, y, yaw, wide, long, kind, on, flat) {
      const i = next++ % MAX, [sx, sz] = flat ? [0, 0] : slope(x, z), s = sin(yaw), c = cos(yaw); all++; if (!flat) y = ground(x, z);
      P.setXYZW(i, x, y + .009, z, time); R.setXYZ(i, c * wide, (c * sx - s * sz) * wide, -s * wide); F.setXYZ(i, s * long, (s * sx + c * sz) * long, c * long); K.setXYZW(i, kind, on[2], on[1], on[3]);
      for (const a of [P, R, F, K]) { a.addUpdateRange(i * a.itemSize, a.itemSize); a.needsUpdate = true; }
    }
    return window.PRINTS = {
      step(body, x, z, { dog = false, bird = false, wet = 0, front = true } = {}) {
        const k = body.scale.x, at = body.position, yaw = body.rotation.y, s = sin(yaw), c = cos(yaw), X = at.x + (c * x + s * z) * k, Z = at.z + (c * z - s * x) * k; if (hypot(X - eye.x, Z - eye.z) > FAR) return;
        const on = under(X, Z, at.y, wet); if (!on) return; const size = (dog ? .1 : bird ? .07 : .084) * k * (front ? 1 : .92); put(X, Z, at.y, yaw + (x > 0 ? .1 : -.1), size, size, dog ? 1 : bird ? 3 : 0, on, on[3] === 2);
      },
      wheel(x, z, y, yaw, long) { const on = under(x, z, y, 0); if (on) put(x, z, y, yaw, .04, long / 2, 2, [on[0], on[1] * .8, on[2], on[3]], false); },
      // rain — дождь или снегопад: следы стираются быстрее
      update(dt, me, rain = 0) { for (const a of [P, R, F, K]) if (!a.needsClear) { a.needsClear = true; a.onUpload(() => a.clearUpdateRanges()); } time += dt; if (rain > .1) for (let n = 0; n < 12; n++) { const i = (this.turn = ((this.turn || 0) + 1) % MAX), life = K.getY(i), age = time - P.getW(i); if (life > 24 && age < life) { K.setY(i, Math.max(24, age * 1.3)); K.addUpdateRange(i * 4, 4); K.needsUpdate = true; } } uniforms.uT.value = time; uniforms.uC.value.set(me.x, me.y, me.z); eye.x = me.x; eye.z = me.z; },
      count: () => all, mesh,
    };
  };
}
