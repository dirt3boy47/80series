#!/usr/bin/env node
/*
 * Build index.html from src/netlist.js and src/app.html.
 *  1. Split the netlist into "runs": chains of wires joined only by
 *     inline (wire-to-wire) connector pins.
 *  2. For each page, lay out the parts and runs with elkjs (layered,
 *     top-down, orthogonal routing). Runs to parts on other pages
 *     become off-page stubs.
 *  3. Bake the data and the coordinates into one HTML file.
 * Usage: node tools/build.js [vehicle folder]   (default src = FZJ80)
 */
'use strict';
const fs = require('fs');
const path = require('path');
const ELK = require('elkjs');
/* vehicle folder: src (FZJ80, default) or nx650 */
const ROOT = path.join(__dirname, '..');
const VDIR = path.join(ROOT, process.argv[2] || 'src');
const N = require(path.join(VDIR, 'netlist.js'));
const CFG = require(path.join(VDIR, 'config.js'));
const { PAGES, GROUPS } = CFG;

const comps = N.comps;
const wires = N.wires.map((w, i) => Object.assign({ i }, w));
const compOf = n => n.split('.')[0];
const pinOf = n => n.split('.').slice(1).join('.');
const isComp = n => !!comps[compOf(n)];

/* ---------- inline connector pins ---------- */
const inl = {};
for (const w of wires) for (const n of [w.a, w.b]) if (!isComp(n)) (inl[n] = inl[n] || []).push(w.i);
const errs = [];
for (const [n, ws] of Object.entries(inl)) if (ws.length !== 2) errs.push(`inline pin ${n} has ${ws.length} wires`);
for (const w of wires) for (const n of [w.a, w.b]) {
  if (!isComp(n)) continue;
  const c = comps[compOf(n)];
  if (c.kind === 'sp') { if (n !== c.id) errs.push(`splice end ${n} has a pin`); continue; }
  if (!(pinOf(n) in c.pins)) errs.push(`unknown pin ${n}`);
}
for (const c of Object.values(comps)) {
  if (!c.pg || !c.pg.length) errs.push(`no page for ${c.id}`);
  for (const p of c.pg || []) if (!PAGES.find(x => x.id === p)) errs.push(`unknown page ${p} on ${c.id}`);
  for (const l of c.links) for (const p of [l[0], l[1]]) if (!(p in c.pins)) errs.push(`link pin ${c.id}.${p}`);
}
if (errs.length) { console.error(errs.join('\n')); process.exit(1); }

/* ---------- runs ---------- */
const other = (w, n) => (w.a === n ? w.b : w.a);
const used = new Set(), runs = [];
for (const w0 of wires) {
  if (used.has(w0.i)) continue;
  used.add(w0.i);
  const walk = start => {
    const out = [];
    let n = start, cur = w0.i;
    while (inl[n]) {
      const nx = inl[n].find(j => j !== cur);
      if (nx == null || used.has(nx)) break;
      used.add(nx); out.push({ via: n, w: nx });
      n = other(wires[nx], n); cur = nx;
    }
    return { out, end: n };
  };
  const f = walk(w0.b), b = walk(w0.a);
  /* order: end of b ... w0 ... end of f */
  const seq = [...b.out.map(x => x.w).reverse(), w0.i, ...f.out.map(x => x.w)];
  const via = [...b.out.map(x => x.via).reverse(), ...f.out.map(x => x.via)];
  runs.push({ i: runs.length, a: b.end, b: f.end, seq, via });
}
const runOfWire = {};
runs.forEach(r => r.seq.forEach(w => (runOfWire[w] = r.i)));
for (const r of runs) if (!isComp(r.a) || !isComp(r.b)) errs.push(`run ${r.i} ends at inline pin (${r.a} / ${r.b})`);
if (errs.length) { console.error(errs.join('\n')); process.exit(1); }

