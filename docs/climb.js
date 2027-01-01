// Кот на крутой скале: поворачивается к ней, распластывается и держится когтями, а если съезжает — перебирает лапами.
{
  const { sin, max } = Math;
  // t — время, k — насколько крепко вцепился (от 0 до 1), slide — съезжает ли он (от 0 до 1)
  window.clingPose = (t, k, slide) => {
    const paw = (a, z, out, front) => { const q = sin(t * 15 + a), up = max(0, q) * slide; return { z: z + .05 * q * slide, y: .01 + .07 * up, out, curl: front ? .25 - .6 * up : .1, push: front ? 0 : .35 }; };
    return { w: k, y: -.15 + .012 * sin(t * (2 + 9 * slide)), hip: .02, chest: -.03, neck: [-.12 - .1 * slide, .16 * sin(t * (.9 + 2 * slide)), 0], head: [-.05, .2 * sin(t * (.7 + 2 * slide)), 0], tail: .1, side: .5 * sin(t * (1.3 + 4 * slide)), pup: .25 + .25 * slide, jaw: .25 * slide, shake: .35 * slide, roll: .05 * sin(t * 9) * slide,
      feet: { fL: paw(0, .21, .34, true), fR: paw(Math.PI, .13, .34, true), hL: paw(Math.PI, -.1, .36, false), hR: paw(0, -.18, .36, false) } };
  };
}
