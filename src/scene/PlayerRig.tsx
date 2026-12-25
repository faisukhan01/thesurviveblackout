import * as THREE from 'three'
import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { RT } from '../state/runtime'
import { WORLD } from '../systems/worldgen'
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
  for (const c of WORLD.colliders) {
    if (c.h === undefined) continue
    if (y < c.h + 0.35 && Math.abs(x - c.x) < c.hw + 0.4 && Math.abs(z - c.z) < c.hd + 0.4) return true
  }
  return false
}

/** Third-person camera rig + the character's handheld flashlight. */
export default function PlayerRig() {
  const spot = useRef<THREE.SpotLight>(null!)
  const target = useMemo(() => new THREE.Object3D(), [])

  // volumetric cone: apex at origin, base ~15m ahead along -Z
  const coneGeo = useMemo(() => {
    const g = new THREE.ConeGeometry(1.7, 15, 20, 1, true)
    g.translate(0, -7.5, 0)
    g.rotateX(Math.PI / 2)
    return g
  }, [])
  const coneMat = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        color: '#ffe9c4',
        transparent: true,
        opacity: 0.035,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
        fog: false,
      }),
    [],
  )
  const cone = useRef<THREE.Mesh>(null!)

  useEffect(() => {
    if (spot.current) spot.current.target = target
  }, [target])

  useFrame(({ camera }, dtRaw) => {
    // ---- camera orbit with building pull-in ----
    const pitch = 0.3 + RT.camPitch
    const dist = 5.4
    const cosP = Math.cos(pitch)
    head.set(RT.px, 1.5, RT.pz)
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

    // ---- flashlight follows the character, aims where the camera looks ----
    const on = RT.flashOn && RT.battery > 0
    const s = spot.current
    if (s) {
      const fx = -Math.sin(RT.camYaw)
      const fz = -Math.cos(RT.camYaw)
      s.position.set(RT.px + fx * 0.35, 1.5, RT.pz + fz * 0.35)
      target.position.set(RT.px + fx * 14, 1.0, RT.pz + fz * 14)
      s.intensity = on ? 150 * RT.flashFlicker : 0
    }
    if (cone.current) {
      cone.current.visible = on
      if (on) {
        cone.current.position.set(RT.px - Math.sin(RT.camYaw) * 0.4, 1.35, RT.pz - Math.cos(RT.camYaw) * 0.4)
        cone.current.rotation.y = RT.camYaw
        coneMat.opacity = 0.028 * RT.flashFlicker + 0.006 * Math.sin(performance.now() * 0.02)
      }
    }
  })

  return (
    <>
      <spotLight
        ref={spot}
        angle={0.5}
        penumbra={0.72}
        distance={30}
        decay={1.6}
        intensity={0}
        color="#ffe9c4"
      />
      <primitive object={target} />
      <mesh ref={cone} geometry={coneGeo} material={coneMat} frustumCulled={false} />
    </>
  )
}
