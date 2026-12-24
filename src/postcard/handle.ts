// Instagram has no search a website may use, so nothing here goes online. Names are tidied and remembered on the device.
const KEY = 'brewsome.handles'
const VALID = /^(?!.*\.\.)(?!\.)[a-z0-9._]{1,30}(?<!\.)$/i

/** "https://www.instagram.com/asha.brews?igsh=1" and "@ asha.brews" both become "@asha.brews". Names are left alone. */
export function tidyHandle(text: string): string {
  const s = text.trim().replace(/\s+/g, ' ')
  const link = s.match(/(?:instagram\.com|instagr\.am)\/(?:_u\/|stories\/)?@?([a-z0-9._]+)/i)
  if (link && !/^(p|reel|reels|explore|accounts|tv)$/i.test(link[1])) return `@${link[1].replace(/\.+$/, '')}`
  return s.startsWith('@') ? `@${s.slice(1).replace(/[@\s]/g, '')}` : s
}
export const isHandle = (s: string) => s.startsWith('@') && VALID.test(s.slice(1))
export const profileUrl = (handle: string) => `https://www.instagram.com/${encodeURIComponent(handle.slice(1))}/`

/** The handle someone probably means by what they typed: "asha brews" might be @asha.brews or @ashabrews. */
export function guesses(text: string): string[] {
  const words = tidyHandle(text).replace(/^@/, '').toLowerCase().normalize('NFD').replace(/[^a-z0-9._ ]/g, '').split(' ').filter(Boolean)
  const all = words.length > 1 ? [words.join(''), words.join('.'), words.join('_')] : words
  return [...new Set(all.map((w) => `@${w}`))].filter(isHandle)
}

export function recentHandles(): string[] {
  try {
    const list: unknown = JSON.parse(localStorage.getItem(KEY) ?? '[]')
    return Array.isArray(list) ? list.filter((x): x is string => typeof x === 'string').slice(0, 12) : []
  } catch {
    return []
  }
}
function store(list: string[]) {
  try {
    localStorage.setItem(KEY, JSON.stringify(list.slice(0, 12)))
  } catch {
    // Private browsing: it just will not remember.
  }
}
export const rememberHandle = (s: string) => s && store([s, ...recentHandles().filter((x) => x.toLowerCase() !== s.toLowerCase())])
export const forgetHandle = (s: string) => store(recentHandles().filter((x) => x !== s))
