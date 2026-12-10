/**
 * The device, as a pure function.
 *
 * reduce(world, event) -> world. Nothing here reads Date.now(), touches the DOM,
 * or plays a sound: audio is *queued* as cues and drained by the store. That is
 * what makes scenarios replayable and the whole thing testable.
 *
 * Page references are to the Glasses Platform Spec (Jinju).
 */

import { SEVERITY } from '../data/alerts'
import { NOTIF_APPS } from '../data/notifApps'
import { wantedPhoneNotifs } from './phoneNotifications'
import { isDonned, isLinked, route } from './routing'
import type { AlertClass } from './routing'
import { TIMING } from './types'
import type { AppNotification, AudioCue, Flash, MediaItem, NotifAppKey, SimEvent, TimelineEvent, World } from './types'

let seq = 0
const uid = (p: string) => `${p}-${++seq}`

export function initialWorld(): World {
  return {
    nowMs: 0,
    speed: 1,
    running: true,

    power: 'OFF',
    powerChangedAtMs: 0,
    worn: false,
    doffedSinceMs: 0,
    tentativeDoffUntilMs: null,

    bonded: false,
    advertisingUntilMs: null,
    lastAdvertChirpMs: 0,
    linkBT: 'DISCONNECTED',
    linkWifi: 'AVAILABLE',
    btWeak: false,
    btError: false,
    auth: 'LOCKED',

    battery: { glasses: 82, case: 64, charging: false, inCase: false, chargeSource: null },
    reportedBattery: { glasses: 82, case: 64, atMs: 0, known: false },
    batteryWarned: { low: false, critical: false },
    batteryShutdownAtMs: null,

    thermal: 'NONE',
    ota: 'NONE',
    fdrCountdownUntilMs: null,
    otaResult: 'NONE',
    geminiLiveAnnounced: false,

    capture: { mic: false, camera: false, video: false, saving: false, ledCovered: false, streaming: false },
    volume: 60,

    phone: { bt: true, wifi: true, unlocked: true, dnd: false, lockScreenNotifs: 'ALL' },
    pendingReadUntilMs: null,
    session: { signedIn: false, tutorialDone: false, homeOpen: false },
    jumpTo: null,
    settings: {
      announceLedStatus: true,
      wearDetectionEnabled: true,
      autoResumeMedia: true,
      autoLockMs: TIMING.LOCK_AFTER_DOFF_MS,
      adaptiveVolume: true,
      oneUnlock: true,
      announcementsPaused: false,
      speechRate: 1,
      monoAudio: false,
      autoUpdate: true,
      cellularUpdates: true,
      audioOnlyMode: false,
      simulatorMode: false,
      highResolution: false,
      autoStraighten: true,
      qualityCheck: true,
      photoAspectRatio: 'FULL_3_4',
      videoLengthSec: 60,
      videoResolution: '1080P',
      hdrPhotos: false,
      topShot: 'OFF',
      captureButtonMode: 'PHOTO_QUICK',
      transferMode: 'IMPORT_WHILE_CHARGING',
      capturePreviewNotifications: true,
      notificationsEnabled: true,
      silenceWhileTalking: true,
      pauseDurationMs: 2 * 60 * 60_000,
      notifApps: {
        GOOGLE_CHAT: true,
        GOOGLE_CALENDAR: true,
        INSTAGRAM: true,
        KAKAOTALK: true,
        MESSAGES: true,
        MESSENGER: true,
        WHATSAPP: true,
      },
      geminiHeyGoogle: false,
      geminiCameraActivation: 'AUTOMATIC',
    },
    mediaPausedByWearDetection: false,

    mediaImportFailed: false,
    mediaImportJustCompleted: false,
    media: [],
    flash: null,
    ledBrightness: 'AUTO',

    timeline: [],
    cues: [],
    mediaPlaying: false,
    dismissedAlerts: [],
    notifications: [],
    phoneNotifs: [],
    phoneNotifsDismissed: [],
    offCause: null,
    bootedAtMs: null,
    bootReadoutHeard: false,
    unpairedNotice: false,
    unlockedNoticeUntilMs: null,
    devices: [
      { id: 'dev-gm-1', ownerName: "Stevie's glasses", brand: 'GENTLE_MONSTER', connection: 'DISCONNECTED', battery: 72 },
    ],
    scheduled: [],
  }
}

// ---------------------------------------------------------------- helpers

function log(w: World, label: string, detail?: string): void {
  const e: TimelineEvent = {
    id: uid('t'),
    atMs: w.nowMs,
    kind: 'STATE',
    label,
    durationMs: 0,
    detail,
  }
  w.timeline = [...w.timeline, e].slice(-400)
}

function cue(w: World, c: AudioCue): void {
  w.cues = [...w.cues, c]
}

/**
 * The only way the reducer makes a sound. Asks the routing rule first, so a
 * held-back earcon or voice line is decided here -- where state can act on the
 * same answer -- rather than silently dropped later by the audio player.
 */
function say(w: World, cls: AlertClass, c: AudioCue): void {
  const r = route(w, cls)
  cue(w, {
    ...c,
    earconMuted: c.earcon && !r.earcon ? r.why : undefined,
    voiceMuted: c.voice && !r.voice ? r.why : undefined,
  })
}

function schedule(w: World, inMs: number, event: SimEvent): void {
  w.scheduled = [...w.scheduled, { atMs: w.nowMs + inMs, event }]
}

function flash(w: World, kind: Flash['kind']): void {
  w.flash = { kind, untilMs: w.nowMs + TIMING.FLASH_MS }
}

/** p184: report battery to the phone. Everything the phone shows comes from here. */
function reportBattery(w: World, why: string): void {
  // Store the exact value. Rounding here and flooring at the comparison site is
  // how you get a "throttled" report that fires on every single tick.
  w.reportedBattery = { glasses: w.battery.glasses, case: w.battery.case, atMs: w.nowMs, known: true }
  log(w, `Battery reported: ${Math.round(w.battery.glasses)}%`, why)
}

const isOn = (w: World) => w.power === 'ACTIVE' || w.power === 'TENTATIVE_DOFF' || w.power === 'STANDBY'

/**
 * Why a media item cannot move to the phone right now. Named causes only -- the
 * gallery shows this string verbatim, so it has to be something a person can act on.
 */
function transferBlocker(w: World): string | null {
  if (!w.bonded) return 'Glasses are not paired'
  if (w.linkBT === 'DISCONNECTED') return 'Glasses disconnected'
  // p85-89's own words for BT-fallback speed; a dead battery is a harder
  // stop than "slow" -- checked against Figma's Import Paused/low-battery
  // variant (node 3:70046), which pairs this exact condition with its own
  // copy ("Import paused" / "Charge your glasses...").
  if (w.battery.glasses <= TIMING.BATTERY_CRITICAL && !w.battery.charging) return 'Battery critically low'
  if (!w.phone.wifi) return "Phone Wi-Fi is off, so this is transferring over Bluetooth"
  if (w.linkWifi === 'UNAVAILABLE') return 'Wi-Fi Direct unavailable'
  if (w.linkWifi === 'BUSY') return 'Wi-Fi Direct busy'
  return null
}

/**
 * p63: "Unavailable feature triggered" while paired but disconnected. The one
 * moment the disconnect voice line is worth its interruption -- the wearer just
 * asked for something and needs to know why nothing happened, and what to do.
 * Returns true when the feature is blocked, so callers can stop there.
 * Unpaired glasses have their own prompt (va_unpaired) and aren't handled here.
 */
function needsPhone(w: World, what: string): boolean {
  if (!w.bonded || !isOn(w) || isLinked(w)) return false
  say(w, 'FEEDBACK', { earcon: 'disconnected', voice: 'va_disconnected' })
  log(w, `${what} unavailable`, 'Needs the phone; glasses are disconnected')
  return true
}

/**
 * p21: locked glasses follow the phone's lock-screen setting. PRIVATE means
 * the phone itself would hide who a message is from and what it says.
 */
