/** The one M3 switch -- was defined locally in Sub.tsx and hand-rolled
 *  again (as a bare `<span role="switch" onClick>` instead of a real
 *  button) in System and Device settings. */
export function Switch({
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
      className={on ? 'sw on' : 'sw'}
      style={disabled ? { opacity: 0.45, cursor: 'default' } : undefined}
      onClick={() => !disabled && onChange(!on)}
    >
      <span className="knob" />
    </button>
  )
}
