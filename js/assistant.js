// Search, item cards, routes and save progress on top of the map from js/map.js.
(function () {
    'use strict';
    const $ = (id) => document.getElementById(id), { tr } = Lang;
    const tables = { icon_by_name, standard_placed_object_icons, token_icons, pearl_icons, mechanical_placed_object_icons, decorative_placed_object_icons };
    const store = { get: (k, d) => { try { return JSON.parse(localStorage.getItem('rwmap.' + k)) ?? d; } catch { return d; } }, set: (k, v) => { try { localStorage.setItem('rwmap.' + k, JSON.stringify(v)); } catch { /* private mode */ } } };
    const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n; };
    const icon = (name) => `./resources/icons/${name}.png`;
    const loaded = {};
    let layers = {}, world = null, slug = null, save = null;
    let from = null, to = null, mode = store.get('mode', 'short');
    const groups = {}, drawn = L.layerGroup().addTo(map), pins = L.layerGroup().addTo(map);

    const roomName = (i) => world.index.rooms[i][0];
    const regionName = (r) => Lang.region(slugcats[slug].regions[r] || r);
    const tiles = (d) => Math.round(d / 20);
    const say = (t) => { $('as-status').textContent = t || ''; };
    const itemKey = (it) => [roomName(it[1]), it[0], it[2], it[3]].join('|').toUpperCase();

    function getWorld(name) {
        return loaded[name] ??= fetch(`./data/index/${name}.json`).then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); }).then((index) => ({ index, graph: RouteFinder.buildGraph(index) })).catch((e) => { delete loaded[name]; throw e; });
    }

    // ---- moving around -------------------------------------------------
    function goRoom(i, point, live) {
        if (!live) document.dispatchEvent(new Event('roomopened')); // js/world.js gives way to the region map
        const r = world.index.rooms[i];
        pending = point || null;
        const same = loadedRegion === r[1] && room === r[0];
        region = r[1]; room = r[0];
        if (same) showPoint(); else pushState();
        if (loadedRegion === r[1]) showPoint();
    }
    let pending = null;
    function showPoint() {
        if (!pending) return;
        const p = pending; pending = null;
        map.setView([p[1], p[0]], Math.max(map.getZoom(), -1));
        L.popup().setLatLng([p[1], p[0]]).setContent(p[2]).openOn(map);
    }

    // ---- layers and cards ------------------------------------------------
    function collected(it) {
        if (store.get('done.' + slug, {})[itemKey(it)]) return true;
        if (!save) return false;
        if (it[0] === 'GhostSpot') return !!save.slugcats[slug]?.echoes.includes(world.index.rooms[it[1]][1]);
        return !!it[4] && (save.tokens[it[0]] || []).includes(it[4]);
    }
    function card(it) {
        const own = !!store.get('done.' + slug, {})[itemKey(it)], fromSave = !own && collected(it);
        const done = el('input', { type: 'checkbox', checked: own || fromSave, disabled: fromSave });
        done.onchange = () => { const d = store.get('done.' + slug, {}); if (done.checked) d[itemKey(it)] = 1; else delete d[itemKey(it)]; store.set('done.' + slug, d); drawItems(); };
        return el('div', { className: 'rw-text' }, el('b', { textContent: Items.itemName(it) }), el('div', { className: 'as-dim', textContent: `${roomName(it[1])} · ${regionName(world.index.rooms[it[1]][1])}` }),
            el('div', { className: 'as-dim', textContent: Items.note(it[0]) }), el('label', {}, done, ' ' + (fromSave ? tr('Собрано (из сейва)', 'Collected (from the save)') : tr('Собрал', 'Collected'))), routeButtons(it[1]));
    }
    function routeButtons(i) {
        const a = el('button', { className: 'as-btn', textContent: tr('Я здесь', 'I am here') }), b = el('button', { className: 'as-btn', textContent: tr('Хочу сюда', 'Go here') });
        const pick = (x, y) => { map.closePopup(); setEnds(x, y); document.dispatchEvent(new Event('routepicked')); };
        a.onclick = () => pick(i, to); b.onclick = () => pick(from, i);
        return el('div', { className: 'as-row' }, a, b);
    }
    function drawItems() {
        if (!world || !loadedRegion) return;
        const of = {};
        for (const [k, l] of Object.entries(layers)) for (const o of l.objects) of[o] = k;
        for (const g of Object.values(groups)) g.clearLayers();
        for (const it of world.index.items) {
            if (world.index.rooms[it[1]][1] !== loadedRegion) continue;
            const m = L.marker([it[3], it[2]], { icon: L.divIcon({ className: 'as-icon' + (collected(it) ? ' done' : ''), iconSize: [26, 26], html: `<img alt="" src="${icon(Items.iconFor(it[0], it[4], tables))}">` }), title: Items.itemName(it) });
            m.bindPopup(() => card(it)); groups[of[it[0]]].addLayer(m);
        }
        world.index.rooms.forEach((r, i) => {
            if (r[1] !== loadedRegion) return;
            for (const [tag, k, img, label] of [['shelter', 'shelters', 'Shelter_icon', tr('Убежище', 'Shelter')], ['gate', 'gates', 'Gate_icon', tr('Ворота', 'Gate')]]) {
                if (!r[6].includes(tag)) continue;
                const seen = tag === 'shelter' && save && save.shelters.some((s) => s.toUpperCase() === r[0].toUpperCase());
                const lock = tag === 'gate' ? RouteFinder.gateKarma(world.index, i) : null;
                const title = `${label} ${r[0]}` + (lock === 'R' ? tr(', особое условие', ', special condition') : lock ? tr(', карма ', ', karma ') + lock : '') + (seen ? tr(', посещено', ', visited') : '');
                const m = L.marker([(r[3] + r[5]) / 2, (r[2] + r[4]) / 2], { icon: L.divIcon({ className: 'as-icon', iconSize: [26, 26], html: `<img alt="" src="${icon(img)}">` }), title });
                m.bindPopup(() => el('div', { className: 'rw-text' }, el('b', { textContent: title }), routeButtons(i))); groups[k].addLayer(m);
            }
        });
        drawRoute();
    }

    // ---- search ----------------------------------------------------------
    const norm = (t) => t.toLowerCase().replace(/ё/g, 'е').replace(/[_\s]+/g, ' ').trim();
    function find(q) {
        const words = norm(q).split(' ').filter(Boolean), hit = (t) => { const n = norm(t); return words.every((w) => n.includes(w)); };
        const out = [], ix = world.index;
        ix.rooms.forEach((r, i) => { if (hit(r[0] + ' ' + (r[6].includes('shelter') ? 'убежище shelter ' : '') + (r[6].includes('gate') ? 'ворота gate ' : '') + Lang.bothRegion(slugcats[slug].regions[r[1]] || r[1]))) out.push({ i, img: r[6].includes('shelter') ? 'Shelter_icon' : r[6].includes('gate') ? 'Gate_icon' : null, name: r[0], sub: regionName(r[1]) }); });
        for (const it of ix.items) if (hit([...Items.itemNames(it), it[0].replace(/([a-z])([A-Z])/g, '$1 $2'), it[0], it[4]].join(' '))) out.push({ i: it[1], it, img: Items.iconFor(it[0], it[4], tables), name: Items.itemName(it), sub: `${roomName(it[1])} · ${regionName(ix.rooms[it[1]][1])}`, point: [it[2], it[3]] });
        for (const c of ix.creatures) for (const k of c[3]) if (hit([k, ...Items.creatureNames(k)].join(' '))) out.push({ i: c[0], img: icon_by_name[k] || '72_unknown', name: Items.creatureName(k), sub: `${roomName(c[0])} · ${regionName(ix.rooms[c[0]][1])}`, point: [c[1], c[2]] });
        const here = (h) => (ix.rooms[h.i][1] === loadedRegion ? 0 : 1);
        return out.sort((a, b) => (norm(b.name) === norm(q)) - (norm(a.name) === norm(q)) || here(a) - here(b));
    }
    function search() {
        const q = $('as-search').value, box = $('as-results');
        box.hidden = q.trim().length < 2 || !world;
        if (box.hidden) return;
        const hits = find(q);
        delete box.dataset.shot;
        box.replaceChildren(el('div', { className: 'as-dim', textContent: hits.length ? tr('Найдено: ', 'Found: ') + hits.length + (hits.length > 80 ? tr(', показаны первые 80', ', the first 80 are shown') : '') : tr('Ничего не нашлось', 'Nothing found') }), ...hits.slice(0, 80).map((h) => {
            const b = el('button', { className: 'as-hit' }, el('span', {}, h.name, el('br'), el('small', { textContent: h.sub })));
            if (h.img) b.prepend(el('img', { src: icon(h.img), alt: '' }));
            b.onclick = () => { box.hidden = true; const r = world.index.rooms[h.i], p = h.point || [(r[2] + r[4]) / 2, (r[3] + r[5]) / 2]; goRoom(h.i, [...p, h.it ? card(h.it) : el('div', { className: 'rw-text' }, el('b', { textContent: h.name }), el('div', { className: 'as-dim', textContent: h.sub }), routeButtons(h.i))]); };
            return b;
        }));
    }

    // ---- routes ------------------------------------------------------------
    const blocked = () => new Set(store.get('blocked', []).map((p) => { const [a, b] = p.split('>').map((n) => world.index.rooms.flatMap((r, i) => (r[0] === n ? [i] : []))); return a.flatMap((x) => b.map((y) => x + '>' + y)); }).flat());
    let route = null;
    function setEnds(a, b) { from = a; to = b; say(''); showRoute(); }
    function showRoute() {
        const box = $('as-route'); route = null; box.hidden = from == null && to == null;
        document.dispatchEvent(new Event('routechange'));
        if (box.hidden) return drawRoute();
        const label = (i, t) => el('div', {}, el('span', { className: 'as-dim', textContent: t }), i == null ? tr('выбери комнату', 'choose a room') : `${roomName(i)} · ${regionName(world.index.rooms[i][1])}`);
        const clear = el('button', { className: 'as-btn', textContent: tr('Убрать', 'Clear'), onclick: () => setEnds(null, null) });
        const swap = el('button', { className: 'as-btn', textContent: tr('Обратно', 'Reverse'), onclick: () => setEnds(to, from) });
        const parts = [label(from, tr('Отсюда: ', 'From: ')), label(to, tr('Сюда: ', 'To: ')), el('div', { className: 'as-row' }, ...[['short', tr('Короче', 'Shorter')], ['safe', tr('Безопаснее', 'Safer')], ['shelters', tr('Через убежища', 'Via shelters')]].map(([m, t]) => el('button', { className: 'as-btn' + (mode === m ? ' on' : ''), textContent: t, onclick: () => { mode = m; store.set('mode', m); showRoute(); } })), swap, clear)];
        const ix = world.index, g = world.graph, bl = blocked();
        if (from != null) {
            const pick = (test) => ix.rooms.map((r, i) => (test(r, i) ? i : -1)).filter((i) => i >= 0);
            const food = new Set(ix.items.filter((it) => layers.food.objects.includes(it[0])).map((it) => it[1]));
            const near = [[tr('Убежище', 'Shelter'), () => pick((r) => r[6].includes('shelter'))], [tr('Ворота', 'Gate'), () => pick((r) => r[6].includes('gate'))], [tr('Еда', 'Food'), () => [...food]]];
            parts.push(el('div', { className: 'as-row' }, el('span', { className: 'as-dim', textContent: tr('Ближайшее:', 'Nearest:') }), ...near.map(([t, f]) => el('button', { className: 'as-btn', textContent: t, onclick: () => { const n = RouteFinder.nearest(g, from, f(), mode, bl); if (n < 0) say(tr('Отсюда не добраться', 'No way there from here')); else setEnds(from, n); } }))));
        }
        if (from != null && to != null) {
            route = RouteFinder.findRoute(g, from, to, mode, bl);
            if (!route) parts.push(el('div', { textContent: tr('Пути не нашлось. Возможно, туда ведёт только сюжет или ты закрыл нужный переход.', 'No route found. Perhaps only the story leads there, or you closed a passage it needs.') }));
            else {
                const list = el('ol');
                route.rooms.forEach((i, n) => {
                    const r = ix.rooms[i], notes = [], next = route.rooms[n + 1];
                    if (r[6].includes('shelter')) notes.push(tr('убежище', 'shelter'));
                    if (r[6].includes('gate') && next != null && roomName(next).toUpperCase() === r[0].toUpperCase()) { const k = RouteFinder.gateKarma(ix, i); notes.push(k === 'R' ? tr('ворота с особым условием', 'gate with a special condition') : k ? tr('ворота, нужна карма ', 'gate, needs karma ') + k : tr('ворота, карма неизвестна', 'gate, karma unknown')); }
                    if (r[6].includes('toll')) notes.push(tr('застава мусорщиков', 'scavenger toll'));
                    if (r[6].includes('trader')) notes.push(tr('торговец', 'merchant'));
                    const who = [...new Set(ix.creatures.filter((c) => c[0] === i).flatMap((c) => c[3]).filter((k) => RouteFinder.dangerOf(k) >= 4).map(Items.creatureName))];
                    if (who.length) notes.push(tr('осторожно: ', 'beware: ') + who.join(', '));
                    const li = el('li', {}, el('button', { className: 'room', textContent: r[0], onclick: () => goRoom(i) }), notes.length ? el('span', { className: 'as-dim', textContent: ' ' + notes.join('; ') }) : '');
                    if (next != null && roomName(next).toUpperCase() !== r[0].toUpperCase()) li.append(el('button', { className: 'block', title: tr('Отсюда в следующую комнату не пройти', 'There is no way from here to the next room'), textContent: tr('не пройти', 'no way'), onclick: () => { store.set('blocked', [...new Set([...store.get('blocked', []), `${r[0]}>${roomName(next)}`])]); showRoute(); say(tr('Запомнил: этот переход закрыт', 'Noted: this passage is closed')); } }));
                    list.append(li);
                });
                parts.push(el('div', { textContent: routeSize(new Set(route.rooms.map((i) => roomName(i).toUpperCase())).size, tiles(route.length)) }), el('details', { open: store.get('list', false), ontoggle: (e) => store.set('list', e.target.open) }, el('summary', { textContent: tr('Список комнат и советы', 'List of rooms and tips') }), list));
            }
            const n = store.get('blocked', []).length;
            if (n) parts.push(el('button', { className: 'as-btn', textContent: tr('Забыть закрытые переходы', 'Forget closed passages') + ` (${n})`, onclick: () => { store.set('blocked', []); showRoute(); } }));
        }
        box.replaceChildren(...parts); drawRoute();
    }
    const routeSize = (rooms, t) => tr(`${rooms} ${Lang.plural(rooms, 'комната', 'комнаты', 'комнат')}, примерно ${t} ${Lang.plural(t, 'клетка', 'клетки', 'клеток')}`, `${rooms} ${rooms === 1 ? 'room' : 'rooms'}, about ${t} ${t === 1 ? 'tile' : 'tiles'}`);
    function drawRoute() {
        drawn.clearLayers(); pins.clearLayers();
        if (!world) return;
        const pin = (i, text, color) => { if (i == null || world.index.rooms[i][1] !== loadedRegion) return; const r = world.index.rooms[i]; L.marker([(r[3] + r[5]) / 2, (r[2] + r[4]) / 2], { interactive: false, icon: L.divIcon({ className: 'as-pin', html: text, iconSize: null }) }).addTo(pins).getElement().style.background = color; };
        pin(from, tr('Я здесь', 'I am here'), '#8ef08e'); pin(to, tr('Сюда', 'Go here'), '#ffd75e');
        if (!route || !route.points) return;
        let line = [];
        const flush = () => { if (line.length > 1) { L.polyline(line, { color: '#000', weight: 8, opacity: .6, interactive: false }).addTo(drawn); L.polyline(line, { color: '#ffd75e', weight: 4, interactive: false }).addTo(drawn); } line = []; };
        for (const [r, x, y] of route.points) { if (world.index.rooms[r][1] === loadedRegion) line.push([y, x]); else flush(); }
        flush();
    }

    // ---- save file -----------------------------------------------------------
    function summary() {
        const s = save.slugcats[slug];
        if (!s) return tr('Сейв прочитан, но кампании этого слизнекота в нём нет', 'The save is read, but it has no campaign of this slugcat');
        const karma = Math.max(1, s.karma);
        return tr(`Цикл ${s.cycle}, карма ${karma} из ${s.karmaCap}, отголосков: ${s.echoes.length}, открыто ворот: ${s.gates.length}`, `Cycle ${s.cycle}, karma ${karma} of ${s.karmaCap}, echoes: ${s.echoes.length}, open gates: ${s.gates.length}`);
    }
    function applySave(text) {
        save = SaveFile.parseSave(text);
        if (!world) return say(tr('Сейв прочитан, жду данные карты', 'The save is read, waiting for the map data'));
        const s = save.slugcats[slug];
        drawItems();
        if (!s) return say(summary());
        const i = world.index.rooms.findIndex((r) => r[0].toUpperCase() === s.den.toUpperCase());
        if (i < 0) return say(tr(`Последнее место из сейва (${s.den}) на карте не нашлось`, `The last place in the save (${s.den}) is not on the map`));
        setEnds(i, to);
        say(summary());
        goRoom(i);
    }
    $('as-save').onchange = async (e) => { const f = e.target.files[0]; if (!f) return; try { applySave(await f.text()); } catch (err) { console.error(err); say(tr('В файле нет сохранения Rain World', 'This file has no Rain World save in it')); } e.target.value = ''; };

    // ---- find the place by a screenshot -----------------------------------------
    let worker = null, shotId = 0, matchId = 0;
    const waiting = {};
    function matchShot(gray, w, h) {
        if (!worker) {
            worker = new Worker('./js/screens.js');
            worker.onmessage = ({ data }) => { const p = waiting[data.id]; delete waiting[data.id]; if (p) data.error ? p.no(new Error(data.error)) : p.yes(data.hits); };
            worker.onerror = () => { for (const id of Object.keys(waiting)) { waiting[id].no(new Error('worker')); delete waiting[id]; } worker = null; };
        }
        return new Promise((yes, no) => { const id = ++matchId; waiting[id] = { yes, no }; worker.postMessage({ id, gray, w, h }); });
    }
    async function findShot(file) {
        const box = $('as-results'), mine = ++shotId, old = () => mine !== shotId; // old: a newer picture is being looked up
        if (!world) return say(failedAt ? tr('Данные карты не загрузились, обнови страницу', 'The map data did not load, refresh the page') : tr('Подожди, данные карты ещё загружаются', 'Wait, the map data is still loading'));
        const typed = $('as-search').value;
        say(tr('Ищу похожее место…', 'Looking for a similar place…'));
        let pic; try { pic = await createImageBitmap(file); } catch { return old() || say(tr('Не получилось открыть эту картинку', 'Could not open this picture')); }
        if (old()) return pic.close();
        const k = Math.min(1, 683 / Math.max(pic.width, pic.height)), w = Math.max(1, Math.round(pic.width * k)), h = Math.max(1, Math.round(pic.height * k));
        const ctx = Object.assign(document.createElement('canvas'), { width: w, height: h }).getContext('2d', { willReadFrequently: true });
        ctx.imageSmoothingQuality = 'high'; ctx.drawImage(pic, 0, 0, w, h); pic.close();
        const px = ctx.getImageData(0, 0, w, h).data, gray = new Uint8Array(w * h);
        for (let i = 0; i < gray.length; i++) gray[i] = (px[i * 4] * 299 + px[i * 4 + 1] * 587 + px[i * 4 + 2] * 114) / 1000;
        let hits; try { hits = await matchShot(gray, w, h); } catch (e) { console.error(e); return old() || say(tr('Поиск по картинке не сработал, попробуй ещё раз', 'The picture search failed, try again')); }
        if (old()) return;
        if (!hits.length) { box.hidden = true; return say(tr('Похожих мест не нашлось. Попробуй кадр пошире, без сильной обрезки', 'No similar places found. Try a wider shot, not cropped too much')); }
        let rows; try { rows = await Promise.all(hits.map(async (hit) => {
            const where = await placeOf(hit.room);
            if (!where) return null;
            const b = el('button', { className: 'as-hit' }, el('span', {}, hit.room, el('br'), el('small', { textContent: `${Lang.region(slugcats[where.slug].regions[where.region])}${where.slug === slug ? '' : tr(', у другого слизнекота', ', for another slugcat')} · ${tr('сходство', 'match')} ${Math.max(0, Math.round(hit.score * 100))}%` })));
            b.onclick = () => { if (smallScreen.matches) { box.hidden = true; say(tr('Не то место? Нажми на поиск, и список вернётся', 'Not the place? Tap the search field to get the list back')); } openRoom(where.slug, hit.room, hit.at); };
            return b;
        })); } catch (e) { console.error(e); return old() || say(tr('Не удалось загрузить данные комнат, попробуй ещё раз', 'Could not load the room data, try again')); }
        if (old()) return;
        say(''); box.hidden = false; box.dataset.shot = 1; if ($('as-search').value === typed) $('as-search').value = '';
        box.replaceChildren(el('div', { className: 'as-dim', textContent: hits[0].score < 0.5 ? tr('Уверенного совпадения нет, вот самые похожие места.', 'No sure match, here are the most similar places.') : tr('Похожие места, лучшее сверху. Если первое не то, проверь следующие.', 'Similar places, the best one on top. If the first is wrong, check the next ones.') }), ...rows.filter(Boolean));
    }
    async function placeOf(name) {
        for (const s of [slug, ...Object.keys(slugcats).filter((x) => x !== slug)]) {
            const r = (await getWorld(s)).index.rooms.find((x) => x[0] === name);
            if (r) return { slug: s, region: r[1] };
        }
        return null;
    }
    let openNext = null;
    function openRoom(s, name, at) {
        const show = () => { const i = world.index.rooms.findIndex((r) => r[0] === name), r = world.index.rooms[i]; if (!r) return; goRoom(i, [r[2] + at[0], r[5] - at[1], el('div', { className: 'rw-text' }, el('b', { textContent: name }), el('div', { className: 'as-dim', textContent: regionName(r[1]) }), routeButtons(i))]); };
        if (s === slug) show(); else { openNext = { slug: s, show }; selectDifficulty(s); }
    }
    const isPicture = (list) => [...(list || [])].find((f) => f.type.startsWith('image/'));
    $('as-shot').onchange = (e) => { const f = e.target.files[0]; if (f) findShot(f); e.target.value = ''; };
    document.addEventListener('paste', (e) => { const f = isPicture(e.clipboardData?.files); if (f && !(e.target.id === 'as-search' && e.clipboardData.types.includes('text/plain'))) { e.preventDefault(); findShot(f); } });
    const hasFiles = (e) => e.dataTransfer?.types.includes('Files');
    document.addEventListener('dragover', (e) => { if (hasFiles(e)) e.preventDefault(); });
    document.addEventListener('drop', (e) => { if (!hasFiles(e)) return; e.preventDefault(); const f = isPicture(e.dataTransfer?.files); if (f) findShot(f); else if (e.dataTransfer?.files.length) say(tr('Это не картинка', 'This is not a picture')); });

    // ---- start -----------------------------------------------------------------
    let failedAt = 0;
    async function onRegion() {
        const wanted = difficulty; failedAt = 0;
        try {
            if (slug !== difficulty) { const s = difficulty, w = await getWorld(s); if (s !== difficulty) return; const keep = world && from != null ? roomName(from) : null; world = w; slug = s; from = to = null; map.closePopup(); say(save ? summary() : ''); if (save && save.slugcats[s]) from = w.index.rooms.findIndex((r) => r[0].toUpperCase() === save.slugcats[s].den.toUpperCase()); else if (keep) from = w.index.rooms.findIndex((r) => r[0] === keep); if (from < 0) from = null; showRoute(); if ($('as-search').value) search(); }
            drawItems(); showPoint(); restore();
            if (openNext) { const next = openNext; openNext = null; if (next.slug === slug) next.show(); }
        } catch (e) { if (wanted !== difficulty) return; failedAt = Date.now(); openNext = null; map.closePopup(); $('as-results').hidden = true; world = null; slug = null; from = to = null; for (const g of Object.values(groups)) g.clearLayers(); showRoute(); say(tr('Не удалось загрузить данные для поиска и маршрутов', 'Could not load the data for search and routes')); console.error(e); }
    }
    // The page reloads to change the language: keep the route, the save and the layers for the next load of this tab.
    const mapLayers = () => [roomsLayer, roomNames, connectionsLayer, geometryLayer, densLayer, placedObjectsLayer, tileNodesLayer, roomTagsLayer, batMigrationBlockagesLayer];
    document.addEventListener('languagechange', () => { if (!slug) return; try { /* still loading: an earlier record stays for the next load */ sessionStorage.setItem('rwmap.keep', JSON.stringify({ slug, from, to, save, layers: mapLayers().map((l) => map.hasLayer(l)) })); } catch { /* private mode */ } });
    function restore() {
        let kept; try { kept = JSON.parse(sessionStorage.getItem('rwmap.keep')); sessionStorage.removeItem('rwmap.keep'); } catch { /* private mode */ }
        if (!kept) return;
        mapLayers().forEach((l, i) => { if (l && map.hasLayer(l) !== kept.layers[i]) kept.layers[i] ? map.addLayer(l) : map.removeLayer(l); });
        if (kept.save) { save = kept.save; drawItems(); }
        if (kept.slug === slug) setEnds(kept.from, kept.to);
        if (save) say(summary());
    }
    fetch('./data/layers.json').then((r) => r.json()).then((l) => {
        layers = l; const on = store.get('layers', ['pearls', 'tokens', 'echoes', 'shelters', 'gates']);
        for (const [k, v] of Object.entries({ shelters: { label: 'Убежища', en: 'Shelters' }, gates: { label: 'Ворота', en: 'Gates' }, ...l })) {
            if (k === 'technical') continue;
            groups[k] = L.layerGroup(); if (on.includes(k)) groups[k].addTo(map); overlays.addOverlay(groups[k], tr(v.label, v.en));
        }
        map.on('overlayadd overlayremove', () => store.set('layers', Object.keys(groups).filter((k) => map.hasLayer(groups[k]))));
        document.addEventListener('regionloaded', onRegion); if (loadedRegion) onRegion();
    }).catch((e) => { say(tr('Не удалось загрузить слои', 'Could not load the layers')); console.error(e); });
    const zoomClass = () => map.getContainer().classList.toggle('far', map.getZoom() < -4);
    map.on('zoomend', zoomClass); zoomClass();
    let timer; $('as-search').oninput = () => { clearTimeout(timer); timer = setTimeout(search, 120); };
    $('as-search').onkeydown = (e) => { if (e.key === 'Escape') $('as-results').hidden = true; };
    function roomCard(at, name) {
        if (!world) return null;
        const { lat, lng } = at, i = world.index.rooms.findIndex((r) => r[1] === loadedRegion && (name ? r[0] === name : lng >= r[2] && lng <= r[4] && lat >= r[3] && lat <= r[5]));
        return i < 0 ? null : el('div', { className: 'rw-text' }, el('b', { textContent: roomName(i) }), routeButtons(i));
    }
    map.on('contextmenu', (e) => { const card = !smallScreen.matches && roomCard(e.latlng); if (card) L.popup().setLatLng(e.latlng).setContent(card).openOn(map); });
    // Called by js/live.js: where the player is right now. Returns the room on this map, or null if it is not known yet.
    // The map follows the player only into a new room, so another region can be looked at meanwhile. here(null) forgets the last room.
    let lastRoom = null;
    function here(s, name) {
        if (s == null) { lastRoom = null; return null; }
        if (s !== slug) {
            lastRoom = null;
            if (s !== difficulty) selectDifficulty(s);
            else if (failedAt && Date.now() - failedAt > 5000) onRegion();
            return null;
        }
        const same = world.index.rooms.flatMap((r, i) => (r[0].toUpperCase() === name.toUpperCase() ? [i] : []));
        if (!same.length) { lastRoom = null; return null; }
        const i = same.find((x) => world.index.rooms[x][1] === region) ?? same[0];
        if (lastRoom !== roomName(i)) { lastRoom = roomName(i); if (from !== i) setEnds(i, to); goRoom(i, null, true); }
        return world.index.rooms[i];
    }
    const routeBounds = () => L.featureGroup([...drawn.getLayers(), ...pins.getLayers()]).getBounds(); // the line and pins in the open region
    window.Assistant = { here, say, roomCard, routeBounds, findShot, find: (q) => find(q), route: () => route, applySave, index: (s) => (world && s === slug ? world.index : null), state: () => ({ slug, fromId: from, toId: to, from: from == null ? null : roomName(from), to: to == null ? null : roomName(to), mode, counts: Object.fromEntries(Object.entries(groups).map(([k, g]) => [k, g.getLayers().length])) }), go: (a, b) => { const id = (n) => world.index.rooms.findIndex((r) => r[0] === n); setEnds(id(a), id(b)); } };
})();
