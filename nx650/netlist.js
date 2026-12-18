/*
 * Honda NX650 Dominator (RD02), 1988, Australian model (type 7200, code U).
 * Netlist of wiring facts (parts, wires, colours, connectors, fuses) read
 * from the Honda wiring diagram 0030Z-MAN (6700 E/UK, 7200 U, 7100 others).
 * Only the 7200 (U) parts are used; UK and STD-only parts are left out.
 *
 * ref = zone on that one-sheet drawing: row A/B/C top to bottom, column
 * 1 to 5 left to right (each about one fifth of the width).
 * Inline connector pins are numbered in the order the drawing lists the
 * wires, top to bottom. Honda does not number them on this drawing.
 * check: text = the drawing is unclear or the part may differ on a bike.
 * The layout in the page is generated; it is not a copy of the drawing.
 */
'use strict';
const comps = {}, wires = [];
const parsePins = s => {
  const o = {};
  for (const t of (s || '').trim().split(/\s+/).filter(Boolean)) {
    const [k, v] = t.split(':');
    o[k] = (v || k).replace(/_/g, ' ');
  }
  return o;
};
function C(id, kind, name, o = {}) {
  if (comps[id]) throw new Error('dup comp ' + id);
  comps[id] = Object.assign({ id, kind, name, links: [] }, o, { pins: parsePins(o.pins) });
  return comps[id];
}
function W(a, b, col, ref, o = {}) { wires.push(Object.assign({ a, b, col, ref }, o)); }
const SP = (id, pg, ref, o = {}) => C(id, 'sp', 'Splice', Object.assign({ pg, ref }, o));

/* ============================================================
 * POWER: battery, main fuse, ignition switch, fuse box
 * ============================================================ */
C('BAT', 'bat', 'Battery 12 V 8 Ah', { pins: 'P:+ N:−', pg: ['power', 'start', 'charge'], ref: 'A5', bond: 'FRAME', bondPin: 'N', loc: 'under the seat',
  note: 'The negative cable goes to a frame ground bolt; the drawing shows it.' });
C('SMS', 'relay', 'Starter relay (start magnetic switch)', {
  pins: 'B:battery_cable M:motor_cable YR:coil_+_(Y/R) GR:coil_−_(G/R)', pg: ['start', 'power'], ref: 'A4', loc: 'near the battery',
  links: [['B', 'M', 's', 'self'], ['YR', 'GR', 'k']],
  note: 'The main fuse sits in the same housing. The coil is grounded through the clutch switch and side stand switch, or through the diode and the neutral switch.' });
C('MF', 'fuse', 'Main fuse 20 A (in the starter relay)', { pins: 'B:battery_side R:to_R_wire RW:to_R/W_wire', pg: ['power', 'charge'], ref: 'A4', tag: 'MAIN 20A',
  links: [['B', 'R', 'c'], ['B', 'RW', 'c']],
  check: 'The drawing shows the R and R/W wires both on the fused side, but it is small. On some Honda models the charge wire joins before the fuse. Check with a meter: with the main fuse out, the R/W wire should lose voltage if this model is right.' });
C('IGN', 'sw', 'Ignition switch (combination switch)', { pins: 'BAT1:in_(R) BAT2:out_(R/Bl)', pg: ['power'], ref: 'A3', tag: 'IGN SW',
  links: [['BAT1', 'BAT2', 's', 'key:ON']], note: 'Positions ON, OFF and LOCK. Only ON connects BAT1 to BAT2.' });
C('FB', 'bus', 'Fuse box bus', { pins: 'IN', pg: ['power'], ref: 'C3' });
C('F1', 'fuse', 'Fuse 1, ignition and start, 10 A', { pins: '1 2', pg: ['power', 'ign'], ref: 'C3', tag: 'FUSE 1 10A', links: [['1', '2', 'c']] });
C('F2', 'fuse', 'Fuse 2, headlight and starter button, 10 A', { pins: '1 2', pg: ['power', 'head', 'start'], ref: 'C3', tag: 'FUSE 2 10A', links: [['1', '2', 'c']],
  note: 'The book label is "H/LIGHT, PASSING". On the U model this fuse feeds the starter button, which feeds the headlight when the button is released.' });
C('F3', 'fuse', 'Fuse 3, carburettor heater, 10 A', { pins: '1 2', pg: ['power'], ref: 'C3', tag: 'FUSE 3 10A', links: [['1', '2', 'c']],
  check: 'The carburettor heater is a UK (6700) part. On the U bike this fuse may be empty and the Br/Bl wire may end at an unused connector.' });
