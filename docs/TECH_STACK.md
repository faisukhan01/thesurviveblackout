# THE 1% — Tech Stack (final, all free/open-source)

Decision date: 2026-12-25. Constraint honored: **100% free / open-source, nothing paid.**

## Chosen stack

| Layer | Choice | License | Why |
|---|---|---|---|
| Rendering | **Three.js r180+ via React Three Fiber v9** | MIT | Component model + hooks over raw three.js; huge production adoption; fastest safe iteration for a code-only workflow (no editor GUI available in this environment) |
| 3D helpers | **Drei v10** | MIT | PointerLockControls, volumetric `SpotLight`, `Text`, `useProgress`, sky/fog helpers out of the box |
| Physics | **Custom deterministic AABB collision (built-in)** | — | The whole world is axis-aligned (buildings, cars, fences, props) — a two-pass circle-vs-AABB solver is lighter than a physics engine, zero-WASM, and 100% deterministic. Rapier stays reserved for future dynamic props. |
| Character | **glTF (Soldier.glb, three.js examples / Mixamo) + drei `useAnimations`** | MIT / CC | Fully animated third-person survivor (Idle/Walk/Run) with clip crossfading; a Mixamo FBX path (FBXLoader) is reserved for user-supplied hero characters. |
| State | **Zustand v5** | MIT | Tiny store without provider ceremony; ideal for game state (battery, night, threat level) |
| Post-processing | **@react-three/postprocessing** (pmndrs/postprocessing) | MIT | Bloom, Vignette, Noise/Grain, ChromaticAberration, SMAA — the exact horror toolkit |
| Audio | **Tone.js** (procedural) + **Web Audio API** | MIT | Everything synthesized in-engine (wind, hum, heartbeat, stingers, thunder, generator): no files, no licensing risk, tiny payload; distance-based gain gives spatial information |
| UI / HUD | **React 19 + Tailwind CSS v4** | MIT | Fast HUD/menu iteration, responsive overlays |
| Language | **TypeScript 5.9** | Apache-2.0 | Strict mode catches game-logic bugs before runtime |
| Build | **Vite 7** | MIT | Instant HMR, tree-shaking, code-splitting for the <5s load target |
| Tweens/effects | Hand-rolled + CSS; GSAP optional later (now 100% free) | — | Keep the dependency graph minimal |

## Alternatives considered and rejected (with reasons)

- **Unity (WebGL export):** editor not available in this sandbox; WebGL builds are 20–50 MB+ and slow-loading; licensing terms changed repeatedly. Not code-only friendly.
- **Unreal (Pixel Streaming):** requires GPU streaming servers — that is a paid service. Violates the constraint.
- **Godot 4 (HTML5 export):** excellent engine, but web export is heavy and the editor-driven workflow doesn't fit a no-GUI sandbox.
- **PlayCanvas:** cloud editor is account/subscription-shaped (free tier forces public projects); workflow is editor-first, not code-first.
- **Babylon.js:** a genuinely strong engine and MIT-licensed — viable plan B — but the pmndrs ecosystem (drei + postprocessing + zustand) is a better fit for this art-heavy, atmosphere-first game and matches the R3F choice.
- **Vanilla three.js:** zero framework overhead, but ~30% more boilerplate for the same result and no drei helpers; R3F still compiles down to plain three.js scenes, so perf is identical where it matters.
- **Cannon-es / Ammo.js / Oimo.js:** older, slower, or less maintained than Rapier.
- **Howler.js:** only helps with file playback; our audio is procedural-first (Tone.js) + native Web Audio spatialization. Dropped to keep deps lean.

## Asset & performance policy

- **Geometry:** built procedurally in code (instanced buildings, streets, props) — no external model downloads needed for v1; if models are added later: glTF/GLB + Draco/meshopt via glTF-Transform.
- **Textures:** none in v1 (vertex colors + materials); KTX2/Basis only if photographic textures are ever needed.
- **Audio:** Tone.js synthesis + CC0 samples kept small (OGG/MP3, total < 3 MB).
- **Bundle:** route-level code-splitting, `chunkSizeWarningLimit` tuned, three.js tree-shaken via Vite.

## Runtime targets

- Desktop-first (pointer lock). Browsers: last 2 versions of Chrome/Edge/Firefox/Safari.
- WebGL2 required; a graceful "your browser can't run this" screen otherwise.
- Quality presets (Low/Medium/High) scale DPR, post-processing chain, fog density and rain count.
