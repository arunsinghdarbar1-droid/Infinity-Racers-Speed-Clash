# Night District — street-driving prototype

An original 3D-coordinate, Canvas-rendered arcade driving experiment in Infinity Racers. It is inspired by the open-city racing genre, not a copy of any commercial title. No external game assets or dependencies are used. It is not a WebGL or Unity production game.

Open `street/index.html` in a modern browser. The existing endless racer at the repository root remains unchanged.

- W / Up: accelerate. S / Down: brake or reverse.
- A / D or Left / Right: continuous steering.
- Space: handbrake (lower lateral grip for drifting).
- Shift: nitro. P: pause. Touch controls are provided.
- Explore the procedural grid and follow eight checkpoints. The minimap shows the current checkpoint and player position.

The simulation runs at 60 Hz and projects 3D world coordinates into 2D canvas polygons with a chase camera. Buildings are collision obstacles. Traffic follows simple straight road routes; it is not trained AI. The vehicle uses a simplified longitudinal/lateral velocity model, not a realistic tire or suspension simulation.

Run physics checks with Node.js: `node --test tests/street.test.cjs`. Initial physics checks and script parsing were exercised in a JavaScript runtime. Mock canvas rendering was exercised at desktop and mobile dimensions; this is not a real browser or visual-performance test.

Before release: verify on actual desktop and mobile browsers; inspect visibility, collision behavior, touch input and frame rate; refine car models, lighting, camera smoothing, road layout, traffic and vehicle physics. No multiplayer, realistic assets, audio, garage or cloud services yet.
