/**
 * Notifications' one destination screen: the "Pause announcements" duration
 * picker (node 3:69491/3:69492). Same bottom pill as Home's own Pause
 * announcements button -- same setting (announcementsPaused), just a second
 * place to flip it, the way Figma has it in both places too.
 */

import { useNavigate } from 'react-router-dom'
import { useSim } from '../../sim/store'
import { AppBar } from '../ui/AppBar'
import { IconBell, IconBellOff } from '../ui/icons'
import { RadioRow } from '../ui/RadioRow'
import { Toast } from '../ui/Toast'
import { useToast } from '../ui/useToast'

const DURATION_OPTIONS = [
  { ms: 1 * 3_600_000, label: '1 hour', short: '1 hr' },
  { ms: 2 * 3_600_000, label: '2 hours', short: '2 hrs' },
  { ms: 4 * 3_600_000, label: '4 hours', short: '4 hrs' },
  { ms: 8 * 3_600_000, label: '8 hours', short: '8 hrs' },
]

export function PauseAnnouncementsPicker() {
  const nav = useNavigate()
  const w = useSim((s) => s.world)
  const dispatch = useSim((s) => s.dispatch)
  const toast = useToast()

  return (
    <>
      <AppBar title="Pause announcements" onBack={() => nav(-1)} />
      <div className="screen">
        <p className="led-intro">Choose how long to mute spoken notifications</p>
        <div className="section-label">Default duration</div>
        <div className="sgroup">
          {DURATION_OPTIONS.map((o) => (
            <RadioRow
              key={o.ms}
              label={o.label}
              selected={w.settings.pauseDurationMs === o.ms}
              onClick={() => dispatch({ type: 'SET_PAUSE_DURATION_MS', ms: o.ms })}
            />
          ))}
        </div>
        <button
          className={w.settings.announcementsPaused ? 'quiet-action on' : 'quiet-action'}
          aria-pressed={w.settings.announcementsPaused}
          onClick={() => {
            const next = !w.settings.announcementsPaused
            dispatch({ type: 'SET_SETTING', key: 'announcementsPaused', on: next })
            // Figma's own toast copy (node 3:69495) only covers the paused
            // direction -- no reference text exists for resuming, so that
            // direction stays silent rather than inventing one.
            if (next) {
              const short = DURATION_OPTIONS.find((o) => o.ms === w.settings.pauseDurationMs)?.short
              toast.show(`Announcements paused for ${short}`)
            }
          }}
        >
          {w.settings.announcementsPaused ? <IconBellOff /> : <IconBell />}
          {w.settings.announcementsPaused ? 'Announcements paused' : 'Pause announcements'}
        </button>
      </div>
      {toast.text && (
        <Toast icon={<IconBellOff />}>{toast.text}</Toast>
      )}
    </>
  )
}
