# ASSET CREDITS

Licence records for every external asset used in **THE 1% — Port Meridian**.
Anything not listed here is original work generated for this project
(Blender-modeled geometry, canvas-generated textures, Tone.js-synthesized audio).

## Character

| Asset | Source | Licence | Modification |
| --- | --- | --- | --- |
| `public/models/soldier.glb` (“Vanguard” character, Idle/Walk/Run clips) | [three.js examples](https://github.com/mrdoob/three.js/tree/dev/examples/models/gltf) — rig/animation originally via [Mixamo](https://www.mixamo.com/) | MIT (repository), Mixamo free-service terms | Recolored in-engine (flat materials, no texture map); no other change |

Mixamo requires an Adobe ID for downloads; the character ships with the
three.js examples distribution and is redistributed here under MIT as part of
that repository. Source files retained in `public/models/`.

## Fonts (SIL Open Font Licence 1.1)

| Font | Source | Use |
| --- | --- | --- |
| Barlow Condensed (600/700/800) | [Google Fonts](https://fonts.google.com/specimen/Barlow+Condensed), served self-hosted via `@fontsource/barlow-condensed` | Display/logo/HUD |
| Inter (400–700) | [Google Fonts](https://fonts.google.com/specimen/Inter), served self-hosted via `@fontsource/inter` | UI body |

OFL licence files ship inside the `@fontsource/*` npm packages
(`node_modules/@fontsource/*/LICENSE`).

## Audio

All sound is **synthesized at runtime with Tone.js / Web Audio** — menu theme,
city bed (traffic, birds, crickets, wind), police siren, robbery alarm, engine,
footsteps, cash register, UI sounds, mission stingers, police radio blips.
**No audio samples are bundled** (0 files → 0 licensing risk).

## Libraries (all open-source, per package.json)

three.js (MIT) · @react-three/fiber (MIT) · @react-three/drei (MIT) ·
@react-three/postprocessing (MIT) · Zustand (MIT) · Tone.js (MIT) ·
React (MIT) · Tailwind CSS (MIT) · Vite (MIT).

## Original assets (no external source)

- Buildings, cars (sedan/SUV/taxi/police), street props (lamp, traffic light,
  tree, hydrant, bench, bin, bus stop, kiosk, fountain, barrier, dumpster,
  cone, mailbox, utility pole) — modeled with Blender scripts in
  `scripts/blen/` (CC0, by this project).
- Facade / asphalt / pavement / grass textures — generated on `<canvas>` at
  runtime.
- UI art — CSS only (no images).
