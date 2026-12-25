import { RT, pushSub, emitNoise } from '../state/runtime'
import { WORLD } from './worldgen'
import { AudioEngine } from './audio'

/**
 * Event director: scripted beats per night + random incidents.
 * Incidents are *information*: they shift light zones, make noise,
 * and tell the player the city is alive (and watching).
 */

type IncidentKind = 'transformer' | 'knock' | 'siren' | 'pigeons' | 'ghost'

interface ScriptEvent {
  t: number
  fired: boolean
  fn: () => void
}

let script: ScriptEvent[] = []
let randomT = 40
let genPingT = 4
let thunderT = 8

export function resetDirector(night: number) {
  script = []
  const add = (t: number, fn: () => void) => script.push({ t, fired: false, fn })

  if (night === 1) {
    add(14, () => pushSub('The grid trickles at 1%. Batteries die fast in the cold. Spend them like blood.'))
    add(35, () => incident('transformer'))
    add(70, () => incident('knock'))
    add(90, () => startPhone())
    add(150, () => incident('pigeons'))
    add(190, () => incident('siren'))
    add(205, () => {
      pushSub('Across the block, two streetlamps flicker awake.')
      RT.lampGroupsLit[2] = true
    })
  } else if (night === 2) {
    add(8, () => pushSub('Block Power is bleeding out. The generator cage is on your pager. Fuel is somewhere.'))
    add(45, () => incident('knock'))
    add(55, () => startPhone())
    add(80, () => incident('transformer'))
    add(120, () => incident('ghost'))
    add(160, () => incident('siren'))
    add(200, () => incident('transformer'))
  } else {
    add(6, () => pushSub('Rain hammers the dead grid. The storm is a wall of static. Hold the block.'))
    add(60, () => incident('ghost'))
    add(100, () => startPhone())
    add(120, () => startSilence())
    add(170, () => incident('transformer'))
    add(210, () => incident('knock'))
    add(240, () => incident('ghost'))
  }

  randomT = 40 + Math.random() * 25
  genPingT = 4
  thunderT = 8
}

export function updateDirector(dt: number) {
  const t = RT.nightTime
  for (const e of script) {
    if (!e.fired && t >= e.t) {
      e.fired = true
      e.fn()
    }
  }

  randomT -= dt
  if (randomT <= 0) {
    randomT = 45 + Math.random() * 30
    const kinds: IncidentKind[] = ['knock', 'pigeons', 'siren', 'ghost']
    incident(kinds[Math.floor(Math.random() * kinds.length)])
    RT.incidentsSurvived++
  }

  // a running generator is a map-wide noise beacon
  if (RT.generatorOn) {
    genPingT -= dt
    if (genPingT <= 0) {
      genPingT = 4
      emitNoise(WORLD.generator.x, WORLD.generator.z, 200)
    }
  }

  // storm lightning
  if (RT.night === 3) {
    thunderT -= dt
    if (thunderT <= 0) {
      thunderT = 10 + Math.random() * 16
      strike()
    }
  }

  // phone ring timeout
  if (RT.phoneRinging) {
    RT.phoneRingT -= dt
    if (RT.phoneRingT <= 0) {
      RT.phoneRinging = false
      AudioEngine.ring(false)
      pushSub('The ringing stops, mid-bell. You wonder who it was.')
    }
  }

  // minute of silence
  if (RT.silence > 0) {
    RT.silence -= dt
    if (RT.silence <= 0) {
      AudioEngine.setSilence(false)
      pushSub('The sound comes back, all at once, like a held breath let go.')
    }
  }

  // crank radio timer
  if (RT.radioT > 0) {
    RT.radioT -= dt
    if (RT.radioT <= 0) {
      AudioEngine.staticSfx(false)
      if (!RT.codeRevealed) {
        RT.codeRevealed = true
        pushSub('Through the static, a loop: “Seven. Three. One.” Seven. Three. One.')
      }
    }
  }

  // decays
  if (RT.windowFlash > 0) RT.windowFlash = Math.max(0, RT.windowFlash - dt * 1.6)
  if (RT.lightning > 0) RT.lightning = Math.max(0, RT.lightning - dt * 2.2)
}

function incident(kind: IncidentKind) {
  switch (kind) {
    case 'transformer': {
      AudioEngine.boom()
      RT.windowFlash = 0.6
      const corners = [
        { x: 44, z: 44 },
        { x: -44, z: -44 },
        { x: 44, z: -44 },
        { x: -44, z: 44 },
      ]
      const c = corners[Math.floor(Math.random() * corners.length)]
      emitNoise(c.x, c.z, 140)
      pushSub('A transformer blows — sparks crawl across a dark street.')
      const g = 1 + Math.floor(Math.random() * 3)
      if (!RT.lampGroupsLit[g]) {
        RT.lampGroupsLit[g] = true
        script.push({
          t: RT.nightTime + 55,
          fired: false,
          fn: () => {
            RT.lampGroupsLit[g] = false
          },
        })
      }
      break
    }
    case 'knock':
      AudioEngine.knock()
      pushSub('Three slow knocks on a shutter. Then nothing.')
      break
    case 'siren':
      AudioEngine.siren()
      pushSub('A distant siren rises, dopplers away, dies.')
      break
    case 'pigeons':
      AudioEngine.flap()
      pushSub('Pigeons burst off a ledge, wheeling into the dark.')
      break
    case 'ghost':
      RT.windowFlash = 0.8
      pushSub('Every window on the block twitches bright for half a heartbeat.')
      break
  }
}

function startPhone() {
  RT.phoneRinging = true
  RT.phoneRingT = 26
  AudioEngine.ring(true)
  pushSub('The public phone is ringing.')
}

function startSilence() {
  RT.silence = 45
  AudioEngine.setSilence(true)
  pushSub('The Minute of Silence. Every sound drains out of the city.')
}

function strike() {
  RT.lightning = 1
  AudioEngine.thunder(0.6 + Math.random() * 1.6)
}
