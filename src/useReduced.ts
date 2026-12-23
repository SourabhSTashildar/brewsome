import { useSyncExternalStore } from 'react'

const QUERY = '(prefers-reduced-motion: reduce)'
const subscribe = (f: () => void) => {
  const m = matchMedia(QUERY)
  m.addEventListener('change', f)
  return () => m.removeEventListener('change', f)
}
export const useReduced = () => useSyncExternalStore(subscribe, () => matchMedia(QUERY).matches, () => false)
