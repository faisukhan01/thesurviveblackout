# THE 1% — Survive the Blackout
## Game Design Document — v1.0 (2026-12-25)

> Note: repo docs English mein hain (GitHub/code convention). Urdu/Hindi translation on request.

## 1. High Concept

A first-person, single-player survival-horror game for the web, set during a city-wide blackout. The power grid collapsed at 02:14 AM. Emergency reserve holds **1%** of normal capacity — and your block is one of the few "protected blocks" receiving it. Keep your lights alive until dawn with a dying flashlight, scarce batteries, a noisy generator and your wits. The dark is not empty.

- **Genre:** first-person survival horror / light-stealth sandbox
- **Platform:** web (desktop-first), runs in the browser, no install
- **Session length:** ~20–25 minutes (3 nights), plus replays for other endings
- **Audience:** 12+ — suspense and tension, no gore
- **Hook:** "Light lets you see. Light lets *them* see you."

## 2. Premise & the Title

The city went dark in seconds: substations tripping one after another like dominoes. The emergency grid holds **1%** of normal capacity, routed to a handful of protected blocks — yours is one. Somewhere between the transformer hum and the fog, the Watchers wake. You are one of **the 1%**: one block, one generator, one night at a time.

## 3. Design Pillars

1. **Suspense over jump scares.** Dread is built from sound design, light management and what the player *cannot* see. Scares are consequences, not scripted pop-ups.
2. **Scarcity forces decisions.** Every watt, fuel can and moment of noise is a trade-off. Batteries are the currency of survival.
3. **Light is a double-edged tool.** Visibility versus exposure. The player's greatest asset is also the enemy's beacon — the tension core validated by research (see RESEARCH.md).
4. **Atmosphere first.** Fog, film grain, sodium-orange accents, procedural drones. The city itself is the antagonist's mask.
5. **Fair, readable failure.** The player can always name why they died: too much light, too much noise, or greed. Death is a lesson, not a trick.

## 4. Core Loop (60–120 second micro-cycle)

**Scan** (listen, look, judge darkness) → **Decide** (light on/off, route, speed) → **Act** (move / scavenge / divert power) → **React** (threat response: freeze, decoy, run) → **Recover** (batteries, safe light zones) → **Advance** (night objective one step closer).

The macro-loop is the night: each night has one objective, one new system, and a rising threat budget.

## 5. Systems

### 5.1 Battery & Light (the economy)
- **Flashlight** (toggle `F`): volumetric cone, drains battery while on, flickers below 20%, dies at 0%.
- **Battery pickups:** AA pack (+25%), lantern cell (+40%), car battery (+60%). Placement rewards exploring *away* from the objective.
- **Free safe light:** dead streetlamps flicker back for short windows; strong light zones (generator floodlight, lit shop windows) are Watcher-proof but static — you can't take them with you.
- **Exposure rule:** a bright flashlight is visible to Watchers from ~3× the distance it lights for you. Below 40% battery the cone dims and you become stealthy by accident — a beautiful emergent tension.

### 5.2 The Watchers (threats)
Tall, thin silhouettes that navigate by **sound and light**, not sight. They are the reason silence matters.

- **States:** `DORMANT → PATROL → INVESTIGATE → HUNT → RETREAT`
- **Senses:** flashlight beam (far), footsteps/sprint (medium), generator roar (whole map), thrown decoys (they investigate the *light*, not you).
- **Counter-play:** kill the light, crouch, stand still, throw a lit lantern as a decoy, break line-of-sight behind cars, reach a strong-light zone.
- **Rule of fairness:** a Watcher telegraphs — radios hiss, the flashlight dips, a low drone rises — before it commits. `HUNT` has a strict stamina window: outrun it or break the chase, never out-fight it.
- **Hard limit:** Watchers never enter strong light zones. The map becomes a chess board of lit islands in black water.

### 5.3 Generator & Block Power ("the 1% meter")
- The **Block Power meter (0–100%)** is the run's spine: the trickle grid drains it all night; fuel cans restore; running the **generator** surges it — but the roar is a map-wide noise magnet that raises the Watcher budget for ~45 seconds.
- **Night win condition:** hold Block Power above the night's threshold until 06:00 (dawn) — or, in the "dark path", survive with the block dead for a riskier, higher-reward finale.

### 5.4 Radio & Phone (narrative + hints)
- **Hand-crank radio:** broadcasts frequency numbers and coded phrases; decoding reveals safe codes (locked kiosks), fuel stashes and incident warnings. Cranking it makes noise.
- **Public phone rings** during incidents. Answer for story fragments + a practical tip (where batteries spawned, where a Watcher is). Answering costs noise. Not answering costs information.

