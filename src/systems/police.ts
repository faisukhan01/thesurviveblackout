import { RT, pushSub, type FootCopRT } from '../state/runtime'
import { resolveCircle } from './collision'
import { CITY, ROAD_NODES } from './worldgen'
import { useStore } from '../state/store'
import { AudioEngine } from './audio'

let radioT = 0
const DISPATCH = [
  'DISPATCH: All units — suspect last seen, move to intercept.',
  'DISPATCH: Be advised, alarm tripped. Patrol the grid.',
  'DISPATCH: Keep eyes on the streets. Do not lose them.',
  'DISPATCH: Backup rolling. Hold your position.',
]

const pos = { x: 0, z: 0 }

function spawnFootCop(): FootCopRT {
  // spawn at a road node at a decent distance from the player
  let best = 0
  let bd = -1
  for (let i = 0; i < ROAD_NODES.length; i++) {
    const d = Math.hypot(ROAD_NODES[i].x - RT.px, ROAD_NODES[i].z - RT.pz)
    if (d > 24 && d < 48 && d > bd) { bd = d; best = i }
  }
  return { x: ROAD_NODES[best].x, z: ROAD_NODES[best].z, yaw: 0, speed: 4.3 }
}

export function updatePolice(dt: number) {
  const wantCops = RT.wanted > 0 ? Math.min(4, RT.wanted + 1) : 0
  while (RT.footCops.length < wantCops) RT.footCops.push(spawnFootCop())
  while (RT.footCops.length > wantCops) RT.footCops.pop()

  let seen = false
  const playerSpeed = Math.hypot(RT.vx, RT.vz)

  // cop cars can bust you if they corner you while slow
  for (const c of RT.copCars) {
    const d = Math.hypot(c.x - RT.px, c.z - RT.pz)
    if (d < 26 && RT.wanted > 0) seen = true
    if (RT.wanted > 0 && d < 3.6 && playerSpeed < 2.6) {
      RT.arrestT += dt
      if (RT.arrestT > 1.4) bust()
    }
  }

  // foot cops chase on foot (slide along colliders)
  for (const cop of RT.footCops) {
    const dx = RT.px - cop.x
    const dz = RT.pz - cop.z
    const d = Math.hypot(dx, dz)
    if (d < 24 && RT.wanted > 0) seen = true
    if (d < 2.2 && RT.wanted > 0) RT.health = Math.max(0, RT.health - dt * 16)
    if (d > 0.01) {
      pos.x = cop.x + (dx / d) * cop.speed * dt
      pos.z = cop.z + (dz / d) * cop.speed * dt
      resolveCircle(pos, 0.4, CITY.colliders)
      cop.x = pos.x
      cop.z = pos.z
      const targetYaw = Math.atan2(dx, dz)
      let diff = targetYaw - cop.yaw
      while (diff > Math.PI) diff -= Math.PI * 2
      while (diff < -Math.PI) diff += Math.PI * 2
      cop.yaw += diff * Math.min(1, dt * 8)
    }
    if (d < 1.7 && RT.wanted > 0) bust()
  }

  // police radio chatter while the city is hot
  if (RT.wanted > 0) {
    radioT += dt
    if (radioT > 16) {
      radioT = 0
      AudioEngine.radio()
      pushSub(DISPATCH[Math.floor(Math.random() * DISPATCH.length)])
    }
  } else {
    radioT = 0
  }

  // heat decay: stay out of sight long enough and stars cool down
  if (seen) {
    RT.heatT = 0
    RT.lastSeen = { x: RT.px, z: RT.pz }
  } else {
    RT.heatT += dt
    if (RT.heatT > 14 && RT.wanted > 0) {
      RT.wanted--
      RT.heatT = 0
      pushSub(RT.wanted === 0 ? 'You lost them. Heat is clear.' : 'Heat cooling down…')
    }
  }
}

export function bust() {
  if (RT.bustFlag) return
  RT.bustFlag = true
  const fine = Math.min(RT.cash, 250 + 150 * RT.wanted)
  RT.cash -= fine
  RT.busts++
  useStore.getState().setBust(fine)
  useStore.getState().setPhase('busted')
}

export function respawnAfterBust() {
  RT.bustFlag = false
  RT.health = 100
  RT.stamina = 100
  RT.wanted = 0
  RT.heatT = 0
  RT.arrestT = 0
  RT.footCops = []
  RT.px = CITY.spawn.x
  RT.pz = CITY.spawn.z
  RT.vx = 0
  RT.vz = 0
  RT.robT = 0
  RT.robShop = null
  RT.robProgress = -1
  for (const cop of RT.copCars) cop.chasing = false
}
