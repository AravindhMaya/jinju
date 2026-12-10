/**
 * iOS counterpart to AppsSettings.tsx's Live translate info screen --
 * same simplified single-screen content (see that file's header for why
 * it's not Figma's full onboarding carousel), IOSNavBar + reused
 * app-card markup instead of AppBar.
 */

import { useNavigate } from 'react-router-dom'
import { IOSNavBar } from '../ui/IOSNavBar'
import { IconSwipeLeft, IconVoiceMatch } from '../ui/icons'
import { Toast } from '../ui/Toast'
import { useToast } from '../ui/useToast'

export function TranslateInfoIOS() {
  const nav = useNavigate()
  const toast = useToast()

  return (
    <>
      <IOSNavBar title="Live translate" onBack={() => nav(-1)} />
      <div className="screen" style={{ padding: 0 }}>
        <h2 style={{ fontSize: 22, lineHeight: '28px', fontWeight: 700, margin: '4px 20px 10px' }}>
          How to use Translate on Glasses
        </h2>
        <p className="ios-intro" style={{ padding: '0 20px 12px' }}>
          Real time translation of languages around you, here&rsquo;s how to get started:
        </p>

        <div className="app-card-group" style={{ padding: '0 16px 12px' }}>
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

        <button
          className="ios-btn"
          style={{ background: 'var(--ios-accent)', color: '#fff', borderRadius: 14 }}
          onClick={() => toast.show('Opens Google Translate setup')}
        >
          Set up Google Translate
        </button>
      </div>
      {toast.text && <Toast icon={<IconVoiceMatch />}>{toast.text}</Toast>}
    </>
  )
}
