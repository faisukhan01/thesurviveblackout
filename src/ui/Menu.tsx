import { AudioEngine } from '../systems/audio'
import { startNight } from '../systems/night'
import { useStore, applySettingsFlags } from '../state/store'
import { lockControls } from '../scene/PlayerRig'
import { loadProgress } from '../state/store'

/** Shared launch flow (used by New Game, Continue, Retry). */
export function launchGame(night: number, battery = 100) {
  void AudioEngine.init().then(() => {
    const s = useStore.getState().settings
    AudioEngine.setVolume(s.volume)
    AudioEngine.setAmbience(night)
  })
  applySettingsFlags(useStore.getState().settings)
  startNight(night, battery)
  useStore.getState().setPhase('playing')
  lockControls()
}

export function backToMenu() {
  AudioEngine.stopAllGameplay()
  useStore.getState().setPhase('menu')
  useStore.getState().refreshSave()
}

function MainMenu() {
  const phase = useStore((s) => s.phase)
  const hasSave = useStore((s) => s.hasSave)
  const saveNight = useStore((s) => s.saveNight)
  const setPhase = useStore((s) => s.setPhase)
  const setSettingsFrom = useStore((s) => s.setSettingsFrom)
  void phase

  const p = loadProgress()
  const endings = p.endingsSeen.length

  return (
    <div className="fixed inset-0 z-30 flex flex-col items-center justify-center bg-gradient-to-b from-black/60 via-black/30 to-black/80 px-6">
      <div className="title-main text-[clamp(3.5rem,12vw,8.5rem)]">THE 1%</div>
      <div className="title-sub mt-3 text-[clamp(0.7rem,2vw,1.1rem)]">Survive the Blackout</div>
      <div className="mt-1.5 text-[10px] tracking-[0.4em] text-white/30">V2.0 — CITY OVERHAUL · THIRD-PERSON SURVIVOR</div>
      <p className="mt-6 max-w-md text-center text-sm leading-relaxed text-white/55">
        The city went dark at 02:14 AM. Emergency reserve holds <span className="text-emerald-300/90">1%</span> of the
        grid — and your block is part of that 1%. Keep your lights alive until dawn.
      </p>

      <div className="mt-9 flex w-full max-w-xs flex-col gap-3">
        <button className="btn btn-primary" onClick={() => launchGame(1)}>
          New Game
        </button>
        {hasSave && (
          <button className="btn" onClick={() => launchGame(saveNight)}>
            Continue — Night {saveNight}
          </button>
        )}
        <button
          className="btn"
          onClick={() => {
            setSettingsFrom('menu')
            setPhase('howto')
          }}
        >
          How to Play
        </button>
        <button
          className="btn"
          onClick={() => {
            setSettingsFrom('menu')
            setPhase('settings')
          }}
        >
          Settings
        </button>
      </div>

      {endings > 0 && (
        <div className="mt-6 text-[11px] tracking-[0.3em] text-emerald-300/60">
          ENDINGS DISCOVERED {endings}/4
        </div>
      )}

      <div className="absolute bottom-4 flex flex-col items-center gap-1 px-4 text-center text-[10px] tracking-[0.2em] text-white/30">
        <span>WASD / ARROW KEYS MOVE · MOUSE LOOK · F LIGHT · E USE · G LANTERN · ON-SCREEN CONTROLS INCLUDED</span>
        <span>BUILT WITH THREE.JS · REACT THREE FIBER · TONE.JS — 100% FREE & OPEN-SOURCE</span>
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
        <h2 className="text-xl font-bold tracking-[0.25em] text-white/90">FIELD MANUAL</h2>
        <p className="mt-3 text-sm leading-relaxed text-white/60">
          Survive three nights. Scavenge batteries, keep the block powered, and never forget the one rule of the
          blackout: <span className="text-amber-300/90">light lets you see — and light lets them see you.</span>
        </p>

        <h3 className="mt-6 text-xs tracking-[0.3em] text-white/45">CONTROLS</h3>
        <div className="mt-3 grid grid-cols-1 gap-2 text-sm text-white/70 sm:grid-cols-2">
          <div><span className="kbd">W A S D</span> move</div>
          <div><span className="kbd">MOUSE</span> look</div>
          <div><span className="kbd">SHIFT</span> sprint — loud</div>
          <div><span className="kbd">CTRL / C</span> crouch — quiet</div>
          <div><span className="kbd">F</span> flashlight</div>
          <div><span className="kbd">E</span> interact</div>
          <div><span className="kbd">G</span> throw lit lantern (decoy)</div>
          <div><span className="kbd">ESC</span> pause</div>
        </div>

        <h3 className="mt-6 text-xs tracking-[0.3em] text-white/45">THE WATCHERS</h3>
        <p className="mt-3 text-sm leading-relaxed text-white/60">
          They navigate by sound and light, not sight. Your beam is visible from far beyond its reach. Sprinting
          carries across streets; crouching is nearly silent. A lit lantern thrown with <span className="kbd">G</span>{' '}
          pulls them to wherever it lands. Strong light zones — flickering lamps, the generator floodlight — are the
          only places they will not follow.
        </p>

        <h3 className="mt-6 text-xs tracking-[0.3em] text-white/45">SURVIVAL</h3>
        <p className="mt-3 text-sm leading-relaxed text-white/60">
          The flashlight burns battery while lit; below 20% it flickers. Spare cells auto-load when you hit zero. From
          Night 2, Block Power drains constantly — feed the generator, but know that its roar is a beacon for every
          Watcher on the map. The radio repeats a code. Somewhere, a kiosk waits for it.
        </p>

        <button className="btn mt-8" onClick={() => setPhase(settingsFrom)}>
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

        <div className="mt-5 flex items-center justify-between">
          <span className="text-sm text-white/70">Subtitles for audio cues</span>
          <button
            className={`btn w-28 ${settings.subtitles ? 'btn-primary' : ''}`}
            onClick={() => patchSettings({ subtitles: !settings.subtitles })}
          >
            {settings.subtitles ? 'ON' : 'OFF'}
          </button>
        </div>

        <div className="mt-3 flex items-center justify-between">
          <span className="text-sm text-white/70">Reduce flashing effects</span>
          <button
            className={`btn w-28 ${settings.reducedFlashing ? 'btn-primary' : ''}`}
            onClick={() => patchSettings({ reducedFlashing: !settings.reducedFlashing })}
          >
            {settings.reducedFlashing ? 'ON' : 'OFF'}
          </button>
        </div>

        <button className="btn mt-8" onClick={() => setPhase(settingsFrom)}>
          Back
        </button>
      </div>
    </div>
  )
}

export { MainMenu, HowTo, SettingsPanel }
