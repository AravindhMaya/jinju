/**
 * Earcon and voice-alert catalogue.
 *
 * The machine-readable twin of specs/AUDIO_UX_SPEC.md (v0, authored by us to fill
 * the gap the platform spec defers to). Every id here exists there with the same
 * tones, focus type and doff availability.
 *
 * No audio assets ship. audioEngine.ts synthesizes these with WebAudio.
 */

/** Notes are C major pentatonic so that overlapping earcons never clash -- and they
 *  will overlap, because privacy earcons take no audio focus at all (spec p142). */
export const NOTE = {
  C4: 261.63,
  E4: 329.63,
  G4: 392.0,
  A4: 440.0,
  C5: 523.25,
  D5: 587.33,
  E5: 659.25,
  G5: 783.99,
  A5: 880.0,
  C6: 1046.5,
} as const

export type Wave = 'sine' | 'triangle'

export interface Tone {
  /** Hz. */
  freq: number
  durMs: number
  /** Silence after this tone, before the next. */
  gapMs?: number
}

/**
 * pp. 29-37 -- the Android audio-focus model.
 * NONE is the important one: it is what makes a privacy signal unsuppressable.
 */
export type AudioFocus =
  | 'GAIN'
  | 'TRANSIENT'
  | 'TRANSIENT_MAY_DUCK'
  | 'TRANSIENT_EXCLUSIVE'
  | 'NONE'

export type EarconClass = 'SYSTEM' | 'PRIVACY' | 'VOLUME' | 'CRITICAL'

export interface Earcon {
  id: string
  label: string
  /** The spec's own asset name, where the LED Accessibility Audit (pp.143-144) names one. */
  asset?: string
  tones: Tone[]
  wave: Wave
  gain: number
  focus: AudioFocus
  klass: EarconClass
  provenance: 'SPEC' | 'GAP' | 'OURS'
  note?: string
}

const t = (freq: number, durMs: number, gapMs?: number): Tone => ({ freq, durMs, gapMs })