/* ---------- direction: hot side to ground side ---------- */
const adj = new Map();
const link = (a, b) => { for (const [x, y] of [[a, b], [b, a]]) { if (!adj.has(x)) adj.set(x, []); adj.get(x).push(y); } };
for (const w of wires) link(w.a, w.b);
for (const c of Object.values(comps)) {
  for (const l of c.links) link(c.id + '.' + l[0], c.id + '.' + l[1]);
  const bp = c.bondPin || (c.pins.E ? 'E' : c.pins.g ? 'g' : null);
  if (c.bond && bp) link(c.id + '.' + bp, '#' + c.bond);
}
for (const [a, b] of CFG.straps) link(a, b);
const dist = s => { const d = new Map([[s, 0]]), q = [s]; for (let h = 0; h < q.length; h++) for (const m of adj.get(q[h]) || []) if (!d.has(m)) { d.set(m, d.get(q[h]) + 1); q.push(m); } return d; };
const dP = dist('BAT.P'), dN = dist('BAT.N');
const score = n => (dP.get(n) ?? 99) - (dN.get(n) ?? 99);
function orient(r) {
  const ka = comps[compOf(r.a)].kind, kb = comps[compOf(r.b)].kind;
  if (r.a === 'BAT.N' || r.b === 'BAT.N') return r.a === 'BAT.N';
  if (ka === 'gnd' && kb !== 'gnd') return false;
  if (kb === 'gnd' && ka !== 'gnd') return true;
  if (r.a === 'BAT.P') return true;
  if (r.b === 'BAT.P') return false;
  return score(r.a) <= score(r.b);
}
runs.forEach(r => (r.fwd = orient(r)));

/* ---------- sizes ---------- */
const NODEKIND = { sp: 'dot', jc: 'jc', gnd: 'gnd' };
const tagOf = c => c.tag || c.id;
function wrap(s, n) {
  const words = s.split(' '), lines = [];
  let cur = '';
  for (const w of words) { if ((cur + ' ' + w).trim().length > n && cur) { lines.push(cur); cur = w; } else cur = (cur + ' ' + w).trim(); }
  if (cur) lines.push(cur);
  return lines;
}
function boxText(c) {
  const name = c.name.replace(/\s*\(.*\)$/, '');
  let lines = wrap(name, 24);
  if (lines.length > 2) { lines = lines.slice(0, 2); lines[1] = lines[1].replace(/.{0,2}$/, '…'); }
  return lines;
}

/* ---------- elk per page ---------- */
const elk = new ELK();
const ROOTOPT = {
  'elk.algorithm': 'layered',
  'elk.direction': 'DOWN',
  'elk.edgeRouting': 'ORTHOGONAL',
  'elk.layered.spacing.nodeNodeBetweenLayers': '56',
  'elk.layered.spacing.edgeNodeBetweenLayers': '22',
  'elk.layered.spacing.edgeEdgeBetweenLayers': '12',
  'elk.spacing.nodeNode': '36',
  'elk.spacing.edgeEdge': '12',
  'elk.spacing.edgeNode': '20',
  'elk.spacing.portPort': '24',
  'elk.layered.nodePlacement.strategy': 'NETWORK_SIMPLEX',
  'elk.layered.considerModelOrder.strategy': 'NODES_AND_EDGES',
  'elk.layered.crossingMinimization.strategy': 'LAYER_SWEEP',
  'elk.separateConnectedComponents': 'true',
  'elk.spacing.componentComponent': '60',
  'elk.padding': '[top=40,left=40,bottom=40,right=40]',
  'elk.layered.unnecessaryBendpoints': 'true',
  'elk.layered.mergeEdges': 'false',
};

/* a page with all: true (whole map) shows every part */
const PALL = new Set(PAGES.filter(P => P.all).map(P => P.id));
const onPage = (n, p) => PALL.has(p) || (comps[compOf(n)].pg || []).includes(p);
function farDesc(n, viaRun) {
  /* walk from node n through splices and junction connectors to name what lies there */
  const c = comps[compOf(n)];
  if (!['sp', 'jc'].includes(c.kind)) return { tag: tagOf(c), id: c.id };
  const seen = new Set([n]), q = [n], found = [];
  for (let h = 0; h < q.length && found.length < (CFG.stubs === 'home' ? 999 : 3); h++) {
    for (const r of runs) {
      if (r.i === viaRun) continue;
      let m = null;
      if (r.a === q[h]) m = r.b; else if (r.b === q[h]) m = r.a; else continue;
      if (seen.has(m)) continue;
      seen.add(m);
      const k = comps[compOf(m)];
      if (['sp', 'jc'].includes(k.kind)) q.push(m); else found.push(tagOf(k));
    }
  }
  if (CFG.stubs === 'home') { const pri = t => { const k = Object.values(comps).find(x => tagOf(x) === t)?.kind; return k === 'fuse' || k === 'gnd' || k === 'bat' ? 0 : 1; }; found.sort((x, y) => pri(x) - pri(y)); }
  return { tag: found.length ? found.slice(0, 2).join(', ') + (found.length > 2 ? '…' : '') : 'splice', id: c.id };
}

