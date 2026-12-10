/**
 * "Your Glasses" -- an iOS Home screen built on Google's own stated
 * iOS policy: real native UIKit/HIG conventions as the base, with only
 * a "light branded touch" on top (Google dropped Material Design from
 * its iOS apps in 2021 for exactly this reason). See phone-ios.css's
 * header for the source, the full design-system token list, and why
 * the earlier passes (a Liquid Glass guess, then a Meta-style
 * cross-platform clone) were both the wrong precedent for a Google
 * product specifically.
 *
 * Built entirely from the phone/ui/IOS* primitives -- see those files
 * for the reusable pieces (nav bar, grouped list, quiet action,
 * switch) any future iOS screen should reuse rather than re-hand-roll,
 * same convention as the Android side's AppBar/RadioRow/Switch.
 *
 * Connection state and alert derivation are imported straight from
 * Glasses.tsx (connection(), deriveAlerts()) rather than re-implemented
 * -- that logic is the simulator's real state machine, not a
 * screen-specific detail, so both platforms read the same world and
 * agree on it. Dismissal is real world state (world.dismissedAlerts,
 * via a DISMISS_ALERT dispatch) rather than module-level mutable
 * state, so it resets with everything else on RESET_SIM. Only the
 * alert CARD's markup is duplicated here (phone-ios.css re-tints
 * Android's .alert classes onto iOS's neutral surface rather than
 * inventing a second shape).
 */

