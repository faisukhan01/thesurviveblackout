import * as THREE from 'three'
import { Input } from './input'
import { RT } from '../state/runtime'
import { resolveCircle } from './collision'
import { CITY } from './worldgen'
import { AudioEngine } from './audio'
import { useStore } from '../state/store'

const pos = { x: 0, z: 0 }

function angleLerp(a: number, b: number, t: number) {
  let d = b - a
  while (d > Math.PI) d -= Math.PI * 2
  while (d < -Math.PI) d += Math.PI * 2
  return a + d * t
}

/** Third-person crime-city controller. */
export function updatePlayer(dt: number, _camera: THREE.PerspectiveCamera) {
  const sens = useStore.getState().settings.sensitivity
  RT.camYaw -= Input.mouseDX * 0.0023 * sens
  RT.camPitch = Math.min(0.75, Math.max(-0.2, RT.camPitch + Input.mouseDY * 0.0021 * sens))
  Input.mouseDX = 0
  Input.mouseDY = 0

  const iF =
    ((Input.isDown('KeyW') || Input.isDown('ArrowUp')) ? 1 : 0) -
    ((Input.isDown('KeyS') || Input.isDown('ArrowDown')) ? 1 : 0)
  const iR =
    ((Input.isDown('KeyD') || Input.isDown('ArrowRight')) ? 1 : 0) -
    ((Input.isDown('KeyA') || Input.isDown('ArrowLeft')) ? 1 : 0)
  RT.sprint =
    (Input.isDown('ShiftLeft') || Input.isDown('ShiftRight') || Input.touchSprint) &&
    iF > 0 &&
    RT.stamina > 1

  const fx = -Math.sin(RT.camYaw)
  const fz = -Math.cos(RT.camYaw)
  const rX = -fz
  const rZ = fx

  let wx = fx * iF + rX * iR
  let wz = fz * iF + rZ * iR
  const wl = Math.hypot(wx, wz)
  if (wl > 1) {
    wx /= wl
    wz /= wl
  }

  if (RT.sprint && wl > 0) RT.stamina = Math.max(0, RT.stamina - dt * 15)
  else RT.stamina = Math.min(100, RT.stamina + dt * 10)
  const spd = RT.sprint ? 6.4 : 3.6
  const k = Math.min(1, dt * 9)
  RT.vx += (wx * spd - RT.vx) * k
  RT.vz += (wz * spd - RT.vz) * k

  pos.x = RT.px + RT.vx * dt
  pos.z = RT.pz + RT.vz * dt
  resolveCircle(pos, 0.45, CITY.colliders)
  RT.px = pos.x
  RT.pz = pos.z

  const speed = Math.hypot(RT.vx, RT.vz)
  RT.moving = speed > 0.5
  RT.animState = RT.sprint && speed > 3.4 ? 'run' : RT.moving ? 'walk' : 'idle'

  if (RT.moving) {
    const targetYaw = Math.atan2(RT.vx, RT.vz)
    RT.charYaw = angleLerp(RT.charYaw, targetYaw, Math.min(1, dt * 10))
    RT.stepT += speed * dt
    if (RT.stepT > 2.0) {
      RT.stepT = 0
      AudioEngine.step(RT.sprint ? 2 : 1)
    }
  }

  void CITY
}
