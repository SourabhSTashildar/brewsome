import { useEffect, useRef } from 'react'

/**
 * Back closes the pop-up in front, rather than the whole app.
 *
 * While any pop-up is open there is one extra step in the history for Back to use up. The step is put back by
 * going forward, not by adding another: Chrome skips steps that were added without a tap, and would leave.
 */
const open: { current: () => void }[] = []
let guarded = false
let moving = false
let asked = false

function settle() {
  if (moving) return
  if (open.length && !guarded) {
    // Nothing under the pop-up should scroll when the step is taken away again.
    history.scrollRestoration = 'manual'
    history.pushState({ guard: true }, '')
    guarded = true
  } else if (!open.length && guarded) {
    moving = true
    history.back()
  } else if (!open.length) history.scrollRestoration = 'auto'
}

function moved() {
  guarded = !!history.state?.guard
  if (moving) {
    moving = false
    if (asked) {
      asked = false
      open.at(-1)?.current()
    }
  } else if (open.length && !guarded) {
    asked = moving = true
    history.forward()
    return
  }
  settle()
}

if (typeof window !== 'undefined') {
  // Reloading with a pop-up open leaves its step behind.
  guarded = !!history.state?.guard
  addEventListener('popstate', moved)
  if (guarded) setTimeout(settle)
}

export function useBack(onBack: () => void) {
  const latest = useRef(onBack)
  useEffect(() => {
    latest.current = onBack
  })
  useEffect(() => {
    open.push(latest)
    setTimeout(settle)
    return () => {
      open.splice(open.indexOf(latest), 1)
      setTimeout(settle)
    }
  }, [])
}
