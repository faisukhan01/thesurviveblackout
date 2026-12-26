import { RT, pushSub } from '../state/runtime'
import { Sfx } from './sfx'
import { useStore } from '../state/store'

export function spawnTracer(x1: number, y1: number, z1: number, x2: number, y2: number, z2: number, hue: number) {
  RT.tracers.push({ x1, y1, z1, x2, y2, z2, life: 0.09, hue })
  if (RT.tracers.length > 44) RT.tracers.shift()
}

export function spawnSpark(x: number, y: number, z: number, big = 0) {
  RT.sparks.push({ x, y, z, life: 0.28, big })
  if (RT.sparks.length > 60) RT.sparks.shift()
}

export function spawnSmoke(x: number, y: number, z: number, life: number, big = 0) {
  RT.smokes.push({ x, y, z, life, max: life, big })
  if (RT.smokes.length > 26) RT.smokes.shift()
}

function hurtPlayer(dmg: number) {
  if (RT.armor > 0) {
    const absorbed = Math.min(RT.armor, dmg * 0.6)
    RT.armor -= absorbed
    dmg -= absorbed
  }
  RT.health -= dmg
  RT.hurtT = 0.5
  if (RT.health <= 0 && !RT.bustFlag) {
    RT.health = 0
    RT.bustFlag = true
    useStore.getState().setBust(0)
    useStore.getState().setPhase('wasted')
  }
}

/** Player pistol fire — cone raycast vs cops, cruisers, APC, peds. */
export function playerFire() {
  if (RT.driving || RT.introT > 0 || RT.fireCd > 0 || RT.reloadT > 0) return
  if (RT.ammo <= 0) {
    RT.reloadT = 1.25
    Sfx.reload()
    return
  }
  RT.fireCd = 0.26
  RT.ammo--
  RT.gunKick = 1
  RT.muzzleT = 0.06
  Sfx.shot('pistol')

  const fx = -Math.sin(RT.camYaw)
  const fz = -Math.cos(RT.camYaw)
  const mx = RT.px + fx * 0.6
  const mz = RT.pz + fz * 0.6
  const my = 1.4

  const hits: { d: number; kind: 'cop' | 'car' | 'apc' | 'ped' | 'gang'; i: number; x: number; z: number }[] = []
  const consider = (x: number, z: number, kind: 'cop' | 'car' | 'apc' | 'ped' | 'gang', i: number) => {
    const dx = x - RT.px
    const dz = z - RT.pz
    const d = Math.hypot(dx, dz)
    if (d > 58 || d < 0.6) return
    const dot = (dx / d) * fx + (dz / d) * fz
    if (dot < 0.945) return
    hits.push({ d, kind, i, x, z })
  }
  RT.footCops.forEach((c, i) => {
    if (!c.down) consider(c.x, c.z, 'cop', i)
  })
  RT.gangs.forEach((g, i) => {
    if (!g.down) consider(g.x, g.z, 'gang', i)
  })
  RT.copCars.forEach((c, i) => consider(c.x, c.z, 'car', i))
  RT.apcs.forEach((c, i) => {
    if (!c.burn) consider(c.x, c.z, 'apc', i)
  })
  RT.peds.forEach((p, i) => consider(p.x, p.z, 'ped', i))
  hits.sort((a, b) => a.d - b.d)

  if (!hits.length) {
    spawnTracer(mx, my, mz, RT.px + fx * 48, my - 0.3, RT.pz + fz * 48, 0)
    return
  }
  const t = hits[0]
  const falloff = Math.max(0.5, 1 - t.d / 66)
  spawnTracer(mx, my, mz, t.x, 1.15, t.z, 0)
  spawnSpark(t.x, 1.15, t.z, t.kind === 'cop' ? 0 : 1)

  if (t.kind === 'cop') {
    const cop = RT.footCops[t.i] as (typeof RT.footCops)[number] & { hp?: number }
    cop.hp = (cop.hp ?? 30) - 15 * falloff
    if (cop.hp <= 0 && !cop.down) {
      cop.down = true
      cop.downT = 0
      RT.kills++
      Sfx.hurt(t.x, t.z)
    }
  } else if (t.kind === 'gang') {
    const gang = RT.gangs[t.i]
    gang.hp -= 18 * falloff
    if (gang.hp <= 0 && !gang.down) {
      gang.down = true
      gang.downT = 0
      RT.kills++
      const bounty = 60 + Math.floor(Math.random() * 60)
      RT.cash += bounty
      pushSub(`Rival gang member down — +$${bounty}`)
      Sfx.hurt(t.x, t.z)
    }
  } else if (t.kind === 'car') {
    const car = RT.copCars[t.i]
    car.hp = Math.max(0, (car.hp ?? 130) - 26 * falloff)
    spawnSmoke(t.x, 1.3, t.z, 1.8, 0)
    if ((car.hp ?? 130) <= 0) {
      car.chasing = false
      car.speed = 0
      RT.kills++
      Sfx.boom(t.x, t.z)
      for (let i = 0; i < 5; i++) spawnSmoke(t.x + (Math.random() - 0.5) * 2, 1.4, t.z + (Math.random() - 0.5) * 2, 3.2, 1)
    }
  } else if (t.kind === 'apc') {
    const apc = RT.apcs[t.i]
    apc.hp = Math.max(0, apc.hp - 8 * falloff)
    spawnSmoke(t.x, 2.2, t.z, 1.5, 0)
    if (apc.hp <= 0 && !apc.burn) {
      apc.burn = true
      apc.burnT = 0
      RT.kills++
      Sfx.boom(t.x, t.z)
      for (let i = 0; i < 7; i++) spawnSmoke(t.x + (Math.random() - 0.5) * 3, 2, t.z + (Math.random() - 0.5) * 3, 3.8, 1)
    }
  } else {
    RT.peds.splice(t.i, 1)
    RT.wanted = Math.min(5, Math.max(RT.wanted, 2))
    Sfx.hurt(t.x, t.z)
  }
}

