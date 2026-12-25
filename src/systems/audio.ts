import * as Tone from 'tone'

/**
 * Procedural suspense audio engine (Tone.js + Web Audio).
 * Everything is synthesized in-browser: zero audio files, zero licensing risk.
 * "Spatialization" is gain-by-distance computed in the game loop.
 */
class AudioEngineImpl {
  ready = false

  private master!: Tone.Gain
  private amb!: Tone.Gain
  private windGain!: Tone.Gain
  private droneGain!: Tone.Gain
  private droneOsc!: Tone.Oscillator
  private hb!: Tone.MembraneSynth
  private hbGain!: Tone.Gain
  private hbLoop!: Tone.Loop
  private stepSynth!: Tone.NoiseSynth
  private flapSynth!: Tone.NoiseSynth
  private staticNoise!: Tone.Noise
  private staticGain!: Tone.Gain
  private ringGain!: Tone.Gain
  private ringMaster!: Tone.Gain
  private genGain!: Tone.Gain
  private poly!: Tone.PolySynth<Tone.FMSynth>
  private dawnPad!: Tone.PolySynth<Tone.Synth>
  private membrane!: Tone.MembraneSynth
  private boomNoise!: Tone.NoiseSynth
  private thunderNoise!: Tone.NoiseSynth
  private clickSynth!: Tone.MembraneSynth
  private blipSynth!: Tone.Synth
  private sirenOsc!: Tone.Oscillator
  private sirenGain!: Tone.Gain
  private ringLoop!: Tone.Loop

