// Small screens: the buttons at the bottom open one panel at a time. The layout itself is in assistant.css.
(function () {
    'use strict';
    const $ = (id) => document.getElementById(id), tabs = [...document.querySelectorAll('#tabs button')];
    function open(sheet) {
        if (sheet) document.body.dataset.sheet = sheet; else delete document.body.dataset.sheet;
        for (const t of tabs) t.setAttribute('aria-expanded', String(t.dataset.sheet === sheet));
    }
    for (const t of tabs) t.onclick = () => {
        const sheet = t.dataset.sheet;
        if (sheet === 'route' && $('as-route').hidden) { open(null); return window.Assistant.say(Lang.tr('Нажми на комнату и выбери «Я здесь» или «Хочу сюда»', 'Tap a room and choose “I am here” or “Go here”')); }
        $('as-results').hidden = true;
        open(document.body.dataset.sheet === sheet ? null : sheet);
    };
    map.on('dragstart popupopen', () => open(null));
    document.addEventListener('closepanel', () => open(null));
    $('as-search').addEventListener('focus', () => {
        open(null);
        const box = $('as-results'); // show the last results again
        if (box.hidden && $('as-search').value) $('as-search').dispatchEvent(new Event('input'));
        else if (box.dataset.shot) box.hidden = false;
    });
    for (const id of ['as-shot', 'as-save']) $(id).addEventListener('change', () => open(null));
    document.addEventListener('paste', () => open(null));
    window.addEventListener('popstate', () => open(null));
    for (const id of ['region-select', 'scug-selector']) $(id).addEventListener('click', (e) => { if (e.target.tagName === 'INPUT') open(null); });
    $('as-route').addEventListener('click', (e) => { if (e.target.classList.contains('room')) open(null); });
    document.addEventListener('routepicked', () => {
        if (!smallScreen.matches) return;
        open('route');
        if (!window.Assistant.route()) return;
        const line = window.Assistant.routeBounds(), box = $('as-route'), aside = box.offsetWidth < innerWidth * 0.6;
        if (line.isValid()) map.fitBounds(line, { ...barPadding(68, aside ? box.offsetWidth + 50 : 50, aside ? 76 : box.offsetHeight + 76, 50), maxZoom: -3 });
    });
    const routeTab = tabs.find((t) => t.dataset.sheet === 'route');
    const showRouteTab = () => { const none = $('as-route').hidden; routeTab.classList.toggle('empty', none); if (none && document.body.dataset.sheet === 'route') open(null); };
    document.addEventListener('routechange', showRouteTab); showRouteTab();

    // A finger has no right click: a tap on a room shows its card, on small screens right above the buttons.
    const touch = window.matchMedia('(pointer: coarse)');
    let tapped = null; // the room layer hears a click before the map does
    function showCard(at, layer) {
        const card = window.Assistant.roomCard(at, layer && layer.feature.properties.name);
        if (!card) return open(null);
        if (smallScreen.matches) { map.closePopup(); $('room-card').replaceChildren(card); open('room'); }
        else L.popup({ autoPan: !layer }).setLatLng(layer ? layer.getBounds().getCenter() : at).setContent(card).openOn(map);
    }
    // From far away a room is a few pixels high, so a finger may miss it: take the nearest one within 24 px.
    function nearest(at) {
        let best = null, least = 24;
        for (const l of roomsLayer.getLayers()) {
            const b = l.getBounds(), a = map.latLngToContainerPoint(b.getNorthWest()), c = map.latLngToContainerPoint(b.getSouthEast());
            const d = Math.hypot(Math.max(a.x - at.x, 0, at.x - c.x), Math.max(a.y - at.y, 0, at.y - c.y));
            if (d < least) { least = d; best = l; }
        }
        return best;
    }
    map.on('click', (e) => {
        let layer = tapped; tapped = null;
        if (!smallScreen.matches && !touch.matches) return;
        const sheet = document.body.dataset.sheet;
        if (!layer && sheet && sheet !== 'room') return open(null); // this tap only closes the panel
        if (!layer && touch.matches && roomsLayer) { layer = nearest(e.containerPoint); if (layer) focusRoom(layer); }
        showCard(e.latlng, layer);
    });
    map.on('contextmenu', (e) => { if (smallScreen.matches) showCard(e.latlng); });
    const regionTab = () => { $('tab-region').textContent = document.body.classList.contains('world') ? Lang.tr('Все сразу', 'All at once') : loadedRegion ? Lang.region(slugcats[loadedDifficulty].regions[loadedRegion] || loadedRegion) : '…'; };
    document.addEventListener('viewchange', regionTab);
    function onRegion() {
        regionTab();
        Object.assign($('tab-scug'), { src: `./resources/icons/${icon_by_name[loadedDifficulty] || '72_unknown'}.png`, alt: Lang.slugcat(loadedDifficulty) });
        if (document.body.dataset.sheet === 'room') open(null);
        roomsLayer.on('click', (e) => { tapped = e.layer; });
    }
    document.addEventListener('regionloaded', onRegion); if (loadedRegion) onRegion();
    L.Popup.mergeOptions({ autoPanPaddingTopLeft: [10, 72], autoPanPaddingBottomRight: [10, 72] });
})();