/** A foot officer fires at the player. */
export function copFire(x: number, z: number, mul = 1) {
  const dx = RT.px - x
  const dz = RT.pz - z
  const d = Math.hypot(dx, dz) || 1
  const sx = x + (dx / d) * 0.55
  const sz = z + (dz / d) * 0.55
  const hit = Math.random() < Math.max(0.16, 0.6 - d / 42) * mul
  if (hit) {
    spawnTracer(sx, 1.35, sz, RT.px + (Math.random() - 0.5) * 0.3, 1.2, RT.pz + (Math.random() - 0.5) * 0.3, 1)
    hurtPlayer(5 + Math.random() * 6)
    Sfx.hurt(RT.px, RT.pz)
  } else {
    const miss = (Math.random() - 0.5) * 3.6
    spawnTracer(sx, 1.35, sz, RT.px + (dx / d) * 7 + (dz / d) * miss, 0.4 + Math.random() * 1.8, RT.pz + (dz / d) * 7 - (dx / d) * miss, 1)
    Sfx.whiz()
    const bx = RT.px + (dx / d) * 9 + (Math.random() - 0.5) * 5
    const bz = RT.pz + (dz / d) * 9 + (Math.random() - 0.5) * 5
    spawnSpark(bx, 0.3 + Math.random() * 1.5, bz)
    Sfx.impact(bx, bz)
  }
  Sfx.shot(d > 24 ? 'far' : 'rifle', x, z)
}

/** A rival gang member fires at the player — red tracer. */
export function gangFire(g: { x: number; z: number }) {
  const dx = RT.px - g.x
  const dz = RT.pz - g.z
  const d = Math.hypot(dx, dz) || 1
  const sx = g.x + (dx / d) * 0.55
  const sz = g.z + (dz / d) * 0.55
  const hit = Math.random() < Math.max(0.14, 0.5 - d / 46)
  if (hit) {
    spawnTracer(sx, 1.35, sz, RT.px + (Math.random() - 0.5) * 0.3, 1.2, RT.pz + (Math.random() - 0.5) * 0.3, 2)
    hurtPlayer(4 + Math.random() * 5)
    Sfx.hurt(RT.px, RT.pz)
  } else {
    const miss = (Math.random() - 0.5) * 3.6
    spawnTracer(sx, 1.35, sz, RT.px + (dx / d) * 7 + (dz / d) * miss, 0.4 + Math.random() * 1.8, RT.pz + (dz / d) * 7 - (dx / d) * miss, 2)
    Sfx.whiz()
    const bx = RT.px + (dx / d) * 9 + (Math.random() - 0.5) * 5
    const bz = RT.pz + (dz / d) * 9 + (Math.random() - 0.5) * 5
    spawnSpark(bx, 0.3 + Math.random() * 1.5, bz)
    Sfx.impact(bx, bz)
  }
  Sfx.shot(d > 24 ? 'far' : 'rifle', g.x, g.z)
}

/** APC turret burst round. */
export function apcFire(a: { x: number; z: number }) {
  const dx = RT.px - a.x
  const dz = RT.pz - a.z
  const d = Math.hypot(dx, dz) || 1
  const sx = a.x + (dx / d) * 2.6
  const sz = a.z + (dz / d) * 2.6
  const hit = Math.random() < Math.max(0.12, 0.4 - d / 58)
  if (hit) {
    spawnTracer(sx, 2.5, sz, RT.px, 1.2, RT.pz, 1)
    hurtPlayer(10 + Math.random() * 7)
    spawnSpark(RT.px, 1.1, RT.pz, 1)
  } else {
    spawnTracer(sx, 2.5, sz, RT.px + (dx / d) * 11 + (Math.random() - 0.5) * 6, 0.3 + Math.random() * 2, RT.pz + (dz / d) * 11 + (Math.random() - 0.5) * 6, 1)
    Sfx.impact(RT.px + (dx / d) * 10, RT.pz + (dz / d) * 10)
  }
  Sfx.shot('rifle', a.x, a.z)
}

/** Per-frame FX decay. */
export function updateCombatFx(dt: number) {
  for (let i = RT.tracers.length - 1; i >= 0; i--) {
    RT.tracers[i].life -= dt
    if (RT.tracers[i].life <= 0) RT.tracers.splice(i, 1)
  }
  for (let i = RT.sparks.length - 1; i >= 0; i--) {
    RT.sparks[i].life -= dt
    if (RT.sparks[i].life <= 0) RT.sparks.splice(i, 1)
  }
  for (let i = RT.smokes.length - 1; i >= 0; i--) {
    RT.smokes[i].life -= dt
    if (RT.smokes[i].life <= 0) RT.smokes.splice(i, 1)
  }
  RT.muzzleT = Math.max(0, RT.muzzleT - dt)
}
