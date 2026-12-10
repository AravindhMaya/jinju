/**
 * LED catalogue — Glasses Platform Spec (Jinju) pp. 124-137.
 *
 * Jinju uses pure RGB primaries. The sister display device ("Betty") uses tuned
 * values (#005BE4, #5EEF00, #FFEF00); Jinju does not, so these are the literal
 * channel values from p125 and not a designer's palette.
 *
 * These are HARDWARE values. The app's own UI palette lives in styles/tokens.css
 * and is deliberately different -- pure #00FF00 on a screen is illegible as text.
 */

export type LedColor = 'WHITE' | 'BLUE' | 'GREEN' | 'RED' | 'YELLOW' | 'OFF'

/** p125 -- Jinju channel values. */
export const LED_RGB: Record<LedColor, string> = {
  WHITE: '#FFFFFF',
  BLUE: '#0000FF',
  GREEN: '#00FF00',
  RED: '#FF0000',
  YELLOW: '#FFFF00',
  OFF: 'transparent',
}

/** p125 -- "Color Meanings". The semantic layer the whole product is taught through. */
export const LED_MEANING: Record<Exclude<LedColor, 'OFF'>, { label: string; uses: string[] }> = {
  WHITE: { label: 'Device Status', uses: ['Booting'] },
  BLUE: { label: 'Setup', uses: ['Pairing', 'Connectivity'] },
  GREEN: { label: 'Privacy', uses: ['Microphone', 'Camera'] },
  RED: {
    label: 'Critical Error',
    uses: ['Blocking alerts', 'Critical battery', 'Critical thermals', 'FDR'],
  },
  YELLOW: { label: 'Updates', uses: ['OTA updates'] },
}

export type LedAnimation =
  | 'OFF'
  | 'SOLID'
  | 'BREATHE_FAST'
  | 'BREATHE_SLOW'
  | 'BLINK_FAST_3X'
  | 'BLINK_MEDIUM'
  | 'HIGH_FIVE'

/**
 * pp. 126-128. Timings are the spec's, verbatim.
 *
 * A note on "Hybrid High Five" and "Hybrid Breathing" (camera states): "hybrid"
 * describes the two LEDs running *together in different colours* -- green inward
 * to the wearer, white outward to bystanders -- not a different curve. So it is
 * modelled in ledResolver.ts as a per-LED colour assignment over HIGH_FIVE /
 * BREATHE_FAST, rather than as its own animation.
 */
export const LED_ANIMATION: Record<
  LedAnimation,
  { label: string; durationMs: number; iterations: number | 'infinite'; note: string }
> = {
  OFF: { label: 'Off', durationMs: 0, iterations: 1, note: 'Dark.' },
  SOLID: { label: 'Solid', durationMs: 0, iterations: 'infinite', note: 'Held at 100%.' },
  BREATHE_FAST: {
    label: 'Breathe Fast',
    durationMs: 1000,
    iterations: 'infinite',
    note: 'Eases 5% to 100% to 5% every 1s. Means: processing. Pairing, boot, video, OTA.',
  },
  BREATHE_SLOW: {
    label: 'Breathe Slow',
    durationMs: 4000,
    iterations: 'infinite',
    note: 'Eases 5% to 100% to 5% every 4s. Means: sustained progress. Charging.',
  },
  BLINK_FAST_3X: {
    label: 'Blink Fast (x3)',
    durationMs: 250,
    iterations: 3,
    note: 'Jumps 0% to 100% in 250ms increments, three times. Means: critical error.',
  },
  BLINK_MEDIUM: {
    label: 'Blink Medium',
    durationMs: 500,
    iterations: 'infinite',
    note: 'Jumps 0% to 100% in 500ms increments. Means: shutdown. Also FDR countdown.',
  },
  HIGH_FIVE: {
    label: 'High Five',
    durationMs: 1050,
    iterations: 1,
    note: 'A tap then a hold: up in 133ms, back down, up again, holds 100% for 266ms, eases out over 333ms. Means: process complete.',
  },
}

/**
 * p136 -- LED priority order. When two conditions want the LED at once, the one
 * earlier in this list wins. ledResolver.ts walks it top to bottom and stops at
 * the first match, which is the whole of its logic.
 */
export type LedCategory =
  | 'BATTERY_ERROR'
  | 'PRIVACY'
  | 'BOOT'
  | 'CONNECTIVITY'
  | 'OTA'
  | 'CHARGING'

export const LED_PRIORITY: LedCategory[] = [
  'BATTERY_ERROR',
  'PRIVACY',
  'BOOT',
  'CONNECTIVITY',
  'OTA',
  'CHARGING',
]

export interface LedState {
  color: LedColor
  animation: LedAnimation
  /** Why this LED is doing what it's doing. Shown in the control rail. */
  reason: string
  category: LedCategory | null
}

export const LED_DARK: LedState = {
  color: 'OFF',
  animation: 'OFF',
  reason: 'Nothing to signal',
  category: null,
}

/**
 * p146-147 -- wearer LED brightness is user-adjustable (the bystander LED is not).
 * ALS-driven when Auto.
 */
export type LedBrightness = 'AUTO' | 'LOW' | 'MEDIUM' | 'HIGH'

export const LED_BRIGHTNESS_SCALE: Record<LedBrightness, number> = {
  AUTO: 0.8,
  LOW: 0.35,
  MEDIUM: 0.65,
  HIGH: 1,
}
