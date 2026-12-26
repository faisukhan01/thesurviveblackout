import { useEffect } from 'react'
import Game from './scene/Game'
import Hud from './ui/Hud'
import { MainMenu, HowTo, SettingsPanel } from './ui/Menu'
import { PauseMenu, BustedScreen } from './ui/Overlays'
import { useStore } from './state/store'
import { AudioEngine } from './systems/audio'

export default function App() {
  const phase = useStore((s) => s.phase)
  const volume = useStore((s) => s.settings.volume)

  useEffect(() => {
    AudioEngine.setVolume(volume)
  }, [volume])

  return (
    <div className="relative h-dvh w-screen overflow-hidden bg-black text-slate-200">
      <Game />
      {phase === 'playing' && <Hud />}
      {phase === 'menu' && <MainMenu />}
      {phase === 'howto' && <HowTo />}
      {phase === 'settings' && <SettingsPanel />}
      {phase === 'paused' && <PauseMenu />}
      {phase === 'busted' && <BustedScreen />}
    </div>
  )
}
