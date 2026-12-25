import * as THREE from 'three'
import { useEffect, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { useAnimations, useGLTF } from '@react-three/drei'
import { RT } from '../state/runtime'

/**
 * The survivor — visible third-person character.
 * Default model: Soldier.glb (Idle / Walk / Run clips) from the three.js
 * examples, originally by Mixamo. Swap-ready: drop a Mixamo FBX/GLB export
 * (character with skin + separate animation files) and update the path below.
 */
useGLTF.preload('./models/soldier.glb')

const MODEL_OFFSET = Math.PI

export default function Character() {
  const group = useRef<THREE.Group>(null!)
  const { scene, animations } = useGLTF('./models/soldier.glb')
  const { actions, mixer } = useAnimations(animations, group)
  const current = useRef<THREE.AnimationAction | null>(null)

  useEffect(() => {
    const idle = actions['Idle']
    if (idle) {
      idle.reset().play()
      current.current = idle
    }
    mixer.update(0)
    return () => {
      mixer.stopAllAction()
    }
  }, [actions, mixer])

  useFrame((_, dtRaw) => {
    const dt = Math.min(dtRaw, 0.05)
    const g = group.current
    if (!g) return
    g.position.set(RT.px, 0, RT.pz)
    g.rotation.y = RT.charYaw + MODEL_OFFSET

    // animation state machine
    const want = RT.animState === 'run' ? 'Run' : RT.animState === 'walk' || RT.animState === 'crouch' ? 'Walk' : 'Idle'
    const next = actions[want]
    if (next && current.current !== next) {
      next.reset()
      if (current.current) next.crossFadeFrom(current.current, 0.22, false)
      next.play()
      current.current = next
    }
    if (current.current) {
      current.current.timeScale = RT.animState === 'crouch' ? 0.55 : RT.animState === 'walk' ? 1.1 : RT.animState === 'run' ? 1.15 : 1
    }
    mixer.update(dt)
  })

  return (
    <group ref={group}>
      <primitive object={scene} />
    </group>
  )
}
