/** The native UISwitch shape (phone-ios.css's .ios-switch) -- iOS's
 *  own equivalent to Android's Switch.tsx (.sw), not that component
 *  reused with different CSS: the two platforms' switches are shaped
 *  differently (iOS's knob is fixed-size and slides; Android's M3
 *  switch resizes its knob), so they stay separate components. */
export function IOSSwitch({
  on,
  onChange,
  label,
  disabled,
}: {
  on: boolean
  onChange: (v: boolean) => void
  label: string
  disabled?: boolean
}) {
  return (
    <button
      role="switch"
      aria-checked={on}
      aria-label={label}
      aria-disabled={disabled || undefined}
      className={on ? 'ios-switch on' : 'ios-switch'}
      style={disabled ? { opacity: 0.45, cursor: 'default' } : undefined}
      onClick={() => !disabled && onChange(!on)}
    >
      <span className="knob" />
    </button>
  )
}
