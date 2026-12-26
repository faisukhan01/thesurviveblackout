import * as Tone from 'tone'

/**
 * PORT MERIDIAN audio engine v3 — GTA-style layered soundscape.
 * Everything is synthesized (Tone.js / Web Audio): zero audio files.
 *
 * Layers (all mix into buses):
 *   music    — menu/loading theme (synthwave loop), mission stingers
 *   ambience — city bed: traffic drone, day birds / night crickets, wind
 *   action   — police siren wail, robbery alarm, car engine, footsteps
 *   ui       — hover/click/back/start, cash register, radio chatter
 *
 * The game drives the mix per-frame via setAmbience/setSiren/setAlarm/
 * setEngine; one-shots are fire-and-forget.
 */
class AudioEngineImpl {
  ready = false

  private master!: Tone.Gain
  private musicBus!: Tone.Gain
  private ambBus!: Tone.Gain
  private actBus!: Tone.Gain
  private uiBus!: Tone.Gain

  // menu music
  private menuGain!: Tone.Gain
  private musicNodes: { stop: () => void }[] = []
  private menuOn = false

  // city bed
  private trafficGain!: Tone.Gain
  private dayGain!: Tone.Gain
  private nightGain!: Tone.Gain
  private windGain!: Tone.Gain

  // siren / alarm / engine (continuous)
  private sirenOsc!: Tone.Oscillator
  private sirenOsc2!: Tone.Oscillator
  private sirenPan!: Tone.Panner
  private sirenGain!: Tone.Gain
  private sirenPlayer: Tone.Player | null = null
  private sirenLoopReady = false
  private alarmGain!: Tone.Gain
  private engineOsc!: Tone.Oscillator
  private engineNoise!: Tone.Noise
  private engineFilter!: Tone.Filter
  private engineGain!: Tone.Gain

  // one-shot synths
  private stepSynth!: Tone.NoiseSynth
  private tickSynth!: Tone.Synth
  private hoverSynth!: Tone.Synth
  private backSynth!: Tone.Synth
  private bellSynth!: Tone.FMSynth
  private drawerSynth!: Tone.NoiseSynth
  private radioSynth!: Tone.Synth
  private hitSynth!: Tone.MembraneSynth
  private arpSynth!: Tone.PolySynth

  async init() {
    if (this.ready) return
    try {
      await Tone.start()
      const limiter = new Tone.Limiter(-1).toDestination()
      this.master = new Tone.Gain(0.75).connect(limiter)
      this.musicBus = new Tone.Gain(0.9).connect(this.master)
      this.ambBus = new Tone.Gain(0.9).connect(this.master)
      this.actBus = new Tone.Gain(1).connect(this.master)
      this.uiBus = new Tone.Gain(0.9).connect(this.master)

      this.buildCityBed()
      this.buildSiren()
      this.buildAlarm()
      this.buildEngine()
      this.buildOneShots()

      await Tone.Transport.start()
      this.ready = true
    } catch (e) {
      console.warn('Audio init failed', e)
    }
  }

