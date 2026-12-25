import * as THREE from 'three'
import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { RT } from '../state/runtime'
import { useStore } from '../state/store'

function buildRain(n: number) {
  const pos = new Float32Array(n * 6)
  for (let i = 0; i < n; i++) {
    const x = Math.random() * 50 - 25
    const y = Math.random() * 16
    const z = Math.random() * 50 - 25
    pos[i * 6] = x
    pos[i * 6 + 1] = y
    pos[i * 6 + 2] = z
    pos[i * 6 + 3] = x
    pos[i * 6 + 4] = y - 0.55
    pos[i * 6 + 5] = z
  }
  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3))
  const mat = new THREE.LineBasicMaterial({ color: '#9db4d8', transparent: true, opacity: 0.26 })
  const m = new THREE.LineSegments(geo, mat)
  m.frustumCulled = false
  return m
}

/** Night 3 storm: rain streaks around the player + lightning flash light. */
export default function Weather() {
  const quality = useStore((s) => s.settings.quality)
  const count = quality === 0 ? 140 : quality === 1 ? 320 : 560
  const rain = useMemo(() => buildRain(count), [count])
  const light = useRef<THREE.DirectionalLight>(null!)

  useFrame((_, dtRaw) => {
    const dt = Math.min(dtRaw, 0.05)
    const on = RT.night === 3
    rain.visible = on
    if (on) {
      const arr = rain.geometry.attributes.position.array as Float32Array
      for (let i = 0; i < arr.length; i += 6) {
        arr[i + 1] -= 19 * dt
        arr[i + 4] -= 19 * dt
        if (arr[i + 4] < 0) {
          const x = Math.random() * 50 - 25
          const z = Math.random() * 50 - 25
          const y = 14 + Math.random() * 4
          arr[i] = x
          arr[i + 1] = y
          arr[i + 2] = z
          arr[i + 3] = x
          arr[i + 4] = y - 0.55
          arr[i + 5] = z
        }
      }
      rain.geometry.attributes.position.needsUpdate = true
      rain.position.set(RT.px, 0, RT.pz)
    }
    if (light.current) {
      light.current.intensity = 2.8 * RT.lightning
      light.current.position.set(RT.px + 12, 42, RT.pz + 8)
    }
  })

  return (
    <>
      <primitive object={rain} />
      <directionalLight ref={light} color="#cfe0ff" intensity={0} />
    </>
  )
}
