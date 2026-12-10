/**
 * "Your Glasses" -- the root.
 *
 * This screen is the whole app for most sessions, so it is built to be read in
 * two seconds and then closed. Three bands, in order of how often they matter:
 *
 *   1. WHAT STATE IS MY DEVICE IN   hero + brand + one status line
 *   2. IS ANYTHING WRONG            alerts, or nothing at all
 *   3. WHERE IS EVERYTHING ELSE     nine rows
 *
 * Alerts sit above the rows rather than behind a row of their own, because an
 * alert nobody taps into is an alert nobody sees. When nothing is wrong the
 * band collapses to zero height and the screen is just a device and a menu --
 * which is what most days look like.
 *
 * The hero refuses to show a photograph of working glasses when the glasses are
 * not working. Paired-but-not-here greys the photo out; the dashed outline is
 * kept for having no glasses at all (p224) -- your glasses, absent, reads
 * differently from no glasses.
 */

import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { SEVERITY } from '../../data/alerts'
import type { UiAlert } from '../../data/alerts'
import type { Platform } from '../platform'
import { useSim } from '../../sim/store'
import { TIMING } from '../../sim/types'
import type { World } from '../../sim/types'
import {
  IconAccessibility,
  IconApps,
  IconBattery,
  IconBatteryAlert,
  IconBatteryUnknown,
  IconBell,
  IconBellOff,
  IconBluetooth,
  IconCamera,
  IconCharging,
  IconClose,
  IconControls,
  IconGemini,
  IconGlasses,
  IconInfo,
  IconSystem,
  SeverityBadge,
  Spinner,
} from '../ui/icons'
import { thumbStyle } from '../ui/thumb'
import { HeroGlasses, isLive, NotLiveDetail } from '../ui/ConnectionState'
import { Toast } from '../ui/Toast'
import { useToast } from '../ui/useToast'

/**
 * The companion app's connection states, as the spec's state map draws them
 * (p224-225). Checked in order; the first match wins.
 */
export type Conn =
  /** Booting -- the link hasn't resolved yet. */
  | 'CONNECTING'
  /** Phone Bluetooth off (p224 "Bluetooth / Wi-Fi toggled off"). */
  | 'BT_OFF'
  /** Glasses off or asleep. The phone can't tell that from out of range (p225). */
  | 'NOT_REACHABLE'
  /** Installing an update: the glasses are busy and unreachable (p224 "Updating..."). */
  | 'UPDATING'
  /** An attempt is in flight; the button reads "Connecting" and cancels (p225). */
  | 'RECONNECTING'
  /** Awake, phone Bluetooth on, no link, nothing trying -- "Reachable but can't connect" + Connect (p225). */
  | 'CAN_CONNECT'
  /** Linked, but "Connection limited" is showing -- the screen tints (p224). */
  | 'DEGRADED'
  | 'CONNECTED'

export function connection(w: World, platform: Platform = 'android'): Conn {
  if (w.power === 'BOOTING') return 'CONNECTING'
  if (!w.phone.bt) return 'BT_OFF'
  if (w.power === 'OFF' || w.power === 'HIBERNATE') return 'NOT_REACHABLE'
  if (w.ota === 'INSTALLING') return 'UPDATING'
  if (w.linkBT === 'DISCONNECTED') {
    return w.scheduled.some((s) => s.event.type === 'RESOLVE_LINK') ? 'RECONNECTING' : 'CAN_CONNECT'
  }
  if (connectionLimited(w, platform)) return 'DEGRADED'
  return 'CONNECTED'
}

/**
 * "Connection limited" -- the degraded-connectivity alert (p65-77, copy p185).
 *
 * Gate 1 of alert governance is the whole point: a weak link is only shown
 * while an experience that depends on it is running (p68: "when there is an
 * active experience that uses an impacted service"). A degraded link with
 * nothing running is nobody's problem, and alerting anyway teaches people to
 * swipe past the card.
 *
 * Wi-Fi Direct carries the high-bandwidth work (p196): a camera stream and the
 * glasses' own internet access for an update download. Photo/video transfer
 * also rides it, but p68 excludes it -- the Gallery already names that blocker
 * ("Turn on Wi-Fi to import faster"), so a second card would say it twice.
 * A weak Bluetooth link hurts anything live, audio included (p76).
 *
 * One card, most actionable cause first -- gate 4: name the cause and link to
 * the fix when it's known (Wi-Fi off), give the honest fallback when it isn't.
 * Not dismissible: it clears itself when the link recovers (p68, p77). p185
 * marks the Wi-Fi-off variant dismissible, alone among the three; the
 * taxonomy's WARNING rule decides it.
 *
 * iOS (p82): Wi-Fi Aware doesn't depend on the Wi-Fi toggle, so there is no
 * Wi-Fi-off case; and hotspot/casting don't interfere with it, so that advice
 * is dropped (OURS: "restart your glasses" is the fallback that remains).
 */
