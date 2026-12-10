/**
 * The iOS counterpart to Sub.tsx's seven sections (device, accessibility,
 * camera, gemini, controls, apps, notifications) -- same "one component,
 * content differs, structure doesn't" reasoning as the original, built
 * from the iOS design system (phone/ui/IOS*.tsx, phone-ios.css) instead
 * of Android's sgroup/srow.
 *
 * Scope, deliberately: this covers the top-level list for each section.
 * Rows that drill into a picker or detail screen (Photo aspect ratio,
 * LED brightness, Speech rate, ...) still navigate to Android's existing
 * screen for that picker -- those haven't been rebuilt for iOS yet. That
 * is a real, working screen (not a dead link), just not iOS-styled --
 * the same "say so plainly" principle Sub.tsx itself uses for content
 * gaps applies here to platform-coverage gaps.
 *
 * Notifications' chips and Apps' cards reuse Android's own markup/CSS
 * classes (no iOS primitive exists for either shape yet) -- phone-ios.css
 * repaints them onto the iOS palette rather than leaving Android's
 * warm-cream colours showing through.
 */

import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { resolveLed } from '../../sim/ledResolver'
import { speechRateLabel } from '../../sim/speechRate'
import { useSim } from '../../sim/store'
import { NOTIF_APPS } from '../../data/notifApps'
import { IOSGroup, IOSRow } from '../ui/IOSGroup'
import { IOSNavBar } from '../ui/IOSNavBar'
import { IOSSwitch } from '../ui/IOSSwitch'
import {
  IconApps,
  IconBell,
  IconCheck,
  IconChevron,
  IconExtension,
  IconPlayStore,
  IconScreenRecord,
  IconSuggestion,
  IconSwipeLeft,
  IconSwipeRight,
  IconTouchApp,
  IconTouchLong,
  IconTranslate,
  IconVideocamAuto,
  IconVoiceMatch,
} from '../ui/icons'
import { Toast } from '../ui/Toast'
import { useToast } from '../ui/useToast'

/* ---------- local composition helpers (mirrors Sub.tsx's own local
   Toggle/NavValue/IconNavRow -- these were never shared primitives on
   the Android side either, just this screen's own shape) ---------- */

function IOSToggle({
  label,
  sup,
  on,
  onChange,
}: {
  label: string
  sup?: string
  on: boolean
  onChange: (v: boolean) => void
}) {
  return <IOSRow label={label} sup={sup} trailing={<IOSSwitch on={on} onChange={onChange} label={label} />} />
}

/** A row whose current value is the sup line -- iOS still shows the
 *  chevron here (unlike Android's chevron-less NavValue), since a
 *  value-plus-chevron nav row is the native convention. */
function IOSNavValue({ label, value, onClick }: { label: string; value: string; onClick: () => void }) {
  return <IOSRow label={label} sup={value} onClick={onClick} />
}

/** A row that both navigates (via its own chevron button) and carries
 *  an independent switch -- Android's "Only require one unlock" and
 *  "Mono audio" rows both do this, two tap targets in one row, so it's
 *  a plain div (not a button) with its own nested controls rather than
 *  IOSRow's built-in button/chevron. */
function IOSCompoundRow({
  label,
  sup,
  on,
  onChange,
  onDetail,
}: {
  label: string
  sup?: string
  on: boolean
  onChange: (v: boolean) => void
  onDetail: () => void
}) {
  return (
    <div className="ios-row">
      <span className="txt">
        <span className="lbl">{label}</span>
        {sup && <span className="sup">{sup}</span>}
      </span>
      <button
        className="chev"
        style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 4 }}
        onClick={onDetail}
        aria-label={`${label} details`}
      >
        <IconChevron size={13} />
      </button>
      <IOSSwitch on={on} onChange={onChange} label={label} />
    </div>
  )
}

/* ---------- Notifications (content ported from Sub.tsx's NotificationsBody) ---------- */

