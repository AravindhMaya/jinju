/**
 * One screen, one button.
 *
 * Meta's own flow is three moves -- scan the QR on the box, install the app, tap
 * "Set up a device". Someone holding new glasses wants them on their face, not a
 * feature carousel. There is no guest path because Gemini requires an account,
 * which is exactly why sign-in must be one tap and not a form.
 *
 * The single action is "Continue with Google" rather than a big primary button
 * beside a greyed-out one. The previous version dimmed the control that actually
 * did the work, which reads as "the thing you need is broken".
 */

import { useSim } from '../../sim/store'

export function Welcome() {
  const dispatch = useSim((s) => s.dispatch)

  return (
    <div className="ob">
      <div className="spacer" />

      <div className="hero" style={{ padding: 0 }}>
        <img src={`${import.meta.env.BASE_URL}glasses-front.png`} alt="" />
      </div>

      <h1 style={{ textAlign: 'center' }}>Jinju</h1>
      <p style={{ textAlign: 'center' }}>
        Audio-first AI glasses. No screen, no camera roll to scroll &mdash; this app is
        how they tell you what is going on.
      </p>

      <div className="spacer" />

      <div className="actions">
        <button className="btn-filled" onClick={() => dispatch({ type: 'SIGN_IN' })}>
          Continue with Google
        </button>
      </div>

      <p className="fineprint">
        By continuing you agree to the <a href="#terms">Terms of Service</a> and
        acknowledge the <a href="#privacy">Privacy Policy</a>.
      </p>
    </div>
  )
}