C('F4', 'fuse', 'Fuse 4, tail, stop, turn, meter, horn, 15 A', { pins: '1 2', pg: ['power'], ref: 'C3', tag: 'FUSE 4 15A', links: [['1', '2', 'c']] });
C('X_CH', 'stub', 'Carburettor heater lead (UK model only)', { pins: '1', pg: ['power'], ref: 'A3', tag: 'to carb heater' });

W('BAT.P', 'SMS.B', 'CABLE', 'A5');
W('SMS.B', 'MF.B', 'BUS', 'A4', { note: 'Inside the starter relay housing.' });
W('MF.R', 'IG2P.2', 'R', 'A4');
W('IG2P.2', 'IGN.BAT1', 'R', 'A3');
W('IGN.BAT2', 'IG2P.1', 'R/Bl', 'A3');
W('IG2P.1', 'BRB.1', 'R/Bl', 'B3');
W('BRB.1', 'FB.IN', 'R/Bl', 'C3');
for (const f of ['F1', 'F2', 'F3', 'F4']) W('FB.IN', f + '.1', 'BUS', 'C3');
W('F1.2', 'FB6P.1', 'Bl/R', 'C3');
W('F2.2', 'FB6P.2', 'W/G', 'C3');
W('F3.2', 'FB6P.3', 'Br/Bl', 'C3');
W('F4.2', 'FB6P.4', 'Bl', 'C3');
W('FB6P.3', 'X_CH.1', 'Br/Bl', 'A3');

/* ============================================================
 * CHARGING
 * ============================================================ */
C('ACG', 'alt', 'Alternator (ACG), three-phase', { pins: 'Y1 Y2 Y3', pg: ['charge'], ref: 'C4', loc: 'left engine cover',
  links: [['Y1', 'Y2', 'sense'], ['Y2', 'Y3', 'sense']], note: 'Three yellow wires, one for each phase. It makes AC only while the engine runs.' });
C('RR', 'module', 'Regulator/rectifier', { pins: 'Y1 Y2 Y3 RW:+_out_(R/W) G:ground', pg: ['charge'], ref: 'A4', tag: 'REG/RECT',
  links: [['Y1', 'RW', 'sense'], ['G', 'RW', 'sense']], note: 'Turns the alternator AC into DC and limits the voltage. Charging is not simulated in this model.' });
for (const k of [1, 2, 3]) { W('ACG.Y' + k, 'ACG3P.' + k, 'Y', 'C4'); W('ACG3P.' + k, 'RR.Y' + k, 'Y', 'A4'); }
W('MF.RW', 'RR2P.1', 'R/W', 'A4');
W('RR2P.1', 'RR.RW', 'R/W', 'A4');
W('RR.G', 'RR2P.2', 'G', 'A4');
W('RR2P.2', 'sp_g', 'G', 'B4');

/* ============================================================
 * STARTING
 * ============================================================ */
C('SKS', 'sw', 'Right handlebar switch: engine stop and starter', {
  pins: 'BAT3:kill_in_(Bl/R) IG:kill_out_(Bl/W) BAT4:start_in_(W/G) ST:start_out_(Y/R) HL:headlight_out_(Bu/W)', pg: ['start', 'ign', 'head'], ref: 'A2', tag: 'R/H SW',
  links: [['BAT3', 'IG', 's', 'kill:RUN'], ['BAT4', 'ST', 's', 'start'], ['BAT4', 'HL', 's', '!start']],
  note: 'The U type (7200) box. Engine stop switch: RUN joins BAT3 and IG. Starter button: released joins BAT4 to HL (headlight on); pressed joins BAT4 to ST and the headlight goes off while you crank.' });
C('FSS', 'sw', 'Front brake light switch', { pins: 'Bl:in GY:out_(G/Y)', pg: ['stop'], ref: 'A2', tag: 'FR STOP SW', links: [['Bl', 'GY', 's', 'fbrake']] });
C('SM', 'starter', 'Starter motor', { pins: 'M:cable E:case', pg: ['start'], ref: 'A4', bond: 'ENG', links: [['M', 'E', 'L']] });
C('CS', 'sw', 'Clutch switch', { pins: 'GR:G/R GW:G/W', pg: ['start'], ref: 'C2', tag: 'CLUTCH SW', links: [['GR', 'GW', 's', 'clutch']],
  note: 'Closed with the clutch lever pulled in. It is in the left handlebar switch harness.' });
