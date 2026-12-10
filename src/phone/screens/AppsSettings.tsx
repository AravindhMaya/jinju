/**
 * Apps' one destination: the Live translate "how to use" screen (node
 * 3:69676/3:69677, "*\/Apps-Translate"). Figma's version is a full onboarding
 * carousel with animated Gemini-talking illustrations and a multi-segment
 * progress bar implying several more steps than the one frame pulled here --
 * simplified to a single info screen with the two promo cards' real copy,
 * using plain icons in place of the illustration assets (too elaborate to
 * faithfully reproduce, so simplified rather than skipped).
 */

import { useNavigate } from 'react-router-dom'
import { AppBar } from '../ui/AppBar'
import { IconSwipeLeft, IconVoiceMatch } from '../ui/icons'
import { Toast } from '../ui/Toast'
import { useToast } from '../ui/useToast'

export function TranslateInfo() {
  const nav = useNavigate()
  const toast = useToast()

  return (
    <>
      <AppBar title="Live translate" onBack={() => nav(-1)} />
      <div className="screen">
        <h2 style={{ fontSize: 26, lineHeight: '32px', fontWeight: 600, margin: '8px 0 12px' }}>
          How to use Translate on Glasses
        </h2>
        <p className="led-intro" style={{ padding: '0 4px 12px' }}>
          Real time translation of languages around you, here&rsquo;s how to get started:
        </p>

        <div className="app-card-group">
          <div className="app-card">
            <span className="app-card-icon">
              <IconVoiceMatch />
            </span>
            <div>
              <div className="app-card-title" style={{ fontSize: 16, lineHeight: '24px' }}>
                Start with voice
              </div>
              <div className="app-card-sup">&ldquo;Hey Google, start translating French&rdquo;</div>
            </div>
          </div>
          <div className="app-card">
            <span className="app-card-icon">
              <IconSwipeLeft />
            </span>
            <div>
              <div className="app-card-title" style={{ fontSize: 16, lineHeight: '24px' }}>
                Swipe back to end
              </div>
              <div className="app-card-sup">Swipe back on touchpad to end translation session</div>
            </div>
          </div>
        </div>

        <div className="spacer" />
        <div className="actions">
          <button
            className="btn-filled"
            style={{ width: '100%' }}
            onClick={() => toast.show('Opens Google Translate setup')}
          >
            Set up Google Translate
          </button>
        </div>
      </div>
      {toast.text && <Toast icon={<IconVoiceMatch />}>{toast.text}</Toast>}
    </>
  )
}