function pathLen(pts) { let L = 0; for (let i = 1; i < pts.length; i++) L += Math.abs(pts[i][0] - pts[i - 1][0]) + Math.abs(pts[i][1] - pts[i - 1][1]); return L; }
function cut(pts, t0, t1) {
  /* sub-polyline between lengths t0..t1 */
  const out = []; let acc = 0;
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], b = pts[i], L = Math.abs(b[0] - a[0]) + Math.abs(b[1] - a[1]);
    const s = acc, e = acc + L;
    const at = t => { const f = L ? (t - s) / L : 0; return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]; };
    if (e >= t0 && s <= t1) {
      if (!out.length) out.push(at(Math.max(t0, s)));
      out.push(at(Math.min(t1, e)));
    }
    acc = e;
  }
  return out.map(p => [Math.round(p[0] * 10) / 10, Math.round(p[1] * 10) / 10]).filter((p, i, A) => !i || p[0] !== A[i - 1][0] || p[1] !== A[i - 1][1]);
}
/* put inline markers on straight runs, not on corners: choose positions along length,
   then nudge each off bends */
function markerSpots(pts, k) {
  const L = pathLen(pts), out = [];
  for (let j = 1; j <= k; j++) out.push(L * j / (k + 1));
  return out;
}
function pointAt(pts, t) { const c = cut(pts, t, t + 0.001); return c[0]; }

