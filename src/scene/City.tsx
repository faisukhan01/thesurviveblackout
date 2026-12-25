import * as THREE from 'three'
import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { WORLD } from '../systems/worldgen'
import { RT } from '../state/runtime'

const dummy = new THREE.Object3D()
const col = new THREE.Color()

/* ---------------- procedural canvas textures ---------------- */

function makeFacade(rows: number, cols: number, litRatio: number): { map: THREE.CanvasTexture; em: THREE.CanvasTexture } {
  const W = 256
  const H = 512
  const cnv = document.createElement('canvas')
  cnv.width = W
  cnv.height = H
  const ctx = cnv.getContext('2d')!
  const ecnv = document.createElement('canvas')
  ecnv.width = W
  ecnv.height = H
  const ectx = ecnv.getContext('2d')!

  // dark concrete base
  const base = 20 + Math.floor(Math.random() * 9)
  ctx.fillStyle = `rgb(${base},${base + 3},${base + 10})`
  ctx.fillRect(0, 0, W, H)
  for (let i = 0; i < 600; i++) {
    ctx.fillStyle = `rgba(255,255,255,${Math.random() * 0.035})`
    ctx.fillRect(Math.random() * W, Math.random() * H, 2, 2)
  }
  ectx.fillStyle = '#000'
  ectx.fillRect(0, 0, W, H)

  // window grid
  const mx = 16
  const my = 12
  const cw = (W - mx * 2) / cols
  const ch = (H - my * 2) / rows
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const x = mx + c * cw + cw * 0.18
      const y = my + r * ch + ch * 0.2
      const w = cw * 0.64
      const h = ch * 0.55
      if (Math.random() < litRatio) {
        const warm = Math.random() < 0.72
        const top = warm ? '255,206,142' : '206,224,255'
        const bot = warm ? '166,110,54' : '118,146,196'
        const g = ctx.createLinearGradient(x, y, x, y + h)
        g.addColorStop(0, `rgba(${top},0.95)`)
        g.addColorStop(1, `rgba(${bot},0.85)`)
        ctx.fillStyle = g
        ctx.fillRect(x, y, w, h)
        ectx.fillStyle = warm
          ? `rgba(255,192,115,${0.7 + Math.random() * 0.3})`
          : `rgba(196,214,255,${0.55 + Math.random() * 0.3})`
        ectx.fillRect(x, y, w, h)
      } else {
        ctx.fillStyle = '#0b0f18'
        ctx.fillRect(x, y, w, h)
        ctx.fillStyle = 'rgba(130,160,210,0.13)'
        ctx.fillRect(x, y, w, h * 0.32)
      }
    }
  }
  const map = new THREE.CanvasTexture(cnv)
  map.colorSpace = THREE.SRGBColorSpace
  const em = new THREE.CanvasTexture(ecnv)
  em.colorSpace = THREE.SRGBColorSpace
  return { map, em }
}

function makeAsphalt(): THREE.CanvasTexture {
  const c = document.createElement('canvas')
  c.width = 256
  c.height = 256
  const ctx = c.getContext('2d')!
  ctx.fillStyle = '#14161c'
  ctx.fillRect(0, 0, 256, 256)
  for (let i = 0; i < 1400; i++) {
    const v = 18 + Math.random() * 26
    ctx.fillStyle = `rgba(${v},${v + 2},${v + 8},${0.35 + Math.random() * 0.3})`
    ctx.fillRect(Math.random() * 256, Math.random() * 256, 2, 2)
  }
  // a few faint cracks
  ctx.strokeStyle = 'rgba(8,9,13,0.5)'
  for (let i = 0; i < 6; i++) {
    ctx.beginPath()
    let x = Math.random() * 256
    let y = Math.random() * 256
    ctx.moveTo(x, y)
    for (let k = 0; k < 4; k++) {
      x += (Math.random() - 0.5) * 60
      y += (Math.random() - 0.5) * 60
      ctx.lineTo(x, y)
    }
    ctx.stroke()
  }
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  t.wrapS = t.wrapT = THREE.RepeatWrapping
  return t
}

