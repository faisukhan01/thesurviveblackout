import { RT } from '../state/runtime'
import { resolveCircle, dist } from './collision'
import { WORLD } from './worldgen'
import { AudioEngine } from './audio'

const pos = { x: 0, z: 0 }

function litLightNear(x: number, z: number): { x: number; z: number } | null {
  // generator floodlight counts as a strong light zone
  if (RT.generatorOn) {
    const g = WORLD.generator
    if (dist(x, z, g.x, g.z) < 7) return g
  }
  for (const lamp of WORLD.lamps) {
    if (!RT.lampGroupsLit[lamp.group]) continue
    if (dist(x, z, lamp.x, lamp.z) < 6) return lamp
  }
  return null
}

function playerInSafeLight(): boolean {
  return litLightNear(RT.px, RT.pz) !== null
}

export function updateWatchers(dt: number) {
  const noises = RT.noise.splice(0, RT.noise.length)
  const silenceBoost = RT.silence > 0 ? 1.3 : 1
  let maxThreat = 0.05

  for (const w of RT.watchers) {
    if (!w.active) continue
    const d = dist(w.pos.x, w.pos.z, RT.px, RT.pz)

    if (w.state === 'dormant') {
      if (RT.nightTime > (RT.night === 1 ? 28 : 14)) w.state = 'patrol'
      continue
    }

    const seesLight = RT.flashOn && RT.battery > 0 && d < 26 * silenceBoost
    const veryClose = d < 7
    let heard: { x: number; z: number } | null = null
    for (const n of noises) {
      if (dist(w.pos.x, w.pos.z, n.x, n.z) < n.r * silenceBoost) {
        heard = n
        break
      }
    }

    // ---- transitions -----------------------------------------------------
    if ((seesLight || veryClose) && !playerInSafeLight()) {
      if (w.state !== 'hunt') {
        w.state = 'hunt'
        AudioEngine.stinger()
        w.loseT = 0
      }
      w.target.set(RT.px, 0, RT.pz)
      w.loseT = 0
    } else if (w.state === 'hunt') {
      w.loseT += dt
      if (seesLight || (heard && dist(w.pos.x, w.pos.z, RT.px, RT.pz) < 5)) {
        w.target.set(RT.px, 0, RT.pz)
        w.loseT = 0
      }
      if (w.loseT > 5.5) {
        w.state = 'retreat'
        w.wanderT = 9
      }
    } else if (heard) {
      if (w.state !== 'investigate') w.senseT = 0
      w.state = 'investigate'
      w.target.set(heard.x, 0, heard.z)
    }

    // ---- per-state behavior ------------------------------------------------
    let speed = 1.7
    if (w.state === 'hunt') {
      speed = 4.5 * silenceBoost
      if (d < 2.3 && !playerInSafeLight()) {
        RT.caughtFlag = true
      }
      maxThreat = Math.max(maxThreat, 1)
      // circle at the edge of safe light instead of walking in
      const safe = playerInSafeLight()
      if (safe && d < 8) {
        const ax = w.pos.x - RT.px
        const az = w.pos.z - RT.pz
        const al = Math.hypot(ax, az) || 1
        w.target.set(RT.px + (ax / al) * 8, 0, RT.pz + (az / al) * 8)
      }
    } else if (w.state === 'investigate') {
      speed = 2.7
      maxThreat = Math.max(maxThreat, 0.45 + 0.3 * Math.max(0, 1 - d / 30))
      if (dist(w.pos.x, w.pos.z, w.target.x, w.target.z) < 1.6) {
        w.senseT += dt
        w.target.x = w.pos.x + Math.sin(w.senseT * 2.1) * 2
        w.target.z = w.pos.z + Math.cos(w.senseT * 1.4) * 2
        if (w.senseT > 3.5) w.state = 'patrol'
      }
    } else if (w.state === 'retreat') {
      speed = 3.2
      w.wanderT -= dt
      if (w.wanderT <= 0 || dist(w.pos.x, w.pos.z, w.target.x, w.target.z) < 2) {
        w.state = 'patrol'
        w.wanderT = 0
      }
    } else if (w.state === 'patrol') {
      maxThreat = Math.max(maxThreat, d < 20 ? 0.28 : 0.1)
      w.wanderT -= dt
      if (w.wanderT <= 0 || dist(w.pos.x, w.pos.z, w.target.x, w.target.z) < 2.5) {
        const wp = WORLD.waypoints[Math.floor(Math.random() * WORLD.waypoints.length)]
        w.target.set(wp.x, 0, wp.z)
        w.wanderT = 6 + Math.random() * 9
      }
    }

    // steer away from strong light zones (they never walk into the light)
    if (w.state !== 'hunt') {
      const light = litLightNear(w.pos.x, w.pos.z)
      if (light) {
        const ax = w.pos.x - light.x
        const az = w.pos.z - light.z
        const al = Math.hypot(ax, az) || 1
        w.target.set(w.pos.x + (ax / al) * 6, 0, w.pos.z + (az / al) * 6)
      }
    }

    // ---- movement ------------------------------------------------------------
    const dx = w.target.x - w.pos.x
    const dz = w.target.z - w.pos.z
    const dl = Math.hypot(dx, dz)
    if (dl > 0.15) {
      w.pos.x += (dx / dl) * speed * dt
      w.pos.z += (dz / dl) * speed * dt
      const targetYaw = Math.atan2(dx, dz)
      let dy = targetYaw - w.faceYaw
      while (dy > Math.PI) dy -= Math.PI * 2
      while (dy < -Math.PI) dy += Math.PI * 2
      w.faceYaw += dy * Math.min(1, dt * 6)
    }
    pos.x = w.pos.x
    pos.z = w.pos.z
    resolveCircle(pos, 0.5, WORLD.colliders)
    w.pos.x = pos.x
    w.pos.z = pos.z

    // keep them grounded on the map
    w.pos.x = Math.max(-51, Math.min(51, w.pos.x))
    w.pos.z = Math.max(-51, Math.min(51, w.pos.z))
  }

  // mutual separation so they don't stack
  const ws = RT.watchers
  for (let i = 0; i < ws.length; i++) {
    for (let j = i + 1; j < ws.length; j++) {
      const a = ws[i]
      const b = ws[j]
      const d = dist(a.pos.x, a.pos.z, b.pos.x, b.pos.z)
      if (d < 1.6 && d > 0.001) {
        const push = (1.6 - d) * 0.5
        const ax = (a.pos.x - b.pos.x) / d
        const az = (a.pos.z - b.pos.z) / d
        a.pos.x += ax * push
        a.pos.z += az * push
        b.pos.x -= ax * push
        b.pos.z -= az * push
      }
    }
  }

  // smooth threat level (drives heartbeat, vignette, drone)
  RT.threat += (maxThreat - RT.threat) * Math.min(1, dt * 2)
}
