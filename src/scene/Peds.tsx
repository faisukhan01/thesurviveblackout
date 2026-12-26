import * as THREE from 'three'
import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { useAnimations, useGLTF } from '@react-three/drei'
import { clone as skeletonClone } from 'three/examples/jsm/utils/SkeletonUtils.js'
import { RT, type ApcRT } from '../state/runtime'
import { pedAnim } from '../systems/peds'

useGLTF.preload('./models/soldier.glb')
const MODEL_OFFSET = Math.PI
const PEDS_MAX = 30
const COPS_MAX = 8
const GANGS_MAX = 10

const AIM_DIR = new THREE.Vector3(0.02, -0.12, 1).normalize()
const AIM_FORE = new THREE.Vector3(0.0, -0.1, 1).normalize()
const _q1 = new THREE.Quaternion()
const _q2 = new THREE.Quaternion()

function Rig({
  index,
  count,
  getSource,
  tint,
  armed = false,
}: {
  index: number
  count: number
  getSource: (i: number) => { x: number; z: number; yaw: number; anim: 'idle' | 'walk' | 'run'; aim?: boolean } | null
  tint?: string
  armed?: boolean
}) {
  const pistolScene = useGLTF('./models/pistol.glb').scene
  const { scene: baseScene, animations } = useGLTF('./models/soldier.glb')
  const scene = useMemo(() => skeletonClone(baseScene), [baseScene])
  const aimCache = useRef<{ dir: THREE.Vector3; parentQ: THREE.Quaternion; localQ: THREE.Quaternion }[]>([])
  const bones = useRef<Record<string, THREE.Bone>>({})
  useEffect(() => {
    const bs: Record<string, THREE.Bone> = {}
    scene.traverse((o) => {
      if ((o as THREE.Bone).isBone) bs[o.name] = o as THREE.Bone
    })
    bones.current = bs
    if (armed) {
      const hand = bs['mixamorig:RightHand'] ?? bs['mixamorigRightHand']
      if (hand) {
        const holder = new THREE.Group()
        holder.name = 'gunholder'
        const pistol = pistolScene.clone(true)
        // same recipe as the player: -π/2 barrel-out + cancel the mixamo 0.01 bone scale
        pistol.rotation.set(-Math.PI / 2, 0, 0)
        pistol.position.set(0, 0, 0)
        scene.updateMatrixWorld(true)
        const hs = new THREE.Vector3()
        hand.getWorldScale(hs)
        pistol.scale.setScalar(1.7 / Math.max(hs.x, hs.y, hs.z, 1e-6))
        pistol.traverse((o) => {
          const mesh = o as THREE.Mesh
          if (!mesh.isMesh) return
          const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material]
          for (const mat of mats) {
            const m = mat as THREE.MeshStandardMaterial
            if (!m || !('metalness' in m)) continue
            m.color = new THREE.Color('#5d646f')
            m.metalness = 0.55
            m.roughness = 0.4
            m.emissive = new THREE.Color('#161a22')
            m.emissiveIntensity = 1
            m.needsUpdate = true
          }
        })
        holder.add(pistol)
        hand.add(holder)
      }
      const cache: { dir: THREE.Vector3; parentQ: THREE.Quaternion; localQ: THREE.Quaternion }[] = []
      scene.updateMatrixWorld(true)
      for (const key of [':RightArm', ':RightForeArm']) {
        const bone = bs[`mixamorig${key}`] ?? bs[`mixamorig${key.slice(1)}`]
        if (!bone) continue
        const wq = new THREE.Quaternion()
        bone.getWorldQuaternion(wq)
        const dir = new THREE.Vector3(0, 1, 0).applyQuaternion(wq).normalize()
        const parentQ = new THREE.Quaternion()
        const chain: THREE.Object3D[] = []
        let p: THREE.Object3D | null = bone.parent
        const rootObj: THREE.Object3D = scene
        while (p && p !== rootObj) {
          chain.push(p)
          p = p.parent
        }
        for (let i = chain.length - 1; i >= 0; i--) parentQ.multiply(chain[i].quaternion)
        cache.push({ dir, parentQ, localQ: bone.quaternion.clone() })
      }
      aimCache.current = cache
    }
  }, [scene, pistolScene, armed])
  const clone = useMemo(() => {
    const c = skeletonClone(scene)
    if (tint) {
      c.traverse((o) => {
        const mesh = o as THREE.Mesh
        if (mesh.isMesh && mesh.material) {
          const mat = (mesh.material as THREE.MeshStandardMaterial).clone()
          mat.color = new THREE.Color(tint)
          mesh.material = mat
        }
      })
    }
    return c
  }, [scene, tint])
  const group = useRef<THREE.Group>(null!)
  const { actions, mixer } = useAnimations(animations, group)
  const current = useRef<THREE.AnimationAction | null>(null)

  useFrame((_, dtRaw) => {
    const dt = Math.min(dtRaw, 0.05)
    const g = group.current
    if (!g) return
    if (index >= count) {
      g.visible = false
      return
    }
    const src = getSource(index)
    if (!src) {
      g.visible = false
      return
    }
    g.visible = true
    g.position.set(src.x, 0, src.z)
    g.rotation.y = src.yaw + MODEL_OFFSET

    const want = src.anim === 'run' ? 'Run' : src.anim === 'walk' ? 'Walk' : 'Idle'
    const next = actions[want]
    if (next && current.current !== next) {
      next.reset()
      if (current.current) next.crossFadeFrom(current.current, 0.2, false)
      next.play()
      current.current = next
    }
    if (current.current) current.current.timeScale = src.anim === 'run' ? 1.15 : 1.05
    mixer.update(dt)
    // armed rigs aim at the player while in combat range
    if (armed && aimCache.current.length === 2 && bones.current['mixamorig:RightArm']) {
      const arm = bones.current['mixamorig:RightArm'] ?? bones.current['mixamorigRightArm']
      const fore = bones.current['mixamorig:RightForeArm'] ?? bones.current['mixamorigRightForeArm']
      const targets = [AIM_DIR, AIM_FORE]
      aimCache.current.forEach((c, idx) => {
        const bone = idx === 0 ? arm : fore
        if (!bone) return
        _q1.setFromUnitVectors(c.dir, targets[idx])
        _q2.copy(c.parentQ).invert().multiply(_q1).multiply(c.parentQ).multiply(c.localQ)
        bone.quaternion.copy(_q2)
      })
    }
  })

  return (
    <group ref={group}>
      <primitive object={clone} />
    </group>
  )
}

