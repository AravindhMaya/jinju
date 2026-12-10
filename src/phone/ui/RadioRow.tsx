/** The one radio-picker row -- used by every picker screen (Wearer LED
 *  brightness, Auto-lock, Camera's six pickers, Gemini's Camera activation). */
export function RadioRow({
  label,
  sup,
  selected,
  onClick,
}: {
  label: string
  sup?: string
  selected: boolean
  onClick: () => void
}) {
  return (
    <button className="srow tappable" onClick={onClick}>
      <span className={selected ? 'radio on' : 'radio'} aria-hidden="true" />
      <span className="txt">
        <span className="lbl">{label}</span>
        {sup && <span className="sup">{sup}</span>}
      </span>
    </button>
  )
}
