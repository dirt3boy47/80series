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
    { id: 'power', g: 0, t: 'Battery, main fuse, ignition switch and fuses' },
    { id: 'start', g: 0, t: 'Starting, clutch, neutral and side stand' },
    { id: 'ign', g: 0, t: 'Ignition (CDI)' },
    { id: 'charge', g: 0, t: 'Charging' },
    { id: 'head', g: 1, t: 'Headlight and high beam' },
    { id: 'tail', g: 1, t: 'Tail, position and meter lights' },
    { id: 'stop', g: 1, t: 'Brake light' },
    { id: 'turn', g: 1, t: 'Turn signals' },
    { id: 'horn', g: 1, t: 'Horn' },
    { id: 'meter', g: 2, t: 'Meter: indicators and tachometer' },
  ],
  GROUPS: ['Power, starting, ignition and charging', 'Lights and horn', 'Instruments'],
};
