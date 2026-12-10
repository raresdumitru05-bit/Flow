import { useEffect, useRef } from 'react'
import { CAT_LABEL, type Cat } from '../../shared/world'
import { SPHERES } from '../map/NibiruMap'

const CATS = Object.keys(CAT_LABEL) as Cat[]
const CX = 320
const CY = 170
// Planetele din Muzeul Planetelor, cu culorile de pe harta noastră. Culoarea e a planetei, nu a categoriei.
const PLANETS = CATS.map((cat, i) => {
  const [, , r, light, dark] = SPHERES[i]
  const a = 60 + i * 34
  return { cat, a, R: r * 0.34 + 5, light, dark, w: 0.42 * Math.pow(60 / a, 1.5) } // viteza scade cu a^1,5 (Kepler)
})

/** „Descoperă NIBIRU”: fiecare planetă e o categorie de locuri și deschide harta filtrată. Singurul loc în care apar planetele. */
export function Orrery({ onPick }: { onPick: (c: Cat) => void }) {
  const svg = useRef<SVGSVGElement>(null)
  const hi = useRef(-1)
  useEffect(() => {
    const el = svg.current!
    const nodes = [...el.querySelectorAll<SVGCircleElement>('.planet')]
    const grads = [...el.querySelectorAll<SVGRadialGradientElement>('radialGradient')]
    const th = PLANETS.map((_, i) => i * 2.4)
    const mq = matchMedia('(prefers-reduced-motion: reduce)')
    let raf = 0, last = 0, vis = false
    const draw = () => {
      const z: number[] = []
      PLANETS.forEach((p, i) => {
        const s = Math.sin(th[i]), co = Math.cos(th[i]), m = Math.hypot(co, s * 0.4) || 1
        nodes[i].setAttribute('cx', String(CX + p.a * co))
        nodes[i].setAttribute('cy', String(CY + p.a * 0.4 * s))
        nodes[i].setAttribute('r', String(p.R * (1 + 0.16 * s)))
        nodes[i].setAttribute('stroke-width', i === hi.current ? '2' : '0')
        // lumina vine din centru
        grads[i].setAttribute('cx', `${50 - (co / m) * 30}%`)
        grads[i].setAttribute('cy', `${50 - ((s * 0.4) / m) * 30}%`)
        z[i] = s
      })
      // cele din față se desenează ultimele
      nodes.map((n, i) => [z[i], n] as const).sort((a, b) => a[0] - b[0]).forEach(([, n]) => el.appendChild(n))
    }
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop)
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      if (hi.current < 0) PLANETS.forEach((p, i) => (th[i] += p.w * dt)) // stau pe loc cât ții cursorul pe o categorie
      draw()
    }
    const sync = () => {
      cancelAnimationFrame(raf)
      draw()
      if (vis && !mq.matches) { last = performance.now(); raf = requestAnimationFrame(loop) }
    }
    const io = new IntersectionObserver(([e]) => { vis = e.isIntersecting; sync() })
    io.observe(el)
    mq.addEventListener('change', sync)
    const redraw = () => draw()
    el.addEventListener('orrery', redraw)
    return () => {
      cancelAnimationFrame(raf)
      io.disconnect()
      mq.removeEventListener('change', sync)
      el.removeEventListener('orrery', redraw)
    }
  }, [])
  const mark = (i: number) => {
    hi.current = i
    svg.current?.dispatchEvent(new Event('orrery'))
  }
  return (
    <div className="orrery">
      <svg ref={svg} viewBox="0 0 640 340" aria-hidden="true">
        <defs>
          {PLANETS.map((p, i) => (
            <radialGradient key={p.cat} id={`pl-${i}`} r="75%">
              <stop offset="0" stopColor={p.light} />
              <stop offset="1" stopColor={p.dark} />
            </radialGradient>
          ))}
        </defs>
        <circle cx={CX} cy={CY} r="3" fill="#fff" />
        {PLANETS.map((p) => (
          <ellipse key={p.cat} cx={CX} cy={CY} rx={p.a} ry={p.a * 0.4} className="orbit" />
        ))}
        {PLANETS.map((p, i) => (
          <circle key={p.cat} className="planet" fill={`url(#pl-${i})`} stroke="#fff" />
        ))}
      </svg>
      <div className="cats">
        {PLANETS.map((p, i) => (
          <button key={p.cat} onMouseEnter={() => mark(i)} onMouseLeave={() => mark(-1)} onFocus={() => mark(i)} onBlur={() => mark(-1)} onClick={() => onPick(p.cat)}>
            <i style={{ background: p.light }} aria-hidden="true" />
            {CAT_LABEL[p.cat]}
          </button>
        ))}
      </div>
    </div>
  )
}
