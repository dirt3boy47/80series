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
| `src/app.html` | The page template: map, live simulation, details, diagnosis |
| `tools/build.js` | Lays out each page with elkjs and writes `index.html` |
| `tools/test.js` | Headless checks of the simulation, the diagnosis and the UI |

## Build and test

```sh
npm install
npm run build                 # writes index.html
node tools/test.js            # needs Playwright with Chromium
```
