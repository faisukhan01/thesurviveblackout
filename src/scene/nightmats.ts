import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import { RT } from '../state/runtime'

/** Shared emissive-material registry: every GLB registers by material name,
 * one sync loop drives them all from RT.nightBlend. */
export const REG: Record<string, THREE.MeshStandardMaterial[]> = {}
export const SIGNS: THREE.MeshStandardMaterial[] = []

export function registerScene(scene: THREE.Object3D) {
  scene.traverse((o) => {
    const mesh = o as THREE.Mesh
    if (!mesh.isMesh) return
    const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material]
    for (const m of mats) {
      const sm = m as THREE.MeshStandardMaterial
      if (!sm.name) continue
      if (!REG[sm.name]) REG[sm.name] = []
      if (!REG[sm.name].includes(sm)) REG[sm.name].push(sm)
    }
  })
}

/** Drives all emissive materials from RT.nightBlend + traffic-light cycle. */
export function NightMatSync() {
  const set = (name: string, f: (m: THREE.MeshStandardMaterial) => void) => {
    for (const m of REG[name] ?? []) f(m)
  }
  useFrame(() => {
    const b = RT.nightBlend
    set('glasslit', (m) => { m.emissiveIntensity = 3.2 * b })
    set('lampglow', (m) => { m.emissiveIntensity = 9 * b })
    set('storefront', (m) => { m.emissiveIntensity = 1.8 * b })
    set('head', (m) => { m.emissiveIntensity = 5 * b })
    set('tail', (m) => { m.emissiveIntensity = 3.5 * b })
    for (const s of SIGNS) s.emissiveIntensity = 0.25 + 1.7 * b

    // traffic light cycle: 0-6 green, 6-7.5 amber, 7.5-12 red
    const p = (performance.now() / 1000) % 12
    set('tlgreen', (m) => { m.emissiveIntensity = p < 6 ? 5 : 0.25 })
    set('tlyellow', (m) => { m.emissiveIntensity = p >= 6 && p < 7.5 ? 4.5 : 0.2 })
    set('tlred', (m) => { m.emissiveIntensity = p >= 7.5 ? 5 : 0.25 })

    // police lightbars: steady dim while patrolling, strobe while chasing
    const flash = Math.sin(performance.now() / 110) > 0
    set('lred', (m) => { m.emissiveIntensity = RT.wanted > 0 ? (flash ? 8 : 0.4) : 1.2 })
    set('lblue', (m) => { m.emissiveIntensity = RT.wanted > 0 ? (flash ? 0.4 : 8) : 1.2 })
  })
  return null
}
