import type { AlertSeverity } from '../data/alerts'
import type { LedBrightness } from '../data/led'

export type PowerState =
  | 'OFF'
  | 'BOOTING'
  | 'HIBERNATE'
  | 'STANDBY'
  | 'TENTATIVE_DOFF'
  | 'ACTIVE'

export type LinkBT = 'CONNECTED' | 'DISCONNECTED'
export type LinkWifi = 'AVAILABLE' | 'UNAVAILABLE' | 'BUSY'
export type Auth = 'LOCKED' | 'UNLOCKED'
export type Thermal = 'NONE' | 'EMERGENCY' | 'SHUTDOWN'
export type Ota = 'NONE' | 'AVAILABLE' | 'DOWNLOADING' | 'INSTALLING'
export type Speed = 1 | 10 | 60

/** Notifications root list's per-app toggles (node 3:69481), in the order
 *  Figma shows them. */
/** Multiple Devices' two brand skins (node 3:69691) -- the only two
 *  branded glasses Figma actually shows. */
export type DeviceBrand = 'WP' | 'GENTLE_MONSTER'

export type PairedDevice = {
  id: string
  ownerName: string
  brand: DeviceBrand
  connection: 'CONNECTED' | 'DISCONNECTED' | 'CONNECTING'
  battery: number
}

export type NotifAppKey =
  | 'GOOGLE_CHAT'
  | 'GOOGLE_CALENDAR'
  | 'INSTAGRAM'
  | 'KAKAOTALK'
  | 'MESSAGES'
  | 'MESSENGER'
  | 'WHATSAPP'

export type NotifPriority = 'HIGH' | 'LOW'

/** A real, content-bearing notification, as opposed to the fire-and-forget
 *  earcon it used to just trigger. `announced` records what the glasses
 *  actually did with it and why, so the Notifications screen's Recent list
 *  can show a decision, not just an arrival.
 *
 *  Push/pull split (audio-only devices don't read a DM's body aloud
 *  unprompted): a notification that clears the gates gets queued and
 *  Gemini speaks only a count + sender ("2 messages, latest from Leyla").
 *  The body itself is only spoken once the wearer deliberately asks for it
 *  (HW_TOUCHPAD_TAP) -- that's what `read` tracks. Suppressed notifications
 *  (announced: false) never enter that queue at all; `read` is meaningless
 *  for them and stays false. */
export interface AppNotification {
  id: string
  atMs: number
  app: NotifAppKey
  sender: string
  message: string
  priority: NotifPriority
  announced: boolean
  /** Why it was or wasn't spoken -- only set when announced is false. */
  suppressedBy: string | null
  /** Spoken in full via a touchpad tap yet? Only meaningful when announced. */
  read: boolean
}

/**
 * Every duration in the simulation, in one place.
 *
 * All values are the spec's own except BOOT_MS: the spec specifies a boot sequence
 * under 30 seconds (p42), which is correct for hardware and unusable in a workbench
 * you drive dozens of times an hour. Compressed to 8s. The LED and audio *sequence*
 * is what we are testing here, not the wait.
 */
export const TIMING = {
  BOOT_MS: 8_000,
  /** p7-16: five-second grace after removal before the device commits to Standby. */
  TENTATIVE_DOFF_MS: 5_000,
  /** p7-16: sixty minutes doffed drops to Hibernate. */
  DOFF_TO_HIBERNATE_MS: 60 * 60 * 1000,
  /** p42-43: the glasses advertise for five minutes, then stop and go dark. */
  ADVERTISING_MS: 5 * 60 * 1000,
  ADVERTISING_REPEAT_MS: 4_000,
  /** p20-28: glasses lock ten seconds after doff. */
  LOCK_AFTER_DOFF_MS: 10_000,
  /** p98: FDR countdown on a seven-second camera-button hold. */
  FDR_COUNTDOWN_MS: 7_000,
  /** How long a "process complete" LED flash is held before falling back. */
  FLASH_MS: 1_100,
  /** p47-50 thresholds. */
  BATTERY_LOW: 20,
  BATTERY_CRITICAL: 10,
  BATTERY_SHUTDOWN: 2,
  /** Percent per simulated minute. */
  DRAIN_ACTIVE: 0.35,
  DRAIN_STANDBY: 0.05,
  CHARGE_RATE: 1.5,
  /**
   * OURS, not spec -- the charging-case detail pages are moved out to a
   * separate deck (go/charging-case-HWUX) this project doesn't have, so
   * there's no sourced ratio for how much of its own reserve the case
   * spends per % it hands the glasses. A slower rate than CHARGE_RATE is
   * the only real requirement: a case is a bigger reserve than the glasses'
   * own battery, so it should outlast several full glasses-charges, not
   * drain 1:1 with what it's delivering.
   */
  CASE_DRAIN_RATE: 0.5,
} as const