C('DIO', 'diode', 'Diode unit (start and side stand logic)', { pins: 'GR:anode_(G/R) GW:anode_(G/W) K:cathode_(Lg/R)', pg: ['start', 'ign'], ref: 'B3', tag: 'DIODE',
  links: [['GR', 'K', 'd'], ['GW', 'K', 'd']],
  note: 'Two diodes with a common cathode on the Lg/R wire. In neutral they ground the starter relay coil and the CDI enable wire, so the bike starts and runs with the side stand down. They also stop the neutral lamp lighting through those wires.' });
C('NS', 'sw', 'Neutral switch', { pins: 'LgR:Lg/R E:case', pg: ['start', 'meter'], ref: 'C4', tag: 'NEUTRAL SW', bond: 'ENG', links: [['LgR', 'E', 's', 'neutral']],
  note: 'Grounds the Lg/R wire through the engine case when the gearbox is in neutral.' });
C('SSS', 'sw', 'Side stand switch', { pins: 'G:ground GW:G/W YBl:Y/Bl', pg: ['start', 'ign', 'meter'], ref: 'B3', tag: 'SIDE STAND SW',
  links: [['GW', 'G', 's', '!stand'], ['YBl', 'G', 's', 'stand']],
  note: 'Stand up: G/W is grounded (start and run allowed in gear). Stand down: Y/Bl is grounded (side stand lamp on).',
  check: 'The drawing does not label which side stand position closes which contact. This model uses the usual Honda logic: stand up grounds G/W. Check with a meter.' });

W('SMS.M', 'SM.M', 'CABLE', 'A4');
W('FB6P.2', 'RH9P.2', 'W/G', 'B3');
W('RH9P.2', 'SKS.BAT4', 'W/G', 'A2');
W('SKS.ST', 'RH9P.4', 'Y/R', 'A2');
W('RH9P.4', 'sp_yr', 'Y/R', 'B2');
SP('sp_yr', ['start', 'ign'], 'B3');
W('sp_yr', 'SMS.YR', 'Y/R', 'A4');
W('SMS.GR', 'sp_gr', 'G/R', 'A4');
SP('sp_gr', ['start'], 'B3');
W('sp_gr', 'DIO.GR', 'G/R', 'B3');
W('sp_gr', 'LH9P.2', 'G/R', 'B2');
W('LH9P.2', 'CS.GR', 'G/R', 'C2');
W('CS.GW', 'LH9P.9', 'G/W', 'C2');
W('LH9P.9', 'sp_gw', 'G/W', 'B2');
SP('sp_gw', ['start', 'ign'], 'B3');
W('sp_gw', 'DIO.GW', 'G/W', 'B3');
W('sp_gw', 'SS3P.3', 'G/W', 'B3');
W('SS3P.3', 'SSS.GW', 'G/W', 'B3');
W('sp_gw', 'CDI.GW', 'G/W', 'C3');
W('SSS.G', 'SS3P.2', 'G', 'B3');
W('SS3P.2', 'sp_g', 'G', 'B3');
W('NS.LgR', 'BNS.1', 'Lg/R', 'C4');
W('BNS.1', 'sp_lgr', 'Lg/R', 'B4');
SP('sp_lgr', ['start', 'meter'], 'B3');
W('sp_lgr', 'DIO.K', 'Lg/R', 'B3');

/* ============================================================
 * IGNITION
 * ============================================================ */
C('CDI', 'module', 'CDI unit', {
  pins: 'BlW:power_(Bl/W) G:ground BlY:coil_out_(Bl/Y) GW:enable_(G/W) BuY:pulse_in_(Bu/Y) YR:starter_in_(Y/R)', pg: ['ign'], ref: 'C3',
  links: [['BlW', 'G', 'L'], ['BlW', 'BlY', 'e', 'cdi', ['BlW', 'G']], ['GW', 'G', 'sense'], ['BuY', 'G', 'sense'], ['YR', 'G', 'sense']],
  note: 'DC-powered CDI. In this model it fires the coil when it has power and ground, its G/W enable wire is grounded (side stand up, or neutral), and the engine turns. The pulse generator signal is shown but not simulated.',
  check: 'The drawing labels the sixth CDI wire Y/R, the same colour as the starter button output. Its job is not shown; it is drawn here as a starter signal input.' });
