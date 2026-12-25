import { RT, pushSub, emitNoise, type PickupRT } from '../state/runtime'
import { WORLD } from './worldgen'
import { Input } from './input'
import { dist } from './collision'
import { AudioEngine } from './audio'

interface Option {
  label: string
  act: () => void
  d: number
}

const PHONE_TIPS = [
  '“They follow the light,” a whisper says. “Kill it when you hear them move.”',
  '“Fuel the machine before the meter dies,” the voice says. “Then walk away from the noise.”',
  '“The dark is not empty. But it is blind. Be quieter than it is curious.”',
]

export function updateInteract() {
  const candidates: Option[] = []
  const consider = (x: number, z: number, r: number, label: string, act: () => void) => {
    const d = dist(RT.px, RT.pz, x, z)
    if (d < r) candidates.push({ label, act, d })
  }

  for (const pk of RT.pickups) {
    if (!pk.active) continue
    const label =
      pk.type === 'battery' ? 'Take battery' :
      pk.type === 'lantern' ? 'Take lantern' :
      pk.type === 'fuel' ? 'Take fuel can' : 'Open supply cache'
    consider(pk.x, pk.z, 1.9, label, () => takePickup(pk))
  }

  if (RT.phoneRinging) consider(WORLD.phone.x, WORLD.phone.z, 2.0, 'Answer the phone', answerPhone)
  consider(WORLD.radio.x, WORLD.radio.z, 2.0, RT.codeRevealed ? 'Listen to the radio' : 'Crank the radio', useRadio)
  if (!RT.kioskLooted) consider(WORLD.kioskLocked.x, WORLD.kioskLocked.z, 2.0, RT.codeRevealed ? 'Unlock kiosk' : 'Kiosk (locked)', useKioskLocked)
  if (!RT.kioskOpenLooted) consider(WORLD.kioskOpen.x, WORLD.kioskOpen.z, 2.0, 'Open kiosk', useKioskOpen)
  consider(WORLD.generator.x, WORLD.generator.z, 2.2, RT.generatorOn ? 'Kill the generator' : 'Start the generator', toggleGenerator)

  let best: Option | null = null
  for (const c of candidates) {
    if (!best || c.d < best.d) best = c
  }

  RT.prompt = best ? `${best.label} — E` : ''
  if (best && Input.consumePress('KeyE')) best.act()
}

function takePickup(pk: PickupRT) {
  pk.active = false
  AudioEngine.pickup()
  switch (pk.type) {
    case 'battery':
      if (RT.battery < 100) RT.battery = Math.min(100, RT.battery + 30)
      else RT.spareBatteries++
      RT.lowBatWarned = false
      break
    case 'lantern':
      if (RT.lanterns < 3) RT.lanterns++
      break
    case 'fuel':
      RT.fuel += 35
      pushSub('Fuel can. The generator drinks it faster than you would like.')
      break
    case 'cache':
      RT.cachesFound++
      RT.battery = Math.min(100, RT.battery + 35)
      pushSub(`Cache ${RT.cachesFound}/3 recovered — spare cells inside.`)
      break
  }
}

function answerPhone() {
  RT.phoneRinging = false
  RT.phoneAnswered = true
  AudioEngine.ring(false)
  emitNoise(WORLD.phone.x, WORLD.phone.z, 8)
  pushSub(PHONE_TIPS[Math.floor(Math.random() * PHONE_TIPS.length)])
}

function useRadio() {
  if (RT.radioT <= 0) {
    RT.radioT = RT.codeRevealed ? 0.8 : 4
    AudioEngine.staticSfx(true)
    emitNoise(WORLD.radio.x, WORLD.radio.z, 10)
  }
}

function useKioskLocked() {
  if (RT.codeRevealed && !RT.kioskLooted) {
    RT.kioskLooted = true
    RT.spareBatteries += 2
    if (RT.lanterns < 3) RT.lanterns++
    AudioEngine.pickup()
    pushSub('The keypad blinks green. Inside: cells and a lantern, left like a test you barely passed.')
  } else {
    AudioEngine.click()
    pushSub('Locked. The keypad waits for a code — the radio loop repeats one.')
  }
}

function useKioskOpen() {
  if (!RT.kioskOpenLooted) {
    RT.kioskOpenLooted = true
    RT.battery = Math.min(100, RT.battery + 25)
    AudioEngine.pickup()
    pushSub('A community shelf: a strip of cells, left for whoever needs them.')
  }
}

function toggleGenerator() {
  if (RT.generatorOn) {
    RT.generatorOn = false
    AudioEngine.click()
    pushSub('The generator spins down. Silence costs nothing. Yet.')
  } else if (RT.fuel <= 0) {
    AudioEngine.click()
    pushSub('Dry tank. Find fuel cans — red, heavy, rare.')
  } else {
    RT.generatorOn = true
    AudioEngine.click()
    emitNoise(WORLD.generator.x, WORLD.generator.z, 200)
    pushSub('The generator ROARS awake. The whole block hears it. So does everything else.')
  }
}