const hidesContent = (w: World) => w.auth === 'LOCKED' && w.phone.lockScreenNotifs !== 'ALL'

/** Gemini reads the oldest still-queued message in full. Returns false if none. */
function readNextQueued(w: World): boolean {
  const queue = w.notifications.filter((n) => n.announced && !n.read)
  const next = queue[queue.length - 1]
  if (!next) return false
  w.notifications = w.notifications.map((n) => (n.id === next.id ? { ...n, read: true } : n))
  say(w, 'FEEDBACK', { voice: 'va_notification_read', n: `${next.sender} says: ${next.message}` })
  log(w, `Gemini reads: ${next.sender}`, next.message)
  return true
}

/**
 * The real unlock (p22: Active + phone unlocked). Posting the temporal
 * "Unlocked your glasses" notification lives here so every path that unlocks
 * the glasses tells the phone's owner, and the test-setup jump doesn't.
 */
function unlockGlasses(w: World, why: string): void {
  if (w.auth === 'UNLOCKED') return
  w.auth = 'UNLOCKED'
  w.unlockedNoticeUntilMs = w.nowMs + 60_000
  log(w, 'Glasses unlocked', why)
}

/**
 * What plays when the glasses go on (p44, the P0 flow):
 *   back on within the 5s grace  -> nothing (p9: the session never ended)
 *   booted under 5s ago          -> nothing (boot's battery check just played)
 *   unpaired                     -> the unpaired prompt
 *   paired + connected           -> Don earcon, then the battery check
 *   paired + disconnected        -> Disconnect earcon, then the battery check
 * The battery check is scheduled just after the earcon, so the two read as a
 * sequence rather than landing on top of each other.
 */
function donAudio(w: World, from: World['power']): void {
  if (from === 'TENTATIVE_DOFF') {
    log(w, 'Don: nothing played', 'Back on within the 5s grace (p9)')
    return
  }
  // p44's rule exists so the battery isn't read twice. OURS: it only applies
  // if boot's readout was actually heard -- glasses switched on in the hand
  // boot silently, and skipping the don readout too would mean the wearer
  // never hears the battery at all.
  if (w.bootedAtMs !== null && w.nowMs - w.bootedAtMs < 5_000 && w.bootReadoutHeard) {
    log(w, 'Don: nothing played', 'Booted under 5s ago; boot already read the battery (p44)')
    return
  }
  if (!w.bonded) {
    say(w, 'UNPAIRED', { earcon: 'unpaired', voice: 'va_unpaired' })
    return
  }
  if (isLinked(w)) say(w, 'DON', { earcon: 'don' })
  else say(w, 'CONNECTIVITY', { earcon: 'disconnected' })
  schedule(w, 400, { type: 'BATTERY_CHECK' })
}

/**
 * p8/p10: Hibernate feels off -- no connection, no LED -- but the switch is
 * still ON, so these wake it into a real boot: a camera-button press, opening
 * the case lid, or putting the glasses on charge. Donning is not one (removed
 * 7/23/2025, change log p229; future hardware only). Returns true if it woke,
 * so a camera press that wakes the glasses doesn't also take a photo.
 */
function wakeFromHibernate(w: World, trigger: string): boolean {
  if (w.power !== 'HIBERNATE') return false
  w.power = 'BOOTING'
  w.powerChangedAtMs = w.nowMs
  log(w, 'Waking from hibernate', trigger)
  return true
}

/** Standby -> Hibernate: the 60-minute timer's endpoint, and the rail's shortcut to it. */
function hibernate(w: World, why: string): void {
  reportBattery(w, 'before hibernate')
  w.power = 'HIBERNATE'
  w.powerChangedAtMs = w.nowMs
  w.linkBT = 'DISCONNECTED'
  log(w, 'Hibernate', why)
}

/**
 * A capture lands in glasses storage -- photo or video, same path to the
 * Gallery. MEDIA is PERSISTENT (data/alerts.ts): a swipe means "not now," not
 * "I resolved this" -- only an import does that. A genuinely new capture is
 * the condition recurring, so the reminder is allowed back, showing the true
 * live count of everything still waiting. And Home's alert chain lets
 * mediaImportJustCompleted outrank the waiting-count card with no expiry of its
 * own, so a new capture clears it -- the old "import complete" news is stale.
 */
function addCapture(w: World, kind: MediaItem['kind']): void {
  const item: MediaItem = {
    id: uid('m'),
    kind,
    capturedAtMs: w.nowMs,
    location: 'GLASSES',
    transferPct: 0,
    blockedBy: transferBlocker(w),
  }
  w.media = [item, ...w.media]
  if (w.dismissedAlerts.includes('media')) w.dismissedAlerts = w.dismissedAlerts.filter((id) => id !== 'media')
  w.mediaImportJustCompleted = false
}

/**
 * Stop a 0p video and keep what was recorded (p89: "The video recorded until
 * Thwart is detected will be saved in 0p camera app"). `sound` is false when
 * something louder already explains the stop (the thwart alert) or nobody is
 * wearing them to hear it.
 */
function stopVideo(w: World, why: string, sound = true): void {
  if (!w.capture.video) return
  w.capture = { ...w.capture, video: false, camera: false, saving: false }
  addCapture(w, 'VIDEO')
  if (sound) say(w, 'PRIVACY', { earcon: 'video_stop' })
  log(w, 'Video stopped', `${why} -- saved to glasses`)
}

/**
 * p52-53: at THERMAL_STATUS_EMERGENCY the system pulls cooling levers, and the
 * camera is one -- photo, video and streaming all stop. Trying one while it's
 * pulled is the "unavailable feature triggered" branch. Returns true if blocked.
 */
function thermalBlocks(w: World, what: string): boolean {
  if (w.thermal !== 'EMERGENCY') return false
  say(w, 'FEEDBACK', { earcon: 'error', voice: 'va_thermal_unavailable' })
  log(w, `${what} unavailable`, 'Limited while the glasses cool down (p53)')
  return true
}

/** Stop anything using the camera -- a cooling lever pulled, or the system shutting down. */
function stopCamera(w: World, why: string): void {
  stopVideo(w, why, false)
  if (w.capture.streaming) {
    w.capture = { ...w.capture, streaming: false }
    log(w, 'Camera stream stopped', why)
  }
}

/** p89: the front LED is how people nearby know they're being recorded; covered, the camera won't run. */
function thwart(w: World, what: string): void {
  say(w, 'FEEDBACK', { earcon: 'error', voice: 'va_capture_blocked' })
  log(w, `${what} blocked`, 'Front LED covered (p89)')
}

// ---------------------------------------------------------------- reducer

/**
 * Every event, then one reconcile of the phone's notification list against
 * world state -- so no event handler has to remember to post or clear one.
 */
export function reduce(prev: World, e: SimEvent): World {
  return syncPhoneNotifs(step(prev, e))
}

