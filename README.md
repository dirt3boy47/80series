# 1996 Land Cruiser FZJ80 wiring explorer

`index.html` is a single-file, interactive wiring diagram for one truck:
1996 FZJ80 station wagon, 1FZ-FE petrol EFI, manual gearbox, right-hand drive,
Australian market, power windows, swing-out back doors. Open it in a browser.

- Pick one of 15 circuit pages in 4 groups: power, starting and charging; engine
  control and fuel; exterior lights and horn; body (wipers, power windows, door locks).
- Drag to pan, scroll or pinch to zoom. Zoom in to see pin numbers and wire colour codes.
- Tap a wire: its whole circuit is highlighted on every page, and the Details tab lists
  every part and pin on it. Small boxes such as `EA2·6` are wire-to-wire connector pins.
- Dashed "to …" boxes continue on another page. Tap one to go there.
- Live tab: set the key, engine, lights, wipers, windows and lock switches. Wires at 12 V
  glow orange and parts that work light up.
- Test tab: a meter procedure for the selected item: voltage walk on the supply and
  ground sides (probe points numbered on the map, with pin and wire colour), voltage-drop
  and resistance tests. Record each reading and it names the section where the fault is.
  Pass values are general workshop guide values, not Toyota figures.
- Mark parts, wires or connector pins Faulty (with a symptom) or Working. The Diagnose
  tab ranks likely causes and gives a test for each.

## Data

Parts, connector codes, pin numbers, wire colours, fuses and ground points were
transcribed from the Toyota Land Cruiser Electrical Wiring Diagram supplement
(August 1996), overall wiring diagram section, for the variant above. Each item keeps
its EWD sheet and column (`ref`). Items where the book is unclear or has a variant
carry a `check` note; the About tab lists them. The book covers general-export
markets, not the USA.

The layout is generated with [elkjs](https://github.com/kieler/elkjs). It is not a copy
of the Toyota drawings. No EWD pages or images are in this repository.

Model assumptions: ignition switch contact table; modules (ECU, light retainer relay,
door lock relay, rear wiper relay, igniter, flasher) are modelled by what they switch;
the battery negative cable and the engine-to-body strap are added. Check pins and
colours against the factory manual before you probe, cut or splice.

## Files

| File | What it is |
|---|---|
| `src/netlist.js` | The wiring data: parts, pins, internal contacts, wires |
| `src/config.js` | Page list and header text for the FZJ80 build |
| `src/veh.js` | FZJ80 settings for the page: switches, presets, examples, text |
| `src/app.html` | The shared page template: map, live simulation, details, test, diagnosis |
| `tools/build.js` | Lays out each page with elkjs and writes `index.html` |
| `tools/test.js` | Headless checks of the simulation, the diagnosis and the UI |
| `nx650/` | The same explorer for a 1988 Honda NX650 Dominator (see below) |

## Build and test

```sh
npm install
npm run build                 # writes index.html
node tools/test.js            # needs Playwright with Chromium
npm run build:nx650           # writes nx650/index.html
node nx650/test.js
```

## Honda NX650 Dominator (RD02), 1988, Australia

`nx650/index.html` is the same explorer for a 1988 NX650 Dominator, Australian model
(Honda type 7200, code U). It has 10 pages: power and fuses, starting (clutch, neutral
and side stand logic), CDI ignition, charging, headlight, tail and meter lights, brake
light, turn signals, horn, and meter indicators. Two whole-map pages show every part at once: one
with a generated layout, and one that puts each part in the same area as on the Honda sheet
(positions in `nx650/config.js`, wires routed by `tools/route.js`). Live controls: key, engine stop switch,
starter button, clutch lever, gear (neutral or in gear), side stand, dimmer, turn
signal, horn and brakes.

Wire colours, switch tables, fuses and connectors were transcribed from the Honda
wiring diagram 0030Z-MAN. Only the U (7200) parts are used; UK (6700) and other
European (7100) parts are left out. The drawing has no pin numbers, so connector pins
are numbered in the order the drawing lists the wires. `ref` is the zone of that
drawing (row A to C, column 1 to 5). Items where the drawing is unclear carry a
`check` note; the About tab lists them. The drawing is not in this repository.

Charging is not simulated. Pass values in the Test tab are general workshop guide
values, not Honda figures.

| File | What it is |
|---|---|
| `nx650/netlist.js` | The wiring data |
| `nx650/config.js` | Page list and header text |
| `nx650/veh.js` | Switches, presets, examples and text for the page |
| `nx650/test.js` | Headless checks |
