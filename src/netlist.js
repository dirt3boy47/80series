/*
 * FZJ80 Land Cruiser, 1996, 1FZ-FE petrol EFI, Australia, RHD, manual gearbox.
 * Netlist of wiring facts (parts, connector codes, pin numbers, wire colours)
 * read from the Toyota Electrical Wiring Diagram supplement, Aug 1996,
 * "Overall electrical wiring diagram" section. ref = "sheet-column".
 * The layout in the page is generated; it is not a copy of the EWD drawing.
 *
 * Node = "PART.pin". Inline (wire-to-wire) connector pins are written as
 * "CODE.pin" and the build splits each into two sides with a contact between.
 * check: text = the label in the EWD is not clear for this vehicle.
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
/* C(id, kind, name, {pins:'k:label ...', links:[[a,b,k,cond,need]], pg:[pages], loc, ref, bond, note, check}) */
function C(id, kind, name, o = {}) {
  if (comps[id]) throw new Error('dup comp ' + id);
  comps[id] = Object.assign({ id, kind, name, links: [] }, o, { pins: parsePins(o.pins) });
  return comps[id];
}
/* W(a, b, colour, ref, {check, note}) */
function W(a, b, col, ref, o = {}) { wires.push(Object.assign({ a, b, col, ref }, o)); }
/* splice dot, unnamed in the EWD */
const SP = (id, pg, ref) => C(id, 'sp', 'Splice', { pg, ref });
/* ground point (triangle in the EWD) */
const G = (id, name, bond, pg, ref) => {
  if (comps[id]) { for (const x of pg) if (!comps[id].pg.includes(x)) comps[id].pg.push(x); return comps[id]; }
  return C(id, 'gnd', `Ground point ${id.slice(2)} (${name})`, { pins: 'g', bond, pg: [...pg], ref, tag: id.slice(2) });
};

/* ============================================================
 * POWER SOURCE  (sheet 1, sheet 2, sheet 30-1)
 * ============================================================ */
C('BAT', 'bat', 'Battery', { tag: 'Battery', pins: 'P:+ N:−', pg: ['power', 'start'], ref: '1-1', bond: 'ENG', bondPin: 'N',
  links: [], note: '12 V model: one battery. The negative cable to the engine is not drawn on these sheets; it is added as a model assumption.' });
C('FLB', 'bus', 'Fusible link block bus bar', { tag: 'FL block', pins: 'B', pg: ['power'], ref: '30-1', loc: 'Fusible link block' });
C('FL_MAIN', 'fl', 'FL MAIN 2.0L', { tag: 'FL MAIN', pins: 'B:bus 1:F19-1', pg: ['power', 'charge', 'efi', 'head', 'tail'], ref: '30-1', loc: 'Fusible link block (connector F19)', links: [['B', '1', 'c']] });
C('FL_AM1', 'fl', 'FL AM1 1.25B', { tag: 'FL AM1', pins: 'B:bus 1:F15-1', pg: ['power'], ref: '30-1', loc: 'Fusible link block (connector F15)', links: [['B', '1', 'c']] });
C('FL_AM2', 'fl', 'FL AM2 0.3P', { tag: 'FL AM2', pins: 'B:bus 1:F16-1', pg: ['power'], ref: '30-1', loc: 'Fusible link block (connector F16)', links: [['B', '1', 'c']] });
W('BAT.P', 'FLB.B', 'CABLE', '30-1');
W('FLB.B', 'FL_MAIN.B', 'BUS', '30-1');
W('FLB.B', 'FL_AM1.B', 'BUS', '30-1');
W('FLB.B', 'FL_AM2.B', 'BUS', '30-1');

C('PJB', 'jbox', 'Power junction box', { tag: 'PJB', pins: '4:in 3:to_AM1 2:to_HAZ-HORN', pg: ['power'], ref: '14-1', links: [['4', '3', 'c'], ['4', '2', 'c']] });
C('F_AM1', 'fuse', '50A AM1 fuse', { tag: 'AM1 50A', pins: '1:in 2:out', pg: ['power'], ref: '30-1', loc: 'Relay block No.2', links: [['1', '2', 'c']] });
W('FL_AM1.1', 'PJB.4', 'B-L', '30-1');
W('PJB.3', 'F_AM1.1', 'W', '30-1');
W('F_AM1.2', 'EA2.6', 'B', '30-1');
SP('sp_am1', ['power', 'charge'], '2-2');
W('EA2.6', 'sp_am1', 'B', '30-1');
W('sp_am1', 'I14.4', 'B', '30-1');

C('I14', 'sw', 'Ignition switch', { tag: 'I14', pins: '4:AM1 2:IG1 1:ST1 11:AM2 6:IG2', pg: ['power', 'start', 'charge'], ref: '30-1', loc: 'Steering column',
  links: [['4', '2', 's', 'key:ON,START'], ['4', '1', 's', 'key:START'], ['11', '6', 's', 'key:ON,START']],
  note: 'ACC and ST2 terminals are not used by the circuits shown here. Contact table: IG1 and IG2 closed at ON and START; ST1 closed at START (Toyota standard).' });
W('FL_AM2.1', 'EA7.7', 'W-R', '2-1');
W('EA7.7', 'I14.11', 'W-R', '30-1');

/* IG1 output (B-Y) -> 10A GAUGE ; IG2 output (B-R) -> 7.5A IGN, injectors, igniter */
C('F_GAUGE', 'fuse', '10A GAUGE fuse', { tag: 'GAUGE 10A', pins: '1:in 3:out', pg: ['power', 'sensors', 'backup'], ref: '30-5', loc: 'Fuse block (connector F26)', links: [['1', '3', 'c']] });
C('F_IGN', 'fuse', '7.5A IGN fuse', { tag: 'IGN 7.5A', pins: '1:in 2:out', pg: ['power', 'charge', 'efi'], ref: '30-5', loc: 'Fuse block (connector F26)', links: [['1', '2', 'c']] });
C('JB_IG1', 'bus', 'Fuse block IG1 bus bar', { tag: 'IG1 bus', pins: 'B', pg: ['power', 'turn', 'wiper'], ref: '30-5', loc: 'Fuse block (F26)', note: 'The fuses fed by IG1 (B-Y) share this input inside the fuse block.' });
W('I14.2', 'JB_IG1.B', 'B-Y', '30-5');
W('JB_IG1.B', 'F_GAUGE.1', 'BUS', '30-5');
SP('sp_ig2', ['power', 'ign'], '30-5');
W('I14.6', 'sp_ig2', 'B-R', '30-5');
W('sp_ig2', 'F_IGN.1', 'B-R', '30-5');

/* ============================================================
 * STARTING  (sheet 1 col 3-4) — M/T, petrol: no starter relay
 * ============================================================ */
SP('sp_st1', ['start'], '1-4');
SP('sp_st2', ['start'], '1-4');
W('I14.1', 'IG1.21', 'B-W', '1-3');
W('IG1.21', 'sp_st1', 'B-W', '1-4');
W('sp_st1', 'sp_st2', 'B-W', '1-4', { note: 'M/T: bypass wire in place of the A/T neutral start switch.' });
W('sp_st2', 'ST.50', 'B-W', '1-4');
W('sp_st2', 'ECU.STA', 'B-W', '1-4');
C('X_AC_ST', 'stub', 'A/C starter cut relay / A/C amplifier (not modelled)', { tag: 'A/C cut (not modelled)', pins: 'in', pg: ['start'], ref: '1-4' });
W('sp_st2', 'IG1.15', 'B-W', '1-4');
W('IG1.15', 'X_AC_ST.in', 'B-R', '1-4', { check: 'Colour after IG1 pin 15 reads B-R in the EWD; this branch only goes to the A/C cut-out.' });
C('ST', 'starter', 'Starter', { tag: 'Starter', pins: '50:S4(A)-1_term.50 30:S5(C)-1_term.30 M:motor E:case', pg: ['start'], ref: '1-4',
  links: [['50', 'E', 'k'], ['30', 'M', 's', 'self'], ['M', 'E', 'L']], bond: 'ENG' });
W('BAT.P', 'ST.30', 'B', '1-4', { note: 'Battery cable (EWD: "B (*8)", 12 V).' });

/* ============================================================
 * CHARGING  (sheet 2)
 * ============================================================ */
SP('sp_ign', ['charge', 'efi'], '2-2');
W('F_IGN.2', 'sp_ign', 'B-L', '2-2');
SP('sp_ignB', ['charge'], '2-2');
W('sp_ign', 'sp_ignB', 'B-L', '2-2');
C('CL', 'lamp', 'Charge warning light (combination meter)', { tag: 'Charge lamp', pins: '13:C11(A)-13 6:C12(B)-6', pg: ['charge'], ref: '2-2', loc: 'Combination meter', links: [['13', '6', 'L']] });
W('sp_ignB', 'CL.13', 'B-L', '2-2');
W('sp_ignB', 'EA1.5', 'B-L', '2-2');
W('EA1.5', 'ALT.IG', 'B-L', '2-3');
W('CL.6', 'EA1.4', 'Y-L', '2-2');
W('EA1.4', 'F_CHG.1', 'Y-L', '2-2');
C('F_CHG', 'fuse', '7.5A CHARGE fuse', { tag: 'CHARGE 7.5A', pins: '1:in 2:out', pg: ['charge'], ref: '2-3', loc: 'Relay block No.2', links: [['1', '2', 'c']] });
W('F_CHG.2', 'ALT.L', 'Y-L', '2-3', { check: 'EWD label on this wire is "Y-L (*4)" and "Y-W (1FZ-F)"; note *4 reads "Except 1FZ-FE". Confirm the colour on the truck.' });
C('ALT', 'alt', 'Alternator (IC regulator)', { tag: 'Alternator', pins: 'B:A14(A)-1_B IG:A13(B)-2_IG L:A13(B)-1_L S:A13(B)-3_S E:case', pg: ['charge'], ref: '2-3',
  links: [['IG', 'E', 'L'], ['L', 'E', 'e', 'charge', ['IG']], ['S', 'E', 'sense']], bond: 'ENG' });
W('FL_MAIN.1', 'ALT.B', 'W', '2-3');
W('sp_am1', 'ALT.S', 'B', '2-3');

/* ============================================================
 * ENGINE CONTROL 1FZ-FE  (sheet 30) — EFI power and fuel pump
 * ECU connectors: E4 = A, E5 = B, E6 = C, E12 = D
 * ============================================================ */
