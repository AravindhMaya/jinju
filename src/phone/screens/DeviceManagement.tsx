/**
 * "Your glasses" (Figma section 3:69691, "Multiple Devices") -- shows the
 * primary device (derived from the existing single-device state that
 * drives the rest of this sim) plus any additional paired devices. See the
 * GAP note on World.devices (sim/types.ts) for why the primary device
 * isn't itself stored in that array, and why additional devices are real
 * to look at but not deep-simulated.
 *
 * Not linked from anywhere in Home's confirmed settings list -- reachable
 * from the rail's Flows jump list instead.
 */

import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useSim } from '../../sim/store'
import type { DeviceBrand, PairedDevice, World } from '../../sim/types'
import { AppBar } from '../ui/AppBar'
import { IconAdd, IconBluetooth, IconBluetoothOff, IconLink } from '../ui/icons'

const BRAND_ASSET: Record<DeviceBrand, { logo: string; image: string }> = {
  WP: { logo: 'devices/wp-logo.svg', image: 'devices/wp-glasses.png' },
  GENTLE_MONSTER: { logo: 'devices/gm-logo.svg', image: 'devices/gm-glasses.png' },
}

function asset(path: string) {
  return `${import.meta.env.BASE_URL}${path}`
}

function primaryDevice(w: World): PairedDevice {
  return {
    id: 'primary',
    ownerName: 'Jinju',
    brand: 'WP',
    connection: w.bonded && w.linkBT === 'CONNECTED' ? 'CONNECTED' : 'DISCONNECTED',
    battery: Math.round(w.battery.glasses),
  }
}

function DeviceCard({
  device,
  onManage,
  onConnect,
}: {
  device: PairedDevice
  onManage: () => void
  onConnect?: () => void
}) {
  const asset_ = BRAND_ASSET[device.brand]
  return (
    <div className="device-card">
      <div className="device-card-head">
        <h2>{device.ownerName}</h2>
        <button onClick={onManage} aria-label={`Manage ${device.ownerName}`}>
          <IconLink />
        </button>
      </div>
      <img className="device-card-image" src={asset(asset_.image)} alt="" />
      <img className="device-card-logo" src={asset(asset_.logo)} alt="" />
      {device.connection === 'CONNECTING' ? (
        <div className="device-status">Connecting&hellip;</div>
      ) : (
        <div className="device-status">
          {device.connection === 'CONNECTED' ? <IconBluetooth /> : <IconBluetoothOff />}
          {device.connection === 'CONNECTED' ? 'Connected' : 'Disconnected'}
          {device.connection === 'CONNECTED' && (
            <>
              <span>&middot;</span>
              {device.battery}%
            </>
          )}
        </div>
      )}
      {device.connection === 'DISCONNECTED' && onConnect && (
        <button className="device-connect-btn" onClick={onConnect}>
          <IconBluetooth />
          Connect
        </button>
      )}
    </div>
  )
}

export function DevicesRoot() {
  const nav = useNavigate()
  const w = useSim((s) => s.world)
  const dispatch = useSim((s) => s.dispatch)
  const [unpairing, setUnpairing] = useState<PairedDevice | null>(null)

  const primary = primaryDevice(w)

  return (
    <>
      <AppBar
        title="Your glasses"
        onBack={() => nav(-1)}
        trailing={
          <button
            className="trailing-action"
            onClick={() => dispatch({ type: 'ADD_DEVICE', ownerName: "Stevie's glasses", brand: 'GENTLE_MONSTER' })}
            aria-label="Add device"
          >
            <IconAdd />
          </button>
        }
      />
      <div className="screen">
        <div className="devices-list">
          {/* The primary device's own unpair/factory-reset flow already lives
              in System settings -- "manage" here points there rather than
              duplicating that logic. */}
          <DeviceCard device={primary} onManage={() => nav('/device')} />
          {w.devices.map((d) => (
            <DeviceCard
              key={d.id}
              device={d}
              onManage={() => setUnpairing(d)}
              onConnect={() => dispatch({ type: 'CONNECT_DEVICE', id: d.id })}
            />
          ))}
        </div>
      </div>

      {unpairing && (
        <div className="scrim" role="dialog" aria-modal="true" aria-labelledby="unpair-dev-h">
          <div className="sheet" style={{ textAlign: 'center' }}>
            <h2 id="unpair-dev-h" style={{ fontSize: 19, lineHeight: 1.3 }}>
              Unpair {unpairing.ownerName}?
            </h2>
            <p style={{ color: 'var(--md-on-surface-variant)', fontSize: 14, lineHeight: 1.45, margin: '10px 0 20px' }}>
              You can pair it again later from this screen.
            </p>
            <div className="sheet-actions">
              <button className="btn-outlined" onClick={() => setUnpairing(null)}>
                Cancel
              </button>
              <button
                className="btn-filled danger"
                onClick={() => {
                  dispatch({ type: 'REMOVE_DEVICE', id: unpairing.id })
                  setUnpairing(null)
                }}
              >
                Unpair
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