C('PG', 'sensor', 'Pulse generator', { pins: 'BuY:Bu/Y G:G', pg: ['ign'], ref: 'C4', tag: 'PULSE GEN', links: [['BuY', 'G', 'sense']] });
C('IC', 'coil', 'Ignition coil', { pins: 'BlY:primary_+_(Bl/Y) G:primary_−_(G)', pg: ['ign'], ref: 'C3', tag: 'IGN COIL', links: [['BlY', 'G', 'L']],
  note: 'The spark plug lead is not shown in this model.' });
W('FB6P.1', 'RH9P.6', 'Bl/R', 'B3');
W('RH9P.6', 'SKS.BAT3', 'Bl/R', 'A2');
W('SKS.IG', 'RH9P.3', 'Bl/W', 'A2');
W('RH9P.3', 'CDI.BlW', 'Bl/W', 'C3');
W('sp_yr', 'CDI.YR', 'Y/R', 'C3');
W('CDI.G', 'sp_g', 'G', 'C3');
W('CDI.BlY', 'sp_bly', 'Bl/Y', 'C3');
SP('sp_bly', ['ign'], 'B3');
W('sp_bly', 'IC.BlY', 'Bl/Y', 'C3');
W('IC.G', 'sp_g', 'G', 'C3');
W('PG.BuY', 'PG2P.1', 'Bu/Y', 'C4');
W('PG2P.1', 'CDI.BuY', 'Bu/Y', 'C3');
W('PG.G', 'PG2P.2', 'G', 'C4');
W('PG2P.2', 'sp_g', 'G', 'B4', { check: 'The drawing joins the pulse generator green wire to the main green ground wires. On some Honda CDIs it runs to its own CDI pin; check yours.' });

/* main ground */
SP('sp_g', ['ign'], 'B3', { note: 'The drawing shows all green ground wires joined. Where the joins are in the harness is not shown; this model uses one splice for the main harness.' });
C('GF', 'gnd', 'Frame ground (green ground wires)', { pins: 'g', bond: 'FRAME', pg: ['ign'], ref: 'C3', tag: 'FRAME GND',
  check: 'The drawing shows the green wires ending at an eyelet by the ignition coil mount. Check where the ground eyelet bolts on your bike.' });
W('sp_g', 'GF.g', 'G', 'C3');

/* ============================================================
 * HEADLIGHT
 * ============================================================ */
C('LHS', 'sw', 'Left handlebar switch: dimmer, turn, horn', {
  pins: 'HL:dimmer_in_(Bu/W) LO:low_(W) HI:high_(Bu) W:turn_in_(Gr) L:left_(O) R:right_(Lb) BAT4:feed_(Bl) HO:horn_(Lg) TL:tail_feed_(Bl/R)',
  pg: ['head', 'turn', 'horn', 'tail'], ref: 'C1', tag: 'L/H SW',
  links: [['HL', 'LO', 's', 'dim:LO,N'], ['HL', 'HI', 's', 'dim:N,HI'], ['W', 'L', 's', 'turn:L'], ['W', 'R', 's', 'turn:R'], ['BAT4', 'HO', 's', 'horn'], ['BAT4', 'TL', 'c']],
  note: 'The U type (7200) box. There is no light switch: the dimmer is fed from the starter button, and inside this switch harness a Bl/R jumper joins the Bl feed to the brown tail circuit, so the tail light is on whenever the key is ON.',
  check: 'The drawing marks the dimmer feed pin "BAT3" with colour Bl/W, but the line goes to the Bu/W connector pin. This model follows the line (Bu/W).' });
C('HL', 'lamp2', 'Headlight 60/55 W', { pins: 'W:low_(W) Bu:high_(Bu) G:ground', pg: ['head'], ref: 'B1', tag: 'HEADLIGHT',
  links: [['W', 'G', 'L'], ['Bu', 'G', 'L']] });
W('SKS.HL', 'RH9P.1', 'Bu/W', 'A2');
W('RH9P.1', 'LH9P.7', 'Bu/W', 'B2');
W('LH9P.7', 'LHS.HL', 'Bu/W', 'C1');
W('LHS.LO', 'LH9P.1', 'W', 'C1');
W('LH9P.1', 'HL.W', 'W', 'B1');
W('LHS.HI', 'LH9P.8', 'Bu', 'C1');
W('LH9P.8', 'sp_bu', 'Bu', 'B2');
SP('sp_bu', ['head'], 'B1');
W('sp_bu', 'HL.Bu', 'Bu', 'B1');
W('sp_bu', 'MT9P.6', 'Bu', 'A2');
W('HL.G', 'sp_gh', 'G', 'B1');
SP('sp_gh', ['head'], 'B1', { note: 'Front green ground wires (headlight, front winkers, horn, winker relay, meter, position lamp) joined.' });
W('sp_gh', 'sp_g', 'G', 'B2');

