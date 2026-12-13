import type { Weather } from './journey'

// Весь звук синтезируется локально после действия посетителя.
export class Soundscape {
  private ctx?: AudioContext
  private master?: GainNode
  private air?: AudioBuffer
  private playing = false
  private filter?: BiquadFilterNode
  private weatherGain?: GainNode
  private drone?: GainNode
  private melody?: GainNode
  private lastFlash = false
  private nextDrip = 0
  private nextNote = 0
  private phrase = 0

  private init() {
    const ctx = this.ctx = new AudioContext()
    const master = this.master = ctx.createGain()
    master.gain.value = 0
    const low = this.filter = ctx.createBiquadFilter()
    low.type = 'lowpass'
    low.frequency.value = 14000
    master.connect(low).connect(ctx.destination)
    const melody = this.melody = ctx.createGain()
    const drone = this.drone = ctx.createGain()
    melody.gain.value = .6
    drone.gain.value = .24
    melody.connect(master)
    drone.connect(master)
    const echo = ctx.createDelay(2)
    echo.delayTime.value = .72
    const repeat = ctx.createGain()
    repeat.gain.value = .46
    melody.connect(echo).connect(repeat).connect(echo)
    repeat.connect(master)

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
    const rain = this.weatherGain = ctx.createGain()
    rain.gain.value = 0
    const hiss = ctx.createBiquadFilter()
    hiss.type = 'lowpass'
    hiss.frequency.value = 4800
    wind.connect(hiss).connect(rain).connect(master)
    wind.start()

    for (const [frequency, volume, rate] of [[48, .17, .073], [49.3, .11, .047], [72, .07, .13], [144.4, .029, .091], [292, .012, .035]]) {
      const tone = ctx.createOscillator(), amp = ctx.createGain()
      tone.frequency.value = frequency
      amp.gain.value = volume
      const lfo = ctx.createOscillator(), depth = ctx.createGain()
      lfo.frequency.value = rate
      depth.gain.value = volume * .68
      lfo.connect(depth).connect(amp.gain)
      tone.connect(amp).connect(drone)
      lfo.start()
      tone.start()
    }
  }

  // Временная партитура. Громкости, фильтр и задержка останутся при замене на записи.
  update(w: Weather) {
    const ctx = this.ctx
    if (!ctx || !this.playing) return
    const now = ctx.currentTime
    this.filter!.frequency.setTargetAtTime(14500 - 14150 * w.water, now, .075)
    this.drone!.gain.setTargetAtTime(.17 + w.night + w.water * .57, now, .33)
    this.weatherGain!.gain.setTargetAtTime(w.rain * .33 + w.spray * .89, now, .07)
    this.melody!.gain.setTargetAtTime(.8 - w.night * .49, now, .5)
    if (w.flash > .3 && !this.lastFlash) {
      this.tone(67, now + .45, 3.6, .75, 29)
      this.tone(43, now + .7, 4.3, .48, 24)
    }
    this.lastFlash = w.flash > .3
    // В начале и в конце слышна одна и та же капель на разном расстоянии.
    if (now >= this.nextDrip && w.garden + w.dawn > .6) {
      const pitch = 580 + Math.random() * 450
      this.tone(pitch, now, .24, .047, pitch * 1.77)
      this.nextDrip = now + .23 + Math.random() * 2.2
    }
    if (now < this.nextNote) return
    const notes = w.water > .5 ? [110, 82.4, 116.54, 164.81] : w.night > .5
      ? [146.83, 155.56, 73.42, 110] : [293.66, 440, 554.37, 329.63, 220, 293.66]
    const note = notes[this.phrase++ % notes.length]
    this.tone(note, now, 4, .11, note * (w.water > .5 ? .96 : 1))
    this.tone(note * (w.dawn > .5 ? 1.5 : 2.003), now, 3.2, .051)
    this.nextNote = now + 1.7 + w.night * 1.9 + this.phrase % 3 * .55
  }

  private tone(hz: number, start: number, length: number, volume: number, to = hz) {
    const ctx = this.ctx!
    const tone = ctx.createOscillator(), amp = ctx.createGain()
    tone.frequency.setValueAtTime(hz, start)
    tone.frequency.exponentialRampToValueAtTime(to, start + length)
    amp.gain.setValueAtTime(0, start)
    amp.gain.linearRampToValueAtTime(volume, start + .13)
    amp.gain.exponentialRampToValueAtTime(.0001, start + length)
    tone.connect(amp).connect(this.melody!)
    tone.start(start)
    tone.stop(start + length)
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
    this.nextDrip = this.nextNote = this.phrase = 0
  }
}
