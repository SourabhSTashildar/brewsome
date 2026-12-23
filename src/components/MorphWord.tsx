import { useEffect, useState } from 'react'
import { motion, useReducedMotion } from 'motion/react'

const GRADIENT = 'linear-gradient(90deg, #b97a4d 0%, #9c5f36 40%, #7a5b4a 70%, #9c5f36 100%)'

// Words dissolve into one another. All share one grid cell, so the line never jumps.
export function MorphWord({ words, interval = 2800 }: { words: string[]; interval?: number }) {
  const [index, setIndex] = useState(0)
  const reduce = useReducedMotion()

  useEffect(() => {
    if (reduce) return
    const id = setInterval(() => setIndex((i) => (i + 1) % words.length), interval)
    return () => clearInterval(id)
  }, [reduce, words.length, interval])

  return (
    <span className="inline-grid">
      {words.map((word, i) => (
        <motion.span
          key={word}
          initial={false}
          animate={i === index ? { opacity: 1, filter: 'blur(0px)' } : { opacity: 0, filter: 'blur(14px)' }}
          transition={{ duration: 0.9, ease: 'easeInOut' }}
          style={{ backgroundImage: GRADIENT }}
          className="col-start-1 row-start-1 bg-clip-text pr-[.1em] pb-[.1em] text-transparent"
        >
          {word}
        </motion.span>
      ))}
    </span>
  )
}
