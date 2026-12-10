/**
 * The drivers.
 *
 * Two tabs: Controls (the original manager, every individual driver) and
 * Scenarios (ScenariosTab.tsx, whole cases in one click).
 *
 * Everything here dispatches an event; nothing sets state directly. Where a
 * semantic event exists the control uses it -- the wear toggle fires SENSOR_DON /
 * SENSOR_DOFF, not a state assignment -- so the rail exercises the same code path
 * the real device would.
 */

import { useState } from 'react'
import type { Platform } from '../phone/platform'
import { usePlatform } from '../phone/platform'
import { usePhoneTheme } from '../phone/theme'
import { fmtClock } from '../sim/clock'
import { useSim } from '../sim/store'
import type { LinkWifi, Speed, World } from '../sim/types'
import { useGroupPanel, type Group } from './groupSelection'
import { ScenariosTab } from './ScenariosTab'

/**
 * Every companion-app route, in the order the Home list itself uses. Two
 * entries aren't Home rows: Welcome and Pair are the onboarding screens
 * you'd otherwise have to earn by signing in and pairing from scratch every
 * time the sim resets.
 */
/** `lock`: land on the phone's lock screen over that route instead of the
 *  route itself -- where the glasses app's phone notifications (and chat
 *  messages) show up. Every other jump unlocks the phone, since opening an
 *  app screen means the phone is in your hand. */
const FLOWS: { path: string; label: string; lock?: boolean }[] = [
  { path: '/welcome', label: 'Welcome (sign-in)' },
  { path: '/pair', label: 'Pair / connection status' },
  { path: '/glasses', label: 'Home (+ Pause Announcements, Alerts)' },
  { path: '/glasses', label: 'Lock screen (phone notifications)', lock: true },
  { path: '/gallery', label: 'Gallery' },
  { path: '/apps', label: 'Apps' },
  { path: '/notifications', label: 'Notifications' },
  { path: '/gemini', label: 'Gemini' },
  { path: '/device', label: 'Device settings' },
  { path: '/camera', label: 'Camera' },
  { path: '/controls', label: 'Controls' },
  { path: '/accessibility', label: 'Accessibility' },
  { path: '/system', label: 'System' },
  { path: '/tips', label: 'Tips & Support' },
  { path: '/devices', label: 'Your glasses (multiple devices, GAP: no confirmed entry point)' },
]

/** Shared with GroupPanel.tsx -- the floated "Force a scenario"/Debug
 *  panels reuse the exact same row/segmented-control/switch primitives
 *  the inline rail groups use, so a control looks identical whether it's
 *  inline or floated. */
export function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="rail-row">
      <span className="lbl">{label}</span>
      {children}
    </div>
  )
}

export function Seg<T extends string | number>({
  value,
  options,
  onChange,
}: {
  value: T
  options: { v: T; l: string }[]
  onChange: (v: T) => void
}) {
  return (
    <div className="seg">
      {options.map((o) => (
        <button key={String(o.v)} aria-pressed={o.v === value} onClick={() => onChange(o.v)}>
          {o.l}
        </button>
      ))}
    </div>
  )
}

/**
 * A boolean setting. Glimmer's switch, not a two-button Seg reading
 * "Off / On" -- a segmented control is for picking among named values
 * (Speed, Thermal), and a plain on/off is a switch in Material, same as
 * the companion app's .sw (phone/screens/Sub.tsx). Same shape, dark rail.
 */
export function Toggle({ on, onChange }: { on: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      className={on ? 'rswitch on' : 'rswitch'}
      onClick={() => onChange(!on)}
    >
      <span className="knob" />
    </button>
  )
}

/** A rail band title that opens/closes its content as a floating panel in
 *  the main stage (GroupPanel.tsx) instead of rendering inline below it --
 *  see groupPanel.ts for which bands get this treatment and why. Active
 *  state reads the same way the reference tool highlights the open module. */
function GroupNavRow({ group, label }: { group: Group; label: string }) {
  const selected = useGroupPanel((s) => s.selected)
  const select = useGroupPanel((s) => s.select)
  const active = selected === group
  return (
    <button
      type="button"
      className={active ? 'rail-band-title rail-band-title--nav active' : 'rail-band-title rail-band-title--nav'}
      aria-pressed={active}
      onClick={() => select(group)}
    >
      {label}
    </button>
  )
}

