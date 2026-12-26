// Finds the camera screen a picture was taken from. Works in a worker, on the page and in Node.
(function (root) {
    'use strict';
    const W = 14, H = 8, K = 6, CELL = W * H * K;

    // Sums over any rectangle of the grey picture in one step.
    function integral(gray, w, h) {
        const t = new Float64Array((w + 1) * (h + 1));
        for (let y = 0; y < h; y++) for (let x = 0, row = 0; x < w; x++) { row += gray[y * w + x]; t[(y + 1) * (w + 1) + x + 1] = t[y * (w + 1) + x + 1] + row; }
        return { t, w, h };
    }
    function grid(p, W2, H2) {
        const out = new Float64Array(W2 * H2), s = p.w + 1;
        for (let j = 0; j < H2; j++) {
            const y0 = Math.floor(j * p.h / H2), y1 = Math.max(y0 + 1, Math.floor((j + 1) * p.h / H2));
            for (let i = 0; i < W2; i++) {
                const x0 = Math.floor(i * p.w / W2), x1 = Math.max(x0 + 1, Math.floor((i + 1) * p.w / W2));
                out[j * W2 + i] = (p.t[y1 * s + x1] - p.t[y0 * s + x1] - p.t[y1 * s + x0] + p.t[y0 * s + x0]) / ((y1 - y0) * (x1 - x0));
            }
        }
        return out;
    }
    // Edge directions per 8x8 cell of a sub-rectangle; must match cells() in tools/build_screens.py.
    function describe(g, stride, x0, y0, cw, ch) {
        const w = cw * 8, h = ch * 8, at = (x, y) => g[(y0 + y) * stride + x0 + x];
        let sum = 0, sq = 0;
        for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const v = at(x, y); sum += v; sq += v * v; }
        const n = w * h, sd = Math.sqrt(Math.max(0, sq / n - (sum / n) ** 2)) + 1e-3, out = new Float64Array(cw * ch * K);
        for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
            const gx = x > 0 && x < w - 1 ? (at(x + 1, y) - at(x - 1, y)) / 2 / sd : 0, gy = y > 0 && y < h - 1 ? (at(x, y + 1) - at(x, y - 1)) / 2 / sd : 0;
            if (!gx && !gy) continue;
            let a = Math.atan2(gy, gx); if (a < 0) a += Math.PI;
            out[((y >> 3) * cw + (x >> 3)) * K + Math.floor(a / Math.PI * K) % K] += Math.hypot(gx, gy);
        }
        let mean = 0; for (let i = 0; i < out.length; i++) mean += out[i] = Math.sqrt(out[i]); mean /= out.length;
        const avg = new Float64Array(K);
        for (let c = 0; c < cw * ch; c++) { let l = 0; for (let k = 0; k < K; k++) l += out[c * K + k] ** 2; l = Math.sqrt(l) + 0.6 * mean + 1e-6; for (let k = 0; k < K; k++) avg[k] += out[c * K + k] /= l; }
        let len = 0; for (let i = 0; i < out.length; i++) { out[i] -= avg[i % K] / (cw * ch); len += out[i] ** 2; }
        len = Math.sqrt(len) + 1e-6; for (let i = 0; i < out.length; i++) out[i] /= len;
        return out;
    }
    // The picture may be a cut-out, so try sizes and places inside the 112x64 field.
    function guesses(w, h) {
        const fit = Math.min(112 / w, 64 / h), list = [];
        for (const f of [1, .95, .9, .85, .8, .74, .68, .62, .56, .5]) {
            const gw = Math.round(w * fit * f), gh = Math.round(h * fit * f);
            const steps = (room) => { const s = new Set([0, room, room >> 1]); for (let v = 0; v <= room; v += 6) s.add(v); return s; };
            for (const x of steps(112 - gw)) for (const y of steps(64 - gh)) {
                const cx = Math.ceil(x / 8), cy = Math.ceil(y / 8), cw = Math.floor((x + gw) / 8) - cx, ch = Math.floor((y + gh) / 8) - cy;
                if (cw >= 5 && ch >= 3) list.push({ gw, gh, x, y, cx, cy, cw, ch });
            }
        }
        return list;
    }
    function score(data, energy, g, q, best) {
        const n = best.length, weight = Math.pow(q.length / CELL, .25), rowLen = g.cw * K;
        for (let s = 0; s < n; s++) {
            let dot = 0, e = 0, qi = 0;
            for (let r = 0; r < g.ch; r++) {
                let d = s * CELL + ((g.cy + r) * W + g.cx) * K, c = s * W * H + (g.cy + r) * W + g.cx;
                for (let i = 0; i < rowLen; i++) dot += data[d++] * q[qi++];
                for (let i = 0; i < g.cw; i++) e += energy[c++];
            }
            const v = dot / Math.sqrt(e + 1e-6) * weight;
            if (v > best[s]) best[s] = v;
        }
    }
    function energyOf(data) {
        const e = new Float32Array(data.length / K);
        for (let i = 0; i < data.length; i++) e[(i / K) | 0] += data[i] * data[i];
        return e;
    }
    // Returns the best rooms: [{ room, screen, score }], one entry per room.
    function findScreen(gray, w, h, data, energy, meta, count = 8) {
        const p = integral(gray, w, h), best = new Float32Array(meta.length).fill(-1), grids = {};
        for (const g of guesses(w, h)) {
            const key = g.gw + 'x' + g.gh, a = grids[key] ||= grid(p, g.gw, g.gh);
            score(data, energy, g, describe(a, g.gw, g.cx * 8 - g.x, g.cy * 8 - g.y, g.cw, g.ch), best);
        }
        const order = [...best.keys()].sort((a, b) => best[b] - best[a]), out = [], seen = new Set();
        for (const i of order) { if (seen.has(meta[i][0])) continue; seen.add(meta[i][0]); out.push({ room: meta[i][0], screen: i, score: best[i] }); if (out.length === count) break; }
        return out;
    }
    root.Screens = { findScreen, energyOf, guesses, fingerprint: (gray, w, h) => describe(grid(integral(gray, w, h), 112, 64), 112, 0, 0, W, H) };

    if (typeof WorkerGlobalScope !== 'undefined' && root instanceof WorkerGlobalScope) {
        let ready;
        const load = () => ready ||= Promise.all([fetch('../data/screens.bin').then((r) => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); }), fetch('../data/screens.json').then((r) => r.json())])
            .then(([b, meta]) => { const data = new Int8Array(b); return { data, meta, energy: energyOf(data) }; }).catch((e) => { ready = null; throw e; });
        root.onmessage = async ({ data: { id, gray, w, h } }) => {
            try { const d = await load(); root.postMessage({ id, hits: findScreen(gray, w, h, d.data, d.energy, d.meta).map((x) => ({ ...x, at: d.meta[x.screen].slice(1) })) }); }
            catch (e) { root.postMessage({ id, error: String(e.message || e) }); }
        };
    }
})(typeof self !== 'undefined' ? self : globalThis);
