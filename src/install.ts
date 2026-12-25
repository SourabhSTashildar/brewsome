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

export type InstallState = 'installed' | 'ready' | 'manual'
const read = (): InstallState =>
  installed || matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone ? 'installed' : offer ? 'ready' : 'manual'
export const useInstall = () => useSyncExternalStore((f) => (subs.add(f), () => subs.delete(f)), read, () => 'manual' as InstallState)

/** Where someone has to do it by hand, and so which steps to show. */
export type Place = 'ios' | 'ios-inside' | 'android' | 'android-inside' | 'mac-safari' | 'firefox' | 'computer'
/** Instagram, Facebook and others open links in a browser of their own, which cannot install or download. */
export const insideApp = (ua = navigator.userAgent) => /Instagram|FBAN|FBAV|FB_IAB|Threads|Barcelona|Snapchat|LinkedInApp|; wv\)/.test(ua)
export function place(ua = navigator.userAgent, touch = navigator.maxTouchPoints): Place {
  const inside = insideApp(ua)
  // iPads call themselves Macs, but only they have a touch screen.
  if (/iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && touch > 1)) return inside ? 'ios-inside' : 'ios'
  if (/Android/.test(ua)) return inside ? 'android-inside' : 'android'
  if (/Firefox/.test(ua)) return 'firefox'
  if (/Macintosh/.test(ua) && /Safari/.test(ua) && !/Chrome|Chromium|Edg/.test(ua)) return 'mac-safari'
  return 'computer'
}

/** Tries every way a browser allows. 'steps' means it has none, so show how to do it by hand. */
export async function install(): Promise<'done' | 'cancelled' | 'steps'> {
  const e = offer
  if (e) {
    try {
      await e.prompt()
      const yes = (await e.userChoice).outcome === 'accepted'
      // An offer can only be used once. The browser makes a new one later.
      offer = null
      installed = installed || yes
      tell()
      return yes ? 'done' : 'cancelled'
    } catch {
      offer = null
      tell()
      return 'steps'
    }
  }
  const nav = navigator as { install?: () => Promise<unknown> }
  if (typeof nav.install === 'function') {
    try {
      await nav.install()
      installed = true
      tell()
      return 'done'
    } catch (err) {
      if ((err as Error).name === 'AbortError') return 'cancelled'
    }
  }
  return 'steps'
}
