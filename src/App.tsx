import { useRef } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import * as THREE from 'three'

/**
 * Scaffold smoke-test scene (M0). Replaced by the real city block in M1.
 * Verifies: R3F canvas, fog, lights, three types, Tailwind HUD overlay.
 */
function Beacon() {
  const ref = useRef<THREE.Mesh>(null)
  useFrame((_, dt) => {
    if (ref.current) {
      ref.current.rotation.y += dt * 0.8
      ref.current.rotation.x += dt * 0.3
    }
  })
  return (
    <mesh ref={ref}>
      <boxGeometry args={[1.5, 1.5, 1.5]} />
      <meshStandardMaterial color="#2bff9e" emissive="#0f4d2a" emissiveIntensity={0.6} roughness={0.4} />
    </mesh>
  )
}

export default function App() {
  return (
    <div className="relative h-dvh w-screen overflow-hidden bg-black">
      <Canvas camera={{ position: [0, 1.4, 5], fov: 70 }} dpr={[1, 2]}>
        <color attach="background" args={['#05060a']} />
        <fogExp2 attach="fog" args={['#05060a', 0.14]} />
        <ambientLight intensity={0.06} />
        <directionalLight position={[5, 10, 3]} intensity={0.25} color="#5a6cff" />
        <Beacon />
        <gridHelper args={[30, 30, '#1a2a4a', '#0d1424']} position={[0, -1.2, 0]} />
      </Canvas>
      <div className="pointer-events-none absolute inset-x-0 bottom-8 text-center text-xs tracking-widest text-emerald-300/70">
        TOOLCHAIN OK — “THE 1%” DEVELOPMENT STARTS ON GO
      </div>
    </div>
  )
}
