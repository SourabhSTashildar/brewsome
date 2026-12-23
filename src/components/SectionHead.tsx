export function SectionHead({ title, sub, className = '' }: { title: string; sub?: string; className?: string }) {
  return (
    <div className={className}>
      <h2 className="settle origin-left whitespace-pre-line text-[clamp(2.6rem,6.4vw,5.25rem)] leading-[.98] tracking-[-.015em]">{title}</h2>
      {sub && <p className="mt-5 max-w-[50ch] text-lg leading-relaxed text-ink/80 sm:text-xl">{sub}</p>}
    </div>
  )
}
