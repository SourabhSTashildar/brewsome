import { useEffect, useRef } from 'react'

/** In a row that scrolls sideways, brings the chosen item ([data-on]) into view. The page itself never moves. */
export function useCentred<T extends HTMLElement>(chosen: unknown) {
  const ref = useRef<T>(null)
  useEffect(() => {
    const row = ref.current
    const on = row?.querySelector<HTMLElement>('[data-on]')
    if (row && on) row.scrollTo({ left: on.offsetLeft - (row.clientWidth - on.offsetWidth) / 2 })
  }, [chosen])
  return ref
}
