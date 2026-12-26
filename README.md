<div align="center">

# 🌃 THE 1% — Survive the Blackout

*The city went dark at 02:14 AM. Emergency reserve holds **1%** of the grid — and your block is part of that 1%. Keep your lights alive until dawn.*

***The dark is not empty.***

[![License: MIT](https://img.shields.io/badge/License-MIT-ffb46b.svg)](LICENSE)
[![Three.js](https://img.shields.io/badge/Three.js-r180-0a0d12?logo=three.js&logoColor=white)](https://threejs.org)
[![React Three Fiber](https://img.shields.io/badge/R3F-9-7c3aed)](https://r3f.docs.pmnd.rs)
[![Tone.js](https://img.shields.io/badge/Audio-Tone.js-4dff88)](https://tonejs.github.io)
[![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178c6?logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![Vite](https://img.shields.io/badge/Vite-7-646cff?logo=vite&logoColor=white)](https://vite.dev)
[![100% Open Source](https://img.shields.io/badge/Stack-100%25%20free%20%2F%20open--source-4dff88)](#-tech-stack)

**▶ PLAY: [faisukhan01.github.io/thesurviveblackout](https://faisukhan01.github.io/thesurviveblackout/) — desktop, keyboard + mouse**

<img src="docs/img/menu.png" alt="THE 1% main menu — a dead city at night" width="820"/>

</div>

---

## 🔦 The One Rule of the Blackout

> **Light lets you see. Light lets *them* see you.**

A first-person survival-horror game that runs in your browser. Three nights in a dead city block: scavenge batteries, feed a roaring generator, decode a radio loop, answer phones that should not be ringing — and manage the only resource that matters: *when to be visible, and when to be nothing at all.*

<div align="center">

| ![street](docs/img/street.png) | ![flashlight](docs/img/flashlight.png) |
|:---:|:---:|
| *The sodium lamps are the 1% that still breathes* | *Your beam is a lifeline — and a beacon* |

</div>

## 🎮 What's Inside

- **The Watchers** — tall silhouettes that navigate by *sound and light*, not sight. They investigate noise, lock onto your beam from far beyond its reach, and never step into strong light. Kill your flashlight, crouch, break line-of-sight — or throw a **lit lantern** (`G`) and let the dark chase the wrong thing.
- **The Battery Economy** — every second of light is spent fuel. Below 20% the beam flickers; at zero, spare cells auto-load. Batteries are hidden in the places you least want to walk.
- **Block Power — the 1% meter** — from Night 2 the block bleeds power. The generator surges it back… and its roar is a map-wide dinner bell.
- **Strange Incidents** — an event director layers transformer blasts, knocking, sirens, pigeon bursts, ghost-flickers where every window in the city twitches at once — and the **Minute of Silence**, when all sound drains out of the world because something is walking your street.
- **A Radio That Whispers Codes** — crank it through static and a loop repeats: *seven. three. one.* Somewhere, a kiosk is waiting for exactly that.
- **Procedural Suspense Audio** — wind, hum, heartbeat, dissonant stingers and thunder, all synthesized live with Tone.js. Zero audio files, zero licensing risk. The mix *is* the HUD.
- **4 Endings** — DAWN · FIRST LIGHT · PERFECT GRID · BLACKOUT. Plus save/continue, quality presets, subtitles, and a reduced-flashing accessibility mode.

## ⌨️ Controls

| Key | Action | | Key | Action |
|---|---|---|---|---|
| `W A S D` | Move | | `F` | Flashlight |
| `Shift` | Sprint *(loud)* | | `E` | Interact |
| `Ctrl` / `C` | Crouch *(quiet)* | | `G` | Throw lit lantern |
| `Mouse` | Look | | `Esc` | Pause |

## 🚀 Run It

```bash
git clone https://github.com/faisukhan01/thesurviveblackout.git
cd thesurviveblackout
npm install
npm run dev       # → http://localhost:5173
```

Production build: `npm run build` → `npm run preview`. WebGL2 required. ~490 kB gzipped, loads in seconds, no assets to download — the whole city, soundscape included, is generated in code.

## 🧱 Tech Stack — 100% free & open-source

| Layer | Tool |
|---|---|
| Rendering | **Three.js r180** + **React Three Fiber 9** + **Drei 10** |
| Atmosphere | `FogExp2`, volumetric flashlight cone, instanced city (1 draw call per system) |
| Post | **@react-three/postprocessing** — Bloom · Vignette · ChromaticAberration · SMAA |
| Audio | **Tone.js** — fully procedural suspense soundscape |
| State | **Zustand 5** (UI) + mutable runtime store (per-frame hot path, zero React re-renders) |
| Collision | Custom deterministic two-pass AABB solver — no physics-engine overhead |
| UI | **React 19** + **Tailwind CSS 4** |
| Build | **Vite 7** + **TypeScript strict** |

```
src/
├── systems/     # input · player · watchers AI · event director · nights · interact · audio · worldgen · collision
├── state/       # runtime.ts (hot-path mutable) · store.ts (zustand UI state + saves)
├── scene/       # Game (canvas + loop) · City · PlayerRig · Watchers · Pickups · Weather · Effects
├── ui/          # Hud · Menu · Overlays (pause / death / summary / endings)
└── lib/         # seeded PRNG (mulberry32) — the block is generated once, deterministically
```

## 🗺 Roadmap

- [x] M0 — toolchain & scaffold
- [x] M1 — city block, player controller, atmosphere
- [x] M2 — flashlight, battery economy, interactions, HUD
- [x] M3 — the Watchers (sound/light senses, hunts, safe zones)
- [x] M4 — nights, generator, event director, endings, saves
- [x] M5 — procedural audio engine
- [x] M6 — weather, post-fx, menus, accessibility, performance pass
- [x] M7 — GitHub Pages deploy
- [ ] v2 — more nights, second threat type, localization (اردو), mobile touch controls

## 📖 Docs

Deep design material lives in [`docs/`](docs/): [Game Design Document](docs/GAME_DESIGN.md) · [Tech Stack decisions](docs/TECH_STACK.md) · [Research notes](docs/RESEARCH.md) · [Development plan](docs/DEVELOPMENT_PLAN.md)

## 🤝 Credits & License

Built with [Three.js](https://threejs.org), [React Three Fiber](https://r3f.docs.pmnd.rs), [Tone.js](https://tonejs.github.io), [Zustand](https://github.com/pmndrs/zustand) and [Vite](https://vite.dev) — all MIT-licensed, none of it paid for.

Code: **MIT** — see [LICENSE](LICENSE). All audio and geometry are generated procedurally at runtime.

<div align="center">

*02:14 AM. The grid collapsed like dominoes. Somewhere between the transformer hum and the fog, the Watchers woke.*

***You are one of the 1%. One block. One generator. One night at a time.***

</div>
