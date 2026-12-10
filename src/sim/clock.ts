/**
 * Simulated time.
 *
 * One interval, 100ms of real time per beat, multiplied by the speed setting. This
 * is the piece that makes the spec's long timers testable: the five-minute
 * advertising window, the five-second tentative-doff grace and the sixty-minute
 * hibernate timeout are all real durations you would otherwise have to sit through.
 *
 * Nothing else in the sim reads Date.now(). Time only advances through TICK.
 */

import { useEffect } from 'react'
import { useSim } from './store'

const BEAT_MS = 100
/** Largest real gap a single tick may account for, before we just drop the rest. */
const MAX_CATCHUP_MS = 2_000

export function useClock(): void {
  const running = useSim((s) => s.world.running)
  const speed = useSim((s) => s.world.speed)
  const dispatch = useSim((s) => s.dispatch)

  useEffect(() => {
    if (!running) return
    let last = performance.now()
    const id = window.setInterval(() => {
      const now = performance.now()
      // Measure the real gap rather than assuming the interval fired on schedule.
      // Browsers throttle timers hard in a background tab -- assuming BEAT_MS had
      // elapsed made simulated time run at a fifth of wall clock whenever the pane
      // lost focus, which quietly broke every duration in the spec.
      //
      // Clamped so that returning to a tab left hidden for ten minutes does not
      // drain the battery and blow past the advertising window in a single tick.
      const realDt = Math.min(now - last, MAX_CATCHUP_MS)
      last = now
      dispatch({ type: 'TICK', dtMs: realDt * speed })
    }, BEAT_MS)
    return () => window.clearInterval(id)
  }, [running, speed, dispatch])
}

/** mm:ss for simulated durations. */
export function fmtClock(ms: number): string {
  const s = Math.max(0, Math.round(ms / 1000))
  const m = Math.floor(s / 60)
  return `${m}:${String(s % 60).padStart(2, '0')}`
}

/** The phone's wall clock, derived from simulated time the same way
 *  StatusBar always has -- 09:30 at nowMs=0, advancing one minute per
 *  simulated minute. Shared with the lock screen so both readouts can
 *  never drift apart. */
export function fmtWallClock(nowMs: number): { hh: string; mm: string } {
  const mins = 9 * 60 + 30 + Math.floor(nowMs / 60_000)
  return {
    hh: String(Math.floor(mins / 60) % 24).padStart(2, '0'),
    mm: String(mins % 60).padStart(2, '0'),
  }
}

/** "just now" / "2 min ago" -- for the battery report age on Home. */
export function fmtAge(ms: number): string {
  if (ms < 45_000) return 'just now'
  const mins = Math.round(ms / 60_000)
  if (mins < 60) return `${mins} min ago`
  const hrs = Math.round(mins / 60)
  return `${hrs} hr ago`
}
