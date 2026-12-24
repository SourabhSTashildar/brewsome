import { handleOf, profileOf, type Person } from '../people'

/** A recipe author's Instagram, one tap away. */
export function Shoutout({ to, className = '' }: { to: Person; className?: string }) {
  return (
    <a href={profileOf(to)} target="_blank" rel="noopener" aria-label={`${to} on Instagram, ${handleOf(to)}`} className={`inline-flex min-h-11 items-center break-all font-semibold underline underline-offset-4 ${className}`}>
      {handleOf(to)}
    </a>
  )
}
