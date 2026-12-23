import { Bean } from './Bean'
import { INSTAGRAM } from '../data'

export function Footer() {
  return (
    <footer className="relative overflow-hidden bg-latte pb-10 pt-24">
      <div className="mx-auto max-w-6xl px-5 sm:px-8">
        <p className="outline-text select-none text-center font-display text-[clamp(4.5rem,21vw,17rem)] italic leading-[.85]" aria-hidden="true">
          brewsome
        </p>
        <div className="hairline mt-14" />
        <div className="mt-8 flex flex-col items-center justify-between gap-4 text-sm text-ink/75 sm:flex-row">
          <span className="flex items-center gap-2">
            <Bean className="size-4 text-brass" /> © {new Date().getFullYear()} Brewsome · Goa
          </span>
          <nav className="flex flex-wrap justify-center gap-x-7 gap-y-3 uppercase tracking-[.18em]">
            <a href="#guides" className="transition-colors hover:text-brass">Guides</a>
            <a href="#grind" className="transition-colors hover:text-brass">Grind</a>
            <a href="#tools" className="transition-colors hover:text-brass">Tools</a>
            <a href="#feed" className="transition-colors hover:text-brass">Feed</a>
            <a href="#about" className="transition-colors hover:text-brass">About</a>
            <a href={INSTAGRAM} target="_blank" rel="noopener" className="transition-colors hover:text-brass">Instagram</a>
          </nav>
        </div>
      </div>
    </footer>
  )
}