  async init() {
    if (this.ready) return
    try {
      await Tone.start()
      const dest = Tone.getDestination()

      this.master = new Tone.Gain(0.8).connect(dest)
      this.amb = new Tone.Gain(1).connect(this.master)

      // --- ambience: wind + city hum -------------------------------------
      const wind = new Tone.Noise('brown').start()
      const windFilter = new Tone.Filter(300, 'lowpass')
      const autoFilter = new Tone.AutoFilter('0.05').start()
      this.windGain = new Tone.Gain(0.14)
      wind.chain(windFilter, autoFilter, this.windGain, this.amb)

      const hum1 = new Tone.Oscillator(46, 'sine').start()
      const hum1g = new Tone.Gain(0.035)
      hum1.connect(hum1g).connect(this.amb)
      const hum2 = new Tone.Oscillator(92, 'triangle').start()
      const hum2g = new Tone.Gain(0.011)
      hum2.connect(hum2g).connect(this.amb)

      // --- threat drone ----------------------------------------------------
      this.droneOsc = new Tone.Oscillator(34, 'sawtooth').start()
      const droneFilter = new Tone.Filter(120, 'lowpass')
      this.droneGain = new Tone.Gain(0)
      this.droneOsc.chain(droneFilter, this.droneGain, this.master)

      // --- heartbeat --------------------------------------------------------
      this.hb = new Tone.MembraneSynth({ volume: -3, octaves: 4, pitchDecay: 0.035 })
      this.hbGain = new Tone.Gain(0)
      this.hb.connect(this.hbGain).connect(this.master)
      this.hbLoop = new Tone.Loop((time) => {
        this.hb.triggerAttackRelease('C1', '4n', time)
      }, 1.3).start(0)

      // --- footsteps --------------------------------------------------------
      this.stepSynth = new Tone.NoiseSynth({
        noise: { type: 'pink' },
        envelope: { attack: 0.001, decay: 0.09, sustain: 0, release: 0.03 },
        volume: -14,
      })
      const stepFilter = new Tone.Filter(850, 'bandpass')
      this.stepSynth.connect(stepFilter).connect(this.master)

      // --- misc one-shots ----------------------------------------------------
      this.flapSynth = new Tone.NoiseSynth({
        noise: { type: 'white' },
        envelope: { attack: 0.002, decay: 0.12, sustain: 0, release: 0.05 },
        volume: -16,
      })
      const flapFilter = new Tone.Filter(1900, 'bandpass')
      this.flapSynth.connect(flapFilter).connect(this.master)

      this.membrane = new Tone.MembraneSynth({ volume: -2 })
      this.membrane.connect(this.master)
      this.boomNoise = new Tone.NoiseSynth({
        noise: { type: 'white' },
        envelope: { attack: 0.01, decay: 1.2, sustain: 0, release: 0.2 },
        volume: -6,
      })
      const boomFilter = new Tone.Filter(240, 'lowpass')
      this.boomNoise.connect(boomFilter).connect(this.master)

      this.thunderNoise = new Tone.NoiseSynth({
        noise: { type: 'brown' },
        envelope: { attack: 0.5, decay: 2.8, sustain: 0, release: 1 },
        volume: -4,
      })
      const thunderFilter = new Tone.Filter(160, 'lowpass')
      this.thunderNoise.connect(thunderFilter).connect(this.master)

      this.clickSynth = new Tone.MembraneSynth({ volume: -14 })
      this.clickSynth.connect(this.master)

      this.blipSynth = new Tone.Synth({ oscillator: { type: 'sine' }, volume: -18 })
      this.blipSynth.connect(this.master)

      this.poly = new Tone.PolySynth(Tone.FMSynth, { volume: -10 })
      this.poly.connect(this.master)

      this.dawnPad = new Tone.PolySynth(Tone.Synth, {
        oscillator: { type: 'sine' },
        envelope: { attack: 2.4, decay: 1, sustain: 0.6, release: 3 },
        volume: -20,
      })
      this.dawnPad.connect(this.master)

      // --- radio static -------------------------------------------------------
      this.staticNoise = new Tone.Noise('white').start()
      const staticFilter = new Tone.Filter(1400, 'bandpass')
      staticFilter.Q.value = 1.6
      this.staticGain = new Tone.Gain(0)
      this.staticNoise.chain(staticFilter, this.staticGain, this.master)

      // --- phone ring -----------------------------------------------------------
      const r1 = new Tone.Oscillator(440, 'sine').start()
      const r2 = new Tone.Oscillator(480, 'sine').start()
      this.ringGain = new Tone.Gain(0)
      this.ringMaster = new Tone.Gain(0.0001)
      r1.connect(this.ringGain)
      r2.connect(this.ringGain)
      this.ringGain.connect(this.ringMaster)
      this.ringMaster.connect(this.master)
      this.ringLoop = new Tone.Loop((time) => {
        const g = this.ringGain.gain
        g.cancelScheduledValues(time)
        g.setValueAtTime(0, time)
        g.linearRampToValueAtTime(0.14, time + 0.04)
        g.setValueAtTime(0.14, time + 1.0)
        g.linearRampToValueAtTime(0, time + 1.15)
      }, 3.2).start(0)

      // --- generator --------------------------------------------------------------
      const genOsc = new Tone.Oscillator(54, 'sawtooth').start()
      const genFilter = new Tone.Filter(130, 'lowpass')
      const genRumble = new Tone.Noise('brown').start()
      const genRumbleFilter = new Tone.Filter(90, 'lowpass')
      this.genGain = new Tone.Gain(0)
      genOsc.connect(genFilter).connect(this.genGain)
      genRumble.connect(genRumbleFilter).connect(this.genGain)
      this.genGain.connect(this.master)

      // --- siren -----------------------------------------------------------------
      this.sirenOsc = new Tone.Oscillator(600, 'sine').start()
      this.sirenGain = new Tone.Gain(0)
      this.sirenOsc.connect(this.sirenGain).connect(this.master)

      await Tone.Transport.start()
      this.ready = true
    } catch (e) {
      console.warn('Audio init failed', e)
    }
  }

  setVolume(v: number) {
    if (!this.ready) return
    this.master.gain.rampTo(Math.max(0.0001, v) * 0.9, 0.1)
  }

  setAmbience(night: number) {
    if (!this.ready) return
    this.windGain.gain.rampTo(night === 3 ? 0.24 : 0.14, 3)
  }

