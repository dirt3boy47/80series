/* Vehicle settings for the FZJ80 page. The build puts this file into the page
 * before the main script. Everything here is specific to this truck; the
 * engine in app.html is shared with other vehicles. */
const VEH = (() => {
  const DSW = { PAS: 'P14', RR: 'P16', RL: 'P15' };
  const running = s => s.run && s.key === 'ON';
  return {
    short: 'FZJ80',
    maker: 'Toyota',
    startPage: 'power',
    inlEx: 'EA2·6',
    refTxt(r) { if (!r) return ''; const [s, c] = String(r).split('-'); return `EWD sheet ${s}${c ? ', column ' + c : ''}`; },
    COL: { B: '#141414', BR: '#7b4a1d', G: '#1d9a3a', GR: '#8d8d8d', L: '#1f5fd8', LG: '#93d36c', O: '#ff8a18', P: '#ff70b0', R: '#e11d1d', V: '#8b3bd8', W: '#f6f6f6', Y: '#f3d313', SB: '#5ec9f2' },
    CNAME: { B: 'black', BR: 'brown', G: 'green', GR: 'grey', L: 'blue', LG: 'light green', O: 'orange', P: 'pink', R: 'red', V: 'violet', W: 'white', Y: 'yellow', SB: 'sky blue' },
    KCAT: {}, KNAME: {},
    straps: [['#ENG', '#BODY', 'Engine-to-body ground strap (model)']],
    S0: { key: 'ON', run: false, light: 'OFF', dim: 'LO', turn: 'OFF', hazard: false, horn: false, brake: false, reverse: false, fw: 'OFF', fwash: false, rw: 'OFF', rwash: false, pwWin: 'DRV', pwDir: 'OFF', pwSrc: 'M', wlock: false, door: false, keyin: false, lk: 'OFF', unlocked: false },
    running,
    /* return undefined for terms the shared engine handles */
    term(t, x, s) {
      switch (t.k) {
        case 'pw': return s.pwSrc === 'M' && t.v === s.pwWin + '_' + s.pwDir;
        case 'pwd': return s.pwSrc === 'D' && t.v === DSW[s.pwWin] + '_' + s.pwDir;
        case 'ecu': {
          const al = x.ecu, cr = x.hot.has('ECU.STA'), rn = running(s);
          switch (t.v) { case 'MREL': return x.gnd.has('ECU.E1'); case 'FC': case 'INJ': case 'IGT': return al && (cr || rn); case 'FPR': return al && cr; case 'ISC': return al; case 'W': return al && !rn; default: return false; }
        }
        case 'charge': return !running(s) && x.hot.has('ALT.IG');
        case 'retain': return !(s.key === 'OFF' && s.door);
        case 'flash': return x.phase && x.hot.has('FLSH.2') && x.gnd.has('FLSH.3');
      }
      return undefined;
    },
    termTxt(t) {
      const v = t.v, m = { ON: 'ON', START: 'START', OFF: 'OFF', TAIL: 'TAIL', HEAD: 'HEAD', HI: 'high', LO: 'low', FLASH: 'flash', INT: 'intermittent' };
      switch (t.k) {
        case 'key': return 'key at ' + v.split(',').join(' or ');
        case 'light': return 'light switch at ' + v.split(',').join(' or ');
        case 'dim': return 'dimmer at ' + v.split(',').map(x => m[x] || x).join(' or ');
        case 'fw': return 'front wiper switch at ' + v.split(',').map(x => m[x] || x).join(' or ');
        case 'rw': return 'rear wiper switch at ' + v.split(',').map(x => m[x] || x).join(' or ');
        case 'turn': return 'turn signal ' + (v === 'L' ? 'left' : 'right');
        case 'pw': return 'master switch ' + v.replace('_', ' ').toLowerCase().replace('drv', 'driver').replace('pas', 'passenger').replace('rr', 'rear right').replace('rl', 'rear left').replace(' dn', ' down');
        case 'pwd': return 'door window switch ' + v.replace('_', ' ').toLowerCase().replace(' dn', ' down');
        case 'lk': return 'lock switch: ' + v.replace('_', ' ').toLowerCase().replace('sw', 'master').replace('dkey', 'driver key').replace('pkey', 'passenger key');
        case 'ecu': return ({ MREL: 'ECU has power and ground', FC: 'ECU runs the pump (cranking or running)', FPR: 'ECU sees cranking', INJ: 'ECU fires injectors', IGT: 'ECU sends IGT', ISC: 'ECU drives the idle valve', W: 'ECU lamp check (engine not running)', FPU: 'ECU fuel pressure up command (not modelled)' })[v] || 'ECU ' + v;
        case 'charge': return 'alternator not charging';
        case 'retain': return 'not (key OFF with driver door open)';
        case 'flash': return 'flasher powered (blinks)';
      }
      return ({ brake: 'brake pedal pressed', reverse: 'reverse gear', horn: 'horn pressed', hazard: 'hazard switch on', fwash: 'front washer on', rwash: 'rear washer on', door: 'driver door open', wlock: 'window lock on', keyin: 'key in the lock', unlocked: 'driver door unlocked' })[t.k];
    },
    /* list of reasons the engine could not run, or null when it is not set to run */
    engineStatus(sim, S) {
      if (!running(S)) return null; const miss = [];
      if (!sim.on.has('F35')) miss.push('the fuel pump has no power'); if (!sim.on.has('I2')) miss.push('the igniter has no power');
      if (!sim.ecu) miss.push('the ECU has no power'); if (!sim.on.has('I3')) miss.push('the ignition coil gets no current');
      if (!['I6', 'I7', 'I8', 'I9', 'I10', 'I11'].some(c => sim.on.has(c))) miss.push('no injector is driven');
      return miss;
    },
    onSet(k, v, S) { if (k === 'key' && v !== 'ON') S.run = false; if (k === 'run' && v) S.key = 'ON'; },
    blinking: S => S.turn !== 'OFF' || S.hazard,
    CTL: [
      { k: 'key', l: 'Ignition key', o: [['OFF', 'OFF'], ['ON', 'ON'], ['START', 'START']], pg: '*' },
      { k: 'run', l: 'Engine', o: [[false, 'Stopped'], [true, 'Running']], pg: 'power start charge efi ign sensors' },
      { k: 'light', l: 'Light switch', o: [['OFF', 'OFF'], ['TAIL', 'TAIL'], ['HEAD', 'HEAD']], pg: 'head tail' },
      { k: 'dim', l: 'Dimmer', o: [['LO', 'Low'], ['HI', 'High'], ['FLASH', 'Flash']], pg: 'head' },
      { k: 'turn', l: 'Turn signal', o: [['L', 'Left'], ['OFF', 'Off'], ['R', 'Right']], pg: 'turn' },
      { k: 'fw', l: 'Front wiper', o: [['OFF', 'OFF'], ['INT', 'INT'], ['LO', 'LO'], ['HI', 'HI']], pg: 'wiper' },
      { k: 'rw', l: 'Rear wiper', o: [['OFF', 'OFF'], ['INT', 'INT'], ['ON', 'ON']], pg: 'wiper' },
      { k: 'pwWin', l: 'Window', o: [['DRV', 'Driver'], ['PAS', 'Passenger'], ['RR', 'Rear R'], ['RL', 'Rear L']], pg: 'pwin' },
      { k: 'pwSrc', l: 'Switch used', o: [['M', 'Master switch'], ['D', 'Door switch']], pg: 'pwin' },
      { k: 'pwDir', l: 'Window switch', o: [['UP', 'Up'], ['OFF', 'Released'], ['DN', 'Down']], pg: 'pwin' },
      { k: 'lk', l: 'Door lock switches', o: [['OFF', 'Released'], ['SW_LOCK', 'Master lock'], ['SW_UNLOCK', 'Master unlock'], ['DKEY_LOCK', 'Driver key lock'], ['DKEY_UNLOCK', 'Driver key unlock'], ['PKEY_LOCK', 'Pass. key lock'], ['PKEY_UNLOCK', 'Pass. key unlock']], pg: 'lock' }],
    TOG: [['hazard', 'Hazard switch', 'turn'], ['horn', 'Horn button', 'horn'], ['brake', 'Brake pedal', 'stop sensors'], ['reverse', 'Reverse gear', 'backup'], ['fwash', 'Front washer', 'wiper'], ['rwash', 'Rear washer', 'wiper'], ['wlock', 'Window lock', 'pwin'], ['door', 'Driver door open', 'head lock'], ['keyin', 'Key in lock', 'lock'], ['unlocked', 'Driver door unlocked', 'lock']],
    PRE: [{}, { key: 'START' }, { run: true }, { light: 'TAIL' }, { light: 'HEAD' }, { light: 'HEAD', dim: 'HI' }, { dim: 'FLASH' }, { turn: 'L' }, { turn: 'R' }, { hazard: true }, { horn: true }, { brake: true }, { reverse: true }, { fw: 'LO' }, { fw: 'HI' }, { fw: 'INT' }, { fwash: true }, { rw: 'ON' }, { rw: 'INT' }, { rwash: true },
      { lk: 'SW_LOCK' }, { lk: 'SW_UNLOCK' }, { lk: 'DKEY_LOCK' }, { lk: 'DKEY_UNLOCK' }, { lk: 'PKEY_LOCK' }, { lk: 'PKEY_UNLOCK' }, { door: true, key: 'OFF' }, { keyin: true },
      ...['DRV', 'PAS', 'RR', 'RL'].flatMap(w => ['UP', 'DN'].flatMap(d => [{ pwWin: w, pwDir: d, pwSrc: 'M' }, ...(w === 'DRV' ? [] : [{ pwWin: w, pwDir: d, pwSrc: 'D' }])]))],
    stLabels: { key: 'key', run: 'engine', light: 'light switch', dim: 'dimmer', turn: 'turn signal', fw: 'front wiper', rw: 'rear wiper', pwWin: 'window', pwDir: 'window switch', pwSrc: 'switch', lk: 'lock switch' },
    stLead: st => 'key ' + st.key,
    examples: [
      { k: 'pump', l: 'Fuel pump dead', marks: { F35: { st: 'bad', sym: 'dead' } } },
      { k: 'tail', l: 'Both tail lights dead', marks: { R17: { st: 'bad', sym: 'dead' }, R18: { st: 'bad', sym: 'dead' }, F1: { st: 'ok' } } },
      { k: 'pw', l: 'Passenger window dead', marks: { P11: { st: 'bad', sym: 'dead' }, P10: { st: 'ok' } } }],
    testText: {
      ecu: 'Check the ECU +B and BATT supplies (12 V with key ON) and its E1, E01 and E02 grounds (under 0.1 V drop) first. An ECU fault is rare compared with its power, grounds and inputs.',
      'ST:30-M': 'With the key in START, measure terminal 50 (over about 10 V) and the motor lead. If 50 and 30 have voltage and the motor lead has none, the solenoid contacts are worn.',
    },
    about: `<p>Built for one truck: a 1996 FZJ80 Land Cruiser station wagon with the 1FZ-FE petrol engine, manual gearbox, right-hand drive, Australian market, power windows and swing-out back doors.</p>
<p>Source: Toyota Land Cruiser Electrical Wiring Diagram supplement, August 1996, overall wiring diagram section. Part codes, connector codes, pin numbers, wire colours, fuses and ground points were transcribed from it. Each item shows its sheet and column. That book covers general-export markets, not the USA.</p>
<p>The layout is generated by a graph layout program. It is not a copy of the Toyota drawings, and the notes are my own words. Use the factory manual for repairs.</p>`,
    assumptions: ['Ignition switch contacts follow the usual Toyota table (IG1 and IG2 at ON and START, ST1 at START).', 'Modules (ECU, light retainer relay, door lock relay, rear wiper relay, igniter, flasher) are modelled by what they switch, not by their insides.', 'The battery negative cable and the engine-to-body strap are added; these sheets do not draw them.', 'The flasher blinks; the engine "running" switch assumes the engine can run and warns if it could not.', 'Sensor signals (knock, crank angle, air flow) are shown but not simulated.'],
    checksIntro: 'The book is unclear or has a variant here.',
    checksHead: 'Points to check on your truck',
    notIncluded: 'Instrument cluster detail, panel illumination, air conditioning, sub fuel tank, cruise control, ABS, radio, accessory socket, mirrors and seat heaters.',
  };
})();
