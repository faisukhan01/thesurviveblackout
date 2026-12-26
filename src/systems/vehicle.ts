import { RT, pushSub } from '../state/runtime'
import { CITY } from './worldgen'
import { resolveCircle, dist } from './collision'
import { Input } from './input'
import { AudioEngine } from './audio'

/**
 * Vehicles v1 — enter/exit parked cars, kinematic driving with collision,
 * health, and police interactions (slow car + cops nearby = arrest).
 */
export interface PlayerVehicle {
  model: 0 | 1 | 2
  x: number
  z: number
  yaw: number
  speed: number
  health: number
  parkedIndex: number
}

const pos = { x: 0, z: 0 }

function nearestParked(maxD: number): { idx: number; d: number } | null {
  let best: { idx: number; d: number } | null = null
  CITY.parked.forEach((p, idx) => {
    if (RT.occupied.has(idx)) return
    const d = dist(RT.px, RT.pz, p.x, p.z)
    if (d < maxD && (!best || d < best.d)) best = { idx, d }
  })
  return best
}

const MODEL_NAMES = ['SEDAN', 'SUV', 'TAXI']

export function updateVehicle(dt: number) {
  const v = RT.driving

  // -------------------------------------------------------------- on foot --
  if (!v) {
    const near = nearestParked(2.8)
    if (near && !RT.prompt) {
      const p = CITY.parked[near.idx]
      RT.prompt = `Enter ${MODEL_NAMES[p.model]}`
    }
    // E press enters the car (single edge)
    if (near && Input.consumePress('KeyE') && RT.robProgress < 0) {
      const p = CITY.parked[near.idx]
      RT.occupied.add(near.idx)
      RT.driving = {
        model: p.model,
        x: p.x,
        z: p.z,
        yaw: p.yaw,
        speed: 0,
        health: 100,
        parkedIndex: near.idx,
      }
      AudioEngine.uiClick()
      pushSub('Engine on. W/S drive · A/D steer · SPACE brake · E exit.')
    }
    return
  }

  // ------------------------------------------------------------ driving --
  const iF = (Input.isDown('KeyW') || Input.isDown('ArrowUp') ? 1 : 0) - (Input.isDown('KeyS') || Input.isDown('ArrowDown') ? 1 : 0)
  const iR = (Input.isDown('KeyD') || Input.isDown('ArrowRight') ? 1 : 0) - (Input.isDown('KeyA') || Input.isDown('ArrowLeft') ? 1 : 0)
  const handbrake = Input.isDown('Space')

  // engine model: accelerate / brake / reverse
  const accel = 9.5
  const maxSpeed = 21
  if (iF > 0) v.speed += accel * dt
  else if (iF < 0) v.speed -= (v.speed > 0 ? 14 : 6.5) * dt
  else v.speed -= Math.sign(v.speed) * 3.4 * dt
  if (handbrake) v.speed -= Math.sign(v.speed) * 11 * dt
  v.speed = Math.max(-9, Math.min(maxSpeed, v.speed))
  if (Math.abs(v.speed) < 0.12) v.speed = 0

  // steering: rate scales with speed, reverses in reverse
  const steer = iR * Math.min(1, Math.abs(v.speed) / 9) * (v.speed >= 0 ? 1 : -1)
  v.yaw += steer * 1.65 * dt

  // integrate + collide (circle vs world AABBs)
  pos.x = v.x - Math.sin(v.yaw) * v.speed * dt
  pos.z = v.z - Math.cos(v.yaw) * v.speed * dt
  const before = { x: pos.x, z: pos.z }
  resolveCircle(pos, 1.55, CITY.colliders)
  const bumped = Math.hypot(pos.x - before.x, pos.z - before.z) > 0.02
  if (bumped && Math.abs(v.speed) > 6) {
    v.health -= Math.abs(v.speed) * 0.6
  }
  if (bumped) v.speed *= 0.45
  v.x = pos.x
  v.z = pos.z

  // shove traffic cars around so we don't phase through them
  for (const t of RT.traffic) {
    const dx = t.x - v.x
    const dz = t.z - v.z
    const d = Math.hypot(dx, dz)
    if (d < 3.4 && d > 0.01) {
      t.x += (dx / d) * (3.4 - d)
      t.z += (dz / d) * (3.4 - d)
      v.speed *= 0.9
    }
  }

  // keep player velocity in sync (police arrest logic reads it)
  RT.px = v.x
  RT.pz = v.z
  RT.vx = -Math.sin(v.yaw) * v.speed
  RT.vz = -Math.cos(v.yaw) * v.speed
  RT.charYaw = v.yaw
  RT.sprint = false

  // camera eases behind the car
  let dyaw = v.yaw - RT.camYaw
  while (dyaw > Math.PI) dyaw -= Math.PI * 2
  while (dyaw < -Math.PI) dyaw += Math.PI * 2
  RT.camYaw += dyaw * Math.min(1, dt * 2.2)

  // exit (single edge)
  if (Input.consumePress('KeyE') && Math.abs(v.speed) < 3) {
    RT.occupied.delete(v.parkedIndex)
    RT.px = v.x + Math.cos(v.yaw) * 2.1
    RT.pz = v.z - Math.sin(v.yaw) * 2.1
    RT.vx = 0
    RT.vz = 0
    RT.driving = null
    AudioEngine.uiClick()
    return
  }

  void MODEL_NAMES
}
