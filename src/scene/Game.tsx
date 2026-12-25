import { Canvas, useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { useEffect, useRef } from 'react'
import { RT } from '../state/runtime'
import { useStore, applySettingsFlags } from '../state/store'
import { attachInput, Input } from '../systems/input'
import { updatePlayer } from '../systems/player'
import { updateInteract } from '../systems/interact'
import { updateNight } from '../systems/night'
import City from './City'
import PlayerRig, { unlockControls } from './PlayerRig'
import Watchers from './Watchers'
import Pickups from './Pickups'
import Weather from './Weather'
import Effects from './Effects'

function setCssVar(name: string, value: string) {
  document.documentElement.style.setProperty(name, value)
}

function AtmosphereSync() {
  const scene = useThree((s) => s.scene)
  const hemi = useRef<THREE.HemisphereLight>(null!)
  useFrame(() => {
    const fog = scene.fog as THREE.FogExp2 | null
    if (fog) {
      const target = RT.night === 3 ? 0.042 : 0.03
      if (Math.abs(fog.density - target) > 0.0005) fog.density += (target - fog.density) * 0.02
    }
    if (hemi.current) hemi.current.intensity = 0.3 + RT.windowFlash * 1.6 + RT.lightning * 0.5
  })
  return <hemisphereLight ref={hemi} args={['#1a2440', '#05060a', 0.3]} />
}

function GameLoop() {
  const camera = useThree((s) => s.camera)
  const syncT = useRef(0)
  const lastSubIds = useRef('')

  useFrame((_, dtRaw) => {
    const dt = Math.min(dtRaw, 0.05)
    const st = useStore.getState()
    const phase = st.phase

    if (phase === 'playing') {
      updateInteract()
      updatePlayer(dt, camera as THREE.PerspectiveCamera)
      updateNight(dt)
      setCssVar('--threat', String(Math.min(1, RT.threat)))
      setCssVar('--lightning', String(RT.lightning))
    } else {
      Input.clear()
      if (phase !== 'menu' && phase !== 'howto' && phase !== 'settings') {
        if (document.pointerLockElement) unlockControls()
      }
      if (phase === 'menu' || phase === 'howto' || phase === 'settings') {
        // slow idle orbit over the dead block
        const t = (performance.now() / 1000) * 0.045
        const r = 36
        camera.position.set(Math.cos(t) * r, 11 + Math.sin(t * 0.7) * 2.5, Math.sin(t) * r)
        camera.lookAt(0, 2.5, 0)
        setCssVar('--threat', '0')
        setCssVar('--lightning', '0')
      }
    }

    // throttled HUD sync (React renders at ~8Hz, never per frame)
    syncT.current += dtRaw
    if (syncT.current > 0.12) {
      syncT.current = 0
      if (st.phase === 'playing') {
        st.setHud({
          battery: Math.round(RT.battery),
          spares: RT.spareBatteries,
          power: Math.round(RT.blockPower),
          caches: RT.cachesFound,
          lanterns: RT.lanterns,
          fuel: RT.fuel,
          generatorOn: RT.generatorOn,
          prompt: RT.prompt,
        })
        const now = performance.now() / 1000
        const subs = RT.subs.filter((s) => now - s.t < 7).map((s) => ({ id: s.id, text: s.text }))
        const key = subs.map((s) => s.id).join(',')
        if (key !== lastSubIds.current) {
          lastSubIds.current = key
          st.setSubs(subs)
        }
      }
    }
  })
  return null
}

export default function Game() {
  const quality = useStore((s) => s.settings.quality)

  useEffect(() => {
    applySettingsFlags(useStore.getState().settings)
    return attachInput()
  }, [])

  return (
    <Canvas
      dpr={quality === 0 ? [0.7, 1] : quality === 1 ? [1, 1.5] : [1, 2]}
      camera={{ fov: 72, near: 0.1, far: 240, position: [36, 11, 0] }}
      gl={{ antialias: true, powerPreference: 'high-performance' }}
      onCreated={({ gl }) => {
        gl.toneMappingExposure = 1.12
      }}
    >
      <color attach="background" args={['#060810']} />
      <fogExp2 attach="fog" args={['#060810', 0.03]} />
      <directionalLight position={[30, 60, -20]} intensity={0.24} color="#5a6cff" />
      <AtmosphereSync />
      <City />
      <PlayerRig />
      <Watchers />
      <Pickups />
      <Weather />
      <Effects />
      <GameLoop />
    </Canvas>
  )
}
