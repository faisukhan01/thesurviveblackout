import { RT } from '../state/runtime'
import { resolveCircle } from './collision'
import { CITY } from './worldgen'
import { gangFire } from './combat'

const pos = { x: 0, z: 0 }

/** Red rival gangs: patrol their block until the player is close, then open fire. */
export function updateGangs(dt: number) {
  for (const g of RT.gangs) {
    if (g.down) {
      g.downT += dt
      continue
    }
    const dx = RT.px - g.x
    const dz = RT.pz - g.z
    const d = Math.hypot(dx, dz) || 1

    // combat range: hold ~10m, strafe, muzzle on the player
    g.aggro = d < 26
    if (g.aggro) {
      if (d > 10) {
        pos.x = g.x + (dx / d) * g.speed * dt
        pos.z = g.z + (dz / d) * g.speed * dt
        resolveCircle(pos, 0.4, CITY.colliders)
        g.x = pos.x
        g.z = pos.z
        g.animT += dt * 9
      } else {
        g.strafeT -= dt
        if (g.strafeT <= 0) {
          g.strafe *= -1
          g.strafeT = 1.4 + Math.random() * 2
        }
        const rx = Math.cos(Math.atan2(dx, dz)) * g.strafe
        const rz = -Math.sin(Math.atan2(dx, dz)) * g.strafe
        pos.x = g.x + rx * 1.8 * dt
        pos.z = g.z + rz * 1.8 * dt
        resolveCircle(pos, 0.4, CITY.colliders)
        g.x = pos.x
        g.z = pos.z
        g.animT += dt * 5
      }
      const targetYaw = Math.atan2(dx, dz)
      let diff = targetYaw - g.yaw
      while (diff > Math.PI) diff -= Math.PI * 2
      while (diff < -Math.PI) diff += Math.PI * 2
      g.yaw += diff * Math.min(1, dt * 8)
      g.fireT -= dt
      if (g.fireT <= 0 && d < 24) {
        gangFire(g)
        g.fireT = 1.05 + Math.random() * 1.3
      }
      continue
    }

    // patrol the sidewalk loop like peds do
    const target = g.corners[g.ci]
    const wx = target.x - g.x
    const wz = target.z - g.z
    const wd = Math.hypot(wx, wz)
    if (wd < 0.8) {
      g.ci = (g.ci + 1) % 4
      continue
    }
    pos.x = g.x + (wx / wd) * 1.3 * dt
    pos.z = g.z + (wz / wd) * 1.3 * dt
    resolveCircle(pos, 0.4, CITY.colliders)
    g.x = pos.x
    g.z = pos.z
    const targetYaw = Math.atan2(wx, wz)
    let diff = targetYaw - g.yaw
    while (diff > Math.PI) diff -= Math.PI * 2
    while (diff < -Math.PI) diff += Math.PI * 2
    g.yaw += diff * Math.min(1, dt * 6)
  }

  // replacements: a downed rival is recycled after 25s so the streets stay dangerous
  for (let i = 0; i < RT.gangs.length; i++) {
    const g = RT.gangs[i]
    if (g.down && g.downT > 25) {
      const c = g.corners[Math.floor(Math.random() * 4)]
      RT.gangs[i] = {
        ...g,
        x: c.x + (Math.random() - 0.5) * 4,
        z: c.z + (Math.random() - 0.5) * 4,
        yaw: 0, fireT: 1 + Math.random() * 1.5,
        down: false, downT: 0, hp: 42, aggro: false,
        strafe: Math.random() < 0.5 ? 1 : -1, strafeT: 2,
      }
    }
  }
}