/* ============================================================
 * TAIL, POSITION AND METER LIGHTS
 * ============================================================ */
C('TL', 'lamp2', 'Tail and stop light 21/5 W', { pins: 'Br:tail_(Br) GY:stop_(G/Y) G:ground', pg: ['tail', 'stop'], ref: 'B5', tag: 'TAIL/STOP',
  links: [['Br', 'G', 'L'], ['GY', 'G', 'L']] });
C('POS', 'lamp', 'Position lamp 4 W', { pins: 'Br G', pg: ['tail'], ref: 'B1', tag: 'POSITION', links: [['Br', 'G', 'L']],
  check: 'The drawing does not mark this lamp as UK-only, but position lamps are often UK and Europe items. Your bike may not have one.' });
W('FB6P.4', 'sp_bl', 'Bl', 'B3');
SP('sp_bl', ['power'], 'B3', { note: 'Fuse 4 output. The drawing joins these black wires in the main harness.' });
W('sp_bl', 'LH9P.5', 'Bl', 'B2');
W('LH9P.5', 'LHS.BAT4', 'Bl', 'C1');
W('LHS.TL', 'LH9P.3', 'Bl/R', 'C1', { note: 'Inside the switch harness this wire is Bl/R; the harness side of the same connector pin is brown.' });
W('LH9P.3', 'sp_br', 'Br', 'B2');
SP('sp_br', ['tail'], 'B2');
W('sp_br', 'TL3P.2', 'Br', 'B5');
W('TL3P.2', 'TL.Br', 'Br', 'B5');
W('sp_br', 'PS2P.2', 'Br', 'B1');
W('PS2P.2', 'POS.Br', 'Br', 'B1');
W('POS.G', 'PS2P.1', 'G', 'B1');
W('PS2P.1', 'sp_gh', 'G', 'B1');
W('sp_br', 'MT9P.5', 'Br', 'A2');
W('TL.G', 'TL3P.1', 'G', 'B5');
W('TL3P.1', 'sp_gr2', 'G', 'B5');
SP('sp_gr2', ['tail'], 'B5', { note: 'Rear green ground wires joined.' });
W('sp_gr2', 'sp_g', 'G', 'B4');

/* meter (instrument) */
const MPG = ['tail', 'meter'];
SP('sp_mbr', ['tail'], 'A1', { note: 'Inside the meter.' });
SP('sp_mg', ['meter'], 'A1', { note: 'Inside the meter.' });
SP('sp_mbl', ['meter'], 'A1', { note: 'Inside the meter.' });
W('MT9P.5', 'sp_mbr', 'Br', 'A1');
W('sp_mg', 'MT9P.1', 'G', 'A1');
W('MT9P.1', 'sp_gh', 'G', 'A2');
W('sp_bl', 'MT9P.2', 'Bl', 'A2');
W('MT9P.2', 'sp_mbl', 'Bl', 'A1');
for (const k of [1, 2, 3, 4]) {
  C('ML' + k, 'lamp', `Meter light ${k}`, { pins: 'Br G', pg: MPG, ref: 'A1', tag: 'METER LT ' + k, links: [['Br', 'G', 'L']],
    note: 'The book lists the meter lights as "12 V 7 W x 4". That is very high for a meter bulb; the print may have lost a digit. Check the bulb.',
    ...(k === 4 ? { check: 'The drawing shows this lamp between the brown feed and the black feed, which would never light. This model grounds it on the green wire like the other three. Check the meter wiring.' } : {}) });
  W('sp_mbr', 'ML' + k + '.Br', 'Br', 'A1');
  W('ML' + k + '.G', 'sp_mg', 'G', 'A1');
}

/* ============================================================
 * STOP LIGHT
 * ============================================================ */