  // ------------------------------------------------------------- city bed --
  private buildCityBed() {
    this.dayGain = new Tone.Gain(0.7)
    this.dayGain.connect(this.ambBus)
    this.nightGain = new Tone.Gain(0.5)
    this.nightGain.connect(this.ambBus)

    // constant traffic drone — filtered brown noise with a slow wobble
    const drone = new Tone.Noise('brown').start()
    const droneFilter = new Tone.Filter(320, 'lowpass')
    const wobble = new Tone.AutoFilter({ frequency: 0.06, depth: 0.5, baseFrequency: 120 }).start()
    this.trafficGain = new Tone.Gain(0.05)
    drone.chain(droneFilter, wobble, this.trafficGain, this.ambBus)

    // wind layer
    const wind = new Tone.Noise('pink').start()
    const windFilter = new Tone.Filter(420, 'lowpass')
    this.windGain = new Tone.Gain(0.02)
    wind.chain(windFilter, this.windGain, this.ambBus)

    // day: songbirds — random high chirps
    const birdSynth = new Tone.Synth({
      oscillator: { type: 'sine' },
      envelope: { attack: 0.005, decay: 0.09, sustain: 0, release: 0.05 },
      volume: -30,
    })
    const birdPan = new Tone.Panner(0.6).connect(this.dayGain)
    birdSynth.connect(birdPan)
    const birdNotes = ['G6', 'A5', 'E6', 'D6', 'C6']
    const birdLoop = new Tone.Loop((time) => {
      if (Math.random() < 0.55) return
      const n = birdNotes[Math.floor(Math.random() * birdNotes.length)]
      try {
        birdSynth.triggerAttackRelease(n, '32n', time)
        birdSynth.triggerAttackRelease(n === 'A5' ? 'C6' : 'B5', '32n', time + 0.11)
      } catch { /* jitter */ }
    }, 0.9).start(0)
    this.musicNodes.push({ stop: () => birdLoop.stop() })

    // night: crickets — fast high pulses + the odd distant dog bark
    const cricketSynth = new Tone.NoiseSynth({
      noise: { type: 'white' },
      envelope: { attack: 0.001, decay: 0.02, sustain: 0, release: 0.01 },
      volume: -36,
    })
    const cricketFilter = new Tone.Filter(5200, 'bandpass')
    cricketFilter.Q.value = 8
    const cricketPan = new Tone.Panner(-0.4).connect(this.nightGain)
    cricketSynth.chain(cricketFilter, cricketPan)
    const cricketLoop = new Tone.Loop((time) => {
      if (Math.random() < 0.3) return
      try {
        for (let i = 0; i < 3; i++) cricketSynth.triggerAttackRelease('64n', time + i * 0.06)
      } catch { /* jitter */ }
    }, 0.42).start(0)
    this.musicNodes.push({ stop: () => cricketLoop.stop() })
  }

  // ---------------------------------------------------------------- siren --
  private buildSiren() {
    this.sirenOsc = new Tone.Oscillator(650, 'triangle').start()
    this.sirenOsc2 = new Tone.Oscillator(660, 'triangle').start()
    this.sirenPan = new Tone.Panner(0)
    this.sirenGain = new Tone.Gain(0)
    const sFilter = new Tone.Filter(1200, 'lowpass')
    this.sirenOsc.connect(sFilter)
    this.sirenOsc2.connect(sFilter)
    sFilter.connect(this.sirenPan).connect(this.sirenGain).connect(this.actBus)

    // prefer a real recorded wail (public/audio/siren_loop.ogg) — synthesized
    // oscillators stay as the fallback when the sample is unavailable
    new Tone.ToneAudioBuffer('/audio/siren_loop.ogg', (buf) => {
      if (!buf.loaded || this.sirenLoopReady) return
      this.sirenLoopReady = true
      try {
        this.sirenOsc.stop()
        this.sirenOsc2.stop()
      } catch { /* already stopped */ }
      this.sirenPlayer = new Tone.Player({ url: buf, loop: true }).connect(this.sirenPan)
      this.sirenPlayer.start()
    })
  }

  /** Continuous wail; intensity 0..1 by chase proximity, pan -1..1 by direction. */
  setSiren(intensity: number, pan = 0) {
    if (!this.ready) return
    const t = Tone.now()
    const target = intensity > 0 ? 0.05 + intensity * 0.22 : 0
    this.sirenGain.gain.rampTo(target, 0.4)
    this.sirenPan.pan.rampTo(Math.max(-1, Math.min(1, pan)), 0.3)
    if (this.sirenLoopReady) return // recorded wail loops on its own
    // synthesized wail sweep (fallback)
    const f = this.sirenOsc.frequency
    const f2 = this.sirenOsc2.frequency
    f.cancelScheduledValues(t)
    f2.cancelScheduledValues(t)
    const base = 620
    f.setValueAtTime(base, t)
    f.linearRampToValueAtTime(base + 260, t + 1.1)
    f.linearRampToValueAtTime(base - 140, t + 2.2)
    f2.setValueAtTime(base + 8, t)
    f2.linearRampToValueAtTime(base + 268, t + 1.1)
    f2.linearRampToValueAtTime(base - 132, t + 2.2)
  }

