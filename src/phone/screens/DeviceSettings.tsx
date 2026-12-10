/**
 * Device settings' three sub-screens -- the destinations "Wearer LED
 * brightness", "Auto-lock" and "Only require one unlock" point to on the
 * root list. All three existed as rows with nothing behind them until now:
 * tappable, but nothing was wired to open.
 */

import { useNavigate } from 'react-router-dom'
import type { LedBrightness } from '../../data/led'
import { useSim } from '../../sim/store'
import { AppBar } from '../ui/AppBar'
import { RadioRow } from '../ui/RadioRow'
import { Switch } from '../ui/Switch'

/* ---------- Wearer LED brightness (node: LED brightness picker) ---------- */

const BRIGHTNESS_OPTIONS: { level: LedBrightness; label: string }[] = [
  { level: 'AUTO', label: 'Auto' },
  { level: 'LOW', label: 'Low' },
  { level: 'MEDIUM', label: 'Medium' },
  { level: 'HIGH', label: 'High' },
]

export function LedBrightnessPicker() {
  const nav = useNavigate()
  const w = useSim((s) => s.world)
  const dispatch = useSim((s) => s.dispatch)

  return (
    <>
      <AppBar title="Wearer LED brightness" onBack={() => nav(-1)} />
      <div className="screen">
        <div className="sgroup">
          {BRIGHTNESS_OPTIONS.map((o) => (
            <RadioRow
              key={o.level}
              label={o.label}
              selected={w.ledBrightness === o.level}
              onClick={() => dispatch({ type: 'SET_LED_BRIGHTNESS', level: o.level })}
            />
          ))}
        </div>
      </div>
    </>
  )
}

/* ---------- Auto-lock (node 3:69742) ---------- */

const AUTO_LOCK_OPTIONS = [
  { ms: 10_000, label: '10 seconds' },
  { ms: 30_000, label: '30 seconds' },
  { ms: 60_000, label: '1 minute' },
]

export function AutoLockPicker() {
  const nav = useNavigate()
  const w = useSim((s) => s.world)
  const dispatch = useSim((s) => s.dispatch)

  return (
    <>
      <AppBar title="Auto-lock" onBack={() => nav(-1)} />
      <div className="screen">
        <p className="led-intro">Lock the glasses after removal</p>
        <div className="sgroup">
          {AUTO_LOCK_OPTIONS.map((o) => (
            <RadioRow
              key={o.ms}
              label={o.label}
              selected={w.settings.autoLockMs === o.ms}
              onClick={() => dispatch({ type: 'SET_AUTO_LOCK_MS', ms: o.ms })}
            />
          ))}
        </div>
      </div>
    </>
  )
}

/* ---------- Only require one unlock (node 3:69743) ---------- */

export function OneUnlockDetail() {
  const nav = useNavigate()
  const w = useSim((s) => s.world)
  const dispatch = useSim((s) => s.dispatch)

  return (
    <>
      <AppBar title="Only require one unlock" onBack={() => nav(-1)} />
      <div className="screen">
        <p className="led-intro">
          When your glasses connect to an unlocked phone, you can talk to Gemini and reply
          to notifications without unlocking again. Access lasts until you take off your
          glasses.
        </p>
        <div className="sgroup">
          <div className="srow">
            <span className="txt">
              <span className="lbl">Only require one unlock</span>
            </span>
            <Switch
              on={w.settings.oneUnlock}
              label="Only require one unlock"
              onChange={(on) => dispatch({ type: 'SET_SETTING', key: 'oneUnlock', on })}
            />
          </div>
        </div>
      </div>
    </>
  )
}
