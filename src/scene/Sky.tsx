import * as THREE from 'three'
import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { RT } from '../state/runtime'

const vertexShader = /* glsl */ `
varying vec3 vPos;
void main() {
  vPos = position;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`

const fragmentShader = /* glsl */ `
varying vec3 vPos;
uniform vec3 uTop;
uniform vec3 uMid;
uniform vec3 uHorizon;
uniform vec3 uGlow;
void main() {
  vec3 dir = normalize(vPos);
  float h = clamp(dir.y, -0.1, 1.0);
  vec3 c = mix(uHorizon, uMid, smoothstep(0.0, 0.32, h));
  c = mix(c, uTop, smoothstep(0.28, 0.85, h));
  float glow = exp(-abs(dir.y) * 9.0) * 0.55;
  c = mix(c, uGlow, glow);
  gl_FragColor = vec4(c, 1.0);
}
`

function makeGlowTexture(core: string, edge: string): THREE.Texture {
  const c = document.createElement('canvas')
  c.width = 128
  c.height = 128
  const ctx = c.getContext('2d')!
  const g = ctx.createRadialGradient(64, 64, 8, 64, 64, 64)
  g.addColorStop(0, core)
  g.addColorStop(0.25, edge)
  g.addColorStop(0.6, 'rgba(200,210,255,0.25)')
  g.addColorStop(1, 'rgba(150,170,230,0)')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, 128, 128)
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  return t
}

const NIGHT = { top: '#05070f', mid: '#0d1630', horizon: '#1c2540', glow: '#33241a' }
const DAY = { top: '#2f6ec9', mid: '#6ba6e6', horizon: '#a8c8ea', glow: '#e8d9b8' }
const EVE = { top: '#31418f', mid: '#9a6bb0', horizon: '#ff9e63', glow: '#ffc27d' }

/** Sky dome + stars + sun & moon, blended by RT.nightBlend (0 = day, 1 = night). */
export default function Sky() {
  const group = useRef<THREE.Group>(null!)
  const R = 220

  const skyMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader,
        fragmentShader,
        side: THREE.BackSide,
        depthWrite: false,
        uniforms: {
          uTop: { value: new THREE.Color(NIGHT.top) },
          uMid: { value: new THREE.Color(NIGHT.mid) },
          uHorizon: { value: new THREE.Color(NIGHT.horizon) },
          uGlow: { value: new THREE.Color(NIGHT.glow) },
        },
      }),
    [],
  )

  const stars = useMemo(() => {
    const n = 420
    const pos = new Float32Array(n * 3)
    for (let i = 0; i < n; i++) {
      const u = Math.random() * Math.PI * 2
      const v = Math.acos(Math.random() * 0.92)
      const r = R - 6
      pos[i * 3] = r * Math.sin(v) * Math.cos(u)
      pos[i * 3 + 1] = r * Math.cos(v) + 6
      pos[i * 3 + 2] = r * Math.sin(v) * Math.sin(u)
    }
    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3))
    const mat = new THREE.PointsMaterial({
      color: '#cdd8f0',
      size: 1.6,
      sizeAttenuation: false,
      transparent: true,
      opacity: 0.85,
      fog: false,
    })
    const p = new THREE.Points(geo, mat)
    p.frustumCulled = false
    return p
  }, [])

  const moonTex = useMemo(() => makeGlowTexture('rgba(235,240,255,1)', 'rgba(210,222,255,0.85)'), [])
  const sunTex = useMemo(() => makeGlowTexture('rgba(255,244,214,1)', 'rgba(255,214,140,0.9)'), [])

  const cTop = useMemo(() => new THREE.Color(), [])
  const cMid = useMemo(() => new THREE.Color(), [])
  const cHor = useMemo(() => new THREE.Color(), [])
  const cGlow = useMemo(() => new THREE.Color(), [])
  const nTop = useMemo(() => new THREE.Color(NIGHT.top), [])
  const nMid = useMemo(() => new THREE.Color(NIGHT.mid), [])
  const nHor = useMemo(() => new THREE.Color(NIGHT.horizon), [])
  const nGlow = useMemo(() => new THREE.Color(NIGHT.glow), [])
  const eTop = useMemo(() => new THREE.Color(EVE.top), [])
  const eMid = useMemo(() => new THREE.Color(EVE.mid), [])
  const eHor = useMemo(() => new THREE.Color(EVE.horizon), [])
  const eGlow = useMemo(() => new THREE.Color(EVE.glow), [])
  const t1 = useMemo(() => new THREE.Color(), [])

  useFrame(({ camera }) => {
    const b = RT.nightBlend
    // two-stage: day -> evening (b 0..0.52) -> night (b 0.52..1)
    const tE = Math.min(1, b / 0.52)
    const tN = Math.max(0, (b - 0.52) / 0.48)
    cTop.set(DAY.top).lerp(eTop, tE)
    cMid.set(DAY.mid).lerp(eMid, tE)
    cHor.set(DAY.horizon).lerp(eHor, tE)
    cGlow.set(DAY.glow).lerp(eGlow, tE)
    cTop.lerp(nTop, tN)
    cMid.lerp(nMid, tN)
    cHor.lerp(nHor, tN)
    cGlow.lerp(nGlow, tN)
    t1.set(DAY.glow)
    ;(skyMat.uniforms.uTop.value as THREE.Color).copy(cTop)
    ;(skyMat.uniforms.uMid.value as THREE.Color).copy(cMid)
    ;(skyMat.uniforms.uHorizon.value as THREE.Color).copy(cHor)
    ;(skyMat.uniforms.uGlow.value as THREE.Color).copy(cGlow)
    stars.material.opacity = 0.85 * Math.max(0, (b - 0.4) / 0.6)
    if (group.current) group.current.position.set(camera.position.x, 0, camera.position.z)
  })

  return (
    <group ref={group}>
      <mesh material={skyMat} frustumCulled={false} renderOrder={-10}>
        <sphereGeometry args={[R, 24, 16]} />
      </mesh>
      <primitive object={stars} />
      {/* moon (night) */}
      <sprite position={[70, 105, -95]} scale={[26, 26, 1]}>
        <spriteMaterial map={moonTex} transparent depthWrite={false} fog={false} />
      </sprite>
      <mesh position={[70, 105, -94.2]} renderOrder={-9}>
        <circleGeometry args={[6.5, 24]} />
        <meshBasicMaterial color="#eef1ff" fog={false} transparent opacity={0.95} />
      </mesh>
      {/* sun (day) */}
      <sprite position={[-90, 95, -60]} scale={[55, 55, 1]}>
        <spriteMaterial map={sunTex} transparent depthWrite={false} fog={false} opacity={0.9} />
      </sprite>
    </group>
  )
}
