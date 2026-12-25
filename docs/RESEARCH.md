# Research Notes — THE 1% (2026-12-25)

## 1. The flashlight is the genre's emotional engine

- The flashlight works as **emotional reassurance**: players keep it on because a dark screen feels hostile — that discomfort is a design asset, not a bug (dreadmith.com, "How to Manage Flashlight Battery in Horror Games").
- The strongest modern horror games make light **a double-edged tool**: it reveals *and* exposes. Fearwoods: "turning on a flashlight lets you see but also attracts the creature". This directly validates our core tension: *light lets you see, light lets them see you*.
- Light-as-weapon lineage (Alan Wake, Alan Wake's American Nightmare — flashlight-to-vulnerability mechanic, Bloody Disgusting's "A Look At Lighting In Horror Games") shows light can be offense; we chose **light-as-resource + light-as-lure** instead, because scarcity (battery) creates better decisions than light-as-gun.

**Design consequences for THE 1%:**
1. Battery drain is always on while lit — the player pays constantly for comfort.
2. Exposure: beam visibility to enemies ≈ 3× its illumination radius for the player.
3. Dim battery = accidental stealth mode — a beautiful emergent behavior, kept.
4. Decoy lanterns: light can be *spent* to move enemies — light as a verb, not just a toggle.

## 2. Similar games and the gap we occupy

| Game | What it does | What we take / leave |
|---|---|---|
| **Survive the Blackout** (Baby Robot Games) | Narrative choice-based blackout survival | Take: incident/decision flavor. Leave: it's 2D text-choice; we go 3D first-person. |
| **BLACKOUT** (INNERVISION) | First-person house horror, dark house | Take: darkness readability. Leave: indoor scope; ours is an open city block. |
| **DAY-0: BLACKOUT** (Roblox) | "City went dark. Restore the power. Survive." | Validates the restore-power fantasy + threat pairing; we add the battery/light economy and stealth depth. |
| **Neverdark** (Slitherine) | RTS after a global blackout | Take: infra-collapse atmosphere. Leave: strategy view. |
| **The Long Dark / Don't Escape** (reference class) | Scarcity-driven survival decisions | Take: scarcity → decision design; readable failure states. |

**Gap:** a first-person, 3D, city-block blackout survival game with a battery/light economy and sound-based stealth threats **on the open web, no install** — that combination is unoccupied. Our niche.

## 3. Stack validation

- R3F is production-proven for web games (pmndrs official examples gallery: r3f.docs.pmnd.rs/getting-started/examples; community game repos like snake-cubed).
- pmndrs/postprocessing is the de-facto horror post stack (Bloom/Vignette/Noise/ChromaticAberration) and integrates natively with R3F.
- Rapier (@dimforge) is the current performance king of JS-ecosystem physics (Rust→WASM), confirmed in ecosystem docs and widely adopted by @react-three/rapier.
- Node/npm toolchain in this environment: Node v24.23.0, npm 11.21.3, git 2.47.3 — Vite 7 + TypeScript 5.9 fully supported.

## 4. Free/CC0 audio sources (no attribution required, nothing paid)

- **Kenney.nl** audio categories (UI, impacts, RPG audio, more) — CC0, "credit not mandatory" (kenney.nl/assets/category:Audio).
- **OpenGameArt** CC0 SFX collections (100 CC0 SFX packs and similar).
- Fallback: full procedural synthesis via Tone.js (drone, static, heartbeat, stingers) — zero external files needed.

## 5. Sources actually opened via search

- https://r3f.docs.pmnd.rs/getting-started/examples
- https://www.dreadmith.com/post/how-to-manage-flashlight-battery-in-horror-games
- https://bloody-disgusting.com/news/3227846/horror-declassified-a-look-at-lighting-in-horror-games/
- https://kenney.nl/assets/category:Audio
- https://www.youtube.com/watch?v=0IvtOjJ5PJo (Survive the Blackout — premise)
- https://www.youtube.com/watch?v=P5Suv24tJlU (BLACKOUT — INNERVISION)
- https://nearform.com/insights/react-three-fiber (R3F overview)
