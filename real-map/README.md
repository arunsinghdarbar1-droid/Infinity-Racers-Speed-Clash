# Real Map Lab (experimental)

This independent prototype uses actual OpenStreetMap geometry rather than a fictional grid. The default bounding box is a small public area of Vijay Nagar, Indore. It does not track or request your location.

## Run
Serve the repository with a local HTTP server (for example, `python -m http.server 8000` from the root), then open `http://localhost:8000/real-map/`. An internet connection is required for pinned Three.js 0.160.1. Click Load real map to request a bounded Overpass extract, or copy the query into https://overpass-turbo.eu/, run it, export raw JSON, and import that file using the same bounds. If the shared endpoint is busy or rejects browser requests, use the file option. Do not repeatedly poll or automate requests.

WASD / arrows: drive; Space: handbrake; Shift: boost; P: pause. Touch controls are included. The old street and endless builds are unchanged.

## Map data and licensing
Data source: © OpenStreetMap contributors, https://www.openstreetmap.org/copyright (ODbL). The source code imports data but does not bundle a map extract. If publishing an extract or derived database, include its source, attribution and ODbL license obligations. Building heights and road widths are estimated where tags are missing; bridges, tunnels and terrain elevation are not modeled. Multipolygon buildings and private roads may be missing. This is a game environment, not an accurate navigation or traffic simulation.

## Technical design
- Geographic coordinates converted to local metres; road polylines and building footprints are separate from rendering.
- Three.js WebGL depth buffer, perspective camera, instanced road meshes, extruded buildings, materials, lighting and directional shadows.
- Original bevelled coupe mesh, speed-dependent steering, lateral grip, fixed-step integration, building collisions and off-road drag.
- Map importer caps area and geometry counts. No paid assets, trained ML, multiplayer, traffic, real elevation, engine sound or commercial-grade tire simulation.

## Verification
`node --test tests/real-map.test.mjs`
Seven assertions on synthetic map data were executed in a JavaScript runtime; the Node test runner, live map fetch and real browser WebGL render have not been verified. Inspect map geometry, car handling, rendering quality, device performance and attribution before merging or promoting this prototype.