function connectionLimited(w: World, platform: Platform): UiAlert | null {
  if (!w.bonded || w.linkBT !== 'CONNECTED') return null
  const onWifiDirect = w.capture.streaming || w.ota === 'DOWNLOADING'
  const anythingLive = onWifiDirect || w.mediaPlaying || w.capture.video
  const card = (body: string, action?: string): UiAlert => ({
    id: 'connection',
    severity: 'WARNING',
    title: 'Connection limited',
    body,
    ...(action ? { action } : {}),
  })

  if (onWifiDirect && platform === 'android' && !w.phone.wifi) {
    return card("Turn on your phone's Wi-Fi for the best connection", 'Turn on Wi-Fi')
  }
  if (onWifiDirect && w.linkWifi !== 'AVAILABLE') {
    return card(
      platform === 'ios'
        ? "If the connection doesn't improve, restart your glasses"
        : "If the connection doesn't improve, stop hotspot or casting, or restart glasses",
    )
  }
  if (anythingLive && w.btWeak) {
    return card('Move phone closer or disconnect other devices')
  }
  return null
}

/** Ordered by the taxonomy's own rank, so severity decides position. */
export function deriveAlerts(w: World, platform: Platform = 'android'): UiAlert[] {
  const out: UiAlert[] = []

  if (w.thermal === 'SHUTDOWN' || w.thermal === 'EMERGENCY') {
    // "Turned off" only once they are: SHUTDOWN warns for a few seconds while
    // still on before powering down (p54).
    const off = w.thermal === 'SHUTDOWN' && (w.power === 'OFF' || w.power === 'HIBERNATE')
    out.push({
      id: 'thermal',
      severity: 'CRITICAL',
      title: off ? 'Your glasses turned off' : 'Your glasses are too warm',
      body:
        off
          ? 'They got too hot and shut down to protect the battery. Let them cool, then turn them back on.'
          : 'Some features are paused until they cool down.',
    })
  }

  // Critical replaces Low, and shut down replaces both. The user should see the
  // present, never the history. Off-for-battery lasts until the next boot,
  // charged or not (p187: "clears on next boot"), so it's checked first.
  if (w.offCause === 'BATTERY') {
    out.push({
      id: 'battery',
      severity: 'CRITICAL',
      title: 'Glasses off due to empty battery',
      body: 'Please charge your glasses to reconnect.',
    })
  } else if (w.battery.glasses <= TIMING.BATTERY_CRITICAL && !w.battery.charging) {
    out.push({
      id: 'battery',
      severity: 'CRITICAL',
      title: 'Battery critically low',
      body: `${Math.round(w.battery.glasses)}% left. Put your glasses in the case to charge.`,
    })
  } else if (w.battery.glasses <= TIMING.BATTERY_LOW && !w.battery.charging) {
    out.push({
      id: 'battery',
      severity: 'WARNING',
      title: 'Battery low',
      body: `${Math.round(w.battery.glasses)}% left.`,
    })
  }

  // Capture is disabled outright, so the user cannot do the thing they bought
  // the device for: critical by the taxonomy's own test.
  if (w.capture.ledCovered) {
    out.push({
      id: 'led',
      severity: 'CRITICAL',
      title: "Can't capture while the front light is covered",
      body:
        'The light that tells people nearby you are recording is blocked, so the camera is off. Check for a fingertip or a case flap.',
    })
  }

  if (!w.phone.bt) {
    out.push({
      id: 'bt',
      severity: 'CRITICAL',
      title: 'Glasses disconnected',
      body: "Check that your phone's Bluetooth is turned on",
      action: 'Turn on Bluetooth',
    })
  } else if (connection(w, platform) === 'CAN_CONNECT') {
    // Only once nothing is trying any more -- not while booting, and not
    // during a reconnect attempt, where it used to flash up for a second.
    out.push({
      id: 'link',
      severity: 'WARNING',
      title: 'Having trouble connecting',
      body: 'If this keeps happening, disconnect and reconnect your glasses to your phone.',
    })
  }

  const limited = connectionLimited(w, platform)
  if (limited) out.push(limited)

  if (w.ota === 'INSTALLING' || w.ota === 'DOWNLOADING') {
    out.push({
      id: 'ota',
      severity: 'PROGRESS',
      title: w.ota === 'INSTALLING' ? 'Glasses update installing' : 'Downloading update',
      body: 'Keep your glasses in the case',
    })
  } else if (w.ota === 'AVAILABLE') {
    out.push({
      id: 'ota',
      severity: 'WARNING',
      title: 'Glasses update required',
      body: 'Put your glasses in the case and keep it charging. They need to be above 50%.',
    })
  }

  // GAP: FAILURE/SUCCESS/INFO test paths -- Figma's own copy (Alert Example,
  // nodes 7:129385/386/384), driven by otaResult/geminiLiveAnnounced rather
  // than an ungrounded "fire severity X" demo event. See sim/types.ts.
  if (w.otaResult === 'FAILED') {
    out.push({ id: 'ota-result', severity: 'FAILURE', title: 'Update failed', body: 'Disconnected' })
  } else if (w.otaResult === 'SUCCEEDED') {
    out.push({ id: 'ota-result', severity: 'SUCCESS', title: 'Update successful' })
  }

  if (w.geminiLiveAnnounced) {
    out.push({ id: 'gemini-info', severity: 'INFO', title: 'Gemini Live is now available' })
  }

  // Photo Captures (Figma section, nodes 3:70044-3:70051): a real transfer
  // state machine, not a single "waiting" card. Forced failure and a
  // just-completed confirmation both outrank the generic "tap to import"
  // prompt; a battery-blocked transfer gets Figma's own distinct copy,
  // not the generic one.
  const waiting = w.media.filter((m) => m.location === 'GLASSES')
  if (w.mediaImportFailed) {
    out.push({
      id: 'import-failed',
      severity: 'FAILURE',
      title: 'Import failed',
      body: 'Something went wrong during import. Tap to try again.',
      action: 'Try again',
    })
  } else if (w.mediaImportJustCompleted) {
    out.push({ id: 'import-complete', severity: 'SUCCESS', title: 'Import complete' })
  } else if (waiting.length > 0) {
    const batteryBlocked = waiting.some((m) => m.blockedBy === 'Battery critically low')
    if (batteryBlocked) {
      out.push({
        id: 'media',
        severity: 'WARNING',
        title: 'Import paused',
        body: 'Charge your glasses to resume importing remaining captures.',
      })
    } else {
      out.push({
        id: 'media',
        severity: 'MEDIA',
        title: `${waiting.length} new ${waiting.length === 1 ? 'capture' : 'captures'}`,
        body: w.phone.wifi ? 'Tap to import' : 'Turn on Wi-Fi to import faster',
        count: waiting.length,
        // Figma's card leads with one circular photo, not a stack -- see
        // the .thumbs render below.
        thumbs: waiting.slice(0, 1).map((m) => m.id),
      })
    }
  }

  return out
    .filter((a) => !w.dismissedAlerts.includes(a.id))
    .sort((a, b) => SEVERITY[a.severity].rank - SEVERITY[b.severity].rank)
}

