// Shows the player's position while the game runs with the mod from mod/. The mod answers only on this computer.
(function () {
    'use strict';
    const URL_ = 'http://127.0.0.1:27186/position', button = document.getElementById('as-live');
    const dot = L.marker([0, 0], { icon: L.divIcon({ className: '', html: '<div class="live-dot"></div>', iconSize: [14, 14] }), interactive: false, zIndexOffset: 2000 });
    let on = false, run = 0, origins = null, told = '', answered = false;

    const tell = (t) => { if (t !== told) { told = t; window.Assistant.say(t); } };
    async function step(mine) {
        // The first request may wait for the browser's permission question, so it gets more time.
        const stop = new AbortController(), timer = setTimeout(() => stop.abort(), answered ? 2000 : 30000);
        let p;
        try { p = await (await fetch(URL_, { cache: 'no-store', signal: stop.signal })).json(); } finally { clearTimeout(timer); }
        if (!on || mine !== run) return;
        answered = true;
        if (!p || !p.playing || typeof p.room !== 'string' || typeof p.slugcat !== 'string') { dot.remove(); return tell('Игра на связи, жду начала цикла'); }
        const s = p.slugcat.toLowerCase();
        if (!Object.hasOwn(slugcats, s)) { dot.remove(); return tell('Для этого слизнекота карты нет'); }
        const r = window.Assistant.here(s, p.room), o = r && origins[r[0]];
        if (!r) { dot.remove(); return tell(`Ты в ${p.room.slice(0, 40)}, на карте этой комнаты пока нет`); }
        tell(loadedRegion === r[1] ? '' : `Ты сейчас в ${r[0]}, это регион «${slugcats[s].regions[r[1]] || r[1]}»`);
        if (loadedRegion !== r[1] || !o || !Number.isFinite(p.x) || !Number.isFinite(p.y)) return void dot.remove();
        dot.setLatLng([r[5] + o[1] + p.y, r[2] + o[0] + p.x]).addTo(map);
    }
    async function loop(mine) {
        while (on && mine === run) {
            try { await step(mine); } catch { if (on && mine === run) { dot.remove(); tell('Игра не отвечает. Запусти её с модом и разреши браузеру доступ к локальной сети, карта подключится сама'); } }
            await new Promise((r) => setTimeout(r, document.hidden ? 3000 : 500));
        }
    }
    button.onclick = async () => {
        const mine = ++run; on = !on; answered = false; window.Assistant.here(null); button.classList.toggle('on', on); told = '';
        if (!on) { dot.remove(); return window.Assistant.say(''); }
        try { origins ??= await (await fetch('./data/origins.json')).json(); } catch { if (mine !== run) return; on = false; button.classList.remove('on'); return window.Assistant.say('Не удалось загрузить данные комнат'); }
        if (mine === run) loop(mine);
    };
})();
