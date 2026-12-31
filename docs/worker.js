// Помощник (worker): вторая программа, которая работает рядом с игрой. Он лепит зверей, пока игрок бегает.
// Лепка идёт около двух секунд. Если делать её в самой игре, картинка на это время замрёт.
window.makeHelper = (T, SUN) => {
  // помощник не видит файлов игры, поэтому отдаём ему нужный код прямо текстом
  const code = () => {
    const D = window.DOG, data = JSON.stringify(D);
    return `self.window = self; self.document = { createElement: () => new OffscreenCanvas(1, 1), createElementNS: () => new OffscreenCanvas(1, 1) };
      window.LIGHT = () => new Proxy({}, { get: () => ({ value: 0 }) });
      window.DOG = ${data}; window.DOG.clean = ({ ${D.clean.toString()} }).clean;
      window.makeBeast = ${window.makeBeast}; window.makeCat = ${window.makeCat}; window.makeDogBody = ${window.makeDogBody};
      const T = import('https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js');
      onmessage = async e => { const { id, kind, look, fine, sun } = e.data; try {
        const tape = { rec: [] }; kind === 'dog' ? makeDogBody(await T, sun, look, fine, tape) : makeCat(await T, sun, look, tape); const send = [];
        for (const [r] of tape.rec) for (const k in r) if (k !== 'I' && (Array.isArray(r[k]) || ArrayBuffer.isView(r[k]))) { if (Array.isArray(r[k])) r[k] = new Float32Array(r[k]); send.push(r[k].buffer); }
        postMessage({ id, tape: tape.rec }, send); } catch (x) { postMessage({ id, error: String(x && x.stack || x) }); } };`;
  };
  let helper = null, id = 0; const wait = {};
  const start = () => { helper = new Worker(URL.createObjectURL(new Blob([code()], { type: 'text/javascript' }))); helper.onmessage = e => { const { id, tape, error } = e.data; if (error) wait[id].bad(new Error(error)); else wait[id].ok(tape); delete wait[id]; }; helper.onerror = e => { for (const k in wait) { wait[k].bad(new Error(e.message)); delete wait[k]; } }; };
  const make = (kind, look, fine, tape) => kind === 'dog' ? window.makeDogBody(T, SUN, look, fine, tape) : window.makeCat(T, SUN, { ...look, fine }, tape);
  return {
    // вернёт готового зверя. Если помощник не сработал, лепим сами: долго, зато продавец будет
    async build(kind, look, fine = 1) {
      try { if (!helper) start(); const play = await new Promise((ok, bad) => { wait[++id] = { ok, bad }; helper.postMessage({ id, kind, look: kind === 'dog' ? look : { ...look, fine }, fine, sun: SUN }); }); return make(kind, look, fine, { play }); }
      catch (e) { console.log('Помощник не справился: ' + e.message); return make(kind, look, fine); }
    },
    // только форма: по одной форме можно сделать несколько зверей разного цвета. Готового зверя собирает make
    async shape(kind, look, fine) { try { if (!helper) start(); return await new Promise((ok, bad) => { wait[++id] = { ok, bad }; helper.postMessage({ id, kind, look: kind === 'dog' ? look : { ...look, fine }, fine, sun: SUN }); }); } catch (e) { console.log('Помощник не справился: ' + e.message); return null; } },
    make: (kind, look, fine, tape) => make(kind, look, fine, tape ? { play: [...tape] } : undefined),
    stop() { helper?.terminate(); helper = null; },
  };
};
