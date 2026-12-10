/**
 * Accessibility's one destination screen: the Speech rate picker (node
 * 3:69540). Root list (Sub.tsx) used to cycle this setting in place with no
 * dedicated screen -- Figma has a real one, five named steps in a radio
 * list, same shape as every other picker in this app.
 */

import { useNavigate } from 'react-router-dom'
import { SPEECH_RATE_STEPS } from '../../sim/speechRate'
import { useSim } from '../../sim/store'
import { AppBar } from '../ui/AppBar'
import { RadioRow } from '../ui/RadioRow'

export function SpeechRatePicker() {
  const nav = useNavigate()
  const w = useSim((s) => s.world)
  const dispatch = useSim((s) => s.dispatch)

  return (
    <>
      <AppBar title="Speech rate" onBack={() => nav(-1)} />
      <div className="screen">
        <p className="led-intro">Adjust the talking speed of the system voice</p>
        <div className="sgroup">
          {SPEECH_RATE_STEPS.map((s) => (
            <RadioRow
              key={s.value}
              label={s.label}
              selected={w.settings.speechRate === s.value}
              onClick={() => dispatch({ type: 'SET_SPEECH_RATE', value: s.value })}
            />
          ))}
        </div>
      </div>
    </>
  )
}
