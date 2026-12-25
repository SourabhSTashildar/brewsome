import { Scene } from './Scene'
import { INSTAGRAM } from '../data'

export function Footer() {
  return (
    <footer className="relative isolate overflow-hidden bg-marigold pt-16">
      <Scene kind="sunset" sea="100%" />
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-x-8 gap-y-4 px-5 font-semibold sm:px-8">
        <span>© {new Date().getFullYear()} Brewsome, Goa</span>
        <nav aria-label="Footer" className="flex flex-wrap gap-x-6">
          {[['Brew'], ['My own recipe', 'own'], ['Log'], ['Postcards', 'postcard'], ['Wheel'], ['Grind'], ['Feed'], ['About']].map(([l, to = l.toLowerCase()]) => <a key={l} href={`#${to}`} className="min-w-11 py-2.5 underline-offset-4 hover:underline">{l}</a>)}
          <a href={INSTAGRAM} target="_blank" rel="noopener" className="py-2.5 underline-offset-4 hover:underline">Instagram</a>
        </nav>
      </div>
      {/* Its text box is taller than its letters and would sit over the links, so it lets clicks through. */}
      <p aria-hidden="true" className="pointer-events-none -mb-[.16em] mt-10 select-none text-center font-display text-[21.5vw] leading-[.9] tracking-[-.03em]">brewsome</p>
    </footer>
  )
}
