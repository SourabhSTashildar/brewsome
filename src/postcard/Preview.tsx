import { useEffect, useRef, useState } from 'react'
import { draw, loadFonts, type Design, type Photo } from './render'
import { useArt } from './useArt'
import { asset } from '../data'
import { recipeOf } from '../own'
import type { Entry } from '../useSetup'

/** Two sample cards made from a real brew. */
export function Preview({ entry, mine = false }: { entry: Entry; /** This brew was just made, so no made-up words on it. */ mine?: boolean }) {
  const story = useRef<HTMLCanvasElement>(null)
  const post = useRef<HTMLCanvasElement>(null)
  const { art, node } = useArt(entry)
  const [photo, setPhoto] = useState<Photo | null>(null)
  const [fonts, setFonts] = useState(false)
  useEffect(() => {
    loadFonts().finally(() => setFonts(true))
    // Someone's own brew gets its own drawing until they add their photo.
    if (mine) return
    const img = new Image()
    img.onload = () => setPhoto({ image: img, w: img.naturalWidth, h: img.naturalHeight, x: 0, y: 0.4, zoom: 1 })
    img.src = asset('img-09.jpg')
  }, [mine])
  useEffect(() => {
    if (!fonts) return
    const base: Design = { format: 'post', layout: 'postcard', color: 'river', title: recipeOf(entry).name, message: !mine ? 'Rain on the roof, nowhere to be. Best cup this week.' : entry.notes?.length ? `Tasted ${entry.notes.join(', ').toLowerCase()}.` : '', beans: entry.bean, grid: 0, from: mine ? '' : 'You' }
    if (post.current) draw(post.current, base, entry, photo ? [photo] : [], art)
    if (story.current) draw(story.current, { ...base, format: 'story', layout: 'print', color: 'sand' }, entry, [], art)
  }, [entry, mine, photo, art, fonts])
  return (
    <div className="relative mx-auto aspect-[10/11] w-full max-w-[34rem]" role="img" aria-label={`Two sample postcards for ${recipeOf(entry).name}`}>
      {node}
      <canvas ref={story} width={1080} height={1920} className="absolute right-0 top-0 w-[44%] rotate-5 rounded-xl shadow-xl shadow-ink/25" />
      <canvas ref={post} width={1080} height={1350} className="absolute bottom-0 left-0 w-[66%] -rotate-4 rounded-xl shadow-2xl shadow-ink/30" />
    </div>
  )
}
