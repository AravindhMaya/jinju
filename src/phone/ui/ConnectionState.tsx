/**
 * Home's device band for every connection state the spec draws (p224-225),
 * shared by Android and iOS so the two can't drift apart. Which state applies
 * is decided by connection() in Glasses.tsx; this only draws it.
 *
 * Two visuals, and the difference matters. A greyed-out photo means "your
 * glasses, not here right now" -- paired, just not reachable or not linked.
 * The dashed outline is reserved for having no glasses at all (unpaired, the
 * Pair screen), which is how the deck draws it.
 */

import { useSim } from '../../sim/store'
import type { Conn } from '../screens/Glasses'
import { IconBluetoothOff, Spinner } from './icons'

/** Glasses the phone is actually talking to. Everything else is greyed. */
export const isLive = (c: Conn) => c === 'CONNECTED' || c === 'DEGRADED'

export function HeroGlasses({ conn }: { conn: Conn }) {
  return (
    <img
      className={isLive(conn) ? undefined : 'hero-faded'}
      src={`${import.meta.env.BASE_URL}glasses-front.png`}
      alt=""
    />
  )
}

function Disconnected() {
  return (
    <div className="status" data-tone="critical">
      <IconBluetoothOff size={15} />
      Disconnected
    </div>
  )
}

/**
 * Everything under the glasses when they aren't live. Returns null for the two
 * live states -- those keep each platform's own battery status line.
 */
export function NotLiveDetail({ conn }: { conn: Conn }) {
  const d = useSim((s) => s.dispatch)

  switch (conn) {
    case 'CONNECTING':
    case 'UPDATING':
      return (
        <div className="status">
          <Spinner size={14} stroke={2} />
          {conn === 'CONNECTING' ? 'Connecting…' : 'Updating…'}
        </div>
      )

    // p225: "Reachable but can't connect" offers Connect; once tapped the same
    // button reads "Connecting" and tapping it again cancels the attempt.
    case 'CAN_CONNECT':
    case 'RECONNECTING':
      return (
        <>
          {conn === 'CAN_CONNECT' ? (
            <button className="conn-btn filled" onClick={() => d({ type: 'CONNECT_REQUEST' })}>
              Connect
            </button>
          ) : (
            <button
              className="conn-btn outlined"
              onClick={() => d({ type: 'CANCEL_CONNECT' })}
              aria-label="Connecting. Tap to cancel"
            >
              Connecting
            </button>
          )}
          <div className="conn-caption">Reachable but can&rsquo;t connect</div>
          <Disconnected />
        </>
      )

    // p225, "Paired but not reachable": off, asleep or out of range look the
    // same from the phone, so it names the likeliest one.
    case 'NOT_REACHABLE':
      return (
        <>
          <div className="conn-caption">Glasses far away</div>
          <Disconnected />
        </>
      )

    case 'BT_OFF':
      return <Disconnected />

    default:
      return null
  }
}
