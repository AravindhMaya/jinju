/**
 * The floated panel for whichever rail group is selected (groupPanel.ts) --
 * "Force a scenario" and Debug's content, moved out of the rail so it reads
 * as a visited module (reference-tool style: pick a module on the left,
 * its controls appear as a card in the main stage) instead of a permanent
 * fixture. Renders nothing when no group is selected; App.tsx skips the
 * column entirely in that case.
 */

import { useEffect, useState } from 'react'
import { NOTIF_APPS } from '../data/notifApps'
import { NOTIF_PRESETS } from '../data/notifPresets'
import { Row, Seg, Toggle } from './ControlRail'
import { fmtClock } from '../sim/clock'
import { useSim } from '../sim/store'
import { useGroupPanel } from './groupSelection'
import type { NotifAppKey, NotifPriority, Ota, Thermal } from '../sim/types'

/**
 * Its own module now, not a line item under "Force a scenario" -- a
 * notification exercises three surfaces at once (the settings gates, the
 * phone lock screen, Gemini's queued/read announcement on the glasses), which
 * is a scenario in its own right, on the reference tool's SpoNo-module
 * footing, not a one-button trigger alongside "Update failed".
 *
 * The phone is locked for this whole module, not just from Send: opening
 * Notifications sets the scene (a locked phone in a pocket) before you've
 * sent anything, since that's the premise the queued -> touchpad tap -> read
 * flow depends on -- the wearer learns about a message through the glasses
 * because the phone isn't available to just look at. Send re-asserts it in
 * case the lock screen's own unlock button was used to check the phone
 * mid-test. An unlocked phone doesn't need any of this -- the message is
 * just sitting there to open, which is why there's no separate "unlocked"
 * path here.
 */
function NotificationPanel() {
  const w = useSim((s) => s.world)
  const d = useSim((s) => s.dispatch)
  const [app, setApp] = useState<NotifAppKey>('MESSAGES')
  const [presetIdx, setPresetIdx] = useState(0)
  const [priority, setPriority] = useState<NotifPriority>('HIGH')

  // `d` (zustand's dispatch) is a stable reference, so this still only
  // fires once per module visit, on mount -- not on every render.
  useEffect(() => {
    d({ type: 'SET_PHONE_UNLOCKED', on: false })
  }, [d])

  const presets = NOTIF_PRESETS[app]
  const preset = presets[presetIdx] ?? presets[0]

  const send = () => {
    d({ type: 'NOTIFICATION_RECEIVED', app, sender: preset.sender, message: preset.message, priority })
    d({ type: 'SET_PHONE_UNLOCKED', on: false })
  }

  return (
    <>
      <span className="eyebrow">Notifications</span>
      <div className="gemini-badge">Read out by Gemini -- Jinju has no screen, so this is the assistant, not an app</div>

      <Row label="App">
        <select
          className="rail-select"
          value={app}
          onChange={(e) => {
            setApp(e.target.value as NotifAppKey)
            setPresetIdx(0)
          }}
        >
          {NOTIF_APPS.map((a) => (
            <option key={a.key} value={a.key}>
              {a.label}
            </option>
          ))}
        </select>
      </Row>
      {/* Preset picker, not free text -- a canned sender+message pair per
          app, so a notification is always a plausible one for the app it
          claims to be from, and firing a repeat test is one click instead
          of retyping. */}
      <Row label="Message">
        <select
          className="rail-select"
          value={presetIdx}
          onChange={(e) => setPresetIdx(Number(e.target.value))}
        >
          {presets.map((p, i) => (
            <option key={i} value={i}>
              {p.sender} — {p.message}
            </option>
          ))}
        </select>
      </Row>
      <Row label="Priority">
        <Seg<NotifPriority>
          value={priority}
          options={[
            { v: 'HIGH', l: 'High' },
            { v: 'LOW', l: 'Low' },
          ]}
          onChange={setPriority}
        />
      </Row>
      <Row label="Phone Do Not Disturb">
        <Toggle on={w.phone.dnd} onChange={(on) => d({ type: 'PHONE_DND', on })} />
      </Row>
      <button className="btn btn--wide btn--send" style={{ marginTop: 6 }} onClick={send}>
        Send · locks phone
      </button>

      {w.notifications.length > 0 && (
        <div className="notif-recent">
          {w.notifications.slice(0, 5).map((n) => (
            <div className="notif-recent-row" key={n.id}>
              <span
                className={
                  !n.announced ? 'dot dot--muted' : n.read ? 'dot dot--ok' : 'dot dot--queued'
                }
              />
              <span className="txt">
                <strong>{n.sender}</strong> · {n.message}
                {!n.announced && <em> — {n.suppressedBy}</em>}
                {n.announced && <em> — {n.read ? 'Read' : 'Queued'}</em>}
              </span>
            </div>
          ))}
        </div>
      )}
    </>
  )
}

