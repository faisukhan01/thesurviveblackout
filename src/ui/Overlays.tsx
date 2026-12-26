import { useEffect, useRef, useState } from 'react'
import { useStore, saveBest } from '../state/store'
import { respawnAfterBust } from '../systems/police'
import { lockControls } from '../scene/PlayerRig'
import { RT, pushSub } from '../state/runtime'
import { CITY } from '../systems/worldgen'
import { AudioEngine } from '../systems/audio'

type PauseTab = 'root' | 'map' | 'missions'

function PauseMenu() {
  const setPhase = useStore((s) => s.setPhase)
  const setSettingsFrom = useStore((s) => s.setSettingsFrom)
  const hud = useStore((s) => s.hud)
  const [tab, setTab] = useState<PauseTab>('root')
  const [saved, setSaved] = useState(false)

  const quit = () => {
    AudioEngine.uiBack()
    if (RT.cash > useStore.getState().bestCash) {
      saveBest(Math.round(RT.cash))
      useStore.getState().setBestCash(Math.round(RT.cash))
    }
    saveGame()
    setPhase('menu')
  }

  const saveGame = () => {
    try {
      localStorage.setItem('t1p_save_v3', JSON.stringify({ cash: Math.round(RT.cash), jobs: RT.jobsDone, busts: RT.busts, t: Date.now() }))
      setSaved(true)
      window.setTimeout(() => setSaved(false), 1600)
    } catch { /* ignore */ }
  }

  if (tab === 'map') return <MapScreen back={() => setTab('root')} />
  if (tab === 'missions') return <MissionsScreen back={() => setTab('root')} />

  return (
    <div className="screen-wrap">
      <div className="panel w-full max-w-md p-8">
        <div className="hud-label">PAUSED</div>
        <h2 className="h2 mt-1">
          PORT MERI<span className="accent">DIAN</span>
        </h2>
        <div className="hud-sub mt-2">
          {hud.zone} · {hud.clock} · ${hud.cash.toLocaleString()} · {'★'.repeat(hud.wanted) || 'CLEAN'}
        </div>

        <div className="mt-7 flex flex-col gap-2.5">
          <button className="btn primary" onMouseEnter={() => AudioEngine.uiHover()} onClick={() => { AudioEngine.uiClick(); setPhase('playing'); lockControls() }}>
            Resume
          </button>
          <button className="btn" onMouseEnter={() => AudioEngine.uiHover()} onClick={() => { AudioEngine.uiClick(); setTab('map') }}>
            Map
          </button>
          <button className="btn" onMouseEnter={() => AudioEngine.uiHover()} onClick={() => { AudioEngine.uiClick(); setTab('missions') }}>
            Missions
          </button>
          <button className="btn" onMouseEnter={() => AudioEngine.uiHover()} onClick={() => { AudioEngine.uiClick(); setSettingsFrom('paused'); setPhase('settings') }}>
            Settings
          </button>
          <button className="btn" onMouseEnter={() => AudioEngine.uiHover()} onClick={() => { AudioEngine.uiClick(); saveGame() }}>
            {saved ? 'Saved ✓' : 'Save Game'}
          </button>
          <button className="btn danger" onMouseEnter={() => AudioEngine.uiHover()} onClick={quit}>
            Quit to Menu
          </button>
        </div>
      </div>
    </div>
  )
}

