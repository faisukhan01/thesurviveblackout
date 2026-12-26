import { RT, pushSub, type FootCopRT } from '../state/runtime'
import { resolveCircle } from './collision'
import { CITY, ROAD_NODES } from './worldgen'
import { useStore } from '../state/store'
import { copFire, apcFire } from './combat'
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
  return {
    x: ROAD_NODES[best].x, z: ROAD_NODES[best].z, yaw: 0, speed: 4.3,
    fireT: 1 + Math.random() * 1.4, animT: Math.random() * 6, down: false, downT: 0,
    strafe: Math.random() < 0.5 ? 1 : -1, strafeT: 2 + Math.random() * 2,
  }
}

function spawnApc(): { x: number; z: number; a: number } {
  let best = 0
  let bd = -1
  for (let i = 0; i < ROAD_NODES.length; i++) {
    const d = Math.hypot(ROAD_NODES[i].x - RT.px, ROAD_NODES[i].z - RT.pz)
    if (d > 36 && d < 62 && d > bd) { bd = d; best = i }
  }
  return { x: ROAD_NODES[best].x, z: ROAD_NODES[best].z, a: best }
}

export function updatePolice(dt: number) {
  const wantCops = RT.wanted > 0 ? Math.min(6, RT.wanted + 2) : 0
  while (RT.footCops.filter((c) => !c.down).length < wantCops) RT.footCops.push(spawnFootCop())
  while (RT.footCops.filter((c) => !c.down).length > wantCops + 2) {
    const idx = RT.footCops.findIndex((c) => !c.down)
    if (idx < 0) break
    RT.footCops.splice(idx, 1)
  }

  let seen = false

  // cop cars: pursue, ram, fire from the windows
  for (const c of RT.copCars) {
    const d = Math.hypot(c.x - RT.px, c.z - RT.pz)
    if (d < 26 && RT.wanted > 0) seen = true
    c.fireT = (c.fireT ?? 2) - dt
    if (RT.wanted > 0 && d < 24 && d > 6 && (c.fireT ?? 2) <= 0) {
      copFire(c.x, c.z, 0.75)
      c.fireT = 1.7 + Math.random() * 1.6
    }
    if (RT.wanted > 0 && d < 3.4) {
      // ram — bumps you around, no arrest anymore
      RT.health = Math.max(0, RT.health - 10)
      RT.hurtT = 0.5
      c.chasing = false
    }
  }

  // foot officers: close in, hold ~9m, fire; can be shot down
  for (const cop of RT.footCops) {
    if (cop.down) {
      cop.downT += dt
      continue
    }
    const dx = RT.px - cop.x
    const dz = RT.pz - cop.z
    const d = Math.hypot(dx, dz)
    if (d < 24 && RT.wanted > 0) seen = true
    if (d > 9.5) {
      pos.x = cop.x + (dx / d) * cop.speed * dt
      pos.z = cop.z + (dz / d) * cop.speed * dt
      resolveCircle(pos, 0.4, CITY.colliders)
      cop.x = pos.x
      cop.z = pos.z
      cop.animT += dt * 9
    } else {
      // combat range: strafe, keep the muzzle on you
      cop.strafeT -= dt
      if (cop.strafeT <= 0) {
        cop.strafe *= -1
        cop.strafeT = 1.6 + Math.random() * 2.2
      }
      const rx = Math.cos(Math.atan2(dx, dz)) * cop.strafe
      const rz = -Math.sin(Math.atan2(dx, dz)) * cop.strafe
      pos.x = cop.x + rx * 2.0 * dt
      pos.z = cop.z + rz * 2.0 * dt
      resolveCircle(pos, 0.4, CITY.colliders)
      cop.x = pos.x
      cop.z = pos.z
      cop.animT += dt * 5
    }
    const targetYaw = Math.atan2(dx, dz)
    let diff = targetYaw - cop.yaw
    while (diff > Math.PI) diff -= Math.PI * 2
    while (diff < -Math.PI) diff += Math.PI * 2
    cop.yaw += diff * Math.min(1, dt * 8)
    cop.fireT -= dt
    if (cop.fireT <= 0 && d < 40 && RT.wanted > 0) {
      copFire(cop.x, cop.z)
      cop.fireT = 0.95 + Math.random() * 1.3 - Math.min(0.4, RT.wanted * 0.07)
    }
  }

  // SWAT APC: slow, heavy, turret bursts + ram
  const wantApc = RT.wanted >= 3 ? 1 : 0
  if (RT.apcs.filter((a) => !a.burn).length < wantApc) {
    const s = spawnApc()
    RT.apcs.push({ x: s.x, z: s.z, yaw: 0, speed: 8.5, a: s.a, b: s.a, t: 0, hp: 520, burn: false, burnT: 0, fireT: 3.2, burstT: 0, burstN: 0, turretYaw: 0, engineT: 0 })
  }
  if (RT.apcs.length > (wantApc + 1)) RT.apcs.shift()
  for (const apc of RT.apcs) {
    if (apc.burn) {
      apc.burnT += dt
      continue
    }
    apc.engineT += dt
    const dx = RT.px - apc.x
    const dz = RT.pz - apc.z
    const d = Math.hypot(dx, dz)
    if (d < 30 && RT.wanted > 0) seen = true
    if (d > 14) {
      pos.x = apc.x + (dx / d) * apc.speed * dt
      pos.z = apc.z + (dz / d) * apc.speed * dt
      resolveCircle(pos, 1.6, CITY.colliders)
      apc.x = pos.x
      apc.z = pos.z
    }
    if (d < 3.8 && RT.wanted > 0) {
      RT.health = Math.max(0, RT.health - 18)
      RT.hurtT = 0.5
    }
    const targetYaw = Math.atan2(dx, dz)
    let diff = targetYaw - apc.yaw
    while (diff > Math.PI) diff -= Math.PI * 2
    while (diff < -Math.PI) diff += Math.PI * 2
    apc.yaw += diff * Math.min(1, dt * 1.4)
    let td = targetYaw - apc.yaw - apc.turretYaw
    while (td > Math.PI) td -= Math.PI * 2
    while (td < -Math.PI) td += Math.PI * 2
    apc.turretYaw += td * Math.min(1, dt * 2.6)
    apc.fireT -= dt
    if (apc.fireT <= 0 && d < 44 && RT.wanted > 0) {
      apc.burstN = 5
      apc.burstT = 0
      apc.fireT = 3.4 + Math.random() * 1.6
    }
    if (apc.burstN > 0) {
      apc.burstT -= dt
      if (apc.burstT <= 0) {
        apcFire(apc)
        apc.burstN--
        apc.burstT = 0.15
      }
    }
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
  RT.apcs = []
  RT.ammo = 12
  RT.reloadT = 0
  RT.px = CITY.spawn.x
  RT.pz = CITY.spawn.z
  RT.vx = 0
  RT.vz = 0
  RT.robT = 0
  RT.robShop = null
  RT.robProgress = -1
  for (const cop of RT.copCars) cop.chasing = false
}
