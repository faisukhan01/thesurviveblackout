import * as THREE from 'three'
import { useEffect, useMemo, useRef } from 'react'
import { useGLTF } from '@react-three/drei'
import { CITY, type PropDef, type ShopDef } from '../systems/worldgen'
import { registerScene, NightMatSync, SIGNS } from './nightmats'
import { RT } from '../state/runtime'
import { useFrame } from '@react-three/fiber'

/* ================= canvas textures ================= */

function noiseFill(ctx: CanvasRenderingContext2D, n: number, alpha: number) {
  for (let i = 0; i < n; i++) {
    const v = Math.floor(Math.random() * 40 + 20)
    ctx.fillStyle = `rgba(${v},${v + 2},${v + 8},${alpha * Math.random()})`
    ctx.fillRect(Math.random() * 256, Math.random() * 256, 2, 2)
  }
}

function makeAsphalt(): THREE.CanvasTexture {
  const c = document.createElement('canvas')
  c.width = 256
  c.height = 256
  const ctx = c.getContext('2d')!
  ctx.fillStyle = '#2c3038'
  ctx.fillRect(0, 0, 256, 256)
  noiseFill(ctx, 1400, 0.5)
  ctx.strokeStyle = 'rgba(10,11,15,0.55)'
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

function makePavement(): THREE.CanvasTexture {
  const c = document.createElement('canvas')
  c.width = 256
  c.height = 256
  const ctx = c.getContext('2d')!
  ctx.fillStyle = '#6f7580'
  ctx.fillRect(0, 0, 256, 256)
  noiseFill(ctx, 900, 0.35)
  ctx.strokeStyle = 'rgba(14,16,20,0.7)'
  ctx.lineWidth = 2
  for (let i = 0; i <= 4; i++) {
    ctx.beginPath(); ctx.moveTo(0, i * 64); ctx.lineTo(256, i * 64); ctx.stroke()
    ctx.beginPath(); ctx.moveTo(i * 64, 0); ctx.lineTo(i * 64, 256); ctx.stroke()
  }
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  t.wrapS = t.wrapT = THREE.RepeatWrapping
  return t
}

/* ================= instancing helper ================= */
const UP = new THREE.Vector3(0, 1, 0)
const _m = new THREE.Matrix4()
const _q = new THREE.Quaternion()
const _one = new THREE.Vector3(1, 1, 1)
const _v = new THREE.Vector3()

function InstancedModel({ url, items }: { url: string; items: PropDef[] }) {
  const scene = useGLTF(url).scene
  const refs = useRef<THREE.InstancedMesh[]>([])
  const parts = useMemo(() => {
    const cloned = scene.clone(true)
    registerScene(cloned)
    const arr: { geo: THREE.BufferGeometry; mat: THREE.Material }[] = []
    cloned.updateMatrixWorld(true)
    cloned.traverse((o) => {
      const mesh = o as THREE.Mesh
      if (mesh.isMesh) arr.push({ geo: mesh.geometry, mat: mesh.material as THREE.Material })
    })
    return arr
  }, [scene])

  useEffect(() => {
    refs.current.forEach((im) => {
      items.forEach((it, i) => {
        _q.setFromAxisAngle(UP, it.rotY)
        _v.set(it.x, 0, it.z)
        _m.compose(_v, _q, _one)
        im.setMatrixAt(i, _m)
      })
      im.instanceMatrix.needsUpdate = true
    })
  }, [items, parts])

  return (
    <group>
      {parts.map((p, pi) => (
        <instancedMesh
          key={pi}
          ref={(el) => { if (el) refs.current[pi] = el }}
          args={[p.geo, p.mat, items.length]}
          frustumCulled={false}
          castShadow
        />
      ))}
    </group>
  )
}

/* ================= buildings ================= */

function Buildings() {
  const defs = useMemo(() => {
    const byModel: Record<string, typeof CITY.buildings> = {}
    for (const b of CITY.buildings) {
      ;(byModel[b.model] ??= []).push(b)
    }
    return byModel
  }, [])
  return (
    <group>
      {Object.entries(defs).map(([model, list]) => (
        <BuildingModelInstances key={model} model={model} list={list} />
      ))}
    </group>
  )
}

function BuildingModelInstances({ model, list }: { model: string; list: typeof CITY.buildings }) {
  const scene = useGLTF(`/models/city/${model}.glb`).scene
  useEffect(() => registerScene(scene), [scene])
  return (
    <group>
      {list.map((b, i) => (
        <primitive key={i} object={scene.clone(true)} position={[b.x, 0, b.z]} castShadow receiveShadow />
      ))}
    </group>
  )
}

/* ================= shop stalls ================= */

function makeSignTexture(name: string, color: string): THREE.CanvasTexture {
  const c = document.createElement('canvas')
  c.width = 512
  c.height = 128
  const ctx = c.getContext('2d')!
  ctx.fillStyle = color
  ctx.fillRect(0, 0, 512, 128)
  ctx.fillStyle = 'rgba(0,0,0,0.25)'
  ctx.fillRect(0, 0, 512, 10)
  ctx.fillRect(0, 118, 512, 10)
  ctx.strokeStyle = 'rgba(255,255,255,0.5)'
  ctx.lineWidth = 4
  ctx.strokeRect(6, 6, 500, 116)
  ctx.fillStyle = '#ffffff'
  ctx.font = 'bold 44px Rajdhani, Arial, sans-serif'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(name, 256, 66, 480)
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  return t
}

const FACING_YAW = [0, Math.PI / 2, Math.PI, -Math.PI / 2]

function Stall({ s }: { s: ShopDef }) {
  const yaw = FACING_YAW[s.facing]
  const signMat = useMemo(() => {
    const tex = makeSignTexture(s.name, s.color)
    return new THREE.MeshStandardMaterial({
      map: tex,
      emissiveMap: tex,
      emissive: new THREE.Color('#ffffff'),
      emissiveIntensity: 0.4,
      roughness: 0.5,
    })
  }, [s])
  useEffect(() => { SIGNS.push(signMat); return () => { const i = SIGNS.indexOf(signMat); if (i >= 0) SIGNS.splice(i, 1) } }, [signMat])

  return (
    <group position={[s.x, 0, s.z]} rotation-y={yaw}>
      {/* back panel */}
      <mesh position={[0, 1.3, -0.85]} castShadow receiveShadow>
        <boxGeometry args={[2.7, 2.6, 0.16]} />
        <meshStandardMaterial color="#20242c" roughness={0.8} />
      </mesh>
      {/* roof */}
      <mesh position={[0, 2.68, 0]} castShadow>
        <boxGeometry args={[2.9, 0.12, 2.0]} />
        <meshStandardMaterial color="#181c22" roughness={0.7} />
      </mesh>
      {/* side posts */}
      <mesh position={[-1.32, 1.3, 0.75]}>
        <boxGeometry args={[0.1, 2.6, 0.1]} />
        <meshStandardMaterial color="#2a2f38" metalness={0.4} roughness={0.5} />
      </mesh>
      <mesh position={[1.32, 1.3, 0.75]}>
        <boxGeometry args={[0.1, 2.6, 0.1]} />
        <meshStandardMaterial color="#2a2f38" metalness={0.4} roughness={0.5} />
      </mesh>
      {/* counter */}
      <mesh position={[0, 0.5, -0.25]} castShadow receiveShadow>
        <boxGeometry args={[2.4, 1.0, 0.5]} />
        <meshStandardMaterial color={s.color} roughness={0.6} />
      </mesh>
      {/* counter top */}
      <mesh position={[0, 1.02, -0.25]}>
        <boxGeometry args={[2.5, 0.06, 0.6]} />
        <meshStandardMaterial color="#0e1116" roughness={0.4} metalness={0.3} />
      </mesh>
      {/* awning */}
      <mesh position={[0, 2.95, 0.5]} rotation-x={0.16} castShadow>
        <boxGeometry args={[3.0, 0.08, 1.1]} />
        <meshStandardMaterial color={s.color} roughness={0.7} />
      </mesh>
      {/* register glow strip */}
      <mesh position={[0, 2.1, -0.76]}>
        <boxGeometry args={[2.3, 0.28, 0.05]} />
        <meshStandardMaterial name="storefront" color="#ffe9c0" emissive="#ffc978" emissiveIntensity={1.2} />
      </mesh>
      {/* sign */}
      <mesh position={[0, 3.32, 0.28]} material={signMat}>
        <planeGeometry args={[2.7, 0.68]} />
      </mesh>
      <mesh position={[0, 3.32, 0.28]} rotation-y={Math.PI} material={signMat}>
        <planeGeometry args={[2.7, 0.68]} />
      </mesh>
    </group>
  )
}

/* ================= ground / roads ================= */

/** Warm sodium light pools pooling under each street lamp at night. */
function LampPools() {
  const ref = useRef<THREE.InstancedMesh>(null!)
  const count = CITY.lamps.length
  const geo = useMemo(() => {
    const g = new THREE.CircleGeometry(3.4, 22)
    g.rotateX(-Math.PI / 2)
    return g
  }, [])
  const mat = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        color: '#e0904e',
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        fog: false,
      }),
    [],
  )
  const offsets = useMemo(
    () => CITY.lamps.map((_, i) => [(i % 4) * 0.42 - 0.63, ((i + 2) % 3) * 0.4 - 0.4] as const),
    [],
  )
  useFrame(() => {
    mat.opacity = 0.19 * RT.nightBlend
  })
  useEffect(() => {
    const m = new THREE.Matrix4()
    CITY.lamps.forEach((l, i) => {
      m.makeTranslation(l.x + offsets[i][0], 0.09, l.z + offsets[i][1])
      ref.current.setMatrixAt(i, m)
    })
    ref.current.instanceMatrix.needsUpdate = true
  }, [offsets])
  return <instancedMesh ref={ref} args={[geo, mat, count]} frustumCulled={false} />
}

