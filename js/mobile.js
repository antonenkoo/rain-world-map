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
        if (sheet === 'route' && $('as-route').hidden) { open(null); return window.Assistant.say('Нажми на комнату и выбери «Я здесь» или «Хочу сюда»'); }
        $('as-results').hidden = true;
        open(document.body.dataset.sheet === sheet ? null : sheet);
    };
    map.on('click dragstart popupopen', () => open(null));
    $('as-search').addEventListener('focus', () => open(null));
    for (const id of ['region-select', 'scug-selector']) $(id).addEventListener('click', (e) => { if (e.target.tagName === 'INPUT') open(null); });
    $('as-route').addEventListener('click', (e) => { if (e.target.classList.contains('room')) open(null); });
    document.addEventListener('routepicked', () => {
        if (!smallScreen.matches) return;
        open('route');
        const line = window.Assistant.routeBounds(), pad = barPadding();
        if (window.Assistant.route() && line.isValid()) map.fitBounds(line, { ...pad, paddingBottomRight: [50, $('as-route').offsetHeight + pad.paddingBottomRight[1]], paddingTopLeft: [50, pad.paddingTopLeft[1]], maxZoom: -3 });
    });
    const routeTab = tabs.find((t) => t.dataset.sheet === 'route');
    const showRouteTab = () => { const none = $('as-route').hidden; routeTab.classList.toggle('empty', none); if (none && document.body.dataset.sheet === 'route') open(null); };
    document.addEventListener('routechange', showRouteTab); showRouteTab();

    // A finger has no right click: a tap on a room shows its card.
    const touch = window.matchMedia('(pointer: coarse)');
    function onRegion() {
        $('tab-region').textContent = slugcats[loadedDifficulty].regions[loadedRegion] || loadedRegion;
        $('tab-scug').src = `./resources/icons/${icon_by_name[loadedDifficulty] || '72_unknown'}.png`;
        roomsLayer.on('click', (e) => { if (touch.matches) window.Assistant.roomCard(e.latlng, { autoPan: false }); });
    }
    document.addEventListener('regionloaded', onRegion); if (loadedRegion) onRegion();
    L.Popup.mergeOptions({ autoPanPaddingTopLeft: [10, 72], autoPanPaddingBottomRight: [10, 72] });
})();
