/**
 * The LED animation curves, as numbers.
 *
 * device.css expresses the same seven curves as CSS keyframes for the SVG view;
 * this is the sampled version the 3D view needs, because a point light's intensity
 * has to be computed per frame rather than declared.
 *
 * These two must agree. The timings both come from spec pp. 126-128, and the
 * keyframe percentages in device.css are these millisecond values divided by the
 * animation duration -- if you change one, change the other.
 */

import type { LedAnimation } from './led'

/** Eases from 5% to 100% to 5% over the period. Spec: "Breathe". */
function breathe(tMs: number, periodMs: number): number {
  const p = (tMs % periodMs) / periodMs
  return 0.05 + 0.95 * (0.5 - 0.5 * Math.cos(p * Math.PI * 2))
}

/**
 * Spec p128: "eases from 0% to 100% in 133ms, holds at 100% for 266ms, then eases
 * from 100% to 0% in 333ms" -- and the plotted curve shows the tap-then-hold shape
 * those numbers describe, a quick pulse before the sustained beat.
 */
const HIGH_FIVE: [number, number][] = [
  [0, 0],
  [133, 1],
  [250, 0],
  [450, 1],
  [716, 1],
  [1049, 0],
]

const smooth = (t: number) => t * t * (3 - 2 * t)

function keyframed(tMs: number, frames: [number, number][]): number {
  const last = frames[frames.length - 1]
  if (tMs >= last[0]) return last[1]
  for (let i = 1; i < frames.length; i++) {
    const [t1, v1] = frames[i]
    if (tMs <= t1) {
      const [t0, v0] = frames[i - 1]
      const k = t1 === t0 ? 1 : (tMs - t0) / (t1 - t0)
      return v0 + (v1 - v0) * smooth(k)
    }
  }
  return last[1]
}

/** 0..1 brightness for an animation, `tMs` after it started. */
export function ledIntensity(anim: LedAnimation, tMs: number): number {
  switch (anim) {
    case 'OFF':
      return 0
    case 'SOLID':
      return 1
    case 'BREATHE_FAST':
      return breathe(tMs, 1000)
    case 'BREATHE_SLOW':
      return breathe(tMs, 4000)
    case 'BLINK_FAST_3X':
      // 250ms increments, three pulses, then dark.
      return tMs >= 1500 ? 0 : Math.floor(tMs / 250) % 2 === 0 ? 1 : 0
    case 'BLINK_MEDIUM':
      return Math.floor(tMs / 500) % 2 === 0 ? 1 : 0
    case 'HIGH_FIVE':
      return keyframed(tMs, HIGH_FIVE)
    default:
      return 0
  }
}
