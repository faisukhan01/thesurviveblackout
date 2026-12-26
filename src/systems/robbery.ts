import { RT, pushSub } from '../state/runtime'
import { CITY } from './worldgen'
import { Input } from './input'
import { dist } from './collision'
import { AudioEngine } from './audio'

const ROB_TIME = 2.2
const COOLDOWN = 150

/** Robbery interaction: stand at a counter, hold E, get cash + heat. */
export function updateRobbery(dt: number) {
  // cooldowns tick
  for (const [k, v] of RT.shopCd) {
    if (v <= 0) RT.shopCd.delete(k)
    else RT.shopCd.set(k, v - dt)
  }

  // nearest available counter
  let best: (typeof CITY.shops)[number] | null = null
  let bd = 2.3
  for (const s of CITY.shops) {
    if (s.name === 'KARACHI BIRYANI CO.') continue // mission-exclusive target
    if (RT.shopCd.has(s.id)) continue
    const d = dist(RT.px, RT.pz, s.robX, s.robZ)
    if (d < bd) { bd = d; best = s }
  }

  const holding = Input.isDown('KeyE')
  if (best && holding) {
    if (RT.robShop !== best.id) {
      RT.robShop = best.id
      RT.robT = 0
    }
    RT.robT += dt
    RT.robProgress = Math.min(1, RT.robT / ROB_TIME)
    RT.prompt = `EMPTYING THE REGISTER… ${Math.round(RT.robProgress * 100)}%`
    if (RT.robT >= ROB_TIME) {
      RT.cash += best.cash
      RT.jobsDone++
      RT.wanted = Math.min(5, RT.wanted + 1)
      RT.heatT = 0
      RT.shopCd.set(best.id, COOLDOWN)
      pushSub(`+ $${best.cash.toLocaleString()} — ${best.name}. The alarm is screaming.`)
      AudioEngine.cash()
      RT.robT = 0
      RT.robShop = null
      RT.robProgress = -1
      RT.prompt = ''
    }
  } else {
    // only reset OUR progress (the mission owns its own register channel)
    if (RT.robProgress >= 0 && RT.robShop) {
      RT.robT = 0
      RT.robProgress = -1
      RT.robShop = null
    }
    RT.prompt = best
      ? `Hold E — rob ${best.name} ($${best.cash.toLocaleString()})`
      : RT.prompt.startsWith('Hold E — rob')
        ? ''
        : RT.prompt
  }
}
