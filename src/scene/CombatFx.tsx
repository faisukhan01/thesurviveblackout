import * as THREE from 'three'
import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { RT } from '../state/runtime'

const MAX_TRACERS = 44
const MAX_SPARKS = 60
const MAX_SMOKES = 24

/** Bullet tracers, impact sparks, muzzle flash, burn smoke — pooled buffers. */
export default function CombatFx() {

  const tracerGeo = useMemo(() => {
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(MAX_TRACERS * 6), 3))
    return g
  }, [])
  const tracerMat = useMemo(
    () => new THREE.LineBasicMaterial({ color: '#ffd9a0', transparent: true, opacity: 0.92, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }),
    [],
  )
  const tracerMat2 = useMemo(() => {
    const m = tracerMat.clone()
    m.color.set('#9fc4ff')
    m.opacity = 0.55
    return m
  }, [tracerMat])
  const tracerMat3 = useMemo(() => {
    const m = tracerMat.clone()
    m.color.set('#ff6a55')
    m.opacity = 0.7
    return m
  }, [tracerMat])
  const linesWarm = useMemo(() => new THREE.LineSegments(tracerGeo, tracerMat), [tracerGeo, tracerMat])
  const linesCold = useMemo(() => new THREE.LineSegments(tracerGeo, tracerMat2), [tracerGeo, tracerMat2])
  const linesGang = useMemo(() => new THREE.LineSegments(tracerGeo, tracerMat3), [tracerGeo, tracerMat3])

  const sparkGeo = useMemo(() => {
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(MAX_SPARKS * 3), 3))
    return g
  }, [])
  const sparkMat = useMemo(
    () => new THREE.PointsMaterial({ color: '#ffcf8a', size: 0.2, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }),
    [],
  )
  const sparkPts = useMemo(() => new THREE.Points(sparkGeo, sparkMat), [sparkGeo, sparkMat])

  const smokeTex = useMemo(() => {
    const c = document.createElement('canvas')
    c.width = c.height = 64
    const ctx = c.getContext('2d')!
    const g = ctx.createRadialGradient(32, 32, 4, 32, 32, 32)
    g.addColorStop(0, 'rgba(120,118,112,0.75)')
    g.addColorStop(0.6, 'rgba(80,78,74,0.4)')
    g.addColorStop(1, 'rgba(60,58,55,0)')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, 64, 64)
    return new THREE.CanvasTexture(c)
  }, [])
  const smokePool = useMemo(
    () =>
      Array.from({ length: MAX_SMOKES }, () => {
        const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: smokeTex, transparent: true, opacity: 0, depthWrite: false }))
        s.visible = false
        return s
      }),
    [smokeTex],
  )

  const muzzle = useRef<THREE.Sprite>(null!)
  const muzzleTex = useMemo(() => {
    const c = document.createElement('canvas')
    c.width = c.height = 64
    const ctx = c.getContext('2d')!
    const g = ctx.createRadialGradient(32, 32, 2, 32, 32, 32)
    g.addColorStop(0, 'rgba(255,240,200,1)')
    g.addColorStop(0.35, 'rgba(255,190,90,0.9)')
    g.addColorStop(1, 'rgba(255,140,40,0)')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, 64, 64)
    return new THREE.CanvasTexture(c)
  }, [])

  useFrame(() => {
    const pos = tracerGeo.getAttribute('position') as THREE.BufferAttribute
    let w = 0
    let c = 0
    let g = 0
    for (const t of RT.tracers) {
      if (t.hue === 0 && w < MAX_TRACERS) {
        pos.setXYZ(w * 2, t.x1, t.y1, t.z1)
        pos.setXYZ(w * 2 + 1, t.x2, t.y2, t.z2)
        w++
      } else if (t.hue === 1 && c < MAX_TRACERS) {
        pos.setXYZ((MAX_TRACERS - 1 - c) * 2, t.x1, t.y1, t.z1)
        pos.setXYZ((MAX_TRACERS - 1 - c) * 2 + 1, t.x2, t.y2, t.z2)
        c++
      } else if (t.hue === 2 && g < MAX_TRACERS) {
        pos.setXYZ((MAX_TRACERS - 1 - g) * 2, t.x1, t.y1, t.z1)
        pos.setXYZ((MAX_TRACERS - 1 - g) * 2 + 1, t.x2, t.y2, t.z2)
        g++
      }
    }
    for (let i = w * 2; i < MAX_TRACERS * 2; i++) pos.setXYZ(i, 0, -999, 0)
    pos.needsUpdate = true
    linesWarm.visible = w > 0
    linesCold.visible = c > 0
    linesGang.visible = g > 0
    linesWarm.geometry.setDrawRange(0, w * 2)
    linesCold.geometry.setDrawRange(0, c * 2)
    linesGang.geometry.setDrawRange(0, g * 2)

    const sp = sparkGeo.getAttribute('position') as THREE.BufferAttribute
    let m = 0
    for (const s of RT.sparks) {
      if (m >= MAX_SPARKS) break
      sp.setXYZ(m, s.x, s.y, s.z)
      m++
    }
    for (let i = m; i < MAX_SPARKS; i++) sp.setXYZ(i, 0, -999, 0)
    sp.needsUpdate = true

    let si = 0
    for (const s of RT.smokes) {
      if (si >= MAX_SMOKES) break
      const sprite = smokePool[si]
      sprite.visible = true
      sprite.position.set(s.x, s.y + (1 - s.life / s.max) * 1.2, s.z)
      const t = 1 - s.life / s.max
      const scale = (0.8 + t * 2.2) * (1 + s.big)
      sprite.scale.set(scale, scale, 1)
      sprite.material.opacity = Math.max(0, 0.55 * (s.life / s.max))
      si++
    }
    for (let i = si; i < MAX_SMOKES; i++) smokePool[i].visible = false

    if (muzzle.current) {
      const on = RT.muzzleT > 0 && !RT.driving
      muzzle.current.visible = on
      if (on) {
        const fx = -Math.sin(RT.charYaw)
        const fz = -Math.cos(RT.charYaw)
        muzzle.current.position.set(RT.px + fx * 0.75, 1.35, RT.pz + fz * 0.75)
        muzzle.current.material.rotation = Math.random() * Math.PI
        const sc = 0.5 + Math.random() * 0.25
        muzzle.current.scale.set(sc, sc, 1)
      }
    }
  })

  return (
    <group>
      <primitive object={linesWarm} />
      <primitive object={linesCold} />
      <primitive object={linesGang} />
      <primitive object={sparkPts} />
      {smokePool.map((s, i) => (
        <primitive key={i} object={s} />
      ))}
      <sprite ref={muzzle} visible={false}>
        <spriteMaterial map={muzzleTex} transparent depthWrite={false} fog={false} blending={THREE.AdditiveBlending} />
      </sprite>
    </group>
  )
}