/** Remembered per viewer; a missing or blocked storage just means defaults. */
function useStored<T extends string>(key: string, initial: T): [T, (v: T) => void] {
  const [v, setV] = useState<T>(() => {
    try {
      return (localStorage.getItem(key) as T | null) ?? initial
    } catch {
      return initial
    }
  })
  const set = (next: T) => {
    setV(next)
    try {
      localStorage.setItem(key, next)
    } catch {
      /* private window -- fine, it just won't be remembered */
    }
  }
  return [v, set]
}

/**
 * One line of the device's state, above both tabs -- so after running a
 * scenario you can see where it left the device without opening Debug.
 */
function StateLine() {
  const w = useSim((s) => s.world)
  const power: Record<World['power'], string> = {
    OFF: 'Off',
    BOOTING: 'Booting',
    HIBERNATE: 'Asleep',
    STANDBY: 'Standby',
    TENTATIVE_DOFF: 'Grace 5s',
    ACTIVE: 'Active',
  }
  const on = w.power !== 'OFF' && w.power !== 'HIBERNATE' && w.power !== 'BOOTING'
  const parts = [
    power[w.power],
    w.worn ? 'Worn' : 'Off face',
    !w.bonded ? 'Unpaired' : on && w.linkBT === 'CONNECTED' ? 'Connected' : 'Disconnected',
    w.auth === 'LOCKED' ? 'Locked' : 'Unlocked',
    `${Math.round(w.battery.glasses)}%${w.battery.charging ? ' ⚡' : ''}`,
  ]
  return (
    <div className="rail-state" aria-live="polite">
      <span>{parts.join(' · ')}</span>
      <span className="rail-state-time">{fmtClock(w.nowMs)}</span>
    </div>
  )
}

/**
 * Two tabs over one rail. Controls is the original manager, unchanged --
 * every individual driver, for checking one thing at a time. Scenarios
 * (ScenariosTab.tsx) runs whole cases in one click on top of it; both drive
 * the same world, so you can run a scenario and then adjust it in Controls.
 */
export function ControlRail() {
  const [tab, setTab] = useStored<'controls' | 'scenarios'>('jinju.rail.tab', 'controls')
  return (
    <aside className="rail">
      <StateLine />
      <div className="seg rail-tabs" role="tablist">
        <button role="tab" aria-pressed={tab === 'controls'} onClick={() => setTab('controls')}>
          Controls
        </button>
        <button role="tab" aria-pressed={tab === 'scenarios'} onClick={() => setTab('scenarios')}>
          Scenarios
        </button>
      </div>
      {tab === 'controls' ? <Controls /> : <ScenariosTab />}
    </aside>
  )
}