C('ECU', 'ecu', 'Engine ECU', { tag: 'ECU', pg: ['efi', 'ign', 'sensors', 'start'], ref: '30-3',
  pins: 'IGSW:D1 BATT:D2 MREL:D3 W:D4 A/C:D7 SPD:D8 STA:D11 +B:D12 FPR:D13 STP:D14 ' +
    'N50:A1_#50 N40:A2_#40 ISC4:A4 ISC3:A5 ISC2:A6 ISC1:A7 N20:A11_#20 N10:A12_#10 E01:A13 FC:A14 N60:A15_#60 IGF:A17 FPU:A21 IGT:A23 E1:A24 N30:A25_#30 E02:A26 ' +
    'G-:B6 E11:B7 G2:B10 G1:B11 NE:B12 ' +
    'VC:C1 VG:C2 THA:C3 THW:C4 VAF:C5 KNK1:C6 TE1:C7 VF:C8 E2:C9 VTA:C10 IDL:C11 KNK2:C14 TE2:C15 E21:C16',
  links: [
    ['+B', 'E1', 'L'],
    ['IGSW', 'MREL', 'e', 'ecu:MREL', ['E1']],
    ['FC', 'E01', 'e', 'ecu:FC', ['+B', 'NE']],
    ['FPR', 'E01', 'e', 'ecu:FPR', ['+B', 'STA']],
    ['N10', 'E01', 'e', 'ecu:INJ', ['+B', 'NE', 'G1']], ['N20', 'E01', 'e', 'ecu:INJ', ['+B', 'NE', 'G1']], ['N30', 'E01', 'e', 'ecu:INJ', ['+B', 'NE', 'G1']],
    ['N40', 'E02', 'e', 'ecu:INJ', ['+B', 'NE', 'G1']], ['N50', 'E02', 'e', 'ecu:INJ', ['+B', 'NE', 'G1']], ['N60', 'E02', 'e', 'ecu:INJ', ['+B', 'NE', 'G1']],
    ['ISC1', 'E01', 'e', 'ecu:ISC', ['+B']], ['ISC2', 'E01', 'e', 'ecu:ISC', ['+B']], ['ISC3', 'E01', 'e', 'ecu:ISC', ['+B']], ['ISC4', 'E01', 'e', 'ecu:ISC', ['+B']],
    ['+B', 'IGT', 'e', 'ecu:IGT', ['+B', 'NE', 'G1']],
    ['W', 'E1', 'e', 'ecu:W', ['+B']],
    ['FPU', 'E1', 'e', 'ecu:FPU', ['+B']],
    ['VC', 'E2', 'ref'], ['E2', 'E1', 'c2'],
  ],
  note: 'Pin letters: E4 = A, E5 = B, E6 = C, E12 = D. Injector drivers #10–#60 are shown on E01/E02 here as a model; the EWD does not show the internal split.' });

C('F_EFI', 'fuse', '15A EFI fuse', { tag: 'EFI 15A', pins: '1:in 2:out', pg: ['power', 'efi'], ref: '30-1', loc: 'Relay block No.2', links: [['1', '2', 'c']] });
W('FL_MAIN.1', 'F_EFI.1', 'W', '30-1');
SP('sp_efi', ['efi'], '30-2');
W('F_EFI.2', 'sp_efi', 'R-Y', '30-2');
C('R_EFI', 'relay', 'EFI main relay', { tag: 'EFI MAIN', pins: '3:coil+ 1:coil− 2:B_in 4:B_out', pg: ['efi'], ref: '30-2', loc: 'Relay block No.2',
  links: [['3', '1', 'k'], ['2', '4', 's', 'self']] });
W('sp_efi', 'R_EFI.2', 'R-Y', '30-2');
W('sp_efi', 'EC1.3', 'R-Y', '30-3');
W('EC1.3', 'ECU.BATT', 'R-Y', '30-3');
W('ECU.MREL', 'EC1.4', 'R', '30-3');
W('EC1.4', 'R_EFI.3', 'R', '30-2');
G('G_EB', 'left front fender', 'BODY', ['efi'], '30-2');
W('R_EFI.1', 'G_EB.g', 'BR', '30-2');
W('R_EFI.4', 'EC1.1', 'Y-R', '30-2');
SP('sp_pb1', ['efi'], '30-2');
W('EC1.1', 'sp_pb1', 'Y-R', '30-2');
SP('sp_pb2', ['efi'], '30-3');
W('sp_pb1', 'sp_pb2', 'Y-R', '30-3');
W('sp_pb2', 'ECU.+B', 'Y-R', '30-3');
SP('sp_pb3', ['efi'], '30-3');
W('sp_pb2', 'sp_pb3', 'Y-R', '30-3');
W('sp_pb1', 'IG1.22', 'Y-R', '30-2');
SP('sp_pb4', ['efi', 'sensors'], '30-2');
W('IG1.22', 'sp_pb4', 'Y-R', '30-2');

/* IGSW: 7.5A IGN -> B-L -> IG6 18 -> ECU IGSW */
W('sp_ign', 'IG6.18', 'B-L', '30-5');
W('IG6.18', 'ECU.IGSW', 'B-L', '30-5');

/* Circuit opening relay and fuel pump */
C('C8', 'relay', 'Circuit opening relay', { tag: 'C8 C/O relay', pins: '1:coil+ 3:coil− 2:+B 4:FP', pg: ['efi'], ref: '30-2',
  links: [['1', '3', 'k'], ['2', '4', 's', 'self']], note: 'Coil has a resistor and a capacitor in parallel.' });
W('sp_ign', 'C8.1', 'B-L', '30-2');
W('sp_pb4', 'C8.2', 'Y-R', '30-2');
W('C8.3', 'IG1.17', 'R-W', '30-2');
W('IG1.17', 'ECU.FC', 'R-W', '30-5');
C('F41', 'relay', 'Fuel pump relay (pump speed)', { tag: 'F41 FP relay', pins: '5:common 1:coil− 2:NC_(low) 3:NO_(high)', pg: ['efi'], ref: '30-2',
  links: [['5', '1', 'k'], ['5', '2', 's', '!self'], ['5', '3', 's', 'self']],
  note: 'Released: pump current goes through the fuel pump resistor (low speed). Energised by the ECU (FPR): resistor bypassed (high speed).' });
W('C8.4', 'F41.5', 'R-G', '30-2');
W('F41.1', 'IG6.15', 'W-R', '30-3');
W('IG6.15', 'ECU.FPR', 'W-R', '30-3');
C('F42', 'res', 'Fuel pump resistor', { tag: 'F42 resistor', pins: '1 2', pg: ['efi'], ref: '30-2', links: [['1', '2', 'c']] });
W('F41.2', 'F42.1', 'R-W', '30-2');
SP('sp_fp', ['efi', 'sensors'], '30-2');
W('F42.2', 'sp_fp', 'R-B', '30-2');
W('F41.3', 'sp_fp', 'R-B', '30-2');
W('sp_fp', 'IL1.13', 'R-B', '30-2');
W('IL1.13', 'Bd1.3', 'R-G', '30-2');
C('F35', 'motor', 'Fuel pump', { tag: 'F35 fuel pump', pins: '3:+ 6:−', pg: ['efi'], ref: '30-2', loc: 'In the main fuel tank', links: [['3', '6', 'L']] });
W('Bd1.3', 'F35.3', 'R-G', '30-2');
W('F35.6', 'Bd1.5', 'W-B', '30-3');
G('G_BF', 'floor panel centre', 'BODY', ['efi'], '30-3');
W('Bd1.5', 'G_BF.g', 'W-B', '30-3');

/* ISC valve, VSV fuel pressure up */
C('I1', 'act', 'ISC valve (idle speed control)', { tag: 'I1 ISC valve', pins: '2:+B 5:+B 1:ISC2 3:ISC4 4:ISC1 6:ISC3', pg: ['efi'], ref: '30-3',
  links: [['2', '1', 'L'], ['2', '3', 'L'], ['5', '4', 'L'], ['5', '6', 'L']] });
SP('sp_isc', ['efi'], '30-4');
W('sp_pb3', 'sp_isc', 'Y-R', '30-4');
W('sp_isc', 'I1.2', 'Y-R', '30-4');
W('sp_isc', 'I1.5', 'Y-R', '30-4');
W('I1.1', 'ECU.ISC2', 'R-B', '30-4');
W('I1.3', 'ECU.ISC4', 'L-Y', '30-4');
W('I1.4', 'ECU.ISC1', 'L-B', '30-4');
W('I1.6', 'ECU.ISC3', 'Y', '30-4', { check: 'Wire colour on ISC3 (I1 pin 6) is not printed clearly on the sheet.' });
C('V3', 'act', 'VSV for fuel pressure control', { tag: 'V3 VSV', pins: '1:+B 2:FPU', pg: ['efi'], ref: '30-4', links: [['1', '2', 'L']] });
W('sp_pb3', 'Ej2.1', 'Y-R', '30-4');
W('Ej2.1', 'V3.1', 'B', '30-4', { check: 'Colour between Ej2 and the VSV reads B on the sheet.' });
W('V3.2', 'Ej2.2', 'Y', '30-4');
W('Ej2.2', 'ECU.FPU', 'L-R', '30-4');

/* ECU grounds */
G('G_EC', 'engine block', 'ENG', ['efi', 'ign', 'sensors'], '30-6');
SP('sp_e1', ['efi', 'sensors'], '30-6');
W('ECU.E1', 'sp_e1', 'BR-B', '30-6');
W('sp_e1', 'G_EC.g', 'BR-B', '30-6');
SP('sp_e0', ['efi'], '30-6');
W('ECU.E01', 'sp_e0', 'BR', '30-6');
W('ECU.E02', 'sp_e0', 'BR', '30-6');
W('sp_e0', 'G_EC.g', 'BR', '30-6');
G('G_IE', 'left kick panel', 'BODY', ['efi'], '30-6');
W('ECU.E11', 'IG3.1', 'BR', '30-6');
W('IG3.1', 'G_IE.g', 'BR', '30-6');

/* ============================================================
 * ENGINE CONTROL 1FZ-FE  (sheet 30, second page) — ignition, injectors
 * ============================================================ */
/* injectors: IG2 B-R -> IG1 14 -> injectors pin 2 ; pin 1 -> ECU */
SP('sp_inj', ['ign'], '30-6');
W('sp_ig2', 'IG1.14', 'B-R', '30-6');
W('IG1.14', 'sp_inj', 'B-R', '30-6');
const INJ = [['I6', 1, 'W-L', 'N10'], ['I7', 2, 'W-R', 'N20'], ['I8', 3, 'W-G', 'N30'], ['I9', 4, 'Y', 'N40'], ['I10', 5, 'Y-R', 'N50'], ['I11', 6, 'Y-L', 'N60']];
for (const [id, n, col, t] of INJ) {
  C(id, 'inj', `Injector No.${n}`, { tag: `${id} inj ${n}`, pins: '2:+B 1:drive', pg: ['ign'], ref: '30-6', links: [['2', '1', 'L']] });
  W('sp_inj', id + '.2', 'B-R', '30-6');
  W(id + '.1', 'ECU.' + t, col, '30-6');
}

