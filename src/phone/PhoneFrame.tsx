/**
 * The companion app, in a phone.
 *
 * Routing is derived from world state, not from navigation history: the app
 * falls back to onboarding whenever there is nothing bonded. One rule covers
 * first run, a factory reset, and glasses claimed by another phone -- and none
 * of those three needs its own redirect.
 *
 * MemoryRouter, deliberately: the phone's navigation is its own and should not
 * touch the browser's address bar.
 *
 * The shell follows the spec board: "Your Glasses" is the root, and it is Home
 * and Settings fused into one list. The Gallery tab is OUR addition -- the
 * board reaches captures through a dismissible MEDIA alert on the root instead.
 * Both entry points exist here, so the tab can be dropped without stranding
 * the screen.
 */

import { useEffect } from 'react'
import {
  MemoryRouter,
  NavLink,
  Route,
  Routes,
  useLocation,
  useNavigate,
} from 'react-router-dom'
import { useSim } from '../sim/store'
import { fmtWallClock } from '../sim/clock'
import { NOTIF_APPS } from '../data/notifApps'
import { Gallery } from './screens/Gallery'
import { Glasses } from './screens/Glasses'
import { GlassesIOS } from './screens/GlassesIOS'
import { Pair } from './screens/Pair'
import {
  AspectRatioPicker,
  CaptureButtonPicker,
  TopShotPicker,
  TransferSettingsPicker,
  VideoLengthPicker,
  VideoResolutionPicker,
} from './screens/CameraSettings'
import {
  AspectRatioPickerIOS,
  CaptureButtonPickerIOS,
  TopShotPickerIOS,
  TransferSettingsPickerIOS,
  VideoLengthPickerIOS,
  VideoResolutionPickerIOS,
} from './screens/CameraSettingsIOS'
import { SpeechRatePicker } from './screens/AccessibilitySettings'
import { SpeechRatePickerIOS } from './screens/AccessibilitySettingsIOS'
import { TranslateInfo } from './screens/AppsSettings'
import { TranslateInfoIOS } from './screens/AppsSettingsIOS'
import { DevicesRoot } from './screens/DeviceManagement'
import { CameraActivationPicker } from './screens/GeminiSettings'
import { CameraActivationPickerIOS } from './screens/GeminiSettingsIOS'
import { AutoLockPicker, LedBrightnessPicker, OneUnlockDetail } from './screens/DeviceSettings'
import { AutoLockPickerIOS, LedBrightnessPickerIOS, OneUnlockDetailIOS } from './screens/DeviceSettingsIOS'
import { PauseAnnouncementsPicker } from './screens/NotificationSettings'
import { PauseAnnouncementsPickerIOS } from './screens/NotificationSettingsIOS'
import { SubScreen } from './screens/Sub'
import { SubScreenIOS } from './screens/SubIOS'
import { DeveloperOptions, PrivacyLegal, SystemRoot } from './screens/SystemSettings'
import { DeveloperOptionsIOS, PrivacyLegalIOS, SystemRootIOS } from './screens/SystemSettingsIOS'
import { TipsFeedback, TipsLeds, TipsRoot, TipsTutorial } from './screens/Tips'
import { TipsFeedbackIOS, TipsLedsIOS, TipsRootIOS } from './screens/TipsIOS'
import { Welcome } from './screens/Welcome'
import { usePlatform } from './platform'
import { HeadsUp, NotificationShade, PhoneNotifList, useShade } from './PhoneNotifications'
import { usePhoneTheme } from './theme'
import { IconBattery, IconGlasses, IconPhotos, IconWifi } from './ui/icons'

const ROOT = '/glasses'

function DerivedRoute() {
  const signedIn = useSim((s) => s.world.session.signedIn)
  const bonded = useSim((s) => s.world.bonded)
  const jumpTo = useSim((s) => s.world.jumpTo)
  const dispatch = useSim((s) => s.dispatch)
  const nav = useNavigate()
  const { pathname } = useLocation()

  useEffect(() => {
    // The rail's "Flows" list takes priority over the normal onboarding
    // redirect -- it already set whatever signedIn/bonded state the target
    // route needs (see reducer's JUMP_TO), so this is a plain navigate, not
    // a second thing to reconcile against.
    if (jumpTo) {
      nav(jumpTo, { replace: true })
      dispatch({ type: 'CLEAR_JUMP' })
      return
    }

    const onboarding = pathname === '/welcome' || pathname.startsWith('/pair')
    if (!signedIn) {
      if (pathname !== '/welcome') nav('/welcome', { replace: true })
    } else if (!bonded) {
      if (!pathname.startsWith('/pair')) nav('/pair', { replace: true })
    } else if (onboarding) {
      nav(ROOT, { replace: true })
    }
  }, [signedIn, bonded, jumpTo, pathname, nav, dispatch])

  return null
}

