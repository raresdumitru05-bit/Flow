import { useEffect, useRef } from 'react'

const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches

/** Elementele cu `data-rv` din container apar (clasa `in`) când ajung pe ecran. Fără mișcare: apar toate de la început. */
export function useReveal<T extends HTMLElement>() {
  const ref = useRef<T>(null)
  useEffect(() => {
    const items = ref.current!.querySelectorAll('[data-rv]')
    if (still()) return void items.forEach((e) => e.classList.add('in'))
    const io = new IntersectionObserver(
      (es) => es.forEach((e) => e.isIntersecting && (e.target.classList.add('in'), io.unobserve(e.target))),
      { threshold: 0.15 },
    )
    items.forEach((e) => io.observe(e))
    return () => io.disconnect()
  }, [])
  return ref
}

/** Cât din element a trecut prin ecran, de la 0 la 1, dat lui `on` la fiecare derulare. Fără mișcare: 1 de la început.
 *  Nu trece prin starea React: `on` scrie direct în DOM, ca derularea să nu redeseneze pagina. */
export function useScrollProgress<T extends HTMLElement>(on: (p: number, el: T) => void) {
  const ref = useRef<T>(null)
  const cb = useRef(on)
  cb.current = on
  useEffect(() => {
    const el = ref.current!
    const run = () => {
      const r = el.getBoundingClientRect()
      cb.current(still() ? 1 : Math.max(0, Math.min(1, -r.top / Math.max(1, r.height - innerHeight))), el)
    }
    run()
    addEventListener('scroll', run, { passive: true })
    addEventListener('resize', run)
    return () => {
      removeEventListener('scroll', run)
      removeEventListener('resize', run)
    }
  }, [])
  return ref
}
