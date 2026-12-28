// Language of the interface: Russian or English. Loaded before the other scripts.
// In code: Lang.tr('по-русски', 'in English'). In markup: data-en="..." and data-en-title, data-en-placeholder, data-en-aria-label.
(function (root) {
    'use strict';
    // Names as in the wiki and in the official translation of the game. The last four are jokes of the ??? campaign, translated here.
    const REGIONS = {
        'Outskirts': 'Окраина', 'Industrial Complex': 'Промышленный комплекс', 'Drainage System': 'Водосток', 'Garbage Wastes': 'Свалка', 'Shoreline': 'Побережье', 'Pipeyard': 'Трубная база',
        'Shaded Citadel': 'Затенённая цитадель', 'The Exterior': 'Корпус', 'Five Pebbles': 'Пять Галек', 'Chimney Canopy': 'Дымоход', 'Sky Islands': 'Небесный архипелаг', 'Farm Arrays': 'Массивы ферм',
        'Subterranean': 'Подземелье', 'Submerged Superstructure': 'Затонувшая конструкция', 'Outer Expanse': 'Внешняя даль', 'Metropolis': 'Мегаполис', 'Waterfront Facility': 'Прибрежная установка',
        'The Rot': 'Гниль', 'Looks to the Moon': 'Смотрящая-на-Луну', 'Undergrowth': 'Подлесок', 'Silent Construct': 'Безмолвное сооружение', 'Rubicon': 'Рубикон',
        'Suburban Drifts': 'Пригородные наносы', 'Icy Monument': 'Ледяной монумент', 'Glacial Wasteland': 'Ледниковая пустошь', 'Frigid Coast': 'Студёный берег', 'Barren Conduits': 'Пустынные каналы',
        'Solitary Towers': 'Одинокие башни', 'Windswept Spires': 'Обветренные шпили', 'Desolate Fields': 'Опустелые поля', 'Primordial Underground': 'Первозданное подземелье',
        'Painage System': 'Болесток', 'Nachos Will Never Be The Same': 'Начос уже не будет прежним', 'TOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOBS': 'ТРУУУУУУУУУУУУУУУУУУУУУУУУУУУБЫ', 'we forgot to render this one sorry': 'этот мы забыли отрисовать, простите',
    };
    const SLUGCATS = { yellow: ['Монах', 'Monk'], white: ['Выживший', 'Survivor'], red: ['Охотник', 'Hunter'], gourmand: ['Гурман', 'Gourmand'], artificer: ['Техник', 'Artificer'], rivulet: ['Ручей', 'Rivulet'], spear: ['Мастер копья', 'Spearmaster'], saint: ['Святой', 'Saint'], inv: ['???', '???'] };

    // Without storage (private mode) the choice lives in the address: ?lang=en
    const read = () => { try { return root.localStorage.getItem('rwmap.lang'); } catch { return root.location ? new URLSearchParams(root.location.search).get('lang') : null; } };
    const first = () => ((root.navigator?.languages || ['ru']).some((l) => /^(ru|uk|be|kk)\b/i.test(l)) ? 'ru' : 'en'); // no choice yet
    const saved = read(), lang = saved === 'ru' || saved === 'en' ? saved : first();
    let link = ''; try { root.localStorage.getItem('rwmap.lang'); } catch { if (saved && root.location) link = 'lang=' + lang; } // for links to the other page
    const tr = (ru, en) => (lang === 'en' ? en : ru);
    // Russian needs three forms: 1 комната, 2 комнаты, 5 комнат.
    const plural = (n, one, few, many) => { const t = n % 100, u = n % 10; return t > 10 && t < 20 ? many : u === 1 ? one : u > 1 && u < 5 ? few : many; };
    const region = (name) => (lang === 'en' ? name : REGIONS[name] || name);
    const bothRegion = (name) => `${name} ${REGIONS[name] || ''}`; // the search takes either language
    const slugcat = (id) => (SLUGCATS[id] ? tr(...SLUGCATS[id]) : id);

    function set(value) {
        root.document.dispatchEvent(new root.Event('languagechange'));
        try { root.localStorage.setItem('rwmap.lang', value); } catch { const q = new URLSearchParams(root.location.search); q.set('lang', value); root.location.search = q; return; }
        root.location.reload();
    }
    function apply() {
        const d = root.document; d.documentElement.lang = lang;
        root.addEventListener('pageshow', (e) => { if (e.persisted && read() && read() !== lang) root.location.reload(); }); // the Back button may bring a page in the old language
        for (const b of d.querySelectorAll('.lang-switch')) {
            b.textContent = tr('EN', 'RU'); b.title = tr('Switch to English', 'Переключить на русский'); b.lang = tr('en', 'ru'); b.setAttribute('aria-label', b.title);
            b.onclick = () => set(tr('en', 'ru'));
        }
        if (link) for (const a of d.querySelectorAll('a[href="index.html"]')) a.href += '?' + link;
        if (lang !== 'en') return;
        for (const n of d.querySelectorAll('[data-en]')) n.firstChild.nodeValue = n.dataset.en; // keeps an input inside a label
        for (const a of ['title', 'placeholder', 'aria-label']) for (const n of d.querySelectorAll(`[data-en-${a}]`)) n.setAttribute(a, n.getAttribute('data-en-' + a));
    }
    root.Lang = { lang, link, tr, plural, region, bothRegion, slugcat, apply, REGIONS, SLUGCATS };
})(typeof window === 'undefined' ? globalThis : window);
