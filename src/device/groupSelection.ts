import { create } from 'zustand'

/**
 * Which rail group (if any) has its controls floated into the main stage
 * as a panel, reference-tool style, instead of sitting inline in the rail.
 *
 * Scoped to Notifications, "Force a scenario" and Debug on purpose -- those
 * read as something you visit to fire a one-off action or check a readout,
 * the same role the reference tool's per-module panels (System, SpoNo,
 * Navigation...) play. Appearance/Flows/Clock/Hardware/Wear sensor/
 * Connectivity/Battery/Capture stay inline: those are persistent
 * device-state controls you're glancing at continuously, not a panel you
 * open and close.
 *
 * Session-only, same pattern as phone/theme.ts -- a workbench viewing
 * preference, not simulated device state, so it doesn't go through
 * reduce() and doesn't survive a reload.
 */

export type Group = 'notification' | 'scenario' | 'debug'

interface GroupPanelStore {
  selected: Group | null
  select: (group: Group) => void
}

export const useGroupPanel = create<GroupPanelStore>((set) => ({
  selected: null,
  // Clicking the open group again closes it -- single-select with a toggle,
  // not a fixed-open accordion.
  select: (group) => set((s) => ({ selected: s.selected === group ? null : group })),
}))