function step(prev: World, e: SimEvent): World {
  const w: World = { ...prev }

  switch (e.type) {
    case 'TICK':
      return tick(w, e.dtMs)

    // -------- hardware -------------------------------------------------
    case 'HW_POWER_SLIDE': {
      // p8: Hibernate is "Switch = ON" -- sliding the switch turns it off, it
      // doesn't boot it. Silently: there's nothing awake to play the earcon.
      if (w.power === 'HIBERNATE') {
        w.power = 'OFF'
        w.powerChangedAtMs = w.nowMs
        log(w, 'Power off', 'Switched off while hibernating')
        return w
      }
      if (w.power === 'OFF') {
        w.power = 'BOOTING'
        w.powerChangedAtMs = w.nowMs
        log(w, 'Power on', 'Boot sequence started')
      } else {
        // A clean shutdown finishes writing the recording first.
        stopVideo(w, 'Powering down', false)
        w.power = 'OFF'
        w.powerChangedAtMs = w.nowMs
        w.linkBT = 'DISCONNECTED'
        w.advertisingUntilMs = null
        w.capture = { ...w.capture, mic: false, camera: false, video: false, saving: false, streaming: false }
        // p46: a user-initiated power down is the earcon alone -- they know why.
        say(w, 'POWER', { earcon: 'powering_down' })
        log(w, 'Power off')
      }
      return w
    }

    case 'HW_CAMERA_DOUBLE_PRESS': {
      if (wakeFromHibernate(w, 'Camera button')) return w
      if (!isOn(w)) return w
      // p9: off the face, the camera button can stop a recording that is
      // riding out the 5s grace -- it can't start anything.
      if (!isDonned(w)) {
        if (w.capture.video) stopVideo(w, 'Camera button during the 5s grace', false)
        else log(w, 'Photo blocked', 'Not worn (p9); wear detection off allows it (p15)')
        return w
      }
      // p88 -- thwart detection. The indicator is a dependency of the camera,
      // not a decoration on it.
      if (thermalBlocks(w, 'Photo')) return w
      if (w.capture.ledCovered) {
        thwart(w, 'Photo')
        return w
      }
      addCapture(w, 'PHOTO')
      w.capture = { ...w.capture, camera: true, saving: true }
      say(w, 'PRIVACY', { earcon: 'photo_initiate' })
      flash(w, 'PHOTO')
      log(w, 'Photo captured', 'Saved to glasses storage')
      schedule(w, 900, { type: 'SET_MIC', on: false }) // clears camera+saving below
      return w
    }

    case 'HW_CAMERA_HOLD_3S': {
      // p117 -- pairing mode: three-second camera hold while doffed.
      if (wakeFromHibernate(w, 'Camera button')) return w
      if (!isOn(w)) return w
      w.advertisingUntilMs = w.nowMs + TIMING.ADVERTISING_MS
      w.lastAdvertChirpMs = w.nowMs
      say(w, 'PAIRING', { earcon: 'pairing_advertising', voice: 'va_ready_to_pair' })
      log(w, 'Advertising', 'Five-minute window opened')
      return w
    }

    case 'HW_CAMERA_HOLD_7S': {
      // p98 -- FDR from the hardware, for when the phone is not available.
      w.fdrCountdownUntilMs = w.nowMs + TIMING.FDR_COUNTDOWN_MS
      log(w, 'Factory reset countdown', 'Release to cancel')
      return w
    }

    // The other half of "Release to cancel" above -- letting go of the button
    // before the countdown elapses must actually stop the reset. Only logs
    // when a countdown was genuinely in flight, so releasing the button at
    // any other time is a no-op rather than a spurious log line.
    case 'HW_CAMERA_RELEASE': {
      if (w.fdrCountdownUntilMs !== null) {
        w.fdrCountdownUntilMs = null
        log(w, 'Factory reset cancelled', 'Camera button released')
      }
      return w
    }

    case 'HW_TOUCHPAD_TAP': {
      if (!isOn(w)) return w
      // The remedy the app tells the user about when the advertising window closes.
      if (!w.bonded && !w.advertisingUntilMs) {
        w.advertisingUntilMs = w.nowMs + TIMING.ADVERTISING_MS
        w.lastAdvertChirpMs = w.nowMs
        say(w, 'PAIRING', { earcon: 'pairing_advertising', voice: 'va_ready_to_pair' })
        log(w, 'Advertising restarted', 'Touchpad tap')
        return w
      }
      // A tap asks Gemini for something, and spoken notifications only work
      // while Gemini is connected (p157).
      if (needsPhone(w, 'Gemini')) return w
      // The pull half of the push/pull split above: a tap while bonded asks
      // Gemini to read the oldest still-queued message in full. Oldest, not
      // newest -- `notifications` is newest-first, so that's the last match.
      // One per tap, same as a real wearer working through a backlog one at
      // a time rather than getting every queued message dumped on them at once.
      if (!w.bonded) return w
      const hasQueued = w.notifications.some((n) => n.announced && !n.read)
      // p115: hearing a message is an auth-required action. Locked glasses
      // whose phone hides message content ask for an unlock first -- and
      // remember the request, so the unlock carries on with it.
      if (hasQueued && hidesContent(w)) {
        w.pendingReadUntilMs = w.nowMs + 30_000
        say(w, 'FEEDBACK', { voice: 'va_unlock_phone' })
        log(w, 'Gemini: unlock your phone first', 'Glasses are locked and the phone hides message content')
        return w
      }
      readNextQueued(w)
      return w
    }

    case 'HW_VOLUME': {
      if (!isOn(w)) return w
      // p96 -- discrete 10% increments, min 10, max 100.
      const next = Math.min(100, Math.max(10, w.volume + e.dir * 10))
      const atLimit = next === w.volume || next === 10 || next === 100
      w.volume = next
      say(w, 'FEEDBACK', { earcon: atLimit && (next === 10 || next === 100) ? 'volume_bumper' : 'volume_step' })
      log(w, `Volume ${next}%`)
      return w
    }

    // -------- wear sensor ----------------------------------------------
    case 'SENSOR_DON': {
      const from = w.power
      w.worn = true
      w.tentativeDoffUntilMs = null
      w.doffedSinceMs = null
      if (w.power === 'HIBERNATE') log(w, 'Don ignored', 'Hibernating; putting them on no longer wakes them (p229, 7/23/2025)')
      if (w.power === 'STANDBY' || w.power === 'TENTATIVE_DOFF') {
        w.power = 'ACTIVE'
        w.powerChangedAtMs = w.nowMs
      }
      // Device settings' "Only require one unlock" -- off is a real, honest
      // dead end (see sim/types.ts): nothing else in this sim can unlock.
      if (w.phone.unlocked && w.settings.oneUnlock) unlockGlasses(w, 'Put on while the phone is unlocked')
      if (w.mediaPausedByWearDetection) {
        w.mediaPlaying = true
        w.mediaPausedByWearDetection = false
        log(w, 'Media resumed', 'Auto-resume on don')
      }
      reportBattery(w, 'on don')
      log(w, 'Don detected')
      if (from === 'STANDBY' || from === 'TENTATIVE_DOFF') donAudio(w, from)
      return w
    }

    case 'SENSOR_DOFF': {
      w.worn = false
      if (w.power === 'ACTIVE') {
        // p7-16 -- five seconds of grace before committing. A momentary adjustment
        // of the frames must not tear down the session.
        w.power = 'TENTATIVE_DOFF'
        w.powerChangedAtMs = w.nowMs
        w.tentativeDoffUntilMs = w.nowMs + TIMING.TENTATIVE_DOFF_MS
        log(w, 'Doff detected', 'Tentative doff, 5s grace')
      }
      reportBattery(w, 'on doff')
      return w
    }

    // -------- phone ------------------------------------------------------
    case 'PHONE_BT': {
      w.phone = { ...w.phone, bt: e.on }
      if (!e.on && w.linkBT === 'CONNECTED') {
        // p57-82 -- Jinju fully disconnects when BT dies. There is no partial mode.
        // p59/p63: the disconnect itself gets one earcon and nothing more --
        // "users will get disconnected from their phones, a lot". The voice
        // line waits until the wearer tries something that needs the phone.
        w.linkBT = 'DISCONNECTED'
        say(w, 'CONNECTIVITY', { earcon: 'disconnected' })
        flash(w, 'DISCONNECTED')
        log(w, 'Disconnected', "Phone's Bluetooth turned off")
      } else if (e.on && w.bonded && isOn(w) && w.linkBT === 'DISCONNECTED') {
        schedule(w, 1200, { type: 'RESOLVE_LINK' })
      }
      return w
    }

    case 'PHONE_WIFI': {
      w.phone = { ...w.phone, wifi: e.on }
      log(w, `Phone Wi-Fi ${e.on ? 'on' : 'off'}`)
      return w
    }

    case 'SET_WIFI_DIRECT': {
      w.linkWifi = e.level
      log(w, `Wi-Fi Direct: ${e.level}`)
      return w
    }

    // -------- direct drivers (the control rail) --------------------------
    case 'SET_BATTERY': {
      w.battery = {
        ...w.battery,
        glasses: e.glasses ?? w.battery.glasses,
        case: e.caseLevel ?? w.battery.case,
      }
      w.batteryWarned = {
        low: w.battery.glasses > TIMING.BATTERY_LOW ? false : w.batteryWarned.low,
        critical: w.battery.glasses > TIMING.BATTERY_CRITICAL ? false : w.batteryWarned.critical,
      }
      if (w.session.homeOpen) reportBattery(w, 'Home is open')
      return w
    }

    // Rail's generic "Charging" toggle stands in for USB/the nose-bridge
    // dongle (spec's other two charging paths) -- it never touches the
    // case's own reserve. While the case is actively supplying charge, this
    // toggle is a no-op rather than a contradiction (you cannot be "not on
    // USB" independently of "in the case, charging from it"); SET_IN_CASE
    // is what governs charging in that state.
    case 'SET_CHARGING': {
      if (w.battery.chargeSource === 'CASE') {
        log(w, 'Charging toggle ignored', 'Case is supplying charge')
        return w
      }
      const was = w.battery.charging
      w.battery = { ...w.battery, charging: e.on, chargeSource: e.on ? 'USB' : null }
      if (e.on && !was) {
        // p12: applying charge wakes Hibernate -- never Off (the switch is off).
        const woke = wakeFromHibernate(w, 'Charger connected')
        if (isOn(w)) say(w, 'CHARGING', { earcon: 'charge_start' })
        log(w, 'Charging started', woke ? 'USB / dongle, woke from hibernate' : 'USB / dongle')
      }
      return w
    }

    case 'SET_IN_CASE': {
      if (e.on) {
        // A case with nothing left in it cannot charge anything -- see
        // CASE_DRAIN_RATE's own note on why the case has to be able to run out.
        const canCharge = w.battery.case > 0
        w.battery = {
          ...w.battery,
          inCase: true,
          charging: canCharge,
          chargeSource: canCharge ? 'CASE' : w.battery.chargeSource,
        }
        // p11: the charging pins wake Hibernate -- if the case has charge to give.
        if (canCharge) wakeFromHibernate(w, 'Placed on the case charging pins')
        if (isOn(w)) say(w, 'CHARGING', { earcon: 'charge_start' })
        log(w, 'Placed in case', canCharge ? undefined : 'Case is empty -- not charging')
      } else {
        // Only stop charging that the case itself was providing -- a USB
        // session (chargeSource 'USB') has nothing to do with the case and
        // must not be clobbered by taking the glasses out of it.
        const wasCaseCharging = w.battery.chargeSource === 'CASE'
        w.battery = {
          ...w.battery,
          inCase: false,
          charging: wasCaseCharging ? false : w.battery.charging,
          chargeSource: wasCaseCharging ? null : w.battery.chargeSource,
        }
        log(w, 'Taken out of case')
      }
      return w
    }

    case 'CASE_LID_OPEN':
      if (!w.battery.inCase) return w
      if (!wakeFromHibernate(w, 'Case lid opened')) log(w, 'Case lid opened')
      return w

    case 'FORCE_HIBERNATE':
      if (w.power !== 'STANDBY') {
        log(w, "Can't hibernate", 'Only doffed glasses in Standby hibernate')
        return w
      }
      hibernate(w, 'Forced from the rail (normally 60 minutes doffed)')
      return w

    case 'SET_THERMAL': {
      if (e.level === w.thermal) return w
      w.thermal = e.level
      log(w, `Thermal: ${e.level}`)
      if (!isOn(w)) return w
      if (e.level === 'EMERGENCY') {
        // p53: warn, and pull the levers -- anything using the camera stops now.
        say(w, 'THERMAL_WARNING', { earcon: 'error', voice: 'va_thermal' })
        stopCamera(w, 'Too warm (p53)')
      }
      if (e.level === 'SHUTDOWN') {
        // p54: warn first, with the LED blinking red (resolveLed's thermal
        // branch), then power down once the warning has had time to play.
        say(w, 'POWER', { earcon: 'error', voice: 'va_thermal_shutdown' })
        stopCamera(w, 'Too hot, shutting down (p54)')
        schedule(w, 4_000, { type: 'THERMAL_POWER_DOWN' })
      }
      return w
    }

    case 'THERMAL_POWER_DOWN': {
      // Cooled off during the warning -- nothing to shut down.
      if (w.thermal !== 'SHUTDOWN' || !isOn(w)) return w
      say(w, 'POWER', { earcon: 'powering_down' })
      w.offCause = 'THERMAL'
      w.capture = { ...w.capture, mic: false, camera: false, video: false, saving: false, streaming: false }
      // p54: to Hibernate, not Off -- the switch is still on.
      hibernate(w, 'Too hot, turned off to cool (p54)')
      return w
    }

    case 'SET_OTA':
      w.ota = e.level
      log(w, `OTA: ${e.level}`)
      return w

    case 'SET_LED_COVERED':
      w.capture = { ...w.capture, ledCovered: e.on }
      log(w, `Front LED ${e.on ? 'covered' : 'clear'}`)
      // p89: covered while the camera is in use -- by the 0p camera or any
      // 1P/3P app -- stops it right away. One sound: the thwart alert says why.
      if (e.on && (w.capture.video || w.capture.streaming)) {
        say(w, 'FEEDBACK', { earcon: 'error', voice: 'va_capture_blocked' })
        stopVideo(w, 'Front LED covered (p89)', false)
        if (w.capture.streaming) {
          w.capture = { ...w.capture, streaming: false }
          log(w, 'Camera stream stopped', 'Front LED covered (p89)')
        }
      }
      return w

    case 'SET_MIC': {
      const was = w.capture.mic
      w.capture = { ...w.capture, mic: e.on, camera: e.on ? w.capture.camera : false, saving: e.on ? w.capture.saving : false }
      if (e.on && !was) say(w, 'PRIVACY', { earcon: 'mic_open' })
      if (!e.on && was) say(w, 'PRIVACY', { earcon: 'mic_close' })
      return w
    }

    case 'SET_VIDEO': {
      if (!e.on) {
        stopVideo(w, 'Stopped')
        return w
      }
      if (w.capture.video || !isOn(w)) return w
      if (!isDonned(w)) {
        log(w, "Can't start video", 'Not worn (p9); wear detection off allows it (p15)')
        return w
      }
      if (thermalBlocks(w, 'Video')) return w
      if (w.capture.ledCovered) {
        thwart(w, 'Video')
        return w
      }
      w.capture = { ...w.capture, video: true, camera: true, saving: true }
      say(w, 'PRIVACY', { earcon: 'video_start' })
      log(w, 'Video started')
      return w
    }

    // A 1P/3P camera stream (Meet, Gemini Live). It rides Wi-Fi Direct through
    // the phone, so it needs a live link to start (p18: disconnected, only 0p
    // camera works). Same start/stop earcons as video -- p141 uses one earcon
    // for "camera stream opened / closed" regardless of which app asked.
    case 'SET_STREAM': {
      if (e.on === w.capture.streaming) return w
      if (e.on && !isLinked(w)) {
        if (!needsPhone(w, 'Camera stream')) {
          log(w, "Can't start camera stream", isOn(w) ? 'Glasses are not paired' : 'Glasses are off')
        }
        return w
      }
      if (e.on && !isDonned(w)) {
        log(w, "Can't start camera stream", 'Not worn (p9)')
        return w
      }
      if (e.on && thermalBlocks(w, 'Camera stream')) return w
      if (e.on && w.capture.ledCovered) {
        thwart(w, 'Camera stream')
        return w
      }
      w.capture = { ...w.capture, streaming: e.on }
      say(w, 'PRIVACY', { earcon: e.on ? 'video_start' : 'video_stop' })
      log(w, `Camera stream ${e.on ? 'started' : 'stopped'}`, e.on ? 'An app is streaming your view' : undefined)
      return w
    }

    case 'SET_BT_ERROR':
      w.btError = e.on
      if (e.on && w.linkBT === 'CONNECTED') {
        w.linkBT = 'DISCONNECTED'
        say(w, 'CONNECTIVITY', { earcon: 'disconnected' })
        flash(w, 'DISCONNECTED')
        log(w, 'Disconnected', 'Bluetooth error, cause unknown (p71)')
      } else {
        log(w, `Bluetooth error ${e.on ? 'on' : 'cleared'}`)
      }
      return w

    case 'CONNECT_REQUEST': {
      const trying = w.scheduled.some((s) => s.event.type === 'RESOLVE_LINK')
      if (!w.bonded || !isOn(w) || !w.phone.bt || w.linkBT === 'CONNECTED' || trying) return w
      schedule(w, 1500, { type: 'RESOLVE_LINK' })
      log(w, 'Connecting...', 'Connect tapped')
      return w
    }

    case 'CANCEL_CONNECT': {
      const before = w.scheduled.length
      w.scheduled = w.scheduled.filter((s) => s.event.type !== 'RESOLVE_LINK')
      if (w.scheduled.length !== before) log(w, 'Connection attempt cancelled')
      return w
    }

    case 'SET_BT_WEAK':
      w.btWeak = e.on
      log(w, `Bluetooth link: ${e.on ? 'weak' : 'good'}`, e.on ? 'Too far from phone, or radio oversaturated (p76)' : undefined)
      return w

    case 'SET_MEDIA_BED':
      w.mediaPlaying = e.on
      return w

    case 'SET_SPEED':
      w.speed = e.speed
      return w

    case 'SET_RUNNING':
      w.running = e.on
      return w

    case 'SET_HOME_OPEN':
      w.session = { ...w.session, homeOpen: e.on }
      if (e.on) reportBattery(w, 'Home opened')
      return w

    case 'EXPIRE_ADVERTISING': {
      if (w.advertisingUntilMs === null) return w
      w.advertisingUntilMs = null
      say(w, 'PAIRING', { earcon: 'pairing_timeout' })
      log(w, 'Advertising stopped', 'Five-minute window closed (forced). Tap the touchpad to restart.')
      return w
    }

    case 'SET_SETTING':
      w.settings = { ...w.settings, [e.key]: e.on }
      log(w, `Setting: ${e.key} ${e.on ? 'on' : 'off'}`)
      return w

    case 'SET_SPEECH_RATE':
      w.settings = { ...w.settings, speechRate: e.value }
      log(w, `Speech rate: ${e.value}x`)
      return w

    // Jumping to an authenticated screen fakes just enough state to land
    // there fully wired (signed in, bonded, powered, linked) rather than
    // bouncing off DerivedRoute's own redirects. Jumping to /welcome or
    // /pair does the opposite -- it puts you BACK in onboarding, which is
    // its own thing worth testing on demand rather than only via reset.
    case 'JUMP_TO': {
      if (e.path === '/welcome') {
        w.session = { ...w.session, signedIn: false }
      } else if (e.path === '/pair') {
        w.session = { ...w.session, signedIn: true }
        w.bonded = false
      } else {
        w.session = { ...w.session, signedIn: true }
        if (!w.bonded) {
          w.bonded = true
          w.linkBT = 'CONNECTED'
          w.auth = 'UNLOCKED'
        }
        if (w.power === 'OFF' || w.power === 'HIBERNATE') {
          w.power = 'ACTIVE'
          w.worn = true
          w.powerChangedAtMs = w.nowMs
        }
        if (!w.phone.bt) w.phone = { ...w.phone, bt: true }
      }
      w.jumpTo = e.path
      log(w, `Jumped to ${e.path}`, 'Onboarding state faked for testing')
      return w
    }

    case 'CLEAR_JUMP':
      w.jumpTo = null
      return w

    // A notification's fate now has eight gates: the routing rule's two (below), then six preferences, checked in the
    // order a wearer would expect to reason about them -- master switch,
    // per-app switch, phone-level Do Not Disturb, the settings screen's own
    // "Silence while talking" (previously inert: there was no "talking"
    // signal in this sim to gate on -- capture.mic, the rail's real,
    // dispatchable Microphone toggle, is an honest stand-in for "actively in
    // a conversation"), the explicit "quiet for a while" button, then the
    // spec's own rule (p184: "Low priority notifications won't be announced
    // on glasses"). Any one of them blocks it from ever reaching Gemini's
    // queue; the notification itself still lands in `notifications` either
    // way -- a suppressed notification arrived, it just wasn't spoken, same
    // distinction the real Companion App draws.
    //
    // What clears the gates does NOT get its body read aloud yet -- an
    // audio-only device reading a DM's text into the open, unprompted, is
    // the thing the earcon-then-voice pattern elsewhere in this spec is
    // careful not to do for anything sensitive. Gemini announces only a
    // count and the latest sender ("2 messages, latest from Leyla"); the
    // body is a deliberate pull, via HW_TOUCHPAD_TAP below.
    //
    // The first two gates are the routing rule itself (UX_FLOW §4, sim/routing.ts),
    // checked before any preference: glasses that aren't linked can't speak for
    // the phone, and glasses nobody is wearing shouldn't. Either way the phone
    // keeps the notification -- it was never the glasses' to lose.
    case 'NOTIFICATION_RECEIVED': {
      // First failing gate wins, in this order.
      const gates: [blocked: boolean, reason: string][] = [
        [!isLinked(w), 'Glasses not connected, phone only'],
        [!isDonned(w), 'Not worn, phone only'],
        // p21: locked glasses follow the phone's lock-screen setting.
        [w.auth === 'LOCKED' && w.phone.lockScreenNotifs === 'NONE', 'Glasses locked, phone hides lock-screen notifications'],
        [!w.settings.notificationsEnabled, 'Spoken Notifications off'],
        [!w.settings.notifApps[e.app], 'App turned off'],
        [w.phone.dnd, 'Phone in Do Not Disturb'],
        [w.settings.silenceWhileTalking && w.capture.mic, 'Talking (mic active)'],
        [w.settings.announcementsPaused, 'Announcements paused'],
        [e.priority === 'LOW', 'Low priority'],
      ]
      const suppressedBy = gates.find(([blocked]) => blocked)?.[1] ?? null

      const n: AppNotification = {
        id: uid('n'),
        atMs: w.nowMs,
        app: e.app,
        sender: e.sender,
        message: e.message,
        priority: e.priority,
        announced: suppressedBy === null,
        suppressedBy,
        read: false,
      }
      w.notifications = [n, ...w.notifications].slice(0, 20)

      if (suppressedBy) {
        log(w, `Notification from ${e.sender} suppressed`, suppressedBy)
        return w
      }
      const queued = w.notifications.filter((x) => x.announced && !x.read).length
      // PRIVATE (p21): the app, not the person -- what the phone's own lock
      // screen would show. Copy is OURS; the spec gives none.
      const from = hidesContent(w) ? (NOTIF_APPS.find((a) => a.key === e.app)?.label ?? 'an app') : e.sender
      const summary = `${queued} message${queued === 1 ? '' : 's'}, latest from ${from}.`
      say(w, 'NOTIFICATION', { earcon: 'notification', voice: 'va_notification', n: summary })
      log(w, `Gemini: ${summary}`, 'Queued -- tap the touchpad to hear it')
      return w
    }

    case 'PHONE_DND':
      w.phone = { ...w.phone, dnd: e.on }
      log(w, `Phone Do Not Disturb: ${e.on ? 'on' : 'off'}`)
      return w

    case 'SET_PHONE_UNLOCKED': {
      w.phone = { ...w.phone, unlocked: e.on }
      log(w, `Phone ${e.on ? 'unlocked' : 'locked'}`)
      // p22: glasses unlock when they're Active and the phone is unlocked --
      // not only at the moment of donning. "Only require one unlock" off is
      // the wearer opting out of exactly this.
      const active = w.power === 'ACTIVE' || w.power === 'TENTATIVE_DOFF'
      if (e.on && w.auth === 'LOCKED' && active && isDonned(w) && isLinked(w) && w.settings.oneUnlock) {
        unlockGlasses(w, 'Phone unlocked while wearing them')
        // p115: "continues action if unlocked within Xms".
        if (w.pendingReadUntilMs !== null && w.nowMs <= w.pendingReadUntilMs) readNextQueued(w)
      }
      if (e.on) w.pendingReadUntilMs = null
      return w
    }

    case 'SET_LOCK_SCREEN_NOTIFS':
      w.phone = { ...w.phone, lockScreenNotifs: e.value }
      log(w, `Phone lock-screen notifications: ${e.value}`)
      return w

    case 'SET_IMPORT_FAILED':
      w.mediaImportFailed = e.on
      log(w, `Import ${e.on ? 'failed' : 'retried'} (forced)`)
      return w

    case 'RETRY_IMPORT':
      w.mediaImportFailed = false
      log(w, 'Import retried')
      return w

    case 'CLEAR_IMPORT_COMPLETE':
      w.mediaImportJustCompleted = false
      return w

    case 'FEEDBACK_SENT':
      log(w, 'Feedback sent', 'Tips & Support -- no real backend, logged only')
      return w

    case 'SET_LED_BRIGHTNESS':
      w.ledBrightness = e.level
      log(w, `Wearer LED brightness: ${e.level}`)
      return w

    case 'SET_AUTO_LOCK_MS':
      w.settings = { ...w.settings, autoLockMs: e.ms }
      log(w, `Auto-lock: ${e.ms / 1000}s`)
      return w

    case 'SET_PHOTO_ASPECT_RATIO':
      w.settings = { ...w.settings, photoAspectRatio: e.value }
      log(w, `Photo aspect ratio: ${e.value}`)
      return w

    case 'SET_VIDEO_LENGTH':
      w.settings = { ...w.settings, videoLengthSec: e.sec }
      log(w, `Video length: ${e.sec}s`)
      return w

    case 'SET_VIDEO_RESOLUTION':
      w.settings = { ...w.settings, videoResolution: e.value }
      log(w, `Video resolution: ${e.value}`)
      return w

    case 'SET_TOP_SHOT':
      w.settings = { ...w.settings, topShot: e.value }
      log(w, `Top Shot: ${e.value}`)
      return w

    case 'SET_CAPTURE_BUTTON_MODE':
      w.settings = { ...w.settings, captureButtonMode: e.value }
      log(w, `Capture button: ${e.value}`)
      return w

    case 'SET_TRANSFER_MODE':
      w.settings = { ...w.settings, transferMode: e.value }
      log(w, `Transfer settings: ${e.value}`)
      return w

    case 'SET_PAUSE_DURATION_MS':
      w.settings = { ...w.settings, pauseDurationMs: e.ms }
      log(w, `Pause announcements duration: ${e.ms / 3_600_000}h`)
      return w

    case 'SET_NOTIF_APP':
      w.settings = { ...w.settings, notifApps: { ...w.settings.notifApps, [e.app]: e.on } }
      log(w, `Notifications from ${e.app}: ${e.on ? 'on' : 'off'}`)
      return w

    case 'SET_NOTIF_ALL': {
      const keys = Object.keys(w.settings.notifApps) as NotifAppKey[]
      const notifApps = Object.fromEntries(keys.map((k) => [k, e.on])) as Record<NotifAppKey, boolean>
      w.settings = { ...w.settings, notifApps }
      log(w, `Allow all app notifications: ${e.on ? 'on' : 'off'}`)
      return w
    }

    case 'SET_GEMINI_CAMERA_ACTIVATION':
      w.settings = { ...w.settings, geminiCameraActivation: e.value }
      log(w, `Gemini camera activation: ${e.value}`)
      return w

    case 'ADD_DEVICE': {
      const id = uid('dev')
      w.devices = [...w.devices, { id, ownerName: e.ownerName, brand: e.brand, connection: 'CONNECTING', battery: 100 }]
      log(w, `Pairing ${e.ownerName}...`)
      schedule(w, 1800, { type: 'DEVICE_CONNECTED', id })
      return w
    }

    case 'CONNECT_DEVICE': {
      w.devices = w.devices.map((d) => (d.id === e.id ? { ...d, connection: 'CONNECTING' } : d))
      schedule(w, 1200, { type: 'DEVICE_CONNECTED', id: e.id })
      return w
    }

    case 'DEVICE_CONNECTED': {
      const d = w.devices.find((x) => x.id === e.id)
      w.devices = w.devices.map((x) => (x.id === e.id ? { ...x, connection: 'CONNECTED' } : x))
      if (d) log(w, `${d.ownerName}: connected`)
      return w
    }

    case 'REMOVE_DEVICE': {
      const d = w.devices.find((x) => x.id === e.id)
      w.devices = w.devices.filter((x) => x.id !== e.id)
      if (d) log(w, `${d.ownerName}: unpaired`)
      return w
    }

    case 'SET_OTA_RESULT':
      w.otaResult = e.result
      log(w, `OTA result: ${e.result}`)
      return w

    case 'SET_GEMINI_ANNOUNCED':
      w.geminiLiveAnnounced = e.on
      log(w, `Gemini Live announced: ${e.on}`)
      return w

    // -------- app actions -------------------------------------------------
    case 'SIGN_IN':
      w.session = { ...w.session, signedIn: true }
      log(w, 'Signed in')
      return w

    case 'PAIR_CONFIRM': {
      w.bonded = true
      w.unpairedNotice = false
      w.advertisingUntilMs = null
      w.linkBT = w.phone.bt ? 'CONNECTED' : 'DISCONNECTED'
      say(w, 'CONNECTIVITY', { earcon: 'pairing_success' })
      flash(w, 'PAIRED')
      log(w, 'Paired')
      return w
    }

    case 'IMPORT_MEDIA': {
      w.media = w.media.map((m) => (m.id === e.id ? { ...m, location: 'PHONE', transferPct: 100 } : m))
      return w
    }

    case 'FACTORY_RESET': {
      const fresh = initialWorld()
      log(w, 'Factory reset', 'Bond broken, glasses wiped, onboarding restarts')
      return {
        ...fresh,
        nowMs: w.nowMs,
        speed: w.speed,
        running: w.running,
        timeline: w.timeline,
        battery: w.battery,
        reportedBattery: w.reportedBattery,
      }
    }

    case 'UNPAIR': {
      w.bonded = false
      w.unpairedNotice = true
      // The phone forgets this device's last update outcome along with the
      // bond -- otherwise re-pairing resurrects a stale "Update successful".
      w.otaResult = 'NONE'
      w.linkBT = 'DISCONNECTED'
      w.auth = 'LOCKED'
      log(w, 'Unpaired', 'Disconnected from mobile device -- captures and settings kept')
      return w
    }

    case 'RESET_SIM':
      return { ...initialWorld(), speed: prev.speed }

    case 'DISMISS_PHONE_NOTIF': {
      const n = w.phoneNotifs.find((x) => x.key === e.key)
      if (!n) return w
      if (!n.dismissible) {
        log(w, 'Phone notification not dismissible', `${n.title} -- ongoing, clears when it finishes`)
        return w
      }
      w.phoneNotifs = w.phoneNotifs.filter((x) => x.key !== e.key)
      w.phoneNotifsDismissed = [...w.phoneNotifsDismissed, e.key]
      log(w, `Phone notification dismissed: ${n.title}`, 'The in-app alert stays until the problem is fixed')
      return w
    }

    case 'DISMISS_ALERT':
      // "You cannot swipe away a dead battery" is the spec's own line for why
      // CRITICAL/WARNING/PROGRESS are non-dismissible -- enforced here, not
      // just by the UI omitting the button, so no future call site can
      // dismiss one by mistake.
      if (!SEVERITY[e.severity].dismissible) {
        log(w, 'Dismiss ignored', `${e.severity} alerts clear on resolution, not by dismissal`)
        return w
      }
      if (w.dismissedAlerts.includes(e.id)) return w
      w.dismissedAlerts = [...w.dismissedAlerts, e.id]
      return w

    // p44/p42's "battery check": the same readout after boot and after don.
    case 'BATTERY_CHECK': {
      if (!isOn(w)) return w
      const pct = Math.round(w.battery.glasses)
      // p49: what the readout just said counts as the warning for that line.
      w.batteryWarned = { low: pct < 20, critical: pct < 10 }
      if (pct < 20) {
        say(w, 'DON', { earcon: 'battery_low', voice: pct < 10 ? 'va_battery_low' : 'va_battery_on_don', n: pct })
      } else {
        say(w, 'DON', { voice: 'va_battery_on_don', n: pct })
      }
      return w
    }

    case 'RESOLVE_LINK': {
      if (!w.bonded || !isOn(w)) {
        if (!w.bonded && isOn(w)) say(w, 'UNPAIRED', { earcon: 'unpaired', voice: 'va_unpaired' })
        return w
      }
      if (w.phone.bt && w.btError) {
        // Reachable, but the link won't come up -- stays disconnected, quietly.
        // The disconnect already had its earcon; a failed retry isn't news.
        log(w, "Couldn't connect", 'Bluetooth error, cause unknown')
      } else if (w.phone.bt) {
        w.linkBT = 'CONNECTED'
        say(w, 'CONNECTIVITY', { earcon: 'connected' })
        flash(w, 'CONNECTED')
        log(w, 'Connected')
      } else {
        w.linkBT = 'DISCONNECTED'
        // p42: boot that can't find the phone is the same event -- earcon only.
        say(w, 'CONNECTIVITY', { earcon: 'disconnected' })
        flash(w, 'DISCONNECTED')
        log(w, 'Cannot connect', "Phone's Bluetooth is off")
      }
      return w
    }

    default:
      return w
  }
}