  // ----------------------------------------------------------------- alarm --
  private buildAlarm() {
    // classic bank alarm: two detuned squares pulsing
    const a1 = new Tone.Oscillator(880, 'square').start()
    const a2 = new Tone.Oscillator(932, 'square').start()
    const pulse = new Tone.LFO(3.6, 0, 1).start()
    const shaper = new Tone.Filter(1600, 'bandpass')
    this.alarmGain = new Tone.Gain(0)
    const mix = new Tone.Gain(0.5)
    a1.connect(mix)
    a2.connect(mix)
    mix.chain(shaper, this.alarmGain)
    pulse.connect(this.alarmGain.gain)
    this.alarmGain.connect(this.actBus)
    this.alarmGain.gain.value = 0
  }

  /** Robbery alarm level 0..1 (decays as you get away). */
  setAlarm(level: number) {
    if (!this.ready) return
    this.alarmGain.gain.rampTo(Math.max(0, Math.min(1, level)) * 0.045, 0.6)
  }

  // ---------------------------------------------------------------- engine --
  private buildEngine() {
    this.engineOsc = new Tone.Oscillator(55, 'sawtooth').start()
    this.engineNoise = new Tone.Noise('brown').start()
    this.engineFilter = new Tone.Filter(240, 'lowpass')
    this.engineGain = new Tone.Gain(0)
    const nFilter = new Tone.Filter(180, 'lowpass')
    this.engineOsc.connect(this.engineFilter)
    this.engineNoise.connect(nFilter).connect(this.engineFilter)
    this.engineFilter.connect(this.engineGain).connect(this.actBus)
  }

  setEngine(on: boolean, speed01: number) {
    if (!this.ready) return
    const target = on ? 0.05 + speed01 * 0.09 : 0
    this.engineGain.gain.rampTo(target, 0.25)
    const freq = 52 + speed01 * 130
    this.engineOsc.frequency.rampTo(freq, 0.2)
    this.engineFilter.frequency.rampTo(220 + speed01 * 900, 0.2)
  }

  // ------------------------------------------------------------- one-shots --
  private buildOneShots() {
    this.stepSynth = new Tone.NoiseSynth({
      noise: { type: 'pink' },
      envelope: { attack: 0.001, decay: 0.07, sustain: 0, release: 0.02 },
      volume: -26,
    })
    const stepFilter = new Tone.Filter(640, 'bandpass')
    this.stepSynth.connect(stepFilter).connect(this.actBus)

    this.tickSynth = new Tone.Synth({
      oscillator: { type: 'square' },
      envelope: { attack: 0.001, decay: 0.035, sustain: 0, release: 0.02 },
      volume: -24,
    }).connect(this.uiBus)

    this.hoverSynth = new Tone.Synth({
      oscillator: { type: 'sine' },
      envelope: { attack: 0.001, decay: 0.05, sustain: 0, release: 0.03 },
      volume: -30,
    }).connect(this.uiBus)

    this.backSynth = new Tone.Synth({
      oscillator: { type: 'triangle' },
      envelope: { attack: 0.001, decay: 0.08, sustain: 0, release: 0.05 },
      volume: -26,
    }).connect(this.uiBus)

    this.bellSynth = new Tone.FMSynth({
      harmonicity: 3.2,
      modulationIndex: 12,
      envelope: { attack: 0.001, decay: 0.9, sustain: 0, release: 0.6 },
      volume: -12,
    }).connect(this.uiBus)

    this.drawerSynth = new Tone.NoiseSynth({
      noise: { type: 'brown' },
      envelope: { attack: 0.002, decay: 0.14, sustain: 0, release: 0.08 },
      volume: -14,
    })
    const dFilter = new Tone.Filter(500, 'lowpass')
    this.drawerSynth.connect(dFilter).connect(this.uiBus)

    this.radioSynth = new Tone.Synth({
      oscillator: { type: 'square' },
      envelope: { attack: 0.001, decay: 0.05, sustain: 0, release: 0.02 },
      volume: -28,
    })
    const rFilter = new Tone.Filter(1800, 'bandpass')
    rFilter.Q.value = 2
    this.radioSynth.connect(rFilter).connect(this.uiBus)

    this.hitSynth = new Tone.MembraneSynth({ volume: -6, octaves: 4, pitchDecay: 0.09 }).connect(this.uiBus)

    this.arpSynth = new Tone.PolySynth(Tone.Synth, {
      oscillator: { type: 'triangle' },
      envelope: { attack: 0.01, decay: 0.4, sustain: 0.1, release: 0.6 },
      volume: -17,
    }).connect(this.musicBus)
  }

