// Кот на крутой скале: поворачивается к ней, распластывается и держится когтями, а если съезжает — перебирает лапами.
{
  const { sin, max } = Math;
  // q — качание: копится понемногу и, когда кот съезжает, чуть быстрее. Если вместо этого умножать всё время игры на скорость, голова и хвост дёргаются.
  // t — время, k — насколько крепко вцепился (от 0 до 1), slide — съезжает ли он (от 0 до 1)
  window.clingPose = (t, q, k, slide) => {
    const paw = (a, z, out, front) => { const s = sin(t * 11 + a), up = max(0, s) * slide; return { z: z + .05 * s * slide, y: .01 + .07 * up, out, curl: front ? .25 - .6 * up : .1, push: front ? 0 : .35 }; };
    return { w: k, y: -.15 + .012 * sin(q * 2), hip: .02, chest: -.03, neck: [-.12 - .1 * slide, .14 * sin(q * .9), 0], head: [-.05, .14 * sin(q * .7), 0], tail: .1, side: .4 * sin(q * 1.3), pup: .25 + .25 * slide, jaw: .25 * slide, roll: .025 * sin(t * 5.5) * slide,
      feet: { fL: paw(0, .21, .34, true), fR: paw(Math.PI, .13, .34, true), hL: paw(Math.PI, -.1, .36, false), hR: paw(0, -.18, .36, false) } };
  };
}
