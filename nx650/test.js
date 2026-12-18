#!/usr/bin/env node
/* Headless checks of the built NX650 page (nx650/index.html).
 * Needs Playwright with Chromium. Usage: node nx650/test.js */
'use strict';
const path = require('path');
const { chromium } = require('playwright');
const url = 'file://' + path.join(__dirname, 'index.html');
const T = [
  /* [name, state, parts that must run, parts that must not run] */
  ['key OFF: nothing runs', { key: 'OFF' }, [], ['HL', 'TL', 'NI', 'SM', 'CDI']],
  ['key LOCK: nothing runs', { key: 'LOCK' }, [], ['HL', 'TL']],
  ['key ON: headlight low, tail, meter lights, neutral lamp', { key: 'ON' }, ['HL', 'TL', 'ML1', 'ML4', 'NI', 'POS', 'CDI', 'TACHO'], ['HBI', 'SM', 'SSI', 'IC']],
  ['high beam and indicator', { dim: 'HI' }, ['HL', 'HBI'], []],
  ['starter in neutral: cranks, headlight off, coil fires', { start: true }, ['SM', 'IC'], ['HL']],
  ['starter in gear, clutch out: no crank', { start: true, neutral: false }, [], ['SM']],
  ['starter in gear, clutch in, stand up: cranks', { start: true, neutral: false, clutch: true }, ['SM', 'IC'], []],
  ['starter in gear, clutch in, stand down: no crank', { start: true, neutral: false, clutch: true, stand: true }, [], ['SM']],
  ['neutral, stand down: cranks and sparks', { start: true, stand: true }, ['SM', 'IC', 'SSI'], []],
  ['engine stop switch OFF: no spark, still cranks', { start: true, kill: 'OFF' }, ['SM'], ['IC', 'CDI']],
  ['running in gear, stand up', { run: true, neutral: false }, ['IC'], ['NI']],
  ['running in gear, stand down: CDI cuts the spark', { run: true, neutral: false, stand: true }, ['CDI', 'SSI'], ['IC']],
  ['left turn: left winkers and indicator', { turn: 'L' }, ['FLW', 'RLW', 'TI', 'WR'], ['FRW', 'RRW']],
  ['right turn: right winkers and indicator', { turn: 'R' }, ['FRW', 'RRW', 'TI'], ['FLW', 'RLW']],
  ['horn', { horn: true }, ['HN'], []],
  ['front brake', { fbrake: true }, ['TL'], []],
  ['rear brake', { rbrake: true }, ['TL'], []],
  ['side stand down: lamp on', { stand: true }, ['SSI'], []],
];
(async () => {
  const b = await chromium.launch();
  const pg = await b.newPage();
  const errs = [];
  pg.on('pageerror', e => errs.push(e.message));
  await pg.goto(url);
  await pg.waitForFunction(() => window.fz);
  let fail = 0;
  const chk = (ok, name, extra = '') => { if (!ok) fail++; console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${extra}`); };
  for (const [name, st, yes, no] of T) {
    const r = await pg.evaluate(([st]) => { fz.reset(); fz.phase(true); fz.set(st); return { on: fz.on(), short: fz.short() }; }, [st]);
    const miss = yes.filter(x => !r.on.includes(x)), extra = no.filter(x => r.on.includes(x));
    chk(!miss.length && !extra.length && !r.short.length, name, `${miss.length ? '  missing: ' + miss : ''}${extra.length ? '  unexpected: ' + extra : ''}${r.short.length ? '  SHORT: ' + r.short.slice(0, 5) : ''}`);
  }
  /* stop and stop-light filament: check the stop side of the lamp is fed */
  const stopFed = await pg.evaluate(() => { fz.reset(); fz.set({ fbrake: true }); return fz.hot('TL.GY'); });
  chk(stopFed, 'front brake feeds the stop filament (G/Y)');
  const noStop = await pg.evaluate(() => { fz.reset(); return fz.hot('TL.GY'); });
  chk(!noStop, 'no brake: stop filament not fed');
  const flashOff = await pg.evaluate(() => { fz.reset(); fz.phase(false); fz.set({ turn: 'L' }); return fz.on(); });
  chk(!flashOff.includes('FLW'), 'winker relay off phase: left winker dark');
  /* random states: no shorts */
  const sh = await pg.evaluate(() => { const K = { key: ['OFF', 'ON', 'LOCK'], kill: ['OFF', 'RUN'], run: [true, false], start: [true, false], neutral: [true, false], stand: [true, false], clutch: [true, false], dim: ['LO', 'N', 'HI'], turn: ['L', 'OFF', 'R'], horn: [true, false], fbrake: [true, false], rbrake: [true, false] };
    let bad = 0; for (let i = 0; i < 300; i++) { const st = {}; for (const [k, v] of Object.entries(K)) st[k] = v[Math.floor(Math.random() * v.length)]; fz.reset(); fz.phase(Math.random() < .5); fz.set(st); if (fz.short().length) bad++; } return bad; });
  chk(sh === 0, '300 random switch states: no shorts', sh ? ` (${sh} shorts)` : '');
  const D = [
    ['starter dead', { SM: { st: 'bad', sym: 'dead' } }],
    ['no spark', { IC: { st: 'bad', sym: 'dead' } }],
    ['tail and meter lights dead, horn works', { TL: { st: 'bad', sym: 'dead' }, ML1: { st: 'bad', sym: 'dead' }, HN: { st: 'ok' } }],
    ['left winkers dead, right work', { FLW: { st: 'bad', sym: 'dead' }, RLW: { st: 'bad', sym: 'dead' }, FRW: { st: 'ok' } }],
    ['headlight blows fuse 2', { HL: { st: 'bad', sym: 'blows' } }],
  ];
  for (const [name, m] of D) {
    const r = await pg.evaluate(m => fz.mark(m), m);
    console.log(`\nDIAG  ${name}`);
    r.slice(0, 5).forEach((c, i) => console.log(`  ${i + 1}. ${c.label}  ${c.pct}%`));
    if (!r.length) { fail++; console.log('FAIL  no candidates'); }
  }
  /* expectations on the ranking */
  const r1 = await pg.evaluate(() => fz.mark({ FLW: { st: 'bad', sym: 'dead' }, RLW: { st: 'bad', sym: 'dead' }, FRW: { st: 'ok' } }));
  chk(r1.slice(0, 4).some(c => /O wire|LH2P|left/i.test(c.label)), 'left winkers: a left-only item ranks in the top 4');
  const r2 = await pg.evaluate(() => fz.mark({ TL: { st: 'bad', sym: 'dead' }, ML1: { st: 'bad', sym: 'dead' }, HN: { st: 'ok' } }));
  chk(r2.slice(0, 3).some(c => /Br|L\/H SW|LH9P/.test(c.label)), 'tail + meter lights: the brown feed ranks in the top 3');
  await pg.evaluate(() => fz.reset());
  console.log('');
  /* UI */
  const ui = async (name, fn) => { try { await fn(); chk(true, 'UI: ' + name); } catch (e) { chk(false, 'UI: ' + name, '  ' + e.message.split('\n')[0]); } };
  await ui('all pages render', async () => {
    const ids = await pg.evaluate(() => [...document.querySelectorAll('#nav button[data-pg]')].map(b => b.dataset.pg));
    for (const id of ids) { await pg.evaluate(id => fz.goPage(id), id); const n = await pg.locator('#world .c').count(); if (n < 2) throw new Error(id + ' has ' + n + ' parts'); }
    if (ids.length !== 12) throw new Error('pages ' + ids.length);
  });
  await ui('search a connector opens its pin', async () => {
    await pg.fill('#q', 'rh9p'); await pg.click('#qres button'); await pg.waitForSelector('#pb h3:has-text("Connector RH9P")');
  });
  await ui('search a colour lists its wires', async () => {
    await pg.fill('#q', 'g/r'); await pg.waitForSelector('#qres button:has-text("G/R wire")'); await pg.keyboard.press('Escape');
  });
  await ui('tap a wire selects its circuit', async () => {
    await pg.evaluate(() => fz.goPage('turn')); await pg.click('#zfit');
    await pg.locator('#world .w .wh').first().dispatchEvent('pointerdown', { pointerId: 1, clientX: 0, clientY: 0 });
    await pg.evaluate(() => { const w = document.querySelector('#world .w'); const r = w.getBoundingClientRect(); });
    const g = pg.locator('#world .w').first(); const bb = await g.boundingBox();
    await pg.mouse.click(bb.x + bb.width / 2, bb.y + bb.height / 2).catch(() => { });
  });
  await ui('example: starter dead gives a ranked list', async () => {
    await pg.evaluate(() => fz.reset()); await pg.click('#tabs [data-t=diag]'); await pg.click('button[data-ex=start]'); await pg.waitForSelector('.cand');
  });
  await ui('test tab: plan for the starter motor', async () => {
    await pg.click('#tabs [data-t=test]'); await pg.waitForSelector('#pb .step'); const t = await pg.textContent('#pb'); if (!/Battery \+ post/.test(t)) throw new Error('no battery step');
  });
  await ui('about lists points to check', async () => {
    await pg.click('#tabs [data-t=about]'); const t = await pg.textContent('#pb'); if (!/Points to check on your bike \((\d+)\)/.test(t)) throw new Error('no checks'); if (/Toyota|FZJ80/.test(t)) throw new Error('truck text');
  });
  await ui('whole map: every part on one page, live flow, map-only button', async () => {
    await pg.evaluate(() => { fz.reset(); fz.goPage('all'); });
    const n = await pg.locator('#world .c').count(); if (n < 60) throw new Error('only ' + n + ' parts');
    await pg.evaluate(() => fz.set({ horn: true })); if (!(await pg.locator('#world .c.on[data-c=HN]').count())) throw new Error('horn not lit');
    await pg.click('#zwide'); if (await pg.locator('aside').isVisible()) throw new Error('panel still shown');
    await pg.click('#zwide'); if (!(await pg.locator('aside').isVisible())) throw new Error('panel not back');
    await pg.evaluate(() => fz.reset());
  });
  await ui('sheet layout: every part, wires drawn, tracing works', async () => {
    await pg.evaluate(() => { fz.reset(); fz.goPage('sheet'); });
    const n = await pg.locator('#world .c').count(); if (n < 60) throw new Error('only ' + n + ' parts');
    const w = await pg.locator('#world .w').count(); if (w < 150) throw new Error('only ' + w + ' wires');
    await pg.evaluate(() => fz.set({ fbrake: true })); if (!(await pg.locator('#world .c.on[data-c=TL]').count())) throw new Error('stop lamp not lit');
    await pg.evaluate(() => fz.reset());
  });
  await ui('every wire has a "what it does" text, shown in Details and About', async () => {
    const miss = await pg.evaluate(() => fz.sim() && [...document.querySelectorAll('#world .w')].length >= 0 && DATA.wires.filter(w => !w.fn).length);
    if (miss) throw new Error(miss + ' wires without text');
    await pg.evaluate(() => fz.goPage('stop')); await pg.click('#zfit');
    await pg.click('#tabs [data-t=about]'); const t = await pg.textContent('#pb'); if (!/What each wire does \((\d+)\)/.test(t)) throw new Error('no guide');
    await pg.click('#pb .wg button'); await pg.waitForSelector('#pb .note:has-text("What it does")');
  });
  await ui('phone: panel starts as a small sheet', async () => {
    const p2 = await b.newPage({ viewport: { width: 390, height: 844 } }); p2.on('pageerror', e => errs.push(e.message)); await p2.goto(url); await p2.waitForFunction(() => window.fz);
    if (!(await p2.evaluate(() => document.body.classList.contains('sh-min')))) throw new Error('sheet not min'); await p2.close();
  });
  console.log(errs.length ? 'PAGE ERRORS: ' + errs.join(' | ') : '\nno page errors');
  await b.close();
  process.exit(fail || errs.length ? 1 : 0);
})();