export const EARCONS: Record<string, Earcon> = {
  // ---- Power -------------------------------------------------------------
  boot_complete: {
    id: 'boot_complete',
    label: 'Boot complete',
    asset: '251120_Glasses_Boot_Complete',
    tones: [t(NOTE.C5, 90), t(NOTE.E5, 90), t(NOTE.G5, 90)],
    wave: 'sine',
    gain: 0.5,
    focus: 'TRANSIENT_MAY_DUCK',
    klass: 'SYSTEM',
    provenance: 'SPEC',
    note: 'Pairs with High Five White.',
  },
  powering_down: {
    id: 'powering_down',
    label: 'Powering down',
    asset: '251120_Glasses_PoweringDown',
    tones: [t(NOTE.G5, 90), t(NOTE.E5, 90), t(NOTE.C5, 90)],
    wave: 'sine',
    gain: 0.5,
    focus: 'TRANSIENT_MAY_DUCK',
    klass: 'SYSTEM',
    provenance: 'SPEC',
    note: 'The exact inverse of boot_complete. Pairs with Blink Fast Red.',
  },
  // p44: plays when the glasses go on and find the phone. The deck names the
  // earcon but the LED audit (p143-144) lists no asset for it, so the tones
  // are OURS -- a short rise, softer than boot_complete, since it happens
  // many times a day rather than once.
  don: {
    id: 'don',
    label: 'Don',
    tones: [t(NOTE.E5, 70), t(NOTE.A5, 90)],
    wave: 'sine',
    gain: 0.4,
    focus: 'TRANSIENT_MAY_DUCK',
    klass: 'SYSTEM',
    provenance: 'SPEC',
    note: 'Don, connected (p44). Disconnected plays the disconnect earcon instead.',
  },
  boot_blocked: {
    id: 'boot_blocked',
    label: 'Cannot boot',
    asset: '251121_Glasses_LowBattery',
    tones: [t(NOTE.A4, 110, 70), t(NOTE.A4, 110, 70), t(NOTE.A4, 110)],
    wave: 'sine',
    gain: 0.55,
    focus: 'TRANSIENT_EXCLUSIVE',
    klass: 'CRITICAL',
    provenance: 'SPEC',
    note: 'Too low or too hot to boot.',
  },

  // ---- Connectivity ------------------------------------------------------
  connected: {
    id: 'connected',
    label: 'Connected',
    asset: '251121_Glasses_Connected',
    tones: [t(NOTE.G5, 70), t(NOTE.C6, 70)],
    wave: 'sine',
    gain: 0.5,
    focus: 'TRANSIENT_MAY_DUCK',
    klass: 'SYSTEM',
    provenance: 'SPEC',
  },
  disconnected: {
    id: 'disconnected',
    label: 'Disconnected',
    asset: '251121_Glasses_Disconnected',
    tones: [t(NOTE.C6, 70), t(NOTE.G5, 70)],
    wave: 'sine',
    gain: 0.5,
    focus: 'TRANSIENT_MAY_DUCK',
    klass: 'SYSTEM',
    provenance: 'SPEC',
    note: 'Spec: play as one piece with the "Glasses unpaired" voice alert.',
  },
  unpaired: {
    id: 'unpaired',
    label: 'Unpaired',
    tones: [t(NOTE.C6, 70), t(NOTE.G5, 70), t(NOTE.E5, 70)],
    wave: 'sine',
    gain: 0.5,
    focus: 'TRANSIENT_MAY_DUCK',
    klass: 'SYSTEM',
    provenance: 'OURS',
    note: 'One step longer than disconnected -- a more final condition, and the two must not be confused.',
  },
  pairing_advertising: {
    id: 'pairing_advertising',
    label: 'Ready to pair',
    tones: [t(NOTE.D5, 55), t(NOTE.A5, 55)],
    wave: 'sine',
    gain: 0.3,
    focus: 'TRANSIENT_MAY_DUCK',
    klass: 'SYSTEM',
    provenance: 'GAP',
    note: 'The audit records no audio for this state. Silence here is why users watch a spinner not knowing the device gave up.',
  },
  pairing_timeout: {
    id: 'pairing_timeout',
    label: 'Pairing window closed',
    tones: [t(NOTE.A5, 70), t(NOTE.D5, 70)],
    wave: 'sine',
    gain: 0.4,
    focus: 'TRANSIENT_MAY_DUCK',
    klass: 'SYSTEM',
    provenance: 'GAP',
  },
  pairing_success: {
    id: 'pairing_success',
    label: 'Paired',
    tones: [t(NOTE.C5, 60), t(NOTE.E5, 60), t(NOTE.G5, 60), t(NOTE.C6, 60)],
    wave: 'sine',
    gain: 0.55,
    focus: 'TRANSIENT_MAY_DUCK',
    klass: 'SYSTEM',
    provenance: 'OURS',
    note: 'Brighter and a step longer than boot_complete -- the rarest good moment in the product.',
  },

  // ---- Battery -----------------------------------------------------------
  charge_start: {
    id: 'charge_start',
    label: 'Charging',
    asset: 'Charge-Start',
    tones: [t(NOTE.E5, 70), t(NOTE.A5, 70)],
    wave: 'sine',
    gain: 0.45,
    focus: 'TRANSIENT_MAY_DUCK',
    klass: 'SYSTEM',
    provenance: 'SPEC',
  },
  charge_full: {
    id: 'charge_full',
    label: 'Fully charged',
    tones: [t(NOTE.A5, 70), t(NOTE.C6, 70)],
    wave: 'sine',
    gain: 0.45,
    focus: 'TRANSIENT_MAY_DUCK',
    klass: 'SYSTEM',
    provenance: 'OURS',
  },
  battery_low: {
    id: 'battery_low',
    label: 'Battery low',
    tones: [t(NOTE.A4, 120, 80), t(NOTE.A4, 120)],
    wave: 'sine',
    gain: 0.5,
    focus: 'TRANSIENT_MAY_DUCK',
    klass: 'SYSTEM',
    provenance: 'OURS',
  },

  // ---- Privacy: no audio focus, by design (spec p142) --------------------
  photo_initiate: {
    id: 'photo_initiate',
    label: 'Photo',
    asset: 'Photo initiate',
    tones: [t(NOTE.C6, 30), t(NOTE.G5, 45)],
    wave: 'triangle',
    gain: 0.6,
    focus: 'NONE',
    klass: 'PRIVACY',
    provenance: 'SPEC',
  },
  capture_countdown: {
    id: 'capture_countdown',
    label: 'Capture countdown',
    tones: [t(NOTE.G5, 25, 975), t(NOTE.G5, 25, 975), t(NOTE.G5, 25)],
    wave: 'triangle',
    gain: 0.5,
    focus: 'NONE',
    klass: 'PRIVACY',
    provenance: 'SPEC',
    note: 'App-proactive capture only. Swipe back during the countdown to cancel.',
  },
  video_start: {
    id: 'video_start',
    label: 'Video started',
    tones: [t(NOTE.E5, 70), t(NOTE.A5, 70)],
    wave: 'triangle',
    gain: 0.6,
    focus: 'NONE',
    klass: 'PRIVACY',
    provenance: 'GAP',
  },
  video_stop: {
    id: 'video_stop',
    label: 'Video stopped',
    tones: [t(NOTE.A5, 70), t(NOTE.E5, 70)],
    wave: 'triangle',
    gain: 0.6,
    focus: 'NONE',
    klass: 'PRIVACY',
    provenance: 'GAP',
  },
  mic_open: {
    id: 'mic_open',
    label: 'Mic open',
    tones: [t(NOTE.A5, 60)],
    wave: 'triangle',
    gain: 0.6,
    focus: 'NONE',
    klass: 'PRIVACY',
    provenance: 'GAP',
  },
  mic_close: {
    id: 'mic_close',
    label: 'Mic closed',
    tones: [t(NOTE.E5, 60)],
    wave: 'triangle',
    gain: 0.6,
    focus: 'NONE',
    klass: 'PRIVACY',
    provenance: 'GAP',
  },

  // ---- Volume and errors -------------------------------------------------
  volume_step: {
    id: 'volume_step',
    label: 'Volume',
    tones: [t(NOTE.D5, 35)],
    wave: 'sine',
    gain: 0.5,
    focus: 'NONE',
    klass: 'VOLUME',
    provenance: 'SPEC',
    note: 'Gain tracks the level being set -- the earcon does not describe the volume, it is the volume.',
  },
  volume_bumper: {
    id: 'volume_bumper',
    label: 'Volume at limit',
    tones: [t(NOTE.D5, 35, 50), t(NOTE.D5, 35)],
    wave: 'sine',
    gain: 0.5,
    focus: 'NONE',
    klass: 'VOLUME',
    provenance: 'SPEC',
    note: 'Same earcon at min and max.',
  },
  // The spec's "Critical Alert" earcon (p53, p54, p89): covered LED,
  // overheating, feature unavailable. Tones are OURS -- no asset is named.
  error: {
    id: 'error',
    label: 'Critical alert',
    tones: [t(NOTE.A4, 150), t(NOTE.E4, 150)],
    wave: 'sine',
    gain: 0.5,
    focus: 'TRANSIENT_MAY_DUCK',
    klass: 'SYSTEM',
    provenance: 'OURS',
  },

  // ---- Notifications -------------------------------------------------------
  /** GAP: the platform spec's alert catalogue (pp.38-102) never reaches spoken
   *  notifications -- that's the Companion App section (pp.163-187), and it stays
   *  WIP through copy tables, not tones. The Home screen's "Pause announcements"
   *  button (Figma) implies one exists; this is our own reasonable placeholder.
   *  Sender-only, not the message body -- an audio-only device announcing a
   *  DM's full text aloud, unprompted, is a privacy problem the spec's own
   *  earcon-first pattern (tone, then a short line) doesn't invite. */
  notification: {
    id: 'notification',
    label: 'Notification',
    tones: [t(NOTE.E5, 70), t(NOTE.C5, 70)],
    wave: 'sine',
    gain: 0.45,
    focus: 'TRANSIENT_MAY_DUCK',
    klass: 'SYSTEM',
    provenance: 'GAP',
  },
}