function Status({ w }: { w: World }) {
  const conn = connection(w)
  if (!isLive(conn)) return <NotLiveDetail conn={conn} />

  // Figma has no "Unknown" analog for connection tone, so that stays its own
  // early return above. Battery's Unknown is a plain continuation of this
  // row instead -- it's still "Connected", just without a reading yet.
  const known = w.reportedBattery.known
  const pct = Math.round(w.reportedBattery.glasses)
  // battery_alert only -- confirmed against Figma's Alert variant (node
  // 3:69963) directly: the icon tints red, the row and the % text do not.
  // There is no separate "warning" tier icon in that set to justify one.
  const critical = known && pct <= TIMING.BATTERY_CRITICAL && !w.battery.charging

  return (
    <div className="status">
      <IconBluetooth size={14} />
      Connected
      <span className="sep">&middot;</span>
      {!known ? (
        <IconBatteryUnknown size={14} />
      ) : w.battery.charging ? (
        <IconCharging size={14} />
      ) : critical ? (
        <IconBatteryAlert size={14} className="batt-alert" />
      ) : (
        <IconBattery size={14} pct={pct} />
      )}
      {known && `${pct}%`}
      {/* The case reading is only meaningful while charging -- otherwise it is a
          number about a thing in a drawer. */}
      {known && w.battery.charging && (
        <>
          <span className="sep">&middot;</span>
          Case
          <IconBattery size={14} pct={Math.round(w.reportedBattery.case)} />
          {Math.round(w.reportedBattery.case)}%
        </>
      )}
    </div>
  )
}

const ROWS = [
  { to: '/apps', label: 'Apps', Icon: IconApps },
  { to: '/notifications', label: 'Notifications', Icon: IconBell },
  { to: '/gemini', label: 'Gemini', Icon: IconGemini },
  { to: '/device', label: 'Device settings', Icon: IconGlasses },
  { to: '/camera', label: 'Camera', Icon: IconCamera },
  { to: '/controls', label: 'Controls', Icon: IconControls },
  { to: '/accessibility', label: 'Accessibility', Icon: IconAccessibility },
  { to: '/system', label: 'System', sup: 'Version info, updates, reset', Icon: IconSystem },
  {
    to: '/tips',
    label: 'Tips & Support',
    sup: 'Learn how to use glasses. Provide feedback',
    Icon: IconInfo,
  },
] as const