/* ignition coil and igniter */
C('I3', 'coil', 'Ignition coil', { tag: 'I3 coil', pins: '1:+ 2:−', pg: ['ign'], ref: '30-7', links: [['1', '2', 'L']] });
C('I2', 'module', 'Igniter', { tag: 'I2 igniter', pins: '3:+B 5:C_(coil−) 4:tach 2:IGT 1:IGF E:case', pg: ['ign'], ref: '30-7',
  links: [['3', 'E', 'L'], ['5', 'E', 'e', 'hot:I2.2', ['2', '3']], ['3', '1', 'e', 'hot:I2.2', ['2', '3']], ['5', '4', 'c2']], bond: 'BODY',
  note: 'The igniter ground is not drawn on the sheet (case ground). The tach output (B) follows the coil negative.' });
SP('sp_igr', ['ign'], '30-7');
W('sp_ig2', 'sp_igr', 'B-R', '30-7');
W('sp_igr', 'I2.3', 'B-R', '30-7');
W('sp_igr', 'EA2.7', 'B-R', '30-7');
W('EA2.7', 'I3.1', 'B-R', '30-7', { check: 'EWD label: "Y-R (*2), B-R (*7)". *2 = GCC/General, *7 = except Europe and Australia, so neither note names Australia. Confirm on the truck.' });
W('I3.2', 'EA2.8', 'B-W', '30-7');
W('EA2.8', 'I2.5', 'B-W', '30-7');
W('ECU.IGT', 'IG6.20', 'B-G', '30-7');
W('IG6.20', 'I2.2', 'B-G', '30-7');
W('I2.1', 'IG6.21', 'B-Y', '30-7');
W('IG6.21', 'ECU.IGF', 'B-Y', '30-7');
SP('sp_tach', ['ign', 'sensors'], '30-7');
W('I2.4', 'sp_tach', 'B', '30-7');
C('X_TACHO', 'stub', 'Tachometer (combination meter)', { tag: 'Tachometer', pins: 'in', pg: ['ign'], ref: '30-8' });
W('sp_tach', 'X_TACHO.in', 'B', '30-8');
C('N3', 'filter', 'Noise filter (ignition)', { tag: 'N3 filter', pins: '1 2', pg: ['ign'], ref: '30-8', links: [['1', '2', 'cap']] });
W('sp_tach', 'N3.1', 'B', '30-8');
C('J8', 'jc', 'Junction connector J8', { tag: 'J8', pins: 'A', pg: ['ign', 'lock'], ref: '30-8' });
W('N3.2', 'J8.A', 'W-B', '30-8');
G('G_ID', 'right kick panel', 'BODY', ['ign'], '30-8');
W('J8.A', 'G_ID.g', 'W-B', '30-8');

/* distributor pick-ups (shielded) */
C('D1', 'sensor', 'Distributor (NE and G pick-ups)', { tag: 'D1 distributor', pins: '1:NE 2:G1 3:G2 4:G−', pg: ['ign'], ref: '30-8',
  links: [['1', '4', 'pick'], ['2', '4', 'pick'], ['3', '4', 'pick']] });
W('D1.1', 'ECU.NE', 'W', '30-8');
W('D1.2', 'ECU.G1', 'R', '30-8');
W('D1.3', 'ECU.G2', 'G', '30-8');
W('D1.4', 'ECU.G-', 'L', '30-8');

/* ============================================================
 * ENGINE CONTROL — sensors, check connector, check engine light
 * ============================================================ */
/* check engine warning light: GAUGE 10A -> Y -> J1 -> lamp -> Y-R -> IG1 18 -> ECU W */
C('J1', 'jc', 'Junction connector J1', { tag: 'J1', pins: 'A', pg: ['sensors', 'pwin'], ref: '30-5' });
SP('sp_gauge', ['sensors', 'backup'], '30-5');
W('F_GAUGE.3', 'sp_gauge', 'Y', '30-5');
W('sp_gauge', 'J1.A', 'Y', '30-5');
C('CEL', 'lamp', 'Check engine warning light (combination meter)', { tag: 'Check engine', pins: '5H:C10(H)-5 5I:C12(I)-5', pg: ['sensors'], ref: '30-5', loc: 'Combination meter', links: [['5H', '5I', 'L']] });
W('J1.A', 'CEL.5H', 'Y', '30-5');
W('CEL.5I', 'IG1.18', 'Y-R', '30-5');
SP('sp_w', ['sensors'], '30-5');
W('IG1.18', 'sp_w', 'Y-R', '30-5');
W('sp_w', 'ECU.W', 'Y-R', '30-5', { note: 'ECU terminal W. On the sheet this wire passes through the first page (line D to line G).' });
C('C1', 'diag', 'Check connector', { tag: 'C1 check conn', pins: '2:W 1:FP 13:VF1 8:TE1 9:TE2 3:E1 12:+B 19:IG−', pg: ['sensors'], ref: '30-5', loc: 'Engine bay',
  note: 'Diagnosis: bridge TE1 to E1 with key ON to read codes on the check engine light. Bridge FP to +B to run the fuel pump.' });
W('sp_w', 'C1.2', 'Y-R', '30-5');
W('sp_fp', 'IG1.5', 'R-B', '30-5');
W('IG1.5', 'C1.1', 'R-B', '30-5');
W('ECU.VF', 'C1.13', 'G-L', '30-5');
W('ECU.TE1', 'C1.8', 'L', '30-5');
W('ECU.TE2', 'C1.9', 'L-O', '30-5');
W('C1.3', 'sp_e1', 'BR-B', '30-5');
SP('sp_pbH', ['sensors'], '30-5');
W('sp_pb4', 'sp_pbH', 'Y-R', '30-5');
W('sp_pbH', 'C1.12', 'Y-R', '30-5');
W('C1.19', 'IG6.1', 'B', '30-5');
W('IG6.1', 'sp_tach', 'B', '30-5');

/* air flow meter (RHD wiring through IG6) */
C('A12', 'sensor', 'Air flow meter', { tag: 'A12 AFM', pins: '1:+B 2:VG 3:THA 4:E2 E21:E21', pg: ['sensors'], ref: '30-6', links: [['1', 'E21', 'L']] });
W('sp_pbH', 'A12.1', 'Y-R', '30-6', { note: 'EWD line E, "Y-R (RHD)".' });
W('ECU.E21', 'IG6.9', 'BR', '30-6');
W('IG6.9', 'A12.E21', 'BR', '30-6', { check: 'The air flow meter pin number for E21 is not printed on the sheet.' });
W('ECU.VG', 'IG6.8', 'G', '30-6');
W('IG6.8', 'A12.2', 'G', '30-6');
W('ECU.THA', 'IG6.10', 'L-Y', '30-6');
W('IG6.10', 'A12.3', 'L-Y', '30-6');
SP('sp_e2', ['sensors'], '30-6');
W('ECU.E2', 'sp_e2', 'BR-B', '30-6');
W('sp_e2', 'IG6.11', 'BR-B', '30-6');
W('IG6.11', 'A12.4', 'BR-B', '30-6');
/* water temperature sensor */
C('E1S', 'sensor', 'EFI water temperature sensor', { tag: 'E1 water temp', pins: '2:THW 1:E2', pg: ['sensors'], ref: '30-6', links: [['2', '1', 'sense']] });
W('ECU.THW', 'E1S.2', 'R-W', '30-6');
W('E1S.1', 'sp_e2', 'BR-B', '30-6');
/* throttle position sensor */
C('T1', 'sensor', 'Throttle position sensor', { tag: 'T1 TPS', pins: '4:VC 3:VTA 2:IDL 1:E2', pg: ['sensors'], ref: '30-7', links: [['4', '1', 'sense'], ['2', '1', 'sw-idle']] });
SP('sp_vc', ['sensors'], '30-7');
W('ECU.VC', 'sp_vc', 'R-G', '30-7');
W('sp_vc', 'T1.4', 'R-G', '30-7');
W('T1.3', 'ECU.VTA', 'G-B', '30-7');
W('T1.2', 'ECU.IDL', 'G-W', '30-7');
SP('sp_e2b', ['sensors'], '30-7');
W('sp_e2', 'sp_e2b', 'BR-B', '30-7');
W('T1.1', 'sp_e2b', 'BR-B', '30-7');
/* variable resistor (idle CO adjust) — *9 except Europe; Australia pins on IG6 (*5) */
C('V13', 'sensor', 'Variable resistor (idle mixture)', { tag: 'V13 var. res.', pins: '1:E2 2:VC 3:VAF', pg: ['sensors'], ref: '30-7', links: [['2', '1', 'sense']] });
W('sp_e2b', 'IG6.16', 'BR-B', '30-7');
W('IG6.16', 'V13.1', 'BR-B', '30-7');
W('sp_vc', 'IG6.14', 'R-G', '30-7');
W('IG6.14', 'V13.2', 'R-G', '30-7');
W('ECU.VAF', 'IG6.13', 'Y', '30-7');
W('IG6.13', 'V13.3', 'Y', '30-7');
/* knock sensors (shielded) */
C('K1', 'sensor', 'Knock sensor No.1', { tag: 'K1 knock', pins: '1', pg: ['sensors'], ref: '30-8', bond: 'ENG' });
C('K2', 'sensor', 'Knock sensor No.2', { tag: 'K2 knock', pins: '1', pg: ['sensors'], ref: '30-8', bond: 'ENG' });
W('ECU.KNK1', 'K1.1', 'W', '30-8');
W('ECU.KNK2', 'K2.1', 'L-W', '30-8');
/* inputs from other systems */
C('X_SPD', 'stub', 'Speed signal (combination meter)', { tag: 'Speed signal', pins: 'out', pg: ['sensors'], ref: '30-6' });
W('X_SPD.out', 'IG6.12', 'L-W', '30-6');
W('IG6.12', 'ECU.SPD', 'L-W', '30-6');
W('sp_stop2', 'IG6.17', 'G-W', '30-8', { note: 'From the stop light switch (sheet 26).' });
W('IG6.17', 'ECU.STP', 'G-W', '30-8');

/* ============================================================
 * HEADLIGHTS (sheet 12, except Europe) — Australia: switch grounds
 * reach the relays through the light retainer relay (sheet 39-4)
 * ============================================================ */
SP('sp_hd', ['head'], '12-1');
W('FL_MAIN.1', 'sp_hd', 'W', '12-1', { note: '1FZ-FE: fed straight from FL MAIN (EWD "W (1FZ-FE)").' });
C('R_HEAD', 'relay', 'Headlight relay', { tag: 'HEAD relay', pins: '3:coil+ 4:coil− 1:B_in 2:B_out', pg: ['head'], ref: '12-1', loc: 'Relay block No.2',
  links: [['3', '4', 'k'], ['1', '2', 's', 'self']] });
