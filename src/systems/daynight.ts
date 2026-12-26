import { RT } from '../state/runtime'
import { useStore, type TimeOfDay } from '../state/store'

const CYCLE = 300 // seconds for a full day+night loop in AUTO
const CLOCK_STRINGS = 24 * 60 // minutes

function fmtClock(minOfDay: number, night: boolean): string {
  const h24 = Math.floor(minOfDay / 60) % 24
  const m = Math.floor(minOfDay % 60)
  const ampm = h24 < 12 ? 'AM' : 'PM'
  const h = h24 % 12 === 0 ? 12 : h24 % 12
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')} ${ampm} · ${night ? 'NIGHT' : 'DAY'}`
}

/** Day / Night / Auto lighting state machine. RT.nightBlend drives the world. */
export function updateDayNight(dt: number) {
  const tod: TimeOfDay = useStore.getState().settings.timeOfDay
  let target = 1
  if (tod === 0) {
    target = 0
    RT.clock = '12:40 PM · DAY'
  } else if (tod === 1) {
    target = 1
    RT.clock = '02:14 AM · NIGHT'
  } else if (tod === 3) {
    // golden-hour evening — the reference-board look
    target = 0.52
    RT.clock = '06:30 PM · EVENING'
  } else {
    RT.dayT = (RT.dayT + dt / CYCLE) % 1
    // day -> sunset -> evening hold -> night -> dawn (cinematic ramp)
    const t = RT.dayT
    if (t < 0.38) {
      target = 0
      const min = 420 + (t / 0.38) * 390 // 7:00 -> 13:30
      RT.clock = fmtClock(min, false)
    } else if (t < 0.5) {
      target = ((t - 0.38) / 0.12) * 0.52
      const min = 780 + ((t - 0.38) / 0.12) * 255 // 13:30 -> 17:45
      RT.clock = fmtClock(min, false)
    } else if (t < 0.62) {
      target = 0.52
      const min = 1035 + ((t - 0.5) / 0.12) * 75 // 17:45 -> 19:00
      RT.clock = fmtClock(min, false)
    } else if (t < 0.72) {
      target = 0.52 + ((t - 0.62) / 0.1) * 0.48
      const min = 1110 + ((t - 0.62) / 0.1) * 60 // 19:00 -> 20:00
      RT.clock = fmtClock(min, false)
    } else if (t < 0.93) {
      target = 1
      const min = 1200 + ((t - 0.72) / 0.21) * 510 // 20:00 -> 04:30
      RT.clock = fmtClock(min % CLOCK_STRINGS, true)
    } else {
      target = 1 - (t - 0.93) / 0.07
      const min = (1650 + ((t - 0.93) / 0.07) * 90) % CLOCK_STRINGS // 04:30 -> 06:00
      RT.clock = fmtClock(min, false)
    }
  }
  RT.nightBlend += (target - RT.nightBlend) * Math.min(1, dt * 1.4)
}
