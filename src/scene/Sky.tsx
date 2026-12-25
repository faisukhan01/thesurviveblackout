import * as THREE from 'three'
import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'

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
  // faint amber city-glow band right at the horizon
  float glow = exp(-abs(dir.y) * 9.0) * 0.55;
  c = mix(c, uGlow, glow);
  gl_FragColor = vec4(c, 1.0);
}
`

function makeGlowTexture(): THREE.Texture {
  const c = document.createElement('canvas')
  c.width = 128
  c.height = 128
  const ctx = c.getContext('2d')!
  const g = ctx.createRadialGradient(64, 64, 8, 64, 64, 64)
  g.addColorStop(0, 'rgba(235,240,255,1)')
  g.addColorStop(0.25, 'rgba(210,222,255,0.85)')
  g.addColorStop(0.6, 'rgba(150,170,230,0.25)')
  g.addColorStop(1, 'rgba(120,140,210,0)')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, 128, 128)
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  return t
}

/** Night sky: gradient dome + stars + a soft moon. Follows the camera on XZ. */
export default function Sky() {
  const group = useRef<THREE.Group>(null!)
  const R = 170

  const skyMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader,
        fragmentShader,
        side: THREE.BackSide,
        depthWrite: false,
        uniforms: {
          uTop: { value: new THREE.Color('#05070f') },
          uMid: { value: new THREE.Color('#0d1630') },
          uHorizon: { value: new THREE.Color('#1c2540') },
          uGlow: { value: new THREE.Color('#33241a') },
        },
      }),
    [],
  )

  const stars = useMemo(() => {
    const n = 420
    const pos = new Float32Array(n * 3)
    for (let i = 0; i < n; i++) {
      // random directions biased to the upper hemisphere
      const u = Math.random() * Math.PI * 2
      const v = Math.acos(Math.random() * 0.92) // 0..~1.6 rad from zenith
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

  const glowTex = useMemo(() => makeGlowTexture(), [])

  useFrame(({ camera }) => {
    if (group.current) group.current.position.set(camera.position.x, 0, camera.position.z)
  })

  return (
    <group ref={group}>
      <mesh material={skyMat} frustumCulled={false} renderOrder={-10}>
        <sphereGeometry args={[R, 24, 16]} />
      </mesh>
      <primitive object={stars} />
      {/* moon: soft sprite + brighter core */}
      <sprite position={[70, 105, -95]} scale={[26, 26, 1]}>
        <spriteMaterial map={glowTex} transparent depthWrite={false} fog={false} opacity={0.95} />
      </sprite>
      <mesh position={[70, 105, -94.2]} renderOrder={-9}>
        <circleGeometry args={[6.5, 24]} />
        <meshBasicMaterial color="#eef1ff" fog={false} />
      </mesh>
    </group>
  )
}
