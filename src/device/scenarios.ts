/**
 * The workbench's scenario library: every case we built against the spec,
 * as something you can run in one click instead of remember.
 *
 * Two kinds:
 *   STORIES  -- a behaviour, told as a short sequence. Step 1 sets the scene
 *               and triggers it; later steps ("Next") are what a person would
 *               do next. Each step says what to watch for.
 *   ALERTS   -- every alert the prototype can show, one click each, grouped by
 *               where it appears (in-app card, phone notification).
 *
 * Nothing here is a special code path. A scenario only dispatches the same
 * events the Controls tab does, so after running one you can keep adjusting
 * it by hand. `advance()` fast-forwards simulated time for set-ups that
 * would otherwise mean waiting (the 5s grace, the 15s lock, a shutdown).
 *
 * Page references are to the Glasses Platform Spec (Jinju).
 */

import type { SimEvent, World } from '../sim/types'

type Dispatch = (e: SimEvent) => void
type GetWorld = () => World

export interface Step {
  /** What the step does, as a button label ("Tap the touchpad"). */
  do: string
  /** What should happen -- the thing to check. */
  watch: string
  run: (d: Dispatch, get: GetWorld) => void
}

export interface Story {
  id: string
  title: string
  /** Spec pages this proves. */
  source: string
  steps: Step[]
}

export interface AlertCase {
  id: string
  label: string
  /** The copy you should see, so you know you're looking at the right one. */
  expect: string
  run: (d: Dispatch, get: GetWorld) => void
}

// ---------------------------------------------------------------- set-up helpers

/** Fast-forward simulated time in small steps, so timers fire in order. */
export function advance(d: Dispatch, ms: number): void {
  for (let t = 0; t < ms; t += 500) d({ type: 'TICK', dtMs: 500 })
}

/** A clean start: paired, connected, worn, on Home, phone unlocked. */
function fresh(d: Dispatch): void {
  d({ type: 'RESET_SIM' })
  d({ type: 'JUMP_TO', path: '/glasses' })
  d({ type: 'SET_PHONE_UNLOCKED', on: true })
}

/** Off the face long enough to be past the 5s grace (Standby). */
function doffed(d: Dispatch): void {
  d({ type: 'SENSOR_DOFF' })
  advance(d, 6_000)
}

/** Glasses locked while worn: phone locked, a real doff, back on. */
function lockedAndWorn(d: Dispatch): void {
  d({ type: 'SET_PHONE_UNLOCKED', on: false })
  d({ type: 'SENSOR_DOFF' })
  advance(d, 16_000)
  d({ type: 'SENSOR_DON' })
  advance(d, 1_000)
}

function message(d: Dispatch): void {
  d({
    type: 'NOTIFICATION_RECEIVED',
    app: 'WHATSAPP',
    sender: 'Leyla',
    message: 'Running late, be there in 10',
    priority: 'HIGH',
  })
}

/** A photo waiting on the glasses. */
function capture(d: Dispatch): void {
  d({ type: 'HW_CAMERA_DOUBLE_PRESS' })
  advance(d, 1_000)
}

// ---------------------------------------------------------------- stories

