import * as Tone from 'tone'

/**
 * Procedural suspense audio engine (Tone.js + Web Audio) — v2, "quiet dread".
 * Design goal: soft, cinematic, never annoying. Constant layers sit barely
 * above silence; stingers are low sub "braams", never screechy chords.
 * Everything is synthesized in-browser: zero audio files, zero licensing risk.
 */
class AudioEngineImpl {
  ready = false

  private master!: Tone.Gain
  private amb!: Tone.Gain
  private windGain!: Tone.Gain
  private rainGain!: Tone.Gain
  private padGain!: Tone.Gain
  private threatGain!: Tone.Gain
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
  private braam!: Tone.Synth
  private braam2!: Tone.Synth
  private braamNoise!: Tone.NoiseSynth
  private membrane!: Tone.MembraneSynth
  private boomNoise!: Tone.NoiseSynth
  private thunderNoise!: Tone.NoiseSynth
  private clickSynth!: Tone.Synth
  private blipSynth!: Tone.Synth
  private sirenOsc!: Tone.Oscillator
  private sirenGain!: Tone.Gain
  private ringLoop!: Tone.Loop

  async init() {
    if (this.ready) return
    try {
      await Tone.start()
      const dest = Tone.getDestination()

      this.master = new Tone.Gain(0.7).connect(dest)
      this.amb = new Tone.Gain(1).connect(this.master)

      // --- ambience: gentle wind + faint city tone ------------------------
      const wind = new Tone.Noise('brown').start()
      const windFilter = new Tone.Filter(260, 'lowpass')
      const autoFilter = new Tone.AutoFilter({ frequency: 0.03, depth: 0.4, baseFrequency: 80 }).start()
      this.windGain = new Tone.Gain(0.05)
      wind.chain(windFilter, autoFilter, this.windGain, this.amb)

      // rain bed for the storm night (silent until Night 3)
      const rain = new Tone.Noise('white').start()
      const rainFilter = new Tone.Filter(1100, 'lowpass')
      this.rainGain = new Tone.Gain(0)
      rain.chain(rainFilter, this.rainGain, this.amb)

      // warm two-note pad, barely audible
      const pad1 = new Tone.Oscillator(110, 'sine').start()
      const pad2 = new Tone.Oscillator(165.2, 'sine').start()
      const pad3 = new Tone.Oscillator(55, 'sine').start()
      this.padGain = new Tone.Gain(0.008)
      pad1.connect(this.padGain)
      pad2.connect(this.padGain)
      const pad3g = new Tone.Gain(0.6)
      pad3.connect(pad3g).connect(this.padGain)
      this.padGain.connect(this.amb)

      // --- threat: soft beating low pad (no saw drone) ---------------------
      const t1 = new Tone.Oscillator(41, 'sine').start()
      const t2 = new Tone.Oscillator(41.7, 'sine').start()
      this.threatGain = new Tone.Gain(0)
      t1.connect(this.threatGain)
      t2.connect(this.threatGain)
      this.threatGain.connect(this.master)

      // --- heartbeat (only above mid threat, soft) --------------------------
      this.hb = new Tone.MembraneSynth({ volume: -12, octaves: 3, pitchDecay: 0.04 })
      this.hbGain = new Tone.Gain(0)
      this.hb.connect(this.hbGain).connect(this.master)
      this.hbLoop = new Tone.Loop((time) => {
        try {
          this.hb.triggerAttackRelease('C1', '4n', time)
        } catch {
          /* headless clock jitter — ignore */
        }
      }, 1.2).start(0)

      // --- footsteps ----------------------------------------------------------
      this.stepSynth = new Tone.NoiseSynth({
        noise: { type: 'pink' },
        envelope: { attack: 0.001, decay: 0.07, sustain: 0, release: 0.02 },
        volume: -26,
      })
      const stepFilter = new Tone.Filter(520, 'bandpass')
      this.stepSynth.connect(stepFilter).connect(this.master)

      // --- one-shots ------------------------------------------------------------
      this.flapSynth = new Tone.NoiseSynth({
        noise: { type: 'pink' },
        envelope: { attack: 0.002, decay: 0.11, sustain: 0, release: 0.05 },
        volume: -24,
      })
      const flapFilter = new Tone.Filter(1400, 'bandpass')
      this.flapSynth.connect(flapFilter).connect(this.master)

      this.membrane = new Tone.MembraneSynth({ volume: -8 })
      this.membrane.connect(this.master)
      this.boomNoise = new Tone.NoiseSynth({
        noise: { type: 'brown' },
        envelope: { attack: 0.01, decay: 1.0, sustain: 0, release: 0.3 },
        volume: -14,
      })
      const boomFilter = new Tone.Filter(200, 'lowpass')
      this.boomNoise.connect(boomFilter).connect(this.master)

      this.thunderNoise = new Tone.NoiseSynth({
        noise: { type: 'brown' },
        envelope: { attack: 0.6, decay: 2.6, sustain: 0, release: 1.4 },
        volume: -10,
      })
      const thunderFilter = new Tone.Filter(180, 'lowpass')
      this.thunderNoise.connect(thunderFilter).connect(this.master)

      this.clickSynth = new Tone.Synth({
        oscillator: { type: 'square' },
        envelope: { attack: 0.001, decay: 0.03, sustain: 0, release: 0.02 },
        volume: -26,
      })
      this.clickSynth.connect(this.master)

      this.blipSynth = new Tone.Synth({ oscillator: { type: 'sine' }, volume: -24 })
      this.blipSynth.connect(this.master)

      // --- cinematic low braam (replaces the dissonant chord) ----------------
      this.braam = new Tone.Synth({
        oscillator: { type: 'sine' },
        envelope: { attack: 0.12, decay: 2.6, sustain: 0.15, release: 2.2 },
        volume: -8,
      })
      this.braam2 = new Tone.Synth({
        oscillator: { type: 'sine' },
        envelope: { attack: 0.14, decay: 2.4, sustain: 0.12, release: 2.0 },
        volume: -12,
      })
      this.braam.connect(this.master)
      this.braam2.connect(this.master)
      this.braamNoise = new Tone.NoiseSynth({
        noise: { type: 'brown' },
        envelope: { attack: 0.3, decay: 1.8, sustain: 0, release: 1 },
        volume: -20,
      })
      const braamFilter = new Tone.Filter(320, 'lowpass')
      this.braamNoise.connect(braamFilter).connect(this.master)

      // --- radio static ---------------------------------------------------------
      this.staticNoise = new Tone.Noise('white').start()
      const staticFilter = new Tone.Filter(1600, 'bandpass')
      staticFilter.Q.value = 1.4
      this.staticGain = new Tone.Gain(0)
      this.staticNoise.chain(staticFilter, this.staticGain, this.master)

      // --- phone ring ------------------------------------------------------------
      const r1 = new Tone.Oscillator(440, 'sine').start()
      const r2 = new Tone.Oscillator(480, 'sine').start()
      this.ringGain = new Tone.Gain(0)
      this.ringMaster = new Tone.Gain(0.0001)
      r1.connect(this.ringGain)
      r2.connect(this.ringGain)
      this.ringGain.connect(this.ringMaster)
      this.ringMaster.connect(this.master)
      this.ringLoop = new Tone.Loop((time) => {
        try {
          const g = this.ringGain.gain
          g.cancelScheduledValues(time)
          g.setValueAtTime(0, time)
          g.linearRampToValueAtTime(0.05, time + 0.04)
          g.setValueAtTime(0.05, time + 1.0)
          g.linearRampToValueAtTime(0, time + 1.15)
        } catch {
          /* headless clock jitter — ignore */
        }
      }, 3.4).start(0)

      // --- generator: distant low engine -----------------------------------------
      const genOsc = new Tone.Oscillator(50, 'sawtooth').start()
      const genFilter = new Tone.Filter(90, 'lowpass')
      const genRumble = new Tone.Noise('brown').start()
      const genRumbleFilter = new Tone.Filter(70, 'lowpass')
      this.genGain = new Tone.Gain(0)
      genOsc.connect(genFilter).connect(this.genGain)
      genRumble.connect(genRumbleFilter).connect(this.genGain)
      const genRumbleGain = new Tone.Gain(0.5)
      genRumbleFilter.connect(genRumbleGain).connect(this.genGain)
      this.genGain.connect(this.master)

      // --- siren (very distant) ------------------------------------------------
      this.sirenOsc = new Tone.Oscillator(560, 'sine').start()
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
    this.master.gain.rampTo(Math.max(0.0001, v) * 0.8, 0.1)
  }

  setAmbience(night: number) {
    if (!this.ready) return
    this.windGain.gain.rampTo(night === 3 ? 0.07 : 0.05, 4)
    this.rainGain.gain.rampTo(night === 3 ? 0.035 : 0, 4)
  }

  setThreat(t: number) {
    if (!this.ready) return
    this.threatGain.gain.rampTo(t * 0.032, 1.6)
    this.hbGain.gain.rampTo(t > 0.55 ? 0.14 + (t - 0.55) * 0.25 : 0, 1)
    this.hbLoop.interval = 1.2 - t * 0.55
  }

  setSilence(on: boolean) {
    if (!this.ready) return
    this.amb.gain.rampTo(on ? 0.012 : 1, 0.8)
  }

  setGenerator(on: boolean, dist01: number) {
    if (!this.ready) return
    const target = on ? 0.02 + dist01 * 0.055 : 0
    this.genGain.gain.rampTo(target, 0.5)
  }

  setRingDist(dist01: number) {
    if (!this.ready) return
    this.ringMaster.gain.rampTo(dist01 > 0.02 ? 0.35 + dist01 * 0.65 : 0.0001, 0.25)
  }

  step(intensity: number) {
    if (!this.ready) return
    this.stepSynth.volume.value = intensity === 2 ? -22 : intensity === 1 ? -27 : -33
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
    this.blipSynth.triggerAttackRelease('A5', '16n')
    const t = Tone.now()
    this.blipSynth.triggerAttackRelease('D6', '16n', t + 0.1)
  }

  stinger() {
    if (!this.ready) return
    this.braam.triggerAttackRelease('C1', '4n')
    this.braam2.triggerAttackRelease('G1', '4n')
    this.braamNoise.triggerAttackRelease('2n')
  }

  boom() {
    if (!this.ready) return
    this.membrane.triggerAttackRelease('C1', '2n')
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
    this.membrane.triggerAttackRelease('G1', '16n', t + 0.26)
  }

  flap() {
    if (!this.ready) return
    const t = Tone.now()
    this.flapSynth.triggerAttackRelease('16n', t)
    this.flapSynth.triggerAttackRelease('16n', t + 0.13)
    this.flapSynth.triggerAttackRelease('32n', t + 0.28)
  }

  siren() {
    if (!this.ready) return
    const t = Tone.now()
    const f = this.sirenOsc.frequency
    f.cancelScheduledValues(t)
    f.setValueAtTime(420, t)
    f.linearRampToValueAtTime(780, t + 1.4)
    f.linearRampToValueAtTime(380, t + 3.2)
    const g = this.sirenGain.gain
    g.cancelScheduledValues(t)
    g.setValueAtTime(0, t)
    g.linearRampToValueAtTime(0.014, t + 0.8)
    g.linearRampToValueAtTime(0, t + 3.4)
  }

  ring(on: boolean) {
    if (!this.ready) return
    this.ringLoop.stop()
    if (on) this.ringLoop.start(0)
  }

  staticSfx(on: boolean) {
    if (!this.ready) return
    this.staticGain.gain.rampTo(on ? 0.05 : 0, on ? 0.05 : 0.2)
  }

  dawn() {
    if (!this.ready) return
    const t = Tone.now()
    ;(['C4', 'E4', 'G4', 'C5'] as const).forEach((n, i) => {
      this.blipSynth.triggerAttackRelease(n, '2n', t + i * 0.35)
    })
  }

  stopAllGameplay() {
    if (!this.ready) return
    this.setThreat(0)
    this.setGenerator(false, 0)
    this.staticSfx(false)
    this.ring(false)
    this.setSilence(false)
    this.setAmbience(1)
  }
}

export const AudioEngine = new AudioEngineImpl()
