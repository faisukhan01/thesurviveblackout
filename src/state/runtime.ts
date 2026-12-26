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
  fireT?: number
  hp?: number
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
  fireT: number
  animT: number
  down: boolean
  downT: number
  strafe: number
  strafeT: number
}

/** Rival gang member — red-jacketed hostile that roams a block and shoots on sight. */
export interface GangRT extends FootCopRT {
  hp: number
  corners: { x: number; z: number }[]
  ci: number
  aggro: boolean
}

export interface ApcRT {
  x: number
  z: number
  yaw: number
  speed: number
  a: number
  b: number
  t: number
  hp: number
  burn: boolean
  burnT: number
  fireT: number
  burstT: number
  burstN: number
  turretYaw: number
  engineT: number
}

export interface Tracer {
  x1: number
  y1: number
  z1: number
  x2: number
  y2: number
  z2: number
  life: number
  hue: number // 0 warm (player) · 1 cold (police)
}

export interface Spark {
  x: number
  y: number
  z: number
  life: number
  big: number
}

export interface SmokeFX {
  x: number
  y: number
  z: number
  life: number
  max: number
  big: number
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
  camPitch: 0.04,
  charYaw: Math.PI,
  animState: 'idle' as 'idle' | 'walk' | 'run',
  moving: false,
  sprint: false,
  stepT: 0,

  // gunfight
  aiming: false,
  fireCd: 0,
  ammo: 12,
  reloadT: 0,
  muzzleT: 0,
  gunKick: 0,
  hurtT: 0,
  introT: 0, // >0 = spawn-in-action forced sprint
  introYaw: 0,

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
  apcs: [] as ApcRT[],
  peds: [] as PedRT[],
  gangs: [] as GangRT[],
  tracers: [] as Tracer[],
  sparks: [] as Spark[],
  smokes: [] as SmokeFX[],
  kills: 0,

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

export function resetCity(full = false, action = false) {
  RT.px = CITY.spawn.x
  RT.pz = CITY.spawn.z
  RT.vx = 0
  RT.vz = 0
  RT.camYaw = 0.6
  RT.camPitch = 0.04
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

  // ---- traffic (bustling streets) ----
  RT.traffic = []
  for (let i = 0; i < 22; i++) {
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
  for (let i = 0; i < 3; i++) {
    const a = (i * 5 + 1) % ROAD_NODES.length
    const neighbors = neighborsOf(a)
    const b = neighbors[Math.floor(rand(Math.random) * neighbors.length)]
    RT.copCars.push({
      x: ROAD_NODES[a].x, z: ROAD_NODES[a].z, yaw: 0,
      speed: 8, a, b, t: rand(Math.random), chasing: false,
    })
  }

  // ---- pedestrians (busy sidewalks) ----
  RT.peds = []
  const loopCenters = [
    [-44, 0], [0, -44], [44, 0], [0, 44], [44, -44], [44, 44], [-44, 44], [-44, -44],
  ]
  for (let i = 0; i < 26; i++) {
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
  RT.apcs = []
  RT.tracers = []
  RT.sparks = []
  RT.smokes = []
  RT.kills = 0

  // ---- rival gangs: red hostiles roaming the blocks ----
  spawnGangs()
  RT.ammo = 12
  RT.reloadT = 0
  RT.fireCd = 0
  RT.muzzleT = 0
  RT.hurtT = 0
  RT.zone = zoneName(RT.px, RT.pz)

  // ---- spawn-in-action: the city is already hunting you ----
  if (action) {
    RT.wanted = 3
    RT.introT = 6.5
    RT.introYaw = RT.camYaw
    const fx = -Math.sin(RT.camYaw)
    const fz = -Math.cos(RT.camYaw)
    const near = (dx: number, dz: number) => ({
      x: Math.max(-70, Math.min(70, RT.px + fx * dz + -fz * dx)),
      z: Math.max(-70, Math.min(70, RT.pz + fz * dz + fx * dx)),
    })
    // foot units: two ahead cutting off, two behind
    for (const [sx, sz] of [[6, 20], [-6, 20], [5, -24], [-5, -26]]) {
      const p = near(sx, sz)
      RT.footCops.push({ x: p.x, z: p.z, yaw: 0, speed: 4.6 + Math.random() * 0.8, fireT: 1.1 + Math.random() * 1.2, animT: Math.random() * 6, down: false, downT: 0, strafe: Math.random() < 0.5 ? 1 : -1, strafeT: 2 })
    }
    // pursuit cruisers: one tailing, one blocking ahead
    const tail = near(0, -26)
    const block = near(4, 34)
    for (const [p, node] of [[tail, nearestNode(tail.x, tail.z)], [block, nearestNode(block.x, block.z)]] as const) {
      RT.copCars.push({ x: p.x, z: p.z, yaw: 0, speed: 12.5, a: node, b: node, t: 0, chasing: true })
    }
    // SWAT APC — the tank
    const ap = near(10, -40)
    const an = nearestNode(ap.x, ap.z)
    RT.apcs.push({ x: ap.x, z: ap.z, yaw: 0, speed: 8.5, a: an, b: an, t: 0, hp: 520, burn: false, burnT: 0, fireT: 3.2, burstT: 0, burstN: 0, turretYaw: 0, engineT: 0 })
    pushSub('DISPATCH: Shots fired, shots fired — all units converge!')
  }
}

/** Seed the city with red gang rivals spread across the sidewalk loops. */
function spawnGangs() {
  RT.gangs = []
  const centers = [
    [-44, 0], [0, -44], [44, 0], [0, 44], [44, -44], [44, 44], [-44, 44], [-44, -44],
  ]
  for (let i = 0; i < 9; i++) {
    const c = centers[i % centers.length]
    const corners = blockLoop(c[0], c[1], 13.6 + rand(Math.random) * 1.2)
    const ci = Math.floor(rand(Math.random) * 4)
    const start = corners[ci]
    RT.gangs.push({
      x: start.x + rand(Math.random) * 3, z: start.z + rand(Math.random) * 3,
      yaw: 0, speed: 3.6 + rand(Math.random) * 0.8,
      fireT: 1 + rand(Math.random) * 1.5, animT: rand(Math.random) * 6,
      down: false, downT: 0, strafe: rand(Math.random) < 0.5 ? 1 : -1, strafeT: 2,
      hp: 42, corners, ci, aggro: false,
    })
  }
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