export interface MediaItem {
  id: string
  kind: 'PHOTO' | 'VIDEO'
  capturedAtMs: number
  /**
   * Where the file actually is. The whole point of the Gallery is that these are
   * not the same thing, and an item on the glasses is not yet an item you have.
   */
  location: 'GLASSES' | 'PHONE'
  transferPct: number
  /** Named cause when a transfer cannot proceed. Null means nothing is wrong. */
  blockedBy: string | null
}

export interface TimelineEvent {
  id: string
  atMs: number
  kind: 'EARCON' | 'VOICE' | 'DUCK' | 'STATE'
  label: string
  durationMs: number
  focus?: string
  klass?: string
  detail?: string
}

/** Queued by the reducer, drained by the store, played by the audio engine. */
export interface AudioCue {
  earcon?: string
  voice?: string
  /** Substituted into voice copy for {n}. A count (battery %, volume step)
   *  or a name (notification sender) -- the template doesn't care which. */
  n?: number | string
  /** Set by the reducer's routing rule (sim/routing.ts) when this half of the
   *  cue is held back. The store still logs it, with this reason, but does not
   *  play it -- so the timeline shows what the glasses chose not to say. */
  earconMuted?: string
  voiceMuted?: string
}

/**
 * A notification the companion app posts to the phone's own notification
 * system (lock screen, shade, heads-up) -- the spec's third channel, "CA Home
 * notification" (p165), distinct from the in-app alert card. `key` is
 * group + title, so a newer state in the same group (warm -> turned off to
 * cool) is a different notification that replaces the old one (p173-174).
 */
export interface PhoneNotif {
  key: string
  group: 'battery' | 'thermal' | 'ota' | 'pairing' | 'unlock'
  /** Same taxonomy as the in-app card. */
  severity: AlertSeverity
  /** Interrupts with a heads-up banner. CRITICAL by default (OURS, see
   *  sim/phoneNotifications.ts), or wherever the spec itself says "alerting". */
  alerting: boolean
  title: string
  body: string
  /** Android shows ongoing progress as non-dismissible (p186: OTA progress). */
  dismissible: boolean
  atMs: number
}

/** A short-lived LED state that outranks the steady one -- "process complete" flashes. */
export interface Flash {
  kind: 'BOOT_COMPLETE' | 'CONNECTED' | 'PAIRED' | 'DISCONNECTED' | 'PHOTO' | 'BOOT_BLOCKED'
  untilMs: number
}

export interface World {
  /** Simulated milliseconds. Nothing in the sim reads Date.now(). */
  nowMs: number
  speed: Speed
  running: boolean

  power: PowerState
  powerChangedAtMs: number
  worn: boolean
  doffedSinceMs: number | null
  tentativeDoffUntilMs: number | null

  bonded: boolean
  advertisingUntilMs: number | null
  lastAdvertChirpMs: number
  linkBT: LinkBT
  linkWifi: LinkWifi
  /**
   * p76: a degraded Bluetooth link -- too far from the phone, or the radio
   * oversaturated. Still connected, so kept separate from linkBT rather than a
   * third linkBT value every "=== 'CONNECTED'" check would have to learn about.
   */
  btWeak: boolean
  /**
   * p71-73, "BT not working: unknown". The phone's Bluetooth is on and the
   * glasses are awake, but the link won't hold: it drops, and every attempt to
   * reconnect fails until the fault clears. The one way the sim reaches p225's
   * "Reachable but can't connect".
   */
  btError: boolean
  auth: Auth