  // ------------------------------------------------------------ menu music --
  /** GTA-style synthwave loading theme. on=true starts the loop. */
  setMenuMusic(on: boolean) {
    if (!this.ready) return
    if (on === this.menuOn) return
    this.menuOn = on
    if (!on) {
      this.menuGain?.gain.rampTo(0, 1.2)
      window.setTimeout(() => {
        this.musicNodes.forEach((n) => n.stop())
        this.musicNodes = []
        this.menuGain?.dispose()
        this.menuGain = undefined as unknown as Tone.Gain
      }, 1400)
      return
    }
    this.menuGain = new Tone.Gain(0).connect(this.musicBus)
    this.menuGain.gain.rampTo(0.5, 2.5)

    const bpm = 96
    Tone.Transport.bpm.value = bpm

    // bass sequence (A minor: A G F G)
    const bass = new Tone.MonoSynth({
      oscillator: { type: 'sawtooth' },
      filter: { Q: 2, type: 'lowpass' },
      filterEnvelope: { attack: 0.01, decay: 0.2, sustain: 0.2, baseFrequency: 90, octaves: 2.4 },
      envelope: { attack: 0.01, decay: 0.18, sustain: 0.3, release: 0.2 },
      volume: -15,
    }).connect(this.menuGain)
    const bassLine = [
      'A1', null, 'A1', 'A2', null, 'G1', null, null,
      'F1', null, 'F1', 'F2', null, 'G1', null, 'B1',
    ]
    const bassSeq = new Tone.Sequence((time, note) => {
      if (note) bass.triggerAttackRelease(note, '16n', time)
    }, bassLine, '8n').start(0)

    // kick + hats
    const kick = new Tone.MembraneSynth({ volume: -14, pitchDecay: 0.035, octaves: 5 }).connect(this.menuGain)
    const kickLoop = new Tone.Loop((time) => kick.triggerAttackRelease('C1', '8n', time), '2n').start(0)
    const hat = new Tone.NoiseSynth({
      noise: { type: 'white' },
      envelope: { attack: 0.001, decay: 0.03, sustain: 0 },
      volume: -32,
    })
    const hatFilter = new Tone.Filter(7000, 'highpass')
    hat.chain(hatFilter, this.menuGain)
    const hatLoop = new Tone.Loop((time) => {
      if (Math.random() < 0.2) return
      hat.triggerAttackRelease('64n', time)
    }, '8n').start(0)

    // pad chords every bar (Am F C G)
    const pad = new Tone.PolySynth(Tone.Synth, {
      oscillator: { type: 'fatsawtooth', count: 3, spread: 24 },
      envelope: { attack: 1.4, decay: 0.4, sustain: 0.5, release: 2.4 },
      volume: -27,
    }).connect(this.menuGain)
    const chords = [
      ['A2', 'C3', 'E3'],
      ['F2', 'A2', 'C3'],
      ['C3', 'E3', 'G3'],
      ['G2', 'B2', 'D3'],
    ]
    let bar = 0
    const padLoop = new Tone.Loop((time) => {
      try {
        pad.triggerAttackRelease(chords[bar % 4], '1m', time)
      } catch { /* jitter */ }
      bar++
    }, '1m').start(0)

    this.musicNodes.push(
      { stop: () => { bassSeq.stop(); bassSeq.dispose() } },
      { stop: () => { kickLoop.stop(); kickLoop.dispose() } },
      { stop: () => { hatLoop.stop(); hatLoop.dispose() } },
      { stop: () => { padLoop.stop(); padLoop.dispose() } },
    )
  }

  // ------------------------------------------------------------------ sfx --
  step(intensity: number) {
    if (!this.ready) return
    this.stepSynth.volume.value = intensity === 2 ? -22 : intensity === 1 ? -27 : -33
    this.stepSynth.triggerAttackRelease('32n')
  }

