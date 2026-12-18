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
    { id: 'sheet', g: 0, t: 'Whole bike, laid out like the Honda sheet', all: true, pos: true },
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
  /* Approximate area of each part on the Honda 0030Z-MAN sheet, on a 1200 x 865 grid
     (left to right, top to bottom). Only the placement is used; the wires are routed by
     the layout program, not copied. Splices go to the middle of what they join. */
  POS: {
    FRW: [175, 45], TACHO: [120, 88], ML1: [175, 112], ML2: [175, 135], ML3: [175, 158], ML4: [175, 180],
    SSI: [175, 200], NI: [175, 220], HBI: [175, 240], TI: [175, 262], MD: [320, 285],
    SKS: [380, 110], FSS: [440, 105], IGN: [590, 75], WR: [665, 170], X_CH: [720, 120],
    RR: [820, 85], SM: [885, 100], SMS: [935, 95], MF: [985, 85], BAT: [1050, 85],
    RRW: [1140, 200], HL: [90, 360], POS: [85, 450], FLW: [95, 530], TL: [1150, 340],
    JRG: [1015, 400], RLW: [1140, 465], LHS: [100, 690], CS: [320, 650], HN: [365, 655],
    FB: [520, 600], F1: [490, 640], F2: [512, 640], F3: [534, 640], F4: [556, 640],
    DIO: [630, 410], SSS: [650, 575], IC: [600, 640], GF: [600, 720], CDI: [715, 670],
    PG: [775, 665], NS: [830, 600], ACG: [875, 665], RSS: [935, 645],
  },
  GROUPS: ['Whole map', 'Power, starting, ignition and charging', 'Lights and horn', 'Instruments'],
};
