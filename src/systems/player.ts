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

  // aiming (hold right mouse / AIM touch button)
  RT.aiming = (Input.mouseRight || Input.touchAim) && !RT.driving && RT.introT <= 0

  // spawn-in-action: forced sprint until any input
  let introForward = false
  if (RT.introT > 0) {
    RT.introT -= dt
    RT.camYaw = RT.introYaw
    introForward = true
    if (Input.isDown('KeyW') || Input.isDown('KeyA') || Input.isDown('KeyS') || Input.isDown('KeyD') || Input.mouseLeft) {
      RT.introT = 0
    }
  }

  const iF =
    ((Input.isDown('KeyW') || Input.isDown('ArrowUp')) ? 1 : 0) -
    ((Input.isDown('KeyS') || Input.isDown('ArrowDown')) ? 1 : 0)
  const iR =
    ((Input.isDown('KeyD') || Input.isDown('ArrowRight')) ? 1 : 0) -
    ((Input.isDown('KeyA') || Input.isDown('ArrowLeft')) ? 1 : 0)
  let iFv = iF
  let iRv = iR
  if (introForward) {
    iFv = 1
    iRv = 0
  }
  RT.sprint =
    ((Input.isDown('ShiftLeft') || Input.isDown('ShiftRight') || Input.touchSprint || introForward) &&
      iF > 0 &&
      RT.stamina > 1) ||
    introForward

  const fx = -Math.sin(RT.camYaw)
  const fz = -Math.cos(RT.camYaw)
  const rX = -fz
  const rZ = fx

  let wx = fx * iFv + rX * iRv
  let wz = fz * iFv + rZ * iRv
  const wl = Math.hypot(wx, wz)
  if (wl > 1) {
    wx /= wl
    wz /= wl
  }

  if (RT.sprint && wl > 0) RT.stamina = Math.max(0, RT.stamina - dt * 15)
  else RT.stamina = Math.min(100, RT.stamina + dt * 10)
  const spd = RT.aiming ? 2.8 : RT.sprint ? 6.4 : 3.6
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
  if (RT.hurtT > 0) RT.hurtT = Math.max(0, RT.hurtT - dt)
  RT.gunKick = Math.max(0, RT.gunKick - dt * 5)
  RT.fireCd = Math.max(0, RT.fireCd - dt)
  if (RT.reloadT > 0) {
    RT.reloadT -= dt
    if (RT.reloadT <= 0) RT.ammo = 12
  }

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
