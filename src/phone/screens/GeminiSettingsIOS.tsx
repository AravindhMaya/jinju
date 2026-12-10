/** iOS counterpart to GeminiSettings.tsx's Camera activation picker. */

import { useSim } from '../../sim/store'
import { IOSPicker } from '../ui/IOSPicker'
import { IconInfo } from '../ui/icons'

const OPTIONS: { value: 'AUTOMATIC' | 'MANUAL_ONLY'; label: string; sup: string }[] = [
  {
    value: 'AUTOMATIC',
    label: 'Automatic (recommended)',
    sup:
      'Gemini will turn on your camera when you ask about your surroundings, such as ' +
      '“What kind of flower is this?” You can also turn it on manually.',
  },
  {
    value: 'MANUAL_ONLY',
    label: 'Manual only',
    sup: 'Double press the capture button when you want Gemini to see what you see',
  },
]

export function CameraActivationPickerIOS() {
  const w = useSim((s) => s.world)
  const dispatch = useSim((s) => s.dispatch)
  return (
    <IOSPicker
      title="Camera activation"
      intro="Choose how Gemini turns on the camera to answer questions about your surroundings"
      options={OPTIONS}
      selected={w.settings.geminiCameraActivation}
      onSelect={(value) => dispatch({ type: 'SET_GEMINI_CAMERA_ACTIVATION', value })}
      footer={
        <div className="ios-info-footer">
          <IconInfo />
          <span>Gemini can make mistakes.</span>
        </div>
      }
    />
  )
}
