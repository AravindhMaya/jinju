/**
 * iOS counterpart to NotificationSettings.tsx's Pause announcements
 * duration picker -- same setting (announcementsPaused) Home's own
 * quiet action flips, IOSPicker + IOSQuietAction instead of RadioRow +
 * the bare quiet-action button.
 */

import { useSim } from '../../sim/store'
import { IOSPicker } from '../ui/IOSPicker'
import { IOSQuietAction } from '../ui/IOSQuietAction'
import { IconBell, IconBellOff } from '../ui/icons'
import { Toast } from '../ui/Toast'
import { useToast } from '../ui/useToast'

const DURATION_OPTIONS = [
  { ms: 1 * 3_600_000, label: '1 hour', short: '1 hr' },
  { ms: 2 * 3_600_000, label: '2 hours', short: '2 hrs' },
  { ms: 4 * 3_600_000, label: '4 hours', short: '4 hrs' },
  { ms: 8 * 3_600_000, label: '8 hours', short: '8 hrs' },
]

export function PauseAnnouncementsPickerIOS() {
  const w = useSim((s) => s.world)
  const dispatch = useSim((s) => s.dispatch)
  const toast = useToast()

  return (
    <IOSPicker
      title="Pause announcements"
      intro="Choose how long to mute spoken notifications"
      options={DURATION_OPTIONS.map((o) => ({ value: o.ms, label: o.label }))}
      selected={w.settings.pauseDurationMs}
      onSelect={(ms) => dispatch({ type: 'SET_PAUSE_DURATION_MS', ms })}
      footer={
        <>
          <IOSQuietAction
            on={w.settings.announcementsPaused}
            onIcon={<IconBellOff />}
            offIcon={<IconBell />}
            onLabel="Announcements Paused"
            offLabel="Pause Announcements"
            onClick={() => {
              const next = !w.settings.announcementsPaused
              dispatch({ type: 'SET_SETTING', key: 'announcementsPaused', on: next })
              if (next) {
                const short = DURATION_OPTIONS.find((o) => o.ms === w.settings.pauseDurationMs)?.short
                toast.show(`Announcements paused for ${short}`)
              }
            }}
          />
          {toast.text && <Toast icon={<IconBellOff />}>{toast.text}</Toast>}
        </>
      }
    />
  )
}