### 5.5 Strange Incidents (event director)
A director layers scripted + random events so no two nights feel the same:
transformer explosion (shifts which streets have flickering light), knocking on shutters, pigeon swarm burst, distant sirens, a "ghost flicker" where the whole city's lights twitch for one frame, and the **Minute of Silence** — every ambient sound drops out for 60 seconds because *something* is walking your street.

## 6. Night Structure

| Night | Title | New System | Threat | Objective |
|---|---|---|---|---|
| 1 | *Learn the Dark* | Flashlight + batteries | 1 Watcher | Collect 3 battery caches, survive to dawn |
| 2 | *Feed the Block* | Generator + fuel + radio | 2–3 Watchers | Keep Block Power ≥ 40% until dawn |
| 3 | *The 1%* | Storm + finale choice | 3+ Watchers | Hold the block OR flee with what you saved |

## 7. Endings

- **DAWN** — survive all nights (any power level). Good.
- **FIRST LIGHT** — hold Block Power ≥ 60% at dawn on all three nights. Best.
- **BLACKOUT** — you die or the block dies. The city swallows another block; the radio reads the next night's roll of protected addresses.
- **PERFECT GRID** — all radio codes decoded, no deaths, full power. Unlock: developer commentary mode + neon "1%" badge.

## 8. Controls (desktop, keyboard + mouse)

| Input | Action |
|---|---|
| `W A S D` | Move |
| Mouse | Look (pointer lock) |
| `Shift` | Sprint (noisy) |
| `Ctrl` / `C` | Crouch (quiet, slow) |
| `F` | Flashlight toggle |
| `E` | Interact (pick up, crank, fuel, answer) |
| `G` | Drop lit lantern (decoy) |
| `Tab` | Objectives / night log |
| `Esc` | Pause |

## 9. HUD & UX

- **Diegetic-first:** battery % lives on the flashlight body; Block Power lives on a wrist "grid pager"; no floating bars until the tension demands one.
- **Tension telegraphy:** vignette tightens and a heartbeat rises as battery/threat state worsens; film grain intensity tracks the event director's tension score.
- **Menus:** main menu, pause, settings (quality preset Low/Med/High, mouse sensitivity, subtitles, reduced flashing), night-end summary.
- **Save:** localStorage — night checkpoints + best endings.
- **Accessibility:** subtitles for audio-only cues, no mandatory strobe effects (option to soften lightning/flicker).

## 10. Audio Design

- **Procedural base (Tone.js):** city hum, wind layers, generator loop, heartbeat, radio static, stingers — zero licensing risk, tiny payload.
- **CC0 samples** (Kenney.nl / OpenGameArt, see RESEARCH.md): footsteps (concrete/grass), clicks, glass, thunder — spatialized via Web Audio `PannerNode` (HRTF) so players can *hear* where the Watcher is.
- **The mix is information:** the audio bus ducks under the Minute of Silence and ducks the player's own hum when a Watcher is near.

## 11. Art Direction

- **Palette:** near-black blue base (`#05060a`), sodium-orange accents (`#ff9d45`), warm-white flashlight cone, sparse green LEDs (the living 1%).
- **World:** one procedurally-assembled city block — instanced low-poly buildings (almost all windows dark; a handful lit = the 1%), parked cars, shutters, kiosks, the generator cage.
- **Light & weather:** `FogExp2`, volumetric flashlight (drei `SpotLight`), flickering sodium lamps, rain streaks + lightning on Night 3.
- **Post-processing:** Bloom (subtle), Vignette, Noise/Grain, ChromaticAberration pulse on threat hits, SMAA.

## 12. Performance Targets (the 10/10 bar)

- Draw calls < 150 (instancing + merged geometry), scene triangles < 500k
- 60 fps at 1080p on a mid-range laptop (Medium preset); 30+ fps on Low
- Initial load < 5 s on broadband (code-splitting; no texture assets unless CC0-compressed)
- No frame hitches when a Watcher spawns (object pooling, no runtime allocations in hot paths)

## 13. Scope — v1 (explicit)

**In:** one city-block map, 3 nights, Watcher threat type, full core loop (battery/generator/radio/phone/incidents), 4 endings, menus/settings, save, desktop controls.
**Out (v1, deliberately):** multiplayer, mobile touch controls (page shows a "desktop recommended" notice; touch support later), voice acting, localization, additional enemy types.

Anything beyond this list is v2 material — agreed before development starts.
