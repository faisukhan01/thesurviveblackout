import { useEffect } from 'react'
import Game from './scene/Game'
import Hud from './ui/Hud'
import { MainMenu, HowTo, SettingsPanel, Credits } from './ui/Menu'
import { PauseMenu, BustedScreen, ResultsScreen, WastedScreen } from './ui/Overlays'
import { useStore } from './state/store'
import { AudioEngine } from './systems/audio'

export default function App() {
  const phase = useStore((s) => s.phase)
  const volume = useStore((s) => s.settings.volume)
  const settingsFrom = useStore((s) => s.settingsFrom)

  useEffect(() => {
    AudioEngine.setVolume(volume)
  }, [volume])

  // menu music follows the phase; starts on the first user gesture
  useEffect(() => {
    const inMenu = phase === 'menu' || phase === 'howto' || phase === 'credits' || (phase === 'settings' && settingsFrom === 'menu')
    AudioEngine.setMenuMusic(inMenu)
  }, [phase, settingsFrom])

  useEffect(() => {
    const gesture = () => {
      void AudioEngine.init().then(() => {
        AudioEngine.setVolume(useStore.getState().settings.volume)
        const p = useStore.getState().phase
        AudioEngine.setMenuMusic(p === 'menu' || p === 'howto' || p === 'credits' || p === 'settings')
      })
      window.removeEventListener('pointerdown', gesture)
      window.removeEventListener('keydown', gesture)
    }
    window.addEventListener('pointerdown', gesture)
    window.addEventListener('keydown', gesture)
    return () => {
      window.removeEventListener('pointerdown', gesture)
      window.removeEventListener('keydown', gesture)
    }
  }, [])

  return (
    <div className="relative h-dvh w-screen overflow-hidden bg-black text-slate-200">
      <Game />
      {phase === 'playing' && <Hud />}
      {phase === 'menu' && <MainMenu />}
      {phase === 'howto' && <HowTo />}
      {phase === 'credits' && <Credits />}
      {phase === 'settings' && <SettingsPanel />}
      {phase === 'paused' && <PauseMenu />}
      {phase === 'busted' && <BustedScreen />}
      {phase === 'wasted' && <WastedScreen />}
      {phase === 'results' && <ResultsScreen />}
    </div>
  )
}
