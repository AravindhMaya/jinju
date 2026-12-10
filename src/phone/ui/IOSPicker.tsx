import { useNavigate } from 'react-router-dom'
import { IOSGroup, IOSRow } from './IOSGroup'
import { IOSNavBar } from './IOSNavBar'
import { IconCheck } from './icons'

/** The native iOS single-select picker: a plain list where only the
 *  selected row carries a trailing checkmark -- unselected rows get
 *  nothing (no reserved space, no radio glyph), matching Apple's own
 *  Settings pickers rather than Android's filled/empty radio circle.
 *  Used by every "choose one of N" destination this app has (aspect
 *  ratio, video length, LED brightness, ...) -- same content each
 *  screen already dispatches, just this shape instead of RadioRow's. */
export function IOSPicker<K extends string | number>({
  title,
  intro,
  options,
  selected,
  onSelect,
  footer,
}: {
  title: string
  intro?: string
  options: { value: K; label: string; sup?: string }[]
  selected: K
  onSelect: (v: K) => void
  footer?: React.ReactNode
}) {
  const nav = useNavigate()
  return (
    <>
      <IOSNavBar title={title} onBack={() => nav(-1)} />
      <div className="screen" style={{ padding: 0 }}>
        {intro && <p className="ios-intro">{intro}</p>}
        <IOSGroup>
          {options.map((o) => (
            <IOSRow
              key={String(o.value)}
              label={o.label}
              sup={o.sup}
              onClick={() => onSelect(o.value)}
              noChevron={o.value !== selected}
              trailing={
                o.value === selected ? (
                  <span className="ios-check">
                    <IconCheck size={17} />
                  </span>
                ) : undefined
              }
            />
          ))}
        </IOSGroup>
        {footer}
      </div>
    </>
  )
}
