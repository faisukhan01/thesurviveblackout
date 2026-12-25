import { useStore, loadProgress } from '../state/store'
import { retryNight, continueToNextNight } from '../systems/night'
import { backToMenu, launchGame } from './Menu'
import { lockControls } from '../scene/PlayerRig'
import { RT } from '../state/runtime'

function PauseMenu() {
  const setPhase = useStore((s) => s.setPhase)
  const setSettingsFrom = useStore((s) => s.setSettingsFrom)
  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/70 px-6">
      <div className="panel w-full max-w-xs p-8">
        <h2 className="text-lg font-bold tracking-[0.3em] text-white/85">PAUSED</h2>
        <div className="mt-6 flex flex-col gap-3">
          <button
            className="btn btn-primary"
            onClick={() => {
              setPhase('playing')
              lockControls()
            }}
          >
            Resume
          </button>
          <button
            className="btn"
            onClick={() => {
              setSettingsFrom('paused')
              setPhase('settings')
            }}
          >
            Settings
          </button>
          <button className="btn" onClick={backToMenu}>
            Quit to Menu
          </button>
        </div>
      </div>
    </div>
  )
}

function DeathScreen() {
  return (
    <div className="fixed inset-0 z-30 flex flex-col items-center justify-center bg-black/85 px-6">
      <div className="ending-title text-[clamp(2.5rem,8vw,5rem)] text-red-400/90" style={{ textShadow: '0 0 40px rgba(200,30,50,0.5)' }}>
        TAKEN
      </div>
      <p className="mt-4 max-w-sm text-center text-sm leading-relaxed text-white/55">
        They only needed one sound. You have {Math.max(0, 3 - RT.nightDeaths)} more{' '}
        {3 - RT.nightDeaths === 1 ? 'chance' : 'chances'} tonight.
      </p>
      <div className="mt-8 flex w-full max-w-xs flex-col gap-3">
        <button
          className="btn btn-primary"
          onClick={() => {
            retryNight()
            lockControls()
          }}
        >
          Try Again
        </button>
        <button className="btn" onClick={backToMenu}>
          Abandon the Block
        </button>
      </div>
    </div>
  )
}

function Summary() {
  const night = useStore((s) => s.summaryNight)
  const stats = useStore((s) => s.summaryStats)
  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/80 px-6">
      <div className="panel w-full max-w-md p-8">
        <div className="hud-label">06:00 — THE SKY CRACKS GREY</div>
        <h2 className="mt-2 text-2xl font-black tracking-[0.2em] text-emerald-300/90">NIGHT {night} SURVIVED</h2>
        <div className="mt-5 flex flex-col gap-2 text-sm text-white/65">
          {stats.map((s) => (
            <div key={s} className="flex justify-between border-b border-white/5 pb-1.5">
              <span>{s.split(':')[0]}</span>
              <span className="text-white/90">{s.split(':').slice(1).join(':').trim()}</span>
            </div>
          ))}
        </div>
        <button
          className="btn btn-primary mt-8"
          onClick={() => {
            continueToNextNight()
            if (useStore.getState().phase === 'playing') lockControls()
          }}
        >
          {night >= 3 ? 'See the Dawn' : 'Sleep Until Dusk'}
        </button>
      </div>
    </div>
  )
}

const ENDINGS: Record<string, { title: string; color: string; glow: string; prose: string }> = {
  DAWN: {
    title: 'DAWN',
    color: 'text-sky-300/90',
    glow: 'rgba(120,180,255,0.4)',
    prose:
      'The sun rises on a block still standing — dimmer than yesterday, but alive. Somewhere across the city, a radio reads the next night\u2019s roll call.',
  },
  FIRST_LIGHT: {
    title: 'FIRST LIGHT',
    color: 'text-amber-300/95',
    glow: 'rgba(255,180,90,0.5)',
    prose:
      'You held the block. At 06:04 the substation hums back to life, and every dead window on your street seems to stay dark out of respect for yours.',
  },
  PERFECT_GRID: {
    title: 'PERFECT GRID',
    color: 'text-emerald-300/95',
    glow: 'rgba(60,255,140,0.5)',
    prose:
      'Every code decoded. Not one sound wasted. Not one life lost. The 1% held — and the city, just for a moment, felt like it noticed.',
  },
  BLACKOUT: {
    title: 'BLACKOUT',
    color: 'text-red-400/90',
    glow: 'rgba(200,30,50,0.45)',
    prose:
      'The city took another block tonight. The radio reads the next name on the protected list. It isn\u2019t yours.',
  },
}

function EndingScreen() {
  const ending = useStore((s) => s.ending)
  const e = ENDINGS[ending ?? 'DAWN']
  const p = loadProgress()
  return (
    <div className="fixed inset-0 z-30 flex flex-col items-center justify-center bg-black/88 px-6">
      <div
        className={`ending-title text-[clamp(2.6rem,9vw,5.5rem)] ${e.color}`}
        style={{ textShadow: `0 0 50px ${e.glow}` }}
      >
        {e.title}
      </div>
      <p className="mt-5 max-w-md text-center text-sm leading-relaxed text-white/60">{e.prose}</p>
      <div className="mt-6 text-[11px] tracking-[0.25em] text-white/35">
        DEATHS {RT.deaths} · INCIDENTS {RT.incidentsSurvived} · ENDINGS UNLOCKED {p.endingsSeen.length}/4
      </div>
      <div className="mt-8 flex w-full max-w-xs flex-col gap-3">
        <button className="btn btn-primary" onClick={() => launchGame(1)}>
          Play Again
        </button>
        <button className="btn" onClick={backToMenu}>
          Main Menu
        </button>
      </div>
    </div>
  )
}

export { PauseMenu, DeathScreen, Summary, EndingScreen }
