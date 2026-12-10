/**
 * The icon set.
 *
 * Hand-drawn rather than pulled from Material Symbols, because the font is a
 * network dependency this app does not have -- and a missing icon font fails
 * silently as a row of empty boxes, which is the worst possible failure for a
 * list whose rows are identified by their icon.
 *
 * Row icons are 24x24 on a common grid so they sit optically level down the
 * list. Mostly stroke, with two deliberate exceptions the reference set also
 * makes solid: the assistant's star and the glasses, which are brand marks
 * rather than controls and read as too faint in outline.
 *
 * Severity badges are a separate family: filled shape, white glyph. The SHAPE
 * carries the meaning -- a triangle is not a circle at any level of colour
 * vision -- which matters here more than in most products, because this app's
 * whole vocabulary is inherited from coloured hardware LEDs.
 */

import type { ReactNode, SVGProps } from 'react'

type P = SVGProps<SVGSVGElement> & { size?: number }

function Svg({ size = 24, children, ...rest }: P) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.7}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      {...rest}
    >
      {children}
    </svg>
  )
}

/* ---------- row icons, in the order the root list uses them ---------- */

export const IconApps = (p: P) => (
  <Svg {...p}>
    {[5.6, 12, 18.4].map((y) =>
      [5.6, 12, 18.4].map((x) => (
        <rect
          key={`${x}-${y}`}
          x={x - 1.5}
          y={y - 1.5}
          width={3}
          height={3}
          rx={1}
          fill="currentColor"
          stroke="none"
        />
      )),
    )}
  </Svg>
)

export const IconBell = (p: P) => (
  <Svg {...p}>
    <path d="M6.1 9.4a5.9 5.9 0 1 1 11.8 0c0 3.2.7 5 1.5 6.1.4.5 0 1.3-.7 1.3H5.3c-.7 0-1.1-.8-.7-1.3.8-1.1 1.5-2.9 1.5-6.1Z" />
    <path d="M9.9 19.7a2.3 2.3 0 0 0 4.2 0" />
  </Svg>
)

/** IconBell, slashed -- the "announcements paused" state, same convention as IconBluetoothOff. */
export const IconBellOff = (p: P) => (
  <Svg {...p} strokeWidth={1.9}>
    <path d="M6.1 9.4a5.9 5.9 0 0 1 8.6-5.2M17.9 15.5c-.4-1.1-.9-2.8-.9-6.1 0-.5-.1-1-.2-1.5" />
    <path d="M6.5 12.3c-.2.9-.5 1.7-1 2.4-.4.5 0 1.3.7 1.3h9.9M9.9 19.7a2.3 2.3 0 0 0 4.2 0" />
    <path d="M3.4 3.4l17.2 17.2" />
  </Svg>
)

/** The assistant's four-point star. Solid, as in the reference. */
export const IconGemini = (p: P) => (
  <Svg {...p}>
    <path
      d="M12 1.8c.42 4.86 5.32 9.76 10.2 10.2-4.88.42-9.78 5.32-10.2 10.2-.42-4.88-5.32-9.78-10.2-10.2 4.88-.44 9.78-5.34 10.2-10.2Z"
      fill="currentColor"
      stroke="none"
    />
  </Svg>
)

/** The device itself: two lenses and a bridge. Solid, as in the reference. */
export const IconGlasses = (p: P) => (
  <Svg {...p}>
    <path
      d="M2.4 9.1h8.1c.5 0 .9.35 1 .82.33.13.67.13 1 0 .1-.47.5-.82 1-.82h8.1c.36 0 .58.4.38.7l-.72 1.1c-.13.2-.2.42-.24.65l-.2 1.35a3.05 3.05 0 0 1-3.02 2.6h-1.34a3.05 3.05 0 0 1-3.02-2.6l-.13-.9a3.6 3.6 0 0 0-.24-.9 3.6 3.6 0 0 0-.24.9l-.13.9a3.05 3.05 0 0 1-3.02 2.6H6.34a3.05 3.05 0 0 1-3.02-2.6l-.2-1.35a1.9 1.9 0 0 0-.24-.65l-.72-1.1c-.2-.3.02-.7.38-.7Z"
      fill="currentColor"
      stroke="none"
    />
  </Svg>
)

export const IconCamera = (p: P) => (
  <Svg {...p}>
    <path d="M3.2 8.7h2.5l1.5-2.3h9.6l1.5 2.3h2.5a1 1 0 0 1 1 1v7.9a1 1 0 0 1-1 1H3.2a1 1 0 0 1-1-1V9.7a1 1 0 0 1 1-1Z" />
    <circle cx="12" cy="13.4" r="3.3" />
  </Svg>
)

