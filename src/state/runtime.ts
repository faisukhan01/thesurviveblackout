import * as THREE from 'three'
import { WORLD, type V2 } from '../systems/worldgen'

/** Mutable per-frame runtime state. Systems mutate this directly (hot path);
 * UI reads it through a throttled sync into the zustand store. */

export type WatcherState = 'dormant' | 'patrol' | 'investigate' | 'hunt' | 'retreat'

export interface WatcherRT {
  pos: THREE.Vector3
  target: THREE.Vector3
  faceYaw: number
  state: WatcherState
  wanderT: number
  senseT: number
  loseT: number
  active: boolean
  spawnIdx: number
}

export type PickupType = 'battery' | 'lantern' | 'fuel' | 'cache'
export interface PickupRT {
  type: PickupType
  x: number
  z: number
  active: boolean
}

export interface Subtitle {
  id: number
  text: string
  t: number
}

export interface NightConfig {
  length: number
  startPower: number
  drain: number // block power %/s while generator off
  watchers: number
  objective: string
  intro: string
}

export const NIGHTS: NightConfig[] = [
  {
    length: 240,
    startPower: 62,
    drain: 0,
    watchers: 1,
    objective: 'Recover 3 supply caches — survive until 06:00',
    intro: 'Night 1 — Learn the Dark. The grid trickles. Green beacons mark abandoned supply caches.',
  },
  {
    length: 240,
    startPower: 58,
    drain: 0.13,
    watchers: 2,
    objective: 'Keep Block Power ≥ 40% until dawn — feed the generator',
    intro: 'Night 2 — Feed the Block. Power is bleeding out. The generator roars, and everything hears it.',
  },
  {
    length: 260,
    startPower: 54,
    drain: 0.17,
    watchers: 3,
    objective: 'The storm is here. Hold the block — or the dark wins.',
    intro: 'Night 3 — The 1%. Storm over the dead city. Something counts your streetlamps.',
  },
]

export const RT = {
  // run state
  night: 1,
  nightTime: 0,
  running: false,

  // player (third person: character pos + orbit camera)
  px: WORLD.spawn.x,
  pz: WORLD.spawn.z,
  vx: 0,
  vz: 0,
  camYaw: 0.6,
  camPitch: 0.14,
  charYaw: Math.PI,
  animState: 'idle' as 'idle' | 'walk' | 'run' | 'crouch',
  stepT: 0,
  crouch: false,
  sprint: false,
  moving: false,

  // light economy
  battery: 100,
  spareBatteries: 1,
  flashOn: false,
  flashFlicker: 1,
  lanterns: 0,
  fuel: 0,

  // block power / generator
  blockPower: 62,
  generatorOn: false,
  generatorFuel: 45,
  cachesFound: 0,

  // narrative flags
  phoneRinging: false,
  phoneRingT: 0,
  phoneAnswered: false,
  radioUsed: false,
  codeRevealed: false,
  kioskLooted: false,
  kioskOpenLooted: false,
  radiosDecodedAll: false,

  // thrown decoy lantern
  lanternThrown: { active: false, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, t: 0 },

  // world systems
  lampGroupsLit: [true, false, false, false] as boolean[],
  pickups: [] as PickupRT[],
  watchers: [] as WatcherRT[],
  noise: [] as { x: number; z: number; r: number }[],

  // atmosphere / tension
  threat: 0,
  windowFlash: 0,
  lightning: 0,
  silence: 0,

  // stats
  deaths: 0,
  nightDeaths: 0,
  batteriesUsed: 0,
  incidentsSurvived: 0,

  prompt: '',
  caughtFlag: false,
  dawnFlag: false,
  subs: [] as Subtitle[],
  subId: 1,

  // transient per-frame timers
  lowBatWarned: false,
  reloadT: 0,
  radioT: 0,
}

export function pushSub(text: string) {
  RT.subs.push({ id: RT.subId++, text, t: performance.now() / 1000 })
  if (RT.subs.length > 6) RT.subs.shift()
}

export function emitNoise(x: number, z: number, r: number) {
  if (RT.noise.length < 24) RT.noise.push({ x, z, r })
}

function mkWatcher(spawnIdx: number): WatcherRT {
  const s = WORLD.watcherSpawns[spawnIdx]
  return {
    pos: new THREE.Vector3(s.x, 0, s.z),
    target: new THREE.Vector3(s.x, 0, s.z),
    faceYaw: 0,
    state: 'dormant',
    wanderT: 0,
    senseT: 0,
    loseT: 0,
    active: true,
    spawnIdx,
  }
}

export function resetNight(night: number, battery: number) {
  const cfg = NIGHTS[night - 1]
  RT.night = night
  RT.nightTime = 0
  RT.running = true

  RT.px = WORLD.spawn.x
  RT.pz = WORLD.spawn.z
  RT.vx = 0
  RT.vz = 0
  RT.camYaw = 0.6
  RT.camPitch = 0.14
  RT.charYaw = Math.PI
  RT.animState = 'idle'
  RT.stepT = 0
  RT.crouch = false
  RT.sprint = false

  RT.battery = battery
  RT.flashOn = false
  RT.flashFlicker = 1
  if (night === 1) {
    RT.spareBatteries = 1
    RT.lanterns = 0
    RT.fuel = 0
    RT.deaths = 0
    RT.batteriesUsed = 0
    RT.incidentsSurvived = 0
    RT.radiosDecodedAll = false
  }

  RT.blockPower = cfg.startPower
  RT.generatorOn = false
  RT.generatorFuel = night === 1 ? 0 : 40
  RT.cachesFound = 0

  RT.phoneRinging = false
  RT.phoneRingT = 0
  RT.phoneAnswered = night > 1
  RT.radioUsed = false
  RT.codeRevealed = night > 1
  RT.kioskLooted = night > 1
  RT.kioskOpenLooted = night > 1

  RT.lanternThrown.active = false
  RT.lampGroupsLit = [true, night >= 2, false, false]
  RT.pickups = collectPickups(night)
  RT.watchers = []
  for (let i = 0; i < cfg.watchers; i++) RT.watchers.push(mkWatcher(i))
  RT.noise.length = 0

  RT.threat = 0
  RT.windowFlash = 0
  RT.lightning = 0
  RT.silence = 0
  RT.nightDeaths = 0
  RT.prompt = ''
  RT.caughtFlag = false
  RT.dawnFlag = false
  RT.subs.length = 0
  RT.lowBatWarned = false
  RT.reloadT = 0
  RT.radioT = 0
}

function collectPickups(night: number): PickupRT[] {
  const out: PickupRT[] = []
  const add = (type: PickupType, p: V2) => out.push({ type, x: p.x, z: p.z, active: true })
  if (night === 1) {
    WORLD.caches.forEach((p) => add('cache', p))
    WORLD.batteries.forEach((p) => add('battery', p))
    WORLD.lanterns.forEach((p) => add('lantern', p))
  } else {
    WORLD.batteries.forEach((p) => add('battery', p))
    WORLD.lanterns.forEach((p) => add('lantern', p))
    WORLD.fuels.forEach((p) => add('fuel', p))
    if (night === 3) WORLD.caches.forEach((p) => add('cache', p))
  }
  return out
}

/** Battery carried into the next night (min 40 so the player is never helpless). */
export function batteryCarryOver() {
  return Math.max(40, Math.min(100, RT.battery))
}
