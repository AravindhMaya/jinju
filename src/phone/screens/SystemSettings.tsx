/**
 * System (Figma section "System Settings", node 3:69711) -- the deepest
 * flow read in so far. Root list, six confirm/error modals sharing one
 * pattern, a Privacy & legal list, and Developer options.
 *
 * Unpair and Factory reset are two different actions with two different
 * blast radii (unpair keeps captures and settings; factory reset wipes
 * both) -- the old System screen collapsed them into one "Reset glasses"
 * button. They're separate here because Figma keeps them separate.
 */

import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useSim } from '../../sim/store'
import type { World } from '../../sim/types'
import { AppBar } from '../ui/AppBar'
import { IconRow } from '../ui/IconRow'
import { Switch } from '../ui/Switch'
import {
  IconCellular,
  IconDeveloper,
  IconDownload,
  IconPin,
  IconRestore,
  IconShield,
  IconUnpair,
  IconWifi,
} from '../ui/icons'

/* ---------- shared confirm/error modal ---------- */

export type ModalKind =
  | 'unpair-confirm'
  | 'unpair-bt-off'
  | 'unpair-not-found'
  | 'reset-confirm'
  | 'reset-not-found'
  | 'findhub-disabled'
  | null

export const MODAL_COPY: Record<
  Exclude<ModalKind, null>,
  { title: string; body: string; action?: string }
> = {
  'unpair-confirm': {
    title: 'Are you sure you want to unpair your glasses?',
    body: 'Unpairing will disconnect your glasses from your mobile device.',
    action: 'Yes',
  },
  'unpair-bt-off': {
    title: 'Bluetooth is off',
    body: 'Ensure Bluetooth is on and permissions are granted to unpair your glasses.',
  },
  'unpair-not-found': {
    title: 'Glasses not found. Are you sure you want to unpair?',
    body: 'Glasses must be factory reset manually when unpaired while disconnected from your mobile device.',
    action: 'Yes',
  },
  'reset-confirm': {
    title: 'Are you sure you want to factory reset your glasses?',
    body:
      'Factory device reset will wipe all data on your glasses, including any photos and ' +
      "videos not yet transferred to your mobile device. It will also unpair the glasses " +
      'from your mobile device.',
    action: 'Yes',
  },
  'reset-not-found': {
    title: 'Glasses not found',
    body: 'Ensure your glasses are connected in order to continue with factory device reset.',
  },
  'findhub-disabled': {
    title: 'Find Hub disabled',
    body: 'To enable Find Hub, unpair your device and reconnect it using Fast Pair.',
    action: 'Unpair',
  },
}

function ConfirmModal({
  kind,
  onBack,
  onAction,
}: {
  kind: Exclude<ModalKind, null>
  onBack: () => void
  onAction?: () => void
}) {
  const copy = MODAL_COPY[kind]
  return (
    <div className="scrim" role="dialog" aria-modal="true" aria-labelledby="sys-modal-h">
      <div className="sheet" style={{ textAlign: 'center' }}>
        <h2 id="sys-modal-h" style={{ fontSize: 19, lineHeight: 1.3 }}>
          {copy.title}
        </h2>
        <p style={{ color: 'var(--md-on-surface-variant)', fontSize: 14, lineHeight: 1.45, margin: '10px 0 20px' }}>
          {copy.body}
        </p>
        <div className="sheet-actions">
          <button className="btn-outlined" onClick={onBack}>
            Back
          </button>
          {copy.action && (
            <button className="btn-filled" onClick={onAction}>
              {copy.action}
            </button>
          )}
        </div>
      </div>
    </div>
  )
}

/** bonded + actually linked -- the precondition both destructive actions
 *  and Find Hub care about. */
export const isConnected = (w: World) => w.bonded && w.linkBT === 'CONNECTED'

/* ---------- root ---------- */