/** The touchpad gesture: a fingertip on the temple. */
export const IconControls = (p: P) => (
  <Svg {...p}>
    <path d="M9.1 11.4V5.7a1.65 1.65 0 0 1 3.3 0v7.1" />
    <path d="M12.4 10.6a1.55 1.55 0 0 1 3.1 0v1.1" />
    <path d="M15.5 11.4a1.55 1.55 0 0 1 3.1 0v3.3a5.9 5.9 0 0 1-5.9 5.9h-1.2a4.9 4.9 0 0 1-3.72-1.72l-2.6-3.05a1.55 1.55 0 0 1 2.24-2.13l1.68 1.5" />
  </Svg>
)

export const IconAccessibility = (p: P) => (
  <Svg {...p}>
    <circle cx="12" cy="4.5" r="1.85" fill="currentColor" stroke="none" />
    <path d="M4 8.6c2.55.9 5.25 1.35 8 1.35S17.45 9.5 20 8.6" />
    <path d="M12 9.95v4.1M12 14.05l-2.5 6.3M12 14.05l2.5 6.3" />
  </Svg>
)

export const IconSystem = (p: P) => (
  <Svg {...p}>
    <circle cx="12" cy="12" r="3" />
    <path d="M12 2.7v2.1M12 19.2v2.1M21.3 12h-2.1M4.8 12H2.7M18.6 5.4 17.1 6.9M6.9 17.1 5.4 18.6M18.6 18.6 17.1 17.1M6.9 6.9 5.4 5.4" />
  </Svg>
)

export const IconInfo = (p: P) => (
  <Svg {...p}>
    <circle cx="12" cy="12" r="9.1" />
    <path d="M12 11v5.3" />
    <circle cx="12" cy="7.95" r="1.05" fill="currentColor" stroke="none" />
  </Svg>
)

/* ---------- Tips & Support row icons (tour / light_mode / mail / support) ---------- */

export const IconTour = (p: P) => (
  <Svg {...p}>
    <path d="M6 3.5v17" strokeLinecap="round" />
    <path d="M6 4.2h10.3c.9 0 1.35 1.1.72 1.73L14 9l3.02 3.07c.63.63.18 1.73-.72 1.73H6" strokeLinejoin="round" />
  </Svg>
)

export const IconLightMode = (p: P) => (
  <Svg {...p}>
    <circle cx="12" cy="12" r="4.3" />
    <path d="M12 2.7v2.4M12 18.9v2.4M21.3 12h-2.4M5.1 12H2.7M18.6 5.4l-1.7 1.7M7.1 16.9l-1.7 1.7M18.6 18.6l-1.7-1.7M7.1 7.1 5.4 5.4" strokeLinecap="round" />
  </Svg>
)

export const IconMail = (p: P) => (
  <Svg {...p}>
    <rect x="2.8" y="5.2" width="18.4" height="13.6" rx="2.4" />
    <path d="m3.6 6.3 7.8 6.3a1 1 0 0 0 1.2 0l7.8-6.3" strokeLinejoin="round" />
  </Svg>
)

export const IconSupport = (p: P) => (
  <Svg {...p}>
    <circle cx="12" cy="12" r="9.1" />
    <circle cx="12" cy="12" r="3.6" />
    <path d="m5.9 5.9 3.7 3.7M18.1 5.9l-3.7 3.7M5.9 18.1l3.7-3.7M18.1 18.1l-3.7-3.7" />
  </Svg>
)

/* ---------- System row icons ---------- */

export const IconShield = (p: P) => (
  <Svg {...p}>
    <path d="M12 2.8 4.5 5.6v5.6c0 5 3.2 8.6 7.5 10 4.3-1.4 7.5-5 7.5-10V5.6L12 2.8Z" strokeLinejoin="round" />
  </Svg>
)

export const IconPin = (p: P) => (
  <Svg {...p}>
    <path d="M12 21.5s7-6.4 7-12A7 7 0 0 0 5 9.5c0 5.6 7 12 7 12Z" strokeLinejoin="round" />
    <circle cx="12" cy="9.5" r="2.3" />
  </Svg>
)

export const IconDownload = (p: P) => (
  <Svg {...p}>
    <path d="M12 3.5v11.5M7.6 11l4.4 4.4L16.4 11" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M4.5 17.5v1.7a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2v-1.7" strokeLinecap="round" />
  </Svg>
)

