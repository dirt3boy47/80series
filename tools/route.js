/*
 * Fixed-position wire router for "sheet" pages.
 * Parts keep given positions (overlaps pushed apart). Each run is routed on a
 * grid with A*: parts are obstacles, turns cost extra, running along another
 * wire costs a lot (so wires form parallel tracks), crossing one costs a little.
 * Returns an object shaped like an elkjs result, so build.js can read it the same way.
 */
'use strict';
const GS = 10; /* grid cell, px */

function separate(nodes, gap) {
  /* push overlapping boxes apart, mostly sideways */
  for (let it = 0; it < 400; it++) {
    let moved = false;
    for (let i = 0; i < nodes.length; i++) for (let j = i + 1; j < nodes.length; j++) {
      const a = nodes[i], b = nodes[j];
      const ox = Math.min(a.x + a.width, b.x + b.width) + gap - Math.max(a.x, b.x);
      const oy = Math.min(a.y + a.height, b.y + b.height) + gap - Math.max(a.y, b.y);
      if (ox <= 0 || oy <= 0) continue;
      moved = true;
      if (ox / (a.width + b.width) < oy / (a.height + b.height)) {
        const d = ox / 2 + 1, s = a.x + a.width / 2 <= b.x + b.width / 2 ? 1 : -1;
        a.x -= s * d; b.x += s * d;
      } else {
        const d = oy / 2 + 1, s = a.y + a.height / 2 <= b.y + b.height / 2 ? 1 : -1;
        a.y -= s * d; b.y += s * d;
      }
    }
    if (!moved) break;
  }
}

class Heap {
  constructor() { this.a = []; }
  push(k, v) { const a = this.a; a.push([k, v]); let i = a.length - 1; while (i) { const p = (i - 1) >> 1; if (a[p][0] <= a[i][0]) break; [a[p], a[i]] = [a[i], a[p]]; i = p; } }
  pop() { const a = this.a, top = a[0], last = a.pop(); if (a.length) { a[0] = last; let i = 0; for (;;) { const l = 2 * i + 1, r = l + 1; let m = i; if (l < a.length && a[l][0] < a[m][0]) m = l; if (r < a.length && a[r][0] < a[m][0]) m = r; if (m === i) break; [a[m], a[i]] = [a[i], a[m]]; i = m; } } return top; }
  get size() { return this.a.length; }
}

