// Зона лечения: зелёный круг на полу. Зашёл — здоровье сразу полное. Сделана для бета-теста, чтобы не ждать.
window.makeHealZone = (T, scene, { x, z, r }) => {
  const { sin, cos, max, hypot, PI } = Math;
  const root = new T.Group(); root.position.set(x, 0, z); scene.add(root);
  const picture = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d')); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t; };
  const cross = (g, x, y, s) => { g.fillRect(x - s / 6, y - s / 2, s / 3, s); g.fillRect(x - s / 2, y - s / 6, s, s / 3); };

  // круг с белым крестом на полу
  const paint = picture(512, 512, g => {
    g.fillStyle = '#1f9d55'; g.beginPath(); g.arc(256, 256, 250, 0, 2 * PI); g.fill();
    g.strokeStyle = '#eafff1'; g.lineWidth = 16; g.beginPath(); g.arc(256, 256, 226, 0, 2 * PI); g.stroke();
    g.fillStyle = '#ffffff'; cross(g, 256, 256, 250);
  });
  const floor = new T.Mesh(new T.CircleGeometry(r, 64), new T.MeshLambertMaterial({ map: paint, emissive: '#1c8f4c', emissiveIntensity: .3, transparent: true, polygonOffset: true, polygonOffsetFactor: -1 }));
  floor.rotation.x = -PI / 2; floor.position.y = .008; floor.receiveShadow = true; root.add(floor);

  // светящаяся стенка: внизу яркая, кверху тает
  const wall = new T.Mesh(new T.CylinderGeometry(r, r, 1.1, 64, 1, true), new T.ShaderMaterial({
    transparent: true, depthWrite: false, side: T.DoubleSide, uniforms: { uA: { value: .4 } },
    vertexShader: 'varying float vY; void main(){ vY = uv.y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: 'varying float vY; uniform float uA; void main(){ gl_FragColor = vec4(.35, 1., .55, uA * pow(1. - vY, 2.2)); }',
  }));
  wall.position.y = .56; root.add(wall);

  // зелёные крестики медленно летят вверх
  const plus = picture(64, 64, g => { g.fillStyle = '#7dffa8'; cross(g, 32, 32, 48); });
  const bits = Array.from({ length: 12 }, (_, i) => { const s = new T.Sprite(new T.SpriteMaterial({ map: plus, transparent: true, depthWrite: false })); root.add(s); return { s, t: i / 12, a: i * 2.4, d: r * (.35 + i % 4 * .18) }; });

  let glow = 0;
  return {
    has: (px, py, pz) => py > -.1 && py < 1.5 && hypot(px - x, pz - z) < r,
    flash() { glow = 1; }, // вспышка, когда кот вылечился
    update(dt, time) {
      glow = max(0, glow - dt * 1.3);
      wall.material.uniforms.uA.value = .4 + .08 * sin(time * 2.5) + glow * .55; wall.scale.y = 1 + glow * .7; wall.position.y = .01 + .55 * wall.scale.y;
      floor.material.emissiveIntensity = .3 + glow * 1.2;
      for (const b of bits) {
        b.t = (b.t + dt * (.28 + glow * .9)) % 1; const a = b.a + b.t * .8;
        b.s.position.set(cos(a) * b.d, .1 + b.t * 1.3, sin(a) * b.d); b.s.scale.setScalar(.11 + glow * .07); b.s.material.opacity = sin(PI * b.t) * .85;
      }
    },
  };
};
