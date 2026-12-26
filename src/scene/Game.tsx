import { Canvas, useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { Suspense, useEffect, useMemo, useRef } from 'react'
import { RT } from '../state/runtime'
import { useStore, applySettingsFlags } from '../state/store'
import { attachInput, Input } from '../systems/input'
import { updatePlayer } from '../systems/player'
import { updateRobbery } from '../systems/robbery'
import { updateDayNight } from '../systems/daynight'
import { updateTraffic, updateCopCars } from '../systems/traffic'
import { updatePeds } from '../systems/peds'
import { updateGangs } from '../systems/gangs'
import { updatePolice } from '../systems/police'
import { updateVehicle } from '../systems/vehicle'
import { updateMission } from '../systems/mission'
import { zoneName, CITY } from '../systems/worldgen'
import { AudioEngine } from '../systems/audio'
import { EffectComposer, Bloom } from '@react-three/postprocessing'
import City from './City'
import PlayerRig, { lockControls, unlockControls } from './PlayerRig'
import Character from './Character'
import Sky from './Sky'
import { TrafficCars, ParkedCars, PoliceCars } from './Vehicles'
import { Peds, FootCops, Apcs, Gangs } from './Peds'
import CombatFx from './CombatFx'
import { playerFire, updateCombatFx } from '../systems/combat'
import { Sfx } from '../systems/sfx'
import Effects from './Effects'
import { NightMatSync } from './nightmats'

function setCssVar(name: string, value: string) {
  document.documentElement.style.setProperty(name, value)
}

const DAY_BG = new THREE.Color('#7fb0e0')
const EVE_BG = new THREE.Color('#c98a58')
const NIGHT_BG = new THREE.Color('#0a0f1c')
const DAY_SKY_H = new THREE.Color('#9dc4ee')
const NIGHT_SKY_H = new THREE.Color('#2a3450')
const DAY_GND_H = new THREE.Color('#6d7268')
const NIGHT_GND_H = new THREE.Color('#0a0c12')
const SUNSET_C = new THREE.Color('#ff9a55')
const bgc = new THREE.Color()
const hc = new THREE.Color()
const gc = new THREE.Color()

/** Sun / moon / hemisphere / fog follow the day-night blend. */
function LightRig() {
  const sun = useRef<THREE.DirectionalLight>(null!)
  const moon = useRef<THREE.DirectionalLight>(null!)
  const hemi = useRef<THREE.HemisphereLight>(null!)
  const sunTarget = useMemo(() => new THREE.Object3D(), [])
  const moonTarget = useMemo(() => new THREE.Object3D(), [])
  const lampLights = useMemo(() => Array.from({ length: 4 }, () => new THREE.PointLight('#ffb46b', 0, 24, 1.8)), [])
  const scene = useThree((s) => s.scene)

  useEffect(() => {
    if (sun.current) sun.current.target = sunTarget
    if (moon.current) moon.current.target = moonTarget
  }, [sunTarget, moonTarget])

  useFrame(() => {
    const b = RT.nightBlend
    const s = sun.current
    const m = moon.current
    const h = hemi.current
    if (s) {
      s.intensity = 2.7 * (1 - b)
      // low warm sun through the evening band
      const dusk = Math.max(0, 1 - Math.abs(b - 0.45) / 0.35)
      s.color.set('#fff2d8').lerp(SUNSET_C, dusk * 0.85)
      s.position.set(RT.px + 45, 62 - dusk * 34, RT.pz + 28)
      sunTarget.position.set(RT.px, 0, RT.pz)
    }
    if (m) {
      m.intensity = 1.1 * b
      m.position.set(RT.px - 40, 70, RT.pz - 35)
      moonTarget.position.set(RT.px, 0, RT.pz)
    }
    if (h) {
      h.intensity = 0.95 - 0.55 * b
      h.color.copy(hc.copy(DAY_SKY_H).lerp(NIGHT_SKY_H, b))
      h.groundColor.copy(gc.copy(DAY_GND_H).lerp(NIGHT_GND_H, b))
    }
    const tE = Math.min(1, b / 0.52)
    const tN = Math.max(0, (b - 0.52) / 0.48)
    bgc.copy(DAY_BG).lerp(EVE_BG, tE)
    bgc.lerp(NIGHT_BG, tN)
    if (scene.background instanceof THREE.Color) scene.background.copy(bgc)
    const fog = scene.fog as THREE.FogExp2 | null
    if (fog) {
      fog.color.copy(bgc)
      fog.density = 0.0026 + 0.006 * b
    }
    // wanted heat -> red edge vignette
    setCssVar('--threat', RT.wanted > 0 ? String(0.35 + 0.13 * RT.wanted) : '0')

    // warm pools of light from the 4 nearest street lamps at night
    const near = [...CITY.lamps]
      .sort((a, c) => (a.x - RT.px) ** 2 + (a.z - RT.pz) ** 2 - ((c.x - RT.px) ** 2 + (c.z - RT.pz) ** 2))
      .slice(0, 4)
    lampLights.forEach((l, i) => {
      const src = near[i]
      if (!src) return
      l.position.set(src.x, 4.7, src.z)
      l.intensity = 55 * b
    })
  })

  return (
    <>
      <directionalLight ref={sun} castShadow intensity={3.2} color="#fff2d8" />
      <primitive object={sunTarget} />
      <directionalLight ref={moon} intensity={0.5} color="#7a8dc4" />
      <primitive object={moonTarget} />
      <hemisphereLight ref={hemi} args={['#bcd8ff', '#8a8d84', 0.85]} />
      {lampLights.map((l, i) => (
        <primitive key={i} object={l} />
      ))}
    </>
  )
}

/** Quality-aware bloom: makes lit windows, neon, lamps and tail lights glow. */
function CineFX() {
  const quality = useStore((s) => s.settings.quality)
  const reduced = useStore((s) => s.settings.reducedFlashing)
  if (quality === 0) return null
  return (
    <EffectComposer>
      <Bloom
        mipmapBlur
        intensity={reduced ? 0.38 : quality === 2 ? 0.85 : 0.6}
        luminanceThreshold={0.52}
        luminanceSmoothing={0.28}
      />
    </EffectComposer>
  )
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
      updateDayNight(dt)
      updatePlayer(dt, camera as THREE.PerspectiveCamera)
      if (Input.fireQueued) {
        Input.fireQueued = false
        playerFire()
      }
      if (Input.touchFire) playerFire()
      if (Input.consumePress('KeyR') && RT.ammo < 12) {
        RT.reloadT = 1.25
        Sfx.reload()
      }
      updateRobbery(dt)
      updateVehicle(dt)
      updateTraffic(dt)
      updateCopCars(dt)
      updatePeds(dt)
      updateGangs(dt)
      updatePolice(dt)
      updateCombatFx(dt)
      updateMission(dt)
      RT.zone = zoneName(RT.px, RT.pz)
    } else {
      Input.clear()
      if (document.pointerLockElement) unlockControls()
      if (phase === 'menu' || phase === 'howto' || phase === 'settings' || phase === 'credits') {
        // golden-hour crane orbit drifting between the towers (board look)
        RT.nightBlend += (0.52 - RT.nightBlend) * Math.min(1, dt * 0.9)
        const t = (performance.now() / 1000) * 0.042
        const r = 52
        camera.position.set(Math.cos(t) * r, 13.5 + Math.sin(t * 0.6) * 2.6, Math.sin(t) * r)
        camera.lookAt(Math.cos(t + 1.9) * 18, 6.5, Math.sin(t + 1.9) * 18)
        setCssVar('--threat', '0')
      }
    }

    // throttled HUD sync (~8Hz)
    syncT.current += dtRaw
    if (syncT.current > 0.12) {
      syncT.current = 0
      if (st.phase === 'playing') {
        // layered audio mix: city bed, siren, alarm, engine
        AudioEngine.setAmbience(RT.nightBlend)
        let sir = 0
        let pan = 0
        if (RT.wanted > 0 && RT.copCars.length) {
          let nd = Infinity
          for (const c of RT.copCars) {
            const d = Math.hypot(c.x - RT.px, c.z - RT.pz)
            if (d < nd) {
              nd = d
              const dx = c.x - RT.px
              const len = Math.max(0.001, Math.hypot(dx, c.z - RT.pz))
              const side = dx * Math.cos(RT.camYaw) + (c.z - RT.pz) * -Math.sin(RT.camYaw)
              pan = Math.max(-1, Math.min(1, side / len))
            }
          }
          sir = Math.max(0.12, Math.min(1, 1 - nd / 90))
        }
        AudioEngine.setSiren(sir, pan)
        AudioEngine.setAlarm(RT.wanted > 0 ? Math.max(0, 1 - RT.heatT / 10) : 0)
        AudioEngine.setEngine(!!RT.driving, RT.driving ? Math.min(1, Math.abs(RT.driving.speed) / 21) : 0)
        st.setHud({
          cash: Math.round(RT.cash),
          wanted: RT.wanted,
          cops: RT.footCops.length + RT.copCars.filter((c) => c.chasing).length,
          clock: RT.clock,
          zone: RT.zone,
          prompt: RT.prompt,
          robProgress: RT.robProgress,
          health: Math.round(RT.health),
          armor: Math.round(RT.armor),
          stamina: Math.round(RT.stamina),
          objective: RT.objective,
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
        camera={{ fov: 60, near: 0.1, far: 500, position: [60, 30, 0] }}
        gl={{ antialias: true, powerPreference: 'high-performance' }}
        shadows={quality >= 1}
        onCreated={({ gl }) => {
          gl.toneMappingExposure = 1.12
        }}
      >
        <color attach="background" args={['#0a0f1c']} />
        <fogExp2 attach="fog" args={['#0a0f1c', 0.012]} />
        <LightRig />
        <Sky />
        <CineFX />
        <City />
        <TrafficCars />
        <ParkedCars />
        <PoliceCars />
        <Peds />
        <Gangs />
        <FootCops />
        <Apcs />
        <CombatFx />
        <PlayerRig />
        <Suspense fallback={null}>
          <Character />
        </Suspense>
        <Effects />
        <NightMatSync />
        <GameLoop />
      </Canvas>
    </div>
  )
}
