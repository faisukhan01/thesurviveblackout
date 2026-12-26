# THE 1% — Port Meridian

**Rise. Rob. Survive.** An original single-player, open-world crime sandbox for the
browser — inspired by the GTA genre, built from scratch (no Rockstar assets, UI,
maps, characters or names). A compact fictional coastal city in the middle of
rolling blackouts; you are **Alex “Rook” Rahman**, a wheelman back in town, flat
broke, working for the fixer **Mara Velez**.

**Play:** https://thesurviveblackout.vercel.app/

![gameplay](docs/img/street.png)

## The loop (strict)

Explore → find opportunity → commit the job → react to consequences →
escape & hide → get paid → upgrade → unlock harder jobs.

- **“Small Time” mission (fully playable):** reach the restaurant → hold **E**
  to empty the register → alarm, ★★ heat → lose the police → bank the take at
  the **safehouse** → results screen → replayable.
- **Free-roam robberies:** 9 more counters across the districts, each with cash,
  alarm and cooldown.
- **Police:** dispatch → approach → pursuit (cruisers + foot officers) →
  search cooldown → escape or **BUSTED** (fine + respawn). No teleporting cops —
  they spawn out of sight and converge on your last seen position.
- **Driving:** walk to any parked car, press **E**, drive (W/S/A/D, Space
  brake). Engine audio, collision damage, follow-cam.

## Districts

Civic Plaza · Downtown · Greenway Park · Old Quarter · Neon Strip ·
Harbour Front · Residential Edge — each with its own identity, street
furniture, shops and chase routes.

## Day / night

`DAY` / `NIGHT` / `AUTO` (5-minute cycle) in the HUD chip or Settings —
lit windows, street lamps, headlights and traffic signals all react to the
blend.

## Controls

| Input | Action |
| --- | --- |
| `W A S D` / arrows | Move / drive |
| Mouse | Look |
| `Shift` | Sprint (burns stamina) |
| `E` | Interact — rob / enter-exit vehicle / start job |
| `Space` | Handbrake (in car) |
| `Esc` | Pause (Resume · Map · Missions · Settings · Save) |
| `F3` | Performance overlay (FPS) |

On-screen d-pad + RUN/ACT/MENU buttons are included for touch.

## Performance gates (design bible v2.0)

- Initial load target < 8 s on normal broadband (Vite + GLB assets, lazy 3D)
- 60 FPS target on mid-range desktop at Medium preset; Low preset playable
- Draw calls < 200 in the active view (instanced traffic / props)
- Active simulation: 8 traffic vehicles + 10 pedestrians (budget per bible:
  8–15 peds, 4–8 traffic)
- Save: versioned `localStorage` (settings `t1p_settings_v3`, stats
  `t1p_stats_v3`, save `t1p_save_v3`) — clearing browser data erases saves.

## Stack

three.js + React Three Fiber 9 · Drei 10 · postprocessing · Zustand 5 ·
Tone.js 15 (100% synthesized audio — zero audio files) · React 19 ·
Tailwind CSS 4 · TypeScript 5.9 (strict) · Vite 7 · Blender 4.2 asset pipeline
(`scripts/blen/`) · Playwright-style visual QA via headless browser screenshots.

Licences: see [ASSET_CREDITS.md](./ASSET_CREDITS.md) (fonts SIL OFL, character
MIT/three.js examples, everything else original or MIT).

## Development

```bash
npm install
npm run dev      # vite dev server
npm run build    # -> dist/
npm run preview  # serve the production build locally
```

Deployed on Vercel via Git integration — every push to `main` ships a new
production build.

## Design bible

Game direction follows the attached **Open-World Crime Game Bible v2.0**:
Port Meridian identity, palette (`#080B12 / #151B27 / #F2F4F8 / #FF3B55 /
#FFC857 / #6BCBDF`), Barlow Condensed + Inter typography, HUD layout rules,
police state machine, robbery abstraction, audio layering, performance gates
and the vertical-slice-first rule. Campaign acts II–IV, more vehicles, the
phone and interiors come only after this slice ships.
