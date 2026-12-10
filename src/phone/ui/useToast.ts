import { useEffect, useRef, useState } from 'react'

/** Shows a message for ~2.2s, then clears itself -- the transient half of
 *  the toast pattern, kept out of world state since it's purely local UI
 *  feedback, same precedent as ConfirmModal's/feedbackSheet's local state. */
export function useToast() {
  const [text, setText] = useState<string | null>(null)
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)

  useEffect(() => () => clearTimeout(timer.current), [])

  const show = (msg: string) => {
    clearTimeout(timer.current)
    setText(msg)
    timer.current = setTimeout(() => setText(null), 2200)
  }

  return { text, show }
}
