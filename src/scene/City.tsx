import * as THREE from 'three'
import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { WORLD } from '../systems/worldgen'
import { RT } from '../state/runtime'

const dummy = new THREE.Object3D()
const col = new THREE.Color()

export default function City() {
  // ---------------- instanced: buildings ----------------
  const buildings = useMemo(() => {
    const m = new THREE.InstancedMesh(
      new THREE.BoxGeometry(1, 1, 1),
      new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.92, metalness: 0.05 }),
      WORLD.buildings.length,
    )
    WORLD.buildings.forEach((b, i) => {
      dummy.position.set(b.x, b.h / 2, b.z)
      dummy.rotation.set(0, 0, 0)
      dummy.scale.set(b.w, b.h, b.d)
      dummy.updateMatrix()
      m.setMatrixAt(i, dummy.matrix)
      const t = b.tone
      col.setRGB(0.045 + t * 0.035, 0.055 + t * 0.035, 0.085 + t * 0.045)
      m.setColorAt(i, col)
    })
    m.instanceMatrix.needsUpdate = true
    if (m.instanceColor) m.instanceColor.needsUpdate = true
    return m
  }, [])

  // ---------------- instanced: lit windows (the living 1%) ----------------
  const windowMat = useMemo(() => new THREE.MeshBasicMaterial({ color: '#ffffff' }), [])
  const windows = useMemo(() => {
    const m = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.85, 1.25), windowMat, WORLD.litWindows.length)
    WORLD.litWindows.forEach((w, i) => {
      dummy.position.set(w.x, w.y, w.z)
      dummy.rotation.set(0, w.rotY, 0)
      dummy.scale.set(1, 1, 1)
      dummy.updateMatrix()
      m.setMatrixAt(i, dummy.matrix)
      col.set(w.warm ? '#ffb46b' : '#cfe8ff')
      m.setColorAt(i, col)
    })
    m.instanceMatrix.needsUpdate = true
    if (m.instanceColor) m.instanceColor.needsUpdate = true
    return m
  }, [windowMat])

  // ---------------- instanced: street lamps ----------------
  const poles = useMemo(() => {
    const m = new THREE.InstancedMesh(
      new THREE.CylinderGeometry(0.07, 0.1, 4.6, 6),
      new THREE.MeshStandardMaterial({ color: '#181c24', roughness: 0.8, metalness: 0.4 }),
      WORLD.lamps.length,
    )
    WORLD.lamps.forEach((l, i) => {
      dummy.position.set(l.x, 2.3, l.z)
      dummy.rotation.set(0, 0, 0)
      dummy.scale.set(1, 1, 1)
      dummy.updateMatrix()
      m.setMatrixAt(i, dummy.matrix)
    })
    m.instanceMatrix.needsUpdate = true
    return m
  }, [])

  const lampHeadMat = useMemo(() => new THREE.MeshBasicMaterial({ color: '#ff9d45' }), [])
  const heads = useMemo(() => {
    const m = new THREE.InstancedMesh(new THREE.BoxGeometry(0.55, 0.18, 0.55), lampHeadMat, WORLD.lamps.length)
    rebuildHeads(m)
    return m
  }, [lampHeadMat])

  function rebuildHeads(m: THREE.InstancedMesh) {
    WORLD.lamps.forEach((l, i) => {
      dummy.position.set(l.x, 4.62, l.z)
      dummy.rotation.set(0, 0, 0)
      dummy.scale.setScalar(RT.lampGroupsLit[l.group] ? 1 : 0.0001)
      dummy.updateMatrix()
      m.setMatrixAt(i, dummy.matrix)
    })
    m.instanceMatrix.needsUpdate = true
  }
  const lastLitKey = useRef('')

  // ---------------- instanced: cars ----------------
  const carBodyMat = useMemo(
    () => new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.5, metalness: 0.6 }),
    [],
  )
  const carTopMat = useMemo(
    () => new THREE.MeshStandardMaterial({ color: '#0d1016', roughness: 0.35, metalness: 0.4 }),
    [],
  )
  const carBodies = useMemo(() => {
    const m = new THREE.InstancedMesh(new THREE.BoxGeometry(2.0, 0.85, 4.3), carBodyMat, WORLD.cars.length)
    const palette = ['#11141b', '#0e1116', '#151923', '#0c0e13']
    WORLD.cars.forEach((c, i) => {
      dummy.position.set(c.x, 0.55, c.z)
      dummy.rotation.set(0, c.rot === 1 ? Math.PI / 2 : 0, 0)
      dummy.scale.set(1, 1, 1)
      dummy.updateMatrix()
      m.setMatrixAt(i, dummy.matrix)
      col.set(palette[i % palette.length])
      m.setColorAt(i, col)
    })
    m.instanceMatrix.needsUpdate = true
    if (m.instanceColor) m.instanceColor.needsUpdate = true
    return m
  }, [carBodyMat])
  const carTops = useMemo(() => {
    const m = new THREE.InstancedMesh(new THREE.BoxGeometry(1.7, 0.62, 2.1), carTopMat, WORLD.cars.length)
    WORLD.cars.forEach((c, i) => {
      const ox = c.rot === 1 ? -0.35 : 0
      const oz = c.rot === 0 ? -0.35 : 0
      dummy.position.set(c.x + ox, 1.18, c.z + oz)
      dummy.rotation.set(0, c.rot === 1 ? Math.PI / 2 : 0, 0)
      dummy.scale.set(1, 1, 1)
      dummy.updateMatrix()
      m.setMatrixAt(i, dummy.matrix)
    })
    m.instanceMatrix.needsUpdate = true
    return m
  }, [carTopMat])

  // ---------------- instanced: road decals ----------------
  const dashMat = useMemo(() => new THREE.MeshStandardMaterial({ color: '#2c313c', roughness: 1 }), [])
  const dashes = useMemo(() => {
    const m = new THREE.InstancedMesh(new THREE.BoxGeometry(0.35, 0.03, 2.4), dashMat, WORLD.dashes.length)
    WORLD.dashes.forEach((d, i) => {
      dummy.position.set(d.x, 0.035, d.z)
      dummy.rotation.set(0, d.rot === 1 ? Math.PI / 2 : 0, 0)
      dummy.scale.set(1, 1, 1)
      dummy.updateMatrix()
      m.setMatrixAt(i, dummy.matrix)
    })
    m.instanceMatrix.needsUpdate = true
    return m
  }, [dashMat])
  const walkMat = useMemo(() => new THREE.MeshStandardMaterial({ color: '#343b47', roughness: 1 }), [])
  const crosswalks = useMemo(() => {
    const m = new THREE.InstancedMesh(new THREE.BoxGeometry(0.5, 0.04, 2.2), walkMat, WORLD.crosswalks.length)
    WORLD.crosswalks.forEach((d, i) => {
      dummy.position.set(d.x, 0.04, d.z)
      dummy.rotation.set(0, d.rot === 1 ? Math.PI / 2 : 0, 0)
      dummy.scale.set(1, 1, 1)
      dummy.updateMatrix()
      m.setMatrixAt(i, dummy.matrix)
    })
    m.instanceMatrix.needsUpdate = true
    return m
  }, [walkMat])

  // ---------------- dynamic light refs + materials ----------------
  const lampA = useRef<THREE.PointLight>(null!)
  const lampB = useRef<THREE.PointLight>(null!)
  const flood = useRef<THREE.SpotLight>(null!)
  const floodTarget = useMemo(() => new THREE.Object3D(), [])
  const genLedMat = useMemo(() => new THREE.MeshBasicMaterial({ color: '#ff4d4d' }), [])
  const phoneSignMat = useMemo(() => new THREE.MeshBasicMaterial({ color: '#1d2742' }), [])
  const keypadMat = useMemo(() => new THREE.MeshBasicMaterial({ color: '#8a2a2a' }), [])

  const floodTargetRef = useRef(false)
  useFrame(({ camera }) => {
    if (!floodTargetRef.current && flood.current) {
      flood.current.target = floodTarget
      floodTargetRef.current = true
    }
    const t = performance.now() / 1000

    // ghost flicker on windows + lamp hardware
    windowMat.color.setScalar(1 + RT.windowFlash * 2.2)
    lampHeadMat.color.setRGB(1, 0.62, 0.27).multiplyScalar(0.8 + 0.12 * Math.sin(t * 13.7) + RT.windowFlash * 2.5)

    // rebuild head visibility only when a group toggles
    const key = RT.lampGroupsLit.map((b) => (b ? 1 : 0)).join('')
    if (key !== lastLitKey.current) {
      lastLitKey.current = key
      rebuildHeads(heads)
    }

    // two shared point lights follow the nearest lit lamps
    let b1: (typeof WORLD.lamps)[number] | null = null
    let b2: (typeof WORLD.lamps)[number] | null = null
    let d1 = 1e9
    let d2 = 1e9
    for (const l of WORLD.lamps) {
      if (!RT.lampGroupsLit[l.group]) continue
      const d = (l.x - camera.position.x) ** 2 + (l.z - camera.position.z) ** 2
      if (d < d1) {
        d2 = d1
        b2 = b1
        d1 = d
        b1 = l
      } else if (d < d2) {
        d2 = d
        b2 = l
      }
    }
    placeLamp(lampA.current, b1, t, 0)
    placeLamp(lampB.current, b2, t, 1.7)

    // generator
    if (flood.current) flood.current.intensity = RT.generatorOn ? 130 + Math.sin(t * 30) * 10 : 0
    genLedMat.color.set(RT.generatorOn ? '#4dff88' : Math.sin(t * 3) > 0 ? '#ff4d4d' : '#431010')
    phoneSignMat.color.set(RT.phoneRinging ? (Math.sin(t * 9) > 0 ? '#9db4ff' : '#20294a') : '#1d2742')
    keypadMat.color.set(RT.codeRevealed ? '#4dff88' : '#8a2a2a')
  })

  function placeLamp(light: THREE.PointLight | null, lamp: (typeof WORLD.lamps)[number] | null, t: number, phase: number) {
    if (!light) return
    if (!lamp) {
      light.intensity = 0
      return
    }
    light.position.set(lamp.x, 4.45, lamp.z)
    let intensity = 26 + 3 * Math.sin(t * 11 + phase)
    if (Math.random() < 0.015) intensity *= 0.35 // sodium lamp hiccups
    light.intensity = intensity
  }

  const g = WORLD.generator
  const ph = WORLD.phone
  const rd = WORLD.radio
  const k1 = WORLD.kioskLocked
  const k2 = WORLD.kioskOpen

  return (
    <group>
      {/* ground */}
      <mesh rotation-x={-Math.PI / 2}>
        <planeGeometry args={[140, 140]} />
        <meshStandardMaterial color="#0b0d12" roughness={1} />
      </mesh>

      {/* roads */}
      <mesh rotation-x={-Math.PI / 2} position={[0, 0.02, 0]}>
        <planeGeometry args={[9, 106]} />
        <meshStandardMaterial color="#12151b" roughness={0.95} />
      </mesh>
      <mesh rotation-x={-Math.PI / 2} position={[0, 0.02, 0]}>
        <planeGeometry args={[106, 9]} />
        <meshStandardMaterial color="#12151b" roughness={0.95} />
      </mesh>
      {[-44, 44].map((x) => (
        <mesh key={`rx${x}`} rotation-x={-Math.PI / 2} position={[x, 0.02, 0]}>
          <planeGeometry args={[9, 106]} />
          <meshStandardMaterial color="#12151b" roughness={0.95} />
        </mesh>
      ))}
      {[-44, 44].map((z) => (
        <mesh key={`rz${z}`} rotation-x={-Math.PI / 2} position={[0, 0.02, z]}>
          <planeGeometry args={[106, 9]} />
          <meshStandardMaterial color="#12151b" roughness={0.95} />
        </mesh>
      ))}

      {/* sidewalks */}
      {[-5.8, 5.8].map((x) => (
        <mesh key={`sx${x}`} position={[x, 0.06, 0]}>
          <boxGeometry args={[2.6, 0.12, 106]} />
          <meshStandardMaterial color="#171b22" roughness={1} />
        </mesh>
      ))}
      {[-5.8, 5.8].map((z) => (
        <mesh key={`sz${z}`} position={[0, 0.06, z]}>
          <boxGeometry args={[106, 0.12, 2.6]} />
          <meshStandardMaterial color="#171b22" roughness={1} />
        </mesh>
      ))}
      {[-49.8, 49.8].map((x) => (
        <mesh key={`rxs${x}`} position={[x, 0.06, 0]}>
          <boxGeometry args={[2.6, 0.12, 106]} />
          <meshStandardMaterial color="#171b22" roughness={1} />
        </mesh>
      ))}
      {[-49.8, 49.8].map((z) => (
        <mesh key={`rzs${z}`} position={[0, 0.06, z]}>
          <boxGeometry args={[106, 0.12, 2.6]} />
          <meshStandardMaterial color="#171b22" roughness={1} />
        </mesh>
      ))}

      {/* perimeter fence */}
      {[
        { p: [0, 1.2, 52.6] as const, s: [106.5, 2.4, 0.6] as const },
        { p: [0, 1.2, -52.6] as const, s: [106.5, 2.4, 0.6] as const },
        { p: [52.6, 1.2, 0] as const, s: [0.6, 2.4, 106.5] as const },
        { p: [-52.6, 1.2, 0] as const, s: [0.6, 2.4, 106.5] as const },
      ].map((f, i) => (
        <mesh key={`f${i}`} position={f.p}>
          <boxGeometry args={f.s} />
          <meshStandardMaterial color="#101318" roughness={0.9} metalness={0.2} />
        </mesh>
      ))}

      <primitive object={buildings} />
      <primitive object={windows} />
      <primitive object={poles} />
      <primitive object={heads} />
      <primitive object={carBodies} />
      <primitive object={carTops} />
      <primitive object={dashes} />
      <primitive object={crosswalks} />

      {/* dynamic lamp lights */}
      <pointLight ref={lampA} color="#ff9d45" intensity={0} distance={13} decay={2} />
      <pointLight ref={lampB} color="#ff9d45" intensity={0} distance={13} decay={2} />

      {/* phone booth */}
      <group position={[ph.x, 0, ph.z]}>
        <mesh position={[0, 0.05, 0]}>
          <boxGeometry args={[1.7, 0.1, 1.4]} />
          <meshStandardMaterial color="#12151b" roughness={0.9} />
        </mesh>
        <mesh position={[-0.75, 1.25, 0]}>
          <boxGeometry args={[0.1, 2.3, 1.4]} />
          <meshStandardMaterial color="#1a1e26" roughness={0.7} metalness={0.3} />
        </mesh>
        {[-0.66, 0.66].map((z) => (
          <mesh key={z} position={[0, 1.25, z]}>
            <boxGeometry args={[1.5, 2.3, 0.08]} />
            <meshStandardMaterial color="#1a1e26" roughness={0.7} metalness={0.3} />
          </mesh>
        ))}
        <mesh position={[0, 2.5, 0]}>
          <boxGeometry args={[1.7, 0.15, 1.5]} />
          <meshStandardMaterial color="#1a1e26" roughness={0.7} metalness={0.3} />
        </mesh>
        <mesh position={[0, 2.85, 0]}>
          <boxGeometry args={[1.3, 0.3, 0.18]} />
          <primitive object={phoneSignMat} attach="material" />
        </mesh>
        <mesh position={[-0.55, 1.35, 0]}>
          <boxGeometry args={[0.28, 0.55, 0.18]} />
          <meshStandardMaterial color="#0e1116" roughness={0.5} metalness={0.4} />
        </mesh>
      </group>

      {/* radio crate */}
      <group position={[rd.x, 0, rd.z]}>
        <mesh position={[0, 0.45, 0]}>
          <boxGeometry args={[1.25, 0.9, 0.8]} />
          <meshStandardMaterial color="#232830" roughness={0.8} metalness={0.2} />
        </mesh>
        <mesh position={[0, 0.6, -0.42]} rotation={[0, Math.PI, 0]}>
          <planeGeometry args={[0.34, 0.2]} />
          <meshBasicMaterial color="#2a5a34" />
        </mesh>
      </group>

      {/* kiosks */}
      {[
        { p: k1, face: -1 },
        { p: k2, face: 1 },
      ].map((k, i) => (
        <group key={`k${i}`} position={[k.p.x, 0, k.p.z]}>
          <mesh position={[0, 1.15, 0]}>
            <boxGeometry args={[2.3, 2.3, 2.3]} />
            <meshStandardMaterial color="#161b22" roughness={0.85} metalness={0.15} />
          </mesh>
          <mesh position={[0, 2.38, 0]}>
            <boxGeometry args={[2.5, 0.12, 2.5]} />
            <meshStandardMaterial color="#10141a" roughness={0.9} />
          </mesh>
          <mesh position={[k.face * 1.17, 1.05, 0]} rotation={[0, (k.face * Math.PI) / 2, 0]}>
            <planeGeometry args={[1.6, 1.7]} />
            <meshStandardMaterial color="#10141a" roughness={0.95} />
          </mesh>
          {i === 0 && (
            <mesh position={[k.face * 1.18, 1.55, 0.5]} rotation={[0, (k.face * Math.PI) / 2, 0]}>
              <planeGeometry args={[0.14, 0.2]} />
              <primitive object={keypadMat} attach="material" />
            </mesh>
          )}
        </group>
      ))}

      {/* generator cage */}
      <group position={[g.x, 0, g.z]}>
        <mesh position={[0, 0.09, 0]}>
          <boxGeometry args={[3.6, 0.18, 3.6]} />
          <meshStandardMaterial color="#14171d" roughness={1} />
        </mesh>
        <mesh position={[0, 0.85, 0]}>
          <boxGeometry args={[1.9, 1.05, 1.15]} />
          <meshStandardMaterial color="#1c2028" roughness={0.5} metalness={0.55} />
        </mesh>
        <mesh position={[0.9, 0.55, 0.85]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.32, 0.32, 1.0, 10]} />
          <meshStandardMaterial color="#22262e" roughness={0.6} metalness={0.4} />
        </mesh>
        <mesh position={[-0.8, 1.6, 0.35]} rotation={[0, 0, 0.15]}>
          <cylinderGeometry args={[0.07, 0.07, 1.3, 8]} />
          <meshStandardMaterial color="#262b33" roughness={0.7} metalness={0.5} />
        </mesh>
        <mesh position={[0.6, 1.55, 0.4]}>
          <sphereGeometry args={[0.06, 8, 8]} />
          <primitive object={genLedMat} attach="material" />
        </mesh>
        {/* floodlight pole */}
        <mesh position={[1.5, 2.6, 1.5]}>
          <cylinderGeometry args={[0.06, 0.09, 5.2, 8]} />
          <meshStandardMaterial color="#1a1d24" roughness={0.7} metalness={0.4} />
        </mesh>
        <mesh position={[1.5, 5.25, 1.5]} rotation={[0.6, 0, 0]}>
          <boxGeometry args={[0.5, 0.16, 0.3]} />
          <meshStandardMaterial color="#22262e" roughness={0.6} metalness={0.5} />
        </mesh>
        {/* chain-link hint */}
        <mesh position={[0, 1.1, 1.85]}>
          <planeGeometry args={[3.6, 2]} />
          <meshStandardMaterial color="#3a4150" roughness={0.6} metalness={0.4} transparent opacity={0.16} side={THREE.DoubleSide} />
        </mesh>
        <mesh position={[1.85, 1.1, 0]} rotation={[0, Math.PI / 2, 0]}>
          <planeGeometry args={[3.6, 2]} />
          <meshStandardMaterial color="#3a4150" roughness={0.6} metalness={0.4} transparent opacity={0.16} side={THREE.DoubleSide} />
        </mesh>
        <spotLight
          ref={flood}
          position={[1.5, 5.3, 1.5]}
          angle={0.95}
          penumbra={0.45}
          distance={16}
          decay={1.8}
          intensity={0}
          color="#cfe8ff"
        />
      </group>
      <primitive object={floodTarget} position={[g.x, 0, g.z]} />
    </group>
  )
}
