# INFINITY — LAST STAND

A first-person sci-fi action game set in a ruined frontier. Disable hostile drones, scavenge supplies, restore three network systems and survive the sector.

## Stack
- React + TypeScript + Vite
- Three.js + React Three Fiber + Drei
- Framer Motion + Lucide

## Run locally
Requires Node.js 20.19+ or 22.12+.

\`\`\`bash
npm install
npm run dev
\`\`\`

## Controls
- Click the game view to capture the mouse.
- WASD / arrow keys: move.
- Mouse: aim / look.
- Left click: fire energy pulse.
- Shift: sprint.
- Space: jump.
- E: use a nearby console or supply cache.
- R: reload energy cells.

## Gameplay
- Disable the roaming scout drones with direct hits.
- Avoid contact with drones; suit integrity drops when they reach you.
- Open the supply cache near the crash site to restore health and energy cells.
- Activate the field beacon, recover the blackbox and activate the relay.

The game uses procedural geometry and fictional non-graphic sci-fi combat. No API keys or paid services are required.

## Build
\`\`\`bash
npm run build
npm run preview
\`\`\`

## Deploy to Vercel
- Framework preset: Vite
- Build command: \`npm run build\`
- Output directory: \`dist\`
