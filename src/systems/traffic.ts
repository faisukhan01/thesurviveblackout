import { RT, yawAB } from '../state/runtime'
import { ROAD_NODES, nodeNeighbors, CITY } from './worldgen'

const LANE = 2.7
const EDGE_LEN = 44 // distance between adjacent nodes (grid pitch)

function stepCar(
  car: { a: number; b: number; t: number; speed: number; x: number; z: number; yaw: number },
  dt: number,
  chooseNext: (a: number, b: number) => number,
) {
  car.t += (car.speed * dt) / EDGE_LEN
  if (car.t >= 1) {
    const next = chooseNext(car.a, car.b)
    car.a = car.b
    car.b = next
    car.t = 0
  }
  const x = ROAD_NODES[car.a].x + (ROAD_NODES[car.b].x - ROAD_NODES[car.a].x) * car.t
  const z = ROAD_NODES[car.a].z + (ROAD_NODES[car.b].z - ROAD_NODES[car.a].z) * car.t
  // right-hand traffic: right vector of travel dir (dx,dz) is (dz,-dx)
  const dx = ROAD_NODES[car.b].x - ROAD_NODES[car.a].x
  const dz = ROAD_NODES[car.b].z - ROAD_NODES[car.a].z
  const len = Math.hypot(dx, dz) || 1
  car.x = x + (dz / len) * LANE
  car.z = z - (dx / len) * LANE
  const targetYaw = yawAB(car.a, car.b)
  let d = targetYaw - car.yaw
  while (d > Math.PI) d -= Math.PI * 2
  while (d < -Math.PI) d += Math.PI * 2
  car.yaw += d * Math.min(1, dt * 6)
}

function straightBias(a: number, b: number, r = Math.random()): number {
  const options = nodeNeighbors(b).filter((n) => n !== a)
  if (options.length === 0) return a
  // prefer continuing straight
  const dx = ROAD_NODES[b].x - ROAD_NODES[a].x
  const dz = ROAD_NODES[b].z - ROAD_NODES[a].z
  const straight = options.find(
    (n) => ROAD_NODES[n].x - ROAD_NODES[b].x === dx && ROAD_NODES[n].z - ROAD_NODES[b].z === dz,
  )
  if (straight !== undefined && r < 0.62) return straight
  return options[Math.floor(r * options.length)]
}

export function updateTraffic(dt: number) {
  for (const car of RT.traffic) {
    stepCar(car, dt, (a, b) => straightBias(a, b))
  }
  void CITY
}

export function updateCopCars(dt: number) {
  for (const cop of RT.copCars) {
    cop.chasing = RT.wanted > 0
    if (cop.chasing) {
      cop.speed = Math.min(15, 9 + RT.wanted * 1.3)
      // greedy: at each node pick the neighbor closest to the player
      stepCar(cop, dt, (a, b) => {
        const options = nodeNeighbors(b).filter((n) => n !== a)
        if (options.length === 0) return a
        let best = options[0]
        let bd = Infinity
        for (const n of options) {
          const d = (ROAD_NODES[n].x - RT.px) ** 2 + (ROAD_NODES[n].z - RT.pz) ** 2
          if (d < bd) { bd = d; best = n }
        }
        return best
      })
    } else {
      cop.speed = 8
      stepCar(cop, dt, (a, b) => straightBias(a, b))
    }
  }
}
