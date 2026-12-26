import { useEffect, useState } from 'react'
import { AudioEngine } from '../systems/audio'
import { resetCity } from '../state/runtime'
import { useStore, loadBest } from '../state/store'
import { lockControls } from '../scene/PlayerRig'

/** Shared launch flow. */
export function launchGame() {
  void AudioEngine.init().then(() => {
    const s = useStore.getState().settings
    AudioEngine.setVolume(s.volume)
    AudioEngine.uiStart()
    AudioEngine.setMenuMusic(false)
  })
  resetCity(true, true)
  useStore.getState().setPhase('playing')
  lockControls()
}

const TOD: [string, 0 | 1 | 2 | 3][] = [['DAY', 0], ['EVE', 3], ['NIGHT', 1], ['AUTO', 2]]

/* ---------------------------------------------------------------- main menu */

type Item = { label: string; action: () => void; primary?: boolean }

function MainMenu() {
  const setPhase = useStore((s) => s.setPhase)
  const setSettingsFrom = useStore((s) => s.setSettingsFrom)
  const bestCash = useStore((s) => s.bestCash)
  const [idx, setIdx] = useState(0)

  const items: Item[] = [
    { label: 'New Game', action: launchGame, primary: true },
    {
      label: 'Story',
      action: () => {
        AudioEngine.uiClick()
        setSettingsFrom('menu')
        setPhase('howto')
      },
    },
    {
      label: 'Settings',
      action: () => {
        AudioEngine.uiClick()
        setSettingsFrom('menu')
        setPhase('settings')
      },
    },
    {
      label: 'Credits',
      action: () => {
        AudioEngine.uiClick()
        setSettingsFrom('menu')
        setPhase('credits')
      },
    },
  ]

  useEffect(() => {
    const kd = (e: KeyboardEvent) => {
      if (e.code === 'ArrowDown') {
        setIdx((i) => (i + 1) % items.length)
        AudioEngine.uiHover()
      } else if (e.code === 'ArrowUp') {
        setIdx((i) => (i - 1 + items.length) % items.length)
        AudioEngine.uiHover()
      } else if (e.code === 'Enter' || e.code === 'Space') {
        items[idx].action()
      }
    }
    window.addEventListener('keydown', kd)
    return () => window.removeEventListener('keydown', kd)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [idx])

  return (
    <div className="menu-root">
      <div className="menu-col">
        <div className="menu-rule" />
        <div className="logo">
          THE <span className="accent">1%</span>
        </div>
        <div className="logo-sub">Port Meridian</div>
        <div className="tagline">Rise · Rob · Survive</div>

        <nav className="menu-list">
          {items.map((it, i) => (
            <button
              key={it.label}
              className={`menu-item ${it.primary ? 'primary' : ''} ${i === idx ? 'focused' : ''}`}
              onMouseEnter={() => { setIdx(i); AudioEngine.uiHover() }}
              onClick={it.action}
            >
              <span className="idx">{String(i + 1).padStart(2, '0')}</span>
              {it.label}
            </button>
          ))}
        </nav>
      </div>

      <div className="menu-foot">
        <div className="version-chip">V3.1 · PORT MERIDIAN · SINGLE-PLAYER BROWSER SANDBOX</div>
        <div className="menu-chips">
          {bestCash > 0 && <span className="chip" style={{ color: 'var(--gold)' }}>BEST HAUL ${bestCash.toLocaleString()}</span>}
          <span className="chip">WASD MOVE</span>
          <span className="chip">MOUSE LOOK</span>
          <span className="chip">RMB AIM · LMB FIRE</span>
          <span className="chip">SHIFT SPRINT</span>
          <span className="chip">E INTERACT</span>
          <span className="chip">F3 STATS</span>
        </div>
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------- story */

function HowTo() {
  const setPhase = useStore((s) => s.setPhase)
  const settingsFrom = useStore((s) => s.settingsFrom)
  return (
    <div className="screen-wrap">
      <div className="panel max-h-[86vh] w-full max-w-2xl overflow-y-auto p-8">
        <div className="hud-label">CHAPTER I — SMALL TIME</div>
        <h2 className="h2 mt-2">
          A CITY ON <span className="accent">ROLLED BLACKOUTS</span>
        </h2>
        <p className="hud-sub mt-4">
          Port Meridian is bleeding power. Rolling blackouts have gutted the grid, private security
          runs the dark blocks, and the harbour crowds smell like diesel and desperation. You are
          <span className="text-white/90"> Alex “Rook” Rahman</span> — a wheelman back in town, flat
          broke, owing money to the fixer <span className="text-white/90">Mara Velez</span>. One small
          job to start: hit the registers, keep the heat manageable, and stay off Detective Saara
          Malik&apos;s board.
        </p>

        <h3 className="hud-label mt-7">THE LOOP</h3>
        <p className="hud-sub mt-2">
          Explore → find opportunity → commit the job → react to consequences → escape & hide → get
          paid → upgrade → unlock harder jobs.
        </p>

        <h3 className="hud-label mt-7">CONTROLS</h3>
        <div className="mt-3 grid grid-cols-1 gap-2 text-sm text-white/70 sm:grid-cols-2">
          <div><span className="kbd">W A S D</span> move · drive</div>
          <div><span className="kbd">MOUSE</span> look</div>
          <div><span className="kbd">RMB</span> hold to aim — pistol fires</div>
          <div><span className="kbd">LMB</span> shoot while aiming</div>
          <div><span className="kbd">R</span> reload — 12 rounds</div>
          <div><span className="kbd">SHIFT</span> sprint — stamina burns fast</div>
          <div><span className="kbd">E</span> interact · rob · enter vehicle</div>
          <div><span className="kbd">ESC</span> pause</div>
        </div>

        <h3 className="hud-label mt-7">RIVAL GANGS</h3>
        <p className="hud-sub mt-2">
          Red-jacketed gang members work every block of Port Meridian. They open fire on sight —
          take cover, aim with <span className="kbd">RMB</span> and fight back: each rival down pays
          a bounty. Cops will come for whoever is still standing.
        </p>

        <h3 className="hud-label mt-7">THE HEAT</h3>
        <p className="hud-sub mt-2">
          ★ — a unit tails you. ★★★ — cruisers cut you off, officers sprint on foot. Get cornered
          while slow and it&apos;s <span style={{ color: 'var(--red)' }}>BUSTED</span>: they take a fine
          and drop you at the plaza. Break line of sight for ~14 seconds per star to cool the heat.
          The bank pays the most — and screams the loudest.
        </p>

        <button
          className="btn mt-8 max-w-[200px]"
          onMouseEnter={() => AudioEngine.uiHover()}
          onClick={() => { AudioEngine.uiBack(); setPhase(settingsFrom) }}
        >
          Back
        </button>
      </div>
    </div>
  )
}

/* ---------------------------------------------------------------- settings */

function SettingsPanel() {
  const settings = useStore((s) => s.settings)
  const patchSettings = useStore((s) => s.patchSettings)
  const setPhase = useStore((s) => s.setPhase)
  const settingsFrom = useStore((s) => s.settingsFrom)

  return (
    <div className="screen-wrap">
      <div className="panel w-full max-w-md p-8 max-h-[88vh] overflow-y-auto">
        <h2 className="h2">
          SETT<span className="accent">INGS</span>
        </h2>

        <div className="mt-6">
          <div className="hud-label">TIME OF DAY</div>
          <div className="grid grid-cols-4 gap-2 mt-2">
            {TOD.map(([label, v]) => (
              <button
                key={label}
                className={`btn ${settings.timeOfDay === v ? 'primary' : ''}`}
                onMouseEnter={() => AudioEngine.uiHover()}
                onClick={() => { AudioEngine.uiClick(); patchSettings({ timeOfDay: v }) }}
              >
                {label}
              </button>
            ))}
          </div>
          <div className="hud-sub mt-2">AUTO cycles day → sunset → night → dawn every 5 minutes.</div>
        </div>

        <div className="mt-5">
          <div className="hud-label">MOUSE SENSITIVITY</div>
          <input
            className="slider mt-2"
            type="range"
            min={0.4}
            max={2}
            step={0.1}
            value={settings.sensitivity}
            onChange={(e) => patchSettings({ sensitivity: Number(e.target.value) })}
          />
        </div>

        <div className="mt-5">
          <div className="hud-label">VOLUME</div>
          <input
            className="slider mt-2"
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={settings.volume}
            onChange={(e) => patchSettings({ volume: Number(e.target.value) })}
          />
        </div>

        <div className="mt-5">
          <div className="hud-label">QUALITY</div>
          <div className="btn-row mt-2">
            {(['LOW', 'MEDIUM', 'HIGH'] as const).map((q, i) => (
              <button
                key={q}
                className={`btn ${settings.quality === i ? 'primary' : ''}`}
                onMouseEnter={() => AudioEngine.uiHover()}
                onClick={() => { AudioEngine.uiClick(); patchSettings({ quality: i as 0 | 1 | 2 }) }}
              >
                {q}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-5">
          <div className="hud-label">ACCESSIBILITY</div>
          <div className="mt-2 flex flex-col gap-2">
            <button
              className={`btn ${settings.minimapRotate ? 'primary' : ''}`}
              onMouseEnter={() => AudioEngine.uiHover()}
              onClick={() => { AudioEngine.uiClick(); patchSettings({ minimapRotate: !settings.minimapRotate }) }}
            >
              Minimap rotation: {settings.minimapRotate ? 'ON' : 'OFF'}
            </button>
            <button
              className={`btn ${settings.reducedFlashing ? 'primary' : ''}`}
              onMouseEnter={() => AudioEngine.uiHover()}
              onClick={() => { AudioEngine.uiClick(); patchSettings({ reducedFlashing: !settings.reducedFlashing }) }}
            >
              Reduced flashing: {settings.reducedFlashing ? 'ON' : 'OFF'}
            </button>
          </div>
        </div>

        <button
          className="btn mt-8"
          onMouseEnter={() => AudioEngine.uiHover()}
          onClick={() => { AudioEngine.uiBack(); setPhase(settingsFrom) }}
        >
          Back
        </button>
      </div>
    </div>
  )
}

/* ----------------------------------------------------------------- credits */

function Credits() {
  const setPhase = useStore((s) => s.setPhase)
  const settingsFrom = useStore((s) => s.settingsFrom)
  return (
    <div className="screen-wrap">
      <div className="panel w-full max-w-lg p-8">
        <h2 className="h2">
          CRE<span className="accent">DITS</span>
        </h2>
        <div className="hud-sub mt-4 flex flex-col gap-2">
          <div>3D city, vehicles & props — modeled in Blender for this project (original).</div>
          <div>Character — three.js examples “Vanguard” (recolored in-engine); rig &amp; clips via Mixamo.</div>
          <div>Audio — real recorded field samples: firearm recordings, sirens &amp; explosions (CC0 / CC-BY, see ASSET_CREDITS.md); ambience &amp; music via Tone.js.</div>
          <div>Fonts — Barlow Condensed &amp; Inter (Google Fonts, SIL OFL licence).</div>
          <div>Engine — three.js + React Three Fiber + Zustand + Tailwind, built with Vite.</div>
          <div>Full licence records: ASSET_CREDITS.md in the repository.</div>
        </div>
        <button
          className="btn mt-8"
          onMouseEnter={() => AudioEngine.uiHover()}
          onClick={() => { AudioEngine.uiBack(); setPhase(settingsFrom) }}
        >
          Back
        </button>
      </div>
    </div>
  )
}

export { MainMenu, HowTo, SettingsPanel, Credits }
void TOD
void loadBest
