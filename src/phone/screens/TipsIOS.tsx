/**
 * Tips & Support's iOS screens -- content ported from Tips.tsx's
 * TipsRoot/TipsLeds/TipsFeedback. Tutorial deliberately keeps rendering
 * Android's exact component for both platforms -- it's a full-bleed
 * dark takeover with no nav bar/list chrome to speak of (see Tips.tsx's
 * own header on why it's dark regardless of theme), so there's no real
 * "iOS version" of it to build; reused on purpose, not a gap. The
 * feedback sheet reuses Android's .scrim/.sheet overlay as-is, same
 * flagged scope note as SystemSettingsIOS.tsx's confirm modals.
 */

import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useSim } from '../../sim/store'
import { IOSGroup, IOSRow } from '../ui/IOSGroup'
import { IOSNavBar } from '../ui/IOSNavBar'
import { IconLightMode, IconMail, IconSupport, IconTour } from '../ui/icons'

export function TipsRootIOS() {
  const nav = useNavigate()
  const [feedbackSheet, setFeedbackSheet] = useState(false)

  return (
    <>
      <IOSNavBar title="Tips & Support" onBack={() => nav(-1)} />
      <div className="screen" style={{ padding: 0 }}>
        <IOSGroup>
          <IOSRow Icon={IconTour} label="Tutorial" onClick={() => nav('/tips/tutorial')} />
          <IOSRow Icon={IconLightMode} label="LEDs" onClick={() => nav('/tips/leds')} />
        </IOSGroup>
        <IOSGroup>
          <IOSRow Icon={IconMail} label="Send feedback" onClick={() => setFeedbackSheet(true)} />
          <IOSRow Icon={IconSupport} label="Support" sup="Opens Google's support site" />
        </IOSGroup>
      </div>

      {feedbackSheet && (
        <div className="scrim" role="dialog" aria-modal="true" aria-labelledby="fb-h-ios">
          <div className="sheet" style={{ fontFamily: 'var(--ios-font)' }}>
            <h2 id="fb-h-ios" style={{ fontSize: 19, fontWeight: 700 }}>
              Send feedback to Google
            </h2>
            <ul className="fb-options">
              <li>Answer a few questions</li>
              <li>Edit your screenshot</li>
              <li>Share your feedback</li>
            </ul>
            <p className="fb-legal">
              Some account &amp; system information may be sent to Google, subject to our Privacy Policy &amp; Terms
              of Service. Go to Legal Help to report illegal content.
            </p>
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
                onClick={() => setFeedbackSheet(false)}
              >
                Cancel
              </button>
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
  { color: '#ea4335', label: 'Solid red', sup: 'Charging' },
  { color: '#ea4335', label: 'Blinking red', sup: 'Powering off due to low battery or overheating' },
] as const

export function TipsLedsIOS() {
  const nav = useNavigate()
  return (
    <>
      <IOSNavBar title="LEDs" onBack={() => nav(-1)} />
      <div className="screen" style={{ padding: 0 }}>
        <p className="ios-intro">
          Your glasses are equipped with two lights: one outer light that lets others know when
          your camera is turned on, and an inner light that shows the status of your glasses.
        </p>

        <div className="ios-section-label">Inner status light</div>
        <IOSGroup>
          {INNER_LED_LEGEND.map((row, i) => (
            <IOSRow
              key={i}
              label={row.label}
              sup={row.sup}
              leading={<span className="led-dot" style={{ background: row.color }} />}
            />
          ))}
        </IOSGroup>

        <div className="ios-section-label">Outer camera light</div>
        <IOSGroup>
          <IOSRow label="Solid white" sup="Camera is active" leading={<span className="led-dot" style={{ background: '#fff' }} />} />
        </IOSGroup>
      </div>
    </>
  )
}

/* ---------- send feedback composer ---------- */

export function TipsFeedbackIOS() {
  const dispatch = useSim((s) => s.dispatch)
  const nav = useNavigate()
  const [text, setText] = useState('')
  const [sent, setSent] = useState(false)

  if (sent) {
    return (
      <div className="scrim" role="dialog" aria-modal="true" aria-labelledby="sent-h-ios">
        <div className="sheet" style={{ textAlign: 'center', fontFamily: 'var(--ios-font)' }}>
          <h2 id="sent-h-ios" style={{ fontWeight: 700 }}>
            Feedback sent
          </h2>
          <p style={{ color: 'var(--ios-mid)', marginBottom: 4 }}>Thanks for helping improve Jinju.</p>
          <div className="sheet-actions">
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
              onClick={() => nav('/tips')}
            >
              Done
            </button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <>
      <IOSNavBar title="Send feedback" onBack={() => nav(-1)} />
      <div className="screen fb-compose" style={{ padding: '0 20px' }}>
        <h2>Send feedback to Google</h2>
        <label className="fb-label" htmlFor="fb-text-ios">
          Could you describe your issue?
        </label>
        <textarea
          id="fb-text-ios"
          className="fb-textarea"
          placeholder="Share your experience with glasses"
          value={text}
          onChange={(e) => setText(e.target.value)}
          rows={5}
        />
        <p className="fb-hint">Please don&rsquo;t include sensitive information</p>

        <button
          className="ios-btn"
          style={{
            background: text.trim() ? 'var(--ios-accent)' : 'var(--ios-fill-quiet)',
            color: text.trim() ? '#fff' : 'var(--ios-mid)',
            borderRadius: 14,
            marginTop: 16,
          }}
          disabled={!text.trim()}
          onClick={() => {
            dispatch({ type: 'FEEDBACK_SENT' })
            setSent(true)
          }}
        >
          Send
        </button>
      </div>
    </>
  )
}
