# Development Plan — THE 1% (milestones)

Each milestone ends in a buildable, testable state. Order matters: atmosphere systems come before threat AI so every AI test already happens inside the final mood.

## M0 — Toolchain & scaffold ✅ (done 2026-12-25)
- Vite 7 + React 19 + TS strict + R3F 9 + drei 10 + zustand 5 + postprocessing + rapier + tone + tailwind 4 installed and building clean.
- Acceptance: `npm run build` passes, dev server renders a fogged dark scene.

## M1 — World & Player (the city block)
- Procedural city block: instanced buildings (dark windows + sparse lit ones), road grid, parked cars, kiosks, generator cage, streetlamps (dead), block boundary fences.
- Player: pointer-lock look, WASD + sprint/crouch movement, capsule collision vs world (Rapier), footstep noise emitter (sprint > walk > crouch).
- Atmosphere base: FogExp2, near-black palette, faint ambient, sodium-orange accents, SMAA.
- Acceptance: walk the block at 60 fps; night mood already reads as "blackout city".

## M2 — Light Economy (the heart)
- Volumetric flashlight (drei SpotLight) with toggle, battery drain, flicker <20%, die at 0%.
- Battery pickups (3 types), inventory count, HUD (diegetic flashlight body + grid pager).
- Interaction system (`E`): pickups, doors/shutters, radio crank, fuel, phone.
- Post chain v1: Bloom + Vignette + Grain.
- Acceptance: a full battery run-through changes player behavior (light on vs off decisions).

## M3 — The Watchers (threat AI)
- Watcher: silhouette mesh, state machine DORMANT→PATROL→INVESTIGATE→HUNT→RETREAT.
- Senses: light exposure (beam visible ~3× its radius), noise events (footsteps, generator, crank, decoys), line-of-sight blockers (cars, fences).
- Decoy lantern (`G`): thrown lit lure; pooled, physics-driven.
- Strong-light safe zones; Watcher fairness telegraphs (radio hiss, flashlight dip, drone rise); HUNT stamina window.
- Fail state + respawn at night checkpoint.
- Acceptance: readable stealth loop — player can always explain a death.

## M4 — Systems & Narrative
- Block Power meter: trickle drain, fuel cans, generator surge + map-wide noise event.
- Night objectives + progression (3 nights, thresholds per GAME_DESIGN.md §6).
- Radio codes (frequency puzzle) + phone events; event director (transformer blast, knocking, Minute of Silence, ghost flicker).
- Endings: DAWN / FIRST LIGHT / BLACKOUT / PERFECT GRID; night-end summary screens; localStorage saves.
- Acceptance: a complete 20–25 min run, start to an ending.

## M5 — Audio (the suspense layer)
- Tone.js procedural: city hum, wind, generator loop, heartbeat, static, stingers, Minute-of-Silence bus duck.
- CC0 samples: footsteps per surface, clicks, glass, thunder (Kenney/OpenGameArt) via spatial PannerNode.
- Acceptance: audio carries threat information the player can act on with eyes closed.

## M6 — Polish & Performance (the 10/10 pass)
- Night 3 storm (rain streaks, lightning with reduced-flashing setting), ghost-flicker event, ChromaticAberration pulses.
- Menus: main/pause/settings (quality presets, sensitivity, subtitles, reduced flashing), "desktop recommended" notice on small screens.
- Perf pass: instancing audit (<150 draw calls), object pooling, zero hot-path allocations, 60 fps @1080p Medium target; on-screen stats in debug mode.
- Acceptance: perf targets met on Medium; all GAME_DESIGN.md §12 bars green.

## M7 — Ship
- Production build, smoke-test in browser, README final, LICENSE (MIT code / CC0 assets).
- Push everything to github.com/faisukhan01/thesurviveblackout (token provided by user; token rotated/revoked right after push).
- Optional: shareable preview link.

## Working agreements
- TypeScript strict, no `any` in game logic.
- One zustand store per domain (game, audio, settings) — no god-store.
- Every system lives in `src/systems/*`, scene composition in `src/scene/*`, UI in `src/ui/*`.
- Perf-sensitive code: no per-frame React state updates; mutate refs, commit to store on threshold crossings only.
