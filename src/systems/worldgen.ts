import { mulberry32, rand } from '../lib/rng'

/** The city block is generated once, deterministically, at module load.
 * Includes a small park (one full quadrant) so the block feels lived-in. */

export interface V2 {
  x: number
  z: number
}
export interface AABB {
  x: number
  z: number
  hw: number
  hd: number
  h?: number // approximate collider height, used for camera pull-in
}
export interface Building {
  x: number
  z: number
  w: number
  d: number
  h: number
  tone: number
}
export interface Lamp {
  x: number
  z: number
  group: number // 0: avenues + park, 1: z=0 avenue, 2: ring NS roads, 3: ring EW roads
}
export interface Car {
  x: number
  z: number
  rot: 0 | 1 // 0: long axis along Z, 1: long axis along X
}
export interface Decal {
  x: number
  z: number
  rot: 0 | 1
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

export interface World {
  buildings: Building[]
  colliders: AABB[]
  lamps: Lamp[]
  cars: Car[]
  dashes: Decal[]
  crosswalks: Decal[]
  park: { x: number; z: number; size: number }
  trees: Tree[]
  benches: Bench[]
  fountain: V2
  caches: V2[]
  batteries: V2[]
  lanterns: V2[]
  fuels: V2[]
  phone: V2
  radio: V2
  kioskLocked: V2
  kioskOpen: V2
  generator: V2
  spawn: { x: number; z: number }
  watcherSpawns: V2[]
  waypoints: V2[]
}

function generate(seed: number): World {
  const rng = mulberry32(seed)
  const buildings: Building[] = []
  const colliders: AABB[] = []
  const lamps: Lamp[] = []
  const cars: Car[] = []
  const dashes: Decal[] = []
  const crosswalks: Decal[] = []

  // --- Buildings: the NW quadrant becomes the park ----------------------------
  const lotCenters = [14, 30]
  for (const qx of [-1, 1]) {
    for (const qz of [-1, 1]) {
      if (qx === -1 && qz === -1) continue // park quadrant
      for (const lx of lotCenters) {
        for (const lz of lotCenters) {
          const x = qx * lx + rand(rng, -1.6, 1.6)
          const z = qz * lz + rand(rng, -1.6, 1.6)
          const w = rand(rng, 9, 12.5)
          const d = rand(rng, 9, 12.5)
          const h = rand(rng, 11, 26)
          buildings.push({ x, z, w, d, h, tone: rng() })
          colliders.push({ x, z, hw: w / 2, hd: d / 2, h })
        }
      }
    }
  }

  // --- Park (NW quadrant) -------------------------------------------------------
  const park = { x: -24, z: -24, size: 24 } // spans x,z ∈ [-36,-12]
  const fountain = { x: -24, z: -24 }
  const trees: Tree[] = [
    { x: -33, z: -33 }, { x: -33, z: -17 }, { x: -17, z: -33 }, { x: -31, z: -27 },
    { x: -27, z: -31 }, { x: -17, z: -17 }, { x: -15, z: -20 }, { x: -20, z: -15 },
  ]
  const benches: Bench[] = [
    { x: -20, z: -27, rot: 1 }, { x: -27, z: -20, rot: 0 }, { x: -26.6, z: -18, rot: 0 },
  ]
  for (const t of trees) colliders.push({ x: t.x, z: t.z, hw: 0.42, hd: 0.42, h: 3.4 })
  colliders.push({ x: fountain.x, z: fountain.z, hw: 2.3, hd: 2.3, h: 1.1 })
  for (const b of benches) colliders.push(b.rot === 0 ? { x: b.x, z: b.z, hw: 0.45, hd: 1.15, h: 0.9 } : { x: b.x, z: b.z, hw: 1.15, hd: 0.45, h: 0.9 })

  // --- Lamps -----------------------------------------------------------------------
  for (const z of [-40, -26, -12, 12, 26, 40]) lamps.push({ x: z % 26 === 0 ? 5.6 : -5.6, z, group: 0 })
  for (const x of [-40, -26, -12, 12, 26, 40]) lamps.push({ x, z: x % 26 === 0 ? -5.6 : 5.6, group: 1 })
  lamps.push({ x: -24, z: -15, group: 0 }, { x: -15, z: -24, group: 0 }) // park lamps
  for (const z of [-33, -11, 11, 33]) { lamps.push({ x: 49.5, z, group: 2 }); lamps.push({ x: -49.5, z, group: 2 }) }
  for (const x of [-33, -11, 11, 33]) { lamps.push({ x, z: 49.5, group: 3 }); lamps.push({ x, z: -49.5, group: 3 }) }

  // --- Cars parked along avenues ------------------------------------------------------
  for (const z of [-34, -26, 14, 22, 34]) { cars.push({ x: 3.1, z, rot: 0 }); cars.push({ x: -3.1, z: -z, rot: 0 }) }
  for (const x of [-18, 10, 30]) { cars.push({ x, z: 3.1, rot: 1 }); cars.push({ x: -x, z: -3.1, rot: 1 }) }
  cars.push({ x: 41, z: -20, rot: 1 }, { x: -41, z: 20, rot: 1 }, { x: 20, z: 41, rot: 0 }, { x: -20, z: -41, rot: 0 })
  for (const c of cars) {
    colliders.push(c.rot === 0 ? { x: c.x, z: c.z, hw: 1.05, hd: 2.25, h: 1.5 } : { x: c.x, z: c.z, hw: 2.25, hd: 1.05, h: 1.5 })
  }

  // --- Lane dashes + crosswalk stripes ---------------------------------------------------
  for (let z = -42; z <= 42; z += 6) {
    if (Math.abs(z) > 5.5) dashes.push({ x: 0, z, rot: 0 })
    if (Math.abs(z) > 5.5) dashes.push({ x: 0.12, z: z + 44, rot: 0 })
    if (Math.abs(z) > 5.5) dashes.push({ x: -0.12, z: z - 44, rot: 0 })
  }
  for (let x = -42; x <= 42; x += 6) {
    if (Math.abs(x) > 5.5) dashes.push({ x, z: 0, rot: 1 })
    if (Math.abs(x) > 5.5) dashes.push({ x: x + 44, z: 0.12, rot: 1 })
    if (Math.abs(x) > 5.5) dashes.push({ x: x - 44, z: -0.12, rot: 1 })
  }
  for (const ix of [-44, 0, 44]) {
    for (const iz of [-44, 0, 44]) {
      if (ix === 0 && iz === 0) continue
      for (let k = -2; k <= 2; k++) {
        if (Math.abs(ix) === 44 && Math.abs(iz) === 44) continue
        crosswalks.push({ x: ix + k * 1.1, z: iz + 5.4, rot: 0 })
        crosswalks.push({ x: ix + k * 1.1, z: iz - 5.4, rot: 0 })
        crosswalks.push({ x: ix + 5.4, z: iz + k * 1.1, rot: 1 })
        crosswalks.push({ x: ix - 5.4, z: iz + k * 1.1, rot: 1 })
      }
    }
  }

  // --- Props -------------------------------------------------------------------------------
  const phone = { x: -6.8, z: 10 }
  const radio = { x: 6.8, z: -10 }
  const kioskLocked = { x: 5.6, z: -8.5 }
  const kioskOpen = { x: -5.6, z: 8.5 }
  const generator = { x: 7.5, z: 7.5 }
  colliders.push(
    { x: phone.x, z: phone.z, hw: 0.7, hd: 0.55, h: 2.6 },
    { x: radio.x, z: radio.z, hw: 0.65, hd: 0.5, h: 1 },
    { x: kioskLocked.x, z: kioskLocked.z, hw: 1.15, hd: 1.15, h: 2.4 },
    { x: kioskOpen.x, z: kioskOpen.z, hw: 1.15, hd: 1.15, h: 2.4 },
    { x: generator.x, z: generator.z, hw: 1.4, hd: 1.4, h: 2.2 },
  )

  // --- Fence (world bounds) ------------------------------------------------------------------
  const F = 52.6
  colliders.push(
    { x: 0, z: F, hw: F + 1, hd: 0.4, h: 2.4 },
    { x: 0, z: -F, hw: F + 1, hd: 0.4, h: 2.4 },
    { x: F, z: 0, hw: 0.4, hd: F + 1, h: 2.4 },
    { x: -F, z: 0, hw: 0.4, hd: F + 1, h: 2.4 },
  )

  return {
    buildings,
    colliders,
    lamps,
    cars,
    dashes,
    crosswalks,
    park,
    trees,
    benches,
    fountain,
    caches: [
      { x: -22, z: 22 },
      { x: 22, z: -22 },
      { x: -28, z: -28 }, // inside the park
    ],
    batteries: [
      { x: 6.8, z: 20 }, { x: -6.8, z: -20 }, { x: 20, z: 6.8 }, { x: -20, z: -6.8 },
      { x: 5.6, z: 33 }, { x: -5.6, z: -33 }, { x: 5.6, z: -26 }, { x: -5.6, z: 26 },
    ],
    lanterns: [{ x: 6.8, z: -20 }, { x: -6.8, z: 20 }, { x: 26, z: 6.8 }],
    fuels: [
      { x: 33, z: 5.6 }, { x: -33, z: -5.6 }, { x: -5.6, z: -40 }, { x: 5.6, z: 40 },
      { x: 12, z: 49.5 }, { x: -12, z: -49.5 },
    ],
    phone,
    radio,
    kioskLocked,
    kioskOpen,
    generator,
    spawn: { x: 0, z: 36 },
    watcherSpawns: [{ x: -38, z: -38 }, { x: 38, z: -38 }, { x: -38, z: 38 }],
    waypoints: [
      { x: 0, z: 0 }, { x: 0, z: 22 }, { x: 0, z: -22 }, { x: 22, z: 0 }, { x: -22, z: 0 },
      { x: 0, z: 44 }, { x: 0, z: -44 }, { x: 44, z: 0 }, { x: -44, z: 0 },
      { x: 44, z: 44 }, { x: -44, z: -44 }, { x: 44, z: -44 }, { x: -44, z: 44 },
      { x: -24, z: -14 }, { x: -24, z: -34 }, { x: -14, z: -24 }, { x: -34, z: -24 },
    ],
  }
}

export const WORLD = generate(20260214)