/** Distant city skyline impostors — silhouetted towers with lit windows. */
function SkylineRing() {
  const tex = useMemo(() => {
    const c = document.createElement('canvas')
    c.width = 1024
    c.height = 256
    const ctx = c.getContext('2d')!
    ctx.fillStyle = '#0b1020'
    ctx.fillRect(0, 0, 1024, 256)
    let x = 0
    while (x < 1024) {
      const w = 40 + Math.random() * 70
      const h = 70 + Math.random() * 150
      ctx.fillStyle = '#101626'
      ctx.fillRect(x, 256 - h, w, h)
      // lit windows
      for (let wy = 256 - h + 8; wy < 246; wy += 10) {
        for (let wx = x + 6; wx < x + w - 6; wx += 9) {
          if (Math.random() < 0.28) {
            const warm = Math.random() < 0.75
            ctx.fillStyle = warm ? 'rgba(255,190,110,0.9)' : 'rgba(150,200,255,0.8)'
            ctx.fillRect(wx, wy, 4, 5)
          }
        }
      }
      x += w + 4 + Math.random() * 16
    }
    const t = new THREE.CanvasTexture(c)
    t.colorSpace = THREE.SRGBColorSpace
    return t
  }, [])
  const items = useMemo(
    () => Array.from({ length: 12 }, (_, i) => {
      const a = (i / 12) * Math.PI * 2
      return { x: Math.sin(a) * 172, z: Math.cos(a) * 172, rotY: a + Math.PI }
    }),
    [],
  )
  return (
    <group>
      {items.map((it, i) => (
        <mesh key={i} position={[it.x, 17, it.z]} rotation-y={it.rotY} renderOrder={-6}>
          <planeGeometry args={[110, 40]} />
          <meshBasicMaterial map={tex} transparent opacity={0.92} fog={false} depthWrite={false} toneMapped={false} />
        </mesh>
      ))}
    </group>
  )
}

