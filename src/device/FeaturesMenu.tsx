/**
 * Replaces the LEDs/Timeline pills with one "Features" dropdown -- User-
 * facing, Bystander and Audio timeline check/uncheck together instead of
 * three always-visible buttons competing with Render and the Audio/Display
 * switch for header space. Render stays its own pill: it's the one section
 * substantial enough (and different enough in kind -- a whole render vs.
 * three small readouts) to earn a permanent toggle rather than living
 * inside the menu.
 */

import { useEffect, useRef, useState } from 'react'
import { useDevicePaneVisibility } from './paneVisibility'

const ITEMS = [
  { key: 'userFacing', label: 'User-facing LED' },
  { key: 'bystander', label: 'Bystander LED' },
  { key: 'timeline', label: 'Audio timeline' },
] as const

export function FeaturesMenu() {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  const { userFacing, bystander, timeline, toggle } = useDevicePaneVisibility()
  const values = { userFacing, bystander, timeline }
  const checkedCount = ITEMS.filter((i) => values[i.key]).length

  useEffect(() => {
    if (!open) return
    const onPointerDown = (e: PointerEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false)
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('pointerdown', onPointerDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', onPointerDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  return (
    <div className="features-menu" ref={ref}>
      <button
        type="button"
        className="pane-toggle"
        aria-expanded={open}
        aria-haspopup="true"
        onClick={() => setOpen((v) => !v)}
      >
        Features ({checkedCount}/{ITEMS.length}) {open ? '▴' : '▾'}
      </button>
      {open && (
        <div className="features-menu-panel" role="menu">
          {ITEMS.map((item) => (
            <label key={item.key} className="features-menu-item">
              <input type="checkbox" checked={values[item.key]} onChange={() => toggle(item.key)} />
              {item.label}
            </label>
          ))}
        </div>
      )}
    </div>
  )
}
