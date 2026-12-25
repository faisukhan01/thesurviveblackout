import { create } from 'zustand'

export type Phase = 'menu' | 'howto' | 'settings' | 'playing' | 'paused' | 'dead' | 'summary' | 'ending'
export type Ending = 'DAWN' | 'FIRST_LIGHT' | 'PERFECT_GRID' | 'BLACKOUT'

export interface Settings {
  sensitivity: number
  volume: number
  quality: 0 | 1 | 2 // low / medium / high
  subtitles: boolean
  reducedFlashing: boolean
}

export interface HudState {
  battery: number
  spares: number
  power: number
  caches: number
  cachesTotal: number
  lanterns: number
  fuel: number
  generatorOn: boolean
  prompt: string
  objective: string
  night: number
  showPower: boolean
}

export interface SubtitleUI {
  id: number
  text: string
}

interface Store {
  phase: Phase
  settingsFrom: 'menu' | 'paused'
  settings: Settings
  hud: HudState
  subs: SubtitleUI[]
  ending: Ending | null
  summaryNight: number
  summaryStats: string[]
  hasSave: boolean
  saveNight: number

  setPhase: (p: Phase) => void
  setSettingsFrom: (f: 'menu' | 'paused') => void
  patchSettings: (s: Partial<Settings>) => void
  setHud: (h: Partial<HudState>) => void
  setSubs: (s: SubtitleUI[]) => void
  setSummary: (night: number, stats: string[]) => void
  setEnding: (e: Ending) => void
  refreshSave: () => void
}

const SETTINGS_KEY = 't1p_settings'
const PROGRESS_KEY = 't1p_progress'

export const defaultSettings: Settings = {
  sensitivity: 1,
  volume: 0.8,
  quality: 2,
  subtitles: true,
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

export interface Progress {
  night: number
  endingsSeen: Ending[]
}

export function loadProgress(): Progress {
  try {
    const raw = localStorage.getItem(PROGRESS_KEY)
    if (raw) return JSON.parse(raw) as Progress
  } catch { /* ignore */ }
  return { night: 1, endingsSeen: [] }
}

export function saveProgress(p: Progress) {
  try {
    localStorage.setItem(PROGRESS_KEY, JSON.stringify(p))
  } catch { /* ignore */ }
}

export const useStore = create<Store>()((set) => ({
  phase: 'menu',
  settingsFrom: 'menu',
  settings: loadSettings(),
  hud: {
    battery: 100,
    spares: 1,
    power: 62,
    caches: 0,
    cachesTotal: 3,
    lanterns: 0,
    fuel: 0,
    generatorOn: false,
    prompt: '',
    objective: '',
    night: 1,
    showPower: false,
  },
  subs: [],
  ending: null,
  summaryNight: 1,
  summaryStats: [],
  hasSave: false,
  saveNight: 1,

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
  setSummary: (summaryNight, summaryStats) => set({ summaryNight, summaryStats }),
  setEnding: (ending) => set({ ending }),
  refreshSave: () =>
    set(() => {
      const p = loadProgress()
      return { hasSave: p.night > 1 || p.endingsSeen.length > 0, saveNight: p.night }
    }),
}))

/** Sync settings side-effects (CSS flags) — called from the Game scene. */
export function applySettingsFlags(s: Settings) {
  document.documentElement.dataset.reduced = s.reducedFlashing ? '1' : '0'
}
