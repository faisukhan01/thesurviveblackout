import { mulberry32, rand } from '../lib/rng'

/**
 * CRIME CITY — V3.0 open-city layout.
 * 3x3 blocks, 4x4 road grid with a lane graph for traffic, sidewalk shops,
 * plaza + park, parked cars, lamps, traffic lights and world bounds.
 * All building/prop MESHES come from Blender-generated GLBs (see scripts/blen/).
 */

export interface V2 { x: number; z: number }
export interface AABB { x: number; z: number; hw: number; hd: number; h?: number }

export type BuildingModel = 'tower' | 'office_mid' | 'apartment' | 'block_shop' | 'hotel' | 'cafe'
export interface BuildingDef {
  x: number
  z: number
  model: BuildingModel
  w: number
  d: number
  h: number
}
export interface Tree {
  x: number
  z: number
}
export interface Bench {
  x: number
  z: number
  rot: 0 | 1
}

export interface ShopDef {
  id: string
  name: string
  color: string
  cash: number
  /** stall center (on the sidewalk band, back against the building zone) */
  x: number
  z: number
  /** 0:+Z  1:+X  2:-Z  3:-X (direction the counter faces, toward the road) */
  facing: 0 | 1 | 2 | 3
  /** robbery interaction point (front of the counter) */
  robX: number
  robZ: number
}

export interface ParkedCar { x: number; z: number; yaw: number; model: 0 | 1 | 2 }
export interface PropDef { x: number; z: number; rotY: number }

export interface City {
  roadCoords: number[]
  roadHalf: number
  bound: number
  buildings: BuildingDef[]
  shops: ShopDef[]
  parked: ParkedCar[]
  lamps: PropDef[]
  tlights: PropDef[]
  trees: PropDef[]
  benches: PropDef[]
  hydrants: PropDef[]
  bins: PropDef[]
  busstops: PropDef[]
  kiosks: PropDef[]
  dumpsters: PropDef[]
  cones: PropDef[]
  mailboxes: PropDef[]
  upoles: PropDef[]
  barriers: PropDef[]
  palms: PropDef[]
  neons0: PropDef[]
  neons1: PropDef[]
  neons2: PropDef[]
  plaza: { fountain: V2 }
  parkCenter: V2
  spawn: V2
  safehouse: V2
  colliders: AABB[]
  blockCenters: V2[]
}

const MODEL_SIZE: Record<BuildingModel, [number, number, number]> = {
  tower: [16, 28.2, 16],
  office_mid: [14, 16.2, 12],
  apartment: [12, 13.2, 11],
  block_shop: [18, 7.2, 10],
  hotel: [13, 22.2, 13],
  cafe: [10, 4.2, 8],
}

