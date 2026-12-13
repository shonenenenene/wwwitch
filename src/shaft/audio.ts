// Весь звук синтезируется локально после действия посетителя.
export class Soundscape {
  private ctx?: AudioContext
  private master?: GainNode
  private air?: AudioBuffer
  private playing = false

  private init() {
    const ctx = this.ctx = new AudioContext()
    const master = this.master = ctx.createGain()
    master.gain.value = 0
    master.connect(ctx.destination)

    const air = this.air = ctx.createBuffer(1, ctx.sampleRate * 6, ctx.sampleRate)
    const channel = air.getChannelData(0)
    for (let i = 0; i < channel.length; i++) channel[i] = Math.random() * 2 - 1
    const wind = ctx.createBufferSource()
    wind.buffer = air
    wind.loop = true
    const filter = ctx.createBiquadFilter()
    filter.type = 'lowpass'
    filter.frequency.value = 480
    const sweep = ctx.createOscillator(), sweepDepth = ctx.createGain()
    sweep.frequency.value = .086
    sweepDepth.gain.value = 245
    sweep.connect(sweepDepth).connect(filter.frequency)
    wind.connect(filter).connect(master)
    sweep.start()
    wind.start()

    for (const [frequency, volume, rate] of [[48, .17, .073], [49.3, .11, .047], [72, .07, .13], [144.4, .029, .091], [292, .012, .035]]) {
      const tone = ctx.createOscillator(), amp = ctx.createGain()
      tone.frequency.value = frequency
      amp.gain.value = volume
      const lfo = ctx.createOscillator(), depth = ctx.createGain()
      lfo.frequency.value = rate
      depth.gain.value = volume * .68
      lfo.connect(depth).connect(amp.gain)
      tone.connect(amp).connect(master)
      lfo.start()
      tone.start()
    }
  }

  toggle(enabled: boolean) {
    if (enabled && !this.ctx) this.init()
    const { ctx, master } = this
    if (!ctx || !master) return
    this.playing = enabled
    if (enabled) void ctx.resume()
    master.gain.setTargetAtTime(enabled ? .27 : 0, ctx.currentTime, .085)
  }

  step(landing = false) {
    const { ctx, master, air } = this
    if (!this.playing || !ctx || !master || !air) return
    const src = ctx.createBufferSource(), tone = ctx.createBiquadFilter(), amp = ctx.createGain()
    const now = ctx.currentTime
    src.buffer = air
    tone.type = 'lowpass'
    tone.frequency.value = landing ? 290 : 420 + Math.random() * 220
    amp.gain.setValueAtTime(landing ? 2 : 1, now)
    amp.gain.exponentialRampToValueAtTime(.001, now + (landing ? .48 : .22))
    src.connect(tone).connect(amp).connect(master)
    src.start(now, Math.random() * 4, .5)
  }

  close() {
    if (this.ctx) void this.ctx.close()
    this.ctx = undefined
    this.master = undefined
    this.air = undefined
    this.playing = false
  }
}
