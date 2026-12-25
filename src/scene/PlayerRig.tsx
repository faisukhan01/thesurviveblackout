import * as THREE from 'three'
import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { PointerLockControls } from '@react-three/drei'
import type { PointerLockControls as PointerLockControlsImpl } from 'three-stdlib'
import { RT } from '../state/runtime'
import { useStore } from '../state/store'

let controlsInstance: PointerLockControlsImpl | null = null

export function lockControls() {
  controlsInstance?.lock()
}

export function unlockControls() {
  controlsInstance?.unlock()
}

const dirVec = new THREE.Vector3()

export default function PlayerRig() {
  const controls = useRef<PointerLockControlsImpl>(null!)
  const spot = useRef<THREE.SpotLight>(null!)
  const cone = useRef<THREE.Mesh>(null!)
  const target = useMemo(() => new THREE.Object3D(), [])
  const sensitivity = useStore((s) => s.settings.sensitivity)
  const setPhase = useStore((s) => s.setPhase)

  // flashlight volumetric cone: apex at camera, base ~15m ahead along -Z
  const coneGeo = useMemo(() => {
    const g = new THREE.ConeGeometry(2.6, 15, 24, 1, true)
    g.translate(0, -7.5, 0)
    g.rotateX(Math.PI / 2)
    return g
  }, [])
  const coneMat = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        color: '#ffe9c4',
        transparent: true,
        opacity: 0.045,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
      }),
    [],
  )

  useEffect(() => {
    controlsInstance = controls.current
    controls.current.pointerSpeed = useStore.getState().settings.sensitivity
    if (spot.current) spot.current.target = target
    return () => {
      controlsInstance = null
    }
  }, [target])

  useEffect(() => {
    if (controls.current) controls.current.pointerSpeed = sensitivity
  }, [sensitivity])

  useFrame(({ camera, clock }) => {
    const cam = camera as THREE.PerspectiveCamera
    cam.getWorldDirection(dirVec)
    const on = RT.flashOn && RT.battery > 0
    const s = spot.current
    if (s) {
      s.position.copy(cam.position).addScaledVector(dirVec, 0.25)
      s.position.y -= 0.18
      target.position.copy(cam.position).addScaledVector(dirVec, 14)
      s.intensity = on ? 150 * RT.flashFlicker : 0
    }
    if (cone.current) {
      cone.current.visible = on
      if (on) {
        cone.current.position.copy(cam.position).addScaledVector(dirVec, 0.4)
        cone.current.quaternion.copy(cam.quaternion)
        coneMat.opacity = 0.035 * RT.flashFlicker + 0.008 * Math.sin(clock.elapsedTime * 24)
      }
    }
  })

  return (
    <>
      <PointerLockControls
        ref={controls}
        makeDefault
        onUnlock={() => {
          if (useStore.getState().phase === 'playing') setPhase('paused')
        }}
      />
      <spotLight
        ref={spot}
        angle={0.5}
        penumbra={0.72}
        distance={30}
        decay={1.6}
        intensity={0}
        color="#ffe9c4"
      />
      <primitive object={target} />
      <mesh ref={cone} geometry={coneGeo} material={coneMat} frustumCulled={false} />
    </>
  )
}