function generate(): City {
  const rng = mulberry32(20261225)
  const roadCoords = [-66, -22, 22, 66]
  const roadHalf = 6
  const bound = 84

  const buildings: BuildingDef[] = []
  const shops: ShopDef[] = []
  const parked: ParkedCar[] = []
  const lamps: PropDef[] = []
  const tlights: PropDef[] = []
  const trees: PropDef[] = []
  const benches: PropDef[] = []
  const hydrants: PropDef[] = []
  const bins: PropDef[] = []
  const busstops: PropDef[] = []
  const kiosks: PropDef[] = []
  const dumpsters: PropDef[] = []
  const cones: PropDef[] = []
  const mailboxes: PropDef[] = []
  const upoles: PropDef[] = []
  const barriers: PropDef[] = []
  const palms: PropDef[] = []
  const neons0: PropDef[] = []
  const neons1: PropDef[] = []
  const neons2: PropDef[] = []
  const colliders: AABB[] = []
  const blockCenters: V2[] = [-44, 0, 44].flatMap((x) => [-44, 0, 44].map((z) => ({ x, z })))

  const addB = (bx: number, bz: number, ox: number, oz: number, model: BuildingModel) => {
    const [w, h, d] = MODEL_SIZE[model]
    const x = bx + ox
    const z = bz + oz
    buildings.push({ x, z, model, w, d, h })
    colliders.push({ x, z, hw: w / 2, hd: d / 2, h })
  }

  // ---- blocks -----------------------------------------------------------------
  // (0,0) plaza, (-44,-44) park; the rest get buildings.
  addB(0, -44, 0, 0, 'tower')
  addB(44, 0, 0, 0, 'tower')
  addB(-44, 44, -6, -6, 'apartment')
  addB(-44, 44, 7, 7, 'cafe')
  addB(44, 44, 0, 0, 'hotel')
  addB(0, 44, 0, 0, 'office_mid')
  addB(44, -44, 0, -7.5, 'block_shop')
  addB(44, -44, 0, 8.5, 'cafe')
  addB(-44, 0, -6, -6, 'apartment')
  addB(-44, 0, 7, 7, 'cafe')

  // ---- shops: stalls on sidewalk bands, counter facing the road ---------------
  interface ShopSpec { bx: number; bz: number; edge: 'N' | 'S' | 'E' | 'W'; along: number; name: string; color: string; cash: number }
  const shopSpecs: ShopSpec[] = [
    { bx: -44, bz: 0, edge: 'E', along: -8, name: 'AL-FATAH MART', color: '#2e8b57', cash: 900 },
    { bx: -44, bz: 0, edge: 'W', along: 6, name: 'ZAR GOLD JEWELLERS', color: '#c9a227', cash: 2200 },
    { bx: 0, bz: -44, edge: 'S', along: -6, name: 'KARACHI BIRYANI CO.', color: '#c0392b', cash: 1400 },
    { bx: 0, bz: -44, edge: 'E', along: 8, name: 'MOBILE MARKET', color: '#2980b9', cash: 800 },
    { bx: 44, bz: 0, edge: 'N', along: -4, name: 'CITY BANK ATM PLAZA', color: '#5d6d7e', cash: 2600 },
    { bx: 44, bz: -44, edge: 'W', along: -6, name: 'ELECTRONICS BAZAAR', color: '#8e44ad', cash: 1100 },
    { bx: -44, bz: 44, edge: 'N', along: -5, name: 'DESI CAFE', color: '#d35400', cash: 700 },
    { bx: 0, bz: 44, edge: 'E', along: 6, name: '24/7 PHARMACY', color: '#16a085', cash: 750 },
    { bx: 44, bz: 44, edge: 'S', along: 5, name: 'SPORTS CORNER', color: '#27ae60', cash: 850 },
    { bx: 0, bz: 44, edge: 'W', along: -7, name: 'PHOTO STUDIO', color: '#7f8c8d', cash: 600 },
  ]
  for (const s of shopSpecs) {
    // stall center sits 1.5 inside the block edge; rob point 0.4 further toward the road
    const e = 16 // block half size
    let x = 0, z = 0, rx = 0, rz = 0, facing: 0 | 1 | 2 | 3 = 0
    if (s.edge === 'E') { x = s.bx + e - 1.5; z = s.bz + s.along; rx = s.bx + e - 0.4; rz = s.bz + s.along; facing = 1 }
    if (s.edge === 'W') { x = s.bx - e + 1.5; z = s.bz + s.along; rx = s.bx - e + 0.4; rz = s.bz + s.along; facing = 3 }
    if (s.edge === 'S') { x = s.bx + s.along; z = s.bz + e - 1.5; rx = s.bx + s.along; rz = s.bz + e - 0.4; facing = 0 } // road south of the block = +Z side
    if (s.edge === 'N') { x = s.bx + s.along; z = s.bz - e + 1.5; rx = s.bx + s.along; rz = s.bz - e + 0.4; facing = 2 }
    shops.push({ id: `${s.name}`, name: s.name, color: s.color, cash: s.cash, x, z, facing, robX: rx, robZ: rz })
    // stall colliders: counter box + back panel
    if (s.edge === 'E' || s.edge === 'W') {
      colliders.push({ x, z, hw: 0.35, hd: 1.2, h: 1.1 }) // counter
      colliders.push({ x: x + (s.edge === 'E' ? -1.45 : 1.45), z, hw: 0.18, hd: 1.35, h: 2.6 }) // back wall
    } else {
      colliders.push({ x, z, hw: 1.2, hd: 0.35, h: 1.1 })
      colliders.push({ x, z: z + (s.edge === 'S' ? -1.45 : 1.45), hw: 1.35, hd: 0.18, h: 2.6 })
    }
  }

  // ---- parked cars along roads (avoid intersections & the spawn area) -----------
  const nearIntersection = (v: number) => roadCoords.some((r) => Math.abs(v - r) < 11)
  const nearSpawn = (x: number, z: number) => Math.hypot(x - 6, z - 10) < 15
  for (const rx of roadCoords) {
    for (let z = -58; z <= 58; z += 9.2) {
      if (nearIntersection(z) || rng() < 0.25) continue
      for (const side of [-1, 1]) {
        if (rng() < 0.45) continue
        const px = rx + side * 4.4
        if (nearSpawn(px, z)) continue
        parked.push({ x: px, z, yaw: side > 0 ? 0 : Math.PI, model: Math.floor(rand(rng, 0, 3)) as 0 | 1 | 2 })
      }
    }
  }
  for (const rz of roadCoords) {
    for (let x = -58; x <= 58; x += 9.2) {
      if (nearIntersection(x) || rng() < 0.25) continue
      for (const side of [-1, 1]) {
        if (rng() < 0.45) continue
        const pz = rz + side * 4.4
        if (nearSpawn(x, pz)) continue
        parked.push({ x, z: pz, yaw: side > 0 ? Math.PI / 2 : -Math.PI / 2, model: Math.floor(rand(rng, 0, 3)) as 0 | 1 | 2 })
      }
    }
  }
  for (const p of parked) {
    const along = Math.abs(Math.sin(p.yaw)) > 0.5
    colliders.push(along ? { x: p.x, z: p.z, hw: 2.3, hd: 1.1, h: 1.6 } : { x: p.x, z: p.z, hw: 1.1, hd: 2.3, h: 1.6 })
  }

  // ---- lamps (alternating sides), traffic lights, props -------------------------
  let flip = 1
  for (const rx of roadCoords) {
    for (let z = -50; z <= 50; z += 25) {
      if (nearIntersection(z)) continue
      lamps.push({ x: rx + flip * 6.8, z, rotY: flip > 0 ? Math.PI : 0 })
      flip = -flip
    }
  }
  for (const rz of roadCoords) {
    for (let x = -50; x <= 50; x += 25) {
      if (nearIntersection(x)) continue
      lamps.push({ x, z: rz + flip * 6.8, rotY: flip > 0 ? -Math.PI / 2 : Math.PI / 2 })
      flip = -flip
    }
  }
  // traffic lights at the 4 central intersections, two corners each
  for (const rx of [-22, 22]) {
    for (const rz of [-22, 22]) {
      tlights.push({ x: rx + 7.2, z: rz + 7.2, rotY: Math.PI * 0.75 })
      tlights.push({ x: rx - 7.2, z: rz - 7.2, rotY: -Math.PI * 0.25 })
    }
  }

  // park (-44,-44)
  const parkTrees: V2[] = [
    { x: -54, z: -54 }, { x: -36, z: -52 }, { x: -52, z: -36 }, { x: -34, z: -34 },
    { x: -44, z: -52 }, { x: -34, z: -46 }, { x: -54, z: -44 }, { x: -40, z: -40 },
  ]
  parkTrees.forEach((t) => { trees.push({ x: t.x, z: t.z, rotY: rand(rng, 0, 6.28) }); colliders.push({ x: t.x, z: t.z, hw: 0.5, hd: 0.5, h: 3 }) })
  ;[
    { x: -48, z: -38, rotY: Math.PI / 2 }, { x: -38, z: -48, rotY: 0 }, { x: -44, z: -33, rotY: Math.PI },
  ].forEach((b) => { benches.push(b); colliders.push({ x: b.x, z: b.z, hw: 1.0, hd: 0.4, h: 0.9 }) })
  busstops.push({ x: -28.5, z: -44, rotY: -Math.PI / 2 })
  colliders.push({ x: -28.5, z: -44, hw: 1.0, hd: 2.0, h: 2.6 })

  // plaza (0,0): fountain, benches, trees, bins, hydrants, kiosks
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + 0.4
    trees.push({ x: Math.cos(a) * 11, z: Math.sin(a) * 11, rotY: rand(rng, 0, 6.28) })
    colliders.push({ x: Math.cos(a) * 11, z: Math.sin(a) * 11, hw: 0.5, hd: 0.5, h: 3 })
  }
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 1.1
    benches.push({ x: Math.cos(a) * 7.5, z: Math.sin(a) * 7.5, rotY: -a + Math.PI / 2 })
    colliders.push({ x: Math.cos(a) * 7.5, z: Math.sin(a) * 7.5, hw: 0.9, hd: 0.4, h: 0.9 })
  }
  bins.push({ x: 5.5, z: 5.5, rotY: 0 }, { x: -5.5, z: -5.5, rotY: 0 }, { x: 6.5, z: -4.5, rotY: 0 })
  hydrants.push({ x: -12.5, z: 9.5, rotY: 0 }, { x: 21.5, z: -34.5, rotY: 0 }, { x: 34.5, z: 21.5, rotY: 0 }, { x: -34.5, z: 12.5, rotY: 0 })
  kiosks.push({ x: 12.5, z: -9.5, rotY: Math.PI / 4 }, { x: -9.5, z: 12.5, rotY: -Math.PI / 4 })
  colliders.push({ x: 12.5, z: -9.5, hw: 1.0, hd: 1.0, h: 2.4 }, { x: -9.5, z: 12.5, hw: 1.0, hd: 1.0, h: 2.4 })
  busstops.push({ x: 28.5, z: 0, rotY: -Math.PI / 2 }, { x: 0, z: 28.5, rotY: Math.PI })
  colliders.push({ x: 28.5, z: 0, hw: 1.0, hd: 2.0, h: 2.6 }, { x: 0, z: 28.5, hw: 2.0, hd: 1.0, h: 2.6 })

  // sidewalk bins & trees scatter
  bins.push({ x: -22 + 7.6, z: 30, rotY: 0 }, { x: 66 - 7.6, z: 12, rotY: 0 })
  ;[{ x: 7.4, z: -66 + 20 }, { x: -7.4, z: 66 - 26 }, { x: 66 - 20, z: 7.4 }].forEach((t) => {
    trees.push({ x: t.x, z: t.z, rotY: rand(rng, 0, 6.28) })
    colliders.push({ x: t.x, z: t.z, hw: 0.5, hd: 0.5, h: 3 })
  })

  // service props: dumpsters in alleys, cones, mailboxes, utility poles, roadworks barriers
  dumpsters.push({ x: -58, z: -6, rotY: 0 }, { x: 58, z: 6, rotY: 0 }, { x: 12, z: 58, rotY: Math.PI / 2 })
  colliders.push({ x: -58, z: -6, hw: 0.68, hd: 1.15, h: 1.5 }, { x: 58, z: 6, hw: 0.68, hd: 1.15, h: 1.5 }, { x: 12, z: 58, hw: 1.15, hd: 0.68, h: 1.5 })
  cones.push({ x: -12, z: -12, rotY: 0 }, { x: 12, z: 12, rotY: 0 }, { x: -12, z: 12, rotY: 0 }, { x: 12, z: -12, rotY: 0 }, { x: 30, z: -30, rotY: 0 }, { x: -30, z: 30, rotY: 0 })
  mailboxes.push({ x: -16, z: 2, rotY: 0 }, { x: 2, z: -16, rotY: Math.PI }, { x: 60, z: -12, rotY: 0 })
  colliders.push({ x: -16, z: 2, hw: 0.26, hd: 0.22, h: 1.4 }, { x: 2, z: -16, hw: 0.22, hd: 0.26, h: 1.4 }, { x: 60, z: -12, hw: 0.26, hd: 0.22, h: 1.4 })
  upoles.push({ x: -57, z: -40, rotY: 0 }, { x: 31, z: 40, rotY: 0 }, { x: -10, z: 57, rotY: 0 }, { x: 57, z: -10, rotY: 0 })
  colliders.push({ x: -57, z: -40, hw: 0.22, hd: 0.22, h: 7 }, { x: 31, z: 40, hw: 0.22, hd: 0.22, h: 7 }, { x: -10, z: 57, hw: 0.22, hd: 0.22, h: 7 }, { x: 57, z: -10, hw: 0.22, hd: 0.22, h: 7 })
  barriers.push({ x: 0, z: -14, rotY: 0 }, { x: -14, z: 0, rotY: Math.PI / 2 }, { x: 28, z: 0, rotY: Math.PI / 2 })
  colliders.push({ x: 0, z: -14, hw: 1.05, hd: 0.3, h: 0.7 }, { x: -14, z: 0, hw: 0.3, hd: 1.05, h: 0.7 }, { x: 28, z: 0, hw: 0.3, hd: 1.05, h: 0.7 })

  // palms — coastal identity: main boulevards, plaza corners, park edge
  for (let v = -56; v <= 56; v += 14) {
    if (Math.abs(v) < 7) continue
    palms.push({ x: 4.7, z: v + 7, rotY: 0 }, { x: -4.7, z: v, rotY: Math.PI }, { x: v + 7, z: 4.7, rotY: Math.PI / 2 }, { x: v, z: -4.7, rotY: -Math.PI / 2 })
  }
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + 0.4
    palms.push({ x: Math.sin(a) * 7.5, z: Math.cos(a) * 7.5, rotY: a })
  }
  palms.push({ x: -30, z: -30, rotY: 1 }, { x: -38, z: -30, rotY: 2.2 }, { x: 30, z: 30, rotY: 3 })
  for (const p of palms) {
    if (Math.hypot(p.x, p.z) > 9) colliders.push({ x: p.x, z: p.z, hw: 0.22, hd: 0.22, h: 6 })
  }

  // neon blade signs standing on each stall's back wall (glows over the shop)
  const NEON_VARIANTS = [neons0, neons1, neons2]
  shops.forEach((sh, i) => {
    const list = NEON_VARIANTS[i % 3]
    if (sh.facing === 0) list.push({ x: sh.x, z: sh.z - 1.5, rotY: Math.PI / 2 })
    else if (sh.facing === 2) list.push({ x: sh.x, z: sh.z + 1.5, rotY: Math.PI / 2 })
    else if (sh.facing === 1) list.push({ x: sh.x - 1.5, z: sh.z, rotY: 0 })
    else list.push({ x: sh.x + 1.5, z: sh.z, rotY: 0 })
  })

  // world bounds (concrete walls)
  colliders.push(
    { x: 0, z: bound, hw: bound + 2, hd: 0.6, h: 2.6 },
    { x: 0, z: -bound, hw: bound + 2, hd: 0.6, h: 2.6 },
    { x: bound, z: 0, hw: 0.6, hd: bound + 2, h: 2.6 },
    { x: -bound, z: 0, hw: 0.6, hd: bound + 2, h: 2.6 },
  )

  return {
    roadCoords,
    roadHalf,
    bound,
    buildings,
    shops,
    parked,
    lamps,
    tlights,
    trees,
    benches,
    hydrants,
    bins,
    busstops,
    kiosks,
    dumpsters,
    cones,
    mailboxes,
    upoles,
    barriers,
    palms,
    neons0,
    neons1,
    neons2,
    safehouse: { x: 16, z: 16 },
    plaza: { fountain: { x: 0, z: 0 } },
    parkCenter: { x: -44, z: -44 },
    spawn: { x: 6, z: 10 },
    colliders,
    blockCenters,
  }
}

