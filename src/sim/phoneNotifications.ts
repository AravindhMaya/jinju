/**
 * Which notifications the companion app should have posted to the phone,
 * derived from world state -- the same "derive, don't remember" shape as
 * deriveAlerts() and resolveLed(). The reducer reconciles the phone's actual
 * list against this on every change (syncPhoneNotifs), which is what gives
 * the spec's lifecycle for free: a notification appears when its condition
 * starts, clears itself when the condition resolves, and a newer state in the
 * same group replaces the older one.
 *
 * WHEN: only while the glasses are off the face. Every "Home Notification"
 * column in the spec's copy tables (p184, p186, p187) is split DON / DOFF, and
 * every DON cell is N/A. Worn, the glasses already said it (sim/routing.ts)
 * and the in-app card holds the detail; a phone notification on top would be
 * the same message twice, on two devices. The availability matrix (p178) once
 * disagrees for battery <=10%; the copy tables are the more specific source
 * and agree with each other, so they win. Putting the glasses on clears them.
 *
 * HOW LOUD -- OURS: the spec mostly says what posts, not whether it
 * interrupts (on Android that is the notification channel's importance, left
 * to defaults). We reuse the in-app severity taxonomy (data/alerts.ts):
 * CRITICAL -- the wearer can't use the device until they act -- gets a
 * heads-up banner; everything else posts silently to the lock screen and
 * shade. Where the spec does say "alerting" (Unlocked, p22/p115), it wins. Grounded in the
 * spec's own principle that proactive alerting should be subtle (p59).
 *
 * Copy is the spec's own (p184-187) unless marked OURS. The deck's example
 * device name ("Romy's Glasses") is replaced with "your glasses".
 *
 * Page references are to the Glasses Platform Spec (Jinju).
 */

import type { AlertSeverity } from '../data/alerts'
import { isDonned } from './routing'
import { TIMING } from './types'
import type { PhoneNotif, World } from './types'

export type WantedNotif = Omit<PhoneNotif, 'atMs'>

const on = (w: World) => w.power === 'ACTIVE' || w.power === 'TENTATIVE_DOFF' || w.power === 'STANDBY'

function make(
  group: PhoneNotif['group'],
  severity: AlertSeverity,
  title: string,
  body: string,
  dismissible = true,
  alerting = severity === 'CRITICAL',
): WantedNotif {
  return { key: `${group}:${title}`, group, severity, alerting, title, body, dismissible }
}

export function wantedPhoneNotifs(w: World): WantedNotif[] {
  const out: WantedNotif[] = []

  // Unlocked -- p22, p115, copy p184. The one notification that posts while
  // worn: unlocking needs the glasses Active *and* the phone unlocked (p22), so
  // "worn" is the only state it can ever happen in. p184's table files it under
  // DOFF-only like its neighbours; p22 and p115 both draw it appearing at the
  // unlock itself, and a table cell that can never occur loses to two flows.
  // It also isn't the glasses' message repeated -- the glasses say nothing on
  // unlock. It tells whoever holds the phone that the glasses just got full
  // access, which is the threat p25 exists for. Temporal (gone after a
  // minute), independent, dismissible, and "Alerting" per p22/p115. The deck's
  // Disconnect CTA isn't drawn; tapping opens the app, where Disconnect lives.
  if (
    w.unlockedNoticeUntilMs !== null &&
    w.nowMs < w.unlockedNoticeUntilMs &&
    w.auth === 'UNLOCKED' &&
    w.bonded &&
    w.linkBT === 'CONNECTED'
  ) {
    out.push(
      make(
        'unlock',
        'INFO',
        'Unlocked your glasses',
        'You can use all the features on your glasses. Unlocking your phone also unlocks your glasses.',
        true,
        true,
      ),
    )
  }

  // p184/p186/p187: DON = N/A. Worn means the phone stays quiet.
  if (isDonned(w)) return out

  // Pairing -- p184: "Unpaired from Romy's Glasses / Repair". The deck's CTA is
  // a button; here the whole notification opens the app, which lands on Pair.
  if (w.unpairedNotice && w.session.signedIn) {
    out.push(make('pairing', 'CRITICAL', 'Unpaired from your glasses', 'Tap to pair them again.'))
  }

  // Nothing below is knowable without a bond -- the phone learns these from the glasses.
  if (!w.bonded) return out

  // Battery -- p187. Shutdown replaces the low warning ("Prev low battery
  // warnings clear") because both live in one group and only one is wanted.
  if (w.offCause === 'BATTERY') {
    out.push(make('battery', 'CRITICAL', 'Glasses off due to empty battery', 'Please charge your glasses to reconnect.'))
  } else if (on(w) && w.battery.glasses <= TIMING.BATTERY_CRITICAL && !w.battery.charging) {
    // p187: <=10% only; the 20% warning never reaches the phone.
    out.push(make('battery', 'CRITICAL', 'Glasses battery very low', 'Some features may be limited until charged.'))
  }

  // Thermal -- p187, p56. Same replace-within-group rule.
  if (w.offCause === 'THERMAL') {
    out.push(
      make(
        'thermal',
        'CRITICAL',
        'Glasses turned off to cool',
        'Your glasses got too hot and turned off. You can turn them back on once they have cooled down.',
      ),
    )
  } else if (on(w) && w.thermal !== 'NONE') {
    // Includes SHUTDOWN's few seconds of warning before power-down (p54) --
    // "getting warm" stays up until "turned off to cool" replaces it.
    out.push(make('thermal', 'CRITICAL', 'Glasses getting warm', 'Some features may be limited until glasses cool down.'))
  }

  // OTA -- p186. Progress is ongoing, so it can't be swiped away. The deck's
  // availability matrix (p181) says progress gets no phone notification while
  // its copy table (p186) gives it one; this follows the copy table, which is
  // the more specific of the two.
  if (w.ota === 'DOWNLOADING' || w.ota === 'INSTALLING') {
    out.push(
      make(
        'ota',
        'PROGRESS',
        w.ota === 'DOWNLOADING' ? 'Downloading update' : 'Installing update',
        'Keep glasses plugged in and near phone.',
        false,
      ),
    )
  } else if (w.otaResult === 'SUCCEEDED') {
    // "Replace all OTA related notifications."
    out.push(make('ota', 'SUCCESS', 'Update successful', ''))
  } else if (w.otaResult === 'FAILED') {
    out.push(make('ota', 'FAILURE', 'Glasses failed to download the update', 'Tap for more information.'))
  } else if (w.ota === 'AVAILABLE') {
    out.push(make('ota', 'WARNING', 'Glasses update available', 'Tap to download.'))
  }

  return out
}
