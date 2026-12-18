/* Page list and header text for the NX650 build (node tools/build.js nx650). */
'use strict';
module.exports = {
  title: 'NX650 Dominator wiring explorer',
  desc: 'Interactive wiring diagram for a 1988 Honda NX650 Dominator (RD02), Australian model (type 7200, U). Pan and zoom each circuit, tap a wire to trace it, set the key, kill switch, starter button, side stand, gear and lights to see live 12 V flow, mark parts faulty to get a ranked list of causes, and get meter test steps for voltage, voltage drop and resistance.',
  h1: 'NX650',
  sub: '1988 Dominator RD02 · Australia (U)',
  straps: [['#ENG', '#FRAME']],
  stubs: 'home',
  PAGES: [
    { id: 'all', g: 0, t: 'Whole bike: every circuit', all: true },
    { id: 'power', g: 1, t: 'Battery, main fuse, ignition switch and fuses' },
    { id: 'start', g: 1, t: 'Starting, clutch, neutral and side stand' },
    { id: 'ign', g: 1, t: 'Ignition (CDI)' },
    { id: 'charge', g: 1, t: 'Charging' },
    { id: 'head', g: 2, t: 'Headlight and high beam' },
    { id: 'tail', g: 2, t: 'Tail, position and meter lights' },
    { id: 'stop', g: 2, t: 'Brake light' },
    { id: 'turn', g: 2, t: 'Turn signals' },
    { id: 'horn', g: 2, t: 'Horn' },
    { id: 'meter', g: 3, t: 'Meter: indicators and tachometer' },
  ],
  GROUPS: ['Whole map', 'Power, starting, ignition and charging', 'Lights and horn', 'Instruments'],
};
