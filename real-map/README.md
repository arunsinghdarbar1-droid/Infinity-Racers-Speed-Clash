# Real Map Lab (experimental)

This independent WebGL prototype uses actual OpenStreetMap geometry rather than a fictional grid. Its default bounds cover a small public area of Vijay Nagar, Indore. It does not request or track your location.

## Run

From the repository root, start a local static server:

```bash
python -m http.server 8000
```

Open http://localhost:8000/real-map/ and click **Load real map**. The default Indore extract is bundled at `real-map/data/indore.json`, and Three.js 0.160.1 is bundled locally, so default gameplay does not need an external map service or CDN. Serve the files over HTTP rather than opening the HTML as a `file://` URL.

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

Run `node --test tests/real-map.test.mjs` for the synthetic map-geometry checks. These unit tests do not prove that the bundled snapshot renders or that keyboard/touch gameplay works in a real browser. Chromium/WebGL gameplay, blocked-network operation on a deployed host, mobile performance and live custom-bound imports still require separate browser verification before this prototype is promoted as a verified playable release.