export const IconCellular = (p: P) => (
  <Svg {...p}>
    <path d="M4 20V4l16 16" strokeLinejoin="round" />
    <path d="M9.2 20v-6M13.6 20v-9.5M18 20V4" strokeLinecap="round" />
  </Svg>
)

export const IconUnpair = (p: P) => (
  <Svg {...p}>
    <path d="M4 9.5h5.2L12 5l2.8 4.5H20" strokeLinejoin="round" />
    <path d="M4 9.5v6.5a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9.5" strokeLinejoin="round" />
    <path d="M9 14.5h6" strokeLinecap="round" />
  </Svg>
)

export const IconRestore = (p: P) => (
  <Svg {...p}>
    <path d="M4 12a8 8 0 1 1 2.3 5.6" strokeLinecap="round" />
    <path d="M4 17v-4.5h4.5" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M12 8.3V12l2.6 1.6" strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
)

export const IconDeveloper = (p: P) => (
  <Svg {...p}>
    <path d="m9 8-4.3 4L9 16M15 8l4.3 4L15 16" strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
)

/* ---------- navigation + chrome ---------- */

export const IconChevron = (p: P) => (
  <Svg {...p}>
    <path d="m9.5 5.5 6.5 6.5-6.5 6.5" />
  </Svg>
)

export const IconCheck = (p: P) => (
  <Svg {...p}>
    <path d="m5 12.5 4.5 4.5L19 7" />
  </Svg>
)

/* ---------- Gemini settings row icons ---------- */

/** "Hey Google" row: a speech bubble with a small check, standing in for
 *  Material's voice_match glyph. */
export const IconVoiceMatch = (p: P) => (
  <Svg {...p}>
    <path d="M4 5.6h16v10.1H9.2L5.4 19v-3.3H4Z" />
    <path d="m8.5 10.7 2 2 4-4.2" />
  </Svg>
)

/** Camera access row: camera body + a small spark for "auto". */
export const IconVideocamAuto = (p: P) => (
  <Svg {...p}>
    <rect x="2.5" y="6.5" width="12" height="10" rx="2" />
    <path d="M14.5 10.2 20 7.4v8.2l-5.5-2.8Z" />
    <path d="M18.2 2.5c.2 1.6 1.5 2.9 3.1 3.1-1.6.2-2.9 1.5-3.1 3.1-.2-1.6-1.5-2.9-3.1-3.1 1.6-.2 2.9-1.5 3.1-3.1Z" fill="currentColor" stroke="none" />
  </Svg>
)

/** Connect apps row: the classic browser-extension puzzle piece. */
export const IconExtension = (p: P) => (
  <Svg {...p}>
    <path d="M9.3 4.2h4.3v2.15a1.75 1.75 0 1 0 0 3.5V12h2.15a1.75 1.75 0 1 1 0 3.5H13.6v2.15a1.75 1.75 0 1 1-3.5 0V15.5H8v2.15a1.75 1.75 0 1 1-3.5 0V12H6.65a1.75 1.75 0 1 0 0-3.5V6.35a1.75 1.75 0 0 1 1.75-1.75h.9Z" />
  </Svg>
)

/** All Gemini settings row: gear + spark, same "smart settings" idea as
 *  Material's settings_suggestion. */
export const IconSuggestion = (p: P) => (
  <Svg {...p}>
    <circle cx="10.5" cy="13.5" r="3" />
    <path d="M10.5 5.4v2.1M10.5 18.9v1.6M17.2 13.5h-1.9M5.2 13.5H3.6M15.5 8.5l-1.3 1.3M6.8 18.2l1.3-1.3M15.5 18.5l-1.3-1.3M6.8 8.8l1.3 1.3" />
    <path d="M19.4 3.8c.16 1.28 1.17 2.29 2.45 2.45-1.28.16-2.29 1.17-2.45 2.45-.16-1.28-1.17-2.29-2.45-2.45 1.28-.16 2.29-1.17 2.45-2.45Z" fill="currentColor" stroke="none" />
  </Svg>
)

/* ---------- Controls legend row icons ---------- */

/** A single tap -- fingertip with a small ripple ring. */
export const IconTouchApp = (p: P) => (
  <Svg {...p}>
    <path d="M9.2 12.6V5.9a1.5 1.5 0 0 1 3 0v6" />
    <path d="M12.2 11.8a1.4 1.4 0 0 1 2.8 0v1" />
    <path d="M15 12.6a1.4 1.4 0 0 1 2.8 0v3a5.3 5.3 0 0 1-5.3 5.3h-1.1a4.4 4.4 0 0 1-3.35-1.55l-2.34-2.75a1.4 1.4 0 0 1 2.02-1.92l1.5 1.35" />
  </Svg>
)

