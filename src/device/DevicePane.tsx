/**
 * The device pane, with a variant switch.
 *
 * Audio/Display used to be Model/Schematic -- two views of the same
 * audio-only render (SVG diagram vs. 3D model). Replaced rather than kept
 * alongside: this axis is about which HARDWARE VARIANT is being looked at,
 * not how the same one is drawn. Jinju is audio-only (spec p5) and stays
 * the 3D render either way; Display swaps in a static concept preview of
 * the sibling display-glasses variant's home canvas (DisplayPreview.tsx) --
 * there's no real Display build to show yet, so it's labeled as a preview
 * rather than presented as working.
 *
 * The render hides independently via its own pill; User-facing LED,
 * Bystander LED and Audio timeline check/uncheck together from one
 * Features dropdown (FeaturesMenu.tsx) instead of three separate pills.
 * When everything is hidden this column collapses to just its header
 * (App.tsx reads the same store to let the companion-app column expand
 * into the freed space) rather than sitting there empty.
 */

import { LedReadout } from './Glasses'
import { Glasses3D } from './Glasses3D'
import { DisplayPreview } from './DisplayPreview'
import { AudioTimeline } from './AudioTimeline'
import { FeaturesMenu } from './FeaturesMenu'
import { useDevicePaneVisibility } from './paneVisibility'
import { useSim } from '../sim/store'
import { useState } from 'react'

type Variant = 'audio' | 'display'

/**
 * The one thing Jinju's audio-only viewport can show about a message: not
 * its content (that's spoken, not written -- there's no screen), just
 * whether Gemini is holding something unread. Mirrors the reference tool's
 * "PROCESSING (3)" chip over the 3D render, in the same spot, for the same
 * reason -- a glance-able readout of an audio state you can't otherwise see.
 * Disappears once nothing's queued or read this session, same as that chip
 * has nothing to show when idle.
 */
function MessageBadge() {
  const notifications = useSim((s) => s.world.notifications)
  const queued = notifications.filter((n) => n.announced && !n.read).length
  const anyRead = notifications.some((n) => n.announced && n.read)
  if (queued === 0 && !anyRead) return null

  return (
    <div className={queued > 0 ? 'msg-badge msg-badge--queued' : 'msg-badge msg-badge--read'}>
      {queued > 0 ? `Message${queued > 1 ? 's' : ''} queued (${queued})` : 'Read'}
    </div>
  )
}

function PaneToggle({ label, on, onClick }: { label: string; on: boolean; onClick: () => void }) {
  return (
    <button className="pane-toggle" aria-pressed={on} onClick={onClick}>
      {label} {on ? '▴' : '▾'}
    </button>
  )
}

export function DevicePane() {
  const [variant, setVariant] = useState<Variant>('audio')
  const { render, userFacing, bystander, timeline, toggle } = useDevicePaneVisibility()
  const allHidden = !render && !userFacing && !bystander && !timeline

  return (
    <section className={allHidden ? 'col col--device device col--collapsed' : 'col col--device device'}>
      <div className="device-head">
        <span className="eyebrow">Glasses</span>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', justifyContent: 'flex-end' }}>
          {render && (
            <div className="seg">
              {(['audio', 'display'] as Variant[]).map((v) => (
                <button key={v} aria-pressed={variant === v} onClick={() => setVariant(v)}>
                  {v === 'audio' ? 'Audio' : 'Display'}
                </button>
              ))}
            </div>
          )}
          <PaneToggle label="Render" on={render} onClick={() => toggle('render')} />
          <FeaturesMenu />
        </div>
      </div>

      {render && (
        <div className="device-render-wrap">
          {variant === 'audio' ? <Glasses3D /> : <DisplayPreview />}
          <MessageBadge />
        </div>
      )}
      <LedReadout userFacing={userFacing} bystander={bystander} />
      {timeline && <AudioTimeline />}
    </section>
  )
}
