import { useState } from 'react'
import { useStore } from '../state/store'
import { Input } from '../systems/input'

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
      onPointerDown={(e) => {
        e.preventDefault()
        press(code)
      }}
      onPointerUp={() => release(code)}
      onPointerLeave={() => release(code)}
      onPointerCancel={() => release(code)}
      onContextMenu={(e) => e.preventDefault()}
    >
      {label}
    </button>
  )
}

/** On-screen movement d-pad + action buttons (work alongside keyboard). */
export default function Hud() {
  const hud = useStore((s) => s.hud)
  const subs = useStore((s) => s.subs)
  const [runOn, setRunOn] = useState(false)

  return (
    <div className="pointer-events-none fixed inset-0 z-20 select-none">
      <div className="vignette" />
      <div className="danger-edge" />
      <div className="grain" />
      <div className="flash-overlay" />

      {/* top-left: night + objective */}
      <div className="absolute left-4 top-3 max-w-md sm:left-5 sm:top-4">
        <div className="hud-label">
          NIGHT {hud.night} <span className="text-white/25">/ 3</span>
        </div>
        <div className="hud-objective">{hud.objective}</div>
        {hud.cachesTotal > 0 && (
          <div className="hud-caches">
            SUPPLY CACHES {hud.caches}/{hud.cachesTotal}
          </div>
        )}
      </div>

      {/* top-right: battery + block power */}
      <div className="absolute right-4 top-3 flex flex-col items-end gap-2 sm:right-5 sm:top-4">
        <div className="hud-card">
          <div className={`hud-label ${hud.battery < 25 ? 'text-red-300/90' : ''}`}>
            FLASHLIGHT {hud.battery}%
          </div>
          <div className="bar">
            <div
              className={`bar-inner ${hud.battery < 25 ? 'low-pulse' : ''}`}
              style={{ width: `${hud.battery}%`, background: 'linear-gradient(90deg,#7a5a2a,#ffb46b)' }}
            />
          </div>
          <div className="hud-sub">
            SPARE CELLS ×{hud.spares} · LANTERNS ×{hud.lanterns}
          </div>
        </div>
        {hud.showPower && (
          <div className="hud-card">
            <div className={`hud-label ${hud.power < 40 ? 'text-red-300/90' : ''}`}>BLOCK POWER {hud.power}%</div>
            <div className="bar">
              <div
                className={`bar-inner ${hud.power < 40 ? 'low-pulse' : ''}`}
                style={{ width: `${hud.power}%`, background: 'linear-gradient(90deg,#0e3a4a,#4dd7ff)' }}
              />
            </div>
            <div className="hud-sub">
              {hud.generatorOn ? 'GENERATOR ONLINE' : 'GENERATOR OFF'} · FUEL {Math.round(hud.fuel)}
            </div>
          </div>
        )}
      </div>

      {/* interaction prompt */}
      {hud.prompt && (
        <div className="absolute bottom-52 left-1/2 -translate-x-1/2 sm:bottom-28 hud-prompt">{hud.prompt}</div>
      )}

      {/* subtitles / event log */}
      <div className="absolute bottom-32 left-1/2 flex max-w-sm -translate-x-1/2 flex-col gap-1 text-center sm:max-w-lg">
        {subs.map((s) => (
          <div key={s.id} className="sub-item">
            {s.text}
          </div>
        ))}
      </div>

      {/* ---------- on-screen controls ---------- */}
      <div className="pointer-events-auto absolute bottom-4 left-4">
        <div className="grid grid-cols-3 grid-rows-2 gap-1.5">
          <MoveButton code="KeyW" label="▲" className="col-start-2 row-start-1" />
          <MoveButton code="KeyA" label="◀" className="col-start-1 row-start-2" />
          <MoveButton code="KeyS" label="▼" className="col-start-2 row-start-2" />
          <MoveButton code="KeyD" label="▶" className="col-start-3 row-start-2" />
        </div>
        <div className="mt-2 text-center text-[9px] tracking-[0.2em] text-white/30">MOVE</div>
      </div>

      <div className="pointer-events-auto absolute bottom-4 right-4 flex items-end gap-2">
        <button
          className={`dpad-btn ${runOn ? 'dpad-active' : ''} !text-[10px] tracking-widest`}
          onPointerDown={(e) => {
            e.preventDefault()
            const next = !Input.touchSprint
            Input.touchSprint = next
            setRunOn(next)
          }}
        >
          RUN
        </button>
        <button
          className="dpad-btn !text-[10px] tracking-widest"
          onPointerDown={(e) => {
            e.preventDefault()
            press('KeyG')
          }}
        >
          LANTERN
        </button>
        <button
          className="dpad-btn !text-[10px] tracking-widest"
          onPointerDown={(e) => {
            e.preventDefault()
            press('KeyE')
          }}
        >
          USE
        </button>
        <button
          className="dpad-btn !text-[10px] tracking-widest"
          onPointerDown={(e) => {
            e.preventDefault()
            press('KeyF')
          }}
        >
          LIGHT
        </button>
      </div>
    </div>
  )
}
