import { RT, type PedRT } from '../state/runtime'

/** Pedestrians stroll the sidewalk loops; they flee when you're hot. */
export function updatePeds(dt: number) {
  for (const p of RT.peds) {
    const distP = Math.hypot(p.x - RT.px, p.z - RT.pz)
    p.fleeing = RT.wanted > 0 && distP < 9
    const spd = p.fleeing ? 4.6 : p.speed

    if (p.idleT > 0) {
      p.idleT -= dt
      continue
    }
    if (Math.random() < 0.0015 && !p.fleeing) {
      p.idleT = 1 + Math.random() * 2.5
      continue
    }

    const target = p.corners[p.ci]
    const dx = target.x - p.x
    const dz = target.z - p.z
    const d = Math.hypot(dx, dz)
    if (d < 0.6) {
      p.ci = (p.ci + 1) % 4
      continue
    }
    p.x += (dx / d) * spd * dt
    p.z += (dz / d) * spd * dt
    const targetYaw = Math.atan2(dx, dz)
    let diff = targetYaw - p.yaw
    while (diff > Math.PI) diff -= Math.PI * 2
    while (diff < -Math.PI) diff += Math.PI * 2
    p.yaw += diff * Math.min(1, dt * 8)
  }
}

export function pedAnim(p: PedRT): 'idle' | 'walk' | 'run' {
  return p.idleT > 0 ? 'idle' : p.fleeing ? 'run' : 'walk'
}
