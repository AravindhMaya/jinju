/**
 * Tips & Support.
 *
 * Four real destinations (Figma section "Tips and Support Settings", node
 * 3:69764) behind a root list -- this used to be the one row that just said
 * "not in the spec yet." It was; now it's read in.
 *
 * LEDs is a static reference legend in Figma, not a live readout -- and it
 * stays that way here on purpose. resolveLed() could drive a "this is what
 * yours is doing right now" highlight, but Figma's own copy for this legend
 * says charging is "Solid red," while resolveLed() -- built straight from
 * the platform spec (p144) -- says charging is white. Wiring live state
 * into a legend that disagrees with the sim's own source of truth would
 * either misrepresent the sim or silently overrule the spec; better to
 * surface the conflict than paper over it with a highlight. Noted below,
 * not resolved.
 */

import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useSim } from '../../sim/store'
import { AppBar } from '../ui/AppBar'
import {
  IconClose,
  IconLightMode,
  IconMail,
  IconSupport,
  IconTour,
} from '../ui/icons'

/* ---------- shared root-list primitives (same classes Sub.tsx's rows use) ---------- */

function Row({
  Icon,
  label,
  onClick,
}: {
  Icon: (p: { size?: number }) => React.ReactElement
  label: string
  onClick: () => void
}) {
  return (
    <button className="srow tappable" onClick={onClick}>
      <span className="ic">
        <Icon />
      </span>
      <span className="txt">
        <span className="lbl">{label}</span>
      </span>
    </button>
  )
}

/* ---------- root ---------- */