C('RSS', 'sw', 'Rear brake light switch', { pins: 'Bl:in GY:out_(G/Y)', pg: ['stop'], ref: 'C4', tag: 'RR STOP SW', links: [['Bl', 'GY', 's', 'rbrake']] });
W('sp_bl', 'RH9P.5', 'Bl', 'B3');
W('RH9P.5', 'FSS.Bl', 'Bl', 'A2');
W('FSS.GY', 'RH9P.7', 'G/Y', 'A2');
W('RH9P.7', 'sp_gy', 'G/Y', 'B3');
SP('sp_gy', ['stop'], 'B4');
W('sp_bl', 'RS2P.1', 'Bl', 'B4');
W('RS2P.1', 'RSS.Bl', 'Bl', 'C4');
W('RSS.GY', 'RS2P.2', 'G/Y', 'C4');
W('RS2P.2', 'sp_gy', 'G/Y', 'B4');
W('sp_gy', 'TL3P.3', 'G/Y', 'B5');
W('TL3P.3', 'TL.GY', 'G/Y', 'B5');

/* ============================================================
 * TURN SIGNALS
 * ============================================================ */
C('WR', 'flasher', 'Winker relay (flasher)', { pins: 'B:feed_(Bl) L:out_(Gr) E:ground_(G)', pg: ['turn'], ref: 'A3', tag: 'WINKER RLY',
  links: [['B', 'E', 'L'], ['B', 'L', 'e', 'flash', ['B', 'E']]] });
C('FRW', 'lamp', 'Right front winker 21 W', { pins: 'Lb G', pg: ['turn'], ref: 'A1', tag: 'R FR WINKER', links: [['Lb', 'G', 'L']],
  check: 'The drawing prints this lamp\'s wire as "Bl" at the lamp, but the bullet connector is Lb. This model uses Lb.' });
C('FLW', 'lamp', 'Left front winker 21 W', { pins: 'O G', pg: ['turn'], ref: 'B1', tag: 'L FR WINKER', links: [['O', 'G', 'L']] });
C('RRW', 'lamp', 'Right rear winker 21 W', { pins: 'Lb G', pg: ['turn'], ref: 'A5', tag: 'R RR WINKER', links: [['Lb', 'G', 'L']] });
C('RLW', 'lamp', 'Left rear winker 21 W', { pins: 'O G', pg: ['turn'], ref: 'B5', tag: 'L RR WINKER', links: [['O', 'G', 'L']] });
C('TI', 'lamp', 'Turn indicator lamp 3.4 W (meter)', { pins: 'Lb:right_(Lb) O:left_(O)', pg: ['turn'], ref: 'A1', tag: 'TURN IND', weak: 1,
  links: [['O', 'Lb', 'L']],
  note: 'One lamp between the left and right circuits. It lights by finding ground through the winker bulbs on the other side, so a blown winker bulb on the other side makes it go out or flash oddly.' });
C('JRG', 'jc', 'Rear winker ground bullet (one to two)', { pins: '1', pg: ['turn'], ref: 'B5', tag: 'G bullet' });
W('sp_bl', 'WR.B', 'Bl', 'A3');
W('WR.E', 'sp_gh', 'G', 'A3');
W('WR.L', 'LH9P.6', 'Gr', 'B2');
W('LH9P.6', 'LHS.W', 'Gr', 'C1');
W('LHS.L', 'LH2P.1', 'O', 'C1');
W('LH2P.1', 'sp_o', 'O', 'B2');
W('LHS.R', 'LH2P.2', 'Lb', 'C1');
W('LH2P.2', 'sp_lb', 'Lb', 'B2');
SP('sp_o', ['turn'], 'B2');
SP('sp_lb', ['turn'], 'B2');
W('sp_o', 'BFL.1', 'O', 'B1'); W('BFL.1', 'FLW.O', 'O', 'B1');
W('FLW.G', 'BFL.2', 'G', 'B1'); W('BFL.2', 'sp_gh', 'G', 'B1');
W('sp_lb', 'BFR.1', 'Lb', 'A1'); W('BFR.1', 'FRW.Lb', 'Lb', 'A1');
W('FRW.G', 'BFR.2', 'G', 'A1'); W('BFR.2', 'sp_gh', 'G', 'A1');
W('sp_o', 'BRL.1', 'O', 'B5'); W('BRL.1', 'RLW.O', 'O', 'B5');
W('sp_lb', 'BRR.1', 'Lb', 'B5'); W('BRR.1', 'RRW.Lb', 'Lb', 'A5');
W('sp_gr2', 'JRG.1', 'G', 'B5');
W('JRG.1', 'RLW.G', 'G', 'B5');
W('JRG.1', 'RRW.G', 'G', 'A5');
W('sp_o', 'MT9P.4', 'O', 'A2'); W('MT9P.4', 'TI.O', 'O', 'A1');
W('sp_lb', 'MT9P.3', 'Lb', 'A2'); W('MT9P.3', 'TI.Lb', 'Lb', 'A1');

