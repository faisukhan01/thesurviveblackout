import { RT, pushSub } from '../state/runtime'
import { CITY } from './worldgen'
import { dist } from './collision'
import { Input } from './input'
import { AudioEngine } from './audio'
import { saveBest, useStore } from '../state/store'

/**
 * Mission v1 — “Small Time”: rob the restaurant register, lose the heat,
 * bank the take at the safehouse. Drives RT.mission (minimap gold marker),
 * RT.objective (HUD banner) and the results screen.
 */

const REWARD = 1800
const SHOP = 'KARACHI BIRYANI CO.'

export type MissionStage = 'goto' | 'register' | 'escape' | 'safehouse'

export function startMission() {
  const shop = CITY.shops.find((s) => s.name === SHOP)
  if (!shop) return
  RT.mission = { x: shop.x, z: shop.z, stage: 'goto', t0: performance.now() / 1000, heatPeak: 0 }
  RT.objective = `Reach ${SHOP} — follow the gold marker`
  AudioEngine.stingerStart()
  pushSub('MARA (phone): “Small job, Rook. Restaurant register. Don\u2019t get fancy.”')
}

export function updateMission(dt: number) {
  const m = RT.mission
  if (!m) {
    // mission offer marker: available near the target shop
    const shop = CITY.shops.find((s) => s.name === SHOP)
    if (shop && !RT.prompt) {
      const d = dist(RT.px, RT.pz, shop.robX, shop.robZ)
      if (d < 3.4) RT.prompt = 'Start job — “Small Time” ($1,800)'
    }
    const shopNear = CITY.shops.find((s) => s.name === SHOP)
    if (shopNear && Input.consumePress('KeyE') && dist(RT.px, RT.pz, shopNear.robX, shopNear.robZ) < 3.4 && RT.robProgress < 0 && !RT.driving) {
      startMission()
    }
    return
  }

  const heat = RT.wanted
  m.heatPeak = Math.max(m.heatPeak, heat)

  if (m.stage === 'goto') {
    RT.objective = `Reach ${SHOP} — follow the gold marker`
    const shop = CITY.shops.find((s) => s.name === SHOP)!
    m.x = shop.x
    m.z = shop.robZ
    if (dist(RT.px, RT.pz, m.x, m.z) < 3.2) {
      m.stage = 'register'
      RT.objective = 'Hold E — empty the register'
    }
  } else if (m.stage === 'register') {
    RT.objective = 'Hold E — empty the register'
    const shop = CITY.shops.find((s) => s.name === SHOP)!
    const inRange = dist(RT.px, RT.pz, shop.robX, shop.robZ) < 2.6
    if (inRange && Input.isDown('KeyE') && !RT.driving) {
      RT.robProgress = Math.min(1, RT.robProgress < 0 ? 0.001 : RT.robProgress + dt / 2.4)
      if (RT.robProgress >= 1) {
        m.stage = 'escape'
        RT.wanted = Math.max(RT.wanted, 2)
        RT.heatT = 0
        RT.robProgress = -1
        AudioEngine.cash()
        AudioEngine.radio()
        pushSub(`Register emptied. $${REWARD.toLocaleString()} on you — now LOSE THE HEAT.`)
        pushSub('DISPATCH: Robbery in progress. All units converge.')
      }
    } else {
      RT.robProgress = -1
    }
  } else if (m.stage === 'escape') {
    RT.objective = 'Lose the heat — break line of sight'
    if (RT.wanted === 0) {
      m.stage = 'safehouse'
      m.x = CITY.safehouse.x
      m.z = CITY.safehouse.z
      pushSub('Clean. Get the take to the safehouse.')
    }
  } else if (m.stage === 'safehouse') {
    RT.objective = 'Bank the take at the safehouse (cyan marker)'
    if (dist(RT.px, RT.pz, CITY.safehouse.x, CITY.safehouse.z) < 3.4) {
      RT.cash += REWARD
      RT.jobsDone++
      const time = Math.round(performance.now() / 1000 - m.t0)
      if (RT.cash > useStore.getState().bestCash) {
        saveBest(Math.round(RT.cash))
        useStore.getState().setBestCash(Math.round(RT.cash))
      }
      try {
        localStorage.setItem('t1p_save_v3', JSON.stringify({ cash: Math.round(RT.cash), jobs: RT.jobsDone, busts: RT.busts, t: Date.now() }))
      } catch { /* ignore */ }
      AudioEngine.stingerSuccess()
      useStore.getState().setResult({ reward: REWARD, time, heatPeak: m.heatPeak })
      useStore.getState().setPhase('results')
      RT.mission = null
      RT.objective = ''
    }
  }
  void dt
}
