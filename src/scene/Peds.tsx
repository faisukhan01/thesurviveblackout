import * as THREE from 'three'
import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { useAnimations, useGLTF } from '@react-three/drei'
import { clone as skeletonClone } from 'three/examples/jsm/utils/SkeletonUtils.js'
import { RT } from '../state/runtime'
import { pedAnim } from '../systems/peds'

useGLTF.preload('./models/soldier.glb')
const MODEL_OFFSET = Math.PI
const PEDS_MAX = 14
const COPS_MAX = 4

function Rig({
  index,
  count,
  getSource,
  tint,
}: {
  index: number
  count: number
  getSource: (i: number) => { x: number; z: number; yaw: number; anim: 'idle' | 'walk' | 'run' } | null
  tint?: string
}) {
  const { scene, animations } = useGLTF('./models/soldier.glb')
  const clone = useMemo(() => {
    const c = skeletonClone(scene)
    if (tint) {
      c.traverse((o) => {
        const mesh = o as THREE.Mesh
        if (mesh.isMesh && mesh.material) {
          const mat = (mesh.material as THREE.MeshStandardMaterial).clone()
          mat.color = new THREE.Color(tint)
          mesh.material = mat
        }
      })
    }
    return c
  }, [scene, tint])
  const group = useRef<THREE.Group>(null!)
  const { actions, mixer } = useAnimations(animations, group)
  const current = useRef<THREE.AnimationAction | null>(null)

  useFrame((_, dtRaw) => {
    const dt = Math.min(dtRaw, 0.05)
    const g = group.current
    if (!g) return
    if (index >= count) {
      g.visible = false
      return
    }
    const src = getSource(index)
    if (!src) {
      g.visible = false
      return
    }
    g.visible = true
    g.position.set(src.x, 0, src.z)
    g.rotation.y = src.yaw + MODEL_OFFSET

    const want = src.anim === 'run' ? 'Run' : src.anim === 'walk' ? 'Walk' : 'Idle'
    const next = actions[want]
    if (next && current.current !== next) {
      next.reset()
      if (current.current) next.crossFadeFrom(current.current, 0.2, false)
      next.play()
      current.current = next
    }
    if (current.current) current.current.timeScale = src.anim === 'run' ? 1.15 : 1.05
    mixer.update(dt)
  })

  return (
    <group ref={group}>
      <primitive object={clone} />
    </group>
  )
}

/** Pedestrians strolling the sidewalks. */
export function Peds() {
  return (
    <group>
      {Array.from({ length: PEDS_MAX }, (_, i) => (
        <Rig
          key={`ped${i}`}
          index={i}
          count={RT.peds.length || PEDS_MAX}
          getSource={(i) => {
            const p = RT.peds[i]
            if (!p) return null
            return { x: p.x, z: p.z, yaw: p.yaw, anim: pedAnim(p) }
          }}
        />
      ))}
    </group>
  )
}

/** Foot patrol officers — blue-tinted runners. */
export function FootCops() {
  const copCount = RT.footCops.length
  return (
    <group>
      {Array.from({ length: COPS_MAX }, (_, i) => (
        <Rig
          key={`cop${i}`}
          index={i}
          count={copCount || COPS_MAX}
          tint="#5a74b8"
          getSource={(i) => {
            const c = RT.footCops[i]
            if (!c) return null
            return { x: c.x, z: c.z, yaw: c.yaw, anim: RT.wanted > 0 ? 'run' : 'idle' }
          }}
        />
      ))}
    </group>
  )
}
