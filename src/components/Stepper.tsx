import { Minus, Plus } from 'lucide-react'
import type { ReactNode } from 'react'

type Props = { less: string; more: string; onLess: () => void; onMore: () => void; atMin?: boolean; atMax?: boolean; children: ReactNode }

export function Stepper({ less, more, onLess, onMore, atMin, atMax, children }: Props) {
  return (
    <div className="flex items-center justify-between gap-3">
      <button type="button" className="round" aria-label={less} onClick={onLess} disabled={atMin}><Minus size={18} /></button>
      <div className="min-w-0 flex-1 text-center">{children}</div>
      <button type="button" className="round" aria-label={more} onClick={onMore} disabled={atMax}><Plus size={18} /></button>
    </div>
  )
}
