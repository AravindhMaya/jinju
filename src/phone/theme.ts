/**
 * The phone's dark-mode toggle -- engineering-rail only, session-only.
 *
 * Deliberately NOT sim/store.ts: this isn't simulated device state (nothing
 * in the platform spec exposes a "dark theme" setting the glasses' owner
 * can toggle), so it doesn't belong in World and doesn't go through
 * reduce(). It's a workbench preference, kept in its own tiny store and
 * never persisted -- refresh the page and you're back in light, same as
 * every other engineering-rail control that isn't the Flows checklist.
 */

import { create } from 'zustand'

interface ThemeStore {
  dark: boolean
  toggle: () => void
}

export const usePhoneTheme = create<ThemeStore>((set) => ({
  dark: false,
  toggle: () => set((s) => ({ dark: !s.dark })),
}))
