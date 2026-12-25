import * as THREE from 'three'
import { Input } from './input'
import { RT, emitNoise, pushSub } from '../state/runtime'
import { resolveCircle } from './collision'
import { WORLD } from './worldgen'
import { AudioEngine } from './audio'

const fwd = new THREE.Vector3()
const pos = { x: 0, z: 0 }
const BATTERY_DRAIN = 0.75 // %/s while lit — a full charge lasts ~133s

export function updatePlayer(dt: number, camera: THREE.PerspectiveCamera) {
  // basis from camera yaw
  camera.getWorldDirection(fwd)
  const fl = Math.hypot(fwd.x, fwd.z) || 1
  const fX = fwd.x / fl
  const fZ = fwd.z / fl
  const rX = -fZ
  const rZ = fX

  const iF = (Input.isDown('KeyW') ? 1 : 0) - (Input.isDown('KeyS') ? 1 : 0)
  const iR = (Input.isDown('KeyD') ? 1 : 0) - (Input.isDown('KeyA') ? 1 : 0)
  RT.crouch = Input.isDown('ControlLeft') || Input.isDown('KeyC')
  RT.sprint = Input.isDown('ShiftLeft') && iF > 0 && !RT.crouch

  let wx = fX * iF + rX * iR
  let wz = fZ * iF + rZ * iR
  const wl = Math.hypot(wx, wz)
  if (wl > 1) { wx /= wl; wz /= wl }

  const spd = RT.crouch ? 1.7 : RT.sprint ? 5.9 : 3.5
  const k = Math.min(1, dt * 9)
  RT.vx += (wx * spd - RT.vx) * k
  RT.vz += (wz * spd - RT.vz) * k

  pos.x = RT.px + RT.vx * dt
  pos.z = RT.pz + RT.vz * dt
  resolveCircle(pos, 0.42, WORLD.colliders)
  RT.px = pos.x
  RT.pz = pos.z

  // eye height + head bob
  const eyeTarget = RT.crouch ? 1.15 : 1.7
  RT.eyeY += (eyeTarget - RT.eyeY) * Math.min(1, dt * 8)
  const speed = Math.hypot(RT.vx, RT.vz)
  RT.moving = speed > 0.5
  RT.bobT += speed * dt * 1.9
  const bobY = Math.sin(RT.bobT) * 0.035 * Math.min(1, speed / 3.2)
  camera.position.set(RT.px, RT.eyeY + bobY, RT.pz)

  // footsteps -> sound + noise events
  if (RT.moving) {
    RT.stepT += speed * dt
    const stride = RT.sprint ? 2.6 : 2.0
    if (RT.stepT > stride) {
      RT.stepT = 0
      AudioEngine.step(RT.sprint ? 2 : RT.crouch ? 0 : 1)
      emitNoise(RT.px, RT.pz, RT.crouch ? 3.5 : RT.sprint ? 16 : 9)
    }
  }

  // flashlight toggle
  if (Input.consumePress('KeyF')) {
    if (RT.battery > 0) {
      RT.flashOn = !RT.flashOn
      AudioEngine.click()
    } else {
      AudioEngine.click()
      pushSub('Click. Click. Dead cells.')
    }
  }

  // battery drain + flicker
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

  // auto-reload spare cells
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

  // throw lantern decoy
  if (Input.consumePress('KeyG')) {
    if (RT.lanterns > 0 && !RT.lanternThrown.active) {
      RT.lanterns--
      const L = RT.lanternThrown
      L.active = true
      L.x = RT.px + fX * 0.7
      L.y = RT.eyeY * 0.9
      L.z = RT.pz + fZ * 0.7
      L.vx = fX * 8
      L.vy = 4.6
      L.vz = fZ * 8
      L.t = 0
      AudioEngine.click()
    }
  }

  // lantern ballistic physics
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
