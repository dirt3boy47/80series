/* Vehicle settings for the NX650 page. The build puts this file into the page
 * before the shared engine script (src/app.html). */
const VEH = (() => {
  const running = s => s.run && s.key === 'ON' && s.kill === 'RUN';
  return {
    short: 'NX650',
    maker: 'Honda',
    unit: 'bike',
    startPage: 'start',
    inlEx: 'RH9P·3',
    refTxt(r) { return r ? `Diagram zone ${r} (rows A to C top to bottom, columns 1 to 5 left to right)` : ''; },
    /* Honda colour codes */
    COL: { Bl: '#141414', Y: '#f3d313', Bu: '#1f5fd8', G: '#1d9a3a', R: '#e11d1d', W: '#f6f6f6', Br: '#7b4a1d', O: '#ff8a18', Lb: '#5ec9f2', Lg: '#93d36c', P: '#ff70b0', Gr: '#8d8d8d' },
    CNAME: { Bl: 'black', Y: 'yellow', Bu: 'blue', G: 'green', R: 'red', W: 'white', Br: 'brown', O: 'orange', Lb: 'sky blue', Lg: 'light green', P: 'pink', Gr: 'grey' },
    KCAT: {}, KNAME: { alt: 'alternator (ACG)', module: 'electronic unit' },
    CONN: {
      RH9P: '9-pin connector, right handlebar switch harness', LH9P: '9-pin connector, left handlebar switch harness', LH2P: '2-pin connector, left handlebar switch (turn signals)',
      MT9P: '9-pin connector at the meter', FB6P: '6-pin connector at the fuse box', IG2P: '2-pin connector, ignition switch', RR2P: '2-pin connector, regulator/rectifier output',
      ACG3P: '3-pin connector, alternator', PG2P: '2-pin connector, pulse generator', SS3P: '3-pin connector, side stand switch', RS2P: '2-pin connector, rear brake light switch',
      TL3P: '3-pin connector, tail and stop light', PS2P: '2-pin connector, position lamp', BRB: 'single bullet, R/Bl wire to the fuse box', BNS: 'bullet at the neutral switch',
      BBY: 'single bullet, Bl/Y wire to the tachometer', BFL: 'bullets, left front winker', BFR: 'bullets, right front winker', BRL: 'bullet, left rear winker', BRR: 'bullet, right rear winker',
    },
    straps: [['#ENG', '#FRAME', 'Engine to frame ground (engine mounts; model)']],
    S0: { key: 'ON', kill: 'RUN', run: false, start: false, neutral: true, stand: false, clutch: false, dim: 'LO', turn: 'OFF', horn: false, fbrake: false, rbrake: false },
    running,
    term(t, x, s) {
      switch (t.k) {
        case 'flash': return x.phase && x.hot.has('WR.B') && x.gnd.has('WR.E');
        case 'cdi': return x.gnd.has('CDI.GW') && (running(s) || x.hot.has('SM.M'));
      }
      return undefined;
    },
    termTxt(t) {
      const v = t.v;
      switch (t.k) {
        case 'key': return 'key at ' + v.split(',').join(' or ');
        case 'kill': return 'engine stop switch at ' + v;
        case 'dim': return 'dimmer at ' + v.split(',').map(x => ({ LO: 'low', N: 'the middle (both)', HI: 'high' })[x] || x).join(' or ');
        case 'turn': return 'turn signal ' + (v === 'L' ? 'left' : 'right');
        case 'flash': return 'winker relay has power and ground (blinks)';
        case 'cdi': return 'the CDI enable wire (G/W) is grounded and the engine turns (cranking or running)';
      }
      return ({ start: 'starter button pressed', clutch: 'clutch lever pulled in', neutral: 'gearbox in neutral', stand: 'side stand down', horn: 'horn button pressed', fbrake: 'front brake lever pulled', rbrake: 'rear brake pedal pressed', run: 'engine running' })[t.k];
    },
    engineStatus(sim, S) {
      if (!running(S)) return null; const miss = [];
      if (!sim.on.has('CDI')) miss.push('the CDI unit has no power or ground (check fuse 1, the ignition switch and the engine stop switch)');
      else if (!sim.gnd.has('CDI.GW')) miss.push('the CDI is not enabled: the side stand is down with the bike in gear, so the G/W wire is not grounded');
      if (!sim.on.has('IC')) miss.push('the ignition coil gets no current');
      return miss;
    },
    onSet(k, v, S) {
      if ((k === 'key' && v !== 'ON') || (k === 'kill' && v !== 'RUN')) S.run = false;
      if (k === 'run' && v) { S.key = 'ON'; S.kill = 'RUN'; S.start = false; }
    },
    blinking: S => S.turn !== 'OFF',
    CTL: [
      { k: 'key', l: 'Ignition key', o: [['OFF', 'OFF'], ['ON', 'ON'], ['LOCK', 'LOCK']], pg: '*' },
      { k: 'kill', l: 'Engine stop switch', o: [['OFF', 'OFF'], ['RUN', 'RUN']], pg: 'power start ign' },
      { k: 'run', l: 'Engine', o: [[false, 'Stopped'], [true, 'Running']], pg: 'start ign charge meter' },
      { k: 'neutral', l: 'Gearbox', o: [[true, 'Neutral'], [false, 'In gear']], pg: 'start ign meter' },
      { k: 'stand', l: 'Side stand', o: [[false, 'Up'], [true, 'Down']], pg: 'start ign meter' },
      { k: 'dim', l: 'Dimmer', o: [['LO', 'Low'], ['N', 'Middle'], ['HI', 'High']], pg: 'head' },
      { k: 'turn', l: 'Turn signal', o: [['L', 'Left'], ['OFF', 'Off'], ['R', 'Right']], pg: 'turn' }],
    TOG: [['start', 'Starter button', 'start ign head'], ['clutch', 'Clutch lever pulled', 'start ign'], ['horn', 'Horn button', 'horn'], ['fbrake', 'Front brake lever', 'stop'], ['rbrake', 'Rear brake pedal', 'stop']],
    PRE: [{}, { start: true }, { start: true, neutral: false, clutch: true }, { run: true }, { run: true, neutral: false }, { dim: 'HI' }, { dim: 'N' }, { turn: 'L' }, { turn: 'R' }, { horn: true }, { fbrake: true }, { rbrake: true }, { stand: true }, { neutral: false, clutch: true }],
    stLabels: { key: 'key', kill: 'engine stop switch', dim: 'dimmer', turn: 'turn signal' },
    boolTxt: { neutral: ['in gear', 'neutral'], stand: ['side stand up', 'side stand down'], run: ['engine stopped', 'engine running'], start: ['starter released', 'starter button pressed'], clutch: ['clutch out', 'clutch lever pulled'], horn: ['', 'horn pressed'], fbrake: ['', 'front brake on'], rbrake: ['', 'rear brake on'] },
    stLead: st => 'key ' + st.key,
    examples: [
      { k: 'start', l: 'Starter does not turn', marks: { SM: { st: 'bad', sym: 'dead' } } },
      { k: 'spark', l: 'No spark', marks: { IC: { st: 'bad', sym: 'dead' } } },
      { k: 'tail', l: 'Tail light and meter lights dead, horn works', marks: { TL: { st: 'bad', sym: 'dead' }, ML1: { st: 'bad', sym: 'dead' }, HN: { st: 'ok' } } },
      { k: 'turnL', l: 'Left winkers dead, right work', marks: { FLW: { st: 'bad', sym: 'dead' }, RLW: { st: 'bad', sym: 'dead' }, FRW: { st: 'ok' } } }],
    testText: {
      'SMS:B-M': 'With the starter button pressed (neutral, or clutch in with the stand up): measure the battery cable terminal and the motor cable terminal of the relay. Both should read close to battery voltage. If the relay clicks and the motor side stays at 0 V, the relay contacts are worn. If it does not click, test the coil side (Y/R and G/R).',
    },
    about: `<p>Built for one bike: a 1988 Honda NX650 Dominator (RD02), Australian model. The Honda drawing calls it type 7200 (U); the U code is Australia. The drawing also shows the UK (6700) and other European (7100) versions; their parts are left out.</p>
<p>Source: Honda wiring diagram 0030Z-MAN, from a copy supplied by the owner. Wire colours, switch tables, fuses and connectors were transcribed from it. Each item shows the zone of the drawing where you will find it. The drawing has no pin numbers, so connector pins are numbered here in the order the drawing lists the wires.</p>
<p>The layout is generated by a graph layout program. It is not a copy of the Honda drawing, and the notes are my own words. The page "laid out like the Honda sheet" puts each part in the same area as on the drawing, so you can find it on your copy; its wire routes are generated, not copied. Use the Honda service manual for repairs and specifications.</p>`,
    assumptions: [
      'Switch contacts follow the switch tables printed on the drawing (ignition, engine stop, starter, dimmer, winker, horn).',
      'The side stand switch grounds G/W with the stand up and Y/Bl with the stand down. The drawing does not label the positions.',
      'The CDI is modelled by what it does: with power, ground and its G/W enable wire grounded, it fires the coil while the engine turns. The pulse generator signal and the spark plug are not simulated.',
      'Charging is not simulated. The alternator and regulator/rectifier are shown with their wires so you can trace and test them.',
      'The winker relay blinks. The single turn indicator lamp lights through the winker bulbs on the other side, as on the real bike.',
      'Where the drawing joins many green ground wires, this model uses a few splices; their real places in the harness are not shown.',
      'The battery negative cable to the frame is drawn. The engine-to-frame ground through the mounts is added.'],
    checksIntro: 'The drawing is unclear, or the part may differ on your bike.',
    checksHead: 'Points to check on your bike',
    notIncluded: 'Spark plug and high-tension lead, UK and European parts (light switch, passing switch, carburettor heater, 6700 fuse box), alternator and regulator internals, bulb part numbers.',
  };
})();
