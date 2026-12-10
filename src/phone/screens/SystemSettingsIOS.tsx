/**
 * System's iOS screens -- content ported from SystemSettings.tsx's
 * SystemRoot/PrivacyLegal/DeveloperOptions.
 *
 * The confirm/error modals (Unpair, Factory reset, Find Hub) reuse
 * Android's .scrim/.sheet overlay as-is rather than getting an iOS
 * action-sheet treatment -- a genuinely separate scope from "the list
 * screen looks native," flagged rather than silently left Android-only.
 */

import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useSim } from '../../sim/store'
import { IOSGroup, IOSRow } from '../ui/IOSGroup'
import { IOSNavBar } from '../ui/IOSNavBar'
import { IOSSwitch } from '../ui/IOSSwitch'
import { IconCellular, IconDeveloper, IconDownload, IconPin, IconRestore, IconShield, IconUnpair, IconWifi } from '../ui/icons'
import { MODAL_COPY, isConnected, type ModalKind } from './SystemSettings'

function ConfirmModalIOS({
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
    <div className="scrim" role="dialog" aria-modal="true" aria-labelledby="sys-modal-h-ios">
      <div className="sheet" style={{ textAlign: 'center', fontFamily: 'var(--ios-font)' }}>
        <h2 id="sys-modal-h-ios" style={{ fontSize: 18, lineHeight: 1.3, fontWeight: 600 }}>
          {copy.title}
        </h2>
        <p style={{ color: 'var(--ios-mid)', fontSize: 14, lineHeight: 1.45, margin: '10px 0 20px' }}>{copy.body}</p>
        <div className="sheet-actions" style={{ gap: 10 }}>
          <button
            style={{
              minHeight: 48,
              width: '100%',
              borderRadius: 14,
              border: 'none',
              background: '#e5e5ea',
              color: 'var(--ios-ink)',
              fontFamily: 'var(--ios-font)',
              fontSize: 16,
              fontWeight: 600,
              cursor: 'pointer',
            }}
            onClick={onBack}
          >
            Back
          </button>
          {copy.action && (
            <button
              style={{
                minHeight: 48,
                width: '100%',
                borderRadius: 14,
                border: 'none',
                background: 'var(--ios-accent)',
                color: '#fff',
                fontFamily: 'var(--ios-font)',
                fontSize: 16,
                fontWeight: 600,
                cursor: 'pointer',
              }}
              onClick={onAction}
            >
              {copy.action}
            </button>
          )}
        </div>
      </div>
    </div>
  )
}

export function SystemRootIOS() {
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
      <IOSNavBar title="System" onBack={() => nav(-1)} />
      <div className="screen" style={{ padding: 0 }}>
        <IOSGroup>
          <IOSRow Icon={IconShield} label="Privacy & legal" onClick={() => nav('/system/privacy')} />
        </IOSGroup>

        <div className="ios-section-label">Network</div>
        <IOSGroup>
          <IOSRow Icon={IconPin} label="Find Hub" onClick={() => setModal('findhub-disabled')} />
          <IOSRow
            Icon={IconDownload}
            label="Automatically download and install updates"
            trailing={
              <IOSSwitch
                on={w.settings.autoUpdate}
                label="Automatically download and install updates"
                onChange={(on) => dispatch({ type: 'SET_SETTING', key: 'autoUpdate', on })}
              />
            }
          />
          <IOSRow
            Icon={IconCellular}
            label="Use cellular bandwidth to download updates"
            trailing={
              <IOSSwitch
                on={w.settings.cellularUpdates}
                label="Use cellular bandwidth to download updates"
                onChange={(on) => dispatch({ type: 'SET_SETTING', key: 'cellularUpdates', on })}
              />
            }
          />
          <IOSRow Icon={IconWifi} label="Wi-Fi" sup="Manage networks to download updates and transfer media" />
        </IOSGroup>

        <div className="ios-section-label">Device</div>
        <IOSGroup>
          <IOSRow Icon={IconUnpair} label="Unpair" onClick={openUnpair} />
          <IOSRow Icon={IconRestore} label="Factory reset" onClick={openReset} />
        </IOSGroup>
        <IOSGroup>
          <IOSRow Icon={IconDeveloper} label="Developer options" onClick={() => nav('/system/developer')} />
        </IOSGroup>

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
        <ConfirmModalIOS
          kind={modal}
          onBack={() => setModal(null)}
          onAction={() => {
            if (modal === 'unpair-confirm' || modal === 'unpair-not-found') {
              dispatch({ type: 'UNPAIR' })
            } else if (modal === 'reset-confirm') {
              dispatch({ type: 'FACTORY_RESET' })
            } else if (modal === 'findhub-disabled') {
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

export function PrivacyLegalIOS() {
  const nav = useNavigate()
  return (
    <>
      <IOSNavBar title="Privacy & legal" onBack={() => nav(-1)} />
      <div className="screen" style={{ padding: 0 }}>
        <IOSGroup>
          {LEGAL_ROWS.map((label) => (
            <IOSRow key={label} label={label} sup="Opens externally" />
          ))}
        </IOSGroup>
      </div>
    </>
  )
}

/* ---------- Developer options ---------- */

export function DeveloperOptionsIOS() {
  const nav = useNavigate()
  const w = useSim((s) => s.world)
  const dispatch = useSim((s) => s.dispatch)

  const devToggle = (key: 'audioOnlyMode' | 'simulatorMode' | 'highResolution', label: string, sup: string) => (
    <IOSRow
      key={key}
      label={label}
      sup={sup}
      trailing={
        <IOSSwitch on={w.settings[key]} label={label} onChange={(on) => dispatch({ type: 'SET_SETTING', key, on })} />
      }
    />
  )

  return (
    <>
      <IOSNavBar title="Developer options" onBack={() => nav(-1)} />
      <div className="screen" style={{ padding: 0 }}>
        <IOSGroup>
          {devToggle('audioOnlyMode', 'Audio-only mode', "Turns off the glasses display -- Jinju has none, so this has no effect here")}
          <IOSRow label="Mirror view" />
          {devToggle('simulatorMode', 'Enable simulator mode', 'This workbench already is one')}
          {devToggle('highResolution', 'Enable high resolution', 'Drains glasses battery faster')}
        </IOSGroup>
      </div>
    </>
  )
}