/** The original rail, as it was. */
function Controls() {
  const w = useSim((s) => s.world)
  const d = useSim((s) => s.dispatch)
  const dark = usePhoneTheme((s) => s.dark)
  const toggleDark = usePhoneTheme((s) => s.toggle)
  const platform = usePlatform((s) => s.platform)
  const setPlatform = usePlatform((s) => s.setPlatform)

  return (
    <>
      {/* ==== BAND 1: workbench -- meta tooling, not simulated device
          state. Appearance/Flows/Clock all drive the harness itself,
          not something the real hardware has. ==== */}
      <div className="rail-band">
        <div className="rail-band-title">Workbench</div>

        {/* ---- appearance ----
            Not world state -- see phone/theme.ts. Session-only: reload
            and you're back in light. */}
        <div className="rail-group">
          <span className="eyebrow">Appearance</span>
          <Row label="Dark mode (companion app)">
            <Toggle on={dark} onChange={toggleDark} />
          </Row>
          <Row label="Platform">
            <Seg<Platform>
              value={platform}
              options={[
                { v: 'android', l: 'Android' },
                { v: 'ios', l: 'iOS' },
              ]}
              onChange={setPlatform}
            />
          </Row>
        </div>

        {/* ---- flows ---- */}
        <div className="rail-group">
          <span className="eyebrow">Flows</span>
          {FLOWS.map((f) => (
            <button
              key={f.label}
              className="btn flow-jump flow-jump--full"
              onClick={() => {
                d({ type: 'JUMP_TO', path: f.path })
                d({ type: 'SET_PHONE_UNLOCKED', on: !f.lock })
              }}
              title={`Jump to ${f.label}`}
            >
              {f.label}
            </button>
          ))}
        </div>

        {/* ---- clock ---- */}
        <div className="rail-group">
          <span className="eyebrow">Clock</span>
          <Row label="Speed">
            <Seg<Speed>
              value={w.speed}
              options={[
                { v: 1, l: '1x' },
                { v: 10, l: '10x' },
                { v: 60, l: '60x' },
              ]}
              onChange={(speed) => d({ type: 'SET_SPEED', speed })}
            />
          </Row>
          <Row label={`Sim time ${fmtClock(w.nowMs)}`}>
            <div style={{ display: 'flex', gap: 6 }}>
              <button className="btn" onClick={() => d({ type: 'SET_RUNNING', on: !w.running })}>
                {w.running ? 'Pause' : 'Run'}
              </button>
              <button className="btn" onClick={() => d({ type: 'RESET_SIM' })}>
                Reset
              </button>
            </div>
          </Row>
        </div>
      </div>

      {/* ==== BAND 2: device state -- what the simulated hardware is
          actually doing right now. ==== */}
      <div className="rail-band">
        <div className="rail-band-title">Device state</div>

        {/* ---- hardware ---- */}
        <div className="rail-group">
          <span className="eyebrow">Hardware</span>
          <div className="btn-grid" style={{ marginBottom: 6 }}>
            <button className="btn" onClick={() => d({ type: 'HW_POWER_SLIDE' })}>
              Power
            </button>
            <button className="btn" onClick={() => d({ type: 'HW_TOUCHPAD_TAP' })}>
              Touchpad
            </button>
            <button className="btn" onClick={() => d({ type: 'HW_CAMERA_DOUBLE_PRESS' })}>
              Camera x2
            </button>
          </div>
          <div className="btn-grid">
            <button className="btn" onClick={() => d({ type: 'HW_VOLUME', dir: -1 })}>
              Vol −
            </button>
            <button className="btn" onClick={() => d({ type: 'HW_VOLUME', dir: 1 })}>
              Vol +
            </button>
            <button className="btn" onClick={() => d({ type: 'HW_CAMERA_HOLD_3S' })} title="Pairing mode">
              Cam 3s
            </button>
          </div>
          {w.fdrCountdownUntilMs !== null ? (
            <button
              className="btn btn--wide btn--danger"
              style={{ marginTop: 6 }}
              onClick={() => d({ type: 'HW_CAMERA_RELEASE' })}
              title="Release the button to cancel the reset before it commits"
            >
              Resetting in {Math.max(0, Math.ceil((w.fdrCountdownUntilMs - w.nowMs) / 1000))}s — release to cancel
            </button>
          ) : (
            <button
              className="btn btn--wide btn--danger"
              style={{ marginTop: 6 }}
              onClick={() => d({ type: 'HW_CAMERA_HOLD_7S' })}
              title="Hardware factory reset — the recovery path when the phone is gone"
            >
              Camera hold 7s — factory reset
            </button>
          )}
        </div>

        {/* ---- wear ---- */}
        <div className="rail-group">
          <span className="eyebrow">Wear sensor</span>
          <Row label="On the face">
            <Seg
              value={w.worn ? 'don' : 'doff'}
              options={[
                { v: 'doff', l: 'Doff' },
                { v: 'don', l: 'Don' },
              ]}
              onChange={(v) => d({ type: v === 'don' ? 'SENSOR_DON' : 'SENSOR_DOFF' })}
            />
          </Row>
        </div>

        {/* ---- connectivity ---- */}
        <div className="rail-group">
          <span className="eyebrow">Connectivity</span>
          <Row label="Phone Bluetooth">
            <Toggle on={w.phone.bt} onChange={(on) => d({ type: 'PHONE_BT', on })} />
          </Row>
          <Row label="Phone locked">
            <Toggle on={!w.phone.unlocked} onChange={(on) => d({ type: 'SET_PHONE_UNLOCKED', on: !on })} />
          </Row>
          {/* The phone's own setting, not the companion app's (p21). */}
          <Row label="Lock-screen notifications">
            <Seg<World['phone']['lockScreenNotifs']>
              value={w.phone.lockScreenNotifs}
              options={[
                { v: 'ALL', l: 'All' },
                { v: 'PRIVATE', l: 'Private' },
                { v: 'NONE', l: 'None' },
              ]}
              onChange={(value) => d({ type: 'SET_LOCK_SCREEN_NOTIFS', value })}
            />
          </Row>
          <Row label={`Glasses: ${w.auth === 'LOCKED' ? 'locked' : 'unlocked'}`}>
            <span />
          </Row>
          <Row label="Phone Wi-Fi">
            <Toggle on={w.phone.wifi} onChange={(on) => d({ type: 'PHONE_WIFI', on })} />
          </Row>
          <Row label="Weak Bluetooth link">
            <Toggle on={w.btWeak} onChange={(on) => d({ type: 'SET_BT_WEAK', on })} />
          </Row>
          <Row label="Wi-Fi Direct">
            <Seg<LinkWifi>
              value={w.linkWifi}
              options={[
                { v: 'AVAILABLE', l: 'Ok' },
                { v: 'BUSY', l: 'Busy' },
                { v: 'UNAVAILABLE', l: 'Down' },
              ]}
              onChange={(level) => d({ type: 'SET_WIFI_DIRECT', level })}
            />
          </Row>
          {!w.bonded && w.advertisingUntilMs !== null && (
            <button
              className="btn btn--wide"
              style={{ marginTop: 6 }}
              onClick={() => d({ type: 'EXPIRE_ADVERTISING' })}
              title="Skip the 5-minute wait Pair's 'not discoverable' screen needs"
            >
              Expire advertising
            </button>
          )}
        </div>

        {/* ---- battery ---- */}
        <div className="rail-group">
          <span className="eyebrow">Battery</span>
          <Row label={`Glasses ${Math.round(w.battery.glasses)}%`}>
            <input
              className="slider"
              type="range"
              min={0}
              max={100}
              value={Math.round(w.battery.glasses)}
              onChange={(e) => d({ type: 'SET_BATTERY', glasses: Number(e.target.value) })}
            />
          </Row>
          <Row label={`Case ${Math.round(w.battery.case)}%`}>
            <input
              className="slider"
              type="range"
              min={0}
              max={100}
              value={Math.round(w.battery.case)}
              onChange={(e) => d({ type: 'SET_BATTERY', caseLevel: Number(e.target.value) })}
            />
          </Row>
          <Row label="In the case">
            <Toggle on={w.battery.inCase} onChange={(on) => d({ type: 'SET_IN_CASE', on })} />
          </Row>
          {/* p8/p10: opening the lid is one of Hibernate's wake triggers. */}
          {w.battery.inCase && (
            <Row label="Case lid">
              <button className="btn" onClick={() => d({ type: 'CASE_LID_OPEN' })}>
                Open
              </button>
            </Row>
          )}
          <Row label="Charging">
            <Toggle on={w.battery.charging} onChange={(on) => d({ type: 'SET_CHARGING', on })} />
          </Row>
        </div>

        {/* ---- capture ---- */}
        <div className="rail-group">
          <span className="eyebrow">Capture</span>
          <Row label="Microphone">
            <Toggle on={w.capture.mic} onChange={(on) => d({ type: 'SET_MIC', on })} />
          </Row>
          <Row label="Video">
            <Toggle on={w.capture.video} onChange={(on) => d({ type: 'SET_VIDEO', on })} />
          </Row>
          {/* A 1P/3P app streaming the camera over Wi-Fi Direct -- the
              experience the "Connection limited" alert waits for. */}
          <Row label="Camera stream (Meet, Gemini Live)">
            <Toggle on={w.capture.streaming} onChange={(on) => d({ type: 'SET_STREAM', on })} />
          </Row>
          <Row label="Front LED covered">
            <Toggle on={w.capture.ledCovered} onChange={(on) => d({ type: 'SET_LED_COVERED', on })} />
          </Row>
        </div>
      </div>

      {/* ==== BAND 3 & 4: force a scenario / debug -- floated into the main
          stage as a panel on selection now (GroupPanel.tsx), not rendered
          inline here. See groupPanel.ts for why these two specifically. ==== */}
      <div className="rail-band">
        <GroupNavRow group="notification" label="Notifications" />
        <GroupNavRow group="scenario" label="Force a scenario" />
        <GroupNavRow group="debug" label="Debug" />
      </div>
    </>
  )
}
