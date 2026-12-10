/**
 * A concept preview of the "Display" glasses variant -- Jinju itself has no
 * display (audio-only, per spec p5), so this isn't simulated state like the
 * rest of the device pane. It's a static mock of what a display-equipped
 * sibling variant's home canvas would look like, grounded in the platform
 * spec's own display-glasses mockups (GLASSES PLATFORM SPEC (Jinju), p192 &
 * p201: a rounded-square dark canvas, an at-a-glance card, and a status row
 * of time / weather / battery) rather than invented from scratch.
 *
 * Time and battery are read from real sim state since those already exist;
 * the at-a-glance card and weather are the spec's own example content, not
 * live data -- there is nothing in World to source them from honestly, so
 * they're labeled as an example rather than presented as working.
 */

import { useSim } from '../sim/store'
import { IconBattery } from '../phone/ui/icons'

export function DisplayPreview() {
  const w = useSim((s) => s.world)
  const mins = 9 * 60 + 30 + Math.floor(w.nowMs / 60_000)
  const hh = String(Math.floor(mins / 60) % 24).padStart(2, '0')
  const mm = String(mins % 60).padStart(2, '0')

  return (
    <div className="display-preview">
      <span className="display-preview-badge">Preview · not built for Jinju</span>
      <div className="display-canvas">
        <div className="display-glance">
          <span className="display-glance-icon" aria-hidden="true">
            📅
          </span>
          <span>Coffee with Francisco in 30 minutes</span>
        </div>
        <div className="display-status-row">
          <span className="mono">
            {hh}:{mm}
          </span>
          <span>☀ 72°</span>
          <span className="display-battery">
            <IconBattery size={13} pct={Math.round(w.battery.glasses)} />
            {Math.round(w.battery.glasses)}%
          </span>
        </div>
      </div>
      <p className="display-preview-note">
        Mocked from the platform spec's display-glasses treatment (p192, p201) -- time and
        battery are real sim state, the at-a-glance card and weather are the spec's own
        example content, not something Jinju tracks.
      </p>
    </div>
  )
}
