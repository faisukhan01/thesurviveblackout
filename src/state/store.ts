import { create } from 'zustand'

export type Phase = 'menu' | 'howto' | 'settings' | 'credits' | 'playing' | 'paused' | 'busted' | 'results' | 'wasted'
/** 0 = DAY, 1 = NIGHT, 2 = AUTO CYCLE */
export type TimeOfDay = 0 | 1 | 2 | 3 // 0 day · 1 night · 2 auto · 3 evening

export interface Settings {
  sensitivity: number
  volume: number
  quality: 0 | 1 | 2 // low / medium / high
  timeOfDay: TimeOfDay
  minimapRotate: boolean
  reducedFlashing: boolean
}

export interface HudState {
  cash: number
  wanted: number
  cops: number
  clock: string
  zone: string
  prompt: string
  robProgress: number // -1 inactive
  health: number
  armor: number
  stamina: number
  objective: string
}

export interface SubtitleUI { id: number; text: string }

export interface ResultData {
  reward: number
  time: number
  heatPeak: number
}

interface Store {
  phase: Phase
  result: ResultData | null
  setResult: (r: ResultData) => void
  settingsFrom: 'menu' | 'paused'
  settings: Settings
  hud: HudState
  subs: SubtitleUI[]
  bustFine: number
  bestCash: number

  setPhase: (p: Phase) => void
  setSettingsFrom: (f: 'menu' | 'paused') => void
  patchSettings: (s: Partial<Settings>) => void
  setHud: (h: Partial<HudState>) => void
  setSubs: (s: SubtitleUI[]) => void
  setBust: (fine: number) => void
  setBestCash: (c: number) => void
}

const SETTINGS_KEY = 't1p_settings_v3'
const STATS_KEY = 't1p_stats_v3'

export const defaultSettings: Settings = {
  sensitivity: 1,
  volume: 0.8,
  quality: 2,
  timeOfDay: 1,
  minimapRotate: false,
  reducedFlashing: false,
}

function loadSettings(): Settings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY)
    if (raw) return { ...defaultSettings, ...JSON.parse(raw) }
  } catch { /* ignore */ }
  return { ...defaultSettings }
}

export function saveSettings(s: Settings) {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(s))
  } catch { /* ignore */ }
}

export function loadBest(): number {
  try {
    return Number(localStorage.getItem(STATS_KEY) || 0)
  } catch { return 0 }
}

export function saveBest(c: number) {
  try { localStorage.setItem(STATS_KEY, String(c)) } catch { /* ignore */ }
}

export const useStore = create<Store>()((set) => ({
  phase: 'menu',
  result: null,
  setResult: (r) => set({ result: r }),
  settingsFrom: 'menu',
  settings: loadSettings(),
  hud: {
    cash: 350,
    wanted: 0,
    cops: 0,
    clock: '02:14 AM',
    zone: 'CIVIC PLAZA',
    prompt: '',
    robProgress: -1,
    health: 100,
    armor: 0,
    stamina: 100,
    objective: '',
  },
  subs: [],
  bustFine: 0,
  bestCash: loadBest(),

  setPhase: (p) => set({ phase: p }),
  setSettingsFrom: (f) => set({ settingsFrom: f }),
  patchSettings: (s) =>
    set((st) => {
      const settings = { ...st.settings, ...s }
      saveSettings(settings)
      return { settings }
    }),
  setHud: (h) => set((st) => ({ hud: { ...st.hud, ...h } })),
  setSubs: (subs) => set({ subs }),
  setBust: (fine) => set({ bustFine: fine }),
  setBestCash: (c) => set({ bestCash: c }),
}))

export function applySettingsFlags(s: Settings) {
  document.documentElement.dataset.tod = String(s.timeOfDay)
}