export interface VoiceAlert {
  id: string
  /** {n} is substituted at play time. */
  copy: string
  focus: AudioFocus
  provenance: 'SPEC' | 'GAP' | 'OURS'
  /** The earcon that must play immediately before this. Spec: "played as one piece." */
  precededBy?: string
}

export const VOICE_ALERTS: Record<string, VoiceAlert> = {
  va_battery_on_don: {
    id: 'va_battery_on_don',
    copy: 'Battery {n} percent.',
    focus: 'TRANSIENT_MAY_DUCK',
    provenance: 'SPEC',
  },
  va_ready_to_pair: {
    id: 'va_ready_to_pair',
    copy: 'Glasses ready to pair.',
    focus: 'TRANSIENT_MAY_DUCK',
    provenance: 'SPEC',
    precededBy: 'pairing_advertising',
  },
  va_unpaired: {
    id: 'va_unpaired',
    copy: 'Your glasses are not paired. Open the companion app to set them up.',
    focus: 'TRANSIENT_MAY_DUCK',
    provenance: 'SPEC',
    precededBy: 'unpaired',
  },
  va_disconnected: {
    id: 'va_disconnected',
    // p210/p63. Was "Glasses unpaired." -- lifted from the LED accessibility
    // audit (p143), but it names the wrong state: a disconnected pair is still
    // paired, and telling someone otherwise sends them off to re-pair for no
    // reason. Plays only when a feature that needs the phone is tried (p63),
    // never on the disconnect itself.
    copy: 'Phone disconnected. Make sure your phone is nearby and paired to Glasses in app.',
    focus: 'TRANSIENT_MAY_DUCK',
    provenance: 'SPEC',
    precededBy: 'disconnected',
  },
  va_battery_low: {
    id: 'va_battery_low',
    copy: 'Battery low. {n} percent remaining.',
    focus: 'TRANSIENT_MAY_DUCK',
    // p44's battery check: "Battery low, X percent remaining".
    provenance: 'SPEC',
    precededBy: 'battery_low',
  },
  /** p46/p49: critical battery, just before the automatic power-down. */
  va_battery_shutdown: {
    id: 'va_battery_shutdown',
    copy: 'Low battery, powering down.',
    focus: 'TRANSIENT_EXCLUSIVE',
    provenance: 'SPEC',
    precededBy: 'battery_low',
  },
  va_thermal: {
    id: 'va_thermal',
    // p53, THERMAL_STATUS_EMERGENCY.
    copy: 'Your glasses are getting warm. Some features may be limited.',
    focus: 'TRANSIENT_EXCLUSIVE',
    provenance: 'SPEC',
  },
  /** p53: a cooling lever (the camera) was tried while it's pulled. */
  va_thermal_unavailable: {
    id: 'va_thermal_unavailable',
    copy: "This feature isn't available. Some features are limited while your glasses cool down.",
    focus: 'TRANSIENT_EXCLUSIVE',
    provenance: 'SPEC',
  },
  /** p54, THERMAL_STATUS_SHUTDOWN. */
  va_thermal_shutdown: {
    id: 'va_thermal_shutdown',
    copy: "Your glasses are too hot and will turn off to cool. You can turn them back on after they've cooled.",
    focus: 'TRANSIENT_EXCLUSIVE',
    provenance: 'SPEC',
  },
  va_capture_blocked: {
    id: 'va_capture_blocked',
    copy: "Can't capture when the front LED is covered.",
    focus: 'TRANSIENT_MAY_DUCK',
    provenance: 'SPEC',
    precededBy: 'error',
  },
  va_check_phone: {
    id: 'va_check_phone',
    copy: 'Check your phone.',
    focus: 'TRANSIENT_MAY_DUCK',
    provenance: 'SPEC',
  },
  /** p115: Gemini's answer to an auth-required request while the glasses are
   *  locked. The system itself doesn't alert here -- the app does. */
  va_unlock_phone: {
    id: 'va_unlock_phone',
    copy: "Ok, but first you'll have to unlock your phone.",
    focus: 'TRANSIENT_MAY_DUCK',
    provenance: 'SPEC',
  },
  /** Gemini's arrival announcement -- count + latest sender, never the body
   *  (see reducer.ts's NOTIFICATION_RECEIVED). {n} carries the whole
   *  sentence rather than a single word: the count and the sender's name
   *  are two variables in one utterance, and every other voice alert here
   *  only ever substitutes one, so this composes the sentence at the call
   *  site instead of teaching the template two placeholders for one use. */
  va_notification: {
    id: 'va_notification',
    copy: '{n}',
    focus: 'TRANSIENT_MAY_DUCK',
    provenance: 'GAP',
    precededBy: 'notification',
  },
  /** The pull half -- spoken only once, on a touchpad tap, for exactly the
   *  one message it was asked to read. No earcon precedes it: the wearer
   *  already got the chime at arrival, this is Gemini answering a request. */
  va_notification_read: {
    id: 'va_notification_read',
    copy: '{n}',
    focus: 'TRANSIENT_MAY_DUCK',
    provenance: 'GAP',
  },
}

/** Spec: the earcon plays first, the voice alert immediately after. */
export const EARCON_TO_VOICE_GAP_MS = 120

/** pp.100-102: while doffed only these four classes of event are audible at all. */
export const DOFF_AUDIBLE_NOTE =
  'While doffed, audio is muted except for unpaired, boot, charging and pairing events. The LED stays consistent regardless.'