W('sp_hd', 'R_HEAD.3', 'W', '12-1');
W('sp_hd', 'R_HEAD.1', 'W', '12-1');
C('RB2_HD', 'bus', 'Relay block No.2 headlight fuse input', { tag: 'R/B2 pin 1', pins: 'B', pg: ['head'], ref: '12-2', loc: 'Relay block No.2' });
W('R_HEAD.2', 'RB2_HD.B', 'R-Y', '12-2');
C('F_HDL', 'fuse', '15A HEAD (LH) fuse', { tag: 'HEAD LH 15A', pins: '1:in 3:out', pg: ['head'], ref: '12-3', loc: 'Relay block No.2', links: [['1', '3', 'c']] });
C('F_HDR', 'fuse', '15A HEAD (RH) fuse', { tag: 'HEAD RH 15A', pins: '1:in 2:out', pg: ['head'], ref: '12-4', loc: 'Relay block No.2', links: [['1', '2', 'c']] });
W('RB2_HD.B', 'F_HDL.1', 'BUS', '12-3');
W('RB2_HD.B', 'F_HDR.1', 'BUS', '12-4');
SP('sp_hl', ['head'], '12-3');
SP('sp_hr', ['head'], '12-4');
W('F_HDL.3', 'sp_hl', 'R-L', '12-3');
W('F_HDR.2', 'sp_hr', 'R-W', '12-4');
C('H5', 'lamp2', 'Headlight LH No.1 (outer, low and high)', { tag: 'H5 head LH1', pins: '3:+ 1:low 2:high', pg: ['head'], ref: '12-3', links: [['3', '1', 'L'], ['3', '2', 'L']] });
C('H7', 'lamp', 'Headlight LH No.2 (inner, high)', { tag: 'H7 head LH2', pins: '3:+ 2:high', pg: ['head'], ref: '12-3', links: [['3', '2', 'L']] });
C('H6', 'lamp2', 'Headlight RH No.1 (outer, low and high)', { tag: 'H6 head RH1', pins: '3:+ 1:low 2:high', pg: ['head'], ref: '12-4', links: [['3', '1', 'L'], ['3', '2', 'L']] });
C('H8', 'lamp', 'Headlight RH No.2 (inner, high)', { tag: 'H8 head RH2', pins: '3:+ 2:high', pg: ['head'], ref: '12-4', links: [['3', '2', 'L']] });
W('sp_hl', 'H5.3', 'R-L', '12-3'); W('sp_hl', 'H7.3', 'R-L', '12-3');
W('sp_hr', 'H6.3', 'R-W', '12-4'); W('sp_hr', 'H8.3', 'R-W', '12-4');
/* high beam return R-Y */
SP('sp_hi1', ['head'], '12-3'); SP('sp_hi2', ['head'], '12-3'); SP('sp_hi3', ['head'], '12-4');
W('H5.2', 'sp_hi1', 'R-Y', '12-3');
W('sp_hi1', 'sp_hi2', 'R-Y', '12-3');
W('H7.2', 'sp_hi2', 'R-Y', '12-3');
W('sp_hi2', 'sp_hi3', 'R-Y', '12-4');
W('H6.2', 'sp_hi3', 'R-Y', '12-4');
W('sp_hi3', 'H8.2', 'R-Y', '12-4');
W('sp_hi1', 'EA9.3', 'R-Y', '12-2');
W('EA9.3', 'SW_DIM.12', 'R-Y', '12-2');
/* low beam return R-G */
SP('sp_lo1', ['head'], '12-3'); SP('sp_lo2', ['head'], '12-3');
W('H5.1', 'sp_lo1', 'R-G', '12-3');
W('H6.1', 'sp_lo1', 'R-G', '12-4');
W('sp_lo1', 'EA9.4', 'R-G', '12-3');
W('EA9.4', 'sp_lo2', 'R-G', '12-3');
W('sp_lo2', 'SW_DIM.3', 'R-G', '12-2');
C('HBI', 'lamp', 'High beam indicator light (combination meter)', { tag: 'High beam ind.', pins: '5A:C11(A)-5 1B:C12(B)-1', pg: ['head'], ref: '12-3', loc: 'Combination meter', links: [['5A', '1B', 'L']], weak: 1,
  note: 'Lights when the low beam wire is not grounded: current flows through the low beam filaments and this bulb to ground.' });
W('sp_lo2', 'HBI.5A', 'R-G', '12-3');
C('J7', 'jc', 'Junction connector J7', { tag: 'J7', pins: 'A', pg: ['head', 'turn', 'wiper'], ref: '12-3' });
W('HBI.1B', 'J7.A', 'W-B', '12-3');
SP('sp_gJ7', ['head', 'turn', 'wiper'], '12-4');
W('J7.A', 'sp_gJ7', 'W-B', '12-4');
G('G_ID', 'right kick panel', 'BODY', ['head'], '12-4');
W('sp_gJ7', 'G_ID.g', 'W-B', '12-4');
G('G_IE', 'left kick panel', 'BODY', ['head'], '12-4');
W('sp_gJ7', 'G_IE.g', 'W-B', '12-4');
/* combination switch: light control and dimmer (connector C15) */
C('SW_LIGHT', 'sw', 'Light control switch (combination switch)', { tag: 'Light SW (C15)', pins: '2:T 13:H 11:EL', pg: ['head', 'tail'], ref: '12-1', loc: 'Combination switch (C15)',
  links: [['2', '11', 's', 'light:TAIL,HEAD'], ['13', '11', 's', 'light:HEAD']] });
C('SW_DIM', 'sw', 'Dimmer switch (combination switch)', { tag: 'Dimmer SW (C15)', pins: '14:HF 12:HU 3:HL 9:ED', pg: ['head'], ref: '12-2', loc: 'Combination switch (C15)',
  links: [['12', '9', 's', 'dim:HI,FLASH'], ['3', '9', 's', 'dim:LO'], ['14', '9', 's', 'dim:FLASH']] });
SP('sp_gC15', ['head', 'tail'], '12-2');
W('SW_LIGHT.11', 'sp_gC15', 'W-B', '12-2');
W('SW_DIM.9', 'sp_gC15', 'W-B', '12-2');
W('sp_gC15', 'G_ID.g', 'W-B', '12-2');
/* head relay coil ground: R-W -> EA1 11 -> dimmer HF (flash) and diode D22 -> light retainer relay */
W('R_HEAD.4', 'EA1.11', 'R-W', '12-1');
SP('sp_hrw', ['head'], '12-2');
W('EA1.11', 'sp_hrw', 'R-W', '12-2');
W('sp_hrw', 'SW_DIM.14', 'R-W', '12-2');
C('D22', 'diode', 'Diode (light auto turn off)', { tag: 'D22 diode', pins: '1:anode_(HEAD_relay) 2:cathode_(HRLY)', pg: ['head'], ref: '39-4', links: [['1', '2', 'd']] });
W('sp_hrw', 'D22.1', 'R-W', '39-4');
SP('sp_hrly', ['head'], '39-4');
W('D22.2', 'sp_hrly', 'R-L', '39-4');
W('sp_hrly', 'L4.7', 'R-L', '39-4');
C('X_HLC', 'stub', 'Headlight cleaner switch (if fitted)', { tag: 'Headlight cleaner SW', pins: 'out', pg: ['head'], ref: '39-4' });
W('X_HLC.out', 'sp_hrly', 'R-L', '39-4');
/* light retainer relay L4 (Australia) */
C('L4', 'module', 'Light retainer relay (light auto turn off)', { tag: 'L4 retainer', pins: '1:IG 6:B 8:TRLY 2:T 3:H 5:DCTY 7:HRLY', pg: ['head', 'tail'], ref: '39-4',
  links: [['7', '3', 'e', 'retain', ['6']], ['8', '2', 'e', 'retain', ['6']]],
  note: 'Passes the light switch ground to the head and tail relay coils. With the key off and the front RH door open, it switches the lights off. Internal circuit is not shown in the EWD; this is a model.' });
W('L4.3', 'SW_LIGHT.13', 'B-O', '39-4');
W('L4.2', 'SW_LIGHT.2', 'B-L', '39-4');
C('F_ECUIG', 'fuse', '15A ECU-IG fuse', { tag: 'ECU-IG 15A', pins: '1:in 3:out', pg: ['power', 'head'], ref: '39-4', loc: 'Fuse block (connector F26)', links: [['1', '3', 'c']] });
C('F_ECUB', 'fuse', '10A ECU-B fuse', { tag: 'ECU-B 10A', pins: '1:in 2:out', pg: ['power', 'head'], ref: '39-4', loc: 'Fuse block (connector F26)', links: [['1', '2', 'c']] });
W('JB_IG1.B', 'F_ECUIG.1', 'BUS', '39-4');
C('JB_BATT', 'bus', 'Fuse block battery bus bar (W feed)', { tag: 'BATT bus', pins: 'B', pg: ['power'], ref: '39-1', loc: 'Fuse block (F26)',
  check: 'The W feed reaches the fuse block from FL MAIN through inline connector EA7; the pin number was not read. STOP and ECU-B are both drawn on a W feed.' });
W('FL_MAIN.1', 'JB_BATT.B', 'W', '39-1');
W('JB_BATT.B', 'F_ECUB.1', 'BUS', '39-4');
W('F_ECUIG.3', 'L4.1', 'B-W', '39-4');
W('F_ECUB.2', 'L4.6', 'B-R', '39-4');
C('X_DOOR', 'sw', 'Door courtesy switch, front RH', { tag: 'Door SW FR RH', pins: '1:DCTY E:case', pg: ['head', 'lock'], ref: '13-4', links: [['1', 'E', 's', 'door']], bond: 'BODY', note: 'Closed (grounds DCTY) when the door is open. Details on sheet 13, not transcribed.' });
W('L4.5', 'X_DOOR.1', 'R-G', '39-4');

/* ============================================================
 * TAILLIGHTS (sheet 28, RHD) — Australia: relay coil ground via L4 TRLY
 * Back door: drawn for swing-out doors (*12); lift-gate trucks differ.
 * ============================================================ */
C('R_TAIL', 'relay', 'Taillight relay', { tag: 'TAIL relay', pins: '2:B_and_coil+ 1:coil− 3:out', pg: ['tail'], ref: '28-1', loc: 'Relay block No.1',
  links: [['2', '1', 'k'], ['2', '3', 's', 'self']] });