function Ground() {
  const asphalt = useMemo(makeAsphalt, [])
  const pavement = useMemo(makePavement, [])
  const grass = useMemo(() => {
    const c = document.createElement('canvas')
    c.width = 256; c.height = 256
    const ctx = c.getContext('2d')!
    ctx.fillStyle = '#3f5629'
    ctx.fillRect(0, 0, 256, 256)
    for (let i = 0; i < 2200; i++) {
      const g = Math.floor(Math.random() * 40 + 18)
      ctx.fillStyle = `rgba(${Math.floor(g * 0.55)},${g},${Math.floor(g * 0.45)},0.5)`
      ctx.fillRect(Math.random() * 256, Math.random() * 256, 2, 3)
    }
    const t = new THREE.CanvasTexture(c)
    t.colorSpace = THREE.SRGBColorSpace
    t.wrapS = t.wrapT = THREE.RepeatWrapping
    return t
  }, [])

  const dashes = useMemo(() => {
    const out: { x: number; z: number; rot: 0 | 1 }[] = []
    for (const r of CITY.roadCoords) {
      for (let v = -80; v <= 80; v += 8) {
        if (CITY.roadCoords.some((q) => Math.abs(v - q) < 9)) continue
        out.push({ x: r, z: v, rot: 0 })
        out.push({ x: v, z: r, rot: 1 })
      }
    }
    return out
  }, [])

  const stripes = useMemo(() => {
    const out: { x: number; z: number; rot: 0 | 1 }[] = []
    for (const rx of CITY.roadCoords) {
      for (const rz of CITY.roadCoords) {
        for (const s of [-1, 1]) {
          // across vertical road (walking along x): stripes repeat along x at z = rz + s*7.2
          for (let k = -4; k <= 4; k++) out.push({ x: rx + k * 1.1, z: rz + s * 7.2, rot: 0 })
          for (let k = -4; k <= 4; k++) out.push({ x: rx + s * 7.2, z: rz + k * 1.1, rot: 1 })
        }
      }
    }
    return out
  }, [])

  const manholes = useMemo(() => {
    const out: { x: number; z: number }[] = []
    for (const r of CITY.roadCoords) {
      for (let v = -66; v <= 66; v += 24) {
        out.push({ x: r + 1.9, z: v + 5 }, { x: v + 9, z: r - 1.9 })
      }
    }
    return out
  }, [])
  const patches = useMemo(() => {
    const out: { x: number; z: number; w: number; h: number; rot: number }[] = []
    for (const r of CITY.roadCoords) {
      for (let v = -60; v <= 60; v += 30) {
        out.push({ x: r, z: v + 11, w: 2.6, h: 4.4, rot: 0.12 })
        out.push({ x: v - 7, z: r, w: 4.2, h: 2.4, rot: 1.61 })
      }
    }
    return out
  }, [])

  useEffect(() => {
    pavement.repeat.set(8, 8)
    grass.repeat.set(6, 6)
  }, [pavement, grass])

  const dashRefs = useRef<THREE.InstancedMesh>(null!)
  const stripeRefs = useRef<THREE.InstancedMesh>(null!)
  useEffect(() => {
    const setM = (im: THREE.InstancedMesh, list: { x: number; z: number; rot: 0 | 1 }[]) => {
      list.forEach((d, i) => {
        _q.setFromAxisAngle(UP, d.rot ? Math.PI / 2 : 0)
        _v.set(d.x, 0.05, d.z)
        _m.compose(_v, _q, _one)
        im.setMatrixAt(i, _m)
      })
      im.instanceMatrix.needsUpdate = true
    }
    if (dashRefs.current) setM(dashRefs.current, dashes)
    if (stripeRefs.current) setM(stripeRefs.current, stripes)
  }, [dashes, stripes])

  const isPark = (c: { x: number; z: number }) => c.x === -44 && c.z === -44
  const isPlaza = (c: { x: number; z: number }) => c.x === 0 && c.z === 0

  return (
    <group>
      {/* base world */}
      <mesh position={[0, -0.02, 0]} rotation-x={-Math.PI / 2} receiveShadow>
        <planeGeometry args={[400, 400]} />
        <meshStandardMaterial color="#101216" roughness={1} />
      </mesh>
      {/* road strips */}
      {CITY.roadCoords.map((r) => (
        <mesh key={`rv${r}`} position={[r, 0.01, 0]} rotation-x={-Math.PI / 2} receiveShadow>
          <planeGeometry args={[CITY.roadHalf * 2, CITY.bound * 2]} />
          <meshStandardMaterial map={asphalt} roughness={0.55} metalness={0.22} />
        </mesh>
      ))}
      {CITY.roadCoords.map((r) => (
        <mesh key={`rh${r}`} position={[0, 0.015, r]} rotation-x={-Math.PI / 2} receiveShadow>
          <planeGeometry args={[CITY.bound * 2, CITY.roadHalf * 2]} />
          <meshStandardMaterial map={asphalt} roughness={0.95} />
        </mesh>
      ))}
      {/* block slabs */}
      {CITY.blockCenters.map((c, i) => (
        <mesh key={i} position={[c.x, 0.08, c.z]} receiveShadow>
          <boxGeometry args={[32.4, 0.16, 32.4]} />
          <meshStandardMaterial
            map={isPark(c) ? grass : pavement}
            color={isPlaza(c) ? '#c8c2b4' : '#ffffff'}
            roughness={0.9}
          />
        </mesh>
      ))}
      {/* lane dashes */}
      <instancedMesh ref={dashRefs} args={[undefined, undefined, dashes.length]} frustumCulled={false}>
        <boxGeometry args={[0.3, 0.02, 2.6]} />
        <meshStandardMaterial color="#c8b24a" roughness={0.8} />
      </instancedMesh>
      {/* crosswalk stripes */}
      <instancedMesh ref={stripeRefs} args={[undefined, undefined, stripes.length]} frustumCulled={false}>
        <boxGeometry args={[0.55, 0.02, 3.0]} />
        <meshStandardMaterial color="#c9cdd4" roughness={0.8} />
      </instancedMesh>
      {/* curbs around every block */}
      {CITY.blockCenters.map((c, i) => (
        <group key={`cb${i}`}>
          <mesh position={[c.x, 0.17, c.z - 16.2]} receiveShadow>
            <boxGeometry args={[32.7, 0.24, 0.36]} />
            <meshStandardMaterial color="#9aa0a8" roughness={0.85} />
          </mesh>
          <mesh position={[c.x, 0.17, c.z + 16.2]} receiveShadow>
            <boxGeometry args={[32.7, 0.24, 0.36]} />
            <meshStandardMaterial color="#9aa0a8" roughness={0.85} />
          </mesh>
          <mesh position={[c.x - 16.2, 0.17, c.z]} receiveShadow>
            <boxGeometry args={[0.36, 0.24, 32.7]} />
            <meshStandardMaterial color="#9aa0a8" roughness={0.85} />
          </mesh>
          <mesh position={[c.x + 16.2, 0.17, c.z]} receiveShadow>
            <boxGeometry args={[0.36, 0.24, 32.7]} />
            <meshStandardMaterial color="#9aa0a8" roughness={0.85} />
          </mesh>
        </group>
      ))}
      {/* manholes */}
      {manholes.map((mh, i) => (
        <mesh key={`mh${i}`} position={[mh.x, 0.055, mh.z]} rotation-x={-Math.PI / 2}>
          <circleGeometry args={[0.55, 16]} />
          <meshStandardMaterial color="#111318" roughness={0.9} metalness={0.4} />
        </mesh>
      ))}
      {/* patch repairs */}
      {patches.map((p, i) => (
        <mesh key={`pt${i}`} position={[p.x, 0.045, p.z]} rotation-x={-Math.PI / 2} rotation-z={p.rot}>
          <planeGeometry args={[p.w, p.h]} />
          <meshStandardMaterial color="#181b20" roughness={1} />
        </mesh>
      ))}
      <LampPools />
      <SkylineRing />
      {/* perimeter walls */}
      {[[0, CITY.bound, 0], [0, -CITY.bound, 0], [CITY.bound, 0, 1], [-CITY.bound, 0, 1]].map(([x, z, rot], i) => (
        <mesh key={i} position={[x, 1.3, z]} rotation-y={rot ? Math.PI / 2 : 0} castShadow>
          <boxGeometry args={[CITY.bound * 2 + 4, 2.6, 1.4]} />
          <meshStandardMaterial color="#3a3d42" roughness={0.9} />
        </mesh>
      ))}
    </group>
  )
}

