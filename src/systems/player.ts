import * as THREE from 'three'
import { Input } from './input'
import { RT, emitNoise, pushSub } from '../state/runtime'
import { resolveCircle } from './collision'
import { WORLD } from './worldgen'
import { AudioEngine } from './audio'
import { useStore } from '../state/store'

const BATTERY_DRAIN = 0.75 // %/s while lit — a full charge lasts ~133s
const pos = { x: 0, z: 0 }

function angleLerp(a: number, b: number, t: number) {
  let d = b - a
  while (d > Math.PI) d -= Math.PI * 2
  while (d < -Math.PI) d += Math.PI * 2
  return a + d * t
}

/**
 * Third-person character controller.
 * Mouse orbits the camera (pointer lock); WASD/Arrows/d-pad move relative to
 * the camera; the character turns toward the movement direction.
 */
export function updatePlayer(dt: number, _camera: THREE.PerspectiveCamera) {
  // ---- mouse look (orbit) ----
  const sens = useStore.getState().settings.sensitivity
  RT.camYaw -= Input.mouseDX * 0.0023 * sens
  RT.camPitch = Math.min(0.8, Math.max(-0.22, RT.camPitch + Input.mouseDY * 0.0021 * sens))
  Input.mouseDX = 0
  Input.mouseDY = 0

  // ---- movement input: WASD + arrow keys + on-screen d-pad ----
  const iF =
    ((Input.isDown('KeyW') || Input.isDown('ArrowUp')) ? 1 : 0) -
    ((Input.isDown('KeyS') || Input.isDown('ArrowDown')) ? 1 : 0)
  const iR =
    ((Input.isDown('KeyD') || Input.isDown('ArrowRight')) ? 1 : 0) -
    ((Input.isDown('KeyA') || Input.isDown('ArrowLeft')) ? 1 : 0)
  RT.crouch = Input.isDown('ControlLeft') || Input.isDown('ControlRight') || Input.isDown('KeyC')
  RT.sprint = (Input.isDown('ShiftLeft') || Input.isDown('ShiftRight') || Input.touchSprint) && iF > 0 && !RT.crouch

  // camera basis (horizontal): forward points away from the camera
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

  const spd = RT.crouch ? 1.6 : RT.sprint ? 6.0 : 3.4
  const k = Math.min(1, dt * 9)
  RT.vx += (wx * spd - RT.vx) * k
  RT.vz += (wz * spd - RT.vz) * k

  pos.x = RT.px + RT.vx * dt
  pos.z = RT.pz + RT.vz * dt
  resolveCircle(pos, 0.45, WORLD.colliders)
  RT.px = pos.x
  RT.pz = pos.z

  const speed = Math.hypot(RT.vx, RT.vz)
  RT.moving = speed > 0.4
  RT.animState = RT.crouch ? 'crouch' : RT.sprint && speed > 3.2 ? 'run' : RT.moving ? 'walk' : 'idle'

  // character faces the direction of travel
  if (RT.moving) {
    const targetYaw = Math.atan2(RT.vx, RT.vz)
    RT.charYaw = angleLerp(RT.charYaw, targetYaw, Math.min(1, dt * 10))
  }

  // footsteps -> sound + noise events
  if (RT.moving) {
    RT.stepT += speed * dt
    const stride = RT.sprint ? 2.4 : RT.crouch ? 1.4 : 1.9
    if (RT.stepT > stride) {
      RT.stepT = 0
      AudioEngine.step(RT.sprint ? 2 : RT.crouch ? 0 : 1)
      emitNoise(RT.px, RT.pz, RT.crouch ? 3.5 : RT.sprint ? 16 : 9)
    }
  }

  // ---- flashlight toggle ----
  if (Input.consumePress('KeyF')) {
    if (RT.battery > 0) {
      RT.flashOn = !RT.flashOn
      AudioEngine.click()
    } else {
      AudioEngine.click()
      pushSub('Click. Click. Dead cells.')
    }
  }

  // ---- battery drain + flicker ----
  if (RT.flashOn && RT.battery > 0) {
    RT.battery = Math.max(0, RT.battery - BATTERY_DRAIN * dt)
    if (RT.battery === 0) {
      RT.flashOn = false
      AudioEngine.click()
      pushSub('The flashlight dies in your hand.')
    }
    if (RT.battery < 20) {
      const dip = Math.random() < 0.05 ? 0.15 + Math.random() * 0.35 : 1
      RT.flashFlicker += (dip - RT.flashFlicker) * Math.min(1, dt * 26)
    } else RT.flashFlicker = 1
    if (RT.battery < 25 && !RT.lowBatWarned) {
      RT.lowBatWarned = true
      pushSub('The beam thins. Spare cells, or the dark wins the argument.')
    }
  }

  // ---- auto-reload spare cells ----
  if (RT.battery <= 0 && RT.spareBatteries > 0) {
    RT.reloadT += dt
    if (RT.reloadT > 1.2) {
      RT.reloadT = 0
      RT.spareBatteries--
      RT.batteriesUsed++
      RT.battery = 50
      RT.lowBatWarned = false
      AudioEngine.reload()
      pushSub('Fresh cells. The beam steadies.')
    }
  } else RT.reloadT = 0

  // ---- throw lantern decoy ----
  if (Input.consumePress('KeyG')) {
    if (RT.lanterns > 0 && !RT.lanternThrown.active) {
      RT.lanterns--
      const L = RT.lanternThrown
      L.active = true
      L.x = RT.px + fx * 0.8
      L.y = 1.5
      L.z = RT.pz + fz * 0.8
      L.vx = fx * 8
      L.vy = 4.4
      L.vz = fz * 8
      L.t = 0
      AudioEngine.click()
    }
  }

  // ---- lantern ballistic physics ----
  const L = RT.lanternThrown
  if (L.active) {
    L.t += dt
    if (L.t > 70) {
      L.active = false
      pushSub('The lantern gutters out.')
    } else {
      L.vy -= 20 * dt
      L.x += L.vx * dt
      L.y += L.vy * dt
      L.z += L.vz * dt
      if (L.y <= 0.14) {
        L.y = 0.14
        if (Math.abs(L.vy) > 1.2) {
          emitNoise(L.x, L.z, 10)
          L.vy *= -0.35
          L.vx *= 0.55
          L.vz *= 0.55
        } else {
          L.vy = 0
          L.vx = 0
          L.vz = 0
        }
      }
      pos.x = L.x
      pos.z = L.z
      resolveCircle(pos, 0.2, WORLD.colliders)
      L.x = pos.x
      L.z = pos.z
    }
  }
}
