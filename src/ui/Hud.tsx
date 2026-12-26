import { useEffect, useRef, useState } from 'react'
import { useStore } from '../state/store'
import { Input } from '../systems/input'
import { RT } from '../state/runtime'
import { CITY } from '../systems/worldgen'

function press(code: string) {
  Input._press(code)
}
function release(code: string) {
  Input._release(code)
}

function MoveButton({ code, label, className }: { code: string; label: string; className?: string }) {
  return (
    <button
      className={`dpad-btn ${className ?? ''}`}
      onPointerDown={(e) => { e.preventDefault(); press(code) }}
      onPointerUp={() => release(code)}
      onPointerLeave={() => release(code)}
      onPointerCancel={() => release(code)}
      onContextMenu={(e) => e.preventDefault()}
    >
      {label}
    </button>
  )
}

/* ---------------------------------------------------------------- FPS chip */
function FpsChip() {
  const [show, setShow] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const kd = (e: KeyboardEvent) => {
      if (e.code === 'F3') {
        e.preventDefault()
        setShow((s) => !s)
      }
    }
    window.addEventListener('keydown', kd)
    return () => window.removeEventListener('keydown', kd)
  }, [])
  useEffect(() => {
    if (!show) return
    let frames = 0
    let last = performance.now()
    let raf = 0
    const tick = () => {
      frames++
      const now = performance.now()
      if (now - last >= 500) {
        const fps = Math.round((frames * 1000) / (now - last))
        if (ref.current) ref.current.textContent = `${fps} FPS`
        frames = 0
        last = now
      }
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [show])
  if (!show) return null
  return <div ref={ref} className="fps-chip">-- FPS</div>
}

/* ---------------------------------------------------------------- minimap */
function Minimap() {
  const ref = useRef<HTMLCanvasElement>(null)
  const rotateRef = useRef(useStore.getState().settings.minimapRotate)
  useEffect(() => {
    const unsub = useStore.subscribe((s) => {
      rotateRef.current = s.settings.minimapRotate
    })
    return unsub
  }, [])

  useEffect(() => {
    const cv = ref.current
    if (!cv) return
    const ctx = cv.getContext('2d')!
    const S = 384
    cv.width = S
    cv.height = S
    const R = S / 2
    const WORLD = CITY.bound * 2
    const SCALE = 1.9 // zoom into the player
    const w2c = (v: number) => ((v + CITY.bound) / WORLD) * S
    let raf = 0

    const draw = () => {
      ctx.clearRect(0, 0, S, S)
      ctx.save()
      // circular clip
      ctx.beginPath()
      ctx.arc(R, R, R - 2, 0, Math.PI * 2)
      ctx.clip()

      // rotate mode: map spins around the player, north-up otherwise
      const rot = rotateRef.current ? RT.camYaw : 0
      const px = w2c(RT.px)
      const pz = w2c(RT.pz)
      ctx.translate(R, R)
      ctx.rotate(rot)
      ctx.scale(SCALE, SCALE)
      ctx.translate(-px, -pz)

      // ground
      ctx.fillStyle = '#0d1420'
      ctx.fillRect(-200, -200, S + 400, S + 400)
      // blocks
      for (const c of CITY.blockCenters) {
        ctx.fillStyle = '#1a2231'
        ctx.fillRect(w2c(c.x - 16.2), w2c(c.z - 16.2), (32.4 / WORLD) * S, (32.4 / WORLD) * S)
      }
      // roads (casing + fill)
      for (const width of [13, 8]) {
        ctx.strokeStyle = width === 13 ? '#232e42' : '#37445e'
        ctx.lineWidth = (width / WORLD) * S
        for (const r of CITY.roadCoords) {
          ctx.beginPath(); ctx.moveTo(w2c(r), w2c(-CITY.bound)); ctx.lineTo(w2c(r), w2c(CITY.bound)); ctx.stroke()
          ctx.beginPath(); ctx.moveTo(w2c(-CITY.bound), w2c(r)); ctx.lineTo(w2c(CITY.bound), w2c(r)); ctx.stroke()
        }
      }
      // safehouse (cyan square)
      ctx.fillStyle = '#6bcbdf'
      const sh = w2c(CITY.safehouse.x)
      const shz = w2c(CITY.safehouse.z)
      ctx.fillRect(sh - 6, shz - 6, 12, 12)
      // shops (green blips)
      for (const s of CITY.shops) {
        ctx.fillStyle = RT.shopCd.has(s.id) ? 'rgba(120,132,146,0.7)' : '#59d98c'
        ctx.beginPath()
        ctx.arc(w2c(s.x), w2c(s.z), 5.5, 0, Math.PI * 2)
        ctx.fill()
      }
      // traffic (grey dots)
      ctx.fillStyle = 'rgba(160,175,195,0.75)'
      for (const t of RT.traffic) {
        ctx.beginPath()
        ctx.arc(w2c(t.x), w2c(t.z), 3.4, 0, Math.PI * 2)
        ctx.fill()
      }
      // mission marker (gold diamond, pulsing)
      if (RT.mission) {
        const mx = w2c(RT.mission.x)
        const mz = w2c(RT.mission.z)
        const pulse = 8 + Math.sin(performance.now() / 220) * 2.5
        ctx.fillStyle = '#ffc857'
        ctx.save()
        ctx.translate(mx, mz)
        ctx.rotate(Math.PI / 4)
        ctx.fillRect(-pulse / 2, -pulse / 2, pulse, pulse)
        ctx.restore()
      }
      // police search radius (red ring)
      if (RT.wanted > 0 && RT.lastSeen) {
        const lx = w2c(RT.lastSeen.x)
        const lz = w2c(RT.lastSeen.z)
        const rr = (22 / WORLD) * S
        ctx.strokeStyle = `rgba(255,59,85,${0.5 + Math.sin(performance.now() / 300) * 0.22})`
        ctx.lineWidth = 3
        ctx.setLineDash([10, 8])
        ctx.beginPath()
        ctx.arc(lx, lz, rr, 0, Math.PI * 2)
        ctx.stroke()
        ctx.setLineDash([])
      }
      // cops (blue, flash red-white when wanted)
      const flash = Math.sin(performance.now() / 160) > 0
      for (const c of RT.copCars) {
        ctx.fillStyle = RT.wanted > 0 ? (flash ? '#ff5a5a' : '#5a9dff') : '#5a9dff'
        ctx.beginPath()
        ctx.arc(w2c(c.x), w2c(c.z), 6, 0, Math.PI * 2)
        ctx.fill()
      }
      for (const c of RT.footCops) {
        ctx.fillStyle = '#3e7bff'
        ctx.beginPath()
        ctx.arc(w2c(c.x), w2c(c.z), 4.4, 0, Math.PI * 2)
        ctx.fill()
      }
      ctx.restore()

      // player arrow (always at center, fixed orientation if rotating)
      ctx.save()
      ctx.translate(R, R)
      ctx.rotate(rotateRef.current ? 0 : -RT.charYaw + Math.PI)
      ctx.fillStyle = '#ffffff'
      ctx.strokeStyle = 'rgba(0,0,0,0.5)'
      ctx.lineWidth = 2
      ctx.beginPath()
      ctx.moveTo(0, -10)
      ctx.lineTo(7.5, 8)
      ctx.lineTo(0, 4)
      ctx.lineTo(-7.5, 8)
      ctx.closePath()
      ctx.fill()
      ctx.stroke()
      ctx.restore()

      raf = requestAnimationFrame(draw)
    }
    draw()
    return () => cancelAnimationFrame(raf)
  }, [])

  return (
    <div className="mm-wrap">
      <canvas ref={ref} className="mm-canvas" />
      <div className="mm-compass">N</div>
    </div>
  )
}

/* --------------------------------------------------------------------- HUD */
export default function Hud() {
  const hud = useStore((s) => s.hud)
  const subs = useStore((s) => s.subs)
  const settings = useStore((s) => s.settings)
  const patchSettings = useStore((s) => s.patchSettings)
  const [runOn, setRunOn] = useState(false)

  return (
    <div className="hud-root">
      <div className="vignette" />
      <div className="danger-edge" />
      <div className="grain" />
      <FpsChip />

      {/* top-right: cash + wanted stars */}
      <div className="absolute right-3 top-3 flex flex-col items-end sm:right-6 sm:top-5">
        <div className="cash">${hud.cash.toLocaleString()}</div>
        <div className="stars-row">
          {[0, 1, 2, 3, 4].map((i) => (
            <span key={i} className={i < hud.wanted ? 'lit' : ''}>★</span>
          ))}
        </div>
        <div className={`cops-label ${hud.wanted > 0 ? 'hot' : ''}`}>
          {hud.wanted > 0 ? `${hud.cops} UNITS RESPONDING` : 'NO CRIME REPORTED'}
          <div className="ammo-chip" style={{ marginTop: 6, fontSize: 11, letterSpacing: 2, opacity: 0.85 }}>
            {RT.reloadT > 0 ? 'RELOADING…' : `PISTOL ${RT.ammo}/12`}
          </div>
        </div>
      </div>

      {/* top-center: clock + time-of-day switch */}
      <div className="pointer-events-auto absolute left-1/2 top-3 -translate-x-1/2 sm:top-5">
        <div className="clockchip">
          <span className="clock-text">{hud.clock}</span>
          <span className="clock-sep" />
          {([[0, 'DAY'], [3, 'EVE'], [1, 'NIGHT'], [2, 'AUTO']] as const).map(([t, label]) => (
            <button
              key={label}
              className={`segbtn ${settings.timeOfDay === t ? 'active' : ''}`}
              onClick={() => patchSettings({ timeOfDay: t as 0 | 1 | 2 | 3 })}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* bottom-left: bars above minimap */}
      <div className="absolute bottom-3 left-3 sm:bottom-5 sm:left-6">
        <div className="bars">
          <div className="bar bar-hp"><i style={{ width: `${hud.health}%` }} /></div>
          <div className="bar bar-ar"><i style={{ width: `${hud.armor}%` }} /></div>
          <div className="bar bar-st"><i style={{ width: `${hud.stamina}%` }} /></div>
        </div>
        <Minimap />
        <div className="zone-label">{hud.zone}</div>
      </div>

      {/* center-left: mission objective + notifications */}
      <div className="absolute left-3 top-16 flex max-w-sm flex-col gap-2 sm:left-6 sm:top-20">
        {hud.objective && (
          <div className="objective">
            <div className="obj-tag">Objective</div>
            <div className="obj-text">{hud.objective}</div>
          </div>
        )}
        {subs.map((s) => (
          <div key={s.id} className={`sub-item ${s.text.startsWith('DISPATCH') ? 'dispatch' : ''}`}>{s.text}</div>
        ))}
      </div>

      {/* robbery progress */}
      {hud.robProgress >= 0 && (
        <div className="robbar-wrap">
          <div className="robbar-label">EMPTYING THE REGISTER…</div>
          <div className="robbar">
            <div className="robbar-fill" style={{ width: `${hud.robProgress * 100}%` }} />
          </div>
        </div>
      )}

      {/* bottom-right: contextual interaction prompt */}
      {hud.prompt && hud.robProgress < 0 && (
        <div className="absolute bottom-28 right-3 sm:bottom-8 sm:right-6">
          <div className="hud-prompt">
            <span className="kbd">E</span>
            <span className="ml-2">{hud.prompt.replace(/^Hold E — /, '').replace(/^Press E — /, '')}</span>
          </div>
        </div>
      )}

      {/* on-screen controls */}
      <div className="pointer-events-auto absolute bottom-24 right-3 sm:hidden">
        <div className="grid grid-cols-3 grid-rows-2 gap-1.5">
          <MoveButton code="KeyW" label="▲" className="col-start-2 row-start-1" />
          <MoveButton code="KeyA" label="◀" className="col-start-1 row-start-2" />
          <MoveButton code="KeyS" label="▼" className="col-start-2 row-start-2" />
          <MoveButton code="KeyD" label="▶" className="col-start-3 row-start-2" />
        </div>
      </div>

      <div className="pointer-events-auto absolute bottom-4 right-3 flex items-end gap-2 sm:right-6">
        <button
          className={`dpad-btn ${runOn ? 'dpad-active' : ''} !text-[10px] tracking-widest`}
          onPointerDown={(e) => {
            e.preventDefault()
            Input.touchSprint = !Input.touchSprint
            setRunOn(Input.touchSprint)
          }}
        >
          RUN
        </button>
        <button
          className="dpad-btn !text-[10px] tracking-widest"
          onPointerDown={(e) => { e.preventDefault(); press('KeyE') }}
          onPointerUp={() => release('KeyE')}
          onPointerLeave={() => release('KeyE')}
        >
          ACT
        </button>
        <button
          className="dpad-btn !text-[10px] tracking-widest"
          onPointerDown={(e) => { e.preventDefault(); useStore.getState().setPhase('paused') }}
        >
          MENU
        </button>
      </div>
    </div>
  )
}
