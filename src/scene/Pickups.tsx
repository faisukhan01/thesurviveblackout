import * as THREE from 'three'
import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { RT, type PickupRT } from '../state/runtime'
import { useStore } from '../state/store'

/** Pickups (batteries / lanterns / fuel / caches) + the thrown decoy lantern. */
export default function Pickups() {
  const night = useStore((s) => s.hud.night)
  const items = useMemo(() => RT.pickups.slice(), [night])
  const refs = useRef<(THREE.Group | null)[]>([])

  const batteryMat = useMemo(
    () => new THREE.MeshStandardMaterial({ color: '#6b4a20', emissive: '#ffb46b', emissiveIntensity: 0.55, roughness: 0.6 }),
    [],
  )
  const lanternMat = useMemo(
    () => new THREE.MeshStandardMaterial({ color: '#7a5a2a', emissive: '#ffd28a', emissiveIntensity: 0.55, roughness: 0.6 }),
    [],
  )
  const fuelMat = useMemo(
    () => new THREE.MeshStandardMaterial({ color: '#5a1d12', emissive: '#ff4422', emissiveIntensity: 0.35, roughness: 0.7 }),
    [],
  )
  const cacheMat = useMemo(
    () => new THREE.MeshStandardMaterial({ color: '#123a1f', emissive: '#2bff7f', emissiveIntensity: 0.5, roughness: 0.7 }),
    [],
  )
  const beaconMat = useMemo(() => new THREE.MeshBasicMaterial({ color: '#4dff88', transparent: true, opacity: 0.7 }), [])
  const thrownMat = useMemo(() => new THREE.MeshBasicMaterial({ color: '#ffd28a' }), [])

  const lantern = useRef<THREE.Group>(null!)
  const lanternLight = useRef<THREE.PointLight>(null!)

  useFrame(({ clock }) => {
    const t = clock.elapsedTime
    for (let i = 0; i < items.length; i++) {
      const g = refs.current[i]
      if (!g) continue
      const pk = items[i]
      g.visible = pk.active
      if (!pk.active) continue
      if (pk.type === 'battery' || pk.type === 'lantern') {
        g.position.y = 0.45 + Math.sin(t * 2.2 + i) * 0.05
        g.rotation.y = t * 0.8 + i
      }
    }
    beaconMat.opacity = 0.45 + 0.35 * Math.sin(t * 3)

    const L = RT.lanternThrown
    if (lantern.current) {
      lantern.current.visible = L.active
      if (L.active) {
        lantern.current.position.set(L.x, L.y + 0.16, L.z)
        lanternLight.current.intensity = 12 + Math.sin(t * 40) * 3 + Math.random() * 2
      } else if (lanternLight.current) lanternLight.current.intensity = 0
    }
  })

  return (
    <group>
      {items.map((pk: PickupRT, i: number) => (
        <group
          key={`${i}`}
          position={[pk.x, 0, pk.z]}
          ref={(el) => {
            refs.current[i] = el
          }}
        >
          {pk.type === 'battery' && (
            <mesh>
              <boxGeometry args={[0.26, 0.16, 0.16]} />
              <primitive object={batteryMat} attach="material" />
            </mesh>
          )}
          {pk.type === 'lantern' && (
            <mesh>
              <boxGeometry args={[0.3, 0.4, 0.3]} />
              <primitive object={lanternMat} attach="material" />
            </mesh>
          )}
          {pk.type === 'fuel' && (
            <mesh position={[0, 0.31, 0]}>
              <boxGeometry args={[0.52, 0.62, 0.38]} />
              <primitive object={fuelMat} attach="material" />
            </mesh>
          )}
          {pk.type === 'cache' && (
            <>
              <mesh position={[0, 0.4, 0]}>
                <boxGeometry args={[1.1, 0.8, 0.8]} />
                <primitive object={cacheMat} attach="material" />
              </mesh>
              <mesh position={[0, 1.9, 0]}>
                <boxGeometry args={[0.09, 2.2, 0.09]} />
                <primitive object={beaconMat} attach="material" />
              </mesh>
            </>
          )}
        </group>
      ))}

      {/* thrown decoy lantern */}
      <group ref={lantern} visible={false}>
        <mesh>
          <sphereGeometry args={[0.14, 10, 10]} />
          <primitive object={thrownMat} attach="material" />
        </mesh>
        <pointLight ref={lanternLight} color="#ffb46b" intensity={0} distance={11} decay={2} position={[0, 0, 0]} />
      </group>
    </group>
  )
}