/** Cellular bars. Decorative -- the phone's own signal is not simulated. */
function Bars() {
  return (
    <svg width="17" height="12" viewBox="0 0 17 12" aria-hidden="true">
      {[0, 1, 2, 3].map((i) => (
        <rect
          key={i}
          x={i * 4.4}
          y={9 - i * 3}
          width="3"
          height={3 + i * 3}
          rx="1"
          fill="currentColor"
        />
      ))}
    </svg>
  )
}

function StatusBar() {
  const w = useSim((s) => s.world)
  const { pathname } = useLocation()
  const { hh, mm } = fmtWallClock(w.nowMs)
  const openShade = useShade((s) => s.set)

  // The Tutorial is a full-bleed dark takeover (Figma: Tutorial-Camera-Light,
  // node 3:69851) -- this bar is styled dark-on-cream and would be invisible
  // over it, so it sits out rather than pretend to match.
  if (pathname === '/tips/tutorial') return null

  return (
    // Pulling down from the top opens the shade, as on a real phone; a glasses
    // glyph beside the clock says the companion app has something posted.
    <button className="status-bar" onClick={() => openShade(true)} aria-label="Open notifications">
      <span className="clock">
        {hh}:{mm}
        {w.phoneNotifs.length > 0 && (
          <span className="notif-dot" aria-label={`${w.phoneNotifs.length} glasses notifications`}>
            <IconGlasses size={14} />
          </span>
        )}
      </span>
      <span className="icons">
        <Bars />
        <span className={w.phone.wifi ? '' : 'off'}>
          <IconWifi size={15} />
        </span>
        <IconBattery size={15} pct={86} />
      </span>
    </button>
  )
}

const WEEKDAY = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

/** Decorative lock glyph for the unlock affordance -- no icon library entry
 *  for it (icons.tsx has none), same local-SVG pattern as Bars() above. */
