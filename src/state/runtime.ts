import { CITY, ROAD_NODES, nearestNode, zoneName } from '../systems/worldgen'

/** Mutable per-frame runtime state for the CRIME CITY loop. */

export interface TrafficRT {
  x: number
  z: number
  yaw: number
  speed: number
  a: number
  b: number
  t: number
  model: 0 | 1 | 2
}

export interface CopCarRT {
  x: number
  z: number
  yaw: number
  speed: number
  a: number
  b: number
  t: number
  chasing: boolean
}

export interface PedRT {
  x: number
  z: number
  yaw: number
  speed: number
  /** sidewalk loop of a block: rect corners */
  corners: { x: number; z: number }[]
  ci: number
  idleT: number
  fleeing: boolean
}

export interface FootCopRT {
  x: number
  z: number
  yaw: number
  speed: number
}

export interface Subtitle { id: number; text: string; t: number }

export const RT = {
  // day/night
  dayT: 0.25, // 0..1 cycle position (auto mode)
  nightBlend: 1, // 0 = day, 1 = night (smoothed)
  clock: '02:14 AM',

  // player
  px: CITY.spawn.x,
  pz: CITY.spawn.z,
  vx: 0,
  vz: 0,
  camYaw: 0.6,
  camPitch: 0.14,
  charYaw: Math.PI,
  animState: 'idle' as 'idle' | 'walk' | 'run',
  moving: false,
  sprint: false,
  stepT: 0,

  // crime economy
  cash: 350,
  wanted: 0,
  heatT: 0, // time since cops last had a bead on you
  arrestT: 0,
  bustFlag: false,
  busts: 0,
  jobsDone: 0,

  // robbery channel
  robT: 0,
  robShop: null as string | null,
  shopCd: new Map<string, number>(),
  prompt: '',
  robProgress: -1, // -1 = inactive, else 0..1

  // world systems
  traffic: [] as TrafficRT[],
  copCars: [] as CopCarRT[],
  footCops: [] as FootCopRT[],
  peds: [] as PedRT[],

  // survival
  health: 100,
  armor: 0,
  stamina: 100,

  // vehicles
  driving: null as null | {
    model: 0 | 1 | 2
    x: number
    z: number
    yaw: number
    speed: number
    health: number
    parkedIndex: number
  },
  occupied: new Set<number>(),

  // mission / police markers
  lastSeen: null as { x: number; z: number } | null,
  mission: null as null | {
    x: number
    z: number
    stage: 'goto' | 'register' | 'escape' | 'safehouse'
    t0: number
    heatPeak: number
  },
  objective: '',

  // HUD helpers
  zone: 'CIVIC PLAZA',
  subs: [] as Subtitle[],
  subId: 1,
}

export function pushSub(text: string) {
  RT.subs.push({ id: RT.subId++, text, t: performance.now() / 1000 })
  if (RT.subs.length > 6) RT.subs.shift()
}

// debug/testing hook (harmless in production)
;(window as unknown as { RT?: typeof RT }).RT = RT
;(window as unknown as { CITY?: unknown }).CITY = CITY

/** Sidewalk loop corners for a block (rect at the middle of the sidewalk band). */
function blockLoop(cx: number, cz: number, r = 14.4) {
  return [
    { x: cx - r, z: cz - r },
    { x: cx + r, z: cz - r },
    { x: cx + r, z: cz + r },
    { x: cx - r, z: cz + r },
  ]
}

export function resetCity(full = false) {
  RT.px = CITY.spawn.x
  RT.pz = CITY.spawn.z
  RT.vx = 0
  RT.vz = 0
  RT.camYaw = 0.6
  RT.camPitch = 0.14
  RT.charYaw = Math.PI
  RT.animState = 'idle'
  RT.wanted = 0
  RT.heatT = 0
  RT.arrestT = 0
  RT.bustFlag = false
  RT.robT = 0
  RT.robShop = null
  RT.robProgress = -1
  RT.prompt = ''
  RT.subs.length = 0
  RT.shopCd.clear()
  RT.health = 100
  RT.stamina = 100
  RT.lastSeen = null
  RT.mission = null
  RT.objective = ''
  RT.driving = null
  RT.occupied.clear()
  if (full) {
    RT.cash = 350
    RT.busts = 0
    RT.jobsDone = 0
    RT.dayT = 0.85 // start at night
    RT.nightBlend = 1
  }

  // ---- traffic ----
  RT.traffic = []
  for (let i = 0; i < 8; i++) {
    const a = (i * 7 + 3) % ROAD_NODES.length
    const neighbors = neighborsOf(a)
    const b = neighbors[Math.floor(rand(Math.random) * neighbors.length)]
    RT.traffic.push({
      x: ROAD_NODES[a].x, z: ROAD_NODES[a].z, yaw: 0,
      speed: rand(Math.random) * 3.5 + 6.5,
      a, b, t: rand(Math.random), model: Math.floor(rand(Math.random) * 3) as 0 | 1 | 2,
    })
  }

  // ---- police patrol cars ----
  RT.copCars = []
  for (let i = 0; i < 2; i++) {
    const a = (i * 5 + 1) % ROAD_NODES.length
    const neighbors = neighborsOf(a)
    const b = neighbors[Math.floor(rand(Math.random) * neighbors.length)]
    RT.copCars.push({
      x: ROAD_NODES[a].x, z: ROAD_NODES[a].z, yaw: 0,
      speed: 8, a, b, t: rand(Math.random), chasing: false,
    })
  }

  // ---- pedestrians ----
  RT.peds = []
  const loopCenters = [
    [-44, 0], [0, -44], [44, 0], [0, 44], [44, -44], [44, 44], [-44, 44],
  ]
  for (let i = 0; i < 10; i++) {
    const c = loopCenters[i % loopCenters.length]
    const corners = blockLoop(c[0], c[1], 14.2 + rand(Math.random) * 0.8)
    const ci = Math.floor(rand(Math.random) * 4)
    const start = corners[ci]
    RT.peds.push({
      x: start.x + rand(Math.random) * 2, z: start.z + rand(Math.random) * 2,
      yaw: 0, speed: 1.15 + rand(Math.random) * 0.5,
      corners, ci, idleT: 0, fleeing: false,
    })
  }

  RT.footCops = []
  RT.zone = zoneName(RT.px, RT.pz)
}

function rand(r: () => number) {
  return r()
}

export function neighborsOf(node: number): number[] {
  void nearestNode
  const n = 4
  const cx = Math.floor(node / n)
  const cz = node % n
  const out: number[] = []
  if (cx > 0) out.push(node - n)
  if (cx < n - 1) out.push(node + n)
  if (cz > 0) out.push(node - 1)
  if (cz < n - 1) out.push(node + 1)
  return out
}

/** Direction from node a to node b as yaw (three.js: atan2(dx, dz)). */
export function yawAB(a: number, b: number): number {
  const dx = ROAD_NODES[b].x - ROAD_NODES[a].x
  const dz = ROAD_NODES[b].z - ROAD_NODES[a].z
  return Math.atan2(dx, dz)
}
