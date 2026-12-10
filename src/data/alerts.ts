/**
 * The alert taxonomy.
 *
 * Taken from the spec's alert-type board rather than invented. The board gives
 * six types, and -- more usefully -- it gives the RULE for choosing between
 * them, which is what stops a catalogue of forty alerts from drifting:
 *
 *   CRITICAL  user must act or they cannot use the device; blocks pairing; not
 *             caused by anything the user did. Persistent.
 *   WARNING   user action required, but nothing is blocked. Persistent.
 *   FAILURE   the user tried something and it did not work. Transient.
 *   INFO      worth knowing, non-critical, no action. Persistent (for now).
 *   SUCCESS   something finished. Purely informational. Transient.
 *   PROGRESS  something is running. Not dismissible -- it resolves itself.
 *   MEDIA     captures are waiting. Its own type because it carries a
 *             thumbnail and a count rather than a sentence.
 *
 * Two axes fall out of that and they are independent, so they are modelled
 * separately:
 *
 *   PERSISTENCE  persistent = the condition clears it, not the user.
 *                transient  = dismiss it and it does not come back.
 *
 *   DISMISSIBLE  whether an x is drawn at all. Note CRITICAL and WARNING are
 *                persistent AND non-dismissible: the board's phrase is
 *                "programmatically dismissed". You cannot swipe away a dead
 *                battery, and offering the gesture would be a lie.
 *
 * The severity colours are NOT the LED colours. The hardware hexes in
 * data/led.ts are tuned to be seen glowing in a dark room and are unreadable
 * as ink on cream; these are their light-ground translations.
 */

export type AlertSeverity =
  | 'CRITICAL'
  | 'WARNING'
  | 'FAILURE'
  | 'INFO'
  | 'SUCCESS'
  | 'PROGRESS'
  | 'MEDIA'

export type Persistence = 'PERSISTENT' | 'TRANSIENT'

export interface SeverityRule {
  /** When this type is the right choice. Straight from the board. */
  when: string[]
  persistence: Persistence
  /** Whether the user may dismiss it themselves. */
  dismissible: boolean
  /**
   * Whether the icon badge itself is a tinted color chip (CRITICAL's red
   * circle) rather than a plain glyph. The board's own text once read as
   * "tints its container" -- checked against Figma's Alert Tile directly
   * (node 7:129382, the Critical variant) and every severity's card sits on
   * the same neutral surface; only the 40px icon badge carries the tint.
   */
  tinted: boolean
  /** Sort weight -- lower is more urgent, and sorts first on the root. */
  rank: number
}

export const SEVERITY: Record<AlertSeverity, SeverityRule> = {
  CRITICAL: {
    when: [
      'User needs to do this or they cannot use the device',
      'Blocks pairing',
      'Not related to user action -- something is wrong with the system',
    ],
    persistence: 'PERSISTENT',
    dismissible: false,
    tinted: true,
    rank: 0,
  },
  WARNING: {
    when: ['User action required to address', 'Does not block app or device functioning'],
    persistence: 'PERSISTENT',
    dismissible: false,
    tinted: false,
    rank: 1,
  },
  FAILURE: {
    when: ['User tried to do something and it did not work', 'Something has gone wrong'],
    persistence: 'TRANSIENT',
    dismissible: true,
    tinted: false,
    rank: 2,
  },
  PROGRESS: {
    when: ['Something is running and will finish on its own'],
    persistence: 'PERSISTENT',
    dismissible: false,
    tinted: false,
    rank: 3,
  },
  MEDIA: {
    when: ['Captures are waiting on the glasses'],
    persistence: 'PERSISTENT',
    dismissible: true,
    tinted: false,
    rank: 4,
  },
  INFO: {
    when: ['Something of note to the user', 'Informational', 'Non-critical action'],
    persistence: 'PERSISTENT',
    dismissible: true,
    tinted: false,
    rank: 5,
  },
  SUCCESS: {
    when: ['Something completed successfully', 'Purely informational'],
    persistence: 'TRANSIENT',
    dismissible: true,
    tinted: false,
    rank: 6,
  },
}

/** What a resolved alert looks like by the time a screen renders it. */
export interface UiAlert {
  id: string
  severity: AlertSeverity
  title: string
  /** Second line. The board shows most alerts as title-only. */
  body?: string
  /** Label for the single action, if this alert has one. */
  action?: string
  /** Thumbnails, MEDIA only. */
  thumbs?: string[]
  count?: number
}

export const isDismissible = (a: UiAlert) => SEVERITY[a.severity].dismissible
export const byUrgency = (a: UiAlert, b: UiAlert) =>
  SEVERITY[a.severity].rank - SEVERITY[b.severity].rank
