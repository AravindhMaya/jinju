/**
 * The glasses, rendered.
 *
 * Same dotted asset as the companion app's disconnected/searching placeholder
 * (public/glasses-outline.svg, from Figma's Home/Glasses Status/Disconnected)
 * -- one "this device isn't real yet" visual language for the whole app,
 * instead of the schematic inventing its own. An SVG overlay, same viewBox
 * proportions and stretched to match exactly (preserveAspectRatio="none"),
 * draws just the two LEDs the whole product communicates through -- the
 * bystander LED on the right front, the user-facing LED on the right
 * interior (spec pp. 122-137).
 *
 * The component decides nothing. resolveLed() hands it a colour and an
 * animation name, and it renders them. Animation timings are CSS keyframes
 * in device.css.
 */

import { LED_BRIGHTNESS_SCALE, LED_RGB } from '../data/led'
import type { LedState } from '../data/led'
import { resolveLed } from '../sim/ledResolver'
import { useSim } from '../sim/store'

interface LedProps {
  state: LedState
  cx: number
  cy: number
  r: number
  /** Changes force a remount so one-shot animations replay. */
  replayKey: string
  /** p146-147: user-facing brightness is adjustable; the bystander LED is
   *  not, so callers only pass this for the user LED. 1 = full (default). */
  brightness?: number
}

function Led({ state, cx, cy, r, replayKey, brightness = 1 }: LedProps) {
  const hex = LED_RGB[state.color]
  const dark = state.color === 'OFF' || state.animation === 'OFF'

  return (
    <g key={replayKey}>
      {/* The unlit lens of the LED itself, always visible. */}
      <circle cx={cx} cy={cy} r={r} fill="#1a1d22" stroke="#2b3038" strokeWidth={0.8} />
      {!dark && (
        <g className={`led-${state.animation}`} opacity={brightness}>
          <circle cx={cx} cy={cy} r={r * 3.4} fill={hex} opacity={0.16} filter="url(#glow)" />
          <circle cx={cx} cy={cy} r={r * 1.7} fill={hex} opacity={0.3} filter="url(#glow)" />
          <circle cx={cx} cy={cy} r={r} fill={hex} />
        </g>
      )}
    </g>
  )
}

export function Glasses() {
  const world = useSim((s) => s.world)
  const led = resolveLed(world)

  // Remount one-shot animations whenever the resolved state changes.
  const key = (s: LedState) => `${s.color}-${s.animation}-${s.reason}-${world.flash?.untilMs ?? 0}`

  const powered = world.power !== 'OFF' && world.power !== 'HIBERNATE'

  // This is a front view, so the wearer is behind the frame looking out at
  // you. Their RIGHT is therefore on your LEFT -- and the spec puts both
  // LEDs on the right: the bystander LED on the right front (outer, temple
  // side), the user-facing LED on the right interior (inner, bridge side).
  // Coordinates are in the asset's own viewBox units (280.533 x 92.4),
  // measured from its actual path data, not eyeballed: the left lens's
  // dotted rim spans x:18.5-127.5, y:0.6-91.8 (center 73, 46.2) -- bystander
  // and wearer sit a third of the way in from the outer and inner edges.
  const LENS_CY = 46.2
  return (
    <div className="glasses-stage">
      <div className="schematic-frame">
        <img
          src={`${import.meta.env.BASE_URL}glasses-outline.svg`}
          alt="Jinju glasses"
          className="schematic-img"
        />
        <svg
          className="schematic-overlay"
          viewBox="0 0 280.533 92.4"
          preserveAspectRatio="none"
          role="img"
          aria-label="Jinju glasses LED state"
        >
          <defs>
            <filter id="glow" x="-120%" y="-120%" width="340%" height="340%">
              <feGaussianBlur stdDeviation="2.5" />
            </filter>
          </defs>
          <Led state={led.bystander} cx={45} cy={LENS_CY} r={2.6} replayKey={`b-${key(led.bystander)}`} />
          <Led
            state={led.user}
            cx={100}
            cy={LENS_CY}
            r={2.3}
            replayKey={`u-${key(led.user)}`}
            brightness={LED_BRIGHTNESS_SCALE[world.ledBrightness]}
          />
        </svg>

        {!powered && <div className="schematic-power">{world.power}</div>}
      </div>

      <div className="schematic-labels">
        <span style={{ left: `${(45 / 280.533) * 100}%` }}>BYSTANDER</span>
        <span style={{ left: `${(100 / 280.533) * 100}%` }}>WEARER</span>
      </div>
    </div>
  )
}

/** The two LEDs in words -- what they are doing and, more usefully, why.
 *  Each cell hides independently now (Features dropdown, DevicePane.tsx),
 *  so the grid drops to a single column rather than leaving an empty half
 *  when only one is showing. */
export function LedReadout({ userFacing, bystander }: { userFacing: boolean; bystander: boolean }) {
  const world = useSim((s) => s.world)
  const led = resolveLed(world)

  const cell = (title: string, s: LedState, audience: string) => (
    <div>
      <div className="hd">
        <span
          className={s.color === 'OFF' ? 'dot dot--off' : 'dot'}
          style={{ ['--c' as string]: LED_RGB[s.color] }}
        />
        <span className="eyebrow">{title}</span>
      </div>
      <div className="val">
        {s.color === 'OFF' ? 'Dark' : `${s.color} · ${s.animation.replace(/_/g, ' ').toLowerCase()}`}
      </div>
      <div className="why">{s.reason}</div>
      <div className="why" style={{ opacity: 0.65 }}>
        {audience}
        {s.category ? ` · priority: ${s.category.replace('_', ' / ').toLowerCase()}` : ''}
      </div>
    </div>
  )

  const cols = Number(userFacing) + Number(bystander)
  if (cols === 0) return null

  return (
    <div className={cols === 1 ? 'led-readout led-readout--single' : 'led-readout'}>
      {userFacing && cell('User-facing', led.user, 'Interior right. Only the wearer sees this.')}
      {bystander && cell('Bystander', led.bystander, 'Front right. Lights only when content is saved.')}
    </div>
  )
}
