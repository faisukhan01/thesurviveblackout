import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import { RT } from '../state/runtime'
import { CITY } from '../systems/worldgen'
import { requestPointerLock, exitPointerLock } from '../systems/input'

export function lockControls() {
  requestPointerLock()
}

export function unlockControls() {
  exitPointerLock()
}

const head = new THREE.Vector3()
const desired = new THREE.Vector3()
const cand = new THREE.Vector3()
const look = new THREE.Vector3()

function camBlocked(x: number, y: number, z: number): boolean {
  for (const c of CITY.colliders) {
    if (c.h === undefined) continue
    if (y < c.h + 0.35 && Math.abs(x - c.x) < c.hw + 0.4 && Math.abs(z - c.z) < c.hd + 0.4) return true
  }
  return false
}

/** Third-person camera rig — low GTA-style chase cam with over-the-shoulder offset. */
export default function PlayerRig() {
  useFrame(({ camera }, dtRaw) => {
    // low pitch keeps the horizon in frame instead of a drone top-down look
    const pitch = 0.15 + RT.camPitch
    const dist = RT.aiming ? 3.4 : RT.driving ? 8.2 : RT.sprint ? 5.6 : 4.8
    const shoulder = RT.driving ? 0 : RT.aiming ? 0.7 : 0.5
    const cosP = Math.cos(pitch)
    head.set(RT.px, RT.driving ? 1.1 : 1.45, RT.pz)
    desired.set(
      RT.px + Math.sin(RT.camYaw) * cosP * dist + Math.cos(RT.camYaw) * shoulder,
      1.45 + Math.sin(pitch) * dist,
      RT.pz + Math.cos(RT.camYaw) * cosP * dist - Math.sin(RT.camYaw) * shoulder,
    )
    let t = 1
    for (; t > 0.3; t -= 0.12) {
      cand.lerpVectors(head, desired, t)
      if (!camBlocked(cand.x, cand.y, cand.z)) break
    }
    const smooth = Math.min(1, dtRaw * 10)
    camera.position.lerp(cand, smooth)
    // look slightly past the character toward the aim line (over-the-shoulder)
    look.set(
      head.x - Math.sin(RT.camYaw) * 2.2 + Math.cos(RT.camYaw) * shoulder * 0.55,
      head.y + 0.28,
      head.z - Math.cos(RT.camYaw) * 2.2 - Math.sin(RT.camYaw) * shoulder * 0.55,
    )
    camera.lookAt(look)
  })

  return null
}
