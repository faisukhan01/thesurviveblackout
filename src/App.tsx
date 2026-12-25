import { useEffect } from 'react'
import Game from './scene/Game'
import Hud from './ui/Hud'
import { MainMenu, HowTo, SettingsPanel } from './ui/Menu'
import { PauseMenu, DeathScreen, Summary, EndingScreen } from './ui/Overlays'
import { useStore } from './state/store'
import { AudioEngine } from './systems/audio'

export default function App() {
  const phase = useStore((s) => s.phase)
  const volume = useStore((s) => s.settings.volume)

  useEffect(() => {
    useStore.getState().refreshSave()
  }, [])

  useEffect(() => {
    AudioEngine.setVolume(volume)
  }, [volume])

  const small = typeof window !== 'undefined' && window.innerWidth < 900

  return (
    <div className="relative h-dvh w-screen overflow-hidden bg-black text-slate-200">
      <Game />
      {phase === 'playing' && <Hud />}
      {phase === 'menu' && <MainMenu />}
      {phase === 'howto' && <HowTo />}
      {phase === 'settings' && <SettingsPanel />}
      {phase === 'paused' && <PauseMenu />}
      {phase === 'dead' && <DeathScreen />}
      {phase === 'summary' && <Summary />}
      {phase === 'ending' && <EndingScreen />}
      {small && (
        <div className="fixed bottom-2 right-2 z-40 rounded bg-black/70 px-2 py-1 text-[10px] tracking-wider text-white/45">
          Desktop recommended — keyboard + mouse
        </div>
      )}
    </div>
  )
}
