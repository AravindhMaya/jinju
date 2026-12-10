/**
 * The workbench's platform toggle -- Android (default, everything this
 * session built) vs. a first-pass iOS Home screen.
 *
 * Same shape as theme.ts and the same reasoning: this isn't simulated
 * device state (a phone doesn't change OS at runtime), so it doesn't touch
 * World or reduce(). Engineering-rail only, session-only.
 *
 * There is no Figma reference for iOS anywhere in this file -- the section
 * every screen this session pulled from is literally named "Spec Android
 * HOME SETTINGS." The iOS screen this drives is a from-scratch HIG pass,
 * not a port, and is scoped to Home only until real iOS design exists.
 */

import { create } from 'zustand'

export type Platform = 'android' | 'ios'

interface PlatformStore {
  platform: Platform
  setPlatform: (p: Platform) => void
}

export const usePlatform = create<PlatformStore>((set) => ({
  platform: 'android',
  setPlatform: (platform) => set({ platform }),
}))
