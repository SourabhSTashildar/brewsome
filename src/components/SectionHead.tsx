export function SectionHead({ title, tag, sub, className = '' }: { title: string; /** A small second heading: what this section is, in a few words. */ tag?: string; sub?: string; className?: string }) {
  return (
    <div className={className}>
      <h2 className="settle origin-left whitespace-pre-line text-[clamp(2.6rem,6.4vw,5.25rem)] leading-[.98] tracking-[-.015em]">{title}</h2>
      {tag && <p className="mt-4 text-xl font-semibold sm:text-2xl">{tag}</p>}
      {sub && <p className={`${tag ? 'mt-2' : 'mt-5'} max-w-[50ch] text-lg leading-relaxed text-ink/80 sm:text-xl`}>{sub}</p>}
    </div>
  )
}