/* ================= City ================= */

export default function City() {
  return (
    <group>
      <Ground />
      <Buildings />
      {/* plaza fountain */}
      <Fountain />
      <InstancedModel url="/models/props/lamp.glb" items={CITY.lamps} />
      <InstancedModel url="/models/props/trafficlight.glb" items={CITY.tlights} />
      <InstancedModel url="/models/props/tree.glb" items={CITY.trees} />
      <InstancedModel url="/models/props/bench.glb" items={CITY.benches} />
      <InstancedModel url="/models/props/hydrant.glb" items={CITY.hydrants} />
      <InstancedModel url="/models/props/bin.glb" items={CITY.bins} />
      <InstancedModel url="/models/props/busstop.glb" items={CITY.busstops} />
      <InstancedModel url="/models/props/kiosk.glb" items={CITY.kiosks} />
      <InstancedModel url="/models/props/dumpster.glb" items={CITY.dumpsters} />
      <InstancedModel url="/models/props/cone.glb" items={CITY.cones} />
      <InstancedModel url="/models/props/mailbox.glb" items={CITY.mailboxes} />
      <InstancedModel url="/models/props/upole.glb" items={CITY.upoles} />
      <InstancedModel url="/models/props/barrier.glb" items={CITY.barriers} />
      <InstancedModel url="/models/props/palm.glb" items={CITY.palms} />
      <InstancedModel url="/models/props/neon0.glb" items={CITY.neons0} />
      <InstancedModel url="/models/props/neon1.glb" items={CITY.neons1} />
      <InstancedModel url="/models/props/neon2.glb" items={CITY.neons2} />
      {CITY.shops.map((s) => (
        <Stall key={s.id} s={s} />
      ))}
      <NightMatSync />
    </group>
  )
}

function Fountain() {
  const scene = useGLTF('/models/props/fountain.glb').scene
  useEffect(() => registerScene(scene), [scene])
  return <primitive object={scene.clone(true)} position={[0, 0, 0]} castShadow receiveShadow />
}
