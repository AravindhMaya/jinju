/**
 * Camera settings' six picker screens -- the destinations "Photo aspect
 * ratio", "Video length", "Video resolution", "Top Shot", "Capture button"
 * and "Transfer settings" point to on the root list (Figma node 3:69543).
 * Same shape as Device settings' pickers: app bar, supporting text, a
 * .sgroup of RadioRow options.
 */

import { useNavigate } from 'react-router-dom'
import { useSim } from '../../sim/store'
import type { World } from '../../sim/types'
import { AppBar } from '../ui/AppBar'
import { RadioRow } from '../ui/RadioRow'

function Picker<K extends string | number>({
  title,
  intro,
  options,
  selected,
  onSelect,
}: {
  title: string
  intro?: string
  options: { value: K; label: string }[]
  selected: K
  onSelect: (v: K) => void
}) {
  const nav = useNavigate()
  return (
    <>
      <AppBar title={title} onBack={() => nav(-1)} />
      <div className="screen">
        {intro && <p className="led-intro">{intro}</p>}
        <div className="sgroup">
          {options.map((o) => (
            <RadioRow key={o.value} label={o.label} selected={o.value === selected} onClick={() => onSelect(o.value)} />
          ))}
        </div>
      </div>
    </>
  )
}

/* ---------- Photo aspect ratio ---------- */

const ASPECT_OPTIONS: { value: World['settings']['photoAspectRatio']; label: string }[] = [
  { value: 'FULL_3_4', label: 'Full image (3:4)' },
  { value: 'SQUARE_1_1', label: 'Square (1:1)' },
  { value: 'LANDSCAPE_4_3', label: 'Landscape (4:3)' },
  { value: 'WIDE_16_9', label: 'Wide crop (16:9)' },
]

/** width/height ratio for the live preview crop below. */
const ASPECT_RATIO_WH: Record<World['settings']['photoAspectRatio'], string> = {
  FULL_3_4: '3 / 4',
  SQUARE_1_1: '1 / 1',
  LANDSCAPE_4_3: '4 / 3',
  WIDE_16_9: '16 / 9',
}

export function AspectRatioPicker() {
  const nav = useNavigate()
  const w = useSim((s) => s.world)
  const dispatch = useSim((s) => s.dispatch)
  return (
    <>
      <AppBar title="Aspect ratio" onBack={() => nav(-1)} />
      <div className="screen">
        <p className="led-intro">Select the aspect ratio of photos captured with your glasses</p>
        <div className="aspect-preview">
          <div className="aspect-preview-crop" style={{ aspectRatio: ASPECT_RATIO_WH[w.settings.photoAspectRatio] }}>
            <img src={`${import.meta.env.BASE_URL}camera-aspect-preview.jpg`} alt="" />
          </div>
        </div>
        <div className="sgroup">
          {ASPECT_OPTIONS.map((o) => (
            <RadioRow
              key={o.value}
              label={o.label}
              selected={o.value === w.settings.photoAspectRatio}
              onClick={() => dispatch({ type: 'SET_PHOTO_ASPECT_RATIO', value: o.value })}
            />
          ))}
        </div>
      </div>
    </>
  )
}

/* ---------- Video length ---------- */

const VIDEO_LENGTH_OPTIONS: { value: World['settings']['videoLengthSec']; label: string }[] = [
  { value: 15, label: '15 seconds' },
  { value: 30, label: '30 seconds' },
  { value: 60, label: '60 seconds' },
  { value: 90, label: '90 seconds' },
  { value: 180, label: '3 minutes' },
]

export function VideoLengthPicker() {
  const w = useSim((s) => s.world)
  const dispatch = useSim((s) => s.dispatch)
  return (
    <Picker
      title="Video length"
      options={VIDEO_LENGTH_OPTIONS}
      selected={w.settings.videoLengthSec}
      onSelect={(sec) => dispatch({ type: 'SET_VIDEO_LENGTH', sec })}
    />
  )
}

/* ---------- Video resolution ---------- */

const VIDEO_RES_OPTIONS: { value: World['settings']['videoResolution']; label: string }[] = [
  { value: '1080P', label: '1080P' },
  { value: '3K', label: '3K' },
]

export function VideoResolutionPicker() {
  const w = useSim((s) => s.world)
  const dispatch = useSim((s) => s.dispatch)
  return (
    <Picker
      title="Video resolution"
      options={VIDEO_RES_OPTIONS}
      selected={w.settings.videoResolution}
      onSelect={(value) => dispatch({ type: 'SET_VIDEO_RESOLUTION', value })}
    />
  )
}

/* ---------- Top Shot ---------- */

const TOP_SHOT_OPTIONS: { value: World['settings']['topShot']; label: string }[] = [
  { value: 'OFF', label: 'Off' },
  { value: 'AUTO', label: 'Auto' },
  { value: 'ON', label: 'On' },
]

export function TopShotPicker() {
  const w = useSim((s) => s.world)
  const dispatch = useSim((s) => s.dispatch)
  return (
    <Picker
      title="Top Shot"
      intro="Top Shot captures a short video, so you can choose the frames that are worth saving."
      options={TOP_SHOT_OPTIONS}
      selected={w.settings.topShot}
      onSelect={(value) => dispatch({ type: 'SET_TOP_SHOT', value })}
    />
  )
}

/* ---------- Capture button ---------- */

const CAPTURE_BUTTON_OPTIONS: { value: World['settings']['captureButtonMode']; label: string }[] = [
  { value: 'PHOTO_QUICK', label: 'Quick-press to take a photo. Long-press to record video.' },
  { value: 'VIDEO_QUICK', label: 'Quick-press to record video. Long-press to take a photo.' },
]

export function CaptureButtonPicker() {
  const w = useSim((s) => s.world)
  const dispatch = useSim((s) => s.dispatch)
  return (
    <Picker
      title="Capture button"
      intro="Decide what a quick press and a long press would do."
      options={CAPTURE_BUTTON_OPTIONS}
      selected={w.settings.captureButtonMode}
      onSelect={(value) => dispatch({ type: 'SET_CAPTURE_BUTTON_MODE', value })}
    />
  )
}

/* ---------- Transfer settings ---------- */

const TRANSFER_OPTIONS: { value: World['settings']['transferMode']; label: string }[] = [
  { value: 'AUTO_IMPORT', label: 'Auto-import' },
  { value: 'IMPORT_WHILE_CHARGING', label: 'Import while charging' },
  { value: 'MANUAL_ONLY', label: 'Manual import only' },
]

export function TransferSettingsPicker() {
  const w = useSim((s) => s.world)
  const dispatch = useSim((s) => s.dispatch)
  return (
    <Picker
      title="Transfer settings"
      intro="Photos and videos transferred from your glasses appear in your phone's camera roll."
      options={TRANSFER_OPTIONS}
      selected={w.settings.transferMode}
      onSelect={(value) => dispatch({ type: 'SET_TRANSFER_MODE', value })}
    />
  )
}
