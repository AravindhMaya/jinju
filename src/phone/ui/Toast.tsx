import type { ReactNode } from 'react'

/** The system confirmation toast (node 3:69495/3:69493) -- a bright pill,
 *  dark icon badge, drop shadow, auto-dismissing. Shared by any screen that
 *  needs to confirm a setting change the way Android's own toasts do.
 *  Pair with useToast() (../ui/useToast) for the show/auto-clear timer. */
export function Toast({ icon, children }: { icon: ReactNode; children: ReactNode }) {
  return (
    <div className="toast">
      <span className="toast-icon">{icon}</span>
      {children}
    </div>
  )
}
