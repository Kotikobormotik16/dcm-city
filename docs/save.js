// Сохранения. На сайте каждая запись зашифрована и с подписью: если её поправить руками, подпись не сойдётся,
// и игра возьмёт запасную копию. Когда игра открыта с диска (у нас, для проверки), всё лежит обычным текстом.
{
  const SITE = location.protocol !== 'file:' || /[?&]seal\b/.test(location.search), box = localStorage, MARK = 's1.', KEYS = ['dcm-squad', 'dcm-kogot', 'dcm-bag', 'dcm-sparks', 'dcm-home', 'dcm-mail', 'dcm-lab', 'dcm-place'];
  const hash = text => { let a = 0x9e3779b1, b = 0x5f356495; for (let i = 0; i < text.length; i++) { const c = text.charCodeAt(i); a = Math.imul(a ^ c, 0x85ebca6b); b = Math.imul(b ^ c, 0xc2b2ae35); a ^= a >>> 13; b ^= b >>> 15; } return (a >>> 0).toString(36) + (b >>> 0).toString(36); };
  // смешиваем буквы с длинным рядом чисел. Если смешать второй раз, получится то же, что было сначала
  const mix = (bytes, key) => { let n = parseInt(hash('лапа' + key).slice(0, 6), 36) | 1; return bytes.map(b => { n = Math.imul(n, 1103515245) + 12345 | 0; return b ^ n >>> 16 & 255; }); };
  const pack = (key, text) => { const body = btoa(String.fromCharCode(...mix(new TextEncoder().encode(text), key))); return MARK + hash(key + text + 'мяу') + '.' + body; };
  const open = (key, raw) => { if (!raw?.startsWith(MARK)) return null; try { const [, sign, body] = raw.split('.'), text = new TextDecoder().decode(mix(Uint8Array.from(atob(body), c => c.charCodeAt(0)), key)); return hash(key + text + 'мяу') === sign ? text : null; } catch { return null; } };
  const spare = key => key + '-copy', S = {
    getItem(key) { const text = open(key, box.getItem(key)); if (text !== null) return text; const copy = open(key, box.getItem(spare(key))); if (copy !== null) box.setItem(key, pack(key, copy)); else box.removeItem(key); return copy; },
    setItem(key, value) { const raw = pack(key, String(value)); box.setItem(key, raw); box.setItem(spare(key), raw); },
    removeItem(key) { box.removeItem(key); box.removeItem(spare(key)); },
  };
  try { if (SITE && !box.getItem('dcm-sealed')) { for (const key of KEYS) { const old = box.getItem(key); if (old !== null && !old.startsWith(MARK)) S.setItem(key, old); } box.setItem('dcm-sealed', '1'); } } catch { /* браузер не разрешает сохранять */ } // старые сохранения один раз запечатываем
  window.SAVE = SITE ? S : { getItem: k => box.getItem(k), setItem: (k, v) => box.setItem(k, v), removeItem: k => box.removeItem(k) };
  window.SITE = SITE;
}
