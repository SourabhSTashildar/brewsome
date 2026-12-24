import { useCallback, useState } from 'react'
import { Brewer } from '../components/Brewer'
import { brewAt, recipe } from '../recipes'

/** The site's own brewer drawing, turned into an image the canvas can stamp. */
export function useArt(method: string) {
  const [art, setArt] = useState<HTMLImageElement | null>(null)
  const r = recipe(method)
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
    <div key={r.id} ref={ref} hidden>
      <Brewer bare milk={r.milk} method={r.method} flipped={r.method === 'aeropress'} state={brewAt(r, r.ratio.start, r.method === 'cold-brew' ? 1 : r.total * (r.method === 'aeropress' ? 0.92 : 0.55))} />
    </div>
  )
  return { art, node }
}
