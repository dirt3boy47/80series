/* Page list and header text for the FZJ80 build (node tools/build.js). */
'use strict';
module.exports = {
  title: 'FZJ80 wiring explorer',
  desc: 'Interactive wiring diagram for a 1996 Toyota Land Cruiser 80 series (FZJ80, 1FZ-FE petrol, Australian right-hand drive). Pick a circuit page, pan and zoom the schematic, tap a wire to trace its whole circuit across pages, switch the key, lights, wipers, windows and locks to see live 12 V flow, and mark parts as faulty to get a ranked list of likely causes with tests. A workshop-manual style circuit explorer and fault-finding tool.',
  h1: 'FZJ80',
  sub: '1996 Land Cruiser · 1FZ-FE · manual · Australia RHD',
  straps: [['#ENG', '#BODY']],
  PAGES: [
    { id: 'power', g: 0, t: 'Power supply and ignition switch' },
    { id: 'start', g: 0, t: 'Starting' },
    { id: 'charge', g: 0, t: 'Charging' },
    { id: 'efi', g: 1, t: 'EFI power and fuel pump' },
    { id: 'ign', g: 1, t: 'Ignition and injectors' },
    { id: 'sensors', g: 1, t: 'Engine sensors and check engine' },
    { id: 'head', g: 2, t: 'Headlights' },
    { id: 'tail', g: 2, t: 'Tail, clearance and licence lights' },
    { id: 'stop', g: 2, t: 'Stop lights' },
    { id: 'turn', g: 2, t: 'Turn signals and hazard' },
    { id: 'horn', g: 2, t: 'Horns' },
    { id: 'backup', g: 2, t: 'Reversing lights' },
    { id: 'wiper', g: 3, t: 'Wipers and washers' },
    { id: 'pwin', g: 3, t: 'Power windows' },
    { id: 'lock', g: 3, t: 'Door locks' },
  ],
  GROUPS: ['Power, starting and charging', 'Engine control and fuel', 'Exterior lights and horn', 'Body'],
};