/* ============================================================
 * HORN
 * ============================================================ */
C('HN', 'horn', 'Horn', { pins: 'Lg:feed_(Lg) G:ground', pg: ['horn'], ref: 'C2', tag: 'HORN', links: [['Lg', 'G', 'L']] });
W('LHS.HO', 'LH9P.4', 'Lg', 'C1');
W('LH9P.4', 'HN.Lg', 'Lg', 'C2');
W('HN.G', 'sp_gh', 'G', 'C2');

/* ============================================================
 * METER: indicator lamps and tachometer
 * ============================================================ */
C('TACHO', 'module', 'Tachometer', { pins: 'Bl:power G:ground BlY:signal_(Bl/Y)', pg: ['meter'], ref: 'A1',
  links: [['Bl', 'G', 'L'], ['BlY', 'G', 'sense']], note: 'Counts the ignition coil pulses on the Bl/Y wire.' });
C('HBI', 'lamp', 'High beam indicator 1.7 W', { pins: 'Bu G', pg: ['head', 'meter'], ref: 'A1', tag: 'HI BEAM IND', links: [['Bu', 'G', 'L']] });
C('NI', 'lamp', 'Neutral indicator 3.4 W', { pins: 'Bl LgR:Lg/R', pg: ['meter'], ref: 'A1', tag: 'NEUTRAL IND', links: [['Bl', 'LgR', 'L']] });
C('SSI', 'lamp', 'Side stand indicator 3.4 W', { pins: 'Bl YBl:Y/Bl', pg: ['meter'], ref: 'A1', tag: 'SIDE STAND IND', links: [['Bl', 'YBl', 'L']],
  check: 'At the lamp the drawing prints this wire as "Lb", but it runs to the Y/B pin of the meter connector and to the Y/Bl side stand wire. This model uses Y/Bl.' });
C('MD', 'diode', 'Neutral lamp diode (meter harness)', { pins: 'A:anode_(lamp_side) K:cathode_(harness_side)', pg: ['meter'], ref: 'A2', tag: 'N DIODE',
  links: [['A', 'K', 'd']], note: 'Lets the neutral switch ground the lamp, but stops current flowing back into the lamp circuit.' });
W('sp_mbl', 'TACHO.Bl', 'Bl', 'A1');
W('TACHO.G', 'sp_mg', 'G', 'A1');
W('sp_bly', 'BBY.1', 'Bl/Y', 'B2');
W('BBY.1', 'TACHO.BlY', 'Bl/Y', 'A1');
W('MT9P.6', 'HBI.Bu', 'Bu', 'A1');
W('HBI.G', 'sp_mg', 'G', 'A1');
W('sp_mbl', 'NI.Bl', 'Bl', 'A1');
W('NI.LgR', 'MD.A', 'Lg/R', 'A1');
W('MD.K', 'MT9P.7', 'Lg/R', 'A2');
W('MT9P.7', 'sp_lgr', 'Lg/R', 'B2');
W('sp_mbl', 'SSI.Bl', 'Bl', 'A1');
W('SSI.YBl', 'MT9P.8', 'Y/Bl', 'A1');
W('MT9P.8', 'SS3P.1', 'Y/Bl', 'B3');
W('SS3P.1', 'SSS.YBl', 'Y/Bl', 'B3');

/* ============================================================
 * WHAT EACH WIRE DOES (my own words). One text per circuit; most
 * Honda colours are one circuit on this bike. "Live" = 12 V present.
 * ============================================================ */