function ScenarioPanel() {
  const w = useSim((s) => s.world)
  const d = useSim((s) => s.dispatch)

  return (
    <>
      <span className="eyebrow">Force a scenario</span>

      <div className="rail-subhead">Photo captures</div>
      <Row label="Import failed">
        <Toggle on={w.mediaImportFailed} onChange={(on) => d({ type: 'SET_IMPORT_FAILED', on })} />
      </Row>

      <div className="rail-subhead">Alerts</div>
      <div className="btn-grid">
        <button className="btn" onClick={() => d({ type: 'SET_OTA_RESULT', result: 'FAILED' })}>
          Update failed
        </button>
        <button className="btn" onClick={() => d({ type: 'SET_OTA_RESULT', result: 'SUCCEEDED' })}>
          Update ok
        </button>
        <button className="btn" onClick={() => d({ type: 'SET_GEMINI_ANNOUNCED', on: true })}>
          Gemini info
        </button>
      </div>

      <div className="rail-subhead">Faults &amp; updates</div>
      {/* p71: the link drops and won't come back until this clears -- the
          only way to reach Home's "Reachable but can't connect" (p225). */}
      <Row label="Bluetooth error">
        <Toggle on={w.btError} onChange={(on) => d({ type: 'SET_BT_ERROR', on })} />
      </Row>
      {/* Skips the 60-minute doffed wait (p8). Doffed Standby only. */}
      <Row label={w.power === 'HIBERNATE' ? 'Hibernating' : 'Hibernate'}>
        <button className="btn" onClick={() => d({ type: 'FORCE_HIBERNATE' })} disabled={w.power !== 'STANDBY'}>
          Now
        </button>
      </Row>
      <Row label="Thermal">
        <Seg<Thermal>
          value={w.thermal}
          options={[
            { v: 'NONE', l: 'None' },
            { v: 'EMERGENCY', l: 'Warn' },
            { v: 'SHUTDOWN', l: 'Down' },
          ]}
          onChange={(level) => d({ type: 'SET_THERMAL', level })}
        />
      </Row>
      <Row label="OTA">
        <Seg<Ota>
          value={w.ota}
          options={[
            { v: 'NONE', l: 'None' },
            { v: 'AVAILABLE', l: 'Avail' },
            { v: 'DOWNLOADING', l: 'Dl' },
            { v: 'INSTALLING', l: 'Inst' },
          ]}
          onChange={(level) => d({ type: 'SET_OTA', level })}
        />
      </Row>
    </>
  )
}

function DebugPanel() {
  const w = useSim((s) => s.world)

  return (
    <>
      <span className="eyebrow">World</span>
      {(
        [
          ['power', w.power],
          ['worn', w.worn ? 'DON' : 'DOFF'],
          ['bonded', w.bonded ? 'PAIRED' : 'UNPAIRED'],
          ['link', w.linkBT],
          ['auth', w.auth],
          ['battery', `${Math.round(w.battery.glasses)}% · case ${Math.round(w.battery.case)}%`],
          ['thermal', w.thermal],
          ['volume', `${w.volume}%`],
          ['advertising', w.advertisingUntilMs ? fmtClock(w.advertisingUntilMs - w.nowMs) + ' left' : '—'],
          ['announcements', w.settings.announcementsPaused ? 'PAUSED' : 'on'],
          ['dismissedAlerts', JSON.stringify(w.dismissedAlerts)],
        ] as const
      ).map(([k, v]) => (
        <div className="state-line" key={k}>
          <span className="k">{k}</span>
          <span className="v">{String(v)}</span>
        </div>
      ))}
    </>
  )
}

export function GroupPanel() {
  const selected = useGroupPanel((s) => s.selected)
  if (!selected) return null

  return (
    <section className="group-panel card">
      {selected === 'notification' ? (
        <NotificationPanel />
      ) : selected === 'scenario' ? (
        <ScenarioPanel />
      ) : (
        <DebugPanel />
      )}
    </section>
  )
}