/** Press and hold -- the same fingertip, ringed to show duration. */
export const IconTouchLong = (p: P) => (
  <Svg {...p}>
    <path d="M9.2 12.6V5.9a1.5 1.5 0 0 1 3 0v6" />
    <path d="M12.2 11.8a1.4 1.4 0 0 1 2.8 0v1" />
    <path d="M15 12.6a1.4 1.4 0 0 1 2.8 0v3a5.3 5.3 0 0 1-5.3 5.3h-1.1a4.4 4.4 0 0 1-3.35-1.55l-2.34-2.75a1.4 1.4 0 0 1 2.02-1.92l1.5 1.35" />
    <circle cx="10.7" cy="12" r="9.4" strokeDasharray="2.4 3.4" />
  </Svg>
)

/** Swipe right -- an arrow riding a curved trail. */
export const IconSwipeRight = (p: P) => (
  <Svg {...p}>
    <path d="M3.5 12c3-3.6 7-5.4 11.5-5.4" />
    <path d="m12 4.1 3 2.5-3 2.5" />
    <path d="M3.5 16.4c3 2.2 6.6 3.3 10.3 3.1" />
  </Svg>
)

/** Swipe left -- the mirror of swipe right. */
export const IconSwipeLeft = (p: P) => (
  <Svg {...p}>
    <path d="M20.5 12c-3-3.6-7-5.4-11.5-5.4" />
    <path d="m12 4.1-3 2.5 3 2.5" />
    <path d="M20.5 16.4c-3 2.2-6.6 3.3-10.3 3.1" />
  </Svg>
)

/* ---------- Apps row icons ---------- */

/** Play Store row: a rounded play triangle, standing in for play_prism. */
export const IconPlayStore = (p: P) => (
  <Svg {...p}>
    <path d="M6 4.2v15.6a1 1 0 0 0 1.5.87l13.2-7.8a1 1 0 0 0 0-1.74L7.5 3.33A1 1 0 0 0 6 4.2Z" />
  </Svg>
)

/** Live translate card: two speech bubbles trading places, standing in for
 *  Material's translate glyph. */
export const IconTranslate = (p: P) => (
  <Svg {...p}>
    <path d="M3.5 5.8h9v6.3h-4.6L5.8 14v-1.9H3.5Z" />
    <path d="M11.5 11.9h9v6.3h-2.3V20l-2.4-1.8h-4.3Z" />
  </Svg>
)

/* ---------- Multiple Devices row icons ---------- */

export const IconAdd = (p: P) => (
  <Svg {...p}>
    <path d="M12 4.5v15M4.5 12h15" />
  </Svg>
)

/** The per-device "manage" button on the Your glasses screen. */
export const IconLink = (p: P) => (
  <Svg {...p}>
    <path d="M9.5 14.5 14.5 9.5" />
    <path d="M11 6.5h2.5a4 4 0 0 1 0 8H11" />
    <path d="M13 17.5h-2.5a4 4 0 0 1 0-8H13" />
  </Svg>
)

export const IconScreenRecord = (p: P) => (
  <Svg {...p}>
    <rect x="2.8" y="4.5" width="18.4" height="13" rx="2.3" />
    <circle cx="12" cy="11" r="3" fill="currentColor" stroke="none" />
    <path d="M8.5 20h7" />
  </Svg>
)

export const IconBack = (p: P) => (
  <Svg {...p}>
    <path d="M20 12H4" />
    <path d="m10.5 5.5-6.5 6.5 6.5 6.5" />
  </Svg>
)

export const IconClose = (p: P) => (
  <Svg {...p}>
    <path d="M6 6l12 12M18 6 6 18" />
  </Svg>
)

export const IconPhotos = (p: P) => (
  <Svg {...p}>
    <rect x="3" y="4.5" width="18" height="15" rx="2.4" />
    <circle cx="8.4" cy="9.6" r="1.65" />
    <path d="m3.6 17.3 4.6-4.2a2 2 0 0 1 2.7 0l3.1 2.9 1.7-1.55a2 2 0 0 1 2.7 0l1.9 1.75" />
  </Svg>
)

export const IconVideo = (p: P) => (
  <Svg {...p}>
    <rect x="2.6" y="6" width="13" height="12" rx="2.4" />
    <path d="m15.6 11 5.8-3.2v8.4L15.6 13Z" />
  </Svg>
)

