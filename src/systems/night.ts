import { RT, NIGHTS, resetNight, batteryCarryOver, pushSub } from '../state/runtime'
import { useStore, saveProgress, loadProgress, type Ending } from '../state/store'
import { resetDirector, updateDirector } from './director'
import { updateWatchers } from './ai'
import { AudioEngine } from './audio'
import { dist } from './collision'
import { WORLD } from './worldgen'

let warned40 = false
let cachesDone = false

export function startNight(night: number, battery = 100) {
  resetNight(night, battery)
  resetDirector(night)
  warned40 = false
  cachesDone = false
  const cfg = NIGHTS[night - 1]
  useStore.getState().setHud({
    objective: cfg.objective,
    night,
    showPower: night >= 2,
    cachesTotal: night === 1 || night === 3 ? 3 : 0,
  })
  pushSub(cfg.intro)
  AudioEngine.setAmbience(night)
}

export function updateNight(dt: number) {
  // ---- caught by a Watcher ---------------------------------------------------
  if (RT.caughtFlag) {
    RT.caughtFlag = false
    RT.nightDeaths++
    RT.deaths++
    RT.running = false
    AudioEngine.stinger()
    if (RT.nightDeaths >= 3) {
      finalize('BLACKOUT')
      return
    }
    useStore.getState().setPhase('dead')
    return
  }

  if (!RT.running) return

  RT.nightTime += dt
  updateDirector(dt)
  updateWatchers(dt)

  // ---- block power / generator ------------------------------------------------
  if (RT.night >= 2) {
    let delta = -NIGHTS[RT.night - 1].drain
    if (RT.generatorOn) {
      RT.generatorFuel = Math.max(0, RT.generatorFuel - dt)
      delta += 0.42
      if (RT.generatorFuel <= 0) {
        RT.generatorOn = false
        pushSub('The generator coughs twice and dies. Dry tank.')
      }
    }
    RT.blockPower = Math.min(100, Math.max(0, RT.blockPower + delta * dt))
    if (RT.blockPower < 40 && !warned40) {
      warned40 = true
      pushSub('Block Power is under 40%. The pager screams quietly against your wrist.')
    }
  }

  // ---- objective progress --------------------------------------------------------
  if ((RT.night === 1 || RT.night === 3) && RT.cachesFound >= 3 && !cachesDone) {
    cachesDone = true
    pushSub(RT.night === 1 ? 'All caches recovered. Now stay quiet, stay dark, stay alive.' : 'Caches recovered. The block might just make it.')
  }

  // ---- audio parameter sync --------------------------------------------------------
  AudioEngine.setThreat(RT.threat)
  const gd = dist(RT.px, RT.pz, WORLD.generator.x, WORLD.generator.z)
  AudioEngine.setGenerator(RT.generatorOn, Math.min(1, Math.max(0.15, 1 - gd / 40)))
  AudioEngine.setRingDist(RT.phoneRinging ? Math.min(1, Math.max(0, 1 - dist(RT.px, RT.pz, WORLD.phone.x, WORLD.phone.z) / 50)) : 0)

  // ---- dawn ----------------------------------------------------------------------------
  if (RT.nightTime >= NIGHTS[RT.night - 1].length && !RT.dawnFlag) {
    RT.dawnFlag = true
    RT.running = false
    AudioEngine.dawn()
    AudioEngine.setThreat(0)
    AudioEngine.setGenerator(false, 0)
    AudioEngine.ring(false)
    AudioEngine.staticSfx(false)

    const stats = [
      `Block power held: ${Math.round(RT.blockPower)}%`,
      `Caches recovered: ${RT.cachesFound}`,
      `Deaths this night: ${RT.nightDeaths}`,
      `Incidents survived: ${RT.incidentsSurvived}`,
    ]
    useStore.getState().setSummary(RT.night, stats)
    useStore.getState().setPhase('summary')
  }
}

export function retryNight() {
  startNight(RT.night, Math.max(35, Math.round(RT.battery)))
  useStore.getState().setPhase('playing')
}

export function continueToNextNight() {
  if (RT.night >= 3) {
    finalize(null)
    return
  }
  const p = loadProgress()
  if (p.night < RT.night + 1) saveProgress({ ...p, night: RT.night + 1 })
  useStore.getState().refreshSave()
  startNight(RT.night + 1, batteryCarryOver())
  useStore.getState().setPhase('playing')
}

export function finalize(forced: Ending | null) {
  let ending: Ending
  if (forced) {
    ending = forced
  } else {
    const perfect = RT.deaths === 0 && RT.codeRevealed && RT.phoneAnswered && RT.blockPower >= 60
    ending = perfect ? 'PERFECT_GRID' : RT.blockPower >= 60 ? 'FIRST_LIGHT' : 'DAWN'
  }
  const p = loadProgress()
  saveProgress({ night: Math.max(p.night, 3), endingsSeen: Array.from(new Set([...p.endingsSeen, ending])) })
  useStore.getState().refreshSave()
  useStore.getState().setEnding(ending)
  useStore.getState().setPhase('ending')
  RT.running = false
  AudioEngine.stopAllGameplay()
}
