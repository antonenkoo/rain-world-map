// Route finding over data/index/<slugcat>.json. No DOM here, so tests can run it in Node.
(function (root) {
    'use strict';

    // How much a creature makes a room worth avoiding. Anything not listed is harmless enough.
    const DANGER = {
        red: 10, redcentipede: 10, terror: 10, mother: 10, daddy: 9, bro: 7, kingvulture: 8, mirosvulture: 9, miros: 9, vulture: 6, leviathan: 9,
        caramel: 6, eel: 5, cyan: 6, green: 4, pink: 3, blue: 2, white: 5, yellow: 5, black: 5, salamander: 4, strawberry: 2,
        spitterspider: 6, bigspider: 5, motherspider: 6, spider: 3, dropbug: 5, dropwig: 5, centipede: 5, centiwing: 3, aquacenti: 6, aquapede: 6,
        smallcentipede: 1, centipedesmall: 1, polemimic: 2, mimic: 2, tentacleplant: 5, leech: 3, sealeech: 3, jungleleech: 4, scavenger: 2, elitescavenger: 5,
        stowaway: 6, inspector: 5, firebug: 6, snail: 1,
    };
    const dangerOf = (kind) => DANGER[kind.toLowerCase().replace(/[^a-z]/g, '')] || 0;
    const PIPE = 200; // cost of crawling through a pipe, in map units (20 per tile)

    function roomDanger(index) {
        const danger = new Array(index.rooms.length).fill(0);
        for (const [room, , , kinds] of index.creatures) danger[room] += Math.max(0, ...kinds.map(dangerOf));
        return danger;
    }

    const center = (r) => [(r[2] + r[4]) / 2, (r[3] + r[5]) / 2];

    function buildGraph(index) {
        // Every link has two ends; a node is one end, standing in one room.
        const ends = [], inRoom = index.rooms.map(() => []);
        for (const e of index.edges) {
            const a = e.length > 2 ? [e[2], e[3]] : center(index.rooms[e[0]]);
            const b = e.length > 2 ? [e[4], e[5]] : center(index.rooms[e[1]]);
            inRoom[e[0]].push(ends.length); ends.push([e[0], a[0], a[1], e.length > 2 ? PIPE : 0]);
            inRoom[e[1]].push(ends.length); ends.push([e[1], b[0], b[1], e.length > 2 ? PIPE : 0]);
        }
        const g = { index, ends, inRoom, danger: roomDanger(index) };
        const shelters = index.rooms.map((r, i) => (r[6].includes('shelter') ? i : -1)).filter((i) => i >= 0);
        g.shelterDistance = search(g, shelters, RULES.short(g)).room;
        return g;
    }

    function search(g, starts, rule, blocked, goal) {
        const { weight, enter } = rule;
        const n = g.ends.length, dist = new Float64Array(n).fill(Infinity), prev = new Int32Array(n).fill(-1);
        const room = new Float64Array(g.inRoom.length).fill(Infinity), via = new Int32Array(g.inRoom.length).fill(-1);
        const heap = [];
        const push = (d, v) => { let i = heap.length; heap.push([d, v]); while (i) { const p = (i - 1) >> 1; if (heap[p][0] <= d) break; heap[i] = heap[p]; i = p; } heap[i] = [d, v]; };
        const pop = () => {
            const top = heap[0], last = heap.pop();
            if (heap.length) { let i = 0; for (;;) { let c = 2 * i + 1; if (c >= heap.length) break; if (c + 1 < heap.length && heap[c + 1][0] < heap[c][0]) c++; if (heap[c][0] >= last[0]) break; heap[i] = heap[c]; i = c; } heap[i] = last; }
            return top;
        };
        const relax = (d, v, from) => { if (d < dist[v]) { dist[v] = d; prev[v] = from; push(d, v); } };
        for (const s of starts) {
            room[s] = 0;
            const c = center(g.index.rooms[s]);
            for (const v of g.inRoom[s]) relax(Math.hypot(g.ends[v][1] - c[0], g.ends[v][2] - c[1]) * weight(s), v, -1);
        }
        while (heap.length) {
            const [d, v] = pop();
            if (d > dist[v]) continue;
            const w = v ^ 1, r = g.ends[w][0]; // the other end of the same pipe
            if (blocked && blocked.has(g.ends[v][0] + '>' + r)) continue;
            const arrive = d + g.ends[v][3] + (r === goal ? 0 : enter(r));
            if (arrive < room[r]) { room[r] = arrive; via[r] = v; }
            if (r === goal) break;
            const k = weight(r);
            for (const u of g.inRoom[r]) relax(arrive + Math.hypot(g.ends[u][1] - g.ends[w][1], g.ends[u][2] - g.ends[w][2]) * k, u, v);
        }
        return { room, via, prev };
    }

    // weight multiplies the way walked inside a room, enter is a fixed price for coming in.
    const RULES = {
        short: () => ({ weight: () => 1, enter: () => 0 }),
        safe: (g) => ({ weight: () => 1, enter: (r) => g.danger[r] * 400 }),
        shelters: (g) => ({ weight: (r) => 1 + Math.min(g.shelterDistance[r], 60000) / 3000, enter: () => 0 }),
    };

    // blocked: a Set of "from>to" room numbers the player marked as impassable.
    function findRoute(g, from, to, mode, blocked) {
        if (from === to) return { rooms: [from], length: 0 };
        const r = search(g, [from], RULES[mode || 'short'](g), blocked, to);
        if (r.room[to] === Infinity) return null;
        const hops = [];
        for (let v = r.via[to]; v !== -1; v = r.prev[v]) hops.push(v);
        hops.reverse();
        const rooms = [from], points = [];
        let length = 0, at = center(g.index.rooms[from]);
        for (const v of hops) {
            const a = g.ends[v], b = g.ends[v ^ 1];
            length += Math.hypot(a[1] - at[0], a[2] - at[1]) + a[3];
            points.push([a[0], a[1], a[2]], [b[0], b[1], b[2]]);
            at = [b[1], b[2]];
            rooms.push(b[0]);
        }
        return { rooms, points, length };
    }

    function nearest(g, from, targets, mode, blocked) {
        const r = search(g, [from], RULES[mode || 'short'](g), blocked);
        let best = -1;
        for (const t of targets) if (t !== from && r.room[t] < Infinity && (best < 0 || r.room[t] < r.room[best])) best = t;
        return best;
    }

    // Karma needed to pass a gate, coming from the given region. The first number belongs to the region named first.
    function gateKarma(index, gateRoom, fromRegion) {
        const lock = index.gates[index.rooms[gateRoom][0].toUpperCase()];
        if (!lock) return null;
        const [, first, second] = index.rooms[gateRoom][0].toUpperCase().split('_');
        if (first === fromRegion) return lock[0];
        if (second === fromRegion) return lock[1];
        return null;
    }

    root.RouteFinder = { buildGraph, findRoute, nearest, gateKarma, roomDanger, dangerOf };
})(typeof window === 'undefined' ? globalThis : window);
