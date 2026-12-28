// Sharp room pictures rendered from the game files (tools/build_rooms.py). They live in the repository rain-world-rooms.
// If they cannot be loaded, the map keeps its usual tiles.
(function () {
    'use strict';
    const BASE = 'https://antonenkoo.github.io/rain-world-rooms/', W = 1366, H = 768;
    const layer = L.layerGroup(), shown = new Map();
    let cams = null, enabled = remember() !== 'off';

    function remember(value) { try { if (value) localStorage.setItem('rwmap.sharp', value); return localStorage.getItem('rwmap.sharp'); } catch { return null; } }
    function refresh() {
        const want = new Map();
        if (cams && map.hasLayer(layer) && roomsLayer && map.getZoom() >= -3) {
            const view = map.getBounds().pad(0.15);
            for (const l of roomsLayer.getLayers()) {
                const name = l.feature.properties.name, b = l.getBounds();
                if (!cams[name] || !view.intersects(b)) continue;
                for (const [camera, [x, y]] of Object.entries(cams[name])) {
                    const left = b.getWest() + x, top = b.getNorth() - y, box = L.latLngBounds([[top - H, left], [top, left + W]]);
                    if (view.intersects(box)) want.set(loadedDifficulty + '/' + loadedRegion + '/' + name + '_' + camera, [name + '_' + camera, box]);
                }
            }
        }
        for (const [key, img] of shown) if (!want.has(key)) { layer.removeLayer(img); shown.delete(key); }
        for (const [key, [file, box]] of want) if (!shown.has(key)) { const img = L.imageOverlay(BASE + encodeURIComponent(file) + '.webp', box, { pane: 'rooms' }); img.on('error', () => { layer.removeLayer(img); if (shown.get(key) === img) shown.delete(key); }); shown.set(key, img); layer.addLayer(img); }
    }
    map.createPane('rooms').style.zIndex = 250; // above the tiles, below lines and icons
    map.getPane('rooms').style.pointerEvents = 'none';
    fetch(BASE + 'index.json').then((r) => (r.ok ? r.json() : null)).then((data) => {
        if (!data) return;
        cams = data; if (enabled) layer.addTo(map);
        overlays.addOverlay(layer, Lang.tr('Чёткие картинки', 'Sharp pictures'));
        map.on('moveend zoomend', refresh);
        map.on('overlayadd overlayremove', (e) => { if (e.layer === layer) { remember(map.hasLayer(layer) ? 'on' : 'off'); refresh(); } });
        document.addEventListener('regionloaded', refresh); refresh();
    }).catch(() => { /* pictures are optional */ });
})();
