/** iOS counterpart to AccessibilitySettings.tsx's Speech rate picker. */

import { SPEECH_RATE_STEPS } from '../../sim/speechRate'
import { useSim } from '../../sim/store'
import { IOSPicker } from '../ui/IOSPicker'

export function SpeechRatePickerIOS() {
  const w = useSim((s) => s.world)
  const dispatch = useSim((s) => s.dispatch)
  return (
    <IOSPicker
      title="Speech rate"
      intro="Adjust the talking speed of the system voice"
      options={SPEECH_RATE_STEPS.map((s) => ({ value: s.value, label: s.label }))}
      selected={w.settings.speechRate}
      onSelect={(value) => dispatch({ type: 'SET_SPEECH_RATE', value })}
    />
  )
}
