// Ледяной щит Пурги: льдинки кружатся вокруг, прозрачный купол блестит гранями, на полу — большая снежинка.
// Правила (сколько держится, сколько стоит) лежат в main.js, а здесь только то, что видно.
window.makeShield = (T, scene) => {
  const { sin, cos, min, max, exp, PI } = Math, R = (a, b) => a + (b - a) * Math.random();
  const ORBIT = 18, BITS = 60, SIZE = 1.22, HIGH = .56; // льдинок в кругу, осколков, радиус купола, высота его середины

  // все льдинки и осколки — один предмет, повторённый много раз: видеокарте так легче
  const crystal = new T.LatheGeometry([[0, -1], [.5, -.4], [.42, .45], [0, 1]].map(p => new T.Vector2(...p)), 6);
  const ice = new T.InstancedMesh(crystal, new T.MeshStandardMaterial({ color: '#8fd6fb', roughness: .1, transparent: true, opacity: .9, emissive: '#1a78c8', emissiveIntensity: .4, flatShading: true }), ORBIT + BITS);
  ice.castShadow = true; ice.frustumCulled = false; scene.add(ice);
  const o = new T.Object3D(), put = i => { o.updateMatrix(); ice.setMatrixAt(i, o.matrix); };
  const orbit = Array.from({ length: ORBIT }, (_, i) => { const row = i % 3; return { a: i / ORBIT * 2 * PI, y: [.2, .62, 1.02][row], r: [1.12, 1.22, .98][row], v: [1.9, -1.5, 2.3][row], h: R(.17, .27), s: R(0, 6) }; });
  const bits = Array.from({ length: BITS }, () => ({ t: 1, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, h: .1, a: 0, floor: 0 })); let next = 0;
  const chip = (x, y, z, vx, vy, vz, h, floor) => Object.assign(bits[next++ % BITS], { t: 0, x, y, z, vx, vy, vz, h, a: R(0, 6), floor });

  // купол: у каждой грани своя яркость, а от удара по граням бежит светлая волна
  const dome = new T.IcosahedronGeometry(1, 3), F = []; for (let i = 0; i < dome.attributes.position.count; i += 3) { const q = Math.random(); F.push(q, q, q); }
  dome.setAttribute('q', new T.Float32BufferAttribute(F, 1));
  const bubble = new T.Mesh(dome, new T.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { uT: { value: 0 }, uA: { value: 0 }, uHit: { value: new T.Vector3(0, 0, 1) }, uWave: { value: 1 } },
    vertexShader: `attribute float q; varying float vQ, vRim; varying vec3 vD; void main(){ vQ = q; vD = normalize(position); vec4 w = modelMatrix * vec4(position, 1.);
      vRim = 1. - abs(dot(normalize(mat3(modelMatrix) * position), normalize(cameraPosition - w.xyz))); gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `uniform float uT, uA, uWave; uniform vec3 uHit; varying float vQ, vRim; varying vec3 vD; void main(){
      float shine = pow(.5 + .5 * sin(uT * 2.2 + vQ * 40.), 10.), far = acos(clamp(dot(normalize(vD), uHit), -1., 1.));
      float wave = (1. - uWave) * smoothstep(.55, 0., abs(far - uWave * 2.8)) * (.5 + .5 * vQ);
      float a = .07 + .10 * vQ + .62 * pow(vRim, 2.6) + .22 * shine + .85 * wave;
      gl_FragColor = vec4(mix(vec3(.38,.74,.98), vec3(.95,.99,1.), clamp(pow(vRim, 4.) + shine * .6 + wave, 0., 1.)), min(.92, a) * uA); }`,
  })); bubble.renderOrder = 3; scene.add(bubble);

  // снежинка на полу: шесть одинаковых лучей
  const c = document.createElement('canvas'); c.width = c.height = 512;
  { const g = c.getContext('2d'); g.translate(256, 256); g.lineCap = 'round'; g.strokeStyle = '#f2fbff'; g.shadowColor = '#4db8ff'; g.shadowBlur = 12;
    for (let k = 0; k < 6; k++) { g.rotate(PI / 3); g.lineWidth = 9; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, 232); g.stroke(); g.lineWidth = 6; g.beginPath(); for (const [y, l] of [[60, 34], [110, 62], [160, 50], [200, 26]]) for (const s of [-1, 1]) { g.moveTo(0, y); g.lineTo(s * l, y + l * .62); } g.stroke(); } }
  const map = new T.CanvasTexture(c); map.colorSpace = T.SRGBColorSpace;
  const flake = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false })); flake.rotation.x = -PI / 2; flake.renderOrder = 2; scene.add(flake);

  let open = 0, on = false, wave = 1, was = false; const at = { x: 0, y: 0, z: 0, floor: 0 };
  const where = (p, time, k) => { const a = p.a + time * p.v; return [at.x + sin(a) * p.r * k, at.y + p.y + .05 * sin(time * 3 + p.s), at.z + cos(a) * p.r * k, a]; };
  return {
    // удар пришёл со стороны (x, z): оттуда летят осколки
    hit(x, z) {
      const l = Math.hypot(x, z) || 1; x /= l; z /= l; bubble.material.uniforms.uHit.value.set(x, .1, z).normalize(); wave = 0;
      for (let i = 0; i < 12; i++) chip(at.x + x * 1.1, at.y + R(.3, .9), at.z + z * 1.1, x * R(1, 3.5) + R(-1.6, 1.6), R(.5, 3), z * R(1, 3.5) + R(-1.6, 1.6), R(.04, .1), at.floor);
    },
    // left — сколько секунд щит ещё держится (0 — щита нет)
    update(dt, time, x, y, z, floor, left) {
      Object.assign(at, { x, y, z, floor }); on = left > 0;
      if (was && !on) for (const p of orbit) { const [px, py, pz, a] = where(p, time, 1); chip(px, py, pz, sin(a) * R(1.5, 3.5), R(1, 3), cos(a) * R(1.5, 3.5), p.h * .8, floor); } // щит кончился: льдинки разлетаются
      was = on; open = on ? min(1, open + dt * 2.6) : 0; wave = min(1, wave + dt * 1.8);
      const u = open - 1, pop = open ? 1 + 2.7 * u * u * u + 1.7 * u * u : 0; // выскакивает чуть дальше и возвращается, как пружинка
      const warn = left < .8 ? .55 + .45 * sin(time * 26) : 1; // скоро растает — мигает
      orbit.forEach((p, i) => {
        if (!on) o.scale.setScalar(0); else { const [px, py, pz, a] = where(p, time, pop); o.position.set(px, y + (py - y) * pop, pz); o.rotation.set(.25 * sin(time * 2 + p.s), a, .3 * sin(time * 1.7 + p.s)); o.scale.set(p.h * .5 * pop, p.h * pop, p.h * .5 * pop); }
        put(i);
      });
      bits.forEach((b, i) => {
        if (b.t < 1) { b.t += dt * 1.15; b.vy -= 9 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; if (b.y < b.floor + .03) { b.y = b.floor + .03; b.vy *= -.35; b.vx *= .6; b.vz *= .6; } }
        const s = b.t < 1 ? b.h * (1 - b.t * b.t) : 0; o.position.set(b.x, b.y, b.z); o.rotation.set(b.a + b.t * 9, b.a, b.t * 7); o.scale.set(s * .5, s, s * .5); put(ORBIT + i);
      });
      ice.instanceMatrix.needsUpdate = true; ice.visible = on || bits.some(b => b.t < 1);
      bubble.visible = flake.visible = on; if (!on) return;
      bubble.position.set(x, y + HIGH, z); bubble.scale.setScalar(SIZE * max(.01, pop)); bubble.rotation.y = 0;
      const q = bubble.material.uniforms; q.uT.value = time; q.uA.value = open * warn; q.uWave.value = wave;
      flake.position.set(x, floor + .035, z); flake.rotation.z = time * .5; flake.scale.setScalar(3 * max(.01, pop)); flake.material.opacity = .8 * open * warn * exp(-2 * max(0, y - floor));
    },
  };
};
