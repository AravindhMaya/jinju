import { IconBack } from './icons'

/** iOS's nav bar -- same 44px/1fr/44px grid and title position as
 *  Android's TopBar/AppBar (phone/PhoneFrame.tsx, phone/ui/AppBar.tsx),
 *  reusing the exact same .avatar component on the root. Only the
 *  typeface changes (SF Pro semibold vs Google Sans regular) -- see
 *  phone-ios.css's header for why the title stays Android's
 *  size/position rather than Apple's 34px left-aligned large-title
 *  convention.
 *
 *  Root screens (no onBack) get the account avatar on the right, same
 *  as Home. Sub-screens (onBack passed) get a back chevron on the left
 *  instead, same shape as Android's AppBar -- never both. */
export function IOSNavBar({ title, onBack }: { title: string; onBack?: () => void }) {
  return (
    <div className="ios-navbar">
      {onBack ? (
        <button className="ios-back" onClick={onBack} aria-label="Back">
          <IconBack size={22} />
        </button>
      ) : (
        <span />
      )}
      <h1>{title}</h1>
      {!onBack && <button className="avatar" data-initial="A" aria-label="Account" />}
    </div>
  )
}