const DIST = new Set(['fuse', 'fl', 'bus', 'jbox', 'bat', 'jc']);
const drawnFull = new Set(runs.filter(r => PAGES.some(P => !P.all && onPage(r.a, P.id) && onPage(r.b, P.id))).map(r => r.i));
async function layoutPage(P) {
  const nodes = [], edges = [], stubs = [];
  const here = Object.values(comps).filter(c => P.all || c.pg.includes(P.id));
  const portsUsed = {};
  const runsHere = [];
  for (const r of runs) {
    let ia = onPage(r.a, P.id), ib = onPage(r.b, P.id);
    if (!ia && !ib) continue;
    if (!(ia && ib)) {
      /* one end only: keep it as an off-page stub only where it helps */
      const near = ia ? r.a : r.b, c = comps[compOf(near)];
      /* stubs: 'home' rule (NX650) keeps a splice's stubs on its home page only, and a part's
         stub on every page it is drawn on when the run is not drawn whole anywhere */
      const keep = CFG.stubs === 'home'
        ? (['sp', 'jc'].includes(c.kind) ? c.pg[0] === P.id : !drawnFull.has(r.i) || (DIST.has(c.kind) && c.pg[0] === P.id))
        : !drawnFull.has(r.i) ? c.pg[0] === P.id : (c.kind === 'sp' || (DIST.has(c.kind) && c.pg[0] === P.id));
      if (!keep) continue;
    }
    runsHere.push({ r, ia, ib });
    for (const [n, i] of [[r.a, ia], [r.b, ib]]) if (i) (portsUsed[compOf(n)] = portsUsed[compOf(n)] || new Set()).add(pinOf(n));
  }
  const nodeIdOf = n => { const c = comps[compOf(n)]; return NODEKIND[c.kind] ? 'n:' + c.id : 'p:' + n; };
  for (const c of here) {
    const nk = NODEKIND[c.kind];
    if (nk === 'dot') { nodes.push({ id: 'n:' + c.id, width: 8, height: 8 }); continue; }
    if (nk === 'jc') { nodes.push({ id: 'n:' + c.id, width: 34, height: 18 }); continue; }
    if (nk === 'gnd') { nodes.push({ id: 'n:' + c.id, width: 30, height: 26, layoutOptions: { 'elk.layered.layering.layerConstraint': 'LAST' } }); continue; }
    const lines = boxText(c);
    const tw = Math.max(tagOf(c).length * 7.2 + 20, ...lines.map(s => s.length * 6 + 20));
    const pins = Object.keys(c.pins).filter(p => portsUsed[c.id]?.has(p));
    const w = Math.max(96, Math.round(tw));
    const h = 26 + lines.length * 12 + 20;
    const node = {
      id: 'c:' + c.id, width: w, height: h,
      layoutOptions: { 'elk.portConstraints': 'FREE', 'elk.nodeSize.constraints': '[PORTS, MINIMUM_SIZE]', 'elk.nodeSize.minimum': `(${w}, ${h})`, 'elk.spacing.portPort': '24', 'elk.portAlignment.default': 'CENTER' },
      ports: pins.map(p => ({ id: 'p:' + c.id + '.' + p, width: 6, height: 6 })),
    };
    if (c.kind === 'bat') node.layoutOptions['elk.layered.layering.layerConstraint'] = 'FIRST';
    nodes.push(node);
  }
  const gndPort = id => { const n = nodes.find(x => x.id === 'n:' + id); return n.id; };
  let sid = 0;
  for (const { r, ia, ib } of runsHere) {
    const s = r.fwd ? r.a : r.b, t = r.fwd ? r.b : r.a;
    const is = r.fwd ? ia : ib, it = r.fwd ? ib : ia;
    if (is && it) {
      edges.push({ id: 'r' + r.i, sources: [nodeIdOf(s)], targets: [nodeIdOf(t)] });
    } else {
      const far = is ? t : s, near = is ? s : t;
      const fd = farDesc(far, r.i);
      const fc = comps[compOf(far)];
      const go = fc.pg.filter(p => p !== P.id)[0] || fc.pg[0];
      const id = 'o' + (sid++);
      const label = 'to ' + fd.tag;
      stubs.push({ id, r: r.i, far, go, label, tgt: fd.id });
      nodes.push({ id, width: Math.max(70, Math.round(label.length * 6 + 18)), height: 20 });
      edges.push(is ? { id: 'r' + r.i, sources: [nodeIdOf(near)], targets: [id] } : { id: 'r' + r.i, sources: [id], targets: [nodeIdOf(near)] });
    }
  }
  /* the whole map gets a slower, more thorough crossing reduction */
  let g;
  if (P.pos) {
    /* place parts where they sit on the source sheet (splices at the middle of what they join)
       and route the wires with tools/route.js */
    const KX = 3.2, KY = 4.2, at = {};
    for (const [id, xy] of Object.entries(CFG.POS)) at[id] = [xy[0] * KX, xy[1] * KY];
    const miss = here.filter(c => c.kind !== 'sp' && !at[c.id]).map(c => c.id);
    if (miss.length) throw new Error('no POS for ' + miss.join(' '));
    for (let it = 0; it < 6; it++) for (const c of here) {
      if (c.kind !== 'sp') continue;
      const pts = runsHere.map(({ r }) => compOf(r.a) === c.id ? compOf(r.b) : compOf(r.b) === c.id ? compOf(r.a) : null).filter(x => x && at[x]).map(x => at[x]);
      if (pts.length) at[c.id] = [pts.reduce((a, p) => a + p[0], 0) / pts.length, pts.reduce((a, p) => a + p[1], 0) / pts.length];
    }
    for (const n of nodes) { const xy = at[n.id.slice(2)]; if (xy) { n.x = xy[0] - n.width / 2; n.y = xy[1] - n.height / 2; } }
    g = require('./route.js').route(nodes, edges);
    if (g.failed) console.log(`  ${P.id}: ${g.failed} wires could not be routed cleanly`);
  } else {
  const opt = P.all ? Object.assign({}, ROOTOPT, { 'elk.layered.thoroughness': '60', 'elk.layered.crossingMinimization.greedySwitch.type': 'TWO_SIDED', 'elk.layered.spacing.nodeNodeBetweenLayers': '64' }) : ROOTOPT;
  g = await elk.layout({ id: 'root', layoutOptions: opt, children: nodes, edges });
  }

  /* ---------- collect ---------- */
  const out = { id: P.id, w: Math.ceil(g.width), h: Math.ceil(g.height), nodes: {}, stubs: [], edges: [] };
  for (const n of g.children) {
    const box = [Math.round(n.x), Math.round(n.y), Math.round(n.width), Math.round(n.height)];
    if (n.id.startsWith('o')) { const s = stubs.find(x => x.id === n.id); out.stubs.push(Object.assign({}, s, { box })); continue; }
    const id = n.id.slice(2);
    const o = { box };
    if (n.ports && n.ports.length) {
      o.ports = {};
      for (const p of n.ports) {
        const pin = p.id.slice(2 + id.length + 1);
        const px = p.x + p.width / 2, py = p.y + p.height / 2;
        const side = Math.abs(py) < 4 ? 'N' : Math.abs(py - n.height) < 4 ? 'S' : px < 4 ? 'W' : 'E';
        o.ports[pin] = [Math.round(n.x + px), Math.round(n.y + py), side];
      }
    }
    out.nodes[id] = o;
  }
  for (const e of g.edges) {
    const r = runs[+e.id.slice(1)];
    const sec = e.sections[0];
    let pts = [sec.startPoint, ...(sec.bendPoints || []), sec.endPoint].map(p => [p.x, p.y]);
    /* order pts from r.a to r.b */
    const stub = out.stubs.find(s => s.r === r.i);
    let fromA;
    if (stub) fromA = stub.far === r.b ? true : false; /* near end is r.a when far is r.b */
    else fromA = r.fwd;
    if (stub) {
      /* elk edge goes near->stub or stub->near; normalise to near->far */
      const srcIsStub = e.sources[0] === stub.id;
      if (srcIsStub) pts.reverse();
      if (!fromA) pts.reverse();
    } else if (!fromA) pts.reverse();
    /* now pts run from r.a to r.b */
    const L = pathLen(pts), k = r.via.length;
    const spots = markerSpots(pts, k);
    const bounds = [0, ...spots, L];
    const parts = r.seq.map((w, j) => ({ w, pts: cut(pts, bounds[j], bounds[j + 1]) }));
    const marks = r.via.map((n, j) => { const p = pointAt(pts, spots[j]); return { n, x: Math.round(p[0]), y: Math.round(p[1]) }; });
    out.edges.push({ r: r.i, parts, marks, stub: stub ? stub.id : undefined });
  }
  return out;
}

