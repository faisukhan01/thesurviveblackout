import * as THREE from 'three'
import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { RT, type WatcherRT } from '../state/runtime'

const SLOTS = 3

/** The Watchers: tall silhouettes that navigate by sound and light. */
export default function Watchers() {
  const groups = useRef<(THREE.Group | null)[]>([null, null, null])
  const bodyMats = useMemo(
    () =>
      Array.from(
        { length: SLOTS },
        () =>
          new THREE.MeshStandardMaterial({
            color: '#0a0e16',
            roughness: 0.95,
            metalness: 0,
            transparent: true,
            opacity: 0.95,
          }),
      ),
    [],
  )
  const eyeMats = useMemo(
    () =>
      Array.from(
        { length: SLOTS },
        () => new THREE.MeshBasicMaterial({ color: '#8fa8cc', transparent: true, opacity: 0.6 }),
      ),
    [],
  )

  useFrame(({ camera }) => {
    const t = performance.now() / 1000
    for (let i = 0; i < SLOTS; i++) {
      const g = groups.current[i]
      if (!g) continue
      const w: WatcherRT | undefined = RT.watchers[i]
      if (!w || !w.active || w.state === 'dormant') {
        g.visible = false
        continue
      }
      g.visible = true
      g.position.set(w.pos.x, 0, w.pos.z)
      g.rotation.y = w.faceYaw
      const hunt = w.state === 'hunt'
      g.rotation.x = hunt ? 0.14 : 0
      g.scale.y = 1 + Math.sin(t * 2.2 + i * 1.7) * 0.02
      const d = camera.position.distanceTo(g.position)
      const fade = Math.max(0, Math.min(1, 1 - (d - 16) / 26))
      bodyMats[i].opacity = 0.92 * fade
      eyeMats[i].opacity = Math.min(1, (hunt ? 1 : 0.5) * fade + (RT.silence > 0 ? 0.25 : 0))
      eyeMats[i].color.set(hunt ? '#e8f2ff' : '#8fa8cc')
    }
  })

  return (
    <>
      {Array.from({ length: SLOTS }, (_, i) => (
        <group
          key={i}
          ref={(el) => {
            groups.current[i] = el
          }}
          visible={false}
        >
          <mesh position={[0, 1.25, 0]} scale={[1, 1.35, 1]}>
            <capsuleGeometry args={[0.3, 1.2, 4, 10]} />
            <primitive object={bodyMats[i]} attach="material" />
          </mesh>
          <mesh position={[0, 2.16, 0.04]}>
            <sphereGeometry args={[0.145, 10, 10]} />
            <primitive object={bodyMats[i]} attach="material" />
          </mesh>
          {[-0.055, 0.055].map((x) => (
            <mesh key={x} position={[x, 2.18, 0.155]}>
              <sphereGeometry args={[0.03, 6, 6]} />
              <primitive object={eyeMats[i]} attach="material" />
            </mesh>
          ))}
        </group>
      ))}
    </>
  )
}
