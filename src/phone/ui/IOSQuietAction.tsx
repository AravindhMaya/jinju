/** iOS counterpart to Android's .quiet-action (Home's "Pause
 *  Announcements"): neutral fill, never the brand accent, because the
 *  state it toggles isn't an error or a warning and doesn't earn
 *  emphasis colour. State reads through the corner radius (14px -> a
 *  full pill) and the icon/copy swap alone, matching Android's own
 *  28px -> 60px move -- not a colour change. */
export function IOSQuietAction({
  on,
  onIcon,
  offIcon,
  onLabel,
  offLabel,
  onClick,
}: {
  on: boolean
  onIcon: React.ReactElement
  offIcon: React.ReactElement
  onLabel: string
  offLabel: string
  onClick: () => void
}) {
  return (
    <button
      className={on ? 'ios-btn paused' : 'ios-btn'}
      aria-pressed={on}
      onClick={onClick}
    >
      {on ? onIcon : offIcon}
      {on ? onLabel : offLabel}
    </button>
  )
}