const PAUSE_DURATION_LABEL: Record<number, string> = {
  [1 * 3_600_000]: '1 hour',
  [2 * 3_600_000]: '2 hours',
  [4 * 3_600_000]: '4 hours',
  [8 * 3_600_000]: '8 hours',
}

function NotificationsBodyIOS() {
  const w = useSim((s) => s.world)
  const dispatch = useSim((s) => s.dispatch)
  const nav = useNavigate()
  const toast = useToast()
  const [chip, setChip] = useState<'ALL' | 'SUGGESTED' | 'TURNED_OFF'>('ALL')
  const allOn = Object.values(w.settings.notifApps).every(Boolean)

  return (
    <>
      <IOSGroup>
        <IOSToggle
          label="Spoken Notifications"
          on={w.settings.notificationsEnabled}
          onChange={(on) => {
            dispatch({ type: 'SET_SETTING', key: 'notificationsEnabled', on })
            toast.show(`Spoken notifications: ${on ? 'On' : 'Off'}`)
          }}
        />
      </IOSGroup>

      <IOSGroup>
        <IOSToggle
          label="Silence while talking"
          sup="Spoken notifications will be paused when you're talking with someone"
          on={w.settings.silenceWhileTalking}
          onChange={(on) => dispatch({ type: 'SET_SETTING', key: 'silenceWhileTalking', on })}
        />
        <IOSNavValue
          label="Pause announcements"
          value={`Duration: ${PAUSE_DURATION_LABEL[w.settings.pauseDurationMs]}`}
          onClick={() => nav('/notifications/pause')}
        />
      </IOSGroup>

      <div className="ios-section-label">Hear notifications from</div>
      <div className="notif-chips" style={{ padding: '4px 20px 8px' }}>
        {(['ALL', 'SUGGESTED', 'TURNED_OFF'] as const).map((c) => (
          <button
            key={c}
            className={c === chip ? 'notif-chip on' : 'notif-chip'}
            onClick={() => setChip(c)}
          >
            {c === chip && <IconCheck size={14} />}
            {c === 'ALL' ? 'All' : c === 'SUGGESTED' ? 'Suggested' : 'Turned off'}
          </button>
        ))}
      </div>

      <IOSGroup>
        <IOSToggle label="Allow all" on={allOn} onChange={(on) => dispatch({ type: 'SET_NOTIF_ALL', on })} />
        {NOTIF_APPS.map((app) => (
          <IOSRow
            key={app.key}
            label={app.label}
            leading={
              <span className="notif-app-icon">
                <img src={`${import.meta.env.BASE_URL}app-icons/${app.icon}.png`} alt="" />
              </span>
            }
            trailing={
              <IOSSwitch
                on={w.settings.notifApps[app.key]}
                label={app.label}
                onChange={(on) => dispatch({ type: 'SET_NOTIF_APP', app: app.key, on })}
              />
            }
          />
        ))}
      </IOSGroup>

      <div className="gap-note" style={{ margin: '8px 16px' }}>
        To {w.settings.notificationsEnabled ? 'hear' : 'get'} notifications on your glasses, you must also enable
        them in Settings &gt; Notifications &gt; App Notifications
      </div>
      {toast.text && <Toast icon={<IconBell />}>{toast.text}</Toast>}
    </>
  )
}

/* ---------- Apps (content ported from Sub.tsx's AppsBody) ---------- */

