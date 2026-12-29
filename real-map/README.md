# Real Map Lab (experimental)

This independent WebGL prototype uses actual OpenStreetMap geometry rather than a fictional grid. Its default bounds cover a small public area of Vijay Nagar, Indore. It does not request or track your location.

## Run

From the repository root, start a local static server:

```bash
python -m http.server 8000
```

Open http://localhost:8000/real-map/ and click **Load real map**. The default Indore extract is bundled at `real-map/data/indore.json`, and Three.js 0.160.1 is bundled locally, so default gameplay does not need an external map service or CDN. Custom bounds require an external map service or a matching imported JSON file. Serve the files over HTTP rather than opening the HTML as a `file://` URL.

Changing the map bounds uses the Overpass API. If a public endpoint is unavailable, export matching raw JSON from [Overpass Turbo](https://overpass-turbo.eu/) and import it with the file picker. Keep the requested area small; do not repeatedly poll or automate shared endpoints.

WASD / arrow keys: drive; Space: handbrake; Shift: boost; P: pause. Touch controls are included. The original street and endless builds remain separate and unchanged.

## Map data and licensing

The bundled Indore extract is derived from © OpenStreetMap contributors, https://www.openstreetmap.org/copyright (ODbL). The source extract is included in this repository. If redistributing an extract or derived database, preserve attribution and comply with ODbL obligations. Building heights and road widths are estimated where tags are missing; bridges, tunnels and terrain elevation are not modeled. Multipolygon buildings and private roads may be missing. This is a game environment, not an accurate navigation or traffic simulation.

## Technical design

- Geographic coordinates are converted to local metres; road polylines and building footprints are separate from rendering.
- Three.js WebGL depth buffer, perspective camera, instanced road meshes, extruded buildings, materials, lighting and directional shadows.
- Original bevelled coupe mesh, speed-dependent steering, lateral grip, fixed-step integration, building collisions and off-road drag.
- Map importer caps area and geometry counts. No paid assets, trained ML, multiplayer, traffic, real elevation, engine sound or commercial-grade tire simulation.

## Verification

The `Tests` GitHub Actions workflow runs both Node unit tests and a real Playwright Chromium test. The browser test serves the repository locally, blocks every request except the local server, loads the bundled Indore map, checks that road/building statistics appear, verifies keyboard acceleration, pause and reset, and fails on browser page errors. This specifically exercises default gameplay without an external map API or CDN.

The latest recorded main-branch run on 2026-12-28 completed successfully: [GitHub Actions run #16](https://github.com/arunsinghdarbar1-droid/Infinity-Racers-Speed-Clash/actions/runs/52337059622). The GitHub Pages build/deployment for the same commit also completed successfully: [Pages deployment run](https://github.com/arunsinghdarbar1-droid/Infinity-Racers-Speed-Clash/actions/runs/52337057011).

These checks verify the local browser build and successful Pages deployment job. They do not measure mobile-device performance or verify every custom map-bound import. Confirm the published page in a browser before treating the deployment as a production release.
