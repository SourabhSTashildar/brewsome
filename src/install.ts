import { useSyncExternalStore } from 'react'

type InstallEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }> }

let offer: InstallEvent | null = null
let installed = false
const subs = new Set<() => void>()
const tell = () => subs.forEach((f) => f())

/** Call before React starts: the browser makes its offer once, early. */
export function watchInstall() {
  addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault()
    offer = e as InstallEvent
    tell()
  })
  addEventListener('appinstalled', () => {
    offer = null
    installed = true
    tell()
  })
  if (import.meta.env.PROD && 'serviceWorker' in navigator) {
    addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(() => {}))
  }
}

export type InstallState = 'installed' | 'ready' | 'ios' | 'mac-safari' | 'manual'
function read(): InstallState {
  if (installed || matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone) return 'installed'
  if (offer) return 'ready'
  const ua = navigator.userAgent
  // iPads call themselves Macs, but only they have a touch screen.
  if (/iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)) return 'ios'
  if (/Macintosh/.test(ua) && /Safari/.test(ua) && !/Chrome|Chromium|Edg|Firefox/.test(ua)) return 'mac-safari'
  return 'manual'
}
export const useInstall = () => useSyncExternalStore((f) => (subs.add(f), () => subs.delete(f)), read, () => 'manual' as InstallState)

export async function install() {
  const e = offer
  if (!e) return
  await e.prompt()
  if ((await e.userChoice).outcome === 'accepted') installed = true
  offer = null
  tell()
}