function makeSidewalk(): THREE.CanvasTexture {
  const c = document.createElement('canvas')
  c.width = 256
  c.height = 256
  const ctx = c.getContext('2d')!
  ctx.fillStyle = '#20242c'
  ctx.fillRect(0, 0, 256, 256)
  ctx.strokeStyle = 'rgba(12,14,20,0.65)'
  ctx.lineWidth = 2
  for (let i = 0; i <= 4; i++) {
    ctx.beginPath(); ctx.moveTo(0, i * 64); ctx.lineTo(256, i * 64); ctx.stroke()
    ctx.beginPath(); ctx.moveTo(i * 64, 0); ctx.lineTo(i * 64, 256); ctx.stroke()
  }
  for (let i = 0; i < 800; i++) {
    ctx.fillStyle = `rgba(255,255,255,${Math.random() * 0.045})`
    ctx.fillRect(Math.random() * 256, Math.random() * 256, 2, 2)
  }
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  t.wrapS = t.wrapT = THREE.RepeatWrapping
  return t
}

function makeGrass(): THREE.CanvasTexture {
  const c = document.createElement('canvas')
  c.width = 256
  c.height = 256
  const ctx = c.getContext('2d')!
  ctx.fillStyle = '#15230f'
  ctx.fillRect(0, 0, 256, 256)
  for (let i = 0; i < 2400; i++) {
    const g = 30 + Math.random() * 40
    ctx.fillStyle = `rgba(${g * 0.55},${g},${g * 0.4},${0.3 + Math.random() * 0.4})`
    ctx.fillRect(Math.random() * 256, Math.random() * 256, 2, 3)
  }
  for (let i = 0; i < 10; i++) {
    ctx.fillStyle = `rgba(8,16,6,${0.25 + Math.random() * 0.2})`
    ctx.beginPath()
    ctx.ellipse(Math.random() * 256, Math.random() * 256, 20 + Math.random() * 40, 14 + Math.random() * 30, 0, 0, Math.PI * 2)
    ctx.fill()
  }
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  t.wrapS = t.wrapT = THREE.RepeatWrapping
  return t
}

/* ---------------- component ---------------- */