  /**
   * chargeSource distinguishes the case (spec's primary charger, and the
   * only source with a battery of its own to run down) from USB/the
   * nose-bridge dongle (spec's other two paths, collapsed into one manual
   * "Charging" toggle since the rail has no reason to tell them apart).
   * Exists so taking the glasses out of the case only stops charging that
   * the case itself was providing -- see SET_IN_CASE.
   */
  battery: { glasses: number; case: number; charging: boolean; inCase: boolean; chargeSource: 'CASE' | 'USB' | null }
  /**
   * p184: battery telemetry is throttled -- every 1% while Home is open, at don,
   * at doff, before hibernate, every 10% while charging. So what the phone shows
   * is a *report*, with an age, not a live reading.
   */
  reportedBattery: {
    glasses: number
    case: number
    atMs: number
    /**
     * False until the first report lands. Figma's Home has a real "Unknown"
     * status (battery_unknown icon, no % at all) for exactly this window --
     * connected, but no telemetry has arrived yet. Jumping straight to Home
     * via the rail's Flows list deliberately never calls reportBattery(),
     * so that state is reachable on demand, not just in the first seconds
     * of a real boot.
     */
    known: boolean
  }
  /**
   * Which battery warnings the wearer has already had -- by a threshold
   * warning or by the don readout. p49: the 20% and 10% warnings only fire if
   * the battery was above that line when the glasses went on; nobody needs
   * "low battery" a minute after the don readout said 15%.
   */
  batteryWarned: { low: boolean; critical: boolean }
  /** p46: critical battery warns, blinks red, then powers down at this time. */
  batteryShutdownAtMs: number | null

  thermal: Thermal
  ota: Ota
  fdrCountdownUntilMs: number | null
  /**
   * GAP: how an OTA attempt resolved. The spec's OTA section (p116-120)
   * never reaches outcome alerts -- Figma's Alert Example does (FAILURE
   * "Update failed" / SUCCESS "Update successful"), so this exists to drive
   * those two severities from something real rather than a bare demo event.
   */
  otaResult: 'NONE' | 'FAILED' | 'SUCCEEDED'
  /** GAP, same reasoning -- drives Figma's INFO example ("Gemini Live is now
   *  available"). Persistent per INFO's own rule, until dismissed. */
  geminiLiveAnnounced: boolean

  capture: {
    mic: boolean
    camera: boolean
    video: boolean
    /** p133: the bystander LED lights only when content is actually being saved. */
    saving: boolean
    /** p88: thwart detection. Covering the front LED halts capture. */
    ledCovered: boolean
    /**
     * A 1P/3P app streaming the camera to the phone over Wi-Fi Direct -- a
     * Meet call, YouTube Live, Gemini Live (p37, p196). Distinct from 0p
     * `video`, which records to the glasses and never streams (p93). This is
     * the "affected experience" the degraded-connectivity alerts wait for
     * (p68-77): without it running, a weak link is nobody's problem yet.
     */
    streaming: boolean
  }
  volume: number

  phone: {
    bt: boolean
    wifi: boolean
    unlocked: boolean
    dnd: boolean
    /**
     * The phone's own "Notifications on lock screen" setting (Android: show
     * all content / hide sensitive content / don't show). p21: while the
     * glasses are locked, their notifications follow this -- so a message the
     * phone would hide on its lock screen isn't spoken aloud either.
     */
    lockScreenNotifs: 'ALL' | 'PRIVATE' | 'NONE'
  }
  /**
   * p115: the wearer asked for something that needs auth (hear a message) while
   * the glasses were locked. Until this time, unlocking the phone carries on
   * with it instead of making them ask again. The spec's window is "Xms";
   * 30 seconds is OURS.
   */
  pendingReadUntilMs: number | null
  session: { signedIn: boolean; tutorialDone: boolean; homeOpen: boolean }
  /**
   * A route the companion app should navigate to next, set by the rail's
   * "Flows" jump list so testing a screen doesn't mean re-running onboarding
   * every reset. Consumed (and the onboarding state it needed faked, if any)
   * by DerivedRoute in PhoneFrame.tsx, then cleared -- it is a one-shot
   * command, not a piece of device state.
   */
  jumpTo: string | null

