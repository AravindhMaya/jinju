import { IconChevron } from './icons'

/** iOS's inset grouped list -- the card wrapper. Rows inside get their
 *  hairline dividers from .ios-group > .ios-row:not(:last-child) in
 *  phone-ios.css, not from the row itself, so a group is always the
 *  unit, never a single freestanding row. */
export function IOSGroup({ children }: { children: React.ReactNode }) {
  return <div className="ios-group">{children}</div>
}

/** A row inside an IOSGroup: an optional icon glyph, label(+sup), and
 *  trailing content.
 *
 *  `Icon` covers the common icon case; `leading` is an escape hatch for a
 *  row that needs something else in that slot (an app icon image, e.g.
 *  Notifications' per-app rows) -- at most one of the two, `leading` wins
 *  if both are passed.
 *
 *  `tint`, with `Icon`, draws the icon as a white glyph in a coloured
 *  rounded-square badge -- real iOS Settings' root-list convention (Wi-Fi
 *  blue, Notifications red, etc.), not a flat tinted glyph. Root-list-only
 *  by convention: a row one level in (inside Wi-Fi, say) doesn't carry a
 *  badge in real Settings either, so callers below the root just omit it
 *  and get the plain neutral glyph. */
export function IOSRow({
  Icon,
  leading,
  label,
  sup,
  onClick,
  trailing,
  noChevron,
  tint,
}: {
  Icon?: (p: { size?: number }) => React.ReactElement
  leading?: React.ReactNode
  label: string
  sup?: React.ReactNode
  onClick?: () => void
  trailing?: React.ReactNode
  noChevron?: boolean
  tint?: string
}) {
  const content = (
    <>
      {leading ??
        (Icon &&
          (tint ? (
            <span className="ios-row-icon ios-row-icon--badge" style={{ background: tint }}>
              <Icon size={16} />
            </span>
          ) : (
            <span className="ios-row-icon">
              <Icon size={20} />
            </span>
          )))}
      <span className="txt">
        <span className="lbl">{label}</span>
        {sup && <span className="sup">{sup}</span>}
      </span>
      {trailing ??
        (onClick && !noChevron && (
          <span className="chev">
            <IconChevron size={13} />
          </span>
        ))}
    </>
  )
  return onClick ? (
    <button className="ios-row" onClick={onClick}>
      {content}
    </button>
  ) : (
    <div className="ios-row">{content}</div>
  )
}
