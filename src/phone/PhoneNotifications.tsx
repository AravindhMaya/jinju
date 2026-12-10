/**
 * The phone's own notification surfaces for what the companion app posts --
 * the spec's "CA Home notification" channel (p165), as opposed to the in-app
 * alert card. Three places, same as a real Android phone:
 *
 *   - lock screen   (LockScreen in PhoneFrame renders <PhoneNotifList>)
 *   - heads-up      a banner that drops in -- alerting notifications only
 *                   (CRITICAL, or where the spec says "alerting"), and only
 *                   while the phone is unlocked. See sim/phoneNotifications.ts.
 *   - shade         pulled down from the status bar
 *
 * All of it only exists while the glasses are doffed (p184/p186/p187), except
 * the temporal "Unlocked your glasses" (p22/p115).
 *
 * Tapping any of them opens the companion app (p56: "clicking on the
 * notification takes the user to the companion app"). Swiping one away
 * (the x here) removes only the phone notification; the in-app alert stays
 * until the problem is fixed.
 */

import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { create } from 'zustand'
import { useSim } from '../sim/store'
import { fmtWallClock } from '../sim/clock'
import type { PhoneNotif } from '../sim/types'
import { IconClose, IconGlasses } from './ui/icons'

const ROOT = '/glasses'
const HEADS_UP_MS = 5_000

/** Whether the shade is pulled down. UI-only, not world state. */
export const useShade = create<{ open: boolean; set: (open: boolean) => void }>((set) => ({
  open: false,
  set: (open) => set({ open }),
}))

/** Unlock if needed, close the shade, open the companion app. */
function useOpenApp() {
  const nav = useNavigate()
  const d = useSim((s) => s.dispatch)
  const unlocked = useSim((s) => s.world.phone.unlocked)
  const closeShade = useShade((s) => s.set)
  return () => {
    if (!unlocked) d({ type: 'SET_PHONE_UNLOCKED', on: true })
    closeShade(false)
    nav(ROOT)
  }
}

function Card({ n, onOpen }: { n: PhoneNotif; onOpen: () => void }) {
  const d = useSim((s) => s.dispatch)
  const { hh, mm } = fmtWallClock(n.atMs)
  return (
    <div className="lock-notif-card pnotif">
      <button className="pnotif-open" onClick={onOpen} aria-label={`${n.title}. Open Glasses app`}>
        <span className="lock-notif-icon pnotif-icon">
          <IconGlasses size={18} />
        </span>
        <span className="lock-notif-body">
          <span className="pnotif-meta">
            Glasses · {hh}:{mm}
          </span>
          <span className="lock-notif-sender">{n.title}</span>
          {n.body && <span className="pnotif-body">{n.body}</span>}
        </span>
      </button>
      {n.dismissible && (
        <button
          className="pnotif-dismiss"
          onClick={() => d({ type: 'DISMISS_PHONE_NOTIF', key: n.key })}
          aria-label={`Dismiss ${n.title}`}
        >
          <IconClose size={16} />
        </button>
      )}
    </div>
  )
}

/** The glasses app's notifications as a stack -- shared by lock screen and shade. */
export function PhoneNotifList() {
  const notifs = useSim((s) => s.world.phoneNotifs)
  const open = useOpenApp()
  if (!notifs.length) return null
  return (
    <>
      {notifs.map((n) => (
        <Card key={n.key} n={n} onOpen={open} />
      ))}
    </>
  )
}

/**
 * Drops in when a new notification is posted while the phone is unlocked --
 * a locked phone already shows it on the lock screen. Hides itself after a few
 * seconds; the notification itself stays in the shade.
 */
export function HeadsUp() {
  const notifs = useSim((s) => s.world.phoneNotifs)
  const unlocked = useSim((s) => s.world.phone.unlocked)
  const shadeOpen = useShade((s) => s.open)
  const seen = useRef(new Set(notifs.map((n) => n.key)))
  const [showing, setShowing] = useState<PhoneNotif | null>(null)
  const open = useOpenApp()

  useEffect(() => {
    const fresh = notifs.filter((n) => !seen.current.has(n.key) && n.alerting)
    notifs.forEach((n) => seen.current.add(n.key))
    // Forget keys that went away, so the same problem recurring pops up again.
    const live = new Set(notifs.map((n) => n.key))
    seen.current.forEach((k) => !live.has(k) && seen.current.delete(k))
    if (fresh.length && unlocked) setShowing(fresh[0])
  }, [notifs, unlocked])

  useEffect(() => {
    if (!showing) return
    const t = window.setTimeout(() => setShowing(null), HEADS_UP_MS)
    return () => clearTimeout(t)
  }, [showing])

  // Resolved or swiped away while showing -- don't keep advertising it.
  const current = showing && notifs.find((n) => n.key === showing.key)
  if (!current || !unlocked || shadeOpen) return null
  return (
    <div className="heads-up" role="status">
      <Card n={current} onOpen={open} />
    </div>
  )
}

/** Pulled down from the status bar. Lists only what the glasses app posted. */
export function NotificationShade() {
  const openState = useShade((s) => s.open)
  const set = useShade((s) => s.set)
  const count = useSim((s) => s.world.phoneNotifs.length)
  if (!openState) return null
  return (
    <div className="shade" role="dialog" aria-label="Notifications">
      <div className="shade-head">
        <span>Notifications</span>
        <button className="shade-close" onClick={() => set(false)} aria-label="Close notifications">
          <IconClose size={18} />
        </button>
      </div>
      <div className="shade-list">
        {count ? <PhoneNotifList /> : <div className="shade-empty">No notifications</div>}
      </div>
    </div>
  )
}