/** Pedestrians strolling the sidewalks. */
export function Peds() {
  return (
    <group>
      {Array.from({ length: PEDS_MAX }, (_, i) => (
        <Rig
          key={`ped${i}`}
          index={i}
          count={RT.peds.length || PEDS_MAX}
          getSource={(i) => {
            const p = RT.peds[i]
            if (!p) return null
            return { x: p.x, z: p.z, yaw: p.yaw, anim: pedAnim(p) }
          }}
        />
      ))}
    </group>
  )
}

/** SWAT APC — slow armored pursuit with a live turret. */
const MAX_APCS = 2

export function Apcs() {
  const { scene } = useGLTF('./models/apc.glb')
  const pool = useMemo(
    () =>
      Array.from({ length: MAX_APCS }, () => {
        const holder = new THREE.Group()
        const body = scene.clone(true)
        holder.add(body)
        let turret: THREE.Object3D | null = null
        body.traverse((o: THREE.Object3D) => {
          if (o.name === 'Turret') turret = o
        })
        holder.visible = false
        return { holder, body, turret: turret as THREE.Object3D | null }
      }),
    [scene],
  )
  useFrame(() => {
    pool.forEach((slot, i) => {
      const a: ApcRT | undefined = RT.apcs[i]
      if (!a) {
        slot.holder.visible = false
        return
      }
      slot.holder.visible = true
      slot.holder.position.set(a.x, 0, a.z)
      slot.holder.rotation.y = a.yaw + Math.PI
      slot.holder.rotation.z = a.burn ? Math.min(a.burnT * 0.4, 0.1) : 0
      if (slot.turret) slot.turret.rotation.y = a.turretYaw - Math.PI / 2
      slot.body.traverse((o: THREE.Object3D) => {
        const mesh = o as THREE.Mesh
        if (mesh.isMesh) {
          const mm = mesh.material as THREE.MeshStandardMaterial
          const n = mm.name?.toLowerCase() ?? ''
          if ((n.includes('wlight') || n.includes('siren2')) && mm.emissive) {
            mm.emissiveIntensity = 1.4 + Math.sin(a.engineT * 10) * 1.2
          }
        }
      })
    })
  })
  return (
    <>
      {pool.map((slot, i) => (
        <primitive key={i} object={slot.holder} />
      ))}
    </>
  )
}

/** Rival gang members — red-jacketed hostiles that shoot on sight. */
export function Gangs() {
  const gangCount = RT.gangs.length
  return (
    <group>
      {Array.from({ length: GANGS_MAX }, (_, i) => (
        <Rig
          key={`gang${i}`}
          index={i}
          count={gangCount || GANGS_MAX}
          tint="#d8352a"
          armed
          getSource={(i) => {
            const g = RT.gangs[i]
            if (!g) return null
            if (g.down) return null
            const d = Math.hypot(g.x - RT.px, g.z - RT.pz)
            return { x: g.x, z: g.z, yaw: g.yaw, anim: d < 26 ? 'run' : 'walk', aim: d < 22 }
          }}
        />
      ))}
    </group>
  )
}

/** Foot patrol officers — blue-tinted runners. */
export function FootCops() {
  const copCount = RT.footCops.length
  return (
    <group>
      {Array.from({ length: COPS_MAX }, (_, i) => (
        <Rig
          key={`cop${i}`}
          index={i}
          count={copCount || COPS_MAX}
          tint="#5a74b8"
          armed
          getSource={(i) => {
            const c = RT.footCops[i]
            if (!c) return null
            if (c.down) return null
            const d = Math.hypot(c.x - RT.px, c.z - RT.pz)
            return { x: c.x, z: c.z, yaw: c.yaw, anim: RT.wanted > 0 ? 'run' : 'idle', aim: RT.wanted > 0 && d < 26 }
          }}
        />
      ))}
    </group>
  )
}
