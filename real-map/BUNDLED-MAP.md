# Bundled map validation

The default real-map prototype uses a repository-bundled Indore OpenStreetMap snapshot and a locally bundled Three.js engine. Default gameplay does not call an external map service or CDN. Custom map bounds still use the remote Overpass import path.

## Automated browser verification

The main-branch GitHub Actions workflow runs the actual Playwright Chromium suite against a local HTTP server. The browser test blocks every request except the local game origin, loads the bundled map, checks that road and building geometry is rendered, drives with the keyboard, pauses, resets, and asserts that no page errors occurred.

Latest verified main-branch run: [Tests · 24 December 2026](https://github.com/arunsinghdarbar1-droid/Infinity-Racers-Speed-Clash/actions/runs/51625539827) — passed on commit `bf6618a2766040076ffb3cbd166eb186779c8d6c`.

This proves the bundled prototype works in the CI Chromium environment with external browser requests blocked. It does **not** establish deployment-host availability, mobile-device performance, live custom-bound imports, or accurate navigation/traffic simulation. Do not treat the experimental prototype as a production navigation system.

## Data and engine licensing

Map data: © OpenStreetMap contributors, [ODbL](https://opendatacommons.org/licenses/odbl/). Preserve attribution and comply with ODbL obligations when redistributing extracts or derived databases. Three.js is bundled under MIT; see `real-map/vendor/THREE-LICENSE.txt`.

## Known modeling limits

Building heights and road widths are estimated where source tags are missing. Bridges, tunnels and terrain elevation are not modeled. Multipolygon buildings and private roads may be missing. The game environment is a visualization, not an accurate navigation or traffic simulation.