/* ---------------------------------------------------------------- map view */
function MapScreen({ back }: { back: () => void }) {
  const cvRef = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const cv = cvRef.current
    if (!cv) return
    const ctx = cv.getContext('2d')!
    const S = 512
    cv.width = S
    cv.height = S
    const WORLD = CITY.bound * 2
    const w2c = (v: number) => ((v + CITY.bound) / WORLD) * S
    ctx.fillStyle = '#0d1420'
    ctx.fillRect(0, 0, S, S)
    for (const c of CITY.blockCenters) {
      ctx.fillStyle = '#1a2231'
      ctx.fillRect(w2c(c.x - 16.2), w2c(c.z - 16.2), (32.4 / WORLD) * S, (32.4 / WORLD) * S)
    }
    ctx.strokeStyle = '#37445e'
    ctx.lineWidth = (10 / WORLD) * S
    for (const r of CITY.roadCoords) {
      ctx.beginPath(); ctx.moveTo(w2c(r), 0); ctx.lineTo(w2c(r), S); ctx.stroke()
      ctx.beginPath(); ctx.moveTo(0, w2c(r)); ctx.lineTo(S, w2c(r)); ctx.stroke()
    }
    // districts
    ctx.fillStyle = 'rgba(242,244,248,0.85)'
    ctx.font = '700 15px Barlow Condensed, sans-serif'
    ctx.textAlign = 'center'
    const labels: [string, number, number][] = [
      ['HARBOUR FRONT', w2c(0), w2c(-44)],
      ['OLD QUARTER', w2c(-44), w2c(0)],
      ['NEON STRIP', w2c(44), w2c(0)],
      ['RESIDENTIAL EDGE', w2c(0), w2c(44)],
      ['GREENWAY PARK', w2c(-44), w2c(-40)],
      ['CIVIC PLAZA', w2c(0), w2c(0) - 12],
      ['DOWNTOWN', w2c(0), w2c(10)],
    ]
    labels.forEach(([t, x, y]) => ctx.fillText(t, x, y))
    // safehouse
    ctx.fillStyle = '#6bcbdf'
    ctx.fillRect(w2c(CITY.safehouse.x) - 6, w2c(CITY.safehouse.z) - 6, 12, 12)
    // shops
    for (const s of CITY.shops) {
      ctx.fillStyle = '#59d98c'
      ctx.beginPath()
      ctx.arc(w2c(s.x), w2c(s.z), 5, 0, Math.PI * 2)
      ctx.fill()
    }
    // player
    ctx.fillStyle = '#ffffff'
    ctx.beginPath()
    ctx.arc(w2c(RT.px), w2c(RT.pz), 6, 0, Math.PI * 2)
    ctx.fill()
  }, [])

  return (
    <div className="screen-wrap">
      <div className="panel w-full max-w-2xl p-6">
        <div className="flex items-center justify-between">
          <h2 className="h2">
            PORT MERI<span className="accent">DIAN</span>
          </h2>
          <button className="btn max-w-[120px]" onClick={() => { AudioEngine.uiBack(); back() }}>
            Back
          </button>
        </div>
        <div className="mt-4 overflow-hidden rounded border" style={{ borderColor: 'var(--line-strong)' }}>
          <canvas ref={cvRef} className="w-full" />
        </div>
        <div className="map-legend">
          <div><span className="legend-dot" style={{ background: '#59d98c' }} />Robbable shops (10)</div>
          <div><span className="legend-dot" style={{ background: '#6bcbdf' }} />Safehouse — save &amp; payout</div>
          <div><span className="legend-dot" style={{ background: '#ffc857' }} />Mission target</div>
          <div><span className="legend-dot" style={{ background: '#ffffff' }} />You</div>
        </div>
      </div>
    </div>
  )
}

/* --------------------------------------------------------------- missions */
function MissionsScreen({ back }: { back: () => void }) {
  const missionDone = RT.jobsDone
  return (
    <div className="screen-wrap">
      <div className="panel w-full max-w-lg p-8">
        <div className="flex items-center justify-between">
          <h2 className="h2">
            MIS<span className="accent">SIONS</span>
          </h2>
          <button className="btn max-w-[120px]" onClick={() => { AudioEngine.uiBack(); back() }}>
            Back
          </button>
        </div>
        <div className="mt-5 flex flex-col gap-3">
          <div className="rounded border p-4" style={{ borderColor: 'var(--line-strong)', background: 'var(--panel-2)' }}>
            <div className="hud-label" style={{ color: 'var(--gold)' }}>STORY — CHAPTER I</div>
            <div className="mt-1 font-semibold text-white/90">“Small Time” — register run</div>
            <div className="hud-sub mt-1">
              Hit the KARACHI BIRYANI CO. register, lose the heat, bank the take at the safehouse.
            </div>
            <div className="mt-2 text-[11px] font-semibold tracking-widest" style={{ color: 'var(--ok)' }}>
              {missionDone > 0 ? `COMPLETED ×${missionDone} — REPLAYABLE` : 'AVAILABLE'}
            </div>
          </div>
          <div className="rounded border p-4 opacity-55" style={{ borderColor: 'var(--line)' }}>
            <div className="hud-label">STORY — CHAPTER II</div>
            <div className="mt-1 font-semibold text-white/80">“Heat” — after the first score</div>
            <div className="hud-sub mt-1">Detective Malik opens a file on you. Coming after the vertical slice.</div>
          </div>
        </div>
      </div>
    </div>
  )
}

