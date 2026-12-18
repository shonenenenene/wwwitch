import type { VinylRecord } from './vinyl.ts'
import { clamp, smooth } from './route.ts'

export type RecordFinished = (record: VinylRecord, failed: boolean) => void
export type RecordMotion = Readonly<{progress:number,bass:number}>
export const stillRecord:RecordMotion = Object.freeze({progress:0,bass:0})

function progressOf(media?: HTMLAudioElement) {
  return media && Number.isFinite(media.duration) && media.duration>0 && Number.isFinite(media.currentTime)
    ? clamp(media.currentTime/media.duration) : 0
}

// Один поток с диска в пространственный микшер. Полный PCM трека в память не загружаем.
export class Turntable {
  private ctx: AudioContext
  private outputFor: (record: VinylRecord) => AudioNode
  private analyzer?: AnalyserNode
  private spectrum?: Float32Array<ArrayBuffer>
  private onFinish?: RecordFinished
  private record: VinylRecord | null = null
  private media?: HTMLAudioElement
  private source?: MediaElementAudioSourceNode
  private active = false
  private terminalMotion = stillRecord
  private attempt = 0

  constructor(ctx: AudioContext, outputFor: (record: VinylRecord) => AudioNode, onFinish?: RecordFinished) {
    this.ctx = ctx
    this.outputFor = outputFor
    this.onFinish = onFinish
  }

  get audible() {
    const media = this.media
    // Не приглушаем окружение, пока проигрыватель догружает первые сэмплы.
    return this.active && !!media && media.readyState >= 2 && !media.paused && !media.ended && !media.seeking
  }

  get motion():RecordMotion {
    const media=this.media
    if (!media) return this.terminalMotion
    const progress=progressOf(media)
    const {analyzer,spectrum}=this
    if (!this.audible || !analyzer || !spectrum) return {progress,bass:0}
    const hz=this.ctx.sampleRate/analyzer.fftSize
    const from=Math.ceil(28/hz), to=Math.min(spectrum.length-1,Math.floor(180/hz))
    analyzer.getFloatFrequencyData(spectrum)
    let power=0
    for(let i=from;i<=to;i++) power+=10**(spectrum[i]/10)
    // Измеряем бас самой записи, независимо от ветра, громкости и точки слушателя.
    return {progress,bass:smooth(-59,-24,10*Math.log10(power))}
  }

  pause() {
    if (!this.active) return
    this.active = false
    this.attempt++
    this.media?.pause()
  }

  private release() {
    const media = this.media
    if (!media) return
    this.pause()
    this.media = undefined
    media.onended = media.onerror = null
    this.source?.disconnect()
    this.source = undefined
    media.removeAttribute('src')
    media.load() // отменить загрузку, в том числе при смене до первого сэмпла
  }

  private finish(failed: boolean) {
    if (!this.record) return
    this.terminalMotion = {progress:failed ? progressOf(this.media) : 1,bass:0}
    this.release()
    // Помним проигранную сторону до снятия: очередной кадр со старым
    // значением из React не должен автоматически начать повтор.
    this.onFinish?.(this.record, failed)
  }

  update(record: VinylRecord | null, play = true) {
    if (record !== this.record) {
      this.release()
      this.record = record
      this.terminalMotion = stillRecord
      if (!record) return
      try {
        const media = this.media = new Audio()
        media.preload = 'none'
        media.onended = () => { if (this.media === media) this.finish(false) }
        media.onerror = () => { if (this.media === media) this.finish(true) }
        if (!this.analyzer) {
          const analyzer = this.analyzer = this.ctx.createAnalyser()
          analyzer.fftSize = 2048
          analyzer.smoothingTimeConstant = .36
          this.spectrum = new Float32Array(analyzer.frequencyBinCount)
        }
        this.source = this.ctx.createMediaElementSource(media)
        this.source.connect(this.analyzer)
        this.source.connect(this.outputFor(record))
        media.src = record.src
      } catch {
        this.finish(true)
        return
      }
    }
    if (!play) {
      this.pause()
      return
    }
    const media = this.media
    if (!media || this.active || media.ended) return
    this.active = true
    const attempt = ++this.attempt
    // pause() отклоняет незавершённый play(). Ответ от старого запуска
    // не должен сбрасывать запись при возвращении с паузы.
    void media.play().catch(() => {
      if (attempt === this.attempt && this.media === media) this.finish(true)
    })
  }
}
