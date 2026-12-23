import { useEffect } from 'react'
import { Classics } from './components/Classics'
import { Taste } from './components/Taste'
import { Postcard } from './components/Postcard'
import { Grind } from './components/Grind'
import { Feed } from './components/Feed'
import { About } from './components/About'
import { Install } from './components/Install'
import { Footer } from './components/Footer'
import type { Bench, Entry } from './useSetup'

type Props = { bench: Bench; onPostcard: (e: Entry) => void; onReady: () => void }

/** Everything below the brew section. Loads after the first screen is up. */
export default function Rest({ bench, onPostcard, onReady }: Props) {
  useEffect(() => {
    onReady()
    // A link straight to one of these sections arrived before the section did.
    if (location.hash.length > 1 && scrollY < 10) document.getElementById(location.hash.slice(1))?.scrollIntoView()
    // Once, on arrival.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  return (
    <>
      <Classics bench={bench} />
      <Taste bench={bench} onPostcard={onPostcard} />
      <Postcard bench={bench} onMake={() => onPostcard(bench.current())} />
      <Grind mine={bench.setup.grinder} />
      <Feed />
      <About />
      <Install />
      <Footer />
    </>
  )
}
