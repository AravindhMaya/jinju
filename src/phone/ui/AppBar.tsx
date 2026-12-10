import type { ReactNode } from 'react'
import { IconBack } from './icons'

/** The one app bar every sub-screen uses -- back chevron + title, with an
 *  optional trailing action (Devices' "+" add button). */
export function AppBar({ title, onBack, trailing }: { title: string; onBack: () => void; trailing?: ReactNode }) {
  return (
    <div className="appbar">
      <button className="back" onClick={onBack} aria-label="Back">
        <IconBack size={22} />
      </button>
      <h1>{title}</h1>
      {trailing}
    </div>
  )
}
