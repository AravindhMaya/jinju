/**
 * Who speaks, and where -- the one rule every sound goes through.
 *
 * resolveLed() is the entire LED logic in one function; this is the same idea
 * for audio. Before it existed, "stay quiet while doffed" was a per-sound flag
 * read by the audio player *after* the reducer had already decided -- so a
 * notification that arrived while the glasses sat on a table was muted, yet
 * still marked announced, queued, and logged as spoken. State, log and sound
 * disagreed. Now the reducer asks this function first, and all three agree.
 *
 * Page references are to the Glasses Platform Spec (Jinju).
 */

import type { World } from './types'

/**
 * What kind of event wants to make a sound. The class, not the asset, decides:
 * the same "disconnected" earcon is fine on a table, the voice line after it is not.
 */
export type AlertClass =
  /** Boot complete. */
  | 'BOOT'
  /** Powering down, boot blocked, battery exhausted, thermal shutdown. */
  | 'POWER'
  /** Charge start / full. */
  | 'CHARGING'
  /** Link connected / disconnected, pairing success. */
  | 'CONNECTIVITY'
  /** Glasses have no phone at all -- nothing works until this is fixed. */
  | 'UNPAIRED'
  /** Advertising chirp, "ready to pair", advertising timeout. */
  | 'PAIRING'
  /** Low / critical battery warnings. */
  | 'BATTERY_WARNING'
  /** THERMAL_STATUS_EMERGENCY. */
  | 'THERMAL_WARNING'
  /** A spoken notification from an app. */
  | 'NOTIFICATION'
  /** Mic, camera, photo, video -- the LED-sound layer (p140-142). */
  | 'PRIVACY'
  /** Direct answers to something the wearer just did: volume, a tap, a blocked capture. */
  | 'FEEDBACK'
  /** The don earcon and the battery readout at don and boot (p42, p44). */
  | 'DON'

export interface Route {
  earcon: boolean
  voice: boolean
  /** The phone should carry this instead (Batch A-2 posts it as a notification). */
  phone: boolean
  /** Human-readable reason, shown in the timeline when something is held back. */
  why: string
}

/**
 * Is anyone wearing them? p14/p28: with wear detection disabled the sensor is
 * ignored -- glasses out of the case count as worn, glasses in the case do not.
 */
export function isDonned(w: World): boolean {
  return w.settings.wearDetectionEnabled ? w.worn : !w.battery.inCase
}

/** Glasses can only speak on behalf of the phone while linked to it. */
export function isLinked(w: World): boolean {
  return w.bonded && w.linkBT === 'CONNECTED' && w.power !== 'OFF' && w.power !== 'HIBERNATE'
}

type Policy = { earcon: boolean; voice: boolean; phone: boolean; source: string }

/**
 * p100-102 principle: while doffed, earcons and voice alerts are muted with a few
 * exceptions; the LED stays consistent with Don. The exceptions below come from
 * the availability matrix (p177-182), which is the most specific the deck gets.
 */
const DOFFED: Record<AlertClass, Policy> = {
  BOOT: { earcon: true, voice: false, phone: false, source: 'p102: boot plays doffed' },
  CHARGING: { earcon: true, voice: false, phone: false, source: 'p102/p178: charging plays doffed' },
  POWER: { earcon: true, voice: false, phone: false, source: 'p177: power down doffed = earcon, no voice' },
  CONNECTIVITY: {
    earcon: true,
    voice: false,
    phone: false,
    source: 'p179/p227: connect and disconnect earcons play doffed, voice does not',
  },
  // p101 pictures the unpaired voice alert as the doffed exception; p179 agrees
  // (unpair detected, doffed: earcon + voice). Nothing works until it is fixed.
  UNPAIRED: { earcon: true, voice: true, phone: false, source: 'p101/p179: unpaired is the doffed exception' },
  // OURS: the deck is silent on pairing audio while doffed, but pairing mode is
  // entered *while doffed* (p117: 3s camera hold in Doffed Standby), so muting it
  // would leave the gesture with no confirmation at all.
  PAIRING: { earcon: true, voice: true, phone: false, source: 'ours: pairing mode is a doffed gesture (p117)' },
  BATTERY_WARNING: {
    earcon: false,
    voice: false,
    phone: true,
    source: 'p178: low battery doffed = companion app only',
  },
  THERMAL_WARNING: {
    earcon: false,
    voice: false,
    phone: true,
    source: 'p182: thermal warning doffed = companion app only',
  },
  NOTIFICATION: { earcon: false, voice: false, phone: true, source: 'UX_FLOW §4: doffed means the phone speaks' },
  PRIVACY: { earcon: false, voice: false, phone: false, source: 'p16: mic and camera are blocked while doffed' },
  FEEDBACK: { earcon: false, voice: false, phone: false, source: 'p9: touch input is disabled while doffed' },
  DON: { earcon: false, voice: false, phone: false, source: 'p177/p178: don and battery readouts exist only for a wearer' },
}

export function route(w: World, cls: AlertClass): Route {
  if (isDonned(w)) return { earcon: true, voice: true, phone: false, why: 'Worn' }
  const p = DOFFED[cls]
  const held = !p.earcon && !p.voice ? 'silent' : !p.voice ? 'earcon only' : 'plays'
  return {
    earcon: p.earcon,
    voice: p.voice,
    phone: p.phone,
    why: `Not worn: ${held}${p.phone ? ', phone carries it' : ''} (${p.source})`,
  }
}