export default function City() {
  // ---------- buildings: facade-textured instanced buckets ----------
  const bucketDefs = [
    { minH: 18, rows: 10, cols: 4 },
    { minH: 14, rows: 8, cols: 4 },
    { minH: 0, rows: 6, cols: 4 },
  ]
  const buildingMeshes = useMemo(() => {
    const roofMat = new THREE.MeshStandardMaterial({ color: '#10141c', roughness: 1 })
    const sideMat = new THREE.MeshStandardMaterial({ color: '#20242c', roughness: 0.9 })
    const geo = new THREE.BoxGeometry(1, 1, 1)
    const out: THREE.InstancedMesh[] = []
    bucketDefs.forEach((def, bi) => {
      for (let variant = 0; variant < 2; variant++) {
        const list = WORLD.buildings.filter((b) => {
          const idx = WORLD.buildings.indexOf(b)
          const bucket = b.h >= 18 ? 0 : b.h >= 14 ? 1 : 2
          return bucket === bi && idx % 2 === variant
        })
        if (list.length === 0) continue
        const facade = makeFacade(def.rows, def.cols, 0.24 + Math.random() * 0.14)
        const fMat = new THREE.MeshStandardMaterial({
          map: facade.map,
          emissiveMap: facade.em,
          emissive: '#ffffff',
          emissiveIntensity: 1,
          roughness: 0.85,
        })
        const mats = [fMat, fMat, roofMat, sideMat, fMat, fMat]
        const m = new THREE.InstancedMesh(geo, mats, list.length)
        list.forEach((b, i) => {
          dummy.position.set(b.x, b.h / 2, b.z)
          dummy.rotation.set(0, 0, 0)
          dummy.scale.set(b.w, b.h, b.d)
          dummy.updateMatrix()
          m.setMatrixAt(i, dummy.matrix)
        })
        m.instanceMatrix.needsUpdate = true
        out.push(m)
      }
    })
    return out
  }, [])

  const facadeMats = useMemo(
    () =>
      buildingMeshes.flatMap((m) => {
        const mats = Array.isArray(m.material) ? (m.material as THREE.MeshStandardMaterial[]) : [m.material as THREE.MeshStandardMaterial]
        return mats.filter((x) => x.emissiveMap)
      }),
    [buildingMeshes],
  )

  // ---------- ground / roads / sidewalks ----------
  const groundTex = useMemo(() => {
    const t = makeAsphalt()
    t.repeat.set(26, 26)
    return t
  }, [])
  const roadTex = useMemo(() => {
    const t = makeAsphalt()
    t.repeat.set(1, 22)
    return t
  }, [])
  const walkTex = useMemo(() => {
    const t = makeSidewalk()
    t.repeat.set(1.2, 26)
    return t
  }, [])
  const grassTex = useMemo(() => {
    const t = makeGrass()
    t.repeat.set(5, 5)
    return t
  }, [])
  const roadMat = useMemo(() => new THREE.MeshStandardMaterial({ map: roadTex, roughness: 0.95 }), [roadTex])
  const walkMat = useMemo(() => new THREE.MeshStandardMaterial({ map: walkTex, roughness: 1 }), [walkTex])

  // ---------- lamps ----------
  const bulbMat = useMemo(() => new THREE.MeshBasicMaterial({ color: '#ffd9a0' }), [])
  const coneMat = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        color: '#c99a5e',
        transparent: true,
        opacity: 0.012,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
        fog: false,
      }),
    [],
  )
  const coneGeo = useMemo(() => {
    const g = new THREE.ConeGeometry(1.9, 5.4, 16, 1, true)
    g.translate(0, -2.7, 0)
    return g
  }, [])
  const poles = useMemo(() => {
    const m = new THREE.InstancedMesh(
      new THREE.CylinderGeometry(0.07, 0.1, 4.7, 6),
      new THREE.MeshStandardMaterial({ color: '#23262e', roughness: 0.7, metalness: 0.5 }),
      WORLD.lamps.length,
    )
    WORLD.lamps.forEach((l, i) => {
      dummy.position.set(l.x, 2.35, l.z)
      dummy.rotation.set(0, 0, 0)
      dummy.scale.set(1, 1, 1)
      dummy.updateMatrix()
      m.setMatrixAt(i, dummy.matrix)
    })
    m.instanceMatrix.needsUpdate = true
    return m
  }, [])
  const heads = useMemo(
    () => new THREE.InstancedMesh(new THREE.BoxGeometry(0.62, 0.16, 0.62), bulbMat, WORLD.lamps.length),
    [bulbMat],
  )
  const bulbs = useMemo(
    () => new THREE.InstancedMesh(new THREE.SphereGeometry(0.13, 10, 8), bulbMat, WORLD.lamps.length),
    [bulbMat],
  )
  const shafts = useMemo(() => new THREE.InstancedMesh(coneGeo, coneMat, WORLD.lamps.length), [coneGeo, coneMat])

  function rebuildLampVisibility() {
    WORLD.lamps.forEach((l, i) => {
      const lit = RT.lampGroupsLit[l.group]
      dummy.rotation.set(0, 0, 0)
      dummy.position.set(l.x, 4.72, l.z)
      dummy.scale.setScalar(lit ? 1 : 0.0001)
      dummy.updateMatrix()
      heads.setMatrixAt(i, dummy.matrix)
      dummy.position.set(l.x, 4.62, l.z)
      dummy.updateMatrix()
      bulbs.setMatrixAt(i, dummy.matrix)
      dummy.position.set(l.x, 4.6, l.z)
      dummy.updateMatrix()
      shafts.setMatrixAt(i, dummy.matrix)
    })
    heads.instanceMatrix.needsUpdate = true
    bulbs.instanceMatrix.needsUpdate = true
    shafts.instanceMatrix.needsUpdate = true
  }
  useMemo(() => rebuildLampVisibility(), [])
  const lastLitKey = useRef('')

  // ---------- cars ----------
  const carBodyMat = useMemo(
    () => new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.35, metalness: 0.7 }),
    [],
  )
  const carTopMat = useMemo(
    () => new THREE.MeshStandardMaterial({ color: '#0d1118', roughness: 0.25, metalness: 0.5 }),
    [],
  )
  const axleMat = useMemo(() => new THREE.MeshStandardMaterial({ color: '#050608', roughness: 0.9 }), [])
  const carBodies = useMemo(() => {
    const m = new THREE.InstancedMesh(new THREE.BoxGeometry(2.0, 0.8, 4.3), carBodyMat, WORLD.cars.length)
    const palette = ['#1e2530', '#2a323e', '#3a2626', '#243226', '#262632']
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
    const m = new THREE.InstancedMesh(new THREE.BoxGeometry(1.7, 0.6, 2.1), carTopMat, WORLD.cars.length)
    WORLD.cars.forEach((c, i) => {
      const ox = c.rot === 1 ? -0.35 : 0
      const oz = c.rot === 0 ? -0.35 : 0
      dummy.position.set(c.x + ox, 1.15, c.z + oz)
      dummy.rotation.set(0, c.rot === 1 ? Math.PI / 2 : 0, 0)
      dummy.scale.set(1, 1, 1)
      dummy.updateMatrix()
      m.setMatrixAt(i, dummy.matrix)
    })
    m.instanceMatrix.needsUpdate = true
    return m
  }, [carTopMat])
  const axles = useMemo(() => {
    const m = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.32, 0.32, 2.05, 10), axleMat, WORLD.cars.length * 2)
    WORLD.cars.forEach((c, i) => {
      for (let k = 0; k < 2; k++) {
        const o = k === 0 ? 1.35 : -1.35
        if (c.rot === 0) dummy.position.set(c.x, 0.32, c.z + o)
        else dummy.position.set(c.x + o, 0.32, c.z)
        dummy.rotation.set(0, 0, Math.PI / 2)
        dummy.scale.set(1, 1, 1)
        dummy.updateMatrix()
        m.setMatrixAt(i * 2 + k, dummy.matrix)
      }
    })
    m.instanceMatrix.needsUpdate = true
    return m
  }, [axleMat])

  // ---------- road decals ----------
  const dashMat = useMemo(() => new THREE.MeshStandardMaterial({ color: '#3c4250', roughness: 1 }), [])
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
  const crossMat = useMemo(() => new THREE.MeshStandardMaterial({ color: '#454d5c', roughness: 1 }), [])
  const crosswalks = useMemo(() => {
    const m = new THREE.InstancedMesh(new THREE.BoxGeometry(0.5, 0.04, 2.2), crossMat, WORLD.crosswalks.length)
    WORLD.crosswalks.forEach((d, i) => {
      dummy.position.set(d.x, 0.04, d.z)
      dummy.rotation.set(0, d.rot === 1 ? Math.PI / 2 : 0, 0)
      dummy.scale.set(1, 1, 1)
      dummy.updateMatrix()
      m.setMatrixAt(i, dummy.matrix)
    })
    m.instanceMatrix.needsUpdate = true
    return m
  }, [crossMat])

  // ---------- park ----------
  const P = WORLD.park
  const trunkMat = useMemo(() => new THREE.MeshStandardMaterial({ color: '#2b2118', roughness: 1 }), [])
  const foliageMat = useMemo(() => new THREE.MeshStandardMaterial({ color: '#17290e', roughness: 1 }), [])
  const trunks = useMemo(() => {
    const m = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.16, 0.24, 1.7, 7), trunkMat, WORLD.trees.length)
    WORLD.trees.forEach((t, i) => {
      dummy.position.set(t.x, 0.85, t.z)
      dummy.rotation.set(0, 0, 0)
      dummy.scale.set(1, 1, 1)
      dummy.updateMatrix()
      m.setMatrixAt(i, dummy.matrix)
    })
    m.instanceMatrix.needsUpdate = true
    return m
  }, [trunkMat])
  const foliage = useMemo(() => {
    const m = new THREE.InstancedMesh(new THREE.SphereGeometry(1.2, 8, 6), foliageMat, WORLD.trees.length * 2)
    WORLD.trees.forEach((t, i) => {
      dummy.position.set(t.x, 2.2, t.z)
      dummy.rotation.set(0, 0, 0)
      dummy.scale.set(1, 1.15, 1)
      dummy.updateMatrix()
      m.setMatrixAt(i * 2, dummy.matrix)
      dummy.position.set(t.x, 3.1, t.z)
      dummy.scale.set(0.7, 0.8, 0.7)
      dummy.updateMatrix()
      m.setMatrixAt(i * 2 + 1, dummy.matrix)
    })
    m.instanceMatrix.needsUpdate = true
    return m
  }, [foliageMat])
  const benchMat = useMemo(() => new THREE.MeshStandardMaterial({ color: '#3d3020', roughness: 0.9 }), [])
  const waterMat = useMemo(
    () => new THREE.MeshStandardMaterial({ color: '#1d3a52', roughness: 0.15, metalness: 0.4, emissive: '#0d2438', emissiveIntensity: 0.6 }),
    [],
  )

  // ---------- dynamic lights + prop materials ----------
  const lampA = useRef<THREE.PointLight>(null!)
  const lampB = useRef<THREE.PointLight>(null!)
  const flood = useRef<THREE.SpotLight>(null!)
  const floodTarget = useMemo(() => new THREE.Object3D(), [])
  const genLedMat = useMemo(() => new THREE.MeshBasicMaterial({ color: '#ff4d4d' }), [])
  const phoneSignMat = useMemo(() => new THREE.MeshBasicMaterial({ color: '#1d2742' }), [])
  const keypadMat = useMemo(() => new THREE.MeshBasicMaterial({ color: '#8a2a2a' }), [])
  const floodSet = useRef(false)

  useFrame(({ camera }) => {
    const t = performance.now() / 1000

    // ghost flicker: every lit window on the block twitches
    const boost = 1 + RT.windowFlash * 2.2
    for (const m of facadeMats) m.emissiveIntensity = boost
    bulbMat.color.setRGB(1, 0.82, 0.55).multiplyScalar(0.85 + 0.1 * Math.sin(t * 13.7) + RT.windowFlash * 2)

    const key = RT.lampGroupsLit.map((b) => (b ? 1 : 0)).join('')
    if (key !== lastLitKey.current) {
      lastLitKey.current = key
      rebuildLampVisibility()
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

    if (flood.current) {
      if (!floodSet.current) {
        flood.current.target = floodTarget
        floodSet.current = true
      }
      flood.current.intensity = RT.generatorOn ? 130 + Math.sin(t * 30) * 10 : 0
    }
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
    light.position.set(lamp.x, 4.5, lamp.z)
    let intensity = 34 + 4 * Math.sin(t * 11 + phase)
    if (Math.random() < 0.015) intensity *= 0.4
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
      <mesh rotation-x={-Math.PI / 2} position-y={0}>
        <planeGeometry args={[140, 140]} />
        <meshStandardMaterial map={groundTex} color="#8a8f9a" roughness={1} />
      </mesh>

      {/* roads */}
      <mesh rotation-x={-Math.PI / 2} position={[0, 0.02, 0]}>
        <planeGeometry args={[9, 106]} />
        <primitive object={roadMat} attach="material" />
      </mesh>
      <mesh rotation-x={-Math.PI / 2} position={[0, 0.02, 0]}>
        <planeGeometry args={[106, 9]} />
        <primitive object={roadMat} attach="material" />
      </mesh>
      {[-44, 44].map((x) => (
        <mesh key={`rx${x}`} rotation-x={-Math.PI / 2} position={[x, 0.02, 0]}>
          <planeGeometry args={[9, 106]} />
          <primitive object={roadMat} attach="material" />
        </mesh>
      ))}
      {[-44, 44].map((z) => (
        <mesh key={`rz${z}`} rotation-x={-Math.PI / 2} position={[0, 0.02, z]}>
          <planeGeometry args={[106, 9]} />
          <primitive object={roadMat} attach="material" />
        </mesh>
      ))}

      {/* sidewalks */}
      {[-5.8, 5.8].map((x) => (
        <mesh key={`sx${x}`} position={[x, 0.06, 0]}>
          <boxGeometry args={[2.6, 0.12, 106]} />
          <primitive object={walkMat} attach="material" />
        </mesh>
      ))}
      {[-5.8, 5.8].map((z) => (
        <mesh key={`sz${z}`} position={[0, 0.06, z]}>
          <boxGeometry args={[106, 0.12, 2.6]} />
          <primitive object={walkMat} attach="material" />
        </mesh>
      ))}
      {[-49.8, 49.8].map((x) => (
        <mesh key={`rxs${x}`} position={[x, 0.06, 0]}>
          <boxGeometry args={[2.6, 0.12, 106]} />
          <primitive object={walkMat} attach="material" />
        </mesh>
      ))}
      {[-49.8, 49.8].map((z) => (
        <mesh key={`rzs${z}`} position={[0, 0.06, z]}>
          <boxGeometry args={[106, 0.12, 2.6]} />
          <primitive object={walkMat} attach="material" />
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
          <meshStandardMaterial color="#171b23" roughness={0.85} metalness={0.25} />
        </mesh>
      ))}

      {buildingMeshes.map((m, i) => (
        <primitive key={`b${i}`} object={m} />
      ))}
      <primitive object={poles} />
      <primitive object={heads} />
      <primitive object={bulbs} />
      <primitive object={shafts} />
      <primitive object={carBodies} />
      <primitive object={carTops} />
      <primitive object={axles} />
      <primitive object={dashes} />
      <primitive object={crosswalks} />
      <primitive object={trunks} />
      <primitive object={foliage} />

      {/* dynamic lamp lights */}
      <pointLight ref={lampA} color="#ffca7a" intensity={0} distance={14} decay={2} />
      <pointLight ref={lampB} color="#ffca7a" intensity={0} distance={14} decay={2} />

      {/* ---------- park ---------- */}
      <mesh rotation-x={-Math.PI / 2} position={[P.x, 0.03, P.z]}>
        <planeGeometry args={[P.size, P.size]} />
        <meshStandardMaterial map={grassTex} roughness={1} />
      </mesh>
      {/* stone paths (cross) */}
      <mesh rotation-x={-Math.PI / 2} position={[P.x, 0.05, P.z]}>
        <planeGeometry args={[2.4, P.size]} />
        <meshStandardMaterial color="#2a2e36" roughness={0.95} />
      </mesh>
      <mesh rotation-x={-Math.PI / 2} position={[P.x, 0.05, P.z]}>
        <planeGeometry args={[P.size, 2.4]} />
        <meshStandardMaterial color="#2a2e36" roughness={0.95} />
      </mesh>
      {/* fountain */}
      <group position={[WORLD.fountain.x, 0, WORLD.fountain.z]}>
        <mesh position={[0, 0.25, 0]}>
          <cylinderGeometry args={[2.2, 2.35, 0.5, 18]} />
          <meshStandardMaterial color="#2c313b" roughness={0.9} />
        </mesh>
        <mesh position={[0, 0.52, 0]}>
          <cylinderGeometry args={[1.9, 1.9, 0.06, 18]} />
          <primitive object={waterMat} attach="material" />
        </mesh>
        <mesh position={[0, 0.75, 0]}>
          <cylinderGeometry args={[0.28, 0.36, 0.7, 10]} />
          <meshStandardMaterial color="#2c313b" roughness={0.85} />
        </mesh>
      </group>
      {WORLD.benches.map((b, i) => (
        <group key={`bn${i}`} position={[b.x, 0, b.z]} rotation={[0, b.rot === 1 ? Math.PI / 2 : 0, 0]}>
          <mesh position={[0, 0.45, 0]}>
            <boxGeometry args={[2.0, 0.1, 0.55]} />
            <primitive object={benchMat} attach="material" />
          </mesh>
          <mesh position={[0, 0.72, -0.24]} rotation={[0.22, 0, 0]}>
            <boxGeometry args={[2.0, 0.5, 0.08]} />
            <primitive object={benchMat} attach="material" />
          </mesh>
          {[-0.85, 0.85].map((x) => (
            <mesh key={x} position={[x, 0.22, 0]}>
              <boxGeometry args={[0.12, 0.44, 0.5]} />
              <meshStandardMaterial color="#1a1d24" roughness={0.8} metalness={0.4} />
            </mesh>
          ))}
        </group>
      ))}

      {/* ---------- phone booth ---------- */}
      <group position={[ph.x, 0, ph.z]}>
        <mesh position={[0, 0.05, 0]}>
          <boxGeometry args={[1.7, 0.1, 1.4]} />
          <meshStandardMaterial color="#12151b" roughness={0.9} />
        </mesh>
        <mesh position={[-0.75, 1.25, 0]}>
          <boxGeometry args={[0.1, 2.3, 1.4]} />
          <meshStandardMaterial color="#1d222c" roughness={0.7} metalness={0.3} />
        </mesh>
        {[-0.66, 0.66].map((z) => (
          <mesh key={z} position={[0, 1.25, z]}>
            <boxGeometry args={[1.5, 2.3, 0.08]} />
            <meshStandardMaterial color="#1d222c" roughness={0.7} metalness={0.3} />
          </mesh>
        ))}
        <mesh position={[0, 2.5, 0]}>
          <boxGeometry args={[1.7, 0.15, 1.5]} />
          <meshStandardMaterial color="#1d222c" roughness={0.7} metalness={0.3} />
        </mesh>
        <mesh position={[0, 2.85, 0]}>
          <boxGeometry args={[1.3, 0.3, 0.18]} />
          <primitive object={phoneSignMat} attach="material" />
        </mesh>
        <mesh position={[-0.55, 1.35, 0]}>
          <boxGeometry args={[0.28, 0.55, 0.18]} />
          <meshStandardMaterial color="#10141b" roughness={0.5} metalness={0.4} />
        </mesh>
      </group>

      {/* radio crate */}
      <group position={[rd.x, 0, rd.z]}>
        <mesh position={[0, 0.45, 0]}>
          <boxGeometry args={[1.25, 0.9, 0.8]} />
          <meshStandardMaterial color="#262c36" roughness={0.8} metalness={0.2} />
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
            <meshStandardMaterial color="#1a1f28" roughness={0.85} metalness={0.15} />
          </mesh>
          <mesh position={[0, 2.38, 0]}>
            <boxGeometry args={[2.5, 0.12, 2.5]} />
            <meshStandardMaterial color="#12161d" roughness={0.9} />
          </mesh>
          <mesh position={[k.face * 1.17, 1.05, 0]} rotation={[0, (k.face * Math.PI) / 2, 0]}>
            <planeGeometry args={[1.6, 1.7]} />
            <meshStandardMaterial color="#12161d" roughness={0.95} />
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
          <meshStandardMaterial color="#181c24" roughness={1} />
        </mesh>
        <mesh position={[0, 0.85, 0]}>
          <boxGeometry args={[1.9, 1.05, 1.15]} />
          <meshStandardMaterial color="#20242e" roughness={0.5} metalness={0.55} />
        </mesh>
        <mesh position={[0.9, 0.55, 0.85]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.32, 0.32, 1.0, 10]} />
          <meshStandardMaterial color="#262b35" roughness={0.6} metalness={0.4} />
        </mesh>
        <mesh position={[-0.8, 1.6, 0.35]} rotation={[0, 0, 0.15]}>
          <cylinderGeometry args={[0.07, 0.07, 1.3, 8]} />
          <meshStandardMaterial color="#2a2f39" roughness={0.7} metalness={0.5} />
        </mesh>
        <mesh position={[0.6, 1.55, 0.4]}>
          <sphereGeometry args={[0.06, 8, 8]} />
          <primitive object={genLedMat} attach="material" />
        </mesh>
        <mesh position={[1.5, 2.6, 1.5]}>
          <cylinderGeometry args={[0.06, 0.09, 5.2, 8]} />
          <meshStandardMaterial color="#1e222b" roughness={0.7} metalness={0.4} />
        </mesh>
        <mesh position={[1.5, 5.25, 1.5]} rotation={[0.6, 0, 0]}>
          <boxGeometry args={[0.5, 0.16, 0.3]} />
          <meshStandardMaterial color="#262b35" roughness={0.6} metalness={0.5} />
        </mesh>
        <mesh position={[0, 1.1, 1.85]}>
          <planeGeometry args={[3.6, 2]} />
          <meshStandardMaterial color="#465062" roughness={0.6} metalness={0.4} transparent opacity={0.16} side={THREE.DoubleSide} />
        </mesh>
        <mesh position={[1.85, 1.1, 0]} rotation={[0, Math.PI / 2, 0]}>
          <planeGeometry args={[3.6, 2]} />
          <meshStandardMaterial color="#465062" roughness={0.6} metalness={0.4} transparent opacity={0.16} side={THREE.DoubleSide} />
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
