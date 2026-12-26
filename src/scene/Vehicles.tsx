import * as THREE from 'three'
import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { useGLTF } from '@react-three/drei'
import { RT } from '../state/runtime'
import { CITY } from '../systems/worldgen'
import { registerScene } from './nightmats'

const CAR_URLS = ['/models/cars/sedan.glb', '/models/cars/suv.glb', '/models/cars/taxi.glb']
const POLICE_URL = '/models/cars/police.glb'
const TRAFFIC_MAX = 14

const UP = new THREE.Vector3(0, 1, 0)
const _q = new THREE.Quaternion()
const _v = new THREE.Vector3()
const _s = new THREE.Vector3(1, 1, 1)
const _s0 = new THREE.Vector3(0, 0, 0)
const _cm = new THREE.Matrix4()
const _fm = new THREE.Matrix4()

interface Part { geo: THREE.BufferGeometry; mat: THREE.Material; m: THREE.Matrix4 }

function extractParts(scene: THREE.Object3D): Part[] {
  scene.updateMatrixWorld(true)
  const arr: Part[] = []
  scene.traverse((o) => {
    const mesh = o as THREE.Mesh
    if (mesh.isMesh) {
      arr.push({ geo: mesh.geometry, mat: mesh.material as THREE.Material, m: mesh.matrixWorld.clone() })
    }
  })
  return arr
}

interface CarSlot { x: number; z: number; yaw: number }

function writeCarMatrices(refList: THREE.InstancedMesh[], parts: Part[], cars: CarSlot[], cap: number) {
  if (refList.length === 0 || parts.length === 0) return
  for (let i = 0; i < cap; i++) {
    const car = cars[i]
    if (!car) {
      _cm.compose(_v.set(0, -60, 0), _q.identity(), _s0)
    } else {
      _q.setFromAxisAngle(UP, car.yaw)
      _cm.compose(_v.set(car.x, 0, car.z), _q, _s)
    }
    refList.forEach((im, pi) => {
      const p = parts[pi]
      if (!p) return
      _fm.multiplyMatrices(_cm, p.m)
      im.setMatrixAt(i, _fm)
    })
  }
  refList.forEach((im) => { im.instanceMatrix.needsUpdate = true })
}

/** Instanced copies of one car model. `fill` returns the cars to render this frame. */
function CarInstances({ url, capacity, fill }: { url: string; capacity: number; fill: () => CarSlot[] }) {
  const scene = useGLTF(url).scene
  const parts = useMemo(() => extractParts(scene), [scene])
  const refs = useRef<THREE.InstancedMesh[]>([])
  useEffect(() => {
    registerScene(scene)
  }, [scene])
  useFrame(() => {
    writeCarMatrices(refs.current, parts, fill(), capacity)
  })
  return (
    <group>
      {parts.map((p, pi) => (
        <instancedMesh
          key={pi}
          ref={(el) => { if (el) refs.current[pi] = el }}
          args={[p.geo, p.mat, capacity]}
          frustumCulled={false}
          castShadow
        />
      ))}
    </group>
  )
}

const trafficBuf: CarSlot[] = []

/** Moving traffic cars — one instanced set per model type. */
export function TrafficCars() {
  return (
    <group>
      {CAR_URLS.map((url, model) => (
        <CarInstances
          key={url}
          url={url}
          capacity={TRAFFIC_MAX}
          fill={() => {
            trafficBuf.length = 0
            for (const t of RT.traffic) if (t.model === model) trafficBuf.push(t)
            return trafficBuf
          }}
        />
      ))}
    </group>
  )
}

/** Parked cars — static per model. */
export function ParkedCars() {
  return (
    <group>
      {CAR_URLS.map((url, model) => {
        const cars = CITY.parked.filter((p) => p.model === model)
        return <CarInstances key={url} url={url} capacity={cars.length} fill={() => cars} />
      })}
    </group>
  )
}

/** Two police cruisers synced from RT.copCars (lightbars strobe via NightMatSync). */
export function PoliceCars() {
  const scene = useGLTF(POLICE_URL).scene
  const refs = useRef<THREE.Group[]>([])
  useEffect(() => registerScene(scene), [scene])
  useFrame(() => {
    RT.copCars.forEach((c, i) => {
      const g = refs.current[i]
      if (!g) return
      g.position.set(c.x, 0, c.z)
      g.rotation.y = c.yaw
    })
  })
  return (
    <group>
      {[0, 1].map((i) => (
        <group key={i} ref={(el) => { if (el) refs.current[i] = el }}>
          <primitive object={scene.clone(true)} />
        </group>
      ))}
    </group>
  )
}