W('FL_MAIN.1', 'EA7.6', 'W', '28-1');
W('EA7.6', 'R_TAIL.2', 'W', '28-1');
W('R_TAIL.1', 'L4.8', 'R', '28-1', { note: 'Australia: to the light retainer relay TRLY (other markets: straight to the light switch T).' });
C('F_TAIL', 'fuse', '15A TAIL fuse', { tag: 'TAIL 15A', pins: '1:in 2:out', pg: ['tail'], ref: '28-1', loc: 'Fuse block (connector F26)', links: [['1', '2', 'c']] });
W('R_TAIL.3', 'F_TAIL.1', 'R', '28-1');
SP('sp_tail', ['tail'], '28-2');
W('F_TAIL.2', 'sp_tail', 'G', '28-2');
/* front clearance (parking) lights */
SP('sp_tf', ['tail'], '28-2');
W('sp_tail', 'EA9.7', 'G', '28-2');
W('EA9.7', 'sp_tf', 'G', '28-2');
C('F1', 'lamp', 'Front clearance light LH', { tag: 'F1 clear. LH', pins: '2:+ 3:−', pg: ['tail'], ref: '28-2', links: [['2', '3', 'L']] });
C('F2', 'lamp', 'Front clearance light RH', { tag: 'F2 clear. RH', pins: '2:+ 3:−', pg: ['tail'], ref: '28-2', links: [['2', '3', 'L']] });
W('sp_tf', 'F1.2', 'G', '28-2'); W('sp_tf', 'F2.2', 'G', '28-2');
G('G_EB', 'left front fender', 'BODY', ['tail'], '28-2');
G('G_EA', 'right front fender', 'BODY', ['tail', 'turn'], '28-2');
W('F1.3', 'G_EB.g', 'W-B', '28-2');
W('F2.3', 'G_EA.g', 'W-B', '28-2');
/* rear: taillights, trailer socket, licence plate light */
SP('sp_tr1', ['tail'], '28-2'); SP('sp_tr2', ['tail', 'stop'], '28-2');
W('sp_tail', 'IL1.7', 'G', '28-2');
W('IL1.7', 'sp_tr1', 'G', '28-2');
W('sp_tr1', 'BQ1.4', 'G', '28-2');
W('BQ1.4', 'sp_tr2', 'G', '28-2');
C('R17', 'lamp2', 'Rear combination light LH (tail, stop, turn, back-up)', { tag: 'R17 rear LH', pins: '3:tail 6:stop 2:turn 1:back-up 5:−', pg: ['tail', 'stop', 'turn', 'backup'], ref: '28-2', links: [['3', '5', 'L'], ['6', '5', 'L'], ['2', '5', 'L'], ['1', '5', 'L']] });
C('R18', 'lamp2', 'Rear combination light RH (tail, stop, turn, back-up)', { tag: 'R18 rear RH', pins: '3:tail 6:stop 2:turn 1:back-up 5:−', pg: ['tail', 'stop', 'turn', 'backup'], ref: '28-2', links: [['3', '5', 'L'], ['6', '5', 'L'], ['2', '5', 'L'], ['1', '5', 'L']] });
W('sp_tr2', 'R17.3', 'G', '28-2');
W('sp_tr2', 'R18.3', 'G', '28-2');
C('T14', 'socket', 'Trailer socket', { tag: 'T14 trailer', pins: 'A1:A-1_tail B2:B-2_stop B3:B-3_back-up A3:A-3_ground', pg: ['tail', 'stop', 'backup'], ref: '28-2' });
W('sp_tr2', 'T14.A1', 'G', '28-2');
G('G_BG', 'back panel centre', 'BODY', ['tail', 'stop', 'turn', 'backup'], '28-2');
SP('sp_gbg', ['tail', 'stop', 'turn', 'backup'], '28-2');
W('R17.5', 'sp_gbg', 'W-B', '28-2');
W('R18.5', 'sp_gbg', 'W-B', '28-2');
W('sp_gbg', 'G_BG.g', 'W-B', '28-2');
W('T14.A3', 'G_BG.g', 'W-B', '28-2');
C('L2', 'lamp', 'Licence plate light', { tag: 'L2 licence', pins: '2:+ 1:−', pg: ['tail'], ref: '28-2', links: [['2', '1', 'L']] });
W('sp_tr1', 'BU1.1', 'G', '28-2', { check: 'Swing-out back doors (*12). Lift-gate trucks feed this lamp through Bc1 pin 3 instead.' });
W('BU1.1', 'L2.2', 'G', '28-2');
SP('sp_bu4', ['tail', 'wiper'], '28-2');
W('L2.1', 'sp_bu4', 'W-B', '28-2');
W('sp_bu4', 'BU1.4', 'W-B', '28-2');
W('BU1.4', 'G_BG.g', 'W-B', '28-2', { check: 'Sheet 28 takes BU1 pin 4 to ground BG (back panel centre). Sheet 36 takes the same pin to ground BF (floor panel centre). Both are body grounds.' });
/* illumination (dash, switches) — not transcribed in detail */
C('X_ILLUM', 'stub', 'Panel and switch illumination (sheet 28, not transcribed)', { tag: 'Illumination', pins: 'in', pg: ['tail'], ref: '28-3' });
W('sp_tail', 'IL2.15', 'G', '28-3');
W('IL2.15', 'X_ILLUM.in', 'G', '28-3');

/* ============================================================
 * STOP LIGHTS (sheet 26) — swing-out back door (except tail gate)
 * ============================================================ */
C('F_STOP', 'fuse', '10A STOP fuse', { tag: 'STOP 10A', pins: '1:in 2:out', pg: ['stop', 'power'], ref: '26-6', loc: 'Fuse block (connector F26)', links: [['1', '2', 'c']] });
W('JB_BATT.B', 'F_STOP.1', 'BUS', '26-6');
C('S14', 'sw', 'Stop light switch', { tag: 'S14 stop SW', pins: '2:in 1:out', pg: ['stop'], ref: '26-6', links: [['2', '1', 's', 'brake']] });
W('F_STOP.2', 'S14.2', 'G-O', '26-6');
SP('sp_stop2', ['stop', 'sensors'], '26-6');
W('S14.1', 'sp_stop2', 'G-W', '26-6');
C('X_STP', 'stub', 'ABS ECU / cruise control (brake signal)', { tag: 'ABS / cruise ECU', pins: 'in', pg: ['stop'], ref: '26-6' });
W('sp_stop2', 'X_STP.in', 'G-W', '26-6');
SP('sp_stop3', ['stop'], '26-7');
W('sp_stop2', 'IL1.2', 'G-W', '26-7');
W('IL1.2', 'sp_stop3', 'G-W', '26-7');
SP('sp_stop4', ['stop'], '26-7');
W('sp_stop3', 'BQ1.3', 'G-W', '26-7');
W('BQ1.3', 'sp_stop4', 'G-W', '26-7');
W('sp_stop4', 'R17.6', 'G-W', '26-7');
W('sp_stop4', 'R18.6', 'G-W', '26-7');
W('sp_stop4', 'T14.B2', 'G-W', '26-7');
C('H17', 'lamp', 'High mounted stop light', { tag: 'H17 high stop', pins: '1:+ 2:−', pg: ['stop'], ref: '26-8', links: [['1', '2', 'L']] });
W('sp_stop3', 'BX1.3', 'G-W', '26-8', { check: 'Swing-out back doors: BX1 and Bs1. Tail-gate trucks use BT1 and BV2 and ground at BF.' });
W('BX1.3', 'Bs1.1', 'G-W', '26-8');
W('Bs1.1', 'H17.1', 'G-W', '26-8');
W('H17.2', 'Bs1.2', 'W-B', '26-8');
SP('sp_bx1', ['stop', 'wiper'], '26-8');
W('Bs1.2', 'sp_bx1', 'W-B', '26-8');
W('sp_bx1', 'BX1.1', 'W-B', '26-8');
W('BX1.1', 'G_BG.g', 'W-B', '26-8');

/* ============================================================
 * TURN SIGNAL AND HAZARD (sheet 14, cols 1-3)
 * ============================================================ */
C('F_TURN', 'fuse', '7.5A TURN fuse', { tag: 'TURN 7.5A', pins: '1:in 2:out', pg: ['turn'], ref: '14-2', loc: 'Fuse block (connector F26)', links: [['1', '2', 'c']] });
W('JB_IG1.B', 'F_TURN.1', 'BUS', '14-2');
C('F_HAZ', 'fuse', '15A HAZ-HORN fuse', { tag: 'HAZ-HORN 15A', pins: '1:in 2:out', pg: ['turn', 'horn', 'power'], ref: '14-3', loc: 'Relay block No.2', links: [['1', '2', 'c']] });
W('PJB.2', 'F_HAZ.1', 'W', '14-3');
SP('sp_haz', ['turn', 'horn'], '14-3');
W('F_HAZ.2', 'sp_haz', 'G-O', '14-3');
C('H11', 'sw', 'Hazard warning switch', { tag: 'H11 hazard SW', pins: '10:B1 7:F 8:B2 5:TL 9:TB 6:TR', pg: ['turn'], ref: '14-2',
  links: [['10', '7', 's', '!hazard'], ['8', '7', 's', 'hazard'], ['9', '5', 's', 'hazard'], ['9', '6', 's', 'hazard']],
  note: 'OFF: B1–F (TURN fuse feeds the flasher). ON: B2–F (HAZ-HORN fuse feeds the flasher) and TB–TL–TR (both sides flash).' });
W('F_TURN.2', 'IH1.8', 'G-W', '14-2');
W('IH1.8', 'H11.10', 'G-W', '14-2');
W('sp_haz', 'EA1.2', 'G-O', '14-3');
W('EA1.2', 'IH1.18', 'G-O', '14-2');
W('IH1.18', 'H11.8', 'G-O', '14-2');
C('FLSH', 'flasher', 'Turn signal flasher', { tag: 'Flasher', pins: '2:B 1:L 3:E', pg: ['turn'], ref: '14-1', loc: 'Relay block No.1',
  links: [['2', '3', 'L'], ['2', '1', 'e', 'flash', ['2']]] });
W('H11.7', 'IH1.7', 'G-R', '14-2');
W('IH1.7', 'FLSH.2', 'G-R', '14-1');
C('J2', 'jc', 'Junction connector J2', { tag: 'J2', pins: 'A', pg: ['turn', 'pwin', 'lock'], ref: '14-1' });
W('FLSH.3', 'J2.A', 'W-B', '14-1');
SP('sp_gJ2', ['turn', 'pwin', 'lock'], '14-1');
W('J2.A', 'sp_gJ2', 'W-B', '14-1');
G('G_ID', 'right kick panel', 'BODY', ['turn'], '14-1');
G('G_IE', 'left kick panel', 'BODY', ['turn'], '14-1');
W('sp_gJ2', 'G_ID.g', 'W-B', '14-1');
W('sp_gJ2', 'G_IE.g', 'W-B', '14-1');
SP('sp_fl', ['turn'], '14-2');
W('FLSH.1', 'sp_fl', 'G', '14-2');
C('SW_TURN', 'sw', 'Turn signal switch (combination switch)', { tag: 'Turn SW (C15)', pins: '1:common 5:LH 8:RH', pg: ['turn'], ref: '14-2', loc: 'Combination switch (C15)',
  links: [['1', '5', 's', 'turn:L'], ['1', '8', 's', 'turn:R']] });