  /**
   * User-facing settings from the Companion App, as opposed to sensed or
   * reported device state. p138-151: LED sounds and speech announcement
   * are the BLV accessibility layer -- a tone/voice tag on every mic,
   * camera or LED change, so a status change is perceivable without sight.
   */
  settings: {
    /**
     * Accessibility screen's "Always announce LED status" -- one toggle, not
     * two. An earlier pass here invented a second "announce in speech" switch
     * Figma never has; that setting IS the announcement, not a modifier on
     * top of a separate "sounds for status lights" one, which was also never
     * in the source. Checked against node 7:128061 directly.
     */
    announceLedStatus: boolean
    /**
     * Device settings' "Wear detection" (node 3:69744): device-wide, not
     * Camera-specific. An earlier pass built this under Camera alone
     * ("Wear detection: Pause capture when the glasses come off") without
     * checking Figma first -- Camera Settings has no such row there at all.
     * Consolidated to the one real switch, which gates capture-pause AND
     * auto-resume below; Camera's row is gone, replaced with a pointer here.
     */
    wearDetectionEnabled: boolean
    /** Device settings' own toggle, on by default -- media that was
     *  playing when doff committed picks back up on don, but only if this
     *  (and wearDetectionEnabled) are both on. Figma's "Auto-lock" sits in
     *  the same group but is a status row, not a toggle -- it always
     *  follows the parent switch, so it isn't separate state here. */
    autoResumeMedia: boolean
    /** Device settings' "Auto-lock" picker (node 3:69742): 10s/30s/1min,
     *  ms. Overrides TIMING.LOCK_AFTER_DOFF_MS's fixed 10s -- that constant
     *  was the spec's own default (p20-28) before this picker existed to
     *  change it; now it's just the starting value. */
    autoLockMs: number
    /** Device settings' "Adaptive volume" -- no audio-engine effect yet
     *  (there's no "environment" signal in this sim to adapt to); wired
     *  because the row and its default (on) are real, not invented. */
    adaptiveVolume: boolean
    /**
     * Device settings' "Only require one unlock". Gates the one line in
     * SENSOR_DON that already implements p20-28's "glasses unlock when
     * Active + phone unlocked nearby": on (default), donning with an
     * unlocked phone auto-unlocks; off, it doesn't -- and nothing else in
     * this sim can unlock the glasses, since no PIN/re-auth flow exists.
     * Turning it off is a real, honest dead end, not a bug.
     */
    oneUnlock: boolean
    /** Home screen's "Pause announcements" button. */
    announcementsPaused: boolean
    /** Accessibility > Audio > Speech rate. p152-158: platform setting,
     *  0.75x-1.25x. 1 is "Default" in the UI, not a number. */
    speechRate: number
    /** Accessibility > Audio > Mono audio. Figma has the row and the switch;
     *  the spec itself marks the feature WIP (p159-162, still weighing three
     *  options), so this toggle has no audio-engine effect yet -- it exists
     *  because Figma does, not because the behaviour behind it is settled. */
    monoAudio: boolean
    /** System > Network toggles (node 3:69713), both on by default. Neither
     *  has an engine to hook into -- there's no real download in this sim
     *  for "cellular bandwidth" to apply to -- wired because the rows and
     *  their defaults are real. */
    autoUpdate: boolean
    cellularUpdates: boolean
    /** System > Developer options (node 3:69730). Jinju has no display, so
     *  this literally does nothing for this device -- it's inherited from
     *  the shared display-glasses spec verbatim, same as the LEDs legend's
     *  charging-color conflict: shown because Figma shows it, not because
     *  it means anything here. */
    audioOnlyMode: boolean
    /** This whole app already *is* a simulator; there's nothing further to
     *  simulate underneath this toggle, so it's honestly inert too. */
    simulatorMode: boolean
    /** The one Developer option with somewhere real to attach: scales
     *  active-power drain while capturing, matching its own sup copy
     *  ("Drains glasses battery faster"). */
    highResolution: boolean

    /* ---- Camera settings (node 3:69543) ---- */
    /** Camera > Auto-straighten toggle. No engine to attach to (nothing in
     *  this sim renders a crooked photo to straighten) -- wired because the
     *  row and its default (on) are real, not invented. */
    autoStraighten: boolean
    /** Camera > Quality check, sup "Get an alert when something is blocking
     *  the lens during capture." No lens-obstruction signal exists in this
     *  sim to check against; same honestly-inert shape as autoStraighten. */
    qualityCheck: boolean
    /** Camera > Photo aspect ratio picker. Default matches Figma's checked
     *  radio: Full image (3:4). */
    photoAspectRatio: 'FULL_3_4' | 'SQUARE_1_1' | 'LANDSCAPE_4_3' | 'WIDE_16_9'
    /** Camera > Video length picker, seconds. Default 60 (Figma's checked
     *  radio). Only cosmetic here -- this sim's capture flow has no video
     *  duration timer to cap. */
    videoLengthSec: 15 | 30 | 60 | 90 | 180
    /** Camera > Video resolution picker. Default 1080P (Figma's checked
     *  radio). Feeds the same highResolution-style drain multiplier isn't
     *  wired here -- that's Developer options' own separate toggle. */
    videoResolution: '1080P' | '3K'
    /** Camera > HDR Photos toggle. No image pipeline in this sim to apply
     *  it to; wired because the row and its default (off) are real. */
    hdrPhotos: boolean
    /** Camera > Top Shot picker. Default Off (Figma's checked radio). */
    topShot: 'OFF' | 'AUTO' | 'ON'
    /** Camera > Capture button picker: which action is bound to a quick vs
     *  long press. Default matches Figma's checked radio (quick = photo). */
    captureButtonMode: 'PHOTO_QUICK' | 'VIDEO_QUICK'
    /** Camera > Transfer settings picker. Default "Import while charging"
     *  (Figma's checked radio) -- distinct from transferBlocker's runtime
     *  reasons; this is the user's own preference, not a live condition. */
    transferMode: 'AUTO_IMPORT' | 'IMPORT_WHILE_CHARGING' | 'MANUAL_ONLY'
    /** Camera > Capture preview notifications toggle, sup "See captures as
     *  a phone notification." No notification bench hook yet (same GAP as
     *  the rest of this sim's notification surface); wired for its default. */
    capturePreviewNotifications: boolean

    /* ---- Notifications settings (node 3:69470) ---- */
    /** Notifications root's own master switch, "Spoken Notifications" --
     *  gates the whole feature. Figma renders the rest of the list at 32%
     *  opacity when this is off, not hidden -- the sim mirrors that (dim,
     *  not remove) so the state is visible, not guessed at. */
    notificationsEnabled: boolean
    /** "Silence while talking", sup "Spoken notifications will be paused
     *  when you're talking with someone." No call/conversation-detection
     *  signal exists in this sim to pause against; wired for its default. */
    silenceWhileTalking: boolean
    /** "Pause announcements" row's own duration picker (node 3:69491),
     *  separate from Home's Pause announcements button which just flips
     *  announcementsPaused -- this is the duration that button uses.
     *  Default 2 hours, matching Figma's checked radio. */
    pauseDurationMs: number
    /** "Hear notifications from" per-app list. All seven default on,
     *  matching the "All" filter chip being selected by default. No real
     *  per-app notification source exists in this sim (GAP, same shape as
     *  the rest of the notification surface) -- wired because the rows and
     *  their defaults are real. */
    notifApps: Record<NotifAppKey, boolean>

    /* ---- Gemini settings (node 3:69601, "Gemini-page" root) ---- */
    /** "Hey Google" toggle, sup "Get help from Gemini by saying 'Hey
     *  Google'...". Off by default (Figma's own unfilled/outlined switch
     *  state). No hotword-detection engine in this sim to wire it to --
     *  wired because the row and its default are real. The row's
     *  "Manage Voice Match" link is a deep link out, same inert shape as
     *  Gemini's own "Connect apps"/"All Gemini settings" rows. */
    geminiHeyGoogle: boolean
    /** "Camera access for Gemini Live" > Camera activation picker (node
     *  3:69603). Default Automatic, matching Figma's checked radio. */
    geminiCameraActivation: 'AUTOMATIC' | 'MANUAL_ONLY'
  }
  /** True from the moment wear detection auto-pauses media at a confirmed
   *  doff until the next don resumes it -- session state, not a preference,
   *  so it lives on World, not settings. */
  mediaPausedByWearDetection: boolean