import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { SEVERITY } from '../../data/alerts'
import { useSim } from '../../sim/store'
import { TIMING } from '../../sim/types'
import type { World } from '../../sim/types'
import { connection, deriveAlerts } from './Glasses'
import { HeroGlasses, isLive, NotLiveDetail } from '../ui/ConnectionState'
import { IOSGroup, IOSRow } from '../ui/IOSGroup'
import { IOSNavBar } from '../ui/IOSNavBar'
import { IOSQuietAction } from '../ui/IOSQuietAction'
import {
  IconAccessibility,
  IconApps,
  IconBatteryUnknown,
  IconBell,
  IconBellOff,
  IconBluetooth,
  IconCamera,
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
import { Toast } from '../ui/Toast'
import { useToast } from '../ui/useToast'

const ROWS: {
  to: string
  label: string
  sup?: string
  Icon: (p: { size?: number }) => React.ReactElement
}[] = [
  { to: '/apps', label: 'Apps', Icon: IconApps },
  { to: '/notifications', label: 'Notifications', Icon: IconBell },
  { to: '/gemini', label: 'Gemini', Icon: IconGemini },
  { to: '/device', label: 'Device settings', Icon: IconGlasses },
  { to: '/camera', label: 'Camera', Icon: IconCamera },
  { to: '/controls', label: 'Controls', Icon: IconControls },
  { to: '/accessibility', label: 'Accessibility', Icon: IconAccessibility },
  {
    to: '/system',
    label: 'System',
    sup: 'Version info, updates, reset',
    Icon: IconSystem,
  },
  {
    to: '/tips',
    label: 'Tips & Support',
    sup: 'Learn how to use glasses. Provide feedback',
    Icon: IconInfo,
  },
]

/** iOS's own battery glyph throughout -- state reads through fill
 *  colour (green while charging, red when critical, same as the real
 *  iOS status bar), never a swap to a different icon shape. */
function IOSBattery({ pct, tone = 'normal' }: { pct: number; tone?: 'normal' | 'charging' | 'critical' }) {
  return (
    <span className={`ios-battery${tone !== 'normal' ? ` ${tone}` : ''}`}>
      <span className="shell">
        <i style={{ width: `${Math.max(0, Math.min(100, pct))}%` }} />
      </span>
      <span className="nub" />
    </span>
  )
}

/** Same connection states Android's Status component reads (p224-225),
 *  drawn by the same shared component -- only the live battery line is
 *  iOS-specific. */
function StatusIOS({ w }: { w: World }) {
  const conn = connection(w, 'ios')
  if (!isLive(conn)) return <NotLiveDetail conn={conn} />
  const known = w.reportedBattery.known
  const pct = Math.round(w.reportedBattery.glasses)
  const critical = known && pct <= TIMING.BATTERY_CRITICAL && !w.battery.charging
  return (
    <div className="status">
      <IconBluetooth size={15} />
      Connected
      {known && (
        <>
          <span className="sep">·</span>
          <IOSBattery pct={pct} tone={w.battery.charging ? 'charging' : critical ? 'critical' : 'normal'} />
          {pct}%
        </>
      )}
      {!known && (
        <>
          <span className="sep">·</span>
          <IconBatteryUnknown size={15} />
        </>
      )}
      {/* Case reading is only meaningful while charging -- otherwise it's a
          number about a thing in a drawer, same as Android's Status. */}
      {known && w.battery.charging && (
        <>
          <span className="sep">·</span>
          Case
          <IOSBattery pct={Math.round(w.reportedBattery.case)} />
          {Math.round(w.reportedBattery.case)}%
        </>
      )}
    </div>
  )
}

export function GlassesIOS() {
  const nav = useNavigate()
  const w = useSim((s) => s.world)
  const dispatch = useSim((s) => s.dispatch)

  // Same throttle Glasses.tsx registers -- Home being open changes real
  // sim behaviour (see SET_HOME_OPEN), not just what's drawn on screen.
  useEffect(() => {
    dispatch({ type: 'SET_HOME_OPEN', on: true })
    return () => dispatch({ type: 'SET_HOME_OPEN', on: false })
  }, [dispatch])

  const conn = connection(w, 'ios')
  const alerts = deriveAlerts(w, 'ios')
  const toast = useToast()

  const onAction = (id: string) => {
    if (id === 'bt') dispatch({ type: 'PHONE_BT', on: true })
    if (id === 'media') nav('/gallery')
    if (id === 'import-failed') dispatch({ type: 'RETRY_IMPORT' })
  }

  return (
    <>
      <IOSNavBar title="Your Glasses" />
      <div className="screen" style={{ padding: 0 }} data-conn={conn === 'DEGRADED' ? 'degraded' : undefined}>
        <div className="ios-hero">
          <HeroGlasses conn={conn} />
          {isLive(conn) && <div className="brand">Jinju</div>}
          <StatusIOS w={w} />
        </div>

        <IOSQuietAction
          on={w.settings.announcementsPaused}
          onIcon={<IconBellOff />}
          offIcon={<IconBell />}
          onLabel="Announcements Paused"
          offLabel="Pause Announcements"
          onClick={() => {
            const paused = !w.settings.announcementsPaused
            dispatch({ type: 'SET_SETTING', key: 'announcementsPaused', on: paused })
            toast.show(paused ? 'Announcements paused' : 'Announcements resumed')
          }}
        />
        {toast.text && <Toast icon={<IconBell />}>{toast.text}</Toast>}

        {alerts.length > 0 && (
          <div className="alerts" role="list" aria-live="polite">
            {alerts.map((a) => {
              const rule = SEVERITY[a.severity]
              const tappable = a.severity === 'MEDIA' || Boolean(a.action)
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
                      <span className="lead">
                        {a.thumbs?.[0] && <i className="thumb" style={thumbStyle(a.thumbs[0])} />}
                      </span>
                    ) : (
                      <span className="lead">
                        {a.severity === 'PROGRESS' ? <Spinner size={20} /> : <SeverityBadge severity={a.severity} size={40} />}
                      </span>
                    )}
                    <span className="txt">
                      <span className="t">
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

        <IOSGroup>
          {ROWS.map((r) => (
            <IOSRow key={r.to} Icon={r.Icon} label={r.label} sup={r.sup} onClick={() => nav(r.to)} />
          ))}
        </IOSGroup>
      </div>
    </>
  )
}
