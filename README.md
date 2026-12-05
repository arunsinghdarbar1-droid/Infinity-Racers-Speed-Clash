# Infinity Racers: Speed Clash

Browser alpha 0.1.0 — an AI-assisted educational game-development portfolio project. The current implementation is a single-player pseudo-3D arcade racer, not a Unity build or trained ML model.

## Play locally
Open `index.html` in a modern browser. No dependencies, account or installation needed. Use arrow keys / A and D to change lanes, hold Space for nitro, P to pause. Touch controls are available. Dodge traffic, collect energy and beat your locally stored score.

## Technical design
```mermaid
flowchart LR
 Input[Keyboard / touch] --> Engine[Fixed-step simulation]
 Engine --> Traffic[Rule-based traffic spawning]
 Engine --> Difficulty[Time-based adaptive difficulty]
 Engine --> Collision[Lane and depth collision checks]
 Engine --> HUD[Canvas renderer and HUD]
 Engine --> Best[Local best score]
```
- Fixed 60 Hz simulation decoupled from rendering with requestAnimationFrame.
- Traffic has randomized lane, speed and color; the spawn interval decreases as time increases. This is a rule-based difficulty schedule, not machine learning or learning from player behavior.
- Energy pickups refill nitro; score combines distance, overtakes and pickups.
- Highway/city and day/night backgrounds alternate with distance.
- Local storage saves best score on the current browser only.
- Feedback can be copied or submitted manually as a GitHub issue. GitHub login is required for issues; no automatic submission or tracking.

## Tests
Node.js 22: `node --test tests/engine.test.cjs`.

## Publish (GitHub Pages)
Create a public repository `Infinity-Racers-Speed-Clash` with a README, upload project files on a feature branch and open a PR. After reviewing and merging, open Settings → Pages → Build and deployment → Deploy from a branch → main / (root) → Save. Confirm the actual published URL opens on desktop and phone before sharing. Expected URL: https://arunsinghdarbar1-droid.github.io/Infinity-Racers-Speed-Clash/ . Enable Issues in repository settings for feedback.

## Limitations and roadmap
No real 3D physics, online multiplayer, cloud leaderboard, trained ML, Unity/C# build, payments or APK. Next: improve traffic planning and fairness, benchmark performance, introduce adaptive difficulty driven by playtest data, then explore Unity and multiplayer. Do not advertise unimplemented features.
