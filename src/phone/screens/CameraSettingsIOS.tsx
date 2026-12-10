/**
 * iOS counterpart to CameraSettings.tsx's six picker screens -- same
 * content (options, values, dispatch), IOSPicker instead of Sub.tsx's
 * Picker/RadioRow. Aspect ratio keeps its live crop preview, reusing
 * Android's .aspect-preview markup (phone-ios.css re-tints it).
 */

import { useSim } from '../../sim/store'
import type { World } from '../../sim/types'
import { IOSPicker } from '../ui/IOSPicker'

const ASPECT_OPTIONS: { value: World['settings']['photoAspectRatio']; label: string }[] = [
  { value: 'FULL_3_4', label: 'Full image (3:4)' },
  { value: 'SQUARE_1_1', label: 'Square (1:1)' },
  { value: 'LANDSCAPE_4_3', label: 'Landscape (4:3)' },
  { value: 'WIDE_16_9', label: 'Wide crop (16:9)' },
]

const ASPECT_RATIO_WH: Record<World['settings']['photoAspectRatio'], string> = {
  FULL_3_4: '3 / 4',
  SQUARE_1_1: '1 / 1',
  LANDSCAPE_4_3: '4 / 3',
  WIDE_16_9: '16 / 9',
}

export function AspectRatioPickerIOS() {
  const w = useSim((s) => s.world)
  const dispatch = useSim((s) => s.dispatch)
  return (
    <IOSPicker
      title="Aspect ratio"
      intro="Select the aspect ratio of photos captured with your glasses"
      options={ASPECT_OPTIONS}
      selected={w.settings.photoAspectRatio}
      onSelect={(value) => dispatch({ type: 'SET_PHOTO_ASPECT_RATIO', value })}
      footer={
        <div className="aspect-preview" style={{ margin: '4px 20px 12px' }}>
          <div
            className="aspect-preview-crop"
            style={{ aspectRatio: ASPECT_RATIO_WH[w.settings.photoAspectRatio] }}
          >
            <img src={`${import.meta.env.BASE_URL}camera-aspect-preview.jpg`} alt="" />
          </div>
        </div>
      }
    />
  )
}

const VIDEO_LENGTH_OPTIONS: { value: World['settings']['videoLengthSec']; label: string }[] = [
  { value: 15, label: '15 seconds' },
  { value: 30, label: '30 seconds' },
  { value: 60, label: '60 seconds' },
  { value: 90, label: '90 seconds' },
  { value: 180, label: '3 minutes' },
]

export function VideoLengthPickerIOS() {
  const w = useSim((s) => s.world)
  const dispatch = useSim((s) => s.dispatch)
  return (
    <IOSPicker
      title="Video length"
      options={VIDEO_LENGTH_OPTIONS}
      selected={w.settings.videoLengthSec}
      onSelect={(sec) => dispatch({ type: 'SET_VIDEO_LENGTH', sec })}
    />
  )
}

const VIDEO_RES_OPTIONS: { value: World['settings']['videoResolution']; label: string }[] = [
  { value: '1080P', label: '1080P' },
  { value: '3K', label: '3K' },
]

export function VideoResolutionPickerIOS() {
  const w = useSim((s) => s.world)
  const dispatch = useSim((s) => s.dispatch)
  return (
    <IOSPicker
      title="Video resolution"
      options={VIDEO_RES_OPTIONS}
      selected={w.settings.videoResolution}
      onSelect={(value) => dispatch({ type: 'SET_VIDEO_RESOLUTION', value })}
    />
  )
}

const TOP_SHOT_OPTIONS: { value: World['settings']['topShot']; label: string }[] = [
  { value: 'OFF', label: 'Off' },
  { value: 'AUTO', label: 'Auto' },
  { value: 'ON', label: 'On' },
]

export function TopShotPickerIOS() {
  const w = useSim((s) => s.world)
  const dispatch = useSim((s) => s.dispatch)
  return (
    <IOSPicker
      title="Top Shot"
      intro="Top Shot captures a short video, so you can choose the frames that are worth saving."
      options={TOP_SHOT_OPTIONS}
      selected={w.settings.topShot}
      onSelect={(value) => dispatch({ type: 'SET_TOP_SHOT', value })}
    />
  )
}

const CAPTURE_BUTTON_OPTIONS: { value: World['settings']['captureButtonMode']; label: string }[] = [
  { value: 'PHOTO_QUICK', label: 'Quick-press to take a photo. Long-press to record video.' },
  { value: 'VIDEO_QUICK', label: 'Quick-press to record video. Long-press to take a photo.' },
]

export function CaptureButtonPickerIOS() {
  const w = useSim((s) => s.world)
  const dispatch = useSim((s) => s.dispatch)
  return (
    <IOSPicker
      title="Capture button"
      intro="Decide what a quick press and a long press would do."
      options={CAPTURE_BUTTON_OPTIONS}
      selected={w.settings.captureButtonMode}
      onSelect={(value) => dispatch({ type: 'SET_CAPTURE_BUTTON_MODE', value })}
    />
  )
}

const TRANSFER_OPTIONS: { value: World['settings']['transferMode']; label: string }[] = [
  { value: 'AUTO_IMPORT', label: 'Auto-import' },
  { value: 'IMPORT_WHILE_CHARGING', label: 'Import while charging' },
  { value: 'MANUAL_ONLY', label: 'Manual import only' },
]

export function TransferSettingsPickerIOS() {
  const w = useSim((s) => s.world)
  const dispatch = useSim((s) => s.dispatch)
  return (
    <IOSPicker
      title="Transfer settings"
      intro="Photos and videos transferred from your glasses appear in your phone's camera roll."
      options={TRANSFER_OPTIONS}
      selected={w.settings.transferMode}
      onSelect={(value) => dispatch({ type: 'SET_TRANSFER_MODE', value })}
    />
  )
}
