/**
 * The nine sub-screens behind the root list.
 *
 * One component rather than nine files: they are all the same shape -- an app
 * bar, a title, and a run of setting rows -- and the differences are content,
 * not structure. Splitting them would mean nine copies of the same layout to
 * keep in sync.
 *
 * Anything the platform spec has not given us yet says so plainly instead of
 * being filled with invented settings. A workbench that quietly makes things up
 * is worse than one with visible gaps, because you stop being able to tell
 * which parts you can trust.
 */

import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { resolveLed } from '../../sim/ledResolver'
import { speechRateLabel } from '../../sim/speechRate'
import { useSim } from '../../sim/store'
import { NOTIF_APPS } from '../../data/notifApps'
import { AppBar } from '../ui/AppBar'
import { Switch } from '../ui/Switch'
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

/* ---------- primitives ---------- */

function Toggle({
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
  return (
    <div className="srow">
      <span className="txt">
        <span className="lbl">{label}</span>
        {sup && <span className="sup">{sup}</span>}
      </span>
      <Switch on={on} onChange={onChange} label={label} />
    </div>
  )
}

/** A nav row whose current value shows as the sup line, not a trailing chip
 *  -- Camera's picker rows (Photo aspect ratio, Video length, ...) render
 *  this way in Figma, no chevron, same as System's plain nav rows. */
function NavValue({ label, value, onClick }: { label: string; value: string; onClick: () => void }) {
  return (
    <button className="srow tappable" onClick={onClick}>
      <span className="txt">
        <span className="lbl">{label}</span>
        <span className="sup">{value}</span>
      </span>
    </button>
  )
}

/** An icon row with a trailing chevron badge -- Gemini's three nav rows and
 *  Camera's "Record your view" (node 3:69602's ".lists.trailing icon"
 *  pattern: chevron_forward inside a 28px circular badge, not a bare icon
 *  and not the plain-nav-with-no-chevron shape System/Camera's pickers use). */
function IconNavRow({
  Icon,
  label,
  sup,
  onClick,
}: {
  Icon: (p: { size?: number }) => React.ReactElement
  label: string
  sup?: React.ReactNode
  onClick?: () => void
}) {
  const content = (
    <>
      <span className="ic">
        <Icon />
      </span>
      <span className="txt">
        <span className="lbl">{label}</span>
        {sup && <span className="sup">{sup}</span>}
      </span>
      <span className="trail-chevron">
        <IconChevron size={16} />
      </span>
    </>
  )
  return onClick ? (
    <button className="srow tappable" onClick={onClick}>
      {content}
    </button>
  ) : (
    <div className="srow">{content}</div>
  )
}

function NotSpecified({ what }: { what: string }) {
  return (
    <div className="gap-note">
      <strong>Not in the spec yet.</strong> The board has a section for {what}, but
      its screens have not been read into this build. Rather than invent settings,
      this screen stays empty &mdash; so you can always tell the difference between
      what the spec says and what we guessed.
    </div>
  )
}

/* ---------- Notifications root (node 3:69470) ---------- */

const PAUSE_DURATION_LABEL: Record<number, string> = {
  [1 * 3_600_000]: '1 hour',
  [2 * 3_600_000]: '2 hours',
  [4 * 3_600_000]: '4 hours',
  [8 * 3_600_000]: '8 hours',
}

function NotificationsBody() {
  const w = useSim((s) => s.world)
  const dispatch = useSim((s) => s.dispatch)
  const nav = useNavigate()
  const [chip, setChip] = useState<'ALL' | 'SUGGESTED' | 'TURNED_OFF'>('ALL')
  const toast = useToast()

  const allOn = Object.values(w.settings.notifApps).every(Boolean)
  const dimClass = w.settings.notificationsEnabled ? '' : ' notif-dim'

  return (
    <>
      <div className="sgroup">
        <div className="srow master">
          <span className="txt">
            <span className="lbl">Spoken Notifications</span>
          </span>
          <Switch
            on={w.settings.notificationsEnabled}
            label="Spoken Notifications"
            onChange={(on) => {
              dispatch({ type: 'SET_SETTING', key: 'notificationsEnabled', on })
              toast.show(`Spoken notifications: ${on ? 'On' : 'Off'}`)
            }}
          />
        </div>
      </div>

      <div className={`sgroup${dimClass}`}>
        <Toggle
          label="Silence while talking"
          sup="Spoken notifications will be paused when you’re talking with someone"
          on={w.settings.silenceWhileTalking}
          onChange={(on) => dispatch({ type: 'SET_SETTING', key: 'silenceWhileTalking', on })}
        />
        <NavValue
          label="Pause announcements"
          value={`Duration: ${PAUSE_DURATION_LABEL[w.settings.pauseDurationMs]}`}
          onClick={() => nav('/notifications/pause')}
        />
      </div>

      <div className={`section-label${dimClass}`}>Hear notifications from</div>
      <div className={`notif-chips${dimClass}`}>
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

      <div className={`sgroup${dimClass}`}>
        <Toggle
          label="Allow all"
          on={allOn}
          onChange={(on) => dispatch({ type: 'SET_NOTIF_ALL', on })}
        />
        {NOTIF_APPS.map((app) => (
          <div className="srow" key={app.key}>
            <span className="notif-app-icon">
              <img src={`${import.meta.env.BASE_URL}app-icons/${app.icon}.png`} alt="" />
            </span>
            <span className="txt">
              <span className="lbl">{app.label}</span>
            </span>
            <Switch
              on={w.settings.notifApps[app.key]}
              label={app.label}
              onChange={(on) => dispatch({ type: 'SET_NOTIF_APP', app: app.key, on })}
            />
          </div>
        ))}
      </div>

      <div className={`gap-note${dimClass}`}>
        To {w.settings.notificationsEnabled ? 'hear' : 'get'} notifications on your glasses, you must also
        enable them in Settings &gt; Notifications &gt; App Notifications
      </div>
      {toast.text && <Toast icon={<IconBell />}>{toast.text}</Toast>}
    </>
  )
}

/* ---------- Apps root (node 3:69670) ---------- */

function AppsBody() {
  const nav = useNavigate()
  const toast = useToast()

  return (
    <>
      <div className="sgroup">
        {/* No screen this app owns -- opens the Play Store, same inert
            shape as Gemini's Connect apps row, acknowledged with a toast
            rather than doing nothing. */}
        <IconNavRow
          Icon={IconPlayStore}
          label="Play Store"
          sup="Find and install apps with Glasses capabilities"
          onClick={() => toast.show('Opens Play Store')}
        />
      </div>

      <div className="app-card-group">
        <div className="app-card">
          <span className="app-card-icon">
            <img src={`${import.meta.env.BASE_URL}app-icons/maps.png`} alt="" />
          </span>
          <div>
            <div className="app-card-title">Turn-by-turn directions</div>
            <div className="app-card-sup">
              Google Maps turn-by-turn walking directions are taken to a new level when used
              with your glasses.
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

        {/* No CTA on this card in Figma either -- the whole card is the tap
            target, same shape as Live translate's, deep-linking out like
            Gemini's own identical row. */}
        <button className="app-card tappable" onClick={() => toast.show("Opens Gemini's app connections")}>
          <span className="app-card-icon">
            <img src={`${import.meta.env.BASE_URL}app-icons/gemini-connect.png`} alt="" />
          </span>
          <div>
            <div className="app-card-title">Connect apps to Gemini</div>
            <div className="app-card-sup">
              Supercharge Gemini by connecting to your apps and services.
            </div>
          </div>
        </button>
      </div>

      {toast.text && <Toast icon={<IconApps />}>{toast.text}</Toast>}
    </>
  )
}

/* ---------- the screens ---------- */

function Body({ section }: { section: string }) {
  const w = useSim((s) => s.world)
  const dispatch = useSim((s) => s.dispatch)
  const nav = useNavigate()

  switch (section) {
    case 'device':
      return (
        <>
          <div className="sgroup">
            <Toggle
              label="Adaptive volume"
              sup="Automatically adjust glasses volume based on your environment"
              on={w.settings.adaptiveVolume}
              onChange={(on) => dispatch({ type: 'SET_SETTING', key: 'adaptiveVolume', on })}
            />
            <button className="srow tappable" onClick={() => nav('/device/led-brightness')}>
              <span className="txt">
                <span className="lbl">Wearer LED brightness</span>
                <span className="sup">{w.ledBrightness[0] + w.ledBrightness.slice(1).toLowerCase()}</span>
              </span>
            </button>
          </div>

          <div className="sgroup">
            <div className="srow">
              <button
                className="tappable"
                style={{ background: 'none', border: 'none', display: 'flex', flex: 1, minWidth: 0, textAlign: 'left', padding: 0, font: 'inherit', color: 'inherit' }}
                onClick={() => nav('/device/one-unlock')}
              >
                <span className="txt">
                  <span className="lbl">Only require one unlock</span>
                </span>
              </button>
              <span className="trail-group">
                <span className="trail-chevron">
                  <IconChevron size={16} />
                </span>
                <span className="trail-divider" />
                <Switch
                  on={w.settings.oneUnlock}
                  onChange={(on) => dispatch({ type: 'SET_SETTING', key: 'oneUnlock', on })}
                  label="Only require one unlock"
                />
              </span>
            </div>
          </div>

          <div className="sgroup">
            <Toggle
              label="Wear detection"
              sup="Features will pause when glasses are removed and resume when worn"
              on={w.settings.wearDetectionEnabled}
              onChange={(on) => dispatch({ type: 'SET_SETTING', key: 'wearDetectionEnabled', on })}
            />
            {/* A status row, not a toggle -- Figma has no independent switch
                for this, it just follows Wear detection (greyed out with it
                in the "Wear-detection-disabled" variant, node 3:69745). */}
            <button
              className={w.settings.wearDetectionEnabled ? 'srow tappable' : 'srow'}
              style={!w.settings.wearDetectionEnabled ? { opacity: 0.45, cursor: 'default' } : undefined}
              onClick={() => w.settings.wearDetectionEnabled && nav('/device/auto-lock')}
            >
              <span className="txt">
                <span className="lbl">Auto-lock</span>
                <span className="sup">
                  {w.settings.autoLockMs >= 60_000 ? '1 minute' : `${w.settings.autoLockMs / 1000} seconds`}
                </span>
              </span>
            </button>
            <div className="srow" style={!w.settings.wearDetectionEnabled ? { opacity: 0.45 } : undefined}>
              <span className="txt">
                <span className="lbl">Auto-resume</span>
                <span className="sup">
                  Media playback will automatically resume when your glasses are put back on
                </span>
              </span>
              <Switch
                on={w.settings.autoResumeMedia}
                onChange={(on) => dispatch({ type: 'SET_SETTING', key: 'autoResumeMedia', on })}
                label="Auto-resume"
                disabled={!w.settings.wearDetectionEnabled}
              />
            </div>
          </div>
        </>
      )

    case 'accessibility': {
      // Figma groups this screen LED / Audio and shows a value as a second
      // line under its label, not a right-aligned chip -- Value (below, used
      // by device/system) is the wrong shape for these three rows.
      const cap = (s: string) => s[0] + s.slice(1).toLowerCase()
      const led = resolveLed(w).user
      const rateLabel = speechRateLabel(w.settings.speechRate)

      return (
        <>
          <div className="section-label">LED</div>
          <div className="sgroup">
            <Toggle
              label="Always announce LED status"
              sup="LED states are always communicated via audio"
              on={w.settings.announceLedStatus}
              onChange={(on) => dispatch({ type: 'SET_SETTING', key: 'announceLedStatus', on })}
            />
            <div className="srow">
              <span className="txt">
                <span className="lbl">Wearer LED brightness</span>
                <span className="sup">{cap(w.ledBrightness)}</span>
              </span>
            </div>
            <div className="srow">
              <span className="txt">
                <span className="lbl">LED status</span>
                <span className="sup">
                  {cap(led.color)}. {led.reason}
                </span>
              </span>
            </div>
          </div>

          <div className="section-label">Audio</div>
          <div className="sgroup">
            <NavValue label="Speech rate" value={rateLabel} onClick={() => nav('/accessibility/speech-rate')} />
            <div className="srow">
              <span className="txt">
                <span className="lbl">Mono audio</span>
                {/* Deliberately inert: this row's own copy says the real
                    destination is the OS's own Settings app, which this
                    simulator has no screen for and should not pretend to. */}
                <span className="sup">Go to System Settings to adjust mono audio</span>
              </span>
              <span className="trail-group">
                <span className="trail-chevron">
                  <IconChevron size={16} />
                </span>
                <span className="trail-divider" />
                <Switch
                  on={w.settings.monoAudio}
                  onChange={(on) => dispatch({ type: 'SET_SETTING', key: 'monoAudio', on })}
                  label="Mono audio"
                />
              </span>
            </div>
          </div>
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
          <div className="sgroup">
            <Toggle
              label="Auto-straighten"
              on={w.settings.autoStraighten}
              onChange={(on) => dispatch({ type: 'SET_SETTING', key: 'autoStraighten', on })}
            />
            <Toggle
              label="Quality check"
              sup="Get an alert when something is blocking the lens during capture."
              on={w.settings.qualityCheck}
              onChange={(on) => dispatch({ type: 'SET_SETTING', key: 'qualityCheck', on })}
            />
            <NavValue
              label="Photo aspect ratio"
              value={ASPECT_LABEL[w.settings.photoAspectRatio]}
              onClick={() => nav('/camera/aspect-ratio')}
            />
            <NavValue
              label="Video length"
              value={VIDEO_LENGTH_LABEL[w.settings.videoLengthSec]}
              onClick={() => nav('/camera/video-length')}
            />
            <NavValue
              label="Video resolution"
              value={w.settings.videoResolution === '1080P' ? '1080p' : w.settings.videoResolution}
              onClick={() => nav('/camera/video-resolution')}
            />
            <Toggle
              label="HDR Photos"
              on={w.settings.hdrPhotos}
              onChange={(on) => dispatch({ type: 'SET_SETTING', key: 'hdrPhotos', on })}
            />
            <NavValue
              label="Top Shot"
              value={TOP_SHOT_LABEL[w.settings.topShot]}
              onClick={() => nav('/camera/top-shot')}
            />
            <NavValue
              label="Capture button"
              value={CAPTURE_BUTTON_LABEL[w.settings.captureButtonMode]}
              onClick={() => nav('/camera/capture-button')}
            />
            <NavValue
              label="Transfer settings"
              value={TRANSFER_LABEL[w.settings.transferMode]}
              onClick={() => nav('/camera/transfer-settings')}
            />
            <Toggle
              label="Capture preview notifications"
              sup="See captures as a phone notification"
              on={w.settings.capturePreviewNotifications}
              onChange={(on) => dispatch({ type: 'SET_SETTING', key: 'capturePreviewNotifications', on })}
            />
          </div>
          <div className="sgroup">
            {/* No destination screen exists for this in Figma either -- it's a
                deep-linked capture action, not a settings screen this app
                owns, same shape as Wi-Fi/Gemini/Support elsewhere. */}
            <div className="srow">
              <span className="ic">
                <IconScreenRecord />
              </span>
              <span className="txt">
                <span className="lbl">Record your view</span>
                <span className="sup">Capture a video of your view, including your glasses audio</span>
              </span>
            </div>
          </div>
        </>
      )
    }

    case 'gemini':
      return (
        <>
          <div className="sgroup">
            <div className="srow">
              <span className="ic">
                <IconVoiceMatch />
              </span>
              <span className="txt">
                <span className="lbl">Hey Google</span>
                <span className="sup">
                  Get help from Gemini by saying &ldquo;Hey Google&rdquo; while wearing your
                  glasses. Requires Voice Match so Google knows it&rsquo;s you.
                  {/* Deep link out (no screen this app owns), same inert shape
                      as Connect apps / All Gemini settings below. */}
                  <br />
                  <span style={{ textDecoration: 'underline' }}>Manage Voice Match</span>
                </span>
              </span>
              <Switch
                on={w.settings.geminiHeyGoogle}
                onChange={(on) => dispatch({ type: 'SET_SETTING', key: 'geminiHeyGoogle', on })}
                label="Hey Google"
              />
            </div>
            <IconNavRow
              Icon={IconVideocamAuto}
              label="Camera access for Gemini Live"
              sup="Choose how Gemini turns on your glasses’ camera to answer questions about your surroundings"
              onClick={() => nav('/gemini/camera-activation')}
            />
            {/* No screen this app owns -- opens Gemini's own connected-apps
                webview, same shape as Wi-Fi/Support elsewhere. */}
            <IconNavRow
              Icon={IconExtension}
              label="Connect apps to Gemini"
              sup="Supercharge Gemini by connecting to your apps and services"
            />
          </div>
          <div className="sgroup">
            {/* Deep-links to the full AGSA app settings -- "Not CA" per
                Figma's own annotation on this section. */}
            <IconNavRow Icon={IconSuggestion} label="All Gemini settings" />
          </div>
        </>
      )

    case 'apps':
      return <AppsBody />
    case 'notifications':
      return <NotificationsBody />
    case 'controls': {
      // A reference legend, not settings -- Figma's Controls screen (node
      // 3:69667) has no toggles or destinations, just what each gesture
      // does. Same non-interactive shape as Tips > LEDs.
      const TOUCHPAD_ROWS: { Icon: typeof IconTouchApp; label: string; sup: string }[] = [
        { Icon: IconTouchLong, label: 'Press and hold', sup: 'Gemini' },
        { Icon: IconTouchApp, label: 'Tap', sup: 'Basic actions e.g. confirm an action, answer calls, pause or resume audio' },
        { Icon: IconSwipeRight, label: 'Swipe forward', sup: 'Skip track or fast-forward 10 seconds in podcasts' },
        { Icon: IconSwipeLeft, label: 'Swipe backward', sup: 'Previous track or fast-forward 10 seconds in podcasts' },
        { Icon: IconSwipeRight, label: 'Two-finger swipe forward', sup: 'Increase volume' },
        { Icon: IconSwipeLeft, label: 'Two-finger swipe backward', sup: 'Lower volume' },
      ]
      const CAMERA_BUTTON_ROWS: { Icon: typeof IconTouchApp; label: string; sup: string }[] = [
        { Icon: IconTouchApp, label: 'Press', sup: 'Capture photo' },
        { Icon: IconTouchLong, label: 'Press and hold', sup: 'Capture video' },
      ]
      return (
        <>
          <div className="section-label">Touchpad</div>
          <div className="sgroup">
            {TOUCHPAD_ROWS.map((r, i) => (
              <div className="srow" key={i}>
                <span className="ic">
                  <r.Icon />
                </span>
                <span className="txt">
                  <span className="lbl">{r.label}</span>
                  <span className="sup">{r.sup}</span>
                </span>
              </div>
            ))}
          </div>
          <div className="section-label">Camera button</div>
          <div className="sgroup">
            {CAMERA_BUTTON_ROWS.map((r, i) => (
              <div className="srow" key={i}>
                <span className="ic">
                  <r.Icon />
                </span>
                <span className="txt">
                  <span className="lbl">{r.label}</span>
                  <span className="sup">{r.sup}</span>
                </span>
              </div>
            ))}
          </div>
        </>
      )
    }
    default:
      return <NotSpecified what="matching" />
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
  system: 'System',
  tips: 'Tips & Support',
}

export function SubScreen() {
  const { section = '' } = useParams()
  const nav = useNavigate()

  return (
    <>
      <AppBar title={TITLES[section] ?? 'Settings'} onBack={() => nav(-1)} />
      <div className="screen">
        <Body section={section} />
      </div>
    </>
  )
}