// ---------------------------------------------------------------- tick

function tick(w: World, dtMs: number): World {
  w.nowMs = w.nowMs + dtMs
  const now = w.nowMs

  // Drain the scheduled queue before anything else, so follow-ups land in order.
  if (w.scheduled.length) {
    const due = w.scheduled.filter((s) => s.atMs <= now)
    if (due.length) {
      w.scheduled = w.scheduled.filter((s) => s.atMs > now)
      let out = w
      for (const s of due) out = step(out, s.event)
      out.nowMs = now
      w.timeline = out.timeline
      w.cues = out.cues
      Object.assign(w, out, { nowMs: now })
    }
  }

  if (w.flash && w.flash.untilMs <= now) w.flash = null

  // A stream can't outlive the link it rides on -- disconnect, power loss or
  // shutdown all end it here, in one place, instead of in every handler.
  if (w.capture.streaming && !isLinked(w)) {
    w.capture = { ...w.capture, streaming: false }
    // Powered-off glasses can't play the closing earcon.
    if (isOn(w)) say(w, 'PRIVACY', { earcon: 'video_stop' })
    log(w, 'Camera stream ended', isOn(w) ? 'Lost the connection to the phone' : 'Glasses turned off')
  }

  // -- boot ---------------------------------------------------------------
  if (w.power === 'BOOTING' && now - w.powerChangedAtMs >= TIMING.BOOT_MS) {
    const blocked = w.battery.glasses <= TIMING.BATTERY_CRITICAL || w.thermal === 'SHUTDOWN'
    if (blocked) {
      // p143 -- "Battery too low / device too hot to Boot": Blink Fast Red x3.
      // Back to Hibernate, not Off: the switch is still on (p8), so charging
      // or cooling down and then any wake trigger tries again (p42).
      w.power = 'HIBERNATE'
      w.powerChangedAtMs = now
      say(w, 'POWER', { earcon: 'boot_blocked' })
      flash(w, 'BOOT_BLOCKED')
      log(w, 'Boot blocked', 'Battery too low or device too hot')
    } else {
      w.power = w.worn ? 'ACTIVE' : 'STANDBY'
      w.powerChangedAtMs = now
      if (!w.worn) w.doffedSinceMs = now
      say(w, 'BOOT', { earcon: 'boot_complete' })
      flash(w, 'BOOT_COMPLETE')
      reportBattery(w, 'after boot')
      // p187: shutdown notices clear on the next boot that actually succeeds.
      w.offCause = null
      w.bootedAtMs = now
      w.bootReadoutHeard = isDonned(w)
      // p42: boot plays its own battery check (silent unless someone's wearing them).
      schedule(w, 400, { type: 'BATTERY_CHECK' })
      log(w, 'Boot complete')

      // Unbonded glasses advertise as soon as they finish booting -- that is
      // what "new glasses, switch them on, they appear on your phone" means.
      // Without this the very first thing a new owner saw was the app telling
      // them the glasses had stopped advertising "after five minutes of
      // waiting", eight seconds after switching them on.
      if (!w.bonded && w.advertisingUntilMs === null) {
        w.advertisingUntilMs = now + TIMING.ADVERTISING_MS
        log(w, 'Advertising', 'Unbonded device advertises on boot')
      }

      // The link resolves after the boot flash finishes, not on top of it.
      schedule(w, TIMING.FLASH_MS + 200, { type: 'RESOLVE_LINK' })
    }
  }

  // -- tentative doff -> standby -------------------------------------------
  if (w.power === 'TENTATIVE_DOFF' && w.tentativeDoffUntilMs && now >= w.tentativeDoffUntilMs) {
    w.power = 'STANDBY'
    w.powerChangedAtMs = now
    w.tentativeDoffUntilMs = null
    w.doffedSinceMs = now
    log(w, 'Standby', 'Doff confirmed after 5s grace')

    // Device settings' "Wear detection": once doff is confirmed (not the
    // momentary tentative window), stop any capture in progress -- unless
    // the wearer has turned that protection off.
    if (w.settings.wearDetectionEnabled) {
      // p9: a camera stream survives the 5s tentative doff but stops at a real one.
      if (w.capture.mic || w.capture.video || w.capture.streaming) {
        stopVideo(w, 'Doff confirmed', false)
        w.capture = { ...w.capture, mic: false, camera: false, video: false, saving: false, streaming: false }
        say(w, 'PRIVACY', { earcon: 'mic_close' })
        log(w, 'Capture stopped', 'Wear detection: doff confirmed')
      }
      // "Auto-resume": remember to pick media back up on don, same gate.
      // Without wearDetectionEnabled, media just keeps playing through a
      // doff -- there's no parent switch to have paused it in the first
      // place, which matches Figma's Auto-resume row greying out with it.
      if (w.mediaPlaying && w.settings.autoResumeMedia) {
        w.mediaPlaying = false
        w.mediaPausedByWearDetection = true
        log(w, 'Media paused', 'Wear detection: doff confirmed')
      }
    }
  }

  // p20-28 -- lock ten seconds after doff.
  if (!w.worn && w.doffedSinceMs !== null && now - w.doffedSinceMs >= w.settings.autoLockMs) {
    if (w.auth === 'UNLOCKED') {
      w.auth = 'LOCKED'
      log(w, 'Locked', '10s after doff')
    }
  }

  // -- standby -> hibernate -------------------------------------------------
  // p214: USB charging holds the timer off until it's unplugged; charging in
  // the case doesn't.
  const usbCharging = w.battery.charging && w.battery.chargeSource === 'USB'
  if (
    w.power === 'STANDBY' &&
    !usbCharging &&
    w.doffedSinceMs !== null &&
    now - w.doffedSinceMs >= TIMING.DOFF_TO_HIBERNATE_MS
  ) {
    hibernate(w, '60 minutes doffed')
  }

  // -- advertising window ----------------------------------------------------
  if (w.advertisingUntilMs !== null) {
    if (now >= w.advertisingUntilMs) {
      w.advertisingUntilMs = null
      say(w, 'PAIRING', { earcon: 'pairing_timeout' })
      log(w, 'Advertising stopped', 'Five-minute window closed. Tap the touchpad to restart.')
    } else if (now - w.lastAdvertChirpMs >= TIMING.ADVERTISING_REPEAT_MS) {
      w.lastAdvertChirpMs = now
      say(w, 'PAIRING', { earcon: 'pairing_advertising' })
    }
  }

  // -- FDR countdown ---------------------------------------------------------
  if (w.fdrCountdownUntilMs !== null && now >= w.fdrCountdownUntilMs) {
    w.fdrCountdownUntilMs = null
    return step({ ...w }, { type: 'FACTORY_RESET' })
  }

  // -- battery ---------------------------------------------------------------
  const minutes = dtMs / 60_000
  if (w.battery.charging) {
    const before = w.battery.glasses
    const after = Math.min(100, before + TIMING.CHARGE_RATE * minutes)
    w.battery = { ...w.battery, glasses: after }
    if (before < 100 && after >= 100) {
      say(w, 'CHARGING', { earcon: 'charge_full' })
      log(w, 'Fully charged')
    }
    // The case is the one source with a reserve of its own to spend --
    // USB/dongle (chargeSource 'USB') draws from the wall, not modelled as
    // depleting anything here. Case can run out mid-charge, same as any
    // battery; when it does, it stops charging rather than pretending to
    // keep going on nothing.
    if (w.battery.chargeSource === 'CASE') {
      const caseBefore = w.battery.case
      const caseAfter = Math.max(0, caseBefore - TIMING.CASE_DRAIN_RATE * minutes)
      w.battery = { ...w.battery, case: caseAfter }
      if (caseAfter <= 0 && caseBefore > 0) {
        w.battery = { ...w.battery, charging: false, chargeSource: null }
        log(w, 'Case depleted', 'Charging stopped -- recharge the case')
      }
    }
    // Charged back above a line re-arms its warning; plugging in rescues a
    // shutdown that was still only warning.
    w.batteryWarned = {
      low: after > TIMING.BATTERY_LOW ? false : w.batteryWarned.low,
      critical: after > TIMING.BATTERY_CRITICAL ? false : w.batteryWarned.critical,
    }
    if (w.batteryShutdownAtMs !== null) {
      w.batteryShutdownAtMs = null
      log(w, 'Shutdown cancelled', 'Charging')
    }
    // p184 -- while charging, report every 10%.
    if (Math.floor(after / 10) !== Math.floor(w.reportedBattery.glasses / 10)) {
      reportBattery(w, 'charging, every 10%')
    }
  } else if (w.power === 'ACTIVE' || w.power === 'TENTATIVE_DOFF' || w.power === 'STANDBY') {
    let rate = w.power === 'STANDBY' ? TIMING.DRAIN_STANDBY : TIMING.DRAIN_ACTIVE
    // Developer options' "Enable high resolution": its own sup copy is
    // "Drains glasses battery faster" -- the one dev option with somewhere
    // real to attach, so video capture drains harder while it's on.
    if (w.settings.highResolution && w.capture.video) rate *= 1.6
    const before = w.battery.glasses
    const after = Math.max(0, before - rate * minutes)
    w.battery = { ...w.battery, glasses: after }

    // p49's ladder. 20%: the earcon alone. 10%: earcon + how much is left.
    if (after <= TIMING.BATTERY_LOW && !w.batteryWarned.low) {
      w.batteryWarned = { ...w.batteryWarned, low: true }
      say(w, 'BATTERY_WARNING', { earcon: 'battery_low' })
      log(w, 'Battery low', `${Math.round(after)}%`)
    }
    if (after <= TIMING.BATTERY_CRITICAL && !w.batteryWarned.critical) {
      w.batteryWarned = { ...w.batteryWarned, critical: true }
      say(w, 'BATTERY_WARNING', { earcon: 'battery_low', voice: 'va_battery_low', n: Math.round(after) })
      log(w, 'Battery very low', `${Math.round(after)}%`)
    }
    // Critical: warn with the LED blinking red (resolveLed), then power down.
    // Doffed, only the earcons play (p46's Standby branch; POWER routing).
    if (after <= TIMING.BATTERY_SHUTDOWN && w.batteryShutdownAtMs === null) {
      w.batteryShutdownAtMs = now + 4_000
      say(w, 'POWER', { earcon: 'battery_low', voice: 'va_battery_shutdown' })
      stopCamera(w, 'Battery critical, shutting down (p46)')
      log(w, 'Battery critical', 'Powering down (p46)')
    }
    // p184 -- every 1%, but only while Home is open.
    if (w.session.homeOpen && Math.floor(after) !== Math.floor(w.reportedBattery.glasses)) {
      reportBattery(w, 'Home is open, every 1%')
    }
  }

  // p46: the power-down itself -- to Hibernate, since the switch is still on.
  if (w.batteryShutdownAtMs !== null && now >= w.batteryShutdownAtMs) {
    w.batteryShutdownAtMs = null
    if (isOn(w)) {
      say(w, 'POWER', { earcon: 'powering_down' })
      w.offCause = 'BATTERY'
      w.capture = { ...w.capture, mic: false, camera: false, video: false, saving: false, streaming: false }
      hibernate(w, 'Battery empty (p46)')
    }
  }

  // -- media transfer ---------------------------------------------------------
  if (w.media.some((m) => m.location === 'GLASSES')) {
    // A forced failure (rail-only, see mediaImportFailed) pauses transfer
    // completely without pretending to be one of the real named blockers --
    // Gallery's per-item banner reads blockedBy directly, and "blocked by
    // nothing in particular" would be a worse message than showing none.
    const blocker = w.mediaImportFailed ? null : transferBlocker(w)
    const wifiOk = blocker === null && !w.mediaImportFailed
    // Wi-Fi Direct moves a file in about 8 simulated seconds. Bluetooth fallback is
    // an order of magnitude slower -- the spec's words are "slow download speeds
    // over BT or failure" (p85-89), and that gap is the whole gallery experience.
    const canMove = !w.mediaImportFailed && w.bonded && w.linkBT === 'CONNECTED'
    const perMs = wifiOk ? 100 / 8_000 : 100 / 90_000
    let completed = false
    w.media = w.media.map((m) => {
      if (m.location === 'PHONE') return m
      if (!canMove) return { ...m, blockedBy: blocker }
      const pct = Math.min(100, m.transferPct + perMs * dtMs)
      if (pct >= 100) {
        completed = true
        return { ...m, location: 'PHONE' as const, transferPct: 100, blockedBy: null }
      }
      return { ...m, transferPct: pct, blockedBy: blocker }
    })
    if (completed) w.mediaImportJustCompleted = true
  }

  return w
}

