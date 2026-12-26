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

**▶ PLAY: [thesurviveblackout.vercel.app](https://thesurviveblackout.vercel.app/) — desktop, keyboard + mouse**

<img src="docs/img/menu.png" alt="THE 1% main menu — a moonlit city block with glowing windows" width="820"/>

</div>

---

## 🔦 The One Rule of the Blackout

> **Light lets you see. Light lets *them* see you.**

A third-person survival-horror game that runs in your browser. You play a **visible survivor** (fully animated — idle, walk, run) exploring a moonlit city block: streets with parked cars, glowing apartment windows, sodium streetlamps, a public phone that rings when it shouldn't, and a small park with a fountain that hides its own secrets. Three nights. One generator. Four endings.

<div align="center">

| ![flashlight](docs/img/flashlight.png) | ![street](docs/img/street.png) |
|:---:|:---:|
| *Your beam is a lifeline — and a beacon* | *Moonlit streets, parked cars, living windows* |

</div>

## 🎮 What's Inside

- **Third-person survivor** — an animated character you actually *see*: walk, sprint, crouch with real animations, an orbiting camera that never clips through buildings, and a handheld flashlight beam that follows your view.
- **The Watchers** — tall silhouettes that navigate by *sound and light*, not sight. They investigate noise, lock onto your beam from far beyond its reach, and never step into strong light. Kill the flashlight, crouch, break line-of-sight — or throw a **lit lantern** (`G`) and let the dark chase the wrong thing.
- **The Battery Economy** — every second of light is spent fuel. Below 20% the beam flickers; at zero, spare cells auto-load.
- **Block Power — the 1% meter** — from Night 2 the block bleeds power. The generator surges it back… and its roar is a map-wide dinner bell.
- **Strange Incidents** — transformer blasts, knocking, distant sirens, pigeon bursts, ghost-flickers where every window in the city twitches at once — and the **Minute of Silence**, when all sound drains out of the world because something is walking your street.
- **A Radio That Whispers Codes** — crank it through static and a loop repeats: *seven. three. one.* Somewhere, a kiosk is waiting for exactly that.
- **The Park** — trees, benches, a fountain. One of the three supply caches is hidden there.
- **Quiet-dread soundscape** — every sound is synthesized live with Tone.js and mixed *soft*: gentle wind, a faint city tone, low cinematic braams. The dark is quiet. That's the point.
- **4 Endings** — DAWN · FIRST LIGHT · PERFECT GRID · BLACKOUT. Plus save/continue, quality presets, subtitles, and a reduced-flashing accessibility mode.

## ⌨️ Controls

| Key | Action | | Key | Action |
|---|---|---|---|---|
| `W A S D` / `↑ ← ↓ →` | Move | | `F` | Flashlight |
| `Shift` | Sprint *(loud)* | | `E` | Interact |
| `Ctrl` / `C` | Crouch *(quiet)* | | `G` | Throw lit lantern |
| `Mouse` | Look (click to lock) | | `Esc` | Pause |

**No keyboard? No problem** — the game ships with **on-screen controls**: a movement d-pad (bottom-left) and LIGHT / USE / LANTERN / RUN buttons (bottom-right). They work on desktop clicks too.

## 🚀 Run It

```bash
git clone https://github.com/faisukhan01/thesurviveblackout.git
cd thesurviveblackout
npm install
npm run dev       # → http://localhost:5173
```

Production build: `npm run build` → `npm run preview`. WebGL2 required. ~515 kB gzipped + one lazy-loaded character model — no asset packs, the whole city and soundscape are generated in code.

## 🧍 Bring Your Own Character (Adobe Mixamo)

The default survivor is the animated **Soldier** from the three.js examples (originally Mixamo). Want a different hero? Mixamo makes it free:

1. Go to **[mixamo.com](https://www.mixamo.com)** — Adobe's free character/animation service (sign in with a free Adobe account).
2. **Characters** tab → pick any character (realistic humans like *Brian*, *Eve*, *Claire*, *Leonard* or stylized ones like *Punky*, *X Bot*).
3. Download the character: **Format: FBX Binary · Skin: With Skin · Pose: T-Pose**.
4. **Animations** tab → search *Idle*, *Walking*, *Running* → for each, select your character and download: **FBX Binary · Skin: Without Skin**.
5. Send those files (character FBX + one FBX per animation) — they get wired in as `public/models/` and loaded at runtime.

## 🧱 Tech Stack — 100% free & open-source

| Layer | Tool |
|---|---|
| Rendering | **Three.js r180** + **React Three Fiber 9** + **Drei 10** |
| World | Procedural canvas textures (facades, asphalt, sidewalk, grass), gradient sky dome + stars + moon, instanced city |
| Post | **@react-three/postprocessing** — Bloom · Vignette · ChromaticAberration · SMAA |
| Audio | **Tone.js** — fully procedural quiet-dread soundscape |
| Character | glTF + `useAnimations` blend tree (idle / walk / run / crouch), Mixamo-compatible FBX loader path |
| State | **Zustand 5** (UI) + mutable runtime store (per-frame hot path, zero React re-renders) |
| Collision | Custom deterministic two-pass AABB solver + camera pull-in |
| UI | **React 19** + **Tailwind CSS 4** + on-screen touch controls |
| Build | **Vite 7** + **TypeScript strict** |

```
src/
├── systems/     # input (kb + touch + mouse) · third-person player · watchers AI · director · nights · interact · audio · worldgen · collision
├── state/       # runtime.ts (hot-path mutable) · store.ts (zustand UI state + saves)
├── scene/       # Game (canvas + loop) · City · Character · PlayerRig (camera + flashlight) · Sky · Watchers · Pickups · Weather · Effects
├── ui/          # Hud (with d-pad) · Menu · Overlays (pause / death / summary / endings)
└── lib/         # seeded PRNG (mulberry32)
```

## 🗺 Roadmap

- [x] M0 — toolchain & scaffold
- [x] M1 — city block, atmosphere
- [x] M2 — flashlight, battery economy, interactions, HUD
- [x] M3 — the Watchers (sound/light senses, hunts, safe zones)
- [x] M4 — nights, generator, event director, endings, saves
- [x] M5 — procedural audio engine
- [x] M6 — weather, post-fx, menus, accessibility, performance pass
- [x] M7 — GitHub Pages deploy
- [x] **V2.0 — city overhaul**: third-person animated survivor, facade textures, sky/moon/stars, park, on-screen controls, quiet-dread audio redesign
- [ ] v2.1 — custom Mixamo hero of your choice, second threat type, localization (اردو)

## 📖 Docs

Deep design material lives in [`docs/`](docs/): [Game Design Document](docs/GAME_DESIGN.md) · [Tech Stack decisions](docs/TECH_STACK.md) · [Research notes](docs/RESEARCH.md) · [Development plan](docs/DEVELOPMENT_PLAN.md)

## 🤝 Credits & License

Built with [Three.js](https://threejs.org), [React Three Fiber](https://r3f.docs.pmnd.rs), [Tone.js](https://tonejs.github.io), [Zustand](https://github.com/pmndrs/zustand) and [Vite](https://vite.dev) — all MIT-licensed, none of it paid for. Default character model & animations: three.js examples (originally [Mixamo](https://www.mixamo.com)).

Code: **MIT** — see [LICENSE](LICENSE). All audio and textures are generated procedurally at runtime.

<div align="center">

*02:14 AM. The grid collapsed like dominoes. Somewhere between the transformer hum and the fog, the Watchers woke.*

***You are one of the 1%. One block. One generator. One night at a time.***

</div>