export const STORIES: { title: string; items: Story[] }[] = [
  {
    title: 'Who speaks, when',
    items: [
      {
        id: 'msg-worn',
        title: 'A message while wearing them',
        source: 'UX_FLOW §4',
        steps: [
          {
            do: 'Send a message',
            watch: 'Earcon, then Gemini: "1 message, latest from Leyla." The message itself is not read.',
            run: (d) => {
              fresh(d)
              message(d)
            },
          },
          {
            do: 'Tap the touchpad',
            watch: 'Now Gemini reads it: "Leyla says: Running late…"',
            run: (d) => d({ type: 'HW_TOUCHPAD_TAP' }),
          },
        ],
      },
      {
        id: 'msg-table',
        title: 'A message with the glasses on the table',
        source: 'UX_FLOW §4, p100–102',
        steps: [
          {
            do: 'Take them off, send a message',
            watch: 'Glasses stay silent. The phone lock screen shows it. Notifications › Recent: "Not worn, phone only".',
            run: (d) => {
              fresh(d)
              doffed(d)
              d({ type: 'SET_PHONE_UNLOCKED', on: false })
              message(d)
            },
          },
        ],
      },
      {
        id: 'alert-doffed',
        title: 'A problem while they’re off your face',
        source: 'p184–187',
        steps: [
          {
            do: 'Take them off, make them warm',
            watch: 'No sound from the glasses. Phone lock screen: "Glasses getting warm".',
            run: (d) => {
              fresh(d)
              doffed(d)
              d({ type: 'SET_PHONE_UNLOCKED', on: false })
              d({ type: 'SET_THERMAL', level: 'EMERGENCY' })
            },
          },
          {
            do: 'Unlock the phone, overheat them',
            watch: 'A banner drops in: "Glasses turned off to cool" (after the ~4s warning).',
            run: (d) => {
              d({ type: 'SET_PHONE_UNLOCKED', on: true })
              d({ type: 'SET_THERMAL', level: 'SHUTDOWN' })
              advance(d, 4_500)
            },
          },
        ],
      },
      {
        id: 'alert-worn',
        title: 'The same problem while wearing them',
        source: 'p187 (DON = N/A)',
        steps: [
          {
            do: 'Make them warm',
            watch: 'The glasses say "getting warm", the app shows a card, and the phone posts nothing. One message, one place.',
            run: (d) => {
              fresh(d)
              d({ type: 'SET_THERMAL', level: 'EMERGENCY' })
            },
          },
        ],
      },
      {
        id: 'walk-away',
        title: 'Walking away from your phone',
        source: 'p59, p63',
        steps: [
          {
            do: 'Turn phone Bluetooth off',
            watch: 'One disconnect earcon. Nothing else.',
            run: (d) => {
              fresh(d)
              d({ type: 'PHONE_BT', on: false })
            },
          },
          {
            do: 'Tap the touchpad (ask Gemini)',
            watch: '"Phone disconnected. Make sure your phone is nearby and paired to Glasses in app."',
            run: (d) => d({ type: 'HW_TOUCHPAD_TAP' }),
          },
          {
            do: 'Come back (Bluetooth on)',
            watch: 'Connected earcon; Home is connected again.',
            run: (d) => {
              d({ type: 'PHONE_BT', on: true })
              advance(d, 2_000)
            },
          },
        ],
      },
      {
        id: 'locked-private',
        title: 'Locked glasses, private phone',
        source: 'p21, p22, p115',
        steps: [
          {
            do: 'Lock the glasses, send a message',
            watch: '"1 message, latest from Whatsapp." App name, not the person. Lock screen: "Contents hidden".',
            run: (d) => {
              fresh(d)
              d({ type: 'SET_LOCK_SCREEN_NOTIFS', value: 'PRIVATE' })
              lockedAndWorn(d)
              message(d)
            },
          },
          {
            do: 'Tap the touchpad',
            watch: 'Gemini: "Ok, but first you’ll have to unlock your phone."',
            run: (d) => d({ type: 'HW_TOUCHPAD_TAP' }),
          },
          {
            do: 'Unlock the phone',
            watch: 'Glasses unlock, Gemini reads the message, and the phone shows "Unlocked your glasses".',
            run: (d) => d({ type: 'SET_PHONE_UNLOCKED', on: true }),
          },
        ],
      },
    ],
  },
  {
    title: 'Connection',
    items: [
      {
        id: 'weak-link',
        title: 'Weak connection during a call',
        source: 'p65–77, p224',
        steps: [
          {
            do: 'Start a stream, turn Wi-Fi off',
            watch: 'Home tints warm: "Connection limited · Turn on your phone’s Wi-Fi…". Tapping the card fixes it.',
            run: (d) => {
              fresh(d)
              d({ type: 'SET_STREAM', on: true })
              d({ type: 'PHONE_WIFI', on: false })
            },
          },
          {
            do: 'End the stream',
            watch: 'The card and tint disappear. Nothing depends on the link, so it’s nobody’s problem.',
            run: (d) => d({ type: 'SET_STREAM', on: false }),
          },
        ],
      },
      {
        id: 'bt-error',
        title: 'Bluetooth error, then Connect',
        source: 'p71, p225',
        steps: [
          {
            do: 'Break Bluetooth',
            watch: 'Greyed glasses, a Connect button, "Reachable but can’t connect".',
            run: (d) => {
              fresh(d)
              d({ type: 'SET_BT_ERROR', on: true })
            },
          },
          {
            do: 'Fix it and tap Connect',
            watch: '"Connecting" for a moment, then connected.',
            run: (d) => {
              d({ type: 'SET_BT_ERROR', on: false })
              d({ type: 'CONNECT_REQUEST' })
            },
          },
        ],
      },
      {
        id: 'hibernate',
        title: 'Glasses asleep (Hibernate)',
        source: 'p8, p10, p229',
        steps: [
          {
            do: 'Put them to sleep',
            watch: 'Home: "Glasses far away". LEDs dark.',
            run: (d) => {
              fresh(d)
              doffed(d)
              d({ type: 'FORCE_HIBERNATE' })
            },
          },
          {
            do: 'Put them on',
            watch: 'Nothing. Putting them on no longer wakes them.',
            run: (d) => d({ type: 'SENSOR_DON' }),
          },
          {
            do: 'Press the camera button',
            watch: 'They boot: "Connecting…", then connected. No photo is taken.',
            run: (d) => d({ type: 'HW_CAMERA_DOUBLE_PRESS' }),
          },
        ],
      },
    ],
  },
  {
    title: 'Putting them on',
    items: [
      {
        id: 'don-low',
        title: 'Put on at 15% battery',
        source: 'p44',
        steps: [
          {
            do: 'Put them on',
            watch: 'Don earcon, low-battery earcon, then "Battery 15 percent."',
            run: (d) => {
              fresh(d)
              d({ type: 'SET_BATTERY', glasses: 15 })
              doffed(d)
              d({ type: 'SENSOR_DON' })
            },
          },
        ],
      },
      {
        id: 'don-grace',
        title: 'A quick adjustment',
        source: 'p9, p44',
        steps: [
          {
            do: 'Off and back on within 5s',
            watch: 'Silence. The session never ended.',
            run: (d) => {
              fresh(d)
              d({ type: 'SENSOR_DOFF' })
              advance(d, 2_000)
              d({ type: 'SENSOR_DON' })
            },
          },
        ],
      },
    ],
  },
  {
    title: 'Camera',
    items: [
      {
        id: 'thwart',
        title: 'Covering the front light while recording',
        source: 'p89',
        steps: [
          {
            do: 'Start recording',
            watch: 'Green inside the lens, white on the front: people nearby can see it.',
            run: (d) => {
              fresh(d)
              d({ type: 'SET_VIDEO', on: true })
            },
          },
          {
            do: 'Cover the front LED',
            watch: 'Recording stops. "Can’t capture when the front LED is covered." The clip is in Gallery.',
            run: (d) => d({ type: 'SET_LED_COVERED', on: true }),
          },
        ],
      },
      {
        id: 'photo-doffed',
        title: 'Camera button with glasses off',
        source: 'p9',
        steps: [
          {
            do: 'Take them off, press the camera',
            watch: 'No photo. Timeline: "Photo blocked · Not worn".',
            run: (d) => {
              fresh(d)
              doffed(d)
              d({ type: 'HW_CAMERA_DOUBLE_PRESS' })
            },
          },
        ],
      },
    ],
  },
  {
    title: 'Power & heat',
    items: [
      {
        id: 'overheat',
        title: 'Overheating',
        source: 'p52–54',
        steps: [
          {
            do: 'Record, then get warm',
            watch: '"Getting warm…". Recording stops and is saved.',
            run: (d) => {
              fresh(d)
              d({ type: 'SET_VIDEO', on: true })
              d({ type: 'SET_THERMAL', level: 'EMERGENCY' })
            },
          },
          {
            do: 'Press the camera',
            watch: '"This feature isn’t available. Some features are limited while your glasses cool down."',
            run: (d) => d({ type: 'HW_CAMERA_DOUBLE_PRESS' }),
          },
          {
            do: 'Get too hot',
            watch: 'Warning with the red LED blinking (inside), then power-down to Hibernate.',
            run: (d) => d({ type: 'SET_THERMAL', level: 'SHUTDOWN' }),
          },
        ],
      },
      {
        id: 'battery-out',
        title: 'Battery runs out',
        source: 'p46, p49',
        steps: [
          {
            do: 'Drain to critical',
            watch: '"Low battery, powering down." Red blink (inside), then Hibernate and "Glasses off due to empty battery".',
            run: (d) => {
              fresh(d)
              d({ type: 'SET_BATTERY', glasses: 2 })
            },
          },
        ],
      },
    ],
  },
]