W('sp_fl', 'SW_TURN.1', 'G', '14-2');
W('sp_fl', 'IH1.16', 'G', '14-2');
W('IH1.16', 'H11.9', 'G', '14-2');
/* left side G-B */
SP('sp_L', ['turn'], '14-2'); SP('sp_L2', ['turn'], '14-2');
W('H11.5', 'IH1.17', 'G-B', '14-2');
W('IH1.17', 'sp_L', 'G-B', '14-2');
W('SW_TURN.5', 'sp_L', 'G-B', '14-2');
W('sp_L', 'sp_L2', 'G-B', '14-2');
C('F3', 'lamp', 'Front side turn signal light LH', { tag: 'F3 side LH', pins: '1:+ 2:−', pg: ['turn'], ref: '14-1', links: [['1', '2', 'L']] });
C('F5', 'lamp', 'Front turn signal light LH', { tag: 'F5 front LH', pins: '1:+ 2:−', pg: ['turn'], ref: '14-1', links: [['1', '2', 'L']] });
W('sp_L2', 'F3.1', 'G-B', '14-1');
W('F3.2', 'G_IE.g', 'W-B', '14-1');
W('sp_L2', 'EA1.7', 'G-B', '14-1');
W('EA1.7', 'F5.1', 'G-B', '14-1');
G('G_EB', 'left front fender', 'BODY', ['turn'], '14-1');
W('F5.2', 'G_EB.g', 'W-B', '14-1');
C('T15', 'socket', 'Trailer socket, turn signal type (T15/T16)', { tag: 'T15/T16', pins: 'A2:T15-2_LH B2:T16-2_LH A1:T15-1_RH B1:T16-1_RH', pg: ['turn'], ref: '14-2',
  links: [['A2', 'B2', 'c'], ['A1', 'B1', 'c']], note: 'Except Europe: the rear turn wires pass through these connectors.' });
W('sp_L', 'IL1.20', 'G-B', '14-2');
W('IL1.20', 'BQ1.9', 'G-B', '14-2');
W('BQ1.9', 'T15.A2', 'G-B', '14-2');
W('T15.B2', 'R17.2', 'G-B', '14-2');
C('TI', 'lamp2', 'Turn indicator lights (combination meter)', { tag: 'Turn ind.', pins: '7:LH_(C12-7) 8:RH_(C12-8) 1:−_(C12-1)', pg: ['turn'], ref: '14-4', loc: 'Combination meter',
  links: [['7', '1', 'L'], ['8', '1', 'L']] });
W('sp_L', 'TI.7', 'G-B', '14-4');
W('TI.1', 'J7.A', 'W-B', '14-4');
/* right side G-Y */
SP('sp_R', ['turn'], '14-2'); SP('sp_R2', ['turn'], '14-3');
W('H11.6', 'IH1.6', 'G-Y', '14-2');
W('IH1.6', 'sp_R', 'G-Y', '14-2');
W('SW_TURN.8', 'sp_R', 'G-Y', '14-2');
W('sp_R', 'sp_R2', 'G-Y', '14-3');
C('F4', 'lamp', 'Front side turn signal light RH', { tag: 'F4 side RH', pins: '1:+ 2:−', pg: ['turn'], ref: '14-3', links: [['1', '2', 'L']] });
C('F6', 'lamp', 'Front turn signal light RH', { tag: 'F6 front RH', pins: '1:+ 2:−', pg: ['turn'], ref: '14-3', links: [['1', '2', 'L']] });
W('sp_R2', 'F4.1', 'G-Y', '14-3');
W('F4.2', 'J2.A', 'W-B', '14-3', { note: 'RHD: through J2 to the kick panel grounds.' });
W('sp_R2', 'EA1.8', 'G-Y', '14-3');
W('EA1.8', 'F6.1', 'G-Y', '14-3');
G('G_EA', 'right front fender', 'BODY', ['turn'], '14-3');
W('F6.2', 'G_EA.g', 'W-B', '14-3');
W('sp_R', 'IL1.21', 'G-Y', '14-3');
W('IL1.21', 'BQ1.10', 'G-Y', '14-3');
W('BQ1.10', 'T15.A1', 'G-Y', '14-3');
W('T15.B1', 'R18.2', 'G-Y', '14-3');
W('sp_R2', 'TI.8', 'G-Y', '14-4');

/* ============================================================
 * HORN (sheet 14, col 4)
 * ============================================================ */
C('R_HORN', 'relay', 'Horn relay', { tag: 'HORN relay', pins: '2:B_and_coil+ 1:coil− 3:out', pg: ['horn'], ref: '14-4', loc: 'Relay block No.2',
  links: [['2', '1', 'k'], ['2', '3', 's', 'self']] });
W('sp_haz', 'R_HORN.2', 'G-O', '14-4');
C('SW_HORN', 'sw', 'Horn switch (combination switch)', { tag: 'Horn SW (C15)', pins: '10:horn E:ground', pg: ['horn'], ref: '14-4', loc: 'Steering wheel pad', links: [['10', 'E', 's', 'horn']], bond: 'BODY' });
W('R_HORN.1', 'EA1.1', 'G-R', '14-4');
W('EA1.1', 'SW_HORN.10', 'G-R', '14-4');
SP('sp_horn', ['horn'], '14-4');
W('R_HORN.3', 'sp_horn', 'G-W', '14-4');
C('H9', 'horn', 'Horn, high', { tag: 'H9 horn high', pins: '1:+ E:case', pg: ['horn'], ref: '14-4', links: [['1', 'E', 'L']], bond: 'BODY' });
C('H10', 'horn', 'Horn, low', { tag: 'H10 horn low', pins: '1:+ E:case', pg: ['horn'], ref: '14-4', links: [['1', 'E', 'L']], bond: 'BODY' });
W('sp_horn', 'H9.1', 'G-W', '14-4');
W('sp_horn', 'H10.1', 'G-W', '14-4');

/* ============================================================
 * BACK-UP LIGHTS (sheet 23, M/T)
 * ============================================================ */
C('B1', 'sw', 'Back-up light switch (M/T)', { tag: 'B1 back-up SW', pins: '2:in 1:out', pg: ['backup'], ref: '23-5', links: [['2', '1', 's', 'reverse']] });
W('sp_gauge', 'EB1.3', 'Y', '23-5', { check: 'The Y feed enters sheet 23 from the previous page; it is shown here from the 10A GAUGE fuse (Y). The source on the previous page was not read.' });
W('EB1.3', 'B1.2', 'Y', '23-5');
W('B1.1', 'EB1.5', 'R-B', '23-5');
W('EB1.5', 'IG1.7', 'R-B', '23-5');
W('IG1.7', 'IL1.19', 'R-B', '23-5');
W('IL1.19', 'BQ1.14', 'R-B', '23-5');
SP('sp_bu', ['backup'], '23-5');
W('BQ1.14', 'sp_bu', 'R-B', '23-5');
W('sp_bu', 'R17.1', 'R-B', '23-5');
W('sp_bu', 'R18.1', 'R-B', '23-5');
W('sp_bu', 'T14.B3', 'R-B', '23-5');

/* ============================================================
 * FRONT WIPER AND WASHER (sheet 36, 1FZ-FE)
 * ============================================================ */
C('F_WIPER', 'fuse', '20A WIPER fuse', { tag: 'WIPER 20A', pins: '1:in 2:out', pg: ['wiper'], ref: '36-1', loc: 'Fuse block (connector F26)', links: [['1', '2', 'c']] });
W('JB_IG1.B', 'F_WIPER.1', 'BUS', '36-1');
SP('sp_wip', ['wiper'], '36-2'); SP('sp_wip2', ['wiper'], '36-2'); SP('sp_wip3', ['wiper'], '36-3');
W('F_WIPER.2', 'sp_wip', 'L', '36-2');
C('SW_FWIP', 'sw', 'Front wiper and washer switch (combination switch, with INT relay)', { tag: 'Front wiper SW (C16)', pins: '18:B 4:S 7:+1 13:+2 16:E 8:W', pg: ['wiper'], ref: '36-2', loc: 'Combination switch (C16)',
  links: [['18', '7', 's', 'fw:LO'], ['18', '13', 's', 'fw:HI'], ['4', '7', 's', 'fw:OFF,INT'], ['18', '7', 'e', 'fw:INT&gnd:SW_FWIP.16', ['18', '16']], ['8', '16', 's', 'fwash']],
  note: 'LOW: B–+1. HIGH: B–+2. OFF and INT: S–+1 so the motor runs on to park. INT: the built-in relay pulses B to +1. WASHER: W–E.' });
W('sp_wip', 'SW_FWIP.18', 'L', '36-2');
C('F8', 'motor', 'Front wiper motor', { tag: 'F8 front wiper', pins: '6:+B 5:S_(park) 3:+1_low 2:+2_high 1:E', pg: ['wiper'], ref: '36-2',
  links: [['3', '1', 'L'], ['2', '1', 'L'], ['6', '5', 's', 'fw:LO,HI,INT']], note: 'Park (cam) switch: +B to S while the arms are away from park.' });
W('sp_wip', 'F8.6', 'L', '36-2');
W('SW_FWIP.4', 'F8.5', 'LG', '36-2');
W('SW_FWIP.7', 'F8.3', 'L-R', '36-2');
W('SW_FWIP.13', 'F8.2', 'L-Y', '36-2');
G('G_IE', 'left kick panel', 'BODY', ['wiper'], '36-2');
W('F8.1', 'G_IE.g', 'W-B', '36-2');
SP('sp_wg', ['wiper'], '36-2');
W('SW_FWIP.16', 'sp_wg', 'W-B', '36-2');
W('sp_wg', 'J7.A', 'W-B', '36-2');
/* washer pump, change valve, diodes */
W('sp_wip', 'sp_wip2', 'L', '36-2');
C('W13', 'motor', 'Washer motor', { tag: 'W13 washer', pins: '2:+ 1:−', pg: ['wiper'], ref: '36-2', links: [['2', '1', 'L']] });
W('sp_wip2', 'EA3.4', 'L', '36-2');
W('EA3.4', 'W13.2', 'L', '36-2');
W('W13.1', 'EA3.5', 'L-B', '36-2');
SP('sp_wsh', ['wiper'], '36-2');
W('EA3.5', 'sp_wsh', 'L-B', '36-2');
C('D20', 'diode', 'Diode (front washer)', { tag: 'D20 diode', pins: '1:anode 2:cathode', pg: ['wiper'], ref: '36-2', links: [['1', '2', 'd']] });
C('D21', 'diode', 'Diode (rear washer)', { tag: 'D21 diode', pins: '1:anode 2:cathode', pg: ['wiper'], ref: '36-2', links: [['1', '2', 'd']] });
W('sp_wsh', 'D20.1', 'L-B', '36-2');
W('D20.2', 'SW_FWIP.8', 'L-W', '36-2');
W('sp_wsh', 'D21.1', 'L-B', '36-2');
C('W12', 'act', 'Washer change valve (front / rear)', { tag: 'W12 valve', pins: '1:+ 2:−', pg: ['wiper'], ref: '36-2', links: [['1', '2', 'L']] });
W('sp_wip2', 'sp_wip3', 'L', '36-3');
W('sp_wip3', 'W12.1', 'L', '36-2');
SP('sp_rwsh', ['wiper'], '36-3');
W('W12.2', 'sp_rwsh', 'L-O', '36-2');
W('D21.2', 'sp_rwsh', 'L-O', '36-2');