export const CITY = generate()

/** Lane-graph nodes = grid intersections. Adjacency: same row/column neighbors. */
export const ROAD_NODES: V2[] = CITY.roadCoords.flatMap((x) =>
  CITY.roadCoords.map((z) => ({ x, z })),
)

export function nodeNeighbors(i: number): number[] {
  const n = CITY.roadCoords.length
  const cx = Math.floor(i / n)
  const cz = i % n
  const out: number[] = []
  if (cx > 0) out.push(i - n)
  if (cx < n - 1) out.push(i + n)
  if (cz > 0) out.push(i - 1)
  if (cz < n - 1) out.push(i + 1)
  return out
}

export function nearestNode(x: number, z: number): number {
  let best = 0
  let bd = Infinity
  for (let i = 0; i < ROAD_NODES.length; i++) {
    const d = (ROAD_NODES[i].x - x) ** 2 + (ROAD_NODES[i].z - z) ** 2
    if (d < bd) { bd = d; best = i }
  }
  return best
}

export function zoneName(x: number, z: number): string {
  if (Math.abs(x) < 16 && Math.abs(z) < 16) return 'CIVIC PLAZA'
  if (x < -28 && z < -28) return 'GREENWAY PARK'
  if (z < -22) return 'HARBOUR FRONT'
  if (z > 22) return 'RESIDENTIAL EDGE'
  if (x < -22) return 'OLD QUARTER'
  if (x > 22) return 'NEON STRIP'
  return 'DOWNTOWN'
}