  /**
   * GAP: the platform spec's transfer failure ("slow download speeds over BT
   * or failure", p85-89) never gets its own alert; Figma's Photo Captures
   * section does (node 3:70048, "Import failed" / FAILURE). Forced by the
   * rail for now, same reasoning as otaResult -- there's no organic trigger
   * for a transient transfer failure in this sim, only real blockers
   * (transferBlocker), which already pause+resume on their own correctly.
   */
  mediaImportFailed: boolean
  /** One-shot: set when tick() moves an item GLASSES -> PHONE, cleared on
   *  dismiss. Drives Figma's SUCCESS "Import complete" (node 3:70051). */
  mediaImportJustCompleted: boolean
  media: MediaItem[]
  flash: Flash | null
  ledBrightness: LedBrightness

  timeline: TimelineEvent[]
  cues: AudioCue[]
  /** A soft audio bed so audio focus and ducking are audible, not just diagrammed. */
  mediaPlaying: boolean

  /** Alert ids the user has waved away this session -- real world state
   *  now (was a module-level Set), so RESET_SIM clears it along with
   *  everything else instead of leaving a dismissal outliving the reset
   *  that was supposed to restore a clean slate. Governance-engine
   *  persistence rules (transient stays dismissed, persistent comes back
   *  when the condition recurs) are still M2 future work -- this only
   *  fixes where the dismissal lives, not the taxonomy's full rules. */
  dismissedAlerts: string[]

