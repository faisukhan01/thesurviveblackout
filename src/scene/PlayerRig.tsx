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

function camBlocked(x: number, y: number, z: number): boolean {
  for (const c of CITY.colliders) {
    if (c.h === undefined) continue
    if (y < c.h + 0.35 && Math.abs(x - c.x) < c.hw + 0.4 && Math.abs(z - c.z) < c.hd + 0.4) return true
  }
  return false
}

/** Third-person camera rig. */
export default function PlayerRig() {
  useFrame(({ camera }, dtRaw) => {
    const pitch = 0.36 + RT.camPitch
    const dist = RT.driving ? 8.2 : RT.sprint ? 6.4 : 6.0
    const cosP = Math.cos(pitch)
    head.set(RT.px, RT.driving ? 1.1 : 1.5, RT.pz)
    desired.set(
      RT.px + Math.sin(RT.camYaw) * cosP * dist,
      1.55 + Math.sin(pitch) * dist,
      RT.pz + Math.cos(RT.camYaw) * cosP * dist,
    )
    let t = 1
    for (; t > 0.3; t -= 0.12) {
      cand.lerpVectors(head, desired, t)
      if (!camBlocked(cand.x, cand.y, cand.z)) break
    }
    const smooth = Math.min(1, dtRaw * 10)
    camera.position.lerp(cand, smooth)
    camera.lookAt(head)
  })

  return null
}