// ---------------------------------------------------------------- alert catalog

/** In-app cards on Home. Glasses worn, phone unlocked. */
const APP_ALERTS: AlertCase[] = [
  { id: 'a-warm', label: 'Too warm', expect: 'Your glasses are too warm', run: (d) => { fresh(d); d({ type: 'SET_THERMAL', level: 'EMERGENCY' }) } },
  { id: 'a-thermal-off', label: 'Turned off (heat)', expect: 'Your glasses turned off', run: (d) => { fresh(d); d({ type: 'SET_THERMAL', level: 'SHUTDOWN' }); advance(d, 4_500) } },
  { id: 'a-batt-low', label: 'Battery low', expect: 'Battery low · 18% left', run: (d) => { fresh(d); d({ type: 'SET_BATTERY', glasses: 18 }) } },
  { id: 'a-batt-crit', label: 'Battery critically low', expect: 'Battery critically low', run: (d) => { fresh(d); d({ type: 'SET_BATTERY', glasses: 9 }) } },
  { id: 'a-batt-off', label: 'Off, empty battery', expect: 'Glasses off due to empty battery', run: (d) => { fresh(d); d({ type: 'SET_BATTERY', glasses: 2 }); advance(d, 5_000) } },
  { id: 'a-led', label: 'Front light covered', expect: 'Can’t capture while the front light is covered', run: (d) => { fresh(d); d({ type: 'SET_LED_COVERED', on: true }) } },
  { id: 'a-bt-off', label: 'Bluetooth off', expect: 'Glasses disconnected', run: (d) => { fresh(d); d({ type: 'PHONE_BT', on: false }) } },
  { id: 'a-bt-err', label: 'Trouble connecting', expect: 'Having trouble connecting', run: (d) => { fresh(d); d({ type: 'SET_BT_ERROR', on: true }) } },
  { id: 'a-lim-wifi', label: 'Connection limited · Wi-Fi off', expect: 'Turn on your phone’s Wi-Fi…', run: (d) => { fresh(d); d({ type: 'SET_STREAM', on: true }); d({ type: 'PHONE_WIFI', on: false }) } },
  { id: 'a-lim-busy', label: 'Connection limited · Wi-Fi Direct busy', expect: 'stop hotspot or casting…', run: (d) => { fresh(d); d({ type: 'SET_STREAM', on: true }); d({ type: 'SET_WIFI_DIRECT', level: 'BUSY' }) } },
  { id: 'a-lim-bt', label: 'Connection limited · weak Bluetooth', expect: 'Move phone closer…', run: (d) => { fresh(d); d({ type: 'SET_STREAM', on: true }); d({ type: 'SET_BT_WEAK', on: true }) } },
  { id: 'a-ota-req', label: 'Update required', expect: 'Glasses update required', run: (d) => { fresh(d); d({ type: 'SET_OTA', level: 'AVAILABLE' }) } },
  { id: 'a-ota-dl', label: 'Update downloading', expect: 'Downloading update (spinner)', run: (d) => { fresh(d); d({ type: 'SET_OTA', level: 'DOWNLOADING' }) } },
  { id: 'a-ota-fail', label: 'Update failed', expect: 'Update failed', run: (d) => { fresh(d); d({ type: 'SET_OTA_RESULT', result: 'FAILED' }) } },
  { id: 'a-ota-ok', label: 'Update successful', expect: 'Update successful', run: (d) => { fresh(d); d({ type: 'SET_OTA_RESULT', result: 'SUCCEEDED' }) } },
  { id: 'a-info', label: 'Info (Gemini Live)', expect: 'Gemini Live is now available', run: (d) => { fresh(d); d({ type: 'SET_GEMINI_ANNOUNCED', on: true }) } },
  { id: 'a-media', label: 'New captures', expect: '1 new capture · Turn on Wi-Fi to import faster', run: (d) => { fresh(d); d({ type: 'PHONE_WIFI', on: false }); capture(d) } },
  { id: 'a-import-paused', label: 'Import paused', expect: 'Import paused (under the battery card it needs)', run: (d) => { fresh(d); d({ type: 'PHONE_WIFI', on: false }); capture(d); d({ type: 'SET_BATTERY', glasses: 9 }) } },
  { id: 'a-import-fail', label: 'Import failed', expect: 'Import failed · Try again', run: (d) => { fresh(d); d({ type: 'PHONE_WIFI', on: false }); capture(d); d({ type: 'SET_IMPORT_FAILED', on: true }) } },
  { id: 'a-import-ok', label: 'Import complete', expect: 'Import complete', run: (d) => { fresh(d); capture(d); advance(d, 9_000) } },
]

