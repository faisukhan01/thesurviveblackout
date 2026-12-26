import { useEffect, useRef, useState } from 'react'
import { useStore } from '../state/store'
import { Input } from '../systems/input'
import { CITY } from '../systems/worldgen'
import { RT } from '../state/runtime'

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

/** GTA-style round minimap: roads, blips, player arrow. */
function Minimap() {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const cv = ref.current
    if (!cv) return
    const ctx = cv.getContext('2d')!
    const S = 352 // canvas pixels (CSS scales to clamp())
    cv.width = S
    cv.height = S
    const WORLD = CITY.bound * 2
    const w2c = (v: number) => ((v + CITY.bound) / WORLD) * S
    let raf = 0
    const draw = () => {
      const b = RT.nightBlend
      ctx.clearRect(0, 0, S, S)
      ctx.fillStyle = b > 0.5 ? '#0a111c' : '#14315c'
      ctx.fillRect(0, 0, S, S)
      // blocks
      for (const c of CITY.blockCenters) {
        ctx.fillStyle = b > 0.5 ? '#111a28' : '#1d3f6e'
        ctx.fillRect(w2c(c.x - 16.2), w2c(c.z - 16.2), (32.4 / WORLD) * S, (32.4 / WORLD) * S)
      }
      // roads
      ctx.strokeStyle = b > 0.5 ? '#2c3c54' : '#3e6fb4'
      ctx.lineWidth = (12 / WORLD) * S
      for (const r of CITY.roadCoords) {
        ctx.beginPath(); ctx.moveTo(w2c(r), 0); ctx.lineTo(w2c(r), S); ctx.stroke()
        ctx.beginPath(); ctx.moveTo(0, w2c(r)); ctx.lineTo(S, w2c(r)); ctx.stroke()
      }
      // traffic
      ctx.fillStyle = '#8fa3bd'
      for (const t of RT.traffic) {
        ctx.fillRect(w2c(t.x) - 1.5, w2c(t.z) - 1.5, 3, 3)
      }
      // shops
      for (const s of CITY.shops) {
        ctx.fillStyle = RT.shopCd.has(s.id) ? '#5c6a78' : '#59d98c'
        ctx.beginPath()
        ctx.arc(w2c(s.x), w2c(s.z), 4.2, 0, Math.PI * 2)
        ctx.fill()
      }
      // cop cars (blue/red flash)
      const flash = Math.sin(performance.now() / 160) > 0
      for (const c of RT.copCars) {
        ctx.fillStyle = RT.wanted > 0 ? (flash ? '#ff5a5a' : '#5a9dff') : '#5a9dff'
        ctx.beginPath()
        ctx.arc(w2c(c.x), w2c(c.z), 5, 0, Math.PI * 2)
        ctx.fill()
      }
      // foot cops
      for (const c of RT.footCops) {
        ctx.fillStyle = '#3e7bff'
        ctx.beginPath()
        ctx.arc(w2c(c.x), w2c(c.z), 3.4, 0, Math.PI * 2)
        ctx.fill()
      }
      // player arrow
      const px = w2c(RT.px)
      const pz = w2c(RT.pz)
      ctx.save()
      ctx.translate(px, pz)
      ctx.rotate(-RT.charYaw + Math.PI)
      ctx.fillStyle = '#ffffff'
      ctx.beginPath()
      ctx.moveTo(0, -8)
      ctx.lineTo(6, 7)
      ctx.lineTo(0, 3.6)
      ctx.lineTo(-6, 7)
      ctx.closePath()
      ctx.fill()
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

/** GTA-style crime HUD. */
export default function Hud() {
  const hud = useStore((s) => s.hud)
  const subs = useStore((s) => s.subs)
  const settings = useStore((s) => s.settings)
  const patchSettings = useStore((s) => s.patchSettings)
  const [runOn, setRunOn] = useState(false)
  void RT

  return (
    <div className="pointer-events-none fixed inset-0 z-20 select-none">
      <div className="vignette" />
      <div className="danger-edge" />
      <div className="grain" />

      {/* top-right: cash + wanted stars */}
      <div className="absolute right-3 top-3 flex flex-col items-end gap-1 sm:right-5 sm:top-4">
        <div className="money">${hud.cash.toLocaleString()}</div>
        <div className="stars-row">
          {[0, 1, 2, 3, 4].map((i) => (
            <span key={i} className={i < hud.wanted ? 'lit' : ''}>★</span>
          ))}
        </div>
        <div className={`cops-label ${hud.wanted > 0 ? 'hot' : ''}`}>
          {hud.wanted > 0 ? `${hud.cops} UNITS RESPONDING` : 'NO CRIME REPORTED'}
        </div>
      </div>

      {/* top-center: clock + time-of-day quick switch */}
      <div className="pointer-events-auto absolute left-1/2 top-3 -translate-x-1/2 sm:top-4">
        <div className="clockchip">
          <span className="clock-text">{hud.clock}</span>
          <span className="clock-sep" />
          {([0, 1, 2] as const).map((t) => (
            <button
              key={t}
              className={`segbtn ${settings.timeOfDay === t ? 'active' : ''}`}
              onClick={() => patchSettings({ timeOfDay: t })}
            >
              {t === 0 ? 'DAY' : t === 1 ? 'NIGHT' : 'AUTO'}
            </button>
          ))}
        </div>
      </div>

      {/* bottom-left: minimap */}
      <div className="absolute bottom-3 left-3 sm:bottom-5 sm:left-5">
        <Minimap />
        <div className="zone-label">{hud.zone}</div>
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

      {/* interaction prompt */}
      {hud.prompt && hud.robProgress < 0 && (
        <div className="absolute bottom-28 left-1/2 -translate-x-1/2 sm:bottom-32">
          <div className="hud-prompt">
            <span className="kbd">E</span> <span className="ml-2">{hud.prompt.replace(/^Hold E — /, '')}</span>
          </div>
        </div>
      )}

      {/* subtitles */}
      <div className="absolute bottom-14 left-1/2 flex max-w-sm -translate-x-1/2 flex-col gap-1 text-center sm:max-w-lg">
        {subs.map((s) => (
          <div key={s.id} className="sub-item">{s.text}</div>
        ))}
      </div>

      {/* ---------- on-screen controls ---------- */}
      <div className="pointer-events-auto absolute bottom-24 right-3 sm:bottom-6 sm:right-auto sm:left-1/2 sm:translate-x-24">
        <div className="grid grid-cols-3 grid-rows-2 gap-1.5 sm:hidden">
          <MoveButton code="KeyW" label="▲" className="col-start-2 row-start-1" />
          <MoveButton code="KeyA" label="◀" className="col-start-1 row-start-2" />
          <MoveButton code="KeyS" label="▼" className="col-start-2 row-start-2" />
          <MoveButton code="KeyD" label="▶" className="col-start-3 row-start-2" />
        </div>
        <div className="mt-2 hidden text-center text-[9px] tracking-[0.2em] text-white/30 sm:block">WASD MOVE</div>
      </div>

      <div className="pointer-events-auto absolute bottom-4 right-3 flex items-end gap-2 sm:right-5">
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
          ROB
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