function IconLock(p: { size?: number }) {
  const s = p.size ?? 22
  return (
    <svg width={s} height={s} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <rect x="5" y="11" width="14" height="10" rx="2" stroke="currentColor" strokeWidth="2" />
      <path d="M8 11V7a4 4 0 0 1 8 0v4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  )
}

/**
 * The phone's own lock screen -- painted over whatever the app is doing
 * underneath, same as a real phone (locking never destroys nav state, it
 * just covers it). Exists specifically for the "phone locked, wearer only
 * has the glasses" scenario the notification composer's Send sets up
 * (GroupPanel.tsx): here is what the wearer is choosing NOT to look at when
 * they instead learn about a message through Gemini and a touchpad tap.
 *
 * Styled from the companion app's own --md-* tokens (phone.css), not the
 * reference tool's blue-purple gradient -- that gradient belongs to an
 * unrelated internal tool with its own visual system; Jinju's lock screen
 * should look like the rest of Jinju.
 */
function LockScreen() {
  const w = useSim((s) => s.world)
  const d = useSim((s) => s.dispatch)
  const { hh, mm } = fmtWallClock(w.nowMs)
  const day = WEEKDAY[Math.floor(w.nowMs / 86_400_000) % 7]
  const mode = w.phone.lockScreenNotifs

  return (
    <div className="lock-screen">
      <div className="lock-clock">
        {hh}:{mm}
      </div>
      <div className="lock-date">{day}</div>

      {/* The phone's own "Notifications on lock screen" setting -- the same one
          locked glasses follow (p21), so phone and glasses never disagree about
          what's private. NONE hides everything; PRIVATE keeps the app but hides
          who and what. Glasses system alerts aren't personal content, so only
          NONE hides them. */}
      {mode !== 'NONE' && (w.notifications.length > 0 || w.phoneNotifs.length > 0) && (
        <div className="lock-notifs">
          {/* System notifications from the glasses app first: they are about
              the device itself, and the list is newest-first within each. */}
          <PhoneNotifList />
          {w.notifications.slice(0, 4).map((n) => {
            const app = NOTIF_APPS.find((a) => a.key === n.app)
            return (
              <div className="lock-notif-card" key={n.id}>
                <span className="lock-notif-icon">
                  {app && <img src={`${import.meta.env.BASE_URL}app-icons/${app.icon}.png`} alt="" />}
                </span>
                <span className="lock-notif-body">
                  <span className="lock-notif-sender">{mode === 'PRIVATE' ? app?.label : n.sender}</span>
                  <span className="lock-notif-msg">{mode === 'PRIVATE' ? 'Contents hidden' : n.message}</span>
                </span>
              </div>
            )
          })}
        </div>
      )}

      <button
        className="lock-unlock-btn"
        onClick={() => d({ type: 'SET_PHONE_UNLOCKED', on: true })}
        aria-label="Unlock"
      >
        <IconLock />
      </button>
      <div className="lock-hint">Press the unlock icon to open</div>
    </div>
  )
}

/** The root's own header. Sub-screens draw their own app bar with a back arrow. */
function TopBar() {
  return (
    <div className="topbar">
      <h1>Your Glasses</h1>
      <button className="avatar" data-initial="A" aria-label="Account" />
    </div>
  )
}

/** GAP, not Figma: see the `.tabs` comment in phone.css -- this persistent
 *  bar has no basis in the real design (Home has no bottom nav anywhere in
 *  the file), kept as a deliberate workbench convenience so Gallery stays
 *  reachable, sized to the M3 Navigation Bar spec since there's no Figma
 *  nav-bar component to match instead. */
function Tabs() {
  const bonded = useSim((s) => s.world.bonded)
  const onGlasses = useSim((s) => s.world.media.filter((m) => m.location === 'GLASSES').length)
  const { pathname } = useLocation()
  if (!bonded || pathname === '/tips/tutorial') return null

  const cls = ({ isActive }: { isActive: boolean }) => (isActive ? 'on' : '')

  return (
    <nav className="tabs">
      <NavLink to={ROOT} className={cls}>
        <span className="ind">
          <IconGlasses size={24} />
        </span>
        Glasses
      </NavLink>
      <NavLink to="/gallery" className={cls}>
        <span className="ind">
          <IconPhotos size={24} />
          {onGlasses > 0 && (
            <span className="badge" aria-hidden="true">
              {onGlasses}
            </span>
          )}
        </span>
        Gallery
        {onGlasses > 0 && (
          <span className="sr-only">, {onGlasses} waiting to import</span>
        )}
      </NavLink>
    </nav>
  )
}

/** The root gets a centred title; onboarding and sub-screens supply their own.
 *  iOS's Home screen (GlassesIOS) draws its own large-title nav bar. */
function Chrome() {
  const { pathname } = useLocation()
  const platform = usePlatform((s) => s.platform)
  return pathname === ROOT && platform === 'android' ? <TopBar /> : null
}

/** Sub-screens (apps/notifications/gemini/device/camera/controls/
 *  accessibility) branch by platform, same as the root -- see
 *  SubIOS.tsx's header for exactly what's covered vs what still falls
 *  through to Android (picker/detail screens one level deeper). */
function SubScreenByPlatform() {
  const platform = usePlatform((s) => s.platform)
  return platform === 'ios' ? <SubScreenIOS /> : <SubScreen />
}

function SystemRootByPlatform() {
  const platform = usePlatform((s) => s.platform)
  return platform === 'ios' ? <SystemRootIOS /> : <SystemRoot />
}

function TipsRootByPlatform() {
  const platform = usePlatform((s) => s.platform)
  return platform === 'ios' ? <TipsRootIOS /> : <TipsRoot />
}

/** Every deeper picker/detail screen, same by-platform pattern -- see
 *  each *IOS.tsx file's own header for what's reused vs rebuilt.
 *  TipsTutorial has no entry here on purpose: it's a full-bleed dark
 *  takeover with no chrome to differentiate, shared as-is by both
 *  platforms rather than duplicated. */
function TipsLedsByPlatform() {
  const platform = usePlatform((s) => s.platform)
  return platform === 'ios' ? <TipsLedsIOS /> : <TipsLeds />
}
function TipsFeedbackByPlatform() {
  const platform = usePlatform((s) => s.platform)
  return platform === 'ios' ? <TipsFeedbackIOS /> : <TipsFeedback />
}
function SpeechRatePickerByPlatform() {
  const platform = usePlatform((s) => s.platform)
  return platform === 'ios' ? <SpeechRatePickerIOS /> : <SpeechRatePicker />
}
function TranslateInfoByPlatform() {
  const platform = usePlatform((s) => s.platform)
  return platform === 'ios' ? <TranslateInfoIOS /> : <TranslateInfo />
}
function CameraActivationPickerByPlatform() {
  const platform = usePlatform((s) => s.platform)
  return platform === 'ios' ? <CameraActivationPickerIOS /> : <CameraActivationPicker />
}
function LedBrightnessPickerByPlatform() {
  const platform = usePlatform((s) => s.platform)
  return platform === 'ios' ? <LedBrightnessPickerIOS /> : <LedBrightnessPicker />
}
function AutoLockPickerByPlatform() {
  const platform = usePlatform((s) => s.platform)
  return platform === 'ios' ? <AutoLockPickerIOS /> : <AutoLockPicker />
}
function OneUnlockDetailByPlatform() {
  const platform = usePlatform((s) => s.platform)
  return platform === 'ios' ? <OneUnlockDetailIOS /> : <OneUnlockDetail />
}
function AspectRatioPickerByPlatform() {
  const platform = usePlatform((s) => s.platform)
  return platform === 'ios' ? <AspectRatioPickerIOS /> : <AspectRatioPicker />
}
function VideoLengthPickerByPlatform() {
  const platform = usePlatform((s) => s.platform)
  return platform === 'ios' ? <VideoLengthPickerIOS /> : <VideoLengthPicker />
}
function VideoResolutionPickerByPlatform() {
  const platform = usePlatform((s) => s.platform)
  return platform === 'ios' ? <VideoResolutionPickerIOS /> : <VideoResolutionPicker />
}
function TopShotPickerByPlatform() {
  const platform = usePlatform((s) => s.platform)
  return platform === 'ios' ? <TopShotPickerIOS /> : <TopShotPicker />
}
function CaptureButtonPickerByPlatform() {
  const platform = usePlatform((s) => s.platform)
  return platform === 'ios' ? <CaptureButtonPickerIOS /> : <CaptureButtonPicker />
}
function TransferSettingsPickerByPlatform() {
  const platform = usePlatform((s) => s.platform)
  return platform === 'ios' ? <TransferSettingsPickerIOS /> : <TransferSettingsPicker />
}
function PauseAnnouncementsPickerByPlatform() {
  const platform = usePlatform((s) => s.platform)
  return platform === 'ios' ? <PauseAnnouncementsPickerIOS /> : <PauseAnnouncementsPicker />
}
function PrivacyLegalByPlatform() {
  const platform = usePlatform((s) => s.platform)
  return platform === 'ios' ? <PrivacyLegalIOS /> : <PrivacyLegal />
}
function DeveloperOptionsByPlatform() {
  const platform = usePlatform((s) => s.platform)
  return platform === 'ios' ? <DeveloperOptionsIOS /> : <DeveloperOptions />
}

export function PhoneFrame() {
  const dark = usePhoneTheme((s) => s.dark)
  const platform = usePlatform((s) => s.platform)
  const unlocked = useSim((s) => s.world.phone.unlocked)
  return (
    <div className="phone" data-theme={dark ? 'dark' : undefined} data-platform={platform}>
      <div className="phone-screen">
        <MemoryRouter initialEntries={['/welcome']}>
          {/* Inside the router so a tapped notification can open the app. */}
          {!unlocked && <LockScreen />}
          <HeadsUp />
          <NotificationShade />
          <DerivedRoute />
          <StatusBar />
          <Chrome />
          <Routes>
            <Route path="/welcome" element={<Welcome />} />
            <Route path="/pair" element={<Pair />} />
            <Route path={ROOT} element={platform === 'ios' ? <GlassesIOS /> : <Glasses />} />
            <Route path="/gallery" element={<Gallery />} />
            <Route path="/tips" element={<TipsRootByPlatform />} />
            <Route path="/tips/leds" element={<TipsLedsByPlatform />} />
            <Route path="/tips/tutorial" element={<TipsTutorial />} />
            <Route path="/tips/feedback" element={<TipsFeedbackByPlatform />} />
            <Route path="/accessibility/speech-rate" element={<SpeechRatePickerByPlatform />} />
            <Route path="/apps/translate" element={<TranslateInfoByPlatform />} />
            <Route path="/devices" element={<DevicesRoot />} />
            <Route path="/gemini/camera-activation" element={<CameraActivationPickerByPlatform />} />
            <Route path="/device/led-brightness" element={<LedBrightnessPickerByPlatform />} />
            <Route path="/device/auto-lock" element={<AutoLockPickerByPlatform />} />
            <Route path="/device/one-unlock" element={<OneUnlockDetailByPlatform />} />
            <Route path="/camera/aspect-ratio" element={<AspectRatioPickerByPlatform />} />
            <Route path="/camera/video-length" element={<VideoLengthPickerByPlatform />} />
            <Route path="/camera/video-resolution" element={<VideoResolutionPickerByPlatform />} />
            <Route path="/camera/top-shot" element={<TopShotPickerByPlatform />} />
            <Route path="/camera/capture-button" element={<CaptureButtonPickerByPlatform />} />
            <Route path="/camera/transfer-settings" element={<TransferSettingsPickerByPlatform />} />
            <Route path="/notifications/pause" element={<PauseAnnouncementsPickerByPlatform />} />
            <Route path="/system" element={<SystemRootByPlatform />} />
            <Route path="/system/privacy" element={<PrivacyLegalByPlatform />} />
            <Route path="/system/developer" element={<DeveloperOptionsByPlatform />} />
            <Route path="/:section" element={<SubScreenByPlatform />} />
            <Route path="*" element={<Glasses />} />
          </Routes>
          <Tabs />
          <div className="home-indicator" />
        </MemoryRouter>
      </div>
    </div>
  )
}