function AppsBodyIOS() {
  const nav = useNavigate()
  const toast = useToast()

  return (
    <>
      <IOSGroup>
        <IOSRow
          Icon={IconPlayStore}
          label="Play Store"
          sup="Find and install apps with Glasses capabilities"
          onClick={() => toast.show('Opens Play Store')}
        />
      </IOSGroup>

      <div className="app-card-group" style={{ padding: '4px 16px 12px' }}>
        <div className="app-card">
          <span className="app-card-icon">
            <img src={`${import.meta.env.BASE_URL}app-icons/maps.png`} alt="" />
          </span>
          <div>
            <div className="app-card-title">Turn-by-turn directions</div>
            <div className="app-card-sup">
              Google Maps turn-by-turn walking directions are taken to a new level when used with your glasses.
            </div>
          </div>
          <button className="app-card-cta" onClick={() => toast.show('Opens Google Maps setup')}>
            Setup required
          </button>
        </div>

        <button className="app-card tappable" onClick={() => nav('/apps/translate')}>
          <span className="app-card-icon">
            <IconTranslate />
          </span>
          <div>
            <div className="app-card-title">Live translate</div>
            <div className="app-card-sup">
              Hear real time translation when someone is speaking to you in another language.
            </div>
          </div>
        </button>

        <button className="app-card tappable" onClick={() => toast.show("Opens Gemini's app connections")}>
          <span className="app-card-icon">
            <img src={`${import.meta.env.BASE_URL}app-icons/gemini-connect.png`} alt="" />
          </span>
          <div>
            <div className="app-card-title">Connect apps to Gemini</div>
            <div className="app-card-sup">Supercharge Gemini by connecting to your apps and services.</div>
          </div>
        </button>
      </div>

      {toast.text && <Toast icon={<IconApps />}>{toast.text}</Toast>}
    </>
  )
}

/* ---------- the rest ---------- */

