import { AudioEngine } from '../systems/audio'
import { resetCity } from '../state/runtime'
import { useStore } from '../state/store'
import { lockControls } from '../scene/PlayerRig'

/** Shared launch flow. */
export function launchGame() {
  void AudioEngine.init().then(() => {
    const s = useStore.getState().settings
    AudioEngine.setVolume(s.volume)
    AudioEngine.uiStart()
    AudioEngine.setMenuMusic(false)
  })
  resetCity(true)
  useStore.getState().setPhase('playing')
  lockControls()
}

export function backToMenu() {
  useStore.getState().setPhase('menu')
}

const TOD = ['DAY', 'NIGHT', 'AUTO'] as const

function MainMenu() {
  const setPhase = useStore((s) => s.setPhase)
  const setSettingsFrom = useStore((s) => s.setSettingsFrom)
  const bestCash = useStore((s) => s.bestCash)

  return (
    <div className="fixed inset-0 z-30 flex flex-col items-center justify-center bg-gradient-to-b from-black/55 via-black/25 to-black/85 px-6">
      <div className="title-main text-[clamp(3.2rem,11vw,8rem)]">THE 1%</div>
      <div className="title-sub mt-3 text-[clamp(0.75rem,2.2vw,1.2rem)]">CRIME CITY</div>
      <div className="mt-1.5 text-[10px] tracking-[0.4em] text-white/30">
        V3.0 — OPEN CITY · ROBBERY · POLICE PURSUIT · DAY &amp; NIGHT
      </div>
      <p className="mt-6 max-w-md text-center text-sm leading-relaxed text-white/55">
        Hit the counters, stack the cash, dodge the heat. Rob <span className="text-emerald-300/90">10 marked shops</span> across
        the city — but every alarm brings patrol units, and they don&apos;t stop for anyone.
      </p>

      <div className="mt-9 flex w-full max-w-xs flex-col gap-3">
        <button className="btn btn-primary" onMouseEnter={() => AudioEngine.uiHover()} onClick={launchGame}>
          New Game
        </button>
        <button
          className="btn" onMouseEnter={() => AudioEngine.uiHover()}
          onClick={() => { AudioEngine.uiClick(); setSettingsFrom('menu'); setPhase('howto') }}
        >
          How to Play
        </button>
        <button
          className="btn" onMouseEnter={() => AudioEngine.uiHover()}
          onClick={() => { AudioEngine.uiClick(); setSettingsFrom('menu'); setPhase('settings') }}
        >
          Settings
        </button>
      </div>

      {bestCash > 0 && (
        <div className="mt-6 text-[11px] tracking-[0.3em] text-emerald-300/60">
          BEST HAUL ${bestCash.toLocaleString()}
        </div>
      )}

      <div className="absolute bottom-4 flex flex-col items-center gap-1 px-4 text-center text-[10px] tracking-[0.2em] text-white/30">
        <span>WASD MOVE · MOUSE LOOK · SHIFT SPRINT · E ROB · ON-SCREEN CONTROLS INCLUDED</span>
        <span>3D ASSETS MODELED IN BLENDER · THREE.JS + REACT THREE FIBER — 100% FREE &amp; OPEN-SOURCE</span>
      </div>
    </div>
  )
}

function HowTo() {
  const setPhase = useStore((s) => s.setPhase)
  const settingsFrom = useStore((s) => s.settingsFrom)
  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center px-6">
      <div className="panel max-h-[86vh] w-full max-w-2xl overflow-y-auto p-8">
        <h2 className="text-xl font-bold tracking-[0.25em] text-white/90">HOW TO PLAY</h2>
        <p className="mt-3 text-sm leading-relaxed text-white/60">
          Walk up to any marked counter (green blips on the minimap), hold <span className="kbd">E</span> to empty the
          register, and run. Every job raises your <span className="text-amber-300/90">wanted level</span> — patrol cars and
          foot officers converge on your last known spot. Stay out of their sight and the heat cools down star by star.
        </p>

        <h3 className="mt-6 text-xs tracking-[0.3em] text-white/45">CONTROLS</h3>
        <div className="mt-3 grid grid-cols-1 gap-2 text-sm text-white/70 sm:grid-cols-2">
          <div><span className="kbd">W A S D</span> move</div>
          <div><span className="kbd">MOUSE</span> look</div>
          <div><span className="kbd">SHIFT</span> sprint — cops are fast, be faster</div>
          <div><span className="kbd">E</span> hold to rob a counter</div>
          <div><span className="kbd">ESC</span> pause</div>
          <div><span className="kbd">TOUCH</span> on-screen d-pad + ROB button</div>
        </div>

        <h3 className="mt-6 text-xs tracking-[0.3em] text-white/45">THE HEAT</h3>
        <p className="mt-3 text-sm leading-relaxed text-white/60">
          ★ — one unit tails you. ★★★ — cruisers cut you off, officers sprint on foot. Get cornered while slow and it&apos;s
          <span className="text-red-300/90"> BUSTED</span>: they take a fine and drop you back at the plaza. Break line of
          sight for ~14 seconds per star to lose them. The bank pays the most — and screams the loudest.
        </p>

        <button className="btn mt-8" onMouseEnter={() => AudioEngine.uiHover()} onClick={() => { AudioEngine.uiBack(); setPhase(settingsFrom) }}>
          Back
        </button>
      </div>
    </div>
  )
}

function SettingsPanel() {
  const settings = useStore((s) => s.settings)
  const patchSettings = useStore((s) => s.patchSettings)
  const setPhase = useStore((s) => s.setPhase)
  const settingsFrom = useStore((s) => s.settingsFrom)

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center px-6">
      <div className="panel w-full max-w-md p-8">
        <h2 className="text-xl font-bold tracking-[0.25em] text-white/90">SETTINGS</h2>

        <div className="mt-6">
          <div className="hud-label">TIME OF DAY</div>
          <div className="mt-2 grid grid-cols-3 gap-2">
            {TOD.map((label, i) => (
              <button
                key={label}
                className={`btn ${settings.timeOfDay === i ? 'btn-primary' : ''}`}
                onClick={() => patchSettings({ timeOfDay: i as 0 | 1 | 2 })}
              >
                {label}
              </button>
            ))}
          </div>
          <div className="hud-sub mt-2">AUTO cycles a full day into night every 5 minutes.</div>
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
          <div className="mt-2 grid grid-cols-3 gap-2">
            {(['LOW', 'MEDIUM', 'HIGH'] as const).map((q, i) => (
              <button
                key={q}
                className={`btn ${settings.quality === i ? 'btn-primary' : ''}`}
                onClick={() => patchSettings({ quality: i as 0 | 1 | 2 })}
              >
                {q}
              </button>
            ))}
          </div>
        </div>

        <button className="btn mt-8" onMouseEnter={() => AudioEngine.uiHover()} onClick={() => { AudioEngine.uiBack(); setPhase(settingsFrom) }}>
          Back
        </button>
      </div>
    </div>
  )
}

export { MainMenu, HowTo, SettingsPanel }
void TOD
