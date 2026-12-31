// Горожане: как они выглядят и как их зовут. Как они себя ведут, написано в people.js, а полиция — в wanted.js.
// Форм немного, но у каждой формы несколько окрасов. Форму долго лепить, а перекрасить — почти мгновенно.
{
  const eyes = (a, b, o = {}) => ({ er: .29, ex: .42, ey: .1, up: .8, lo: .64, sl: -.02, pup: .5, hl: .9, color: [a, b], ...o });
  // краски для котов: тёмная шерсть, средняя, светлая (у каждой от и до) и нос
  const C = {
    ink: [[.012, .012, .016], [.035, .03, .03]], ash: [[.05, .055, .066], [.17, .18, .21]], smoke: [[.13, .14, .16], [.3, .32, .36]], fox: [[.2, .055, .01], [.5, .18, .04]], choco: [[.04, .018, .008], [.13, .062, .026]], sand: [[.3, .19, .09], [.62, .45, .25]],
    milk: [[.58, .57, .55], [.93, .93, .92]], cream: [[.55, .45, .33], [.9, .8, .64]], honey: [[.32, .16, .04], [.62, .36, .12]], blue: [[.07, .09, .13], [.2, .25, .33]],
  };
  const half = c => [0, 1, 2].map(i => (c[0][i] + c[1][i]) / 2 * .8);
  // paint(тёмная, средняя, светлая, нос, глаза)
  const paint = (d, m, l, nose, e) => ({ dark: C[d], ...(m ? { mid: C[m] } : {}), light: C[l], skin: [half(C[d]), half(C[l]), half(C[m || d])], nose, tint: e });
  const cat = (coat, muz, ear, cheek, wide, ruff, tail, eye, paints, o = {}) => ({ kind: 'cat', size: 1, coat, base: { muz, ear, cheek, wide, len: 1, ruff, tail, coat, ...o }, eye, paints });
  const dog = (size, look, coats) => ({ kind: 'dog', size, base: { vest: 6, angry: 0, ...look }, coats });
  window.FOLK = {
    fine: .22, // густота шерсти прохожего. У героев — 1
    shapes: [
      cat('stripes', 1.02, 1.5, .56, 1.02, 1, 1, {}, [paint('fox', 'honey', 'cream', '#c9776a', ['#b7d36a', '#4d7f1c']), paint('ash', 'smoke', 'milk', '#a8706c', ['#e8c040', '#94701a'])]),
      cat('tux', 1, 1.42, .6, 1.12, 1.1, .9, { er: .31 }, [paint('ink', null, 'milk', '#33262a', ['#9fd05a', '#3f7a1c']), paint('blue', null, 'milk', '#8a6a70', ['#e8b040', '#8a5a14'])]),
      cat('spots', .94, 1.34, .66, 1.2, 1.2, 1.15, { up: .86 }, [paint('choco', null, 'milk', '#d08f88', ['#8fc7e0', '#3a74a4']), paint('fox', null, 'milk', '#d8958a', ['#a8cf6a', '#4c7c20'])]),
      cat('siam', 1.14, 1.72, .46, .9, .8, .75, { sl: .16, up: .66 }, [paint('choco', null, 'cream', '#4a3532', ['#8fd0f2', '#2c78c0']), paint('ash', null, 'milk', '#6a5a60', ['#9fdcf0', '#3a88b8'])]),
      cat('plain', .9, 1.26, .74, 1.36, 1.35, 1.3, { er: .3, up: .7, sl: -.1 }, [paint('smoke', null, 'milk', '#7c6a72', ['#f0b545', '#a8641a']), paint('sand', null, 'cream', '#d08f88', ['#8fc7a0', '#2c6a4a'])], { bib: 1 }),
      cat('stripes', 1.12, 1.64, .5, .94, .9, 1.05, { sl: .14, up: .7, pup: .3 }, [paint('ink', 'sand', 'cream', '#7a4a3e', ['#d8d23e', '#8a8010']), paint('choco', 'fox', 'milk', '#b06a5a', ['#7fcfa8', '#1f7450'])], { notch: true }),
      cat('spots', 1.06, 1.56, .52, .98, 1.3, 1.35, { er: .3 }, [paint('ink', null, 'milk', '#d58a8c', ['#58d0bc', '#0c6a66']), paint('honey', null, 'milk', '#d58a8c', ['#f0c545', '#a87a1a'])]),
      cat('plain', 1.08, 1.6, .5, 1, .9, 1, { sl: .1, up: .74 }, [paint('ink', null, 'cream', '#241c20', ['#f0a030', '#94560e']), paint('fox', null, 'cream', '#c9776a', ['#9fd05a', '#3f7a1c'])]),
      dog(.9, { mark: 1, ear: 3, tail: 1, eye: 0, collar: 3, muz: .8, cheek: 1.05, fluff: 1, eyeSize: 1.25 }, [5, 7]),
      dog(.82, { mark: 3, ear: 1, tail: 1, eye: 1, collar: 2, muz: .7, earLen: .8, body: .9, fluff: .8, eyeSize: 1.35 }, [4, 3]),
      dog(1.02, { mark: 6, ear: 2, tail: 0, eye: 5, collar: 3, muz: 1, cheek: 1, fluff: 1.5, eyeSize: 1.1 }, [3, 6]),
      dog(1, { mark: 2, ear: 0, tail: 1, eye: 3, collar: 3, muz: .86, cheek: 1.12, earLen: .82, body: 1.06, fluff: 1.4, eyeSize: 1.05 }, [5, 8]),
      dog(.94, { mark: 5, ear: 3, tail: 3, eye: 0, hat: 2, collar: 3, muz: .9, earLen: 1.2, body: 1.12, fluff: .7, eyeSize: 1.2 }, [5, 1]),
      dog(.86, { mark: 4, ear: 2, tail: 2, eye: 3, collar: 2, muz: .62, wide: 1.25, cheek: 1.2, body: 1.2, fluff: .5, eyeSize: 1.3 }, [3, 0]),
      dog(.98, { mark: 1, ear: 0, tail: 3, eye: 1, hat: 4, collar: 2, muz: .95, fluff: 1, eyeSize: 1.15 }, [7, 4]),
      dog(.9, { mark: 0, ear: 1, tail: 0, eye: 5, face: 1, collar: 3, muz: .92, fluff: 1.1 }, [8, 5]),
    ],
    // полиция — наши сохранённые псы из dogbody.js (DOG.saved). place — где служит, count — сколько таких псов может прибежать сразу
    // Клыка здесь нет: он главный босс в миссии
    cops: [['Капитан', 'город', 5], ['Кекс', 'город', 5], ['Иней', 'горы', 5], ['Трактор', 'ферма', 5]].map(([name, place, count]) => ({ kind: 'dog', size: 1, name, place, count, base: window.DOG.saved.find(q => q.name === name).look })),
    // внешность зверя: форма и номер окраса
    look(shape, i) { if (shape.kind === 'dog') return shape.coats ? { ...shape.base, coat: shape.coats[i] } : shape.base; const { tint, ...p } = shape.paints[i]; return { ...shape.base, ...p, eyes: eyes(...tint, shape.eye) }; },
    names: 'Калач,Тучка,Пират,Ириска,Граф,Плюша,Гром,Фантик,Кнопка,Батон,Искорка,Жук,Вафля,Черныш,Пончик,Лапша,Барон,Ягодка,Шнурок,Клякса,Рыжик,Умник,Боцман,Пуговка,Зефир,Стрелка,Тишка,Груша,Космос,Персик,Булка,Маркиз,Изюм,Молния,Кефир,Снежок,Дымок,Варежка,Тоффи,Арбуз,Белка,Кактус,Ракета,Пломбир,Чижик,Пенёк,Лимон,Мята,Орешек,Пятница,Хвостик,Репка,Сырок,Тапок,Уголёк,Финик,Халва,Цапля,Чайка,Шишка,Щавель,Эклер,Юла,Яша,Бантик,Вихрь,Гайка,Джем,Ёжик,Жемчуг,Зорька,Игрушка,Йогурт,Компот,Лютик,Мотор,Нота,Омлет,Помпон,Ромашка,Сухарик,Тыква,Укроп,Фишка,Хрустик,Цветик,Черника,Шарик,Щётка,Эхо,Юнга,Янтарь,Брусника,Винтик,Гречка,Динь,Ерошка,Журавль,Зайка,Инжир'.split(','),
  };
}
