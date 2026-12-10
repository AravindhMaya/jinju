/**
 * Pairing.
 *
 * The screen the whole onboarding turns on, because it is the one with a real
 * deadline: the glasses advertise for five minutes and then stop, turning their
 * LED off (spec pp. 42-43). A spinner here is a lie about a peripheral that has
 * already given up, so the countdown is a first-class state and the remedy
 * appears the instant it expires, not buried in help.
 *
 * The preflight sits before all of it. The spec lists conditions that block
 * pairing outright; discovering them halfway through is how a setup becomes a
 * support ticket.
 *
 * Two things here are deliberate and easy to undo by accident:
 *
 *  - The countdown is NOT the largest thing on the screen. It used to be, and a
 *    46px clock ticking toward failure is the most anxious element you can put
 *    in front of someone holding unfamiliar hardware. It sits under the device
 *    it describes, at the size of a supporting fact.
 *
 *  - Pairing gets a success state before the app moves on. The single most
 *    emotionally loaded second in owning this product is the one where it
 *    works, and routing straight to the root spends it on nothing.
 */

import { useEffect, useState } from 'react'
import { fmtClock } from '../../sim/clock'
import { useSim } from '../../sim/store'
import { GlassesOutline, SeverityBadge, Spinner } from '../ui/icons'

function Frame({ title, sub, children }: { title: string; sub?: string; children?: React.ReactNode }) {
  return (
    <div className="ob">
      <h1>{title}</h1>
      {sub && <p>{sub}</p>}
      {children}
    </div>
  )
}

export function Pair() {
  const w = useSim((s) => s.world)
  const dispatch = useSim((s) => s.dispatch)
  const [paired, setPaired] = useState(false)

  // Hold the success state briefly, then commit. The bond flips `bonded`, and
  // the derived router takes it from there.
  useEffect(() => {
    if (!paired) return
    const t = setTimeout(() => dispatch({ type: 'PAIR_CONFIRM' }), 1400)
    return () => clearTimeout(t)
  }, [paired, dispatch])

  if (paired) {
    return (
      <div className="ob" style={{ justifyContent: 'center', textAlign: 'center' }}>
        <div className="spacer" />
        <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 20 }}>
          <SeverityBadge severity="SUCCESS" size={56} />
        </div>
        <h1 style={{ textAlign: 'center' }}>Paired</h1>
        <p style={{ textAlign: 'center' }}>
          Jinju is connected. Put them on and say &ldquo;Hey Google&rdquo; to start.
        </p>
        <div className="spacer" />
      </div>
    )
  }

  // ---- preflight -------------------------------------------------------
  if (!w.phone.bt) {
    return (
      <Frame
        title="Turn on Bluetooth"
        sub="Your glasses connect over Bluetooth. Without it there is nothing to set up — audio can never reach them."
      >
        <div className="alerts" style={{ marginTop: 20 }}>
          <div className="alert" data-sev="CRITICAL">
            <div className="main">
              <span className="lead">
                <SeverityBadge severity="CRITICAL" />
              </span>
              <span className="t">Bluetooth is off</span>
              <span className="b">This check runs before pairing, not during it.</span>
            </div>
          </div>
        </div>
        <div className="spacer" />
        <div className="actions">
          <button className="btn-filled" onClick={() => dispatch({ type: 'PHONE_BT', on: true })}>
            Turn on Bluetooth
          </button>
        </div>
      </Frame>
    )
  }

  // ---- device not ready --------------------------------------------------
  if (w.power === 'OFF' || w.power === 'HIBERNATE') {
    return (
      <Frame
        title="Turn on your glasses"
        sub="Slide the power switch on the right temple toward the lenses."
      >
        <div className="hero" style={{ paddingTop: 34 }}>
          <div className="placeholder">
            <GlassesOutline size={210} />
          </div>
          <div className="status">
            <Spinner size={14} stroke={2} />
            Waiting for your glasses&hellip;
          </div>
        </div>
        <div className="spacer" />
      </Frame>
    )
  }

  if (w.power === 'BOOTING') {
    return (
      <Frame title="Starting up" sub="The light on the inside of the right lens is pulsing white.">
        <div className="hero" style={{ paddingTop: 34 }}>
          <div className="placeholder">
            <GlassesOutline size={210} />
          </div>
          <div className="status">
            <Spinner size={14} stroke={2} />
            Connecting&hellip;
          </div>
        </div>
        <div className="spacer" />
      </Frame>
    )
  }

  // ---- advertising -------------------------------------------------------
  const advertising = w.advertisingUntilMs !== null
  const left = advertising ? Math.max(0, w.advertisingUntilMs! - w.nowMs) : 0

  if (advertising) {
    return (
      <Frame title="Glasses found" sub="Keep them close to your phone.">
        <div className="found">
          <img
            src={`${import.meta.env.BASE_URL}glasses-front.png`}
            alt=""
            style={{ width: 64, height: 'auto' }}
          />
          <span style={{ minWidth: 0 }}>
            <span className="nm" style={{ display: 'block' }}>
              Jinju
            </span>
            <span className="sub">Ready to pair &middot; discoverable for {fmtClock(left)}</span>
          </span>
        </div>

        <div className="spacer" />

        <div className="actions">
          <button className="btn-filled" onClick={() => setPaired(true)}>
            Pair
          </button>
        </div>
        <p className="fineprint">
          Your glasses stay discoverable for five minutes, then stop to save battery.
        </p>
      </Frame>
    )
  }

  // ---- not discoverable ---------------------------------------------------
  // Two different situations wear this screen, and they need different copy.
  // "They stopped after five minutes" is a correct explanation of a state a
  // brand-new owner has not been in, and telling it to them on first run is
  // simply false.
  const everAdvertised = w.lastAdvertChirpMs > 0

  return (
    <Frame
      title="Make your glasses discoverable"
      sub={
        everAdvertised
          ? 'They stopped advertising after five minutes to save battery.'
          : 'Your glasses are on, but not broadcasting yet.'
      }
    >
      <div className="alerts" style={{ marginTop: 20 }}>
        <div className="alert" data-sev="INFO">
          <div className="main">
            <span className="lead">
              <SeverityBadge severity="INFO" />
            </span>
            <span className="t">Tap the touchpad once</span>
            <span className="b">
              A single tap on the right temple makes them discoverable again. Holding
              the camera button for three seconds does the same thing.
            </span>
          </div>
        </div>
      </div>

      <div className="spacer" />

      {/* Simulator affordance, not a product control: on real hardware the tap
          happens on the glasses and this screen just advances. */}
      <div className="actions">
        <button className="btn-outlined" onClick={() => dispatch({ type: 'HW_TOUCHPAD_TAP' })}>
          Simulate the tap
        </button>
      </div>
    </Frame>
  )
}
