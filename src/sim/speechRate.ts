/** Accessibility > Speech rate's five named steps (node 3:69540) -- Figma
 *  shows a picker with these five labels, not a raw multiplier. The
 *  reducer's old CYCLE_SPEECH_RATE stepped through eight numeric values
 *  pulled from the platform spec (p152-158) before this screen was checked;
 *  trimmed to the five Figma actually has, keeping the spec's 0.75-1.25
 *  range and its "1 is Default" rule. */
export const SPEECH_RATE_STEPS: { value: number; label: string }[] = [
  { value: 0.75, label: 'Very slow' },
  { value: 0.9, label: 'Slow' },
  { value: 1, label: 'Default' },
  { value: 1.15, label: 'Fast' },
  { value: 1.25, label: 'Very fast' },
]

export function speechRateLabel(value: number): string {
  return SPEECH_RATE_STEPS.find((s) => s.value === value)?.label ?? `${value}x`
}
