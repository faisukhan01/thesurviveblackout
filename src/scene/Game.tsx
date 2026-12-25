import { Canvas, useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { Suspense, useEffect, useRef } from 'react'
import { RT } from '../state/runtime'
import { useStore, applySettingsFlags } from '../state/store'
import { attachInput, Input } from '../systems/input'
import { updatePlayer } from '../systems/player'
import { updateInteract } from '../systems/interact'
import { updateNight } from '../systems/night'
import City from './City'
import PlayerRig, { lockControls, unlockControls } from './PlayerRig'
import Character from './Character'
import Sky from './Sky'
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
      const target = RT.night === 3 ? 0.028 : 0.017
      if (Math.abs(fog.density - target) > 0.0005) fog.density += (target - fog.density) * 0.02
    }
    if (hemi.current) hemi.current.intensity = 0.6 + RT.windowFlash * 1.6 + RT.lightning * 0.5
  })
  return <hemisphereLight ref={hemi} args={['#3a4d78', '#0a0c12', 0.6]} />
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
        // slow crane orbit above the whole block
        const t = (performance.now() / 1000) * 0.04
        const r = 56
        camera.position.set(Math.cos(t) * r, 26 + Math.sin(t * 0.7) * 3, Math.sin(t) * r)
        camera.lookAt(0, 4, 0)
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
  const wrap = useRef<HTMLDivElement>(null)

  useEffect(() => {
    applySettingsFlags(useStore.getState().settings)
    const detach = attachInput()

    // click the world (not a UI button) to look around; Esc pauses
    const el = wrap.current
    const onClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement
      if (target.closest('button') || target.closest('input')) return
      if (useStore.getState().phase === 'playing') lockControls()
    }
    const onPlc = () => {
      if (!document.pointerLockElement && useStore.getState().phase === 'playing') {
        useStore.getState().setPhase('paused')
      }
    }
    el?.addEventListener('click', onClick)
    document.addEventListener('pointerlockchange', onPlc)
    return () => {
      detach()
      el?.removeEventListener('click', onClick)
      document.removeEventListener('pointerlockchange', onPlc)
    }
  }, [])

  return (
    <div ref={wrap} className="absolute inset-0">
      <Canvas
        dpr={quality === 0 ? [0.7, 1] : quality === 1 ? [1, 1.5] : [1, 2]}
        camera={{ fov: 60, near: 0.1, far: 300, position: [38, 12, 0] }}
        gl={{ antialias: true, powerPreference: 'high-performance' }}
        onCreated={({ gl }) => {
          gl.toneMappingExposure = 1.05
        }}
      >
        <color attach="background" args={['#0d1424']} />
        <fogExp2 attach="fog" args={['#10182a', 0.017]} />
        <directionalLight position={[70, 105, -95]} intensity={1.1} color="#96acff" />
        <AtmosphereSync />
        <Sky />
        <City />
        <PlayerRig />
        <Watchers />
        <Pickups />
        <Weather />
        <Suspense fallback={null}>
          <Character />
        </Suspense>
        <Effects />
        <GameLoop />
      </Canvas>
    </div>
  )
}
