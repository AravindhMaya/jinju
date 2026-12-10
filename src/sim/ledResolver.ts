/**
 * Which LED, what colour, what animation -- resolved from world state.
 *
 * This is the entire LED logic of the product, and it is one function. Components
 * never decide what an LED does; they render what this returns. Adding a new LED
 * behaviour means adding a branch here, in priority order, and nowhere else.
 *
 * Priority is the spec's own (p136):
 *   Battery/Errors > Privacy > Boot > Connectivity > OTA > Charging
 * We walk it top to bottom and stop at the first match. That single rule is why a
 * low battery beats a live microphone -- and it is right: a device about to die
 * outranks a device that is listening.
 */

import { LED_DARK } from '../data/led'
import type { LedState } from '../data/led'
import type { World } from './types'

export interface LedPair {
  /** Interior, right side. Faces the wearer. */
  user: LedState
  /** Front, right side. Faces everyone else. */
  bystander: LedState
}

const off = (reason: string): LedState => ({ ...LED_DARK, reason })

export function resolveLed(w: World): LedPair {
  // A blocked boot drops straight back to Hibernate, but its red x3 blink is
  // the whole point (p143) -- so it's checked before "nothing is powered".
  if (w.flash?.kind === 'BOOT_BLOCKED') {
    return {
      user: { color: 'RED', animation: 'BLINK_FAST_3X', reason: 'Too low or too hot to boot', category: 'BATTERY_ERROR' },
      bystander: off('Not a bystander concern'),
    }
  }

  // Nothing is powered, nothing lights.
  if (w.power === 'OFF' || w.power === 'HIBERNATE') {
    return {
      user: off(w.power === 'OFF' ? 'Powered off' : 'Hibernating'),
      bystander: off(w.power === 'OFF' ? 'Powered off' : 'Hibernating'),
    }
  }

  // ---- 1. Battery and errors -------------------------------------------
  if (w.fdrCountdownUntilMs !== null) {
    // p98/p127: the spec's red-white blink was simplified to Blink Medium.
    const s: LedState = {
      color: 'RED',
      animation: 'BLINK_MEDIUM',
      reason: 'Factory reset countdown',
      category: 'BATTERY_ERROR',
    }
    return { user: s, bystander: s }
  }

  if (w.thermal === 'SHUTDOWN') {
    const s: LedState = {
      color: 'RED',
      animation: 'BLINK_MEDIUM',
      reason: 'Thermal shutdown',
      category: 'BATTERY_ERROR',
    }
    return { user: s, bystander: off('Thermal shutdown is the wearer’s problem, not a bystander’s') }
  }

  // p131: "Critical Battery on shutdown" -- blink medium red while the
  // power-down warning plays. Low battery during use has no LED of its own;
  // red x3 means "too low to boot" (above), and borrowing it for a running
  // device would say the wrong thing.
  if (w.batteryShutdownAtMs !== null) {
    const s: LedState = {
      color: 'RED',
      animation: 'BLINK_MEDIUM',
      reason: 'Battery critical, shutting down',
      category: 'BATTERY_ERROR',
    }
    return { user: s, bystander: off('Not a bystander concern') }
  }

  // ---- 2. Privacy --------------------------------------------------------
  // p133, and the reason this device has two LEDs at all: green faces inward and
  // tells the wearer a sensor is live; white faces outward and tells bystanders
  // that content is being SAVED. Unsaved camera use -- Maps localisation, VPS --
  // shows bystanders nothing, deliberately.
  if (w.capture.video) {
    return {
      user: {
        color: 'GREEN',
        animation: 'BREATHE_FAST',
        reason: 'Video recording',
        category: 'PRIVACY',
      },
      bystander: w.capture.saving
        ? { color: 'WHITE', animation: 'BREATHE_FAST', reason: 'Recording is being saved', category: 'PRIVACY' }
        : off('Camera is on but nothing is being saved'),
    }
  }

  // A 1P/3P camera stream. Green inward, as for any live camera (p133). The
  // bystander LED is OURS: p133 lights it when content is *saved*, and a live
  // stream to a Meet call or Gemini Live leaves the device the moment it is
  // captured -- to someone in front of the wearer that is recording, so they
  // are told. The spec's own unsaved exception is Maps/VPS localisation, which
  // this isn't.
  if (w.capture.streaming) {
    return {
      user: { color: 'GREEN', animation: 'SOLID', reason: 'Camera streaming to an app', category: 'PRIVACY' },
      bystander: { color: 'WHITE', animation: 'SOLID', reason: 'A live stream is leaving the device', category: 'PRIVACY' },
    }
  }
  if (w.flash?.kind === 'PHOTO') {
    return {
      user: {
        color: 'GREEN',
        animation: 'HIGH_FIVE',
        reason: 'Photo captured',
        category: 'PRIVACY',
      },
      bystander: { color: 'WHITE', animation: 'HIGH_FIVE', reason: 'A photo was saved', category: 'PRIVACY' },
    }
  }

  if (w.capture.mic || w.capture.camera) {
    return {
      user: {
        color: 'GREEN',
        animation: 'SOLID',
        reason: w.capture.mic ? 'Microphone open' : 'Camera open',
        category: 'PRIVACY',
      },
      bystander: w.capture.saving
        ? { color: 'WHITE', animation: 'SOLID', reason: 'Content is being saved', category: 'PRIVACY' }
        : off('Microphone only — nothing is being saved'),
    }
  }

  // ---- 3. Boot -----------------------------------------------------------
  if (w.power === 'BOOTING') {
    const s: LedState = {
      color: 'WHITE',
      animation: 'BREATHE_FAST',
      reason: 'Booting',
      category: 'BOOT',
    }
    return { user: s, bystander: off('Boot is not a bystander concern') }
  }

  if (w.flash?.kind === 'BOOT_COMPLETE') {
    return {
      user: { color: 'WHITE', animation: 'HIGH_FIVE', reason: 'Boot complete', category: 'BOOT' },
      bystander: off('Boot is not a bystander concern'),
    }
  }

  // ---- 4. Connectivity ----------------------------------------------------
  if (w.flash?.kind === 'PAIRED' || w.flash?.kind === 'CONNECTED') {
    return {
      user: {
        color: 'BLUE',
        animation: 'HIGH_FIVE',
        reason: w.flash.kind === 'PAIRED' ? 'Paired' : 'Connected',
        category: 'CONNECTIVITY',
      },
      bystander: off('Not a bystander concern'),
    }
  }

  if (w.flash?.kind === 'DISCONNECTED') {
    return {
      user: { color: 'BLUE', animation: 'BLINK_FAST_3X', reason: 'Disconnected', category: 'CONNECTIVITY' },
      bystander: off('Not a bystander concern'),
    }
  }

  if (w.advertisingUntilMs !== null) {
    const left = Math.max(0, Math.ceil((w.advertisingUntilMs - w.nowMs) / 1000))
    return {
      user: {
        color: 'BLUE',
        animation: 'BREATHE_FAST',
        reason: `Advertising — ${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')} left`,
        category: 'CONNECTIVITY',
      },
      bystander: off('Not a bystander concern'),
    }
  }

  // ---- 5. OTA --------------------------------------------------------------
  if (w.ota === 'DOWNLOADING' || w.ota === 'INSTALLING') {
    return {
      user: {
        color: 'YELLOW',
        animation: 'BREATHE_FAST',
        // p118: the spec removed the OTA LED for the Jinju launch. Kept here,
        // clearly labelled, because the workbench is where you test whether
        // removing it was the right call.
        reason: 'Software update (removed for Jinju launch — shown for evaluation)',
        category: 'OTA',
      },
      bystander: off('Not a bystander concern'),
    }
  }

  // ---- 6. Charging ---------------------------------------------------------
  // p144: charging is only shown while doffed. Nobody needs a charge indicator
  // pulsing in their peripheral vision while wearing the thing.
  if (w.battery.charging && !w.worn) {
    return w.battery.glasses >= 100
      ? {
          user: { color: 'WHITE', animation: 'SOLID', reason: 'Fully charged', category: 'CHARGING' },
          bystander: off('Not a bystander concern'),
        }
      : {
          user: {
            color: 'WHITE',
            animation: 'BREATHE_SLOW',
            reason: `Charging — ${Math.round(w.battery.glasses)}%`,
            category: 'CHARGING',
          },
          bystander: off('Not a bystander concern'),
        }
  }

  return { user: off('Nothing to signal'), bystander: off('Nothing to signal') }
}