  /**
   * GAP: Figma's "Your glasses" screen (section 3:69691, "Multiple
   * Devices") assumes several named, branded glasses can be paired at
   * once -- a genuinely different shape than the rest of this sim, which
   * models exactly one physical pair throughout (bonded/linkBT/battery.glasses
   * etc.). Rather than rebuild the whole reducer around a device list, the
   * primary device stays exactly what it's always been (derived from that
   * existing state when this screen renders it); `devices` holds only
   * *additional* paired devices, which are real to look at (name, brand,
   * connection, battery) but not deep-simulated the way the primary
   * device is -- there's only one physical pair this workbench actually
   * models. Nothing in the confirmed nav (Home's settings list) links to
   * this screen either; it's reachable from the rail's Flows jump list.
   */
  devices: PairedDevice[]

  /** Real notifications, newest first, capped -- what the composer sends and
   *  the Notifications screen's Recent list reads back. Distinct from
   *  `cues`/`timeline`: those are what got spoken, this is what arrived. */
  notifications: AppNotification[]

  /** What the companion app has posted to the phone right now, newest first.
   *  Kept in sync with world state by syncPhoneNotifs() in the reducer. */
  phoneNotifs: PhoneNotif[]
  /** Keys the user swiped away. Forgotten once the condition ends, so the
   *  same problem coming back posts again (p172: persistent until dismissed
   *  or resolved). */
  phoneNotifsDismissed: string[]
  /** Why the glasses last shut themselves down. Lives until the next
   *  successful boot, because that's when the spec clears the shutdown
   *  notices (p187: "clears on next boot"). */
  offCause: 'BATTERY' | 'THERMAL' | null
  /** When the last boot finished. p44: a don within 5s of boot plays nothing,
   *  because boot's own battery check just played. */
  bootedAtMs: number | null
  /** Whether that boot's battery check was actually heard (worn at boot). */
  bootReadoutHeard: boolean
  /** Set by the app's Unpair, cleared by pairing again -- drives p184's
   *  "Unpaired from your glasses" notification. */
  unpairedNotice: boolean
  /** p184: "Unlocked your glasses" is temporal -- it removes itself one
   *  minute after the unlock that posted it. */
  unlockedNoticeUntilMs: number | null

  /**
   * Self-scheduled follow-ups, drained by TICK. Real device behaviour is sequential
   * -- boot completes, and only then does the link resolve -- and collapsing that
   * into one instant would hide the LED and earcon ordering we are here to test.
   * Scenarios use the same queue.
   */
  scheduled: { atMs: number; event: SimEvent }[]
}

