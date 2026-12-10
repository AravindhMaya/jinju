/**
 * The device's speaker.
 *
 * Earcons are synthesized from data/audio.ts -- no audio files ship. The point is
 * not fidelity to a final sound design; it is that the *focus model* is audible.
 * You can read the audio-focus matrix in the spec for an hour and not notice that
 * a privacy earcon takes no focus at all. Hear it land on top of music once and
 * you never forget it.
 *
 * A soft audio bed stands in for "an app is playing something", so ducking has
 * something to duck.
 */

import { EARCONS, VOICE_ALERTS } from '../data/audio'
import type { AudioFocus, Earcon } from '../data/audio'

const DUCK_GAIN = 0.25 // approx -12 dB
const BED_GAIN = 0.14

export interface PlayResult {
  durationMs: number
  ducked: boolean
}

class AudioEngine {
  private ctx: AudioContext | null = null
  private bedGain: GainNode | null = null
  private bedOscs: OscillatorNode[] = []
  private bedWanted = false

  /** Sound is off until the user asks for it -- browsers require a gesture anyway. */
  enabled = false

  get ready(): boolean {
    return this.enabled && this.ctx !== null
  }

  /** Call from a click handler. */
  async enable(): Promise<void> {
    if (!this.ctx) {
      const Ctor: typeof AudioContext =
        window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
      this.ctx = new Ctor()
    }
    await this.ctx.resume()
    this.enabled = true
    if (this.bedWanted) this.startBed()
  }

  disable(): void {
    this.enabled = false
    this.stopBed()
    void this.ctx?.suspend()
  }

  // ---------------------------------------------------------------- bed

  setBed(on: boolean): void {
    this.bedWanted = on
    if (!this.ready) return
    if (on) this.startBed()
    else this.stopBed()
  }

  private startBed(): void {
    if (!this.ctx || this.bedOscs.length) return
    const gain = this.ctx.createGain()
    gain.gain.value = BED_GAIN
    const filter = this.ctx.createBiquadFilter()
    filter.type = 'lowpass'
    filter.frequency.value = 900
    gain.connect(filter).connect(this.ctx.destination)

    for (const [freq, detune] of [
      [174.61, -6],
      [261.63, 4],
      [329.63, -3],
    ] as const) {
      const osc = this.ctx.createOscillator()
      osc.type = 'sine'
      osc.frequency.value = freq
      osc.detune.value = detune
      osc.connect(gain)
      osc.start()
      this.bedOscs.push(osc)
    }
    this.bedGain = gain
  }

  private stopBed(): void {
    for (const o of this.bedOscs) {
      try {
        o.stop()
      } catch {
        /* already stopped */
      }
    }
    this.bedOscs = []
    this.bedGain = null
  }

  // ---------------------------------------------------------------- focus

  /**
   * pp.29-37. NONE is the interesting case and the one the spec argues hardest for:
   * a privacy signal that a media app can suppress is not a privacy signal (p142).
   */
  private applyFocus(focus: AudioFocus, durationMs: number): boolean {
    if (!this.ctx || !this.bedGain) return false
    const target =
      focus === 'TRANSIENT_MAY_DUCK'
        ? BED_GAIN * DUCK_GAIN
        : focus === 'TRANSIENT' || focus === 'TRANSIENT_EXCLUSIVE' || focus === 'GAIN'
          ? 0
          : null
    if (target === null) return false

    const t = this.ctx.currentTime
    const g = this.bedGain.gain
    g.cancelScheduledValues(t)
    g.setTargetAtTime(target, t, 0.03)
    if (focus !== 'GAIN') {
      g.setTargetAtTime(BED_GAIN, t + durationMs / 1000 + 0.15, 0.12)
    }
    return true
  }

  // ---------------------------------------------------------------- earcons

  totalDuration(e: Earcon): number {
    return e.tones.reduce((n, t) => n + t.durMs + (t.gapMs ?? 0), 0)
  }

  playEarcon(id: string, gainScale = 1): PlayResult {
    const earcon = EARCONS[id]
    if (!earcon) return { durationMs: 0, ducked: false }
    const durationMs = this.totalDuration(earcon)
    if (!this.ready || !this.ctx) return { durationMs, ducked: false }

    const ducked = this.applyFocus(earcon.focus, durationMs)

    let at = this.ctx.currentTime + 0.01
    for (const tone of earcon.tones) {
      const osc = this.ctx.createOscillator()
      const gain = this.ctx.createGain()
      osc.type = earcon.wave
      osc.frequency.value = tone.freq
      osc.connect(gain).connect(this.ctx.destination)

      const peak = earcon.gain * gainScale
      const dur = tone.durMs / 1000
      gain.gain.setValueAtTime(0.0001, at)
      gain.gain.exponentialRampToValueAtTime(peak, at + 0.008)
      gain.gain.setValueAtTime(peak, at + Math.max(0.01, dur - 0.025))
      gain.gain.exponentialRampToValueAtTime(0.0001, at + dur)

      osc.start(at)
      osc.stop(at + dur + 0.02)
      at += dur + (tone.gapMs ?? 0) / 1000
    }

    return { durationMs, ducked }
  }

  // ---------------------------------------------------------------- voice

  speak(id: string, substitution?: number | string): { durationMs: number; text: string } {
    const va = VOICE_ALERTS[id]
    if (!va) return { durationMs: 0, text: '' }
    const text = va.copy.replace('{n}', String(substitution ?? ''))
    // Roughly 165 words per minute, so the timeline lane has a believable length
    // even when speech synthesis is unavailable.
    const words = text.split(/\s+/).filter(Boolean).length
    const durationMs = Math.max(700, (words / 165) * 60_000)

    if (this.ready && 'speechSynthesis' in window) {
      this.applyFocus(va.focus, durationMs)
      const u = new SpeechSynthesisUtterance(text)
      u.rate = 1
      u.pitch = 1
      window.speechSynthesis.speak(u)
    }
    return { durationMs, text }
  }

  stopSpeech(): void {
    if ('speechSynthesis' in window) window.speechSynthesis.cancel()
  }
}

export const audioEngine = new AudioEngine()
