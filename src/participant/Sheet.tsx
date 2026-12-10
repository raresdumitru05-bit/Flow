import { useEffect, useLayoutEffect, useRef, type PointerEvent as RPointerEvent, type ReactNode } from 'react'

const GRAB = 30 // cât rămâne la vedere când fișa e trasă jos de tot: mânerul
const PEEK = 176
type Detent = 'min' | 'peek' | 'mid' | 'full'
const wide = () => matchMedia('(min-width: 900px)').matches

/** Fișa de peste hartă. Se trage cu degetul sau cu mouse-ul: în sus până se vede toată, în jos până rămâne doar mânerul,
 *  și se oprește în patru trepte. Conținutul se derulează doar când fișa e sus de tot. Pe ecran lat stă lângă hartă, fără tragere.
 *  Mișcarea e doar `transform`, scris direct în DOM, ca tragerea să nu redeseneze pagina.
 *  `rest` = treapta la care se așază când se schimbă `restKey` (alt stand, a sosit un mesaj); `onSettle` primește câți pixeli acoperă din hartă;
 *  `onClose` pune un X sus în dreapta (când fișa arată ceva ales, nu lista). */
export function Sheet(props: { rest: 'peek' | 'mid'; restKey: string; label: string; onSettle: (covered: number) => void; onClose?: () => void; children: ReactNode }) {
  const el = useRef<HTMLElement>(null)
  const body = useRef<HTMLDivElement>(null)
  const inner = useRef<HTMLDivElement>(null)
  const grab = useRef<HTMLButtonElement>(null)
  const s = useRef({ detent: props.rest as Detent, vis: PEEK, snap: { min: GRAB, peek: PEEK, mid: PEEK, full: PEEK }, tall: false })
  const drag = useRef<{ y: number; v0: number; lastY: number; lastT: number; vel: number; moved: boolean } | null>(null)
  const onSettle = useRef(props.onSettle)
  onSettle.current = props.onSettle

  /** Mută fișa la `v` pixeli vizibili. `settle`: mișcarea s-a terminat, harta poate fi reîncadrată. */
  const place = (v: number, settle: boolean) => {
    const e = el.current!, st = s.current
    st.vis = v
    const covered = wide() ? 0 : v
    e.style.transform = wide() ? '' : `translateY(${st.snap.full - v}px)`
    // zoomul și mențiunea OpenStreetMap stau deasupra fișei
    e.parentElement!.querySelectorAll<HTMLElement>('.leaflet-bottom').forEach((c) => (c.style.bottom = `${covered}px`))
    const atFull = v >= st.snap.full - 1
    e.classList.toggle('scrolls', wide() || (atFull && st.tall))
    if (!atFull && body.current) body.current.scrollTop = 0
    if (settle) {
      grab.current?.setAttribute('aria-expanded', String(atFull))
      onSettle.current(covered)
    }
  }
  /** Treptele depind de înălțimea hărții și de cât conținut are fișa. */
  const measure = () => {
    const e = el.current!, st = s.current
    const H = e.parentElement!.clientHeight
    const under = parseFloat(getComputedStyle(e).getPropertyValue('--under-bar')) || 74
    const content = GRAB + inner.current!.offsetHeight + 16
    const room = Math.max(PEEK, H - under - 52)
    const full = Math.min(room, content)
    const peek = Math.min(PEEK, full)
    st.snap = { min: GRAB, peek, mid: Math.min(Math.max(peek, Math.round(H * 0.5)), full), full }
    st.tall = content > room + 1
    e.style.height = wide() ? '' : `${full}px`
    place(st.snap[st.detent], true)
  }

  useLayoutEffect(() => {
    s.current.detent = props.rest
    measure()
  }, [props.rest, props.restKey])
  useEffect(() => {
    const e = el.current!, stage = e.parentElement!
    // observatorul mai poate suna o dată după ce pagina hărții a fost părăsită
    const ro = new ResizeObserver(() => !drag.current && el.current && measure())
    ro.observe(inner.current!)
    ro.observe(stage)
    return () => {
      ro.disconnect()
      stage.querySelectorAll<HTMLElement>('.leaflet-bottom').forEach((c) => (c.style.bottom = ''))
      onSettle.current(0)
    }
  }, [])

  const down = (e: RPointerEvent<HTMLElement>) => {
    if (wide() || e.button) return
    // sus de tot, conținutul lung se derulează; fișa se trage atunci doar de mâner
    if (el.current!.classList.contains('scrolls') && body.current!.contains(e.target as Node)) return
    drag.current = { y: e.clientY, v0: s.current.vis, lastY: e.clientY, lastT: e.timeStamp, vel: 0, moved: false }
  }
  const move = (e: RPointerEvent<HTMLElement>) => {
    const d = drag.current
    if (!d) return
    const dy = e.clientY - d.y
    if (!d.moved) {
      if (Math.abs(dy) < 6) return // o atingere, nu o tragere: butoanele din fișă rămân butoane
      d.moved = true
      el.current!.setPointerCapture(e.pointerId)
      el.current!.parentElement!.classList.add('sheet-drag')
    }
    const dt = e.timeStamp - d.lastT
    if (dt > 0) d.vel = 0.6 * d.vel + 0.4 * ((d.lastY - e.clientY) / dt) // pixeli pe milisecundă, în sus pozitiv
    d.lastY = e.clientY
    d.lastT = e.timeStamp
    place(Math.max(GRAB, Math.min(s.current.snap.full, d.v0 - dy)), false)
  }
  const up = () => {
    const d = drag.current
    drag.current = null
    if (!d?.moved) return
    const e = el.current!, st = s.current
    e.parentElement!.classList.remove('sheet-drag')
    // se oprește la treapta cea mai apropiată de locul spre care mergea
    const aim = st.vis + d.vel * 170
    st.detent = (Object.keys(st.snap) as Detent[]).reduce((a, b) => (Math.abs(st.snap[b] - aim) < Math.abs(st.snap[a] - aim) ? b : a))
    place(st.snap[st.detent], true)
    // apăsarea care ar urma după tragere nu e a niciunui buton
    const stop = (ev: Event) => { ev.stopPropagation(); ev.preventDefault() }
    e.addEventListener('click', stop, { capture: true, once: true })
    setTimeout(() => e.removeEventListener('click', stop, { capture: true }))
  }
  const toggle = () => {
    const st = s.current
    st.detent = st.detent === 'full' || st.snap[st.detent] >= st.snap.full - 1 ? 'peek' : st.detent === 'min' ? props.rest : 'full'
    place(st.snap[st.detent], true)
  }

  return (
    <section className="sheet" ref={el} aria-label={props.label} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
      <button className="sheet-grab" ref={grab} aria-label="Mărește sau micșorează fișa" aria-expanded="false" onClick={toggle} />
      {props.onClose && (
        <button className="sheet-x" aria-label="Închide" onClick={props.onClose}>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M6 6l12 12M18 6L6 18" />
          </svg>
        </button>
      )}
      <div className="sheet-body" ref={body}>
        <div className="sheet-in" ref={inner}>
          {props.children}
        </div>
      </div>
    </section>
  )
}
