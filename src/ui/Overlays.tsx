import { useEffect, useState } from 'react'
import { useStore, saveBest } from '../state/store'
import { respawnAfterBust } from '../systems/police'
import { lockControls } from '../scene/PlayerRig'
import { RT, pushSub } from '../state/runtime'
import { AudioEngine } from '../systems/audio'

function PauseMenu() {
  const setPhase = useStore((s) => s.setPhase)
  const setSettingsFrom = useStore((s) => s.setSettingsFrom)
  const hud = useStore((s) => s.hud)

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/60 px-6 backdrop-blur-sm">
      <div className="panel w-full max-w-md p-8">
        <h2 className="text-xl font-bold tracking-[0.25em] text-white/90">PAUSED</h2>
        <div className="hud-sub mt-1">
          {hud.zone} · {hud.clock} · ${hud.cash.toLocaleString()} · {'★'.repeat(hud.wanted) || 'CLEAN'}
        </div>
        <div className="mt-7 flex flex-col gap-3">
          <button className="btn btn-primary" onMouseEnter={() => AudioEngine.uiHover()} onClick={() => { AudioEngine.uiClick(); setPhase('playing'); lockControls() }}>
            Resume
          </button>
          <button className="btn" onClick={() => { setSettingsFrom('paused'); setPhase('settings') }}>
            Settings
          </button>
          <button
            className="btn"
            onClick={() => {
              if (RT.cash > useStore.getState().bestCash) {
                saveBest(Math.round(RT.cash))
                useStore.getState().setBestCash(Math.round(RT.cash))
              }
              setPhase('menu')
            }}
          >
            Quit to Menu
          </button>
        </div>
      </div>
    </div>
  )
}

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
    <div className="fixed inset-0 z-30 flex flex-col items-center justify-center bg-black/80 px-6">
      <div className="busted-title">BUSTED</div>
      <div className="mt-4 text-sm tracking-[0.3em] text-white/70">FINE PAID — ${fine.toLocaleString()}</div>
      <div className="mt-2 text-sm tracking-[0.2em] text-white/45">PROPERTY RETURNED · CASE CLOSED</div>
      <button className="btn mt-10 max-w-xs" onClick={respawn}>
        Respawn {countdown > 0 ? `(${countdown})` : ''}
      </button>
    </div>
  )
}

export { PauseMenu, BustedScreen }