/** Phone notifications. They only post while the glasses are off the face
 *  (p184/186/187), so each of these starts doffed with the phone locked --
 *  they show on the lock screen. "Unlocked" is the one exception (p22). */
function doffedLocked(d: Dispatch): void {
  fresh(d)
  doffed(d)
  d({ type: 'SET_PHONE_UNLOCKED', on: false })
}

const PHONE_ALERTS: AlertCase[] = [
  { id: 'p-batt-low', label: 'Battery very low', expect: 'Glasses battery very low', run: (d) => { doffedLocked(d); d({ type: 'SET_BATTERY', glasses: 9 }) } },
  { id: 'p-batt-off', label: 'Off, empty battery', expect: 'Glasses off due to empty battery', run: (d) => { doffedLocked(d); d({ type: 'SET_BATTERY', glasses: 2 }); advance(d, 5_000) } },
  { id: 'p-warm', label: 'Getting warm', expect: 'Glasses getting warm', run: (d) => { doffedLocked(d); d({ type: 'SET_THERMAL', level: 'EMERGENCY' }) } },
  { id: 'p-cool', label: 'Turned off to cool', expect: 'Glasses turned off to cool', run: (d) => { doffedLocked(d); d({ type: 'SET_THERMAL', level: 'SHUTDOWN' }); advance(d, 4_500) } },
  { id: 'p-ota-avail', label: 'Update available', expect: 'Glasses update available (silent)', run: (d) => { doffedLocked(d); d({ type: 'SET_OTA', level: 'AVAILABLE' }) } },
  { id: 'p-ota-dl', label: 'Downloading update', expect: 'Downloading update (can’t be dismissed)', run: (d) => { doffedLocked(d); d({ type: 'SET_OTA', level: 'DOWNLOADING' }) } },
  { id: 'p-ota-ok', label: 'Update successful', expect: 'Update successful', run: (d) => { doffedLocked(d); d({ type: 'SET_OTA_RESULT', result: 'SUCCEEDED' }) } },
  { id: 'p-ota-fail', label: 'Update failed', expect: 'Glasses failed to download the update', run: (d) => { doffedLocked(d); d({ type: 'SET_OTA_RESULT', result: 'FAILED' }) } },
  { id: 'p-unpaired', label: 'Unpaired', expect: 'Unpaired from your glasses', run: (d) => { doffedLocked(d); d({ type: 'UNPAIR' }) } },
  {
    id: 'p-unlocked',
    label: 'Unlocked (while worn)',
    expect: 'Unlocked your glasses (banner, gone after 1 min)',
    run: (d) => {
      fresh(d)
      lockedAndWorn(d)
      d({ type: 'SET_PHONE_UNLOCKED', on: true })
    },
  },
]

export const ALERTS: { title: string; hint: string; items: AlertCase[] }[] = [
  { title: 'In-app alerts', hint: 'Cards on Home. Glasses worn.', items: APP_ALERTS },
  { title: 'Phone notifications', hint: 'Lock screen. Glasses off the face.', items: PHONE_ALERTS },
]
