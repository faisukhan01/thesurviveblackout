/**
 * Weapon & impact SFX — realistic pre-synthesized buffers (public/audio).
 * Layered synthesis shipped as OGG: transient crack + noise body + sub thump
 * + room tails. Distance-attenuated, yaw-panned, throttled per key.
 */
import { RT } from '../state/runtime'
import { useStore } from '../state/store'

const FILES: Record<string, string> = {
  shot_pistol: '/audio/shot_pistol.ogg',
  shot_rifle: '/audio/shot_rifle.ogg',
  shot_far: '/audio/shot_far.ogg',
  impact: '/audio/impact.ogg',
  ricochet: '/audio/ricochet.ogg',
  whiz: '/audio/whiz.ogg',
  explosion: '/audio/explosion.ogg',
  hurt: '/audio/hurt.ogg',
  reload: '/audio/reload.ogg',
}

class SfxImpl {
  private ctx: AudioContext | null = null
  private master: GainNode | null = null
  private buffers = new Map<string, AudioBuffer>()
  private loading = false
  private lastPlay = new Map<string, number>()

  private ensure(): AudioContext | null {
    if (!this.ctx) {
      const AC =
        (window as unknown as { AudioContext?: typeof AudioContext }).AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
      if (!AC) return null
      this.ctx = new AC()
      this.master = this.ctx.createGain()
      this.master.gain.value = useStore.getState().settings.volume
      this.master.connect(this.ctx.destination)
      this.loadAll()
    }
    if (this.ctx.state === 'suspended') void this.ctx.resume()
    return this.ctx
  }

  private async loadAll() {
    if (this.loading || !this.ctx) return
    this.loading = true
    const ctx = this.ctx
    await Promise.all(
      Object.entries(FILES).map(async ([key, url]) => {
        try {
          const res = await fetch(url)
          this.buffers.set(key, await ctx.decodeAudioData(await res.arrayBuffer()))
        } catch {
          /* missing sample — skip */
        }
      }),
    )
    this.loading = false
  }

  refreshVolume() {
    if (this.master) this.master.gain.value = useStore.getState().settings.volume
  }

  private play(key: string, x?: number, z?: number, gain = 1, maxD = 26) {
    const ctx = this.ensure()
    if (!ctx || !this.master) return
    const buf = this.buffers.get(key)
    if (!buf) return
    const now = ctx.currentTime
    const minGap = key.startsWith('shot') ? 0.05 : 0.03
    if (now - (this.lastPlay.get(key) ?? -9) < minGap) return
    this.lastPlay.set(key, now)

    let g = gain
    let pan = 0
    if (x !== undefined && z !== undefined) {
      const dx = x - RT.px
      const dz = z - RT.pz
      const d = Math.hypot(dx, dz)
      g *= Math.max(0, 1 - d / maxD) ** 1.6
      if (g < 0.003) return
      const yaw = Math.atan2(dx, dz)
      let rel = yaw - RT.camYaw + Math.PI
      while (rel > Math.PI) rel -= Math.PI * 2
      while (rel < -Math.PI) rel += Math.PI * 2
      pan = Math.max(-1, Math.min(1, Math.sin(rel) * 0.8))
    }
    const src = ctx.createBufferSource()
    src.buffer = buf
    const gn = ctx.createGain()
    gn.gain.value = g
    const p = ctx.createStereoPanner()
    p.pan.value = pan
    src.connect(gn)
    gn.connect(p)
    p.connect(this.master)
    src.start(now, 0, Math.min(buf.duration, 2.4))
  }

  shot(kind: 'pistol' | 'rifle' | 'far', x?: number, z?: number) {
    if (kind === 'pistol') this.play('shot_pistol', undefined, undefined, 0.95, 30)
    else if (kind === 'rifle') this.play('shot_rifle', x, z, 0.85, 26)
    else this.play('shot_far', x, z, 0.7, 40)
  }
  impact(x: number, z: number) {
    this.play('impact', x, z, 0.7, 22)
  }
  whiz() {
    this.play('whiz', RT.px, RT.pz, 0.55, 8)
  }
  ricochet(x: number, z: number) {
    this.play('ricochet', x, z, 0.5, 16)
  }
  boom(x: number, z: number) {
    this.play('explosion', x, z, 1, 46)
  }
  hurt(x: number, z: number) {
    this.play('hurt', x, z, 0.6, 10)
  }
  reload() {
    this.play('reload', undefined, undefined, 0.6, 4)
  }
}

export const Sfx = new SfxImpl()
