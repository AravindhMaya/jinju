/**
 * The single store. The companion app and the device pane are both subscribers;
 * neither owns state.
 *
 * dispatch() is the only way in. It calls the pure reducer, then drains whatever
 * audio cues the reducer queued -- playing them and writing them to the timeline.
 * Keeping that side effect here, and only here, is what lets the reducer stay
 * replayable.
 */

import { create } from 'zustand'
import { EARCONS, EARCON_TO_VOICE_GAP_MS, VOICE_ALERTS } from '../data/audio'
import { audioEngine } from './audioEngine'
import { initialWorld, reduce } from './reducer'
import type { SimEvent, TimelineEvent, World } from './types'

let seq = 0
const uid = () => `a-${++seq}`

interface SimStore {
  world: World
  dispatch: (e: SimEvent) => void
}

function drainCues(w: World): World {
  if (!w.cues.length) return w

  const added: TimelineEvent[] = []

  for (const c of w.cues) {
    let offset = 0

    if (c.earcon) {
      const earcon = EARCONS[c.earcon]
      if (earcon) {
        // Whether it plays was decided by the reducer's routing rule
        // (sim/routing.ts); the store only carries that decision out.
        const allowed = !c.earconMuted
        const res = allowed
          ? audioEngine.playEarcon(c.earcon, earcon.klass === 'VOLUME' ? w.volume / 100 : 1)
          : { durationMs: audioEngine.totalDuration(earcon), ducked: false }

        added.push({
          id: uid(),
          atMs: w.nowMs,
          kind: 'EARCON',
          label: earcon.label,
          durationMs: res.durationMs,
          focus: earcon.focus,
          klass: earcon.klass,
          detail: allowed
            ? earcon.asset ?? earcon.provenance
            : `Held back — ${c.earconMuted}`,
        })

        if (res.ducked) {
          added.push({
            id: uid(),
            atMs: w.nowMs,
            kind: 'DUCK',
            label: earcon.focus === 'TRANSIENT_EXCLUSIVE' ? 'Paused' : 'Ducked −12 dB',
            durationMs: res.durationMs,
            focus: earcon.focus,
          })
        }
        offset = res.durationMs + EARCON_TO_VOICE_GAP_MS
      }
    }

    if (c.voice) {
      const va = VOICE_ALERTS[c.voice]
      if (va) {
        const allowed = !c.voiceMuted
        // Spec: the earcon plays first, the voice alert immediately after --
        // "played as one piece". The delay is real-time; the timeline logs it in
        // simulated time, which diverges at speed but reads correctly at 1x.
        const fire = () => {
          if (allowed) audioEngine.speak(c.voice!, c.n)
        }
        if (offset > 0) window.setTimeout(fire, offset)
        else fire()

        const text = va.copy.replace('{n}', String(c.n ?? ''))
        const words = text.split(/\s+/).filter(Boolean).length
        added.push({
          id: uid(),
          atMs: w.nowMs + offset,
          kind: 'VOICE',
          label: text,
          durationMs: Math.max(700, (words / 165) * 60_000),
          focus: va.focus,
          detail: allowed ? va.provenance : `Held back — ${c.voiceMuted}`,
        })
      }
    }
  }

  return {
    ...w,
    cues: [],
    timeline: [...w.timeline, ...added].slice(-400),
  }
}

export const useSim = create<SimStore>((set, get) => ({
  world: initialWorld(),
  dispatch: (e: SimEvent) => {
    const next = drainCues(reduce(get().world, e))
    // Keep the synthesized bed in step with the world's own idea of it.
    if (next.mediaPlaying !== get().world.mediaPlaying) audioEngine.setBed(next.mediaPlaying)
    set({ world: next })
  },
}))

/** Convenience for components that only need to fire events. */
export const dispatch = (e: SimEvent) => useSim.getState().dispatch(e)

/**
 * Dev-only handle. Lets a scenario, a test, or a console drive the whole device
 * without going through the UI -- which is also the only way to exercise the audio
 * engine from automation, since enabling it normally requires a real click.
 */
if (import.meta.env.DEV) {
  ;(window as unknown as Record<string, unknown>).__jinju = {
    store: useSim,
    dispatch,
    audio: audioEngine,
  }
}