// ---------------------------------------------------------------- phone notifications

/**
 * Reconcile what the phone shows with what world state says it should show.
 * New wanted notifications are posted (timestamped, logged); ones whose
 * condition resolved are cleared; a dismissal is forgotten once its condition
 * ends, so the same problem coming back posts again.
 */
function syncPhoneNotifs(w: World): World {
  const wanted = wantedPhoneNotifs(w)
  const wantedKeys = new Set(wanted.map((n) => n.key))
  const dismissed = w.phoneNotifsDismissed.filter((k) => wantedKeys.has(k))
  const current = new Map(w.phoneNotifs.map((n) => [n.key, n]))

  const posted = wanted.filter((n) => !current.has(n.key) && !dismissed.includes(n.key))
  const cleared = w.phoneNotifs.filter((n) => !wantedKeys.has(n.key))
  if (!posted.length && !cleared.length && dismissed.length === w.phoneNotifsDismissed.length) return w

  const out: World = { ...w, phoneNotifsDismissed: dismissed }
  out.phoneNotifs = [
    ...posted.map((n) => ({ ...n, atMs: w.nowMs })),
    ...w.phoneNotifs.filter((n) => wantedKeys.has(n.key)),
  ]
  for (const n of cleared) log(out, `Phone notification cleared: ${n.title}`, 'Resolved or replaced')
  for (const n of posted) log(out, `Phone notification: ${n.title}`, n.body || undefined)
  return out
}