export function TipsRoot() {
  const nav = useNavigate()
  const [feedbackSheet, setFeedbackSheet] = useState(false)

  return (
    <>
      <AppBar title="Tips & support" onBack={() => nav(-1)} />
      <div className="screen">
        <div className="sgroup">
          <Row Icon={IconTour} label="Tutorial" onClick={() => nav('/tips/tutorial')} />
          <Row Icon={IconLightMode} label="LEDs" onClick={() => nav('/tips/leds')} />
        </div>
        <div className="sgroup">
          <Row Icon={IconMail} label="Send feedback" onClick={() => setFeedbackSheet(true)} />
          <div className="srow">
            <span className="ic">
              <IconSupport />
            </span>
            <span className="txt">
              <span className="lbl">Support</span>
              {/* No destination screen exists for this row in Figma either --
                  same shape of gap as Gemini's row: it deep-links to Google's
                  own support surface, not a screen this app owns. */}
              <span className="sup">Opens Google's support site</span>
            </span>
          </div>
        </div>
      </div>

      {feedbackSheet && (
        <div className="scrim" role="dialog" aria-modal="true" aria-labelledby="fb-h">
          <div className="sheet">
            <h2 id="fb-h">Send feedback to Google</h2>
            <ul className="fb-options">
              <li>Answer a few questions</li>
              <li>Edit your screenshot</li>
              <li>Share your feedback</li>
            </ul>
            <p className="fb-legal">
              Some account &amp; system information may be sent to Google, subject to our
              Privacy Policy &amp; Terms of Service. Go to Legal Help to report illegal
              content.
            </p>
            <div className="sheet-actions">
              <button className="btn-outlined" onClick={() => setFeedbackSheet(false)}>
                Cancel
              </button>
              <button
                className="btn-filled"
                onClick={() => {
                  setFeedbackSheet(false)
                  nav('/tips/feedback')
                }}
              >
                Get started
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}

/* ---------- LEDs reference ---------- */

const INNER_LED_LEGEND = [
  { color: '#fff', label: 'Breathing white', sup: 'Powering on' },
  { color: '#4285f4', label: 'Breathing blue', sup: 'Pairing' },
  { color: '#34a853', label: 'Solid green', sup: 'Microphone or camera is active' },
  // Figma's own copy, not ours -- see the file header note above.
  { color: '#ea4335', label: 'Solid red', sup: 'Charging' },
  { color: '#ea4335', label: 'Blinking red', sup: 'Powering off due to low battery or overheating' },
] as const

export function TipsLeds() {
  const nav = useNavigate()

  return (
    <>
      <AppBar title="LEDs" onBack={() => nav(-1)} />
      <div className="screen">
        <p className="led-intro">
          Your glasses are equipped with two lights: one outer light that lets others know
          when your camera is turned on, and an inner light that shows the status of your
          glasses.
        </p>

        <div className="section-label">Inner status light</div>
        <div className="sgroup">
          {INNER_LED_LEGEND.map((row, i) => (
            <div className="srow" key={i}>
              <span className="led-dot" style={{ background: row.color }} />
              <span className="txt">
                <span className="lbl">{row.label}</span>
                <span className="sup">{row.sup}</span>
              </span>
            </div>
          ))}
        </div>

        <div className="section-label">Outer camera light</div>
        <div className="sgroup">
          <div className="srow">
            <span className="led-dot" style={{ background: '#fff' }} />
            <span className="txt">
              <span className="lbl">Solid white</span>
              <span className="sup">Camera is active</span>
            </span>
          </div>
        </div>
      </div>
    </>
  )
}

/* ---------- tutorial (dark, 2 cards) ---------- */

const TUTORIAL_CARDS = [
  {
    title: 'When recording, the outer light turns on',
    body: "This lets people nearby know you're recording. Always respect others' privacy.",
    image: 'tutorial-outer-led.png',
  },
  {
    title: 'The inner light shows the status of your Glasses',
    body: 'For example, it turns green when an app uses the camera or mic, or red when the battery is low.',
    image: 'tutorial-inner-led.png',
  },
] as const

export function TipsTutorial() {
  const nav = useNavigate()
  const [i, setI] = useState(0)
  const card = TUTORIAL_CARDS[i]

  return (
    <div className="tutorial">
      <button className="tutorial-close" onClick={() => nav('/tips')} aria-label="Close tutorial">
        <IconClose size={20} />
      </button>

      <div className="tutorial-dots">
        {TUTORIAL_CARDS.map((_, d) => (
          <span key={d} className={d === i ? 'on' : ''} />
        ))}
      </div>

      <div className="tutorial-body">
        <h1>{card.title}</h1>
        <p>{card.body}</p>
      </div>

      <img
        className="tutorial-hero"
        src={`${import.meta.env.BASE_URL}${card.image}`}
        alt=""
      />

      <button
        className="btn-filled tutorial-cta"
        onClick={() => (i < TUTORIAL_CARDS.length - 1 ? setI(i + 1) : nav('/tips'))}
      >
        Got it
      </button>
    </div>
  )
}

/* ---------- send feedback composer ---------- */

export function TipsFeedback() {
  const dispatch = useSim((s) => s.dispatch)
  const nav = useNavigate()
  const [text, setText] = useState('')
  const [sent, setSent] = useState(false)

  if (sent) {
    return (
      <div className="scrim" role="dialog" aria-modal="true" aria-labelledby="sent-h">
        <div className="sheet" style={{ textAlign: 'center' }}>
          <h2 id="sent-h">Feedback sent</h2>
          <p style={{ color: 'var(--md-on-surface-variant)', marginBottom: 4 }}>
            Thanks for helping improve Jinju.
          </p>
          <div className="sheet-actions">
            <button className="btn-filled" style={{ flex: 1 }} onClick={() => nav('/tips')}>
              Done
            </button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <>
      <AppBar title="Send feedback" onBack={() => nav(-1)} />
      <div className="screen fb-compose">
        <h2>Send feedback to Google</h2>
        <label className="fb-label" htmlFor="fb-text">
          Could you describe your issue?
        </label>
        <textarea
          id="fb-text"
          className="fb-textarea"
          placeholder="Share your experience with glasses"
          value={text}
          onChange={(e) => setText(e.target.value)}
          rows={5}
        />
        <p className="fb-hint">Please don&rsquo;t include sensitive information</p>

        <div className="spacer" />
        <div className="actions">
          <button
            className="btn-filled"
            disabled={!text.trim()}
            onClick={() => {
              // No real backend to send to -- this is the honest version of
              // "submit": it logs the attempt to the sim's own timeline
              // (visible on the rail) instead of pretending to phone home.
              dispatch({ type: 'FEEDBACK_SENT' })
              setSent(true)
            }}
          >
            Send
          </button>
        </div>
      </div>
    </>
  )
}

