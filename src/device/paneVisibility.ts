import { create } from 'zustand'

/**
 * Which of the device pane's sections are shown -- a viewing preference, not
 * device state, so it lives outside the reducer/World the same way
 * phone/theme.ts's dark mode does, and survives Reset Sim untouched. Shared
 * between DevicePane (which renders the toggles and the sections) and
 * App.tsx (which needs to know when all of them are hidden, so the
 * companion-app column can expand into the freed space) -- a store instead
 * of lifted state so neither has to prop-drill through the other.
 *
 * userFacing/bystander used to be one combined "led" flag (LedReadout always
 * showed both LED cells together) -- split so each can hide independently,
 * grouped with timeline under one Features dropdown (DevicePane.tsx) rather
 * than three separate always-visible pills.
 */

// Bumped from v1 (render/led/timeline) rather than merging the old "led"
// key into this shape -- a clean reset is more honest than carrying forward
// a shape that no longer matches, and incidentally clears any stale
// "timeline off" preference left over from testing.
const KEY = 'jinju-device-pane-visibility-v2'

interface Visibility {
  render: boolean
  userFacing: boolean
  bystander: boolean
  timeline: boolean
}

const DEFAULTS: Visibility = { render: true, userFacing: true, bystander: true, timeline: true }

function load(): Visibility {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) {
      const parsed = JSON.parse(raw)
      return { ...DEFAULTS, ...parsed }
    }
  } catch {
    /* private-browsing or storage disabled -- falls through to defaults */
  }
  return { ...DEFAULTS }
}

function save(v: Visibility) {
  try {
    localStorage.setItem(KEY, JSON.stringify(v))
  } catch {
    /* private-browsing or storage disabled -- preference just won't persist */
  }
}

interface PaneVisibilityStore extends Visibility {
  toggle: (key: keyof Visibility) => void
}

export const useDevicePaneVisibility = create<PaneVisibilityStore>((set) => ({
  ...load(),
  toggle: (key) =>
    set((s) => {
      const next = { render: s.render, userFacing: s.userFacing, bystander: s.bystander, timeline: s.timeline, [key]: !s[key] }
      save(next)
      return next
    }),
}))
