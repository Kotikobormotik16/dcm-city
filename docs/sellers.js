// Продавцы: стоят за прилавком, смотрят на игрока, кивают и виляют хвостом. Имена, внешность и товары — в goods.js.
// Каждый магазин в городе один, и продавец в нём один. Видно продавца, только когда игрок рядом.
window.makeSellers = (T, SUN, scene, rooms) => {
  const { sin, cos, min, max, hypot, atan2, PI } = Math, clamp = (x, a, b) => min(b, max(a, x)), wrap = a => a - 2 * PI * Math.round(a / (2 * PI));
  const SPOT = [.55, -2.25], ZONE = [-.75, 2.05, -1.25, .55]; // где стоит продавец и откуда с ним можно говорить (в метрах от середины магазина)
  const list = Object.entries(window.SELLERS).map(([shop, who]) => ({ shop, who, rooms: rooms.filter(R => R.shop === shop), body: null, room: null, t: Math.random() * 9, nod: 0, tag: null })).filter(q => q.rooms.length);
  const center = R => hypot(R.S.x - at.x, R.S.z - at.z), at = { x: 0, z: 0 }; let talk = null;

  // табличка с именем над головой
  const tag = window.nameTag = who => {
    const c = document.createElement('canvas'), k = c.getContext('2d'); c.width = 512; c.height = 128; k.textAlign = 'center'; k.lineJoin = 'round';
    const line = (text, y, font, color) => { k.font = font; k.lineWidth = 9; k.strokeStyle = 'rgba(10,20,30,.85)'; k.strokeText(text, 256, y); k.fillStyle = color; k.fillText(text, 256, y); }; line(who.name, 56, '700 54px system-ui, sans-serif', '#fff'); if (who.role) line(who.role, 104, '600 34px system-ui, sans-serif', '#ffd27a');
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; const s = new T.Sprite(new T.SpriteMaterial({ map: t, depthTest: true, depthWrite: false, transparent: true, toneMapped: false })); s.renderOrder = 6; /* после моря, иначе вода закрасит имя */ s.scale.set(1.15, .29, 1); return s;
  };
  // два помощника лепят продавцов: сначала тех, кто ближе к игроку
  const wait = [...list]; for (let i = 0; i < 2; i++) (async () => {
    const helper = window.makeHelper(T, SUN); while (wait.length) {
      wait.sort((a, b) => min(...a.rooms.map(center)) - min(...b.rooms.map(center))); const q = wait.shift(), body = await helper.build(q.who.kind, q.who.look, .6);
      body.group.scale.setScalar(q.who.size); body.group.visible = false; q.tag = tag(q.who); q.tag.visible = false; scene.add(body.group, q.tag); q.body = body;
    } helper.stop();
  })();

  return {
    list, get ready() { return list.every(q => q.body); },
    // с кем сейчас можно поговорить
    near(me) { return list.find(q => { if (!q.body || !q.room || me.y > q.room.S.y + 1.6) return false; const [x, z] = q.local; return x > ZONE[0] && x < ZONE[1] && z > ZONE[2] && z < ZONE[3]; }) || null; },
    talk(q) { talk = q; if (q) this.nod(q); }, nod(q) { if (q.nod > 0) q.more = true; else q.nod = 1; }, // продавец ещё кивает — следующий кивок подождёт, иначе голова дёрнется
    update(dt, me, eye) { // eye — куда смотреть, если это не сам кот (во время разговора продавец смотрит в камеру)
      at.x = me.x; at.z = me.z;
      for (const q of list) {
        if (!q.body) continue; q.t += dt; const R = q.rooms.reduce((a, b) => center(a) < center(b) ? a : b), g = q.body.group, on = !!R.ready && center(R) < 15; /* !! превращает «неизвестно» в «нет» */ q.room = on ? R : null; g.visible = on; q.tag.visible = on && q !== talk && center(R) < 8; if (!on) continue;
        const S = R.S, turn = S.turn * PI / 2, [x, z] = S.world(...SPOT), y = S.y + R.y + (q.who.kind === 'cat' ? .3 : .14), dx = me.x - S.x, dz = me.z - S.z; q.local = [dx * cos(turn) - dz * sin(turn), dx * sin(turn) + dz * cos(turn)];
        g.position.set(x, y, z); g.rotation.y = turn; const e = eye || { x: me.x, y: me.y + .7, z: me.z }, far = hypot(e.x - x, e.z - z), to = wrap(atan2(e.x - x, e.z - z) - turn), see = Math.abs(to) < 1.7;
        q.tag.position.set(x + sin(turn) * .35, y + (q.who.kind === 'cat' ? 1.42 : 1.62) * q.who.size, z + cos(turn) * .35); q.nod = max(0, q.nod - dt * 1.25); if (!q.nod && q.more) { q.more = false; q.nod = 1; }
        const bow = sin(q.nod * PI) ** 2, nod = -.13 * bow, /* один плавный кивок вниз */ dog = q.who.kind === 'dog'; q.body.detail(clamp(5 / center(R), .4, 1));
        // без игрока продавец оглядывается по сторонам, а рядом с игроком смотрит на него
        q.body.animate({ speed: 0, vy: 0, ground: true, turn: 0, sun: .5, floor: () => 0, lookX: see ? clamp(to, -.75, .75) : sin(q.t * .5) * .5, lookY: (see ? clamp((e.y - y - .8 * q.who.size) / far, -.35, .35) : 0) + nod, wag: dog ? far < 4 ? .9 : .3 : 0, jaw: dog && q === talk ? bow * (.12 + .1 * sin(q.t * 9)) : 0 }, dt);
      }
    },
    // камера для разговора: продавец в левой части экрана, а справа окно магазина
    view(q, camera) {
      const S = q.room.S, a = S.turn * PI / 2, s = q.who.size, dog = q.who.kind === 'dog', y = S.y + q.room.y + (dog ? .14 : .3) + (dog ? 1.02 : .8) * s, P = (x, z) => S.world(x, z), wide = camera.aspect > 1.2 ? .62 : 0;
      const c = P(SPOT[0] + .35, -.42), t = P(SPOT[0] + wide, SPOT[1] + .3); camera.position.set(c[0], y + .22, c[1]); camera.lookAt(t[0], y - .1, t[1]); camera.fov = 46; camera.updateProjectionMatrix();
    },
  };
};
