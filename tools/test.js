#!/usr/bin/env node
/* Headless checks of the built page: live simulation and diagnosis.
 * Needs Playwright with Chromium. Usage: node tools/test.js */
'use strict';
const path = require('path');
const { chromium } = require('playwright');
const url = 'file://' + path.join(__dirname, '..', 'index.html');
const T = [
  /* [name, state, parts that must run, parts that must not run] */
  ['key OFF: nothing runs', { key: 'OFF' }, [], ['F35', 'ST', 'H5', 'CL']],
  ['key ON: charge lamp and check engine lamp', { key: 'ON' }, ['CL', 'CEL'], ['F35', 'ST']],
  ['cranking: starter, pump, igniter', { key: 'START' }, ['ST', 'F35', 'I2'], []],
  ['running: pump, injectors, no charge lamp', { key: 'ON', run: true }, ['F35', 'I6', 'I11', 'I2', 'I3'], ['CL', 'CEL', 'ST']],
  ['tail lights', { light: 'TAIL' }, ['F1', 'F2', 'R17', 'R18', 'L2'], ['H5', 'H6']],
  ['low beam', { light: 'HEAD', dim: 'LO' }, ['H5', 'H6', 'R17'], ['H7', 'H8', 'HBI']],
  ['high beam', { light: 'HEAD', dim: 'HI' }, ['H5', 'H6', 'H7', 'H8', 'HBI'], []],
  ['flash with lights off', { light: 'OFF', dim: 'FLASH' }, ['H5', 'H7', 'HBI'], ['F1']],
  ['light retainer: key OFF, door open cuts lights', { key: 'OFF', door: true, light: 'HEAD' }, [], ['H5', 'F1']],
  ['key OFF, door shut: lights stay', { key: 'OFF', door: false, light: 'HEAD' }, ['H5', 'F1'], []],
  ['left turn', { turn: 'L' }, ['F3', 'F5', 'R17', 'TI'], ['F4', 'F6', 'R18']],
  ['right turn', { turn: 'R' }, ['F4', 'F6', 'R18', 'TI'], ['F3', 'F5', 'R17']],
  ['hazard, key OFF', { key: 'OFF', hazard: true }, ['F3', 'F4', 'F5', 'F6', 'R17', 'R18'], []],
  ['horn', { horn: true }, ['H9', 'H10'], []],
  ['brake', { brake: true }, ['R17', 'R18', 'H17'], []],
  ['reverse', { reverse: true }, ['R17', 'R18'], []],
  ['front wiper low', { fw: 'LO' }, ['F8'], ['W13']],
  ['front washer: pump only', { fwash: true }, ['W13'], ['W12']],
  ['rear wiper on', { rw: 'ON' }, ['R36', 'R37'], []],
  ['rear washer: pump and change valve', { rwash: true }, ['W12', 'W13'], []],
  ['driver window up', { pwWin: 'DRV', pwDir: 'UP', pwSrc: 'M' }, ['P10'], ['P11']],
  ['passenger window from master', { pwWin: 'PAS', pwDir: 'DN', pwSrc: 'M' }, ['P11'], ['P10']],
  ['passenger window from door', { pwWin: 'PAS', pwDir: 'UP', pwSrc: 'D' }, ['P11'], []],
  ['window lock blocks passenger master', { pwWin: 'PAS', pwDir: 'UP', pwSrc: 'M', wlock: true }, [], ['P11']],
  ['rear left from door', { pwWin: 'RL', pwDir: 'UP', pwSrc: 'D' }, ['P12'], ['P13']],
  ['windows dead with key OFF', { key: 'OFF', pwWin: 'DRV', pwDir: 'UP' }, [], ['P10']],
  ['master lock', { lk: 'SW_LOCK' }, ['D15', 'D16', 'D17', 'D18', 'B12'], []],
  ['passenger key unlock', { lk: 'PKEY_UNLOCK' }, ['D15', 'D16'], []],
  ['locks at rest', { lk: 'OFF' }, [], ['D15', 'D16']],
];
(async () => {
  const b = await chromium.launch();
  const pg = await b.newPage();
  const errs = [];
  pg.on('pageerror', e => errs.push(e.message));
  await pg.goto(url);
  await pg.waitForFunction(() => window.fz);
  let fail = 0;
  for (const [name, st, yes, no] of T) {
    const r = await pg.evaluate(([st]) => { fz.reset(); fz.phase(true); fz.set(st); return { on: fz.on(), short: fz.short() }; }, [st]);
    const miss = yes.filter(x => !r.on.includes(x)), extra = no.filter(x => r.on.includes(x));
    const ok = !miss.length && !extra.length && !r.short.length;
    if (!ok) fail++;
    console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${miss.length ? '  missing: ' + miss : ''}${extra.length ? '  unexpected: ' + extra : ''}${r.short.length ? '  SHORT: ' + r.short.slice(0, 5) : ''}`);
  }
  const D = [
    ['fuel pump dead', { F35: { st: 'bad', sym: 'dead' } }],
    ['both tail lights dead, front clearance works', { R17: { st: 'bad', sym: 'dead' }, R18: { st: 'bad', sym: 'dead' }, F1: { st: 'ok' } }],
    ['starter dead', { ST: { st: 'bad', sym: 'dead' } }],
    ['low beams dead (both)', { H5: { st: 'bad', sym: 'dead' }, H6: { st: 'bad', sym: 'dead' } }],
    ['passenger window dead, driver works', { P11: { st: 'bad', sym: 'dead' }, P10: { st: 'ok' } }],
    ['horn blows its fuse', { H9: { st: 'bad', sym: 'blows' } }],
  ];
  for (const [name, m] of D) {
    const r = await pg.evaluate(m => { fz.reset(); return fz.mark(m); }, m);
    console.log(`\nDIAG  ${name}`);
    r.slice(0, 5).forEach((c, i) => console.log(`  ${i + 1}. ${c.label}  ${c.pct}%`));
  }
  /* UI smoke tests */
  const check = (name, ok) => { if (!ok) fail++; console.log(`${ok ? 'PASS' : 'FAIL'}  UI: ${name}`); };
  console.log('');
  await pg.setViewportSize({ width: 1400, height: 900 });
  await pg.evaluate(() => { fz.reset(); fz.goPage('power'); });
  await pg.fill('#q', 'EA2');
  await pg.click('#qres button');
  await pg.waitForTimeout(200);
  check('search a connector opens its pin', (await pg.textContent('#pb h3')).includes('EA2'));
  await pg.fill('#q', 'fuel pump');
  await pg.click('#qres button');
  await pg.waitForTimeout(200);
  check('search a part goes to its page', (await pg.evaluate(() => location.hash)) === '#efi' && (await pg.textContent('#pb h3')).includes('F35'));
  await pg.click('#pb [data-mark="F35|bad"]');
  await pg.click('#tabs [data-t=diag]');
  check('mark faulty gives a ranked list', (await pg.$$('.cand')).length >= 5 && (await pg.$$('.bdg')).length > 0);
  const before = await pg.evaluate(() => location.hash);
  await pg.click('#zfit');
  await (await pg.$('.st')).click();
  await pg.waitForTimeout(200);
  check('off-page stub opens another page', (await pg.evaluate(() => location.hash)) !== before);
  await pg.evaluate(() => fz.goPage('horn'));
  const bb = await (await pg.$('.w .wh')).boundingBox();
  await pg.click('#tabs [data-t=info]');
  await pg.mouse.click(bb.x + bb.width / 2, bb.y + bb.height / 2);
  await pg.waitForTimeout(200);
  check('tap a wire selects its circuit', (await pg.$$('.w.sel')).length > 0 && (await pg.textContent('#pb')).includes('Everything on this circuit'));
  await pg.evaluate(() => fz.goPage('efi'));
  await pg.click('#tabs [data-t=live]');
  await pg.fill('#q', 'fuel pump');
  await pg.click('#qres button');
  await pg.click('#pb [data-test]');
  for (let i = 0; i < 3; i++) await (await pg.$$('.step:not(.gw) button.y'))[i].click();
  await (await pg.$$('.step:not(.gw) button.n'))[3].click();
  check('test tab: readings point to the open section', ((await pg.textContent('.verdict')) || '').includes('between V3 and V4') && (await pg.$$('.pb')).length > 5);
  let all = true;
  for (const p of ['power', 'start', 'charge', 'efi', 'ign', 'sensors', 'head', 'tail', 'stop', 'turn', 'horn', 'backup', 'wiper', 'pwin', 'lock']) {
    await pg.evaluate(id => fz.goPage(id), p);
    if (!(await pg.$$('#comps .c')).length) all = false;
  }
  check('all 15 pages render', all);
  const ph = await b.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  ph.on('pageerror', e => errs.push(e.message));
  await ph.goto(url + '#head');
  await ph.waitForFunction(() => window.fz);
  check('phone: panel starts as a small sheet', await ph.evaluate(() => document.querySelector('aside').classList.contains('min')));
  await ph.tap('#menu');
  await ph.waitForTimeout(300);
  await ph.tap('nav button[data-pg=horn]');
  await ph.waitForTimeout(200);
  check('phone: menu changes page', (await ph.evaluate(() => location.hash)) === '#horn');
  console.log(errs.length ? '\npage errors: ' + errs.join(' | ') : '\nno page errors');
  await b.close();
  process.exit(fail || errs.length ? 1 : 0);
})();