const FN = {
  'R': 'Main battery feed to the ignition switch, through the 20 A main fuse. Live all the time, key OFF too.',
  'R/W': 'Charging wire: regulator/rectifier output to the battery side of the main fuse. Battery voltage all the time; with the engine running it carries the charge current into the battery.',
  'Y': 'Alternator output, one wire per phase, to the regulator/rectifier. AC voltage only while the engine runs; never steady 12 V.',
  'R/Bl': 'Ignition switch output to the fuse box. Live only with the key ON; it feeds all four fuses.',
  'Bl/R': 'Fuse 1 output to the engine stop switch. Live with the key ON; it is the ignition (CDI) feed before the stop switch.',
  'W/G': 'Fuse 2 output to the starter button. Live with the key ON; it feeds the starter relay coil when you press the button, and the headlight when you do not.',
  'Br/Bl': 'Fuse 3 output to the carburettor heater. The heater is a UK part, so on your bike this wire is probably unused.',
  'Bl': 'Fuse 4 output. Live with the key ON. It feeds the tail and meter lights (through the left switch), both brake light switches, the winker relay, the horn button, the tachometer and the meter indicator lamps.',
  'Bl/W': 'Engine stop switch output to the CDI: the CDI power feed. Live with the key ON and the switch at RUN; dead at OFF, which stops the spark.',
  'Y/R': 'Starter button output. Live only while you press the button. It energises the starter relay coil; it also goes to the CDI (its job there is not shown on the drawing).',
  'G/R': 'Ground side of the starter relay coil. It must be grounded for the starter to turn: through the clutch switch (lever pulled, side stand up), or through the diode unit and the neutral switch (in neutral).',
  'G/W': 'Start and run permission wire. Grounded by the side stand switch with the stand up, or by the neutral switch through the diode unit. The CDI only sparks when this wire is grounded; the clutch switch also joins it to G/R.',
  'Lg/R': 'Neutral switch wire. Grounded only in neutral: it lights the neutral lamp, and through the diode unit it grounds G/R and G/W so the bike can start and run in neutral with the stand down.',
  'Y/Bl': 'Side stand lamp wire. The side stand switch grounds it with the stand down, which lights the side stand lamp in the meter.',
  'Bu/W': 'Headlight feed from the starter button to the dimmer switch. Live with the key ON and the starter button released; dead while you crank, so the headlight goes off during starting.',
  'W': 'Dimmer low output to the headlight low beam filament. Live with the dimmer at low (and in the middle position).',
  'Bu': 'Dimmer high output to the headlight high beam filament and the high beam indicator. Live with the dimmer at high (and in the middle position).',
  'Br': 'Tail light circuit. Live with the key ON: it feeds the tail filament, the position lamp and the four meter lights.',
  'G/Y': 'Brake light wire: from the front and rear brake light switches to the stop filament. Live while either brake is on.',
  'Gr': 'Winker relay flashing output to the turn signal switch. It switches on and off (flashes) while a turn signal is on.',
  'O': 'Left turn signal circuit: from the turn switch to both left winkers and one side of the turn indicator lamp. Flashes with the switch at left.',
  'Lb': 'Right turn signal circuit: from the turn switch to both right winkers and the other side of the turn indicator lamp. Flashes with the switch at right.',
  'Lg': 'Horn wire: from the horn button to the horn. Live only while you press the button.',
  'Bl/Y': 'CDI output to the ignition coil primary, and the tachometer signal. It carries short pulses while the engine turns, not steady 12 V.',
  'Bu/Y': 'Pulse generator signal to the CDI. Small AC pulses as the crankshaft turns; they tell the CDI when to fire. No 12 V on this wire.',
  'G': 'Ground. Green wires take current from each part back to the frame and the battery negative. They should read under about 0.2 V to battery negative with the part working.',
  'BUS': 'Internal link inside the starter relay housing or the fuse box, not a separate wire.',
};
for (const w of wires) {
  if (w.fn) continue;
  if (w.col === 'CABLE') w.fn = (w.a === 'BAT.P' || w.b === 'BAT.P')
    ? 'Battery positive cable to the starter relay. Live all the time; every circuit on the bike is fed through it.'
    : 'Starter relay to starter motor cable. Live only while the relay is closed (cranking); it carries the large starter current.';
  else if (w.col === 'Bl/R' && (w.a === 'LHS.TL' || w.b === 'LHS.TL')) w.fn = 'Jumper inside the left handlebar switch harness: joins the fuse 4 black feed to the brown tail light circuit. The U model has no light switch, so this makes the tail light come on with the key.';
  else if (w.col === 'G' && (w.a.startsWith('PG') || w.b.startsWith('PG'))) w.fn = 'Pulse generator return wire, joined to the green ground wires. It completes the pulse signal circuit.';
  else if (FN[w.col]) w.fn = FN[w.col];
  else throw new Error('no wire text for colour ' + w.col);
}

module.exports = { comps, wires };
