// All regions of the slugcat at once: ?view=world. A second map lies over the region map, the places come from data/world.json (tools/build_world.py).
(function () {
    'use strict';
    const $ = (id) => document.getElementById(id), tr = Lang.tr, OPEN_AT = -3; // from this zoom on the region map takes over
    const button = $('world-open');
    let world = null, wmap = null, loading = null, shown = null, roomsOf = null, plates = null;
    let fitted = false, fit0 = null; // fit0: zoom and window size of the last fit
    let pointer = null; // the point on the screen that a wheel or two fingers zoom into
    let next = null; // where to look in the region that is loading: { r, look }
    const picture = L.featureGroup(), rooms = L.layerGroup(), gates = L.layerGroup(), way = L.layerGroup();
    const isOpen = () => document.body.classList.contains('world');

    // ---- opening and closing: the address keeps the view, so Back works ----
    const viewParam = () => new URLSearchParams(document.location.search).get('view') === 'world';
    const push = () => window.history.pushState(null, '', window.location.pathname + '?' + params.toString());
    function sync() { show(viewParam()); }
    function open() { params.set('view', 'world'); push(); sync(); document.dispatchEvent(new Event('closepanel')); }
    // The region map is already there. toRegion: a region to show instead of the one below.
    function close(toRegion) {
        if (!isOpen()) return;
        next = null;
        params.delete('view');
        show(false); document.dispatchEvent(new Event('closepanel'));
        if (toRegion && toRegion !== loadedRegion) cover();
        if (toRegion && toRegion !== region) return selectRegion(toRegion);
        push();
        if (toRegion && toRegion !== loadedRegion) newState(); // it did not load before: try again
    }
    // While a region loads, the picture of all regions stays over the region map, then it fades away. Otherwise the last region would flash up.
    let coverTimer = null, coverId = 0;
    function cover() { coverId++; document.body.classList.add('world-leaving'); clearTimeout(coverTimer); coverTimer = setTimeout(uncover, 8000); }
    function uncover() { coverId++; clearTimeout(coverTimer); document.body.classList.remove('world-leaving', 'world-fading'); }
    function fade() {
        if (!document.body.classList.contains('world-leaving')) return;
        const id = coverId, go = () => { if (id !== coverId) return; clearTimeout(coverTimer); document.body.classList.add('world-fading'); coverTimer = setTimeout(uncover, 220); };
        clearTimeout(coverTimer); coverTimer = setTimeout(go, 1500); // slow pictures do not hold the map back
        const tiles = tileLayer; if (tiles.isLoading()) tiles.once('load', go); else go();
    }
    function show(on) {
        if (on && !isOpen()) { fitted = false; pointer = null; }
        uncover();
        $('mapid').inert = on; // covered, so the keyboard passes it by
        document.body.classList.toggle('world', on);
        button.textContent = on ? tr('Назад к региону', 'Back to the region') : tr('Все регионы', 'All regions');
        document.dispatchEvent(new Event('viewchange'));
        if (on) draw();
    }
    button.onclick = () => (isOpen() ? close() : open());
    window.addEventListener('popstate', sync);
    // The region buttons, a found room or a room of the route lead to the region map.
    $('region-select').addEventListener('click', (e) => { if (e.target.tagName !== 'INPUT') return; if (e.target.value === loadedRegion) uncover(); close(e.target.value); }, true);
    document.addEventListener('roomopened', () => { if (!isOpen()) return uncover(); params.delete('view'); show(false); setTimeout(() => { if (viewParam() && !isOpen()) push(); }); });

    // ---- drawing -------------------------------------------------------------
    const data = () => (loading ??= fetch('./data/world.json').then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); }).then((d) => { world = d; }).catch((e) => { loading = null; throw e; }));
    const boxOf = (r) => { const { at, box } = world[difficulty][r]; return L.latLngBounds([box[1] + at[1], box[0] + at[0]], [box[3] + at[1], box[2] + at[0]]); };
    const FRAME = 900; // the frame around a region, in map units
    const frameOf = (r) => { const b = boxOf(r); return L.latLngBounds([b.getSouth() - FRAME, b.getWest() - FRAME], [b.getNorth() + FRAME, b.getEast() + FRAME]); };
    const place = (r, x, y) => { const { at } = world[difficulty][r]; return [y + at[1], x + at[0]]; };

    function makeMap() {
        wmap = L.map('world', { crs: L.CRS.Simple, zoomControl: false, attributionControl: false, zoomSnap: 0.25, zoomDelta: 1, wheelPxPerZoomLevel: 90, minZoom: -12, maxZoom: OPEN_AT, maxBoundsViscosity: 0.6 });
        wmap.createPane('ground').style.zIndex = 250; // under the pictures
        wmap.createPane('rooms').style.zIndex = 300;
        wmap.createPane('names').style.zIndex = 620;
        for (const g of [picture, rooms, gates, way]) g.addTo(wmap);
        wmap.on('zoomend', () => { sizeNames(); if (isOpen() && wmap.getZoom() >= OPEN_AT) enter(); });
        plates = L.canvas({ pane: 'rooms', padding: 0.5 });
        const box = $('world'), at = (...points) => { const b = box.getBoundingClientRect(), mean = (k) => points.reduce((sum, p) => sum + p[k], 0) / points.length; pointer = L.point(mean('clientX') - b.left, mean('clientY') - b.top); };
        for (const kind of ['wheel', 'dblclick']) box.addEventListener(kind, (e) => at(e), { capture: true, passive: true });
        for (const kind of ['touchstart', 'touchmove']) box.addEventListener(kind, (e) => at(...e.touches), { capture: true, passive: true });
        box.addEventListener('keydown', () => { pointer = null; }, true); // + and - zoom into the middle
        wmap.on('dragstart', () => document.dispatchEvent(new Event('closepanel')));
        wmap.on('click', (e) => choose(regionAt(e.latlng)));
        // A turned phone or a new window size: fit all again, unless the user has come closer. A few pixels of height are only the browser's bars.
        new ResizeObserver(() => {
            wmap.invalidateSize({ animate: false });
            if (!isOpen() || !fit0) return;
            const size = wmap.getSize();
            if (wmap.getZoom() <= fit0.zoom + 0.5 && (size.x !== fit0.size.x || Math.abs(size.y - fit0.size.y) > 80)) { fit(); sizeNames(); }
        }).observe($('world'));
    }
    function choose(r) {
        if (smallScreen.matches && document.body.dataset.sheet) document.dispatchEvent(new Event('closepanel')); // this tap only closes the panel
        else if (r) close(r);
    }
    const regionAt = (p) => Object.keys(world[difficulty]).find((r) => frameOf(r).contains(p));
    const nearest = (p) => { const far = (r) => { const b = boxOf(r); return Math.hypot(Math.max(b.getWest() - p.lng, 0, p.lng - b.getEast()), Math.max(b.getSouth() - p.lat, 0, p.lat - b.getNorth())); }; return Object.keys(world[difficulty]).sort((a, b) => far(a) - far(b))[0]; };
    // Zooming in goes on in the region map at the same place.
    function enter() {
        const at = wmap.getCenter(), aim = pointer ? wmap.containerPointToLatLng(pointer) : at, under = regionAt(aim), r = under || nearest(aim);
        const zoom = wmap.getZoom(), { at: shift } = world[difficulty][r], b = boxOf(r), within = (v, min, max) => Math.min(max, Math.max(min, v));
        const y = (under ? at.lat : within(at.lat, b.getSouth(), b.getNorth())) - shift[1], x = (under ? at.lng : within(at.lng, b.getWest(), b.getEast())) - shift[0]; // from a gap: the nearest edge
        const look = () => map.setView([y, x], zoom, { animate: false });
        if (r !== region || r !== loadedRegion) { close(r); next = { r, look }; if (loadedRegion === r) arrive(); return; }
        params.delete('view'); show(false); look(); // moving away from the chosen room writes the address by itself
        if (viewParam()) push();
    }

    function arrive() { const n = next; next = null; if (n && n.r === loadedRegion) n.look(); fade(); }

    async function draw() {
        try { await data(); } catch (e) { console.error(e); if (isOpen()) { params.delete('view'); show(false); window.history.replaceState(null, '', window.location.pathname + '?' + params.toString()); window.Assistant.say(tr('Не удалось загрузить карту всех регионов', 'Could not load the map of all regions')); } return; }
        if (!isOpen() || !world[difficulty]) return; // the page is still starting: regionloaded comes later
        if (!wmap) makeMap();
        wmap.invalidateSize();
        if (shown !== difficulty) for (const g of [picture, rooms, gates, way]) g.clearLayers();
        if (!fitted || shown !== difficulty) fit(); // first, the markers need a map with a view
        if (shown !== difficulty) {
            shown = difficulty; roomsOf = null;
            for (const [r, { image, color }] of Object.entries(world[difficulty])) {
                const box = boxOf(r), name = Lang.region(slugcats[difficulty].regions[r] || r);
                L.rectangle(frameOf(r), { pane: 'ground', stroke: true, color: '#55525c', weight: 1, fillColor: `rgb(${color})`, fillOpacity: 1, className: 'world-region' }).addTo(picture);
                L.imageOverlay(`./data/world/${image}.webp`, box, { alt: name }).addTo(picture);
                const label = L.marker(frameOf(r).getNorthWest(), { pane: 'names', keyboard: true, title: name, icon: L.divIcon({ className: 'world-name rw-text', html: '', iconSize: null }) }).addTo(picture);
                label.region = r; label.name = name;
                label.on('click', () => choose(r)); label.getElement().setAttribute('role', 'button');
                label.getElement().addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); close(r); } });
            }
        }
        drawRooms(); drawGates(); drawRoute();
        sizeNames();
    }
    // Full names where they fit over the region, short codes from far away.
    function sizeNames() {
        for (const l of picture.getLayers()) {
            if (!l.region || !l.getElement()) continue;
            const b = frameOf(l.region), w = wmap.latLngToContainerPoint(b.getSouthEast()).x - wmap.latLngToContainerPoint(b.getNorthWest()).x, n = l.getElement();
            n.classList.toggle('current', l.region === region);
            const size = Math.min(w < 150 && smallScreen.matches ? 12 : 17, w / (l.name.length * 0.57)), long = size >= 10;
            n.style.fontSize = (long ? size : 11) + 'px'; n.textContent = long ? l.name : l.region;
        }
    }
    function fit() {
        fitted = true;
        const all = L.latLngBounds(Object.keys(world[difficulty]).flatMap((r) => { const b = frameOf(r); return [b.getSouthWest(), b.getNorthEast()]; }));
        let pad = barPadding(76, 8, 68, 8);
        if (!smallScreen.matches) {
            const side = (s) => document.querySelector(s).getBoundingClientRect(), free = side('.right-panel').left - side('.left-panel').right;
            pad = free > 300 ? { paddingTopLeft: [side('.left-panel').right + 16, 100], paddingBottomRight: [innerWidth - side('.right-panel').left + 16, 24] } : { padding: [16, 80] };
        }
        wmap.setMinZoom(-12); wmap.setMaxBounds(null);
        wmap.fitBounds(all, { ...pad, animate: false });
        wmap.setMinZoom(wmap.getZoom() - 0.5); wmap.setMaxBounds(all.pad(0.5).extend(wmap.getBounds().pad(0.1))); // the fitted view is inside, or Leaflet would slide it
        fit0 = { zoom: wmap.getZoom(), size: wmap.getSize() };
    }
    // From far away many rooms are nearly black: a light plate under each one shows its shape.
    function drawRooms() {
        const index = window.Assistant.index(difficulty); if (!index || roomsOf === difficulty) return;
        roomsOf = difficulty;
        for (const [name, r, x1, y1, x2, y2] of index.rooms) if (!name.startsWith('OffScreen')) L.rectangle([place(r, x1, y1), place(r, x2, y2)], { renderer: plates, stroke: false, fillColor: '#b9c4e0', fillOpacity: 0.22, interactive: false }).addTo(rooms);
    }
    // A gate is one room drawn in both of its regions: join the two.
    function drawGates() {
        gates.clearLayers();
        const index = window.Assistant.index(difficulty); if (!index) return; // comes with the next routechange
        const seen = {};
        for (const [name, r, x1, y1, x2, y2, tags] of index.rooms) if (tags.includes('gate') && world[difficulty][r]) (seen[name.toUpperCase()] ??= []).push([r, place(r, (x1 + x2) / 2, (y1 + y2) / 2)]);
        for (const ends of Object.values(seen)) {
            if (ends.length !== 2 || ends[0][0] === ends[1][0]) continue;
            L.polyline(ends.map((e) => e[1]), { color: '#8fd0ff', weight: 2, opacity: 0.75, dashArray: '5 5', interactive: false }).addTo(gates);
            for (const e of ends) L.circleMarker(e[1], { radius: smallScreen.matches ? 2 : 3, stroke: false, fillColor: '#8fd0ff', fillOpacity: 1, interactive: false }).addTo(gates);
        }
    }
    function drawRoute() {
        way.clearLayers();
        const index = window.Assistant.index(difficulty); if (!index) return;
        const route = window.Assistant.route(), { fromId, toId } = window.Assistant.state();
        if (route && route.points) {
            const line = route.points.map(([i, x, y]) => place(index.rooms[i][1], x, y));
            for (const [color, weight, opacity] of [['#000', 7, 0.6], ['#ffd75e', 3.5, 1]]) L.polyline(line, { color, weight, opacity, interactive: false }).addTo(way);
        }
        const pin = (i, text, color) => { if (i == null) return; const r = index.rooms[i]; L.marker(place(r[1], (r[2] + r[4]) / 2, (r[3] + r[5]) / 2), { interactive: false, icon: L.divIcon({ className: 'as-pin', html: text, iconSize: null }) }).addTo(way).getElement().style.background = color; };
        pin(fromId, tr('Я здесь', 'I am here'), '#8ef08e'); pin(toId, tr('Сюда', 'Go here'), '#ffd75e');
    }
    document.addEventListener('regionkept', () => { next = null; uncover(); });
    let failedText = '';
    document.addEventListener('regionfailed', () => { next = null; uncover(); window.Assistant.say(failedText = tr('Не удалось загрузить регион, попробуй ещё раз', 'Could not load the region, try again')); });
    document.addEventListener('regionloaded', () => { if (failedText && $('as-status').textContent === failedText) window.Assistant.say(''); failedText = ''; arrive(); if (isOpen()) draw(); });
    document.addEventListener('routechange', () => setTimeout(() => { if (isOpen() && shown === difficulty) { drawRooms(); drawGates(); drawRoute(); } })); // after the assistant has the new route
    window.WorldMap = { isOpen, map: () => wmap };
    show(viewParam());
})();