export type SimEvent =
  | { type: 'TICK'; dtMs: number }
  | { type: 'HW_POWER_SLIDE' }
  | { type: 'HW_CAMERA_DOUBLE_PRESS' }
  | { type: 'HW_CAMERA_HOLD_3S' }
  | { type: 'HW_CAMERA_HOLD_7S' }
  | { type: 'HW_CAMERA_RELEASE' }
  | { type: 'HW_TOUCHPAD_TAP' }
  | { type: 'HW_VOLUME'; dir: 1 | -1 }
  | { type: 'SENSOR_DON' }
  | { type: 'SENSOR_DOFF' }
  | { type: 'PHONE_BT'; on: boolean }
  | { type: 'PHONE_WIFI'; on: boolean }
  | { type: 'SET_WIFI_DIRECT'; level: LinkWifi }
  | { type: 'SET_BATTERY'; glasses?: number; caseLevel?: number }
  | { type: 'SET_CHARGING'; on: boolean }
  | { type: 'SET_IN_CASE'; on: boolean }
  /** p8/p10: opening the case lid wakes glasses sitting in it from Hibernate. */
  | { type: 'CASE_LID_OPEN' }
  /** Rail shortcut: skip the 60-minute doffed wait and hibernate now. */
  | { type: 'FORCE_HIBERNATE' }
  | { type: 'SET_THERMAL'; level: Thermal }
  | { type: 'SET_OTA'; level: Ota }
  | { type: 'SET_LED_COVERED'; on: boolean }
  | { type: 'SET_MIC'; on: boolean }
  | { type: 'SET_VIDEO'; on: boolean }
  | { type: 'SET_MEDIA_BED'; on: boolean }
  | { type: 'SET_STREAM'; on: boolean }
  | { type: 'SET_BT_WEAK'; on: boolean }
  | { type: 'SET_BT_ERROR'; on: boolean }
  /** Home's Connect button (p225, "Reachable but can't connect"). */
  | { type: 'CONNECT_REQUEST' }
  /** The same button mid-attempt reads "Connecting"; tapping it cancels (p225). */
  | { type: 'CANCEL_CONNECT' }
  | { type: 'SET_SPEED'; speed: Speed }
  | { type: 'SET_RUNNING'; on: boolean }
  | { type: 'SET_HOME_OPEN'; on: boolean }
  | { type: 'PHONE_DND'; on: boolean }
  /** The phone's own lock state -- distinct from the glasses' `auth`. Set
   *  false by the notification composer's Send (a locked phone in hand is
   *  the scenario that forces you to learn about a message through the
   *  glasses instead), and true by the lock screen's own unlock tap. */
  | { type: 'SET_PHONE_UNLOCKED'; on: boolean }
  | { type: 'SET_LOCK_SCREEN_NOTIFS'; value: World['phone']['lockScreenNotifs'] }
  | {
      type: 'SET_SETTING'
      key:
        | 'announceLedStatus'
        | 'wearDetectionEnabled'
        | 'autoResumeMedia'
        | 'adaptiveVolume'
        | 'oneUnlock'
        | 'announcementsPaused'
        | 'monoAudio'
        | 'autoUpdate'
        | 'cellularUpdates'
        | 'audioOnlyMode'
        | 'simulatorMode'
        | 'highResolution'
        | 'autoStraighten'
        | 'qualityCheck'
        | 'hdrPhotos'
        | 'capturePreviewNotifications'
        | 'notificationsEnabled'
        | 'silenceWhileTalking'
        | 'geminiHeyGoogle'
      on: boolean
    }
  /** Accessibility > Speech rate picker (node 3:69540) -- one of the five
   *  named steps in sim/speechRate.ts, set directly like every other
   *  picker rather than cycled in place. */
  | { type: 'SET_SPEECH_RATE'; value: number }
  | { type: 'SET_LED_BRIGHTNESS'; level: LedBrightness }
  | { type: 'SET_AUTO_LOCK_MS'; ms: number }
  | { type: 'SET_PHOTO_ASPECT_RATIO'; value: World['settings']['photoAspectRatio'] }
  | { type: 'SET_VIDEO_LENGTH'; sec: World['settings']['videoLengthSec'] }
  | { type: 'SET_VIDEO_RESOLUTION'; value: World['settings']['videoResolution'] }
  | { type: 'SET_TOP_SHOT'; value: World['settings']['topShot'] }
  | { type: 'SET_CAPTURE_BUTTON_MODE'; value: World['settings']['captureButtonMode'] }
  | { type: 'SET_TRANSFER_MODE'; value: World['settings']['transferMode'] }
  | { type: 'SET_PAUSE_DURATION_MS'; ms: number }
  | { type: 'SET_NOTIF_APP'; app: NotifAppKey; on: boolean }
  | { type: 'SET_NOTIF_ALL'; on: boolean }
  | { type: 'SET_GEMINI_CAMERA_ACTIVATION'; value: World['settings']['geminiCameraActivation'] }
  /** "Your glasses" > add device (the "+" button). Lands CONNECTING, then
   *  self-schedules to CONNECTED -- same sequential-follow-up shape as the
   *  rest of this sim's scheduled transitions. */
  | { type: 'ADD_DEVICE'; ownerName: string; brand: DeviceBrand }
  | { type: 'CONNECT_DEVICE'; id: string }
  | { type: 'DEVICE_CONNECTED'; id: string }
  | { type: 'REMOVE_DEVICE'; id: string }
  /** Rail's "Flows" list: jump straight to a companion-app route. */
  | { type: 'JUMP_TO'; path: string }
  | { type: 'CLEAR_JUMP' }
  /** A notification arriving from some app, with real content -- the rail's
   *  notification composer (GroupPanel.tsx) is the SpoNo-style bench this
   *  fires from (see GLASSES_UX_TOOL_TEARDOWN.md's SpoNo module). */
  | {
      type: 'NOTIFICATION_RECEIVED'
      app: NotifAppKey
      sender: string
      message: string
      priority: NotifPriority
    }
  /** Skips the 5-minute advertising wait straight to "stopped advertising" --
   *  the same outcome TIMING.ADVERTISING_MS reaches on its own, just without
   *  needing 60x sim speed to get there for a one-off check. */
  | { type: 'EXPIRE_ADVERTISING' }
  | { type: 'SET_IMPORT_FAILED'; on: boolean }
  | { type: 'RETRY_IMPORT' }
  | { type: 'CLEAR_IMPORT_COMPLETE' }
  /** Tips & Support's Send Feedback composer. No backend exists to send to,
   *  so this is the honest version of "submit": a timeline entry, not a
   *  pretended network call. */
  | { type: 'FEEDBACK_SENT' }
  | { type: 'SET_OTA_RESULT'; result: World['otaResult'] }
  | { type: 'SET_GEMINI_ANNOUNCED'; on: boolean }
  | { type: 'PAIR_CONFIRM' }
  | { type: 'SIGN_IN' }
  | { type: 'IMPORT_MEDIA'; id: string }
  | { type: 'FACTORY_RESET' }
  /** System's "Unpair" (node 3:69721) -- disconnects and un-bonds, but
   *  keeps captures/settings, unlike FACTORY_RESET which wipes both. */
  | { type: 'UNPAIR' }
  | { type: 'RESET_SIM' }
  // severity travels with the dismiss so the reducer can enforce
  // non-dismissibility itself, rather than trusting that every call site
  // only fires this when the UI happened to hide the button.
  | { type: 'DISMISS_ALERT'; id: string; severity: AlertSeverity }
  /** Swiping a phone notification away. Does not touch the in-app alert
   *  (p56: "Clearing notification does not clear companion alert"). */
  | { type: 'DISMISS_PHONE_NOTIF'; key: string }
  /** Internal, scheduled by the reducer -- resolves the link after boot settles. */
  | { type: 'RESOLVE_LINK' }
  /** Internal, scheduled after the don / boot earcon so the readout follows it
   *  rather than landing on top of it (p44, p42). */
  | { type: 'BATTERY_CHECK' }
  /** Internal, scheduled by THERMAL_STATUS_SHUTDOWN: the warning plays and
   *  the LED blinks red first, then the glasses power down (p54). */
  | { type: 'THERMAL_POWER_DOWN' }