/* ----------------------------------------------------------------- busted */
function BustedScreen() {
  const fine = useStore((s) => s.bustFine)
  const setPhase = useStore((s) => s.setPhase)
  const [countdown, setCountdown] = useState(4)

  useEffect(() => {
    AudioEngine.bustedSting()
    const iv = setInterval(() => setCountdown((c) => c - 1), 1000)
    return () => clearInterval(iv)
  }, [])

  const respawn = () => {
    respawnAfterBust()
    setPhase('playing')
    lockControls()
    pushSub('Back on the block. Keep it quiet this time.')
  }

  useEffect(() => {
    if (countdown <= 0) respawn()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [countdown])

  return (
    <div className="screen-wrap" style={{ background: 'rgba(8,11,18,0.88)' }}>
      <div className="flex flex-col items-center px-6 text-center">
        <div className="busted-title">BUSTED</div>
        <div className="mt-5 text-sm font-semibold tracking-[0.3em] text-white/75">FINE PAID — ${fine.toLocaleString()}</div>
        <div className="mt-2 text-xs font-medium tracking-[0.22em] text-white/45">PROPERTY RETURNED · CASE CLOSED</div>
        <button className="btn mt-10 max-w-xs" onMouseEnter={() => AudioEngine.uiHover()} onClick={respawn}>
          Respawn {countdown > 0 ? `(${countdown})` : ''}
        </button>
      </div>
    </div>
  )
}

/* ---------------------------------------------------------------- results */
function WastedScreen() {
  const respawn = () => {
    respawnAfterBust()
    RT.wanted = 0
    pushSub('You woke up at the safehouse. The city forgets fast.')
    useStore.getState().setPhase('playing')
    window.setTimeout(() => lockControls(), 350)
  }
  return (
    <div className="screen-wrap" style={{ background: 'rgba(30,6,6,0.88)' }}>
      <div className="panel w-full max-w-md p-8 text-center">
        <div className="h2" style={{ color: 'var(--bad)', letterSpacing: '6px' }}>WASTED</div>
        <div className="mt-3 text-sm text-white/75">Port Meridian keeps the change.</div>
        <div className="mt-6 flex flex-col gap-2 text-sm text-white/75">
          <div className="flex justify-between"><span>Cash on hand</span><span className="font-semibold">${RT.cash}</span></div>
          <div className="flex justify-between"><span>Officers down</span><span className="font-semibold" style={{ color: 'var(--bad)' }}>{RT.kills}</span></div>
        </div>
        <button className="btn primary mt-8" onClick={respawn}>RESPAWN AT SAFEHOUSE</button>
        <button className="btn mt-2" onClick={() => useStore.getState().setPhase('menu')}>Main Menu</button>
      </div>
    </div>
  )
}

function ResultsScreen() {
  const result = useStore((s) => s.result)
  const setPhase = useStore((s) => s.setPhase)
  if (!result) return null
  return (
    <div className="screen-wrap" style={{ background: 'rgba(8,11,18,0.85)' }}>
      <div className="panel w-full max-w-md p-8 text-center">
        <div className="hud-label" style={{ color: 'var(--ok)' }}>MISSION PASSED</div>
        <div className="h2 mt-1">
          “SMALL <span className="accent">TIME”</span>
        </div>
        <div className="mt-6 flex flex-col gap-2 text-sm text-white/75">
          <div className="flex justify-between"><span>Take banked</span><span style={{ color: 'var(--ok)' }} className="font-semibold">+${result.reward.toLocaleString()}</span></div>
          <div className="flex justify-between"><span>Time</span><span className="font-semibold">{Math.floor(result.time / 60)}:{String(result.time % 60).padStart(2, '0')}</span></div>
          <div className="flex justify-between"><span>Peak heat</span><span className="font-semibold" style={{ color: 'var(--gold)' }}>{'★'.repeat(result.heatPeak) || '—'}</span></div>
        </div>
        <button
          className="btn primary mt-8"
          onMouseEnter={() => AudioEngine.uiHover()}
          onClick={() => { AudioEngine.uiClick(); setPhase('playing'); lockControls() }}
        >
          Continue
        </button>
        <div className="hud-sub mt-3">Job is replayable — check Missions in the pause menu.</div>
      </div>
    </div>
  )
}

export { PauseMenu, BustedScreen, MapScreen, ResultsScreen, WastedScreen }
