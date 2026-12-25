# THE 1% — Survive the Blackout

> The city went dark at 02:14 AM. Emergency reserve holds **1%** of the grid — and your block is part of that 1%. Keep your lights alive until dawn. The dark is not empty.

First-person survival-horror web game. Built 100% with free & open-source tools.

## Stack

- **Three.js r180 + React Three Fiber 9 + Drei 10** — rendering
- **Rapier (WASM)** via @react-three/rapier — physics
- **@react-three/postprocessing** — Bloom / Vignette / Grain / ChromaticAberration
- **Tone.js + Web Audio** — procedural suspense audio (CC0 samples from Kenney.nl / OpenGameArt)
- **Zustand 5** — game state · **TypeScript strict** · **Vite 7** · **Tailwind CSS 4**

## Run

```bash
npm install
npm run dev      # dev server
npm run build    # type-check + production build
npm run preview  # serve the production build
```

Desktop-first (keyboard + mouse). WebGL2 required.

## Docs

- [Game Design Document](docs/GAME_DESIGN.md)
- [Tech Stack decisions](docs/TECH_STACK.md)
- [Research notes](docs/RESEARCH.md)
- [Development plan](docs/DEVELOPMENT_PLAN.md)

## Status

M0 (toolchain + scaffold) complete — see [DEVELOPMENT_PLAN.md](docs/DEVELOPMENT_PLAN.md).

## License

Code: MIT. Audio assets: CC0 (Kenney.nl / OpenGameArt).