export function Glasses() {
  const w = useSim((s) => s.world)
  const dispatch = useSim((s) => s.dispatch)
  const nav = useNavigate()

  // p184: battery is reported every 1% *while this screen is open*. Telling the
  // sim the screen is open is what makes the throttle real rather than decorative.
  useEffect(() => {
    dispatch({ type: 'SET_HOME_OPEN', on: true })
    return () => dispatch({ type: 'SET_HOME_OPEN', on: false })
  }, [dispatch])

  const conn = connection(w)
  const alerts = deriveAlerts(w)
  const toast = useToast()

  const onAction = (id: string) => {
    if (id === 'bt') dispatch({ type: 'PHONE_BT', on: true })
    // Stands in for the deep link to Settings > Network & Internet (p68).
    if (id === 'connection') dispatch({ type: 'PHONE_WIFI', on: true })
    if (id === 'media') nav('/gallery')
    if (id === 'import-failed') dispatch({ type: 'RETRY_IMPORT' })
  }

  return (
    <div className="screen" data-conn={conn === 'DEGRADED' ? 'degraded' : undefined}>
      <div className="hero">
        <HeroGlasses conn={conn} />
        {isLive(conn) && <div className="brand">Jinju</div>}
        <Status w={w} />
      </div>

      {/* Figma: a standing quick action on Home, not a settings-screen toggle --
          silencing spoken notifications is common enough to earn one tap from
          anywhere, not a trip through Notifications. */}
      <button
        type="button"
        className={w.settings.announcementsPaused ? 'quiet-action on' : 'quiet-action'}
        aria-pressed={w.settings.announcementsPaused}
        onClick={() => {
          const paused = !w.settings.announcementsPaused
          dispatch({ type: 'SET_SETTING', key: 'announcementsPaused', on: paused })
          toast.show(paused ? 'Announcements paused' : 'Announcements resumed')
        }}
      >
        {w.settings.announcementsPaused ? <IconBellOff /> : <IconBell />}
        {w.settings.announcementsPaused ? 'Announcements paused' : 'Pause announcements'}
      </button>
      {toast.text && <Toast icon={<IconBell />}>{toast.text}</Toast>}

      {alerts.length > 0 && (
        <div className="alerts" role="list" aria-live="polite">
          {alerts.map((a) => {
            const rule = SEVERITY[a.severity]
            const tappable = a.severity === 'MEDIA' || Boolean(a.action)
            // The card is a container. The body is the control and the dismiss is
            // its sibling -- an alert can have both, and a button inside a button
            // is invalid HTML.
            const Main = tappable ? 'button' : 'div'

            return (
              <div key={a.id} className="alert" data-sev={a.severity} role="listitem">
                <Main
                  className="main"
                  {...(tappable
                    ? { onClick: () => onAction(a.id), 'aria-label': `${a.title}. ${a.body ?? ''}` }
                    : {})}
                >
                  {a.severity === 'MEDIA' ? (
                    // Figma leads MEDIA with one circular photo (node 3:70044),
                    // not a stack -- same 40px badge size as every other severity.
                    <span className="lead">
                      {a.thumbs?.[0] && <i className="thumb" style={thumbStyle(a.thumbs[0])} />}
                    </span>
                  ) : (
                    <span className="lead">
                      {a.severity === 'PROGRESS' ? (
                        <Spinner size={20} />
                      ) : (
                        <SeverityBadge severity={a.severity} size={40} />
                      )}
                    </span>
                  )}

                  <span className="txt">
                    <span className="t">
                      {/* Severity as a word, for anyone who cannot see the badge. */}
                      <span className="sr-only">{a.severity.toLowerCase()}: </span>
                      {a.title}
                    </span>
                    {a.body && <span className="b">{a.body}</span>}
                  </span>
                </Main>

                {rule.dismissible && (
                  <button
                    className="dismiss"
                    aria-label={`Dismiss: ${a.title}`}
                    onClick={() => {
                      dispatch({ type: 'DISMISS_ALERT', id: a.id, severity: a.severity })
                      if (a.id === 'import-complete') dispatch({ type: 'CLEAR_IMPORT_COMPLETE' })
                    }}
                  >
                    <IconClose size={18} />
                  </button>
                )}
              </div>
            )
          })}
        </div>
      )}

      <div className="sgroup" style={{ marginTop: alerts.length ? 10 : 0 }}>
        {ROWS.map(({ to, label, Icon, ...rest }) => (
          <button className="srow tappable" key={to} onClick={() => nav(to)}>
            <span className="ic">
              <Icon />
            </span>
            <span className="txt">
              <span className="lbl">{label}</span>
              {'sup' in rest && rest.sup && <span className="sup">{rest.sup}</span>}
            </span>
          </button>
        ))}
      </div>
    </div>
  )
}
