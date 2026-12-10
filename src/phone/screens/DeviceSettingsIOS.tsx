/**
 * iOS counterpart to DeviceSettings.tsx's three sub-screens: LED
 * brightness and Auto-lock are IOSPicker; One-unlock is a single
 * switch row, IOSGroup/IOSRow/IOSSwitch instead of Sub.tsx's shape.
 */

import { useNavigate } from 'react-router-dom'
import type { LedBrightness } from '../../data/led'
import { useSim } from '../../sim/store'
import { IOSGroup, IOSRow } from '../ui/IOSGroup'
import { IOSNavBar } from '../ui/IOSNavBar'
import { IOSPicker } from '../ui/IOSPicker'
import { IOSSwitch } from '../ui/IOSSwitch'

const BRIGHTNESS_OPTIONS: { value: LedBrightness; label: string }[] = [
  { value: 'AUTO', label: 'Auto' },
  { value: 'LOW', label: 'Low' },
  { value: 'MEDIUM', label: 'Medium' },
  { value: 'HIGH', label: 'High' },
]

export function LedBrightnessPickerIOS() {
  const w = useSim((s) => s.world)
  const dispatch = useSim((s) => s.dispatch)
  return (
    <IOSPicker
      title="Wearer LED brightness"
      options={BRIGHTNESS_OPTIONS}
      selected={w.ledBrightness}
      onSelect={(level) => dispatch({ type: 'SET_LED_BRIGHTNESS', level })}
    />
  )
}

const AUTO_LOCK_OPTIONS = [
  { value: 10_000, label: '10 seconds' },
  { value: 30_000, label: '30 seconds' },
  { value: 60_000, label: '1 minute' },
]

export function AutoLockPickerIOS() {
  const w = useSim((s) => s.world)
  const dispatch = useSim((s) => s.dispatch)
  return (
    <IOSPicker
      title="Auto-lock"
      intro="Lock the glasses after removal"
      options={AUTO_LOCK_OPTIONS}
      selected={w.settings.autoLockMs}
      onSelect={(ms) => dispatch({ type: 'SET_AUTO_LOCK_MS', ms })}
    />
  )
}

export function OneUnlockDetailIOS() {
  const nav = useNavigate()
  const w = useSim((s) => s.world)
  const dispatch = useSim((s) => s.dispatch)
  return (
    <>
      <IOSNavBar title="Only require one unlock" onBack={() => nav(-1)} />
      <div className="screen" style={{ padding: 0 }}>
        <p className="ios-intro">
          When your glasses connect to an unlocked phone, you can talk to Gemini and reply to
          notifications without unlocking again. Access lasts until you take off your glasses.
        </p>
        <IOSGroup>
          <IOSRow
            label="Only require one unlock"
            trailing={
              <IOSSwitch
                on={w.settings.oneUnlock}
                label="Only require one unlock"
                onChange={(on) => dispatch({ type: 'SET_SETTING', key: 'oneUnlock', on })}
              />
            }
          />
        </IOSGroup>
      </div>
    </>
  )
}
