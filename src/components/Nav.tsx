import { useEffect, useState } from 'react'
import { BookOpen, Coffee, Image, NotebookPen, Settings2 } from 'lucide-react'
import { Bean } from './Bean'
import { AddButton } from './Install'
import { INSTAGRAM } from '../data'

const LINKS = [
  ['Brew', '#brew', Coffee],
  ['Recipes', '#recipes', BookOpen],
  ['Log', '#log', NotebookPen],
  ['Postcard', '#postcard', Image],
  ['Grind', '#grind', Settings2],
] as const

/** Which section fills the middle of the screen. */
function useActive(ready: boolean) {
  const [active, setActive] = useState('')
  useEffect(() => {
    const io = new IntersectionObserver(
      (all) => all.forEach((e) => setActive((a) => (e.isIntersecting ? `#${e.target.id}` : a === `#${e.target.id}` ? '' : a))),
      { rootMargin: '-45% 0px -54% 0px' },
    )
    LINKS.forEach(([, href]) => {
      const el = document.querySelector(href)
      if (el) io.observe(el)
    })
    return () => io.disconnect()
  }, [ready])
  return active
}

export function Nav({ ready }: { ready: boolean }) {
  const active = useActive(ready)
  return (
    <>
      <header className="fixed inset-x-0 top-0 z-50 bg-milk pt-[env(safe-area-inset-top)]">
        <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-2 px-5 max-[22.5rem]:px-4 sm:px-8 lg:h-16">
          <a href="#top" className="flex min-h-11 items-center gap-2" aria-label="Brewsome home">
            <Bean className="size-6 text-coffee" />
            <span className="font-display text-2xl max-[22.5rem]:text-xl">brewsome</span>
          </a>
          <nav aria-label="Main" className="hidden items-center gap-8 font-semibold lg:flex">
            {LINKS.map(([label, href]) => (
              <a key={href} href={href} aria-current={active === href ? 'true' : undefined} className={`min-w-11 py-2.5 text-center decoration-marigold decoration-[3px] underline-offset-8 hover:underline ${active === href ? 'underline' : ''}`}>{label}</a>
            ))}
          </nav>
          <div className="flex shrink-0 items-center gap-2 max-[22.5rem]:gap-1.5">
            <AddButton className="btn btn-line !min-h-11 whitespace-nowrap !rounded-xl !px-2.5 text-sm sm:!px-4">Get app</AddButton>
            <a href={INSTAGRAM} target="_blank" rel="noopener" aria-label="Follow Brewsome on Instagram" className="btn btn-ink !min-h-11 !rounded-xl !px-2.5 text-sm sm:!px-4">Follow</a>
          </div>
        </div>
        <span aria-hidden="true" className="progress absolute inset-x-0 bottom-0 h-[3px] origin-left bg-marigold" />
      </header>

      {/* Phones and tablets: tabs within reach of a thumb, like an app. */}
      <nav aria-label="Sections" className="fixed inset-x-0 bottom-0 z-40 border-t border-ink/15 bg-milk pb-[env(safe-area-inset-bottom)] lg:hidden">
        <div className="mx-auto grid h-15 max-w-xl grid-cols-5">
          {LINKS.map(([label, href, Icon]) => {
            const on = active === href
            return (
              <a key={href} href={href} aria-current={on ? 'true' : undefined} className="flex flex-col items-center justify-center gap-0.5 text-[.8rem] font-semibold">
                <span className={`grid h-7 w-12 place-items-center rounded-full ${on ? 'bg-marigold' : ''}`}><Icon size={21} strokeWidth={on ? 2.4 : 2} aria-hidden="true" /></span>
                {label}
              </a>
            )
          })}
        </div>
      </nav>
    </>
  )
}