/* ---------- status line ---------- */

export const IconBluetooth = (p: P) => (
  <Svg {...p} strokeWidth={1.9}>
    <path d="m7 7.7 10 8.6L12 20.6V3.4l5 4.3-10 8.6" />
  </Svg>
)

export const IconWifi = (p: P) => (
  <Svg {...p}>
    <path d="M2.6 9.2a14 14 0 0 1 18.8 0" />
    <path d="M6 12.6a9.2 9.2 0 0 1 12 0" />
    <path d="M9.3 16a4.5 4.5 0 0 1 5.4 0" />
    <circle cx="12" cy="19.3" r="1.15" fill="currentColor" stroke="none" />
  </Svg>
)

export const IconBluetoothOff = (p: P) => (
  <Svg {...p} strokeWidth={1.9}>
    <path d="m7 7.7 10 8.6L12 20.6v-6.9M12 10.1V3.4l5 4.3-2.6 2.2" />
    <path d="M3.4 3.4l17.2 17.2" />
  </Svg>
)

/** Lightning bolt, shown in place of the battery glyph while charging. */
export const IconCharging = (p: P) => (
  <Svg {...p}>
    <path d="M13.2 2.4 5.4 13.3h5.3l-.9 8.3 7.8-10.9h-5.3l.9-8.3Z" fill="currentColor" stroke="none" />
  </Svg>
)

/** The shared outline every battery glyph below draws its content into. */
function BatteryBody({ children }: { children?: ReactNode }) {
  return (
    <>
      <rect x="7.6" y="4.6" width="8.8" height="16.2" rx="2.2" strokeWidth={1.6} />
      <path d="M10.2 4.6V3.4a1 1 0 0 1 1-1h1.6a1 1 0 0 1 1 1v1.2" strokeWidth={1.6} />
      {children}
    </>
  )
}

/**
 * Battery, in discrete steps -- Figma's own status-line icon is a named
 * Material glyph per tier (battery_0_bar ... battery_6_bar, battery_full),
 * not a smoothly-filling shape; snapping to 8 steps here is this app's
 * hand-drawn equivalent of that (Material Symbols isn't a font this app
 * loads -- see the icon set's own header comment). Checked against Figma's
 * Battery-0 (0%) and Battery-1/2 (10%, identical in Figma itself) directly.
 */
export function IconBattery({ pct = 100, ...p }: P & { pct?: number }) {
  const tier = Math.max(0, Math.min(7, Math.floor(Math.max(0, Math.min(100, pct)) / 12.5)))
  const h = (tier / 7) * 11.4
  return (
    <Svg {...p}>
      <BatteryBody>
        {tier > 0 && <rect x="9.1" y={19.3 - h} width="5.8" height={h} rx="1" fill="currentColor" stroke="none" />}
      </BatteryBody>
    </Svg>
  )
}

/**
 * Home's "Unknown" battery state (battery_unknown, node 3:69953) -- connected,
 * but no telemetry has landed yet. Outline only, a "?" where the fill goes,
 * never a percentage: showing 0% here would be a real reading this app
 * doesn't have.
 */
export function IconBatteryUnknown(p: P) {
  return (
    <Svg {...p}>
      <BatteryBody>
        <text x="12" y="16.6" textAnchor="middle" fontSize="7.5" fill="currentColor" stroke="none" fontFamily="ui-sans-serif, system-ui">
          ?
        </text>
      </BatteryBody>
    </Svg>
  )
}

/**
 * Home's "Alert" battery state (battery_alert, node 3:69963). Figma tints
 * only this icon red (#9f442b) -- the row and the percentage text next to
 * it stay the default color, confirmed against the Alert variant directly.
 * Callers apply that color via style/className on this icon alone, same as
 * Figma, not on the row.
 */
export function IconBatteryAlert(p: P) {
  return (
    <Svg {...p}>
      <BatteryBody>
        <path d="M12 8.4v4.6" strokeWidth={1.6} strokeLinecap="round" />
        <circle cx="12" cy="15.6" r="0.9" fill="currentColor" stroke="none" />
      </BatteryBody>
    </Svg>
  )
}

/* ---------- the hero placeholder ----------
   Shown instead of the product shot whenever the glasses are not connected.
   A dashed outline says "your glasses belong here and they are not here"
   without ever showing a device in a state it is not in. */

