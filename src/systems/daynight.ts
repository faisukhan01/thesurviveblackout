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
  } else {
    RT.dayT = (RT.dayT + dt / CYCLE) % 1
    // 0..0.55 day, 0.55..1 night with smooth ramps
    const t = RT.dayT
    if (t < 0.55) {
      target = t < 0.52 ? 0 : (t - 0.52) / 0.03
      const min = 420 + (t / 0.55) * 540 // 7:00 -> 16:00
      RT.clock = fmtClock(min, false)
    } else {
      const nt = (t - 0.55) / 0.45
      target = nt < 0.94 ? 1 : 1 - (nt - 0.94) / 0.06
      const min = 960 + nt * 540 // 16:00 -> 01:00
      RT.clock = fmtClock(min % CLOCK_STRINGS, true)
    }
  }
  RT.nightBlend += (target - RT.nightBlend) * Math.min(1, dt * 1.4)
}