function route(nodes, edges) {
  separate(nodes, 34);
  /* snap to grid and shift into positive space */
  let minX = Infinity, minY = Infinity;
  for (const n of nodes) { minX = Math.min(minX, n.x); minY = Math.min(minY, n.y); }
  for (const n of nodes) {
    n.x = Math.round((n.x - minX + 60) / GS) * GS; n.y = Math.round((n.y - minY + 60) / GS) * GS;
    n.width = Math.ceil(n.width / GS) * GS; n.height = Math.ceil(n.height / GS) * GS;
  }
  let W = 0, H = 0;
  for (const n of nodes) { W = Math.max(W, n.x + n.width); H = Math.max(H, n.y + n.height); }
  W += 120; H += 120;
  const cols = Math.ceil(W / GS), rows = Math.ceil(H / GS);
  const byId = new Map(nodes.map(n => [n.id, n]));
  const portOwner = new Map();
  for (const n of nodes) for (const p of n.ports || []) portOwner.set(p.id, n);
  const ctr = n => [n.x + n.width / 2, n.y + n.height / 2];
  const endNode = id => byId.get(id) || portOwner.get(id);

  /* ---- ports: side faces the average far end; spread along that side ---- */
  const far = new Map();
  for (const e of edges) {
    const s = e.sources[0], t = e.targets[0];
    for (const [a, b] of [[s, t], [t, s]]) if (portOwner.has(a)) { if (!far.has(a)) far.set(a, []); far.get(a).push(ctr(endNode(b))); }
  }
  for (const n of nodes) {
    if (!n.ports || !n.ports.length) continue;
    const c = ctr(n), sides = { N: [], S: [], E: [], W: [] };
    for (const p of n.ports) {
      const f = far.get(p.id) || [[c[0], c[1] + 1]];
      const dx = f.reduce((a, q) => a + q[0], 0) / f.length - c[0], dy = f.reduce((a, q) => a + q[1], 0) / f.length - c[1];
      const side = Math.abs(dx) / n.width > Math.abs(dy) / n.height ? (dx > 0 ? 'E' : 'W') : (dy > 0 ? 'S' : 'N');
      sides[side].push({ p, key: side === 'N' || side === 'S' ? c[0] + dx : c[1] + dy });
    }
    for (const [side, list] of Object.entries(sides)) {
      list.sort((a, b) => a.key - b.key);
      const horiz = side === 'N' || side === 'S', len = horiz ? n.width : n.height, k = list.length;
      const cells = Math.floor(len / GS);
      list.forEach(({ p }, i) => {
        let off = Math.round(((i + 1) * cells) / (k + 1)); off = Math.max(1, Math.min(cells - 1, off));
        /* the port sits on a cell centre line, so the wire leaves it straight */
        const along = off * GS - GS / 2;
        const rx = horiz ? along : side === 'W' ? 0 : n.width, ry = horiz ? (side === 'N' ? 0 : n.height) : along;
        p.x = rx - (p.width || 6) / 2; p.y = ry - (p.height || 6) / 2; p._side = side; p._abs = [n.x + rx, n.y + ry];
      });
    }
  }

  /* ---- grid ---- */
  const blocked = new Uint8Array(cols * rows);
  const owner = new Int32Array(cols * rows).fill(-1);
  nodes.forEach((n, ni) => {
    if (n.width <= 10) return; /* splice dots are not obstacles */
    for (let y = Math.floor(n.y / GS); y < Math.ceil((n.y + n.height) / GS); y++)
      for (let x = Math.floor(n.x / GS); x < Math.ceil((n.x + n.width) / GS); x++) if (x >= 0 && y >= 0 && x < cols && y < rows) { blocked[y * cols + x] = 1; owner[y * cols + x] = ni; }
  });
  const useH = new Uint16Array(cols * rows), useV = new Uint16Array(cols * rows);
  const DX = [1, -1, 0, 0], DY = [0, 0, 1, -1];
  const startOf = id => {
    if (portOwner.has(id)) {
      const n = portOwner.get(id), p = n.ports.find(q => q.id === id), [ax, ay] = p._abs;
      const s = p._side, cx = Math.floor((ax + (s === 'E' ? GS / 2 : s === 'W' ? -GS / 2 : 0)) / GS), cy = Math.floor((ay + (s === 'S' ? GS / 2 : s === 'N' ? -GS / 2 : 0)) / GS);
      return { cell: [cx, cy], pt: [ax, ay], dir: { E: 0, W: 1, S: 2, N: 3 }[s] };
    }
    const n = byId.get(id), c = ctr(n), cx = Math.floor(c[0] / GS), cy = Math.floor(c[1] / GS);
    return { cell: [cx, cy], pt: [cx * GS + GS / 2, cy * GS + GS / 2], dir: -1, self: n };
  };
  function astar(a, b, ownA, ownB) {
    const N = cols * rows, best = new Float64Array(N * 4).fill(Infinity), prev = new Int32Array(N * 4).fill(-1);
    const h = (x, y) => Math.abs(x - b.cell[0]) + Math.abs(y - b.cell[1]);
    const free = (x, y) => x >= 0 && y >= 0 && x < cols && y < rows && (!blocked[y * cols + x] || owner[y * cols + x] === ownA || owner[y * cols + x] === ownB);
    const heap = new Heap();
    const [sx, sy] = a.cell, s0 = sy * cols + sx;
    for (let d = 0; d < 4; d++) { if (a.dir >= 0 && d !== a.dir) continue; best[s0 * 4 + d] = 0; heap.push(h(sx, sy), s0 * 4 + d); }
    const goal = b.cell[1] * cols + b.cell[0];
    while (heap.size) {
      const [f, st] = heap.pop(); const ci = st >> 2, d = st & 3, g = best[st];
      if (f - h(ci % cols, (ci / cols) | 0) > g + 1e-9) continue;
      if (ci === goal) {
        /* arrival direction must match the target port side */
        if (b.dir < 0 || [1, 0, 3, 2][b.dir] === d) { const path = []; let s = st; while (s >= 0) { path.push(s >> 2); s = prev[s]; } return path.reverse(); }
      }
      const x = ci % cols, y = (ci / cols) | 0;
      for (let nd = 0; nd < 4; nd++) {
        if (nd === (d ^ 1)) continue;
        const nx = x + DX[nd], ny = y + DY[nd];
        if (!free(nx, ny)) continue;
        const ni = ny * cols + nx, horiz = nd < 2;
        let c = 1 + (nd !== d ? 6 : 0);
        c += (horiz ? useH[ni] : useV[ni]) * 40 + (horiz ? useV[ni] : useH[ni]) * 1.5;
        if (blocked[ni]) c += 3;
        const ns = ni * 4 + nd, ng = g + c;
        if (ng < best[ns]) { best[ns] = ng; prev[ns] = st; heap.push(ng + h(nx, ny), ns); }
      }
    }
    return null;
  }
  /* route shorter runs first so they stay tidy; long ones go round them */
  const order = edges.map((e, i) => {
    const a = endNode(e.sources[0]), b = endNode(e.targets[0]); const [ax, ay] = ctr(a), [bx, by] = ctr(b);
    return [Math.abs(ax - bx) + Math.abs(ay - by), i];
  }).sort((p, q) => p[0] - q[0]).map(p => p[1]);
  let failed = 0;
  for (const i of order) {
    const e = edges[i];
    const A = startOf(e.sources[0]), B = startOf(e.targets[0]);
    /* a wire may pass through its own end's box only for dots, grounds and junctions (no ports) */
    const oA = portOwner.has(e.sources[0]) ? -2 : nodes.indexOf(endNode(e.sources[0])), oB = portOwner.has(e.targets[0]) ? -2 : nodes.indexOf(endNode(e.targets[0]));
    let cells = astar(A, B, oA, oB);
    let pts;
    if (!cells) { failed++; pts = [A.pt, [A.pt[0], B.pt[1]], B.pt]; }
    else {
      const cpts = cells.map(ci => [(ci % cols) * GS + GS / 2, Math.floor(ci / cols) * GS + GS / 2]);
      for (let k = 0; k < cells.length; k++) {
        const ci = cells[k], nx = k + 1 < cells.length ? cells[k + 1] : null, pv = k ? cells[k - 1] : null;
        const hz = (nx != null && Math.abs(nx - ci) === 1) || (pv != null && Math.abs(pv - ci) === 1);
        const vt = (nx != null && Math.abs(nx - ci) === cols) || (pv != null && Math.abs(pv - ci) === cols);
        if (hz) useH[ci]++; if (vt) useV[ci]++;
      }
      pts = [A.pt, ...cpts, B.pt];
    }
    /* drop points on straight lines */
    const simp = [pts[0]];
    for (let k = 1; k < pts.length - 1; k++) {
      const p = simp[simp.length - 1], q = pts[k], r = pts[k + 1];
      if ((p[0] === q[0] && q[0] === r[0]) || (p[1] === q[1] && q[1] === r[1])) continue;
      simp.push(q);
    }
    simp.push(pts[pts.length - 1]);
    const P = simp.map(p => ({ x: p[0], y: p[1] }));
    e.sections = [{ startPoint: P[0], endPoint: P[P.length - 1], bendPoints: P.slice(1, -1) }];
  }
  return { width: W, height: H, children: nodes, edges, failed };
}
module.exports = { route };