/* ============================================================
 * REAR WIPER AND WASHER (sheet 36, swing-out back doors)
 * ============================================================ */
C('SW_RWIP', 'sw', 'Rear wiper and washer switch (combination switch)', { tag: 'Rear wiper SW (C16)', pins: '1:L 10:C 16:E 2:W', pg: ['wiper'], ref: '36-3', loc: 'Combination switch (C16)',
  links: [['1', '16', 's', 'rw:ON'], ['10', '16', 's', 'rw:INT'], ['2', '16', 's', 'rwash']] });
W('sp_rwsh', 'SW_RWIP.2', 'L-O', '36-3');
W('SW_RWIP.16', 'sp_wg', 'W-B', '36-3');
C('R39', 'module', 'Rear wiper relay (swing-out doors)', { tag: 'R39 rear wiper relay', pins: '1:+B 5:LOW_in 6:INT_in 7:motor_LH 3:park_LH 4:motor_RH 2:park_RH', pg: ['wiper'], ref: '36-4',
  links: [['1', '7', 'e', 'gnd:R39.5|gnd:R39.6', ['1']], ['1', '4', 'e', 'gnd:R39.5|gnd:R39.6', ['1']]],
  note: 'Runs both door wiper motors while the switch grounds LOW or INT. Its ground pin is not shown on the sheet; this is a model.' });
W('SW_RWIP.1', 'IL2.12', 'LG', '36-3');
W('IL2.12', 'BQ1.18', 'LG', '36-3');
W('BQ1.18', 'BX1.6', 'LG', '36-4');
W('BX1.6', 'R39.5', 'LG', '36-4');
W('SW_RWIP.10', 'IL2.6', 'L-B', '36-3');
W('IL2.6', 'BQ1.19', 'L-B', '36-3');
W('BQ1.19', 'BX1.7', 'L-B', '36-4');
W('BX1.7', 'R39.6', 'L-B', '36-4');
W('sp_wip3', 'IL2.2', 'L', '36-3');
SP('sp_rwB', ['wiper'], '36-4');
W('IL2.2', 'BQ1.20', 'L', '36-4', { check: 'The route of the L feed from IL2 pin 2 to BQ1 pin 20 was not traced on the sheet.' });
W('BQ1.20', 'sp_rwB', 'L', '36-4');
W('sp_rwB', 'BX1.8', 'L', '36-4');
W('BX1.8', 'R39.1', 'L', '36-4');
C('R36', 'motor', 'Rear wiper motor LH door', { tag: 'R36 rear wiper LH', pins: '1:+B 4:park 3:motor+ 2:E', pg: ['wiper'], ref: '36-4', links: [['3', '2', 'L'], ['1', '4', 's', 'rw:ON,INT']] });
C('R37', 'motor', 'Rear wiper motor RH door', { tag: 'R37 rear wiper RH', pins: '1:+B 4:park 3:motor+ 2:E', pg: ['wiper'], ref: '36-4', links: [['3', '2', 'L'], ['1', '4', 's', 'rw:ON,INT']] });
W('sp_rwB', 'BU2.1', 'L', '36-4');
W('BU2.1', 'R36.1', 'L', '36-4');
W('sp_rwB', 'R37.1', 'L', '36-4');
W('R39.3', 'BX1.4', 'L-Y', '36-4'); W('BX1.4', 'BQ1.7', 'L-Y', '36-4'); W('BQ1.7', 'BU1.6', 'L-Y', '36-4'); W('BU1.6', 'R36.4', 'L-Y', '36-4');
W('R39.7', 'BX1.5', 'L-O', '36-4'); W('BX1.5', 'BQ1.8', 'L-O', '36-4'); W('BQ1.8', 'BU1.2', 'L-O', '36-4'); W('BU1.2', 'R36.3', 'L-O', '36-4');
W('R39.2', 'R37.4', 'L-W', '36-4');
W('R39.4', 'R37.3', 'L-R', '36-4');
G('G_BG', 'back panel centre', 'BODY', ['wiper'], '36-4');
W('R36.2', 'sp_bu4', 'W-B', '36-4');
W('R37.2', 'sp_bx1', 'W-B', '36-4');

/* ============================================================
 * POWER WINDOWS (sheet 17, RHD pin numbers on the master switch)
 * RHD: driver = right front (P10), passenger = left front (P11)
 * ============================================================ */
C('F_POWER', 'fuse', '30A POWER fuse', { tag: 'POWER 30A', pins: '3:in 4:out', pg: ['pwin', 'lock', 'power'], ref: '17-1', loc: 'Fuse block (connector F26)', links: [['3', '4', 'c']] });
W('sp_am1', 'F_POWER.3', 'B', '17-1');
C('R_PWR', 'relay', 'Power main relay', { tag: 'POWER MAIN relay', pins: '3:coil+ 1:coil− 4:B_in 2:B_out', pg: ['pwin'], ref: '17-1', loc: 'Relay block No.1',
  links: [['3', '1', 'k'], ['4', '2', 's', 'self']], note: 'Coil fed from the 10A GAUGE fuse (Y), so the windows work with the key ON only.' });
SP('sp_pwrL', ['pwin', 'lock'], '17-1');
W('F_POWER.4', 'sp_pwrL', 'L', '17-1');
W('sp_pwrL', 'R_PWR.4', 'L', '17-1');
W('J1.A', 'R_PWR.3', 'Y', '17-1');
W('R_PWR.1', 'J2.A', 'W-B', '17-1');
SP('sp_pw', ['pwin'], '17-2'); SP('sp_pw2', ['pwin', 'lock'], '17-2');
W('R_PWR.2', 'sp_pw', 'L-B', '17-1');
W('sp_pw', 'II1.1', 'L-B', '17-2');
W('II1.1', 'sp_pw2', 'L-B', '17-2');
C('P9', 'sw', 'Power window master switch (with window lock switch and door lock switch)', { tag: 'P9 master SW', pg: ['pwin', 'lock'], ref: '17-3', 
  pins: '14:+B 13:+B 6:E_(driver) 5:E_(others) WL:window_lock_(internal) 3:door_LOCK 4:door_UNLOCK 1:driver_UP 8:driver_DOWN 9:pass._UP 2:pass._DOWN 11:rear_RH_UP 12:rear_RH_DOWN 10:rear_LH_UP 7:rear_LH_DOWN',
  links: [
    ['14', '1', 's', 'pw:DRV_UP'], ['6', '1', 's', '!pw:DRV_UP'], ['14', '8', 's', 'pw:DRV_DN'], ['6', '8', 's', '!pw:DRV_DN'],
    ['5', 'WL', 's', '!wlock'],
    ['13', '9', 's', 'pw:PAS_UP'], ['WL', '9', 's', '!pw:PAS_UP'], ['13', '2', 's', 'pw:PAS_DN'], ['WL', '2', 's', '!pw:PAS_DN'],
    ['13', '11', 's', 'pw:RR_UP'], ['WL', '11', 's', '!pw:RR_UP'], ['13', '12', 's', 'pw:RR_DN'], ['WL', '12', 's', '!pw:RR_DN'],
    ['13', '10', 's', 'pw:RL_UP'], ['WL', '10', 's', '!pw:RL_UP'], ['13', '7', 's', 'pw:RL_DN'], ['WL', '7', 's', '!pw:RL_DN'],
    ['3', '6', 's', 'lk:SW_LOCK'], ['4', '6', 's', 'lk:SW_UNLOCK']],
  note: 'At rest each motor lead is grounded through the master switch. The window lock switch opens the ground for the passenger and rear windows. Contact layout here is a model of the EWD symbol; RHD pin numbers.' });
W('sp_pw2', 'P9.14', 'L-B', '17-3');
W('sp_pw2', 'P9.13', 'L-B', '17-3');
SP('sp_pwg', ['pwin', 'lock'], '17-2');
W('P9.6', 'sp_pwg', 'W-B', '17-2');
W('P9.5', 'sp_pwg', 'W-B', '17-2');
W('sp_pwg', 'II1.11', 'W-B', '17-2');
G('G_ID', 'right kick panel', 'BODY', ['pwin', 'lock'], '17-2');
G('G_IE', 'left kick panel', 'BODY', ['pwin', 'lock'], '17-2');
SP('sp_gII', ['pwin', 'lock'], '17-2');
W('II1.11', 'sp_gII', 'W-B', '17-2');
W('sp_gII', 'G_ID.g', 'W-B', '17-2');
W('sp_gII', 'G_IE.g', 'W-B', '17-2');
/* driver */
C('P10', 'motor', 'Power window motor, driver (RH front)', { tag: 'P10 window drv', pins: '3:UP_side 1:DOWN_side', pg: ['pwin'], ref: '17-2', links: [['3', '1', 'L']] });
W('P9.1', 'P10.3', 'B', '17-2');
W('P9.8', 'P10.1', 'R', '17-2');
/* passenger */
const PWS = (id, name, ref) => C(id, 'sw', name, { tag: id + ' window SW', pins: '5:+B 2:from_master_UP 3:from_master_DOWN 1:motor_UP 4:motor_DOWN', pg: ['pwin'], ref,
  links: [['5', '1', 's', `pwd:${id}_UP`], ['2', '1', 's', `!pwd:${id}_UP`], ['5', '4', 's', `pwd:${id}_DN`], ['3', '4', 's', `!pwd:${id}_DN`]] });
