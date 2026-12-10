/**
 * Gemini's one destination screen: Camera activation (node 3:69603). Root
 * list (Sub.tsx) points here from "Camera access for Gemini Live".
 */

import { useNavigate } from 'react-router-dom'
import { useSim } from '../../sim/store'
import { AppBar } from '../ui/AppBar'
import { IconInfo } from '../ui/icons'
import { RadioRow } from '../ui/RadioRow'

const OPTIONS: {
  value: 'AUTOMATIC' | 'MANUAL_ONLY'
  label: string
  sup: string
}[] = [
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

export function CameraActivationPicker() {
  const nav = useNavigate()
  const w = useSim((s) => s.world)
  const dispatch = useSim((s) => s.dispatch)

  return (
    <>
      <AppBar title="Camera activation" onBack={() => nav(-1)} />
      <div className="screen">
        <p className="led-intro">
          Choose how Gemini turns on the camera to answer questions about your surroundings
        </p>
        <div className="sgroup">
          {OPTIONS.map((o) => (
            <RadioRow
              key={o.value}
              label={o.label}
              sup={o.sup}
              selected={w.settings.geminiCameraActivation === o.value}
              onClick={() => dispatch({ type: 'SET_GEMINI_CAMERA_ACTIVATION', value: o.value })}
            />
          ))}
        </div>
        <div className="info-footer">
          <IconInfo />
          <span>Gemini can make mistakes.</span>
        </div>
      </div>
    </>
  )
}
