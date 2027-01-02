// Ветер: один на весь остров. Его читают деревья, трава, флаги, парус, бельё, мельница и звук.
// uWind — четыре числа для видеокарты: куда дует (x и z), сила и «часы» ветра. Чем сильнее ветер, тем быстрее идут его часы.
window.WIND ??= T => window.WIND.now ??= (() => {
  const { sin, cos, min, max, exp } = Math, U = { value: new T.Vector4(.94, .34, .3, 0) };
  /* числа, которые можно менять */
  const CALM = .32, RAIN = .5, CLOUDS = .35, HIGH = .5; // сила в ясный день и сколько добавляют дождь, тучи и высота
  let t = 0, power = CALM;
  return {
    uniform: U, get power() { return U.value.z; }, get clock() { return U.value.w; }, get yaw() { return -Math.atan2(U.value.y, U.value.x); },
    // weather — погода, y — высота кота: на горе дует сильнее
    update(dt, weather, y) {
      t += dt; const want = (CALM + weather.rain * RAIN + weather.gray * CLOUDS + HIGH * min(1, max(0, (y - 18) / 45))) * (1 - .8 * weather.fog * (1 - weather.rain)); power += (want - power) * (1 - exp(-dt / 3));
      const gust = 1 + .32 * sin(t * .53) * sin(t * .21 + 1) + .18 * sin(t * 1.27 + 2 * sin(t * .17)), a = .35 + .3 * sin(t * .037); // порывы, и направление понемногу гуляет
      U.value.set(cos(a), sin(a), power * gust, (U.value.w + dt * (.7 + power * gust * 1.3)) % 6283.185);
    },
  };
})();
// Кусочек программы для видеокарты: ткань, которая висит на верёвке. hang — сколько от верёвки до точки
window.hangCloth = (T, parts) => { // parts: [x, y верёвки, z, ширина, высота, цвет]
  const P = [], N = [], C = [], H = [], I = [], col = new T.Color(), n = 7;
  for (const [x, y, z, w, h, c] of parts) { const o = P.length / 3; col.set(c); for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) { P.push(x + (i / n - .5) * w, y - j / n * h, z); N.push(0, 0, 1); const k = .86 + .14 * Math.cos(i * 2.3 + x); C.push(col.r * k, col.g * k, col.b * k); H.push(j / n * h, x); } for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = o + j * (n + 1) + i; I.push(a, a + n + 1, a + 1, a + 1, a + n + 1, a + n + 2); } }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setAttribute('color', new T.Float32BufferAttribute(C, 3)); g.setAttribute('hang', new T.Float32BufferAttribute(H, 2)); g.setIndex(I);
  const mat = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }); mat.name = 'cloth';
  mat.onBeforeCompile = o => { o.uniforms.uWind = window.WIND(T).uniform; o.vertexShader = 'attribute vec2 hang; uniform vec4 uWind;\n' + o.vertexShader
    .replace('#include <beginnormal_vertex>', 'float pull = min(uWind.z, 1.1), turn = pull * (.3 + .36 * sin(uWind.w * 1.9 + hang.y * 1.7)) + .12 * pull * sin(uWind.w * 4.1 + hang.y * 5. + hang.x * 4.); vec3 objectNormal = vec3(.25 * sin(uWind.w * 3. + position.x * 9.) * uWind.z, -sin(turn), cos(turn));')
    .replace('#include <begin_vertex>', 'vec3 transformed = position; transformed.y += hang.x * (1. - cos(turn)); transformed.z += hang.x * sin(turn) + .035 * uWind.z * hang.x * sin(position.x * 9. + uWind.w * 3.); transformed.x += uWind.x * uWind.z * hang.x * .1;'); };
  const m = new T.Mesh(g, mat); m.castShadow = m.receiveShadow = true; return m;
};