/**
 * The disconnected/searching placeholder. This used to be a hand-drawn dashed
 * approximation; it is now Figma's actual asset (Home/Glasses Status/
 * Disconnected, node 7:129176 -- "Layer_1_copy"), exported once to
 * public/glasses-outline.svg and reused everywhere this state appears,
 * rather than redrawn per screen. Real intrinsic ratio (280.5 x 92.4), so
 * only width is set and height follows -- forcing both would distort it.
 */
export function GlassesOutline({ size = 236 }: { size?: number }) {
  return (
    <img
      src={`${import.meta.env.BASE_URL}glasses-outline.svg`}
      alt=""
      width={size}
      style={{ height: 'auto', display: 'block' }}
    />
  )
}

/* ---------- severity badges ----------
   Filled shape + white glyph, per the spec's alert board. */

/**
 * Two badge families, matching Figma exactly (checked against the Critical,
 * Warning, Info, Failure and Success variants directly, node 7:129382-386):
 * CRITICAL/WARNING/INFO sit on a light container tint with a dark icon;
 * FAILURE/SUCCESS are the solid hue with a white icon. Shape still carries
 * meaning within each family -- colour alone is not how this app tells
 * severities apart (this app's whole vocabulary is inherited from coloured
 * hardware LEDs) -- but Figma reuses one "info" glyph for both WARNING and
 * INFO, which would erase that; WARNING keeps its own exclamation mark.
 */
export function SeverityBadge({
  severity,
  size = 22,
}: {
  severity: 'CRITICAL' | 'WARNING' | 'FAILURE' | 'INFO' | 'SUCCESS'
  size?: number
}) {
  const common = { width: size, height: size, viewBox: '0 0 24 24', 'aria-hidden': true as const }

  if (severity === 'CRITICAL') {
    return (
      <svg {...common} fill="none">
        <circle cx="12" cy="12" r="10" fill="var(--md-critical-container)" />
        <g transform="translate(12 12) scale(0.62) translate(-12 -13.4)">
          <path
            d="M10.28 3.2a2 2 0 0 1 3.44 0l8.4 14.6a2 2 0 0 1-1.72 3H3.6a2 2 0 0 1-1.72-3l8.4-14.6Z"
            fill="var(--md-on-critical-container)"
          />
          <path d="M12 9v4.6" stroke="var(--md-critical-container)" strokeWidth="2" strokeLinecap="round" />
          <circle cx="12" cy="17" r="1.2" fill="var(--md-critical-container)" />
        </g>
      </svg>
    )
  }

  if (severity === 'WARNING') {
    return (
      <svg {...common} fill="none">
        <circle cx="12" cy="12" r="10" fill="var(--md-warning-container)" />
        <path d="M12 7.4v6" stroke="var(--md-on-warning-container)" strokeWidth="2" strokeLinecap="round" />
        <circle cx="12" cy="16.6" r="1.2" fill="var(--md-on-warning-container)" />
      </svg>
    )
  }

  if (severity === 'INFO') {
    return (
      <svg {...common} fill="none">
        <circle cx="12" cy="12" r="10" fill="var(--md-info-container)" />
        <path d="M12 11.2v6" stroke="var(--md-on-info-container)" strokeWidth="2" strokeLinecap="round" />
        <circle cx="12" cy="7.6" r="1.2" fill="var(--md-on-info-container)" />
      </svg>
    )
  }

  const fill = severity === 'FAILURE' ? 'var(--md-critical)' : 'var(--md-success)'

  return (
    <svg {...common} fill="none">
      <circle cx="12" cy="12" r="10" fill={fill} />
      {severity === 'FAILURE' && (
        <path d="m8.6 8.6 6.8 6.8M15.4 8.6l-6.8 6.8" stroke="#fff" strokeWidth="2" strokeLinecap="round" />
      )}
      {severity === 'SUCCESS' && (
        <path
          d="m7.8 12.3 2.9 2.9 5.5-6"
          stroke="#fff"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}
    </svg>
  )
}

/** The indeterminate ring used by PROGRESS alerts and by the loading hero. */
export function Spinner({ size = 22, stroke = 2.4 }: { size?: number; stroke?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className="spin" aria-hidden="true">
      <circle cx="12" cy="12" r="9.2" stroke="var(--md-outline-variant)" strokeWidth={stroke} />
      <path
        d="M21.2 12a9.2 9.2 0 0 0-9.2-9.2"
        stroke="var(--md-on-surface-variant)"
        strokeWidth={stroke}
        strokeLinecap="round"
      />
    </svg>
  )
}
