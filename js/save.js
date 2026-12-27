// Reads progress out of a Rain World save file. The text never leaves the page.
(function (root) {
    'use strict';
    const SLUGS = { White: 'white', Yellow: 'yellow', Red: 'red', Gourmand: 'gourmand', Artificer: 'artificer', Rivulet: 'rivulet', Spear: 'spear', Saint: 'saint', Inv: 'inv' };
    const unescape = (t) => t.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&#x([0-9a-f]+);/gi, (m, h) => { const c = parseInt(h, 16); return c <= 0x10ffff ? String.fromCodePoint(c) : m; }).replace(/&amp;/g, '&');
    const list = (t, sep) => (t ? t.split(sep).filter(Boolean) : []);

    function parseSave(text) {
        // Two parallel lists: names and contents. A backup sits beside the real save, only "save" counts.
        const part = (tag) => { const m = text.match(new RegExp('<' + tag + '\\b[^>]*>([^]*?)</' + tag + '>')); return m ? [...m[1].matchAll(/<anyType\b(?:[^>]*\/>|[^>]*>([^<]*)<\/anyType>)/g)].map((x) => x[1] || '') : []; };
        const entry = part('Values')[part('Keys').indexOf('save')];
        if (!entry) throw new Error('В файле нет сохранения Rain World');
        const body = unescape(entry);
        const field = (t, name, div) => { const m = t.match(new RegExp('(?:^|A>)' + name + '<' + div + 'B>([^]*?)<' + div + 'A>')); return m ? m[1] : null; };
        const out = { slugcats: {}, shelters: [], tokens: {} };
        for (const state of body.split('SAVE STATE<progDivB>').slice(1)) {
            const t = state.split('<progDivA>')[0];
            const slug = SLUGS[field(t, 'SAV STATE NUMBER', 'sv')];
            const den = field(t, 'DENPOS', 'sv');
            if (!slug || !den) continue;
            const deaths = field(t, 'DEATHPERSISTENTSAVEDATA', 'sv') || '';
            out.slugcats[slug] = {
                den, cycle: parseInt(field(t, 'CYCLENUM', 'sv'), 10) || 0,
                karma: (parseInt(field(deaths, 'KARMA', 'dp'), 10) || 0) + 1, karmaCap: (parseInt(field(deaths, 'KARMACAP', 'dp'), 10) || 0) + 1,
                gates: list(field(deaths, 'UNLOCKEDGATES', 'dp'), '<dpC>'),
                echoes: list(field(deaths, 'GHOSTS', 'dp'), ',').filter((g) => g.endsWith(':2')).map((g) => g.split(':')[0]),
            };
        }
        const misc = body.split('MISCPROG<progDivB>')[1] || '';
        for (const m of misc.matchAll(/SHELTERLIST<mpdB>[^<]*<mpdB>([^]*?)<mpdA>/g)) out.shelters.push(...list(m[1], '<mpdC>'));
        const tokens = (name) => list(field(misc, name, 'mpd'), ',');
        out.tokens = { BlueToken: tokens('SANDBOXTOKENS'), GoldToken: tokens('LEVELTOKENS'), RedToken: tokens('SAFARITOKENS'), GreenToken: tokens('CLASSTOKENS') };
        return out;
    }
    root.SaveFile = { parseSave };
})(typeof window === 'undefined' ? globalThis : window);