export function SystemRoot() {
  const nav = useNavigate()
  const w = useSim((s) => s.world)
  const dispatch = useSim((s) => s.dispatch)
  const [modal, setModal] = useState<ModalKind>(null)

  const openUnpair = () => {
    if (!w.phone.bt) setModal('unpair-bt-off')
    else if (!isConnected(w)) setModal('unpair-not-found')
    else setModal('unpair-confirm')
  }
  const openReset = () => setModal(isConnected(w) ? 'reset-confirm' : 'reset-not-found')

  return (
    <>
      <AppBar title="System" onBack={() => nav(-1)} />
      <div className="screen">
        <div className="sgroup">
          <IconRow Icon={IconShield} label="Privacy & legal" onClick={() => nav('/system/privacy')} />
        </div>

        <div className="section-label">Network</div>
        <div className="sgroup">
          <IconRow Icon={IconPin} label="Find Hub" onClick={() => setModal('findhub-disabled')} />
          <div className="srow">
            <span className="ic">
              <IconDownload />
            </span>
            <span className="txt">
              <span className="lbl">Automatically download and install updates</span>
            </span>
            <Switch
              on={w.settings.autoUpdate}
              label="Automatically download and install updates"
              onChange={(on) => dispatch({ type: 'SET_SETTING', key: 'autoUpdate', on })}
            />
          </div>
          <div className="srow">
            <span className="ic">
              <IconCellular />
            </span>
            <span className="txt">
              <span className="lbl">Use cellular bandwidth to download updates</span>
            </span>
            <Switch
              on={w.settings.cellularUpdates}
              label="Use cellular bandwidth to download updates"
              onChange={(on) => dispatch({ type: 'SET_SETTING', key: 'cellularUpdates', on })}
            />
          </div>
          {/* Wi-Fi has no destination of its own in Figma either -- it
              manages Android's own network list, same "lives outside this
              app" shape as Gemini and Support. */}
          <IconRow Icon={IconWifi} label="Wi-Fi" sup="Manage networks to download updates and transfer media" />
        </div>

        <div className="section-label">Device</div>
        <div className="sgroup">
          <IconRow Icon={IconUnpair} label="Unpair" onClick={openUnpair} />
          <IconRow Icon={IconRestore} label="Factory reset" onClick={openReset} />
        </div>
        {/* Its own card, not grouped with Unpair/Factory reset -- checked
            against the reference directly, it sits separately. */}
        <div className="sgroup">
          <IconRow Icon={IconDeveloper} label="Developer options" onClick={() => nav('/system/developer')} />
        </div>

        <p className="sys-footer">
          Device&rsquo;s Bluetooth address: E1:5E:1A:67:C8:B3
          <br />
          Glasses Core Version: 1.3
          <br />
          Glasses Companion Version: 1.15
          <br />
          Firmware Version: 1.02
          <br />
          SN: 4890235-97235
        </p>
      </div>

      {modal && (
        <ConfirmModal
          kind={modal}
          onBack={() => setModal(null)}
          onAction={() => {
            if (modal === 'unpair-confirm' || modal === 'unpair-not-found') {
              dispatch({ type: 'UNPAIR' })
            } else if (modal === 'reset-confirm') {
              dispatch({ type: 'FACTORY_RESET' })
            } else if (modal === 'findhub-disabled') {
              // Its own button says "Unpair" -- route through the same
              // precondition check rather than assuming connected.
              setModal(null)
              openUnpair()
              return
            }
            setModal(null)
          }}
        />
      )}
    </>
  )
}

/* ---------- Privacy & legal ---------- */

const LEGAL_ROWS = [
  'System privacy settings',
  'Privacy policy',
  'Terms of Service',
  'Open source licenses',
  'Marketing emails',
  'Warranties',
]

export function PrivacyLegal() {
  const nav = useNavigate()
  return (
    <>
      <AppBar title="Privacy & legal" onBack={() => nav(-1)} />
      <div className="screen">
        <div className="sgroup">
          {LEGAL_ROWS.map((label) => (
            <div className="srow" key={label}>
              <span className="txt">
                <span className="lbl">{label}</span>
                {/* None of these have real content to simulate -- same
                    honest-inert treatment as Gemini and Support, rather
                    than a tap target that goes nowhere. */}
                <span className="sup">Opens externally</span>
              </span>
            </div>
          ))}
        </div>
      </div>
    </>
  )
}

/* ---------- Developer options ---------- */

export function DeveloperOptions() {
  const nav = useNavigate()
  const w = useSim((s) => s.world)
  const dispatch = useSim((s) => s.dispatch)

  const devToggle = (
    key: 'audioOnlyMode' | 'simulatorMode' | 'highResolution',
    label: string,
    sup: string,
  ) => (
    <div className="srow">
      <span className="txt">
        <span className="lbl">{label}</span>
        <span className="sup">{sup}</span>
      </span>
      <Switch
        on={w.settings[key]}
        label={label}
        onChange={(on) => dispatch({ type: 'SET_SETTING', key, on })}
      />
    </div>
  )

  return (
    <>
      <AppBar title="Developer options" onBack={() => nav(-1)} />
      <div className="screen">
        <div className="sgroup">
          {devToggle(
            'audioOnlyMode',
            'Audio-only mode',
            'Turns off the glasses display -- Jinju has none, so this has no effect here',
          )}
          <div className="srow">
            <span className="txt">
              <span className="lbl">Mirror view</span>
            </span>
          </div>
          {devToggle('simulatorMode', 'Enable simulator mode', 'This workbench already is one')}
          {devToggle('highResolution', 'Enable high resolution', 'Drains glasses battery faster')}
        </div>
      </div>
    </>
  )
}
