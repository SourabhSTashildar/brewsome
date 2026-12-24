import { lazy, Suspense, useEffect, useState } from 'react'
import { Nav } from './components/Nav'
import { Hero } from './components/Hero'
import { Bench } from './components/Bench'
import { useSetup, type Entry } from './useSetup'

const Rest = lazy(() => import('./Rest'))
const Maker = lazy(() => import('./postcard/Maker').then((m) => ({ default: m.Maker })))

export default function App() {
  const bench = useSetup()
  const [card, setCard] = useState<Entry | null>(null)
  const [ready, setReady] = useState(false)
  // The built page already holds the first screen. Take that over untouched, then add the rest.
  const [awake, setAwake] = useState(false)
  useEffect(() => setAwake(true), [])
  return (
    <>
      <Nav ready={ready} />
      <main>
        <Hero />
        {awake && <>
        <Bench bench={bench} onPostcard={(e) => setCard(e ?? bench.current())} />
        <Suspense fallback={<div className="h-screen bg-river" />}>
          <Rest bench={bench} onPostcard={setCard} onReady={() => setReady(true)} />
        </Suspense>
        </>}
      </main>
      {card && <Suspense><Maker key={card.id} entry={card} onClose={() => setCard(null)} /></Suspense>}
    </>
  )
}
