import { useCallback, useState } from 'react'
import { Picture } from '../components/Picture'
import { recipeOf } from '../own'
import type { Entry } from '../useSetup'

/** The site's own brewer drawing, turned into an image the canvas can stamp. */
export function useArt(entry: Entry) {
  const [art, setArt] = useState<HTMLImageElement | null>(null)
  const r = recipeOf(entry)
  const ref = useCallback((el: HTMLDivElement | null) => {
    const svg = el?.querySelector('svg')?.cloneNode(true) as SVGSVGElement | undefined
    if (!svg) return
    svg.setAttribute('xmlns', 'http://www.w3.org/2000/svg')
    // Firefox will not draw an SVG without a size.
    svg.setAttribute('width', '760')
    svg.setAttribute('height', '892')
    const img = new Image()
    img.onload = () => setArt(img)
    img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(new XMLSerializer().serializeToString(svg))}`
  }, [])
  const node = (
    <div key={`${r.id} ${r.method} ${r.dripper}`} ref={ref} hidden>
      <Picture recipe={r} />
    </div>
  )
  return { art, node }
}
