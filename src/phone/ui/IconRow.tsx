/** An icon + label(+sup) row with no trailing chevron -- checked against
 *  Figma directly (System settings, node 3:69713): plain tap-to-navigate
 *  rows don't get one here, unlike Gemini's rows (see IconNavRow in
 *  Sub.tsx, which does carry a chevron badge). Shared by System and Tips,
 *  which had each defined their own copy of this same shape. */
export function IconRow({
  Icon,
  label,
  sup,
  onClick,
}: {
  Icon: (p: { size?: number }) => React.ReactElement
  label: string
  sup?: string
  onClick?: () => void
}) {
  const content = (
    <>
      <span className="ic">
        <Icon />
      </span>
      <span className="txt">
        <span className="lbl">{label}</span>
        {sup && <span className="sup">{sup}</span>}
      </span>
    </>
  )
  return onClick ? (
    <button className="srow tappable" onClick={onClick}>
      {content}
    </button>
  ) : (
    <div className="srow">{content}</div>
  )
}