  setThreat(t: number) {
    if (!this.ready) return
    this.droneGain.gain.rampTo(t * 0.075, 1.2)
    this.droneOsc.frequency.rampTo(34 + t * 12, 2)
    this.hbGain.gain.rampTo(t > 0.12 ? 0.28 + t * 0.3 : 0, 0.8)
    this.hbLoop.interval = 1.45 - t * 0.85
  }

  setSilence(on: boolean) {
    if (!this.ready) return
    this.amb.gain.rampTo(on ? 0.02 : 1, 0.8)
  }

  setGenerator(on: boolean, dist01: number) {
    if (!this.ready) return
    const target = on ? 0.08 + dist01 * 0.2 : 0
    this.genGain.gain.rampTo(target, 0.5)
  }

  setRingDist(dist01: number) {
    if (!this.ready) return
    this.ringMaster.gain.rampTo(dist01 > 0.02 ? 0.3 + dist01 * 0.7 : 0.0001, 0.25)
  }

  step(intensity: number) {
    if (!this.ready) return
    this.stepSynth.volume.value = intensity === 2 ? -9 : intensity === 1 ? -14 : -20
    this.stepSynth.triggerAttackRelease('32n')
  }

  click() {
    if (!this.ready) return
    this.clickSynth.triggerAttackRelease('C6', '64n')
  }

  reload() {
    if (!this.ready) return
    this.clickSynth.triggerAttackRelease('C5', '32n')
    const t = Tone.now()
    this.clickSynth.triggerAttackRelease('E5', '32n', t + 0.12)
  }

  pickup() {
    if (!this.ready) return
    this.blipSynth.triggerAttackRelease('E5', '16n')
    const t = Tone.now()
    this.blipSynth.triggerAttackRelease('G5', '16n', t + 0.09)
  }

  stinger() {
    if (!this.ready) return
    this.poly.triggerAttackRelease(['C2', 'F#2', 'G2'], '2n')
  }

  boom() {
    if (!this.ready) return
    this.membrane.triggerAttackRelease('C0', '2n')
    this.boomNoise.triggerAttackRelease('2n')
  }

  thunder(delay: number) {
    if (!this.ready) return
    window.setTimeout(() => {
      if (!this.ready) return
      this.thunderNoise.triggerAttackRelease('1n')
      this.membrane.triggerAttackRelease('C1', '2n')
    }, delay * 1000)
  }

  knock() {
    if (!this.ready) return
    const t = Tone.now()
    this.membrane.triggerAttackRelease('G1', '16n', t)
    this.membrane.triggerAttackRelease('G1', '16n', t + 0.24)
  }

  flap() {
    if (!this.ready) return
    const t = Tone.now()
    this.flapSynth.triggerAttackRelease('16n', t)
    this.flapSynth.triggerAttackRelease('16n', t + 0.12)
    this.flapSynth.triggerAttackRelease('32n', t + 0.26)
  }

  siren() {
    if (!this.ready) return
    const t = Tone.now()
    const f = this.sirenOsc.frequency
    f.cancelScheduledValues(t)
    f.setValueAtTime(420, t)
    f.linearRampToValueAtTime(880, t + 1.4)
    f.linearRampToValueAtTime(360, t + 3.2)
    const g = this.sirenGain.gain
    g.cancelScheduledValues(t)
    g.setValueAtTime(0, t)
    g.linearRampToValueAtTime(0.028, t + 0.8)
    g.linearRampToValueAtTime(0, t + 3.4)
  }

  ring(on: boolean) {
    if (!this.ready) return
    this.ringLoop.stop(on ? 0 : undefined)
    if (on) this.ringLoop.start(0)
  }

  staticSfx(on: boolean) {
    if (!this.ready) return
    this.staticGain.gain.rampTo(on ? 0.12 : 0, on ? 0.05 : 0.2)
  }

  dawn() {
    if (!this.ready) return
    this.dawnPad.triggerAttackRelease(['C3', 'E3', 'G3', 'B3'], '1m')
  }

  stopAllGameplay() {
    if (!this.ready) return
    this.setThreat(0)
    this.setGenerator(false, 0)
    this.staticSfx(false)
    this.ring(false)
    this.setSilence(false)
  }
}

export const AudioEngine = new AudioEngineImpl()