(async () => {
  const pages = [];
  for (const P of PAGES) {
    const t0 = Date.now();
    const pg = await layoutPage(P);
    pg.t = P.t; pg.g = P.g; if (P.all) pg.all = true;
    pages.push(pg);
    console.log(`${P.id.padEnd(8)} ${String(Object.keys(pg.nodes).length).padStart(3)} parts ${String(pg.edges.length).padStart(3)} runs ${String(pg.stubs.length).padStart(3)} stubs  ${pg.w}x${pg.h}  ${Date.now() - t0} ms`);
  }
  /* runs not drawn whole on any page */
  const whole = new Set();
  for (const p of pages) for (const e of p.edges) if (!e.stub) whole.add(e.r);
  const split = runs.filter(r => !whole.has(r.i));
  if (split.length) console.log('runs shown only as stubs:', split.map(r => `${r.a}~${r.b}`).join(', '));

  const data = {
    built: new Date().toISOString().slice(0, 10),
    groups: GROUPS,
    comps,
    wires: wires.map(w => { const o = Object.assign({}, w); delete o.i; return o; }),
    runs: runs.map(r => ({ a: r.a, b: r.b, seq: r.seq, via: r.via })),
    pages,
  };
  const tpl = fs.readFileSync(path.join(ROOT, 'src/app.html'), 'utf8');
  const veh = fs.readFileSync(path.join(VDIR, 'veh.js'), 'utf8');
  const json = JSON.stringify(data).replace(/</g, '\\u003c');
  const H = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
  let html = tpl;
  for (const [k, v] of [['/*__DATA__*/null', json], ['/*__VEH__*/', veh.replace(/<\/script/gi, '<\\/script')], ['__TITLE__', H(CFG.title)], ['__DESC__', H(CFG.desc)], ['__H1__', H(CFG.h1)], ['__SUB__', H(CFG.sub)]]) {
    if (!html.includes(k)) throw new Error('placeholder ' + k + ' not found in src/app.html');
    html = html.split(k).join(v);
  }
  const out = path.join(VDIR === path.join(ROOT, 'src') ? ROOT : VDIR, 'index.html');
  fs.writeFileSync(out, html);
  console.log(`${path.relative(ROOT, out)} ${(html.length / 1024).toFixed(0)} KB, data ${(json.length / 1024).toFixed(0)} KB`);
})().catch(e => { console.error(e); process.exit(1); });
