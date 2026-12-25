import { useStore } from '../state/store'

export default function Hud() {
  const hud = useStore((s) => s.hud)
  const subs = useStore((s) => s.subs)

  return (
    <div className="pointer-events-none fixed inset-0 z-20 select-none">
      <div className="vignette" />
      <div className="danger-edge" />
      <div className="grain" />
      <div className="flash-overlay" />

      {/* top-left: night + objective */}
      <div className="absolute left-5 top-4 max-w-md">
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
      <div className="absolute right-5 top-4 flex flex-col items-end gap-2">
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
        <div className="absolute bottom-24 left-1/2 -translate-x-1/2 hud-prompt">{hud.prompt}</div>
      )}

      {/* subtitles / event log */}
      <div className="absolute bottom-5 left-5 flex max-w-lg flex-col gap-1">
        {subs.map((s) => (
          <div key={s.id} className="sub-item">
            {s.text}
          </div>
        ))}
      </div>
    </div>
  )
}