  cash() {
    if (!this.ready) return
    try {
      this.drawerSynth.triggerAttackRelease('16n')
      const t = Tone.now()
      this.bellSynth.triggerAttackRelease('E6', '8n', t + 0.07)
      this.bellSynth.triggerAttackRelease('B5', '8n', t + 0.16)
    } catch { /* jitter */ }
  }

  uiHover() {
    if (!this.ready) return
    try { this.hoverSynth.triggerAttackRelease('E6', '64n') } catch { /* jitter */ }
  }

  uiClick() {
    if (!this.ready) return
    try { this.tickSynth.triggerAttackRelease('C6', '64n') } catch { /* jitter */ }
  }

  uiBack() {
    if (!this.ready) return
    try { this.backSynth.triggerAttackRelease('G4', '32n') } catch { /* jitter */ }
  }

  uiStart() {
    if (!this.ready) return
    try {
      const t = Tone.now()
      this.arpSynth.triggerAttackRelease(['A3', 'E4'], '8n', t)
      this.arpSynth.triggerAttackRelease(['A4', 'C5'], '8n', t + 0.18)
    } catch { /* jitter */ }
  }

  /** Police radio chatter blip + squelch. */
  radio() {
    if (!this.ready) return
    try {
      const t = Tone.now()
      const pattern = [0, 0.09, 0.15, 0.28, 0.34, 0.5]
      pattern.forEach((dt, i) => this.radioSynth.triggerAttackRelease(i % 2 ? 'A5' : 'E5', '64n', t + dt))
    } catch { /* jitter */ }
  }

  /** Mission start — two-note rise + swell. */
  stingerStart() {
    if (!this.ready) return
    try {
      const t = Tone.now()
      this.hitSynth.triggerAttackRelease('C2', '8n', t)
      this.arpSynth.triggerAttackRelease(['E4', 'B4'], '4n', t + 0.12)
    } catch { /* jitter */ }
  }

  /** Mission success — cash arpeggio. */
  stingerSuccess() {
    if (!this.ready) return
    try {
      const t = Tone.now()
      ;(['C4', 'E4', 'G4', 'C5', 'E5'] as const).forEach((n, i) =>
        this.arpSynth.triggerAttackRelease(n, '8n', t + i * 0.09),
      )
    } catch { /* jitter */ }
  }

  /** Mission fail — descending minor. */
  stingerFail() {
    if (!this.ready) return
    try {
      const t = Tone.now()
      ;(['E4', 'C4', 'A3'] as const).forEach((n, i) => this.arpSynth.triggerAttackRelease(n, '4n', t + i * 0.22))
    } catch { /* jitter */ }
  }

  /** BUSTED — heavy hit + falling siren. */
  bustedSting() {
    if (!this.ready) return
    try {
      const t = Tone.now()
      this.hitSynth.triggerAttackRelease('C1', '2n', t)
      this.radioSynth.triggerAttackRelease('C6', '4n', t + 0.1)
      this.radioSynth.triggerAttackRelease('G4', '4n', t + 0.45)
    } catch { /* jitter */ }
  }

  // ------------------------------------------------------------------ mix --
  setVolume(v: number) {
    if (!this.ready) return
    this.master.gain.rampTo(Math.max(0.0001, v) * 0.85, 0.1)
  }

  /** night01: 0 = day, 1 = night — crossfades the city bed. */
  setAmbience(night01: number) {
    if (!this.ready) return
    this.trafficGain.gain.rampTo(0.045 + night01 * 0.01, 1.5)
    this.windGain.gain.rampTo(0.015 + night01 * 0.02, 1.5)
    this.dayGain.gain.rampTo(0.7 * (1 - night01), 2)
    this.nightGain.gain.rampTo(0.5 * night01, 2)
  }

  stopAllGameplay() {
    if (!this.ready) return
    this.setSiren(0)
    this.setAlarm(0)
    this.setEngine(false, 0)
    this.setMenuMusic(false)
  }
}

export const AudioEngine = new AudioEngineImpl()
