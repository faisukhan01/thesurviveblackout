import * as THREE from 'three'
import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { useAnimations, useGLTF } from '@react-three/drei'
import { clone as skeletonClone } from 'three/examples/jsm/utils/SkeletonUtils.js'
import { RT } from '../state/runtime'

/**
 * The player — visible third-person character.
 * Default model: Soldier.glb (Idle / Walk / Run clips) from the three.js
 * examples, originally by Mixamo. Swap-ready: drop a Mixamo FBX/GLB export
 * (character with skin + separate animation files) and update the path below.
 */
useGLTF.preload('./models/soldier.glb')

const MODEL_OFFSET = Math.PI

const AIM_DIR = new THREE.Vector3(0.02, -0.12, 1).normalize()
const AIM_FORE = new THREE.Vector3(0.0, -0.1, 1).normalize()
const _q1 = new THREE.Quaternion()
const _q2 = new THREE.Quaternion()

export default function Character() {
  const group = useRef<THREE.Group>(null!)
  const pistolScene = useGLTF('./models/pistol.glb').scene
  const { scene: baseScene, animations } = useGLTF('./models/soldier.glb')
  const scene = useMemo(() => skeletonClone(baseScene), [baseScene])
  const { actions, mixer } = useAnimations(animations, group)
  const aimCache = useRef<{ dir: THREE.Vector3; parentQ: THREE.Quaternion; localQ: THREE.Quaternion }[]>([])
  const bones = useRef<Record<string, THREE.Bone>>({})

  // pistol strapped to the right hand + aim-pose cache
  useEffect(() => {
    const bs: Record<string, THREE.Bone> = {}
    scene.traverse((o) => {
      if ((o as THREE.Bone).isBone) bs[o.name] = o as THREE.Bone
    })
    bones.current = bs
    // bone names use the Mixamo "mixamorig:…" colon form (fall back to the stripped form)
    const hand = bs['mixamorig:RightHand'] ?? bs['mixamorigRightHand']
    if (hand) {
      const holder = new THREE.Group()
      holder.name = 'gunholder'
      const pistol = pistolScene.clone(true)
      // pistol.glb: barrel runs +Z, grip -Y. Rx(-90°) maps the barrel onto the
      // mixamo hand-bone +Y (wrist→fingers) so it points out of the fist;
      // +π/2 buries it inside the forearm (verified headless).
      pistol.rotation.set(-Math.PI / 2, 0, 0)
      pistol.position.set(0, 0, 0)
      // mixamo skeletons carry a 0.01 normalization scale down the bone chain —
      // cancel it out so the pistol keeps a real-world ~1.7x hand size
      scene.updateMatrixWorld(true)
      const hs = new THREE.Vector3()
      hand.getWorldScale(hs)
      pistol.scale.setScalar(1.7 / Math.max(hs.x, hs.y, hs.z, 1e-6))
      // light gunmetal + faint emissive so it never blacks out at night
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
    // headless-test hook: verify gun attachment from the browser console
    if (typeof window !== 'undefined') {
      const box = new THREE.Box3()
      const wp = new THREE.Vector3()
      const ws = new THREE.Vector3()
      ;(window as unknown as Record<string, unknown>).__gunDebug = () => {
        const out: Record<string, unknown> = { bones: Object.keys(bs).length, handFound: !!hand }
        if (hand) {
          hand.getWorldPosition(wp)
          out.handWorld = [wp.x.toFixed(2), wp.y.toFixed(2), wp.z.toFixed(2)]
        }
        const holder = scene.getObjectByName('gunholder')
        if (holder) {
          holder.getWorldPosition(wp)
          holder.getWorldScale(ws)
          box.setFromObject(holder)
          out.holderWorld = [wp.x.toFixed(2), wp.y.toFixed(2), wp.z.toFixed(2)]
          out.holderScale = [ws.x.toFixed(3), ws.y.toFixed(3), ws.z.toFixed(3)]
          out.bboxSize = [ (box.max.x - box.min.x).toFixed(2), (box.max.y - box.min.y).toFixed(2), (box.max.z - box.min.z).toFixed(2) ]
          out.mats = [] as string[]
          holder.traverse((c) => {
            const mm = (c as THREE.Mesh).material as THREE.MeshStandardMaterial
            if (mm && mm.color) (out.mats as string[]).push(`#${mm.color.getHexString()}`)
          })
        } else out.holder = 'MISSING'
        return out
      }
    }
    // cache rest dirs for the aim pose (bone +Y axis in model space)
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
  }, [scene, pistolScene])

  // Rook: street clothes — navy hoodie, dark shades (replaces military texture)
  useEffect(() => {
    scene.traverse((o) => {
      const mesh = o as THREE.Mesh
      if (!mesh.isMesh || !mesh.material) return
      const m = mesh.material as THREE.MeshStandardMaterial
      if (m.name === 'VanguardBodyMat') {
        m.map = null
        m.color = new THREE.Color('#2a3442')
        m.roughness = 0.85
        m.needsUpdate = true
      } else if (m.name === 'Vanguard_VisorMat') {
        m.map = null
        m.color = new THREE.Color('#c99a72')
        m.roughness = 0.7
        m.needsUpdate = true
      }
    })
  }, [scene])
  const current = useRef<THREE.AnimationAction | null>(null)

  useEffect(() => {
    const idle = actions['Idle']
    if (idle) {
      idle.reset().play()
      current.current = idle
    }
    mixer.update(0)
    return () => {
      mixer.stopAllAction()
    }
  }, [actions, mixer])

  useFrame((_, dtRaw) => {
    const dt = Math.min(dtRaw, 0.05)
    const g = group.current
    if (!g) return
    g.visible = !RT.driving
    if (RT.driving) return
    g.position.set(RT.px, 0, RT.pz)
    g.rotation.y = RT.charYaw + MODEL_OFFSET

    // animation state machine
    const want = RT.animState === 'run' ? 'Run' : RT.animState === 'walk' ? 'Walk' : 'Idle'
    const next = actions[want]
    if (next && current.current !== next) {
      next.reset()
      if (current.current) next.crossFadeFrom(current.current, 0.22, false)
      next.play()
      current.current = next
    }
    if (current.current) {
      current.current.timeScale = RT.animState === 'walk' ? 1.1 : RT.animState === 'run' ? 1.15 : 1
    }
    mixer.update(dt)
    // aim override: force the gun arm onto the aim line while RMB held
    if (RT.aiming && aimCache.current.length === 2) {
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
      // face the camera direction while aiming
      g.rotation.y = RT.camYaw + MODEL_OFFSET
    }
  })

  return (
    <group ref={group}>
      <primitive object={scene} />
    </group>
  )
}