function BodyIOS({ section }: { section: string }) {
  const w = useSim((s) => s.world)
  const dispatch = useSim((s) => s.dispatch)
  const nav = useNavigate()

  switch (section) {
    case 'device':
      return (
        <>
          <IOSGroup>
            <IOSToggle
              label="Adaptive volume"
              sup="Automatically adjust glasses volume based on your environment"
              on={w.settings.adaptiveVolume}
              onChange={(on) => dispatch({ type: 'SET_SETTING', key: 'adaptiveVolume', on })}
            />
            <IOSNavValue
              label="Wearer LED brightness"
              value={w.ledBrightness[0] + w.ledBrightness.slice(1).toLowerCase()}
              onClick={() => nav('/device/led-brightness')}
            />
          </IOSGroup>

          <IOSGroup>
            <IOSCompoundRow
              label="Only require one unlock"
              on={w.settings.oneUnlock}
              onChange={(on) => dispatch({ type: 'SET_SETTING', key: 'oneUnlock', on })}
              onDetail={() => nav('/device/one-unlock')}
            />
          </IOSGroup>

          <IOSGroup>
            <IOSToggle
              label="Wear detection"
              sup="Features will pause when glasses are removed and resume when worn"
              on={w.settings.wearDetectionEnabled}
              onChange={(on) => dispatch({ type: 'SET_SETTING', key: 'wearDetectionEnabled', on })}
            />
            <IOSRow
              label="Auto-lock"
              sup={w.settings.autoLockMs >= 60_000 ? '1 minute' : `${w.settings.autoLockMs / 1000} seconds`}
              onClick={w.settings.wearDetectionEnabled ? () => nav('/device/auto-lock') : undefined}
            />
            <IOSToggle
              label="Auto-resume"
              sup="Media playback will automatically resume when your glasses are put back on"
              on={w.settings.autoResumeMedia}
              onChange={(on) => dispatch({ type: 'SET_SETTING', key: 'autoResumeMedia', on })}
            />
          </IOSGroup>
        </>
      )

    case 'accessibility': {
      const cap = (s: string) => s[0] + s.slice(1).toLowerCase()
      const led = resolveLed(w).user
      const rateLabel = speechRateLabel(w.settings.speechRate)
      return (
        <>
          <div className="ios-section-label">LED</div>
          <IOSGroup>
            <IOSToggle
              label="Always announce LED status"
              sup="LED states are always communicated via audio"
              on={w.settings.announceLedStatus}
              onChange={(on) => dispatch({ type: 'SET_SETTING', key: 'announceLedStatus', on })}
            />
            <IOSRow label="Wearer LED brightness" sup={cap(w.ledBrightness)} />
            <IOSRow label="LED status" sup={`${cap(led.color)}. ${led.reason}`} />
          </IOSGroup>

          <div className="ios-section-label">Audio</div>
          <IOSGroup>
            <IOSNavValue label="Speech rate" value={rateLabel} onClick={() => nav('/accessibility/speech-rate')} />
            <IOSCompoundRow
              label="Mono audio"
              sup="Go to System Settings to adjust mono audio"
              on={w.settings.monoAudio}
              onChange={(on) => dispatch({ type: 'SET_SETTING', key: 'monoAudio', on })}
              onDetail={() => {}}
            />
          </IOSGroup>
        </>
      )
    }

    case 'camera': {
      const ASPECT_LABEL: Record<string, string> = {
        FULL_3_4: 'Full image (3:4)',
        SQUARE_1_1: 'Square (1:1)',
        LANDSCAPE_4_3: 'Landscape (4:3)',
        WIDE_16_9: 'Wide crop (16:9)',
      }
      const VIDEO_LENGTH_LABEL: Record<number, string> = {
        15: '15 seconds',
        30: '30 seconds',
        60: '60 seconds',
        90: '90 seconds',
        180: '3 minutes',
      }
      const TOP_SHOT_LABEL: Record<string, string> = { OFF: 'Off', AUTO: 'Auto', ON: 'On' }
      const CAPTURE_BUTTON_LABEL: Record<string, string> = {
        PHOTO_QUICK: 'Quick-press to take a photo. Long-press to record video.',
        VIDEO_QUICK: 'Quick-press to record video. Long-press to take a photo.',
      }
      const TRANSFER_LABEL: Record<string, string> = {
        AUTO_IMPORT: 'Auto-import',
        IMPORT_WHILE_CHARGING: 'Import while charging',
        MANUAL_ONLY: 'Manual import only',
      }
      return (
        <>
          <IOSGroup>
            <IOSToggle
              label="Auto-straighten"
              on={w.settings.autoStraighten}
              onChange={(on) => dispatch({ type: 'SET_SETTING', key: 'autoStraighten', on })}
            />
            <IOSToggle
              label="Quality check"
              sup="Get an alert when something is blocking the lens during capture."
              on={w.settings.qualityCheck}
              onChange={(on) => dispatch({ type: 'SET_SETTING', key: 'qualityCheck', on })}
            />
            <IOSNavValue
              label="Photo aspect ratio"
              value={ASPECT_LABEL[w.settings.photoAspectRatio]}
              onClick={() => nav('/camera/aspect-ratio')}
            />
            <IOSNavValue
              label="Video length"
              value={VIDEO_LENGTH_LABEL[w.settings.videoLengthSec]}
              onClick={() => nav('/camera/video-length')}
            />
            <IOSNavValue
              label="Video resolution"
              value={w.settings.videoResolution === '1080P' ? '1080p' : w.settings.videoResolution}
              onClick={() => nav('/camera/video-resolution')}
            />
            <IOSToggle
              label="HDR Photos"
              on={w.settings.hdrPhotos}
              onChange={(on) => dispatch({ type: 'SET_SETTING', key: 'hdrPhotos', on })}
            />
            <IOSNavValue
              label="Top Shot"
              value={TOP_SHOT_LABEL[w.settings.topShot]}
              onClick={() => nav('/camera/top-shot')}
            />
            <IOSNavValue
              label="Capture button"
              value={CAPTURE_BUTTON_LABEL[w.settings.captureButtonMode]}
              onClick={() => nav('/camera/capture-button')}
            />
            <IOSNavValue
              label="Transfer settings"
              value={TRANSFER_LABEL[w.settings.transferMode]}
              onClick={() => nav('/camera/transfer-settings')}
            />
            <IOSToggle
              label="Capture preview notifications"
              sup="See captures as a phone notification"
              on={w.settings.capturePreviewNotifications}
              onChange={(on) => dispatch({ type: 'SET_SETTING', key: 'capturePreviewNotifications', on })}
            />
          </IOSGroup>
          <IOSGroup>
            <IOSRow
              Icon={IconScreenRecord}
              label="Record your view"
              sup="Capture a video of your view, including your glasses audio"
            />
          </IOSGroup>
        </>
      )
    }

    case 'gemini':
      return (
        <>
          <IOSGroup>
            <IOSRow
              Icon={IconVoiceMatch}
              label="Hey Google"
              sup={
                <>
                  Get help from Gemini by saying &ldquo;Hey Google&rdquo; while wearing your glasses. Requires Voice
                  Match so Google knows it&rsquo;s you.
                  <br />
                  <span style={{ textDecoration: 'underline' }}>Manage Voice Match</span>
                </>
              }
              trailing={
                <IOSSwitch
                  on={w.settings.geminiHeyGoogle}
                  onChange={(on) => dispatch({ type: 'SET_SETTING', key: 'geminiHeyGoogle', on })}
                  label="Hey Google"
                />
              }
            />
            <IOSRow
              Icon={IconVideocamAuto}
              label="Camera access for Gemini Live"
              sup="Choose how Gemini turns on your glasses' camera to answer questions about your surroundings"
              onClick={() => nav('/gemini/camera-activation')}
            />
            <IOSRow
              Icon={IconExtension}
              label="Connect apps to Gemini"
              sup="Supercharge Gemini by connecting to your apps and services"
            />
          </IOSGroup>
          <IOSGroup>
            <IOSRow Icon={IconSuggestion} label="All Gemini settings" />
          </IOSGroup>
        </>
      )

    case 'apps':
      return <AppsBodyIOS />
    case 'notifications':
      return <NotificationsBodyIOS />

    case 'controls': {
      const TOUCHPAD_ROWS: { Icon: typeof IconTouchApp; label: string; sup: string }[] = [
        { Icon: IconTouchLong, label: 'Press and hold', sup: 'Gemini' },
        {
          Icon: IconTouchApp,
          label: 'Tap',
          sup: 'Basic actions e.g. confirm an action, answer calls, pause or resume audio',
        },
        { Icon: IconSwipeRight, label: 'Swipe forward', sup: 'Skip track or fast-forward 10 seconds in podcasts' },
        {
          Icon: IconSwipeLeft,
          label: 'Swipe backward',
          sup: 'Previous track or fast-forward 10 seconds in podcasts',
        },
        { Icon: IconSwipeRight, label: 'Two-finger swipe forward', sup: 'Increase volume' },
        { Icon: IconSwipeLeft, label: 'Two-finger swipe backward', sup: 'Lower volume' },
      ]
      const CAMERA_BUTTON_ROWS: { Icon: typeof IconTouchApp; label: string; sup: string }[] = [
        { Icon: IconTouchApp, label: 'Press', sup: 'Capture photo' },
        { Icon: IconTouchLong, label: 'Press and hold', sup: 'Capture video' },
      ]
      return (
        <>
          <div className="ios-section-label">Touchpad</div>
          <IOSGroup>
            {TOUCHPAD_ROWS.map((r, i) => (
              <IOSRow key={i} Icon={r.Icon} label={r.label} sup={r.sup} />
            ))}
          </IOSGroup>
          <div className="ios-section-label">Camera button</div>
          <IOSGroup>
            {CAMERA_BUTTON_ROWS.map((r, i) => (
              <IOSRow key={i} Icon={r.Icon} label={r.label} sup={r.sup} />
            ))}
          </IOSGroup>
        </>
      )
    }

    default:
      return (
        <div className="gap-note" style={{ margin: '8px 16px' }}>
          <strong>Not in the spec yet.</strong> This screen stays empty rather than invent settings.
        </div>
      )
  }
}

const TITLES: Record<string, string> = {
  apps: 'Apps',
  notifications: 'Notifications',
  gemini: 'Gemini',
  device: 'Device settings',
  camera: 'Camera',
  controls: 'Controls',
  accessibility: 'Accessibility',
}

export function SubScreenIOS() {
  const { section = '' } = useParams()
  const nav = useNavigate()

  return (
    <>
      <IOSNavBar title={TITLES[section] ?? 'Settings'} onBack={() => nav(-1)} />
      <div className="screen" style={{ padding: 0 }}>
        <BodyIOS section={section} />
      </div>
    </>
  )
}