PWS('P14', 'Power window switch, passenger (LH front)', '17-3');
C('P11', 'motor', 'Power window motor, passenger (LH front)', { tag: 'P11 window pass.', pins: '3:UP_side 1:DOWN_side', pg: ['pwin'], ref: '17-3', links: [['3', '1', 'L']] });
W('sp_pw', 'IJ1.1', 'L-B', '17-2'); W('IJ1.1', 'P14.5', 'L-B', '17-3');
W('P9.9', 'II1.2', 'B-O', '17-3'); W('II1.2', 'IJ1.2', 'B-O', '17-3'); W('IJ1.2', 'P14.2', 'B-O', '17-3');
W('P9.2', 'II1.5', 'R-G', '17-3'); W('II1.5', 'IJ1.5', 'R-G', '17-3'); W('IJ1.5', 'P14.3', 'R-G', '17-3');
W('P14.1', 'P11.3', 'B', '17-3'); W('P14.4', 'P11.1', 'R', '17-3');
/* rear RH */
PWS('P16', 'Power window switch, rear RH', '17-4');
C('P13', 'motor', 'Power window motor, rear RH', { tag: 'P13 window RR', pins: '2:UP_side 1:DOWN_side', pg: ['pwin'], ref: '17-4', links: [['2', '1', 'L']] });
W('sp_pw', 'IM1.3', 'L-B', '17-2'); W('IM1.3', 'BN1.3', 'L-B', '17-2'); W('BN1.3', 'P16.5', 'L-B', '17-4');
W('P9.11', 'II1.12', 'B-L', '17-4'); W('II1.12', 'IM1.2', 'B-L', '17-4'); W('IM1.2', 'BN1.2', 'B-L', '17-4'); W('BN1.2', 'P16.2', 'B-L', '17-4');
W('P9.12', 'II1.15', 'R-L', '17-4'); W('II1.15', 'IM1.1', 'R-L', '17-4'); W('IM1.1', 'BN1.1', 'R-L', '17-4'); W('BN1.1', 'P16.3', 'R-L', '17-4');
W('P16.1', 'P13.2', 'B', '17-4'); W('P16.4', 'P13.1', 'R', '17-4');
/* rear LH */
PWS('P15', 'Power window switch, rear LH', '17-4');
C('P12', 'motor', 'Power window motor, rear LH', { tag: 'P12 window RL', pins: '2:UP_side 1:DOWN_side', pg: ['pwin'], ref: '17-4', links: [['2', '1', 'L']] });
W('sp_pw', 'IL2.1', 'L-B', '17-2'); W('IL2.1', 'BO1.3', 'L-B', '17-2'); W('BO1.3', 'P15.5', 'L-B', '17-4');
W('P9.10', 'II1.16', 'B-Y', '17-4'); W('II1.16', 'IL2.5', 'B-Y', '17-4'); W('IL2.5', 'BO1.2', 'B-Y', '17-4'); W('BO1.2', 'P15.2', 'B-L', '17-4');
W('P9.7', 'II1.17', 'R-Y', '17-4'); W('II1.17', 'IL2.11', 'R-Y', '17-4'); W('IL2.11', 'BO1.1', 'R-Y', '17-4'); W('BO1.1', 'P15.3', 'R-L', '17-4');
W('P15.1', 'P12.2', 'B', '17-4'); W('P15.4', 'P12.1', 'R', '17-4');

/* ============================================================
 * DOOR LOCKS (sheet 18) — Australia (*5) with power windows (*7),
 * swing-out back door (B12)
 * ============================================================ */
C('D19', 'module', 'Door lock control relay', { tag: 'D19 lock relay', pg: ['lock'], ref: '18-2',
  pins: '8:+B 1:IG_(L-B) 16:E 10:LOCK_SW 11:UNLOCK_SW 12:KEY_LOCK_(drv) 6:unlock_detect 7:key_unlock_warning 2:door_courtesy 3:motor_L-R 4:motor_L-W',
  links: [['8', '16', 'L'],
    ['8', '3', 'e', 'gnd:D19.10|gnd:D19.12', ['8', '16']], ['16', '3', 'e', '!gnd:D19.10&!gnd:D19.12', ['16']],
    ['8', '4', 'e', 'gnd:D19.11', ['8', '16']], ['16', '4', 'e', '!gnd:D19.11', ['16']]],
  note: 'Switch inputs are grounded by the lock switches. Outputs L-R and L-W rest at ground; one goes to +B to lock and the other to unlock. Which output is which is not shown in the EWD; LOCK on L-R here is a model.' });
W('sp_pwrL', 'II1.20', 'L', '18-1');
W('II1.20', 'D19.8', 'L', '18-1');
W('sp_pw2', 'D19.1', 'L-B', '18-2');
W('D19.16', 'sp_pwg', 'W-B', '18-2');
W('D19.2', 'II1.3', 'R-G', '18-2');
W('II1.3', 'X_DOOR.1', 'R-G', '18-1');
/* lock / unlock switch inputs */
SP('sp_lkL', ['lock'], '18-2'); SP('sp_lkL2', ['lock'], '18-2'); SP('sp_lkU', ['lock'], '18-2');
W('D19.10', 'sp_lkL', 'L-B', '18-2');
W('sp_lkL', 'P9.3', 'L-B', '18-2');
W('sp_lkL', 'II1.18', 'L-B', '18-2');
W('II1.18', 'sp_lkL2', 'L-B', '18-2');
W('sp_lkL2', 'IJ1.17', 'L-B', '18-2');
W('D19.11', 'sp_lkU', 'L-Y', '18-2');
W('sp_lkU', 'P9.4', 'L-Y', '18-2');
C('D14', 'sw', 'Door key lock and unlock switch, driver', { tag: 'D14 key SW drv', pins: '1:LOCK 2:UNLOCK 3:E', pg: ['lock'], ref: '18-3',
  links: [['1', '3', 's', 'lk:DKEY_LOCK'], ['2', '3', 's', 'lk:DKEY_UNLOCK']] });
W('D19.12', 'D14.1', 'L-O', '18-3');
W('sp_lkU', 'D14.2', 'L-Y', '18-3');
W('D14.3', 'sp_pwg', 'W-B', '18-3');
C('D33', 'sw', 'Door key lock and unlock switch, passenger', { tag: 'D33 key SW pass.', pins: '1:LOCK 2:UNLOCK 3:E', pg: ['lock'], ref: '18-2',
  links: [['1', '3', 's', 'lk:PKEY_LOCK'], ['2', '3', 's', 'lk:PKEY_UNLOCK']] });
W('IJ1.17', 'D33.1', 'L-B', '18-2');
C('D32', 'diode', 'Diode (door lock control)', { tag: 'D32 diode', pins: '1:anode_(L-Y) 3:anode_(LG) 2:cathode', pg: ['lock'], ref: '18-2', links: [['1', '2', 'd'], ['3', '2', 'd']] });
W('sp_lkU', 'D32.1', 'L-Y', '18-2');
W('D32.2', 'II1.19', 'L-O', '18-2');
W('II1.19', 'IJ1.18', 'L-O', '18-2');
W('IJ1.18', 'D33.2', 'L-Y', '18-2');
W('D33.3', 'IJ1.11', 'W-B', '18-2');
W('IJ1.11', 'J8.A', 'W-B', '18-2');
G('G_ID', 'right kick panel', 'BODY', ['lock'], '18-3');
W('J8.A', 'G_ID.g', 'W-B', '18-3');
SP('sp_lg', ['lock'], '18-3');
W('D19.6', 'sp_lg', 'LG', '18-3');
W('sp_lg', 'D32.3', 'LG', '18-2');
C('I14W', 'sw', 'Unlock warning switch (in the ignition switch)', { tag: 'Key-in SW (I14)', pins: '10:R-B 9:E', pg: ['lock'], ref: '18-3', 
  links: [['10', '9', 's', 'keyin']] });
W('D19.7', 'II1.4', 'R-B', '18-3');
W('II1.4', 'I14W.10', 'R-B', '18-3');
W('I14W.9', 'J2.A', 'W-B', '18-3');
/* lock motors */
const LM = (id, name, ref) => C(id, 'motor', name, { tag: id + ' lock motor', pins: '2:L-R 4:L-W', pg: ['lock'], ref, links: [['2', '4', 'L']] });
C('D15', 'motor', 'Door lock motor, driver (with unlock detection switch)', { tag: 'D15 lock motor drv', pins: '2:L-R 4:L-W 1:detect 3:E', pg: ['lock'], ref: '18-3',
  links: [['2', '4', 'L'], ['1', '3', 's', 'unlocked']] });
LM('D16', 'Door lock motor, passenger', '18-3');
LM('D18', 'Door lock motor, rear RH', '18-4');
LM('D17', 'Door lock motor, rear LH', '18-4');
LM('B12', 'Back door lock motor (swing-out)', '18-4');
W('sp_lg', 'D15.1', 'LG', '18-3');
W('D15.3', 'sp_pwg', 'W-B', '18-3');
SP('sp_lr1', ['lock'], '18-3'); SP('sp_lr2', ['lock'], '18-3'); SP('sp_lr3', ['lock'], '18-4');
SP('sp_lw1', ['lock'], '18-3'); SP('sp_lw2', ['lock'], '18-3'); SP('sp_lw3', ['lock'], '18-4');
W('D19.3', 'sp_lr1', 'L-R', '18-3'); W('sp_lr1', 'D15.2', 'L-R', '18-3');
W('sp_lr1', 'II1.13', 'L-R', '18-3'); W('II1.13', 'sp_lr2', 'L-R', '18-3');
W('sp_lr2', 'IJ1.3', 'L-R', '18-3'); W('IJ1.3', 'D16.2', 'L-R', '18-3');
W('sp_lr2', 'IM1.11', 'L-R', '18-4'); W('IM1.11', 'BN1.7', 'L-R', '18-4'); W('BN1.7', 'D18.2', 'L-R', '18-4');
W('sp_lr2', 'IL2.7', 'L-R', '18-4'); W('IL2.7', 'sp_lr3', 'L-R', '18-4');
W('sp_lr3', 'BO1.7', 'L-R', '18-4'); W('BO1.7', 'D17.2', 'L-R', '18-4');
W('sp_lr3', 'BU2.3', 'L-R', '18-4'); W('BU2.3', 'B12.2', 'L-R', '18-4');
W('D19.4', 'sp_lw1', 'L-W', '18-3'); W('sp_lw1', 'D15.4', 'L-W', '18-3');
W('sp_lw1', 'II1.14', 'L-W', '18-3'); W('II1.14', 'sp_lw2', 'L-W', '18-3');
W('sp_lw2', 'IJ1.4', 'L-W', '18-3'); W('IJ1.4', 'D16.4', 'L-W', '18-3');
W('sp_lw2', 'IM1.12', 'L-W', '18-4'); W('IM1.12', 'BN1.8', 'L-W', '18-4'); W('BN1.8', 'D18.4', 'L-W', '18-4');
W('sp_lw2', 'IL2.8', 'L-W', '18-4'); W('IL2.8', 'sp_lw3', 'L-W', '18-4');
W('sp_lw3', 'BO1.8', 'L-W', '18-4'); W('BO1.8', 'D17.4', 'L-W', '18-4');
W('sp_lw3', 'BU2.4', 'L-W', '18-4'); W('BU2.4', 'B12.4', 'L-W', '18-4');

module.exports = { comps, wires, C, W, SP, G };
