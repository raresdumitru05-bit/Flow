import { memo, useEffect, useRef } from 'react'
import { DAY_LABEL, OPTIONS, ZONE_BY_ID, routeBetween } from '../../shared/fixture'
import type { PublicState } from '../../shared/types'
import type { Cat } from '../../shared/world'
import { SimBadge, StatusChip, StatusShape } from '../components/Status'
import { MapBuildingsDetailed, MapGroundDetailed } from '../map/NibiruMapDetailed'
import { FlowField } from './FlowField'
import type { MapSel } from './MapPage'
import { Orrery } from './Orrery'
import { Link, type Page } from './route'
import { useReveal } from './scroll'

// Un drum de exemplu pe aleile reale, pentru „Cum merge”. E geografie, nu stare: nu spune nimic despre aglomerație.
const ROUTE = routeBetween('center', 'planete')!
const VIEW = '700 150 1230 1065'
/** Harta reală, desenată o singură dată; traseul stă într-un strat separat. */
const MapArt = memo(() => (
  <svg viewBox={VIEW} className="line-map" aria-hidden="true">
    <MapGroundDetailed />
    <MapBuildingsDetailed />
  </svg>
))

/** Minutele unei ore din program („22:00 – 23:00”); seara trece de miezul nopții, deci 00:30 vine după 23:00. */
const mins = (t: string) => {
  const m = /^(\d\d):(\d\d)/.exec(t)
  return m ? (+m[1] < 12 ? +m[1] + 24 : +m[1]) * 60 + +m[2] : null
}

export function Home(props: {
  state: PublicState
  go: (p: Page) => void
  openMap: (s?: MapSel) => void
  setCat: (c: Cat | null) => void
  onHelp: () => void
}) {
  const { state, go } = props
  const me = state.zones.find((z) => z.id === state.me.zoneId)!
  const free = state.zones.filter((z) => z.status === 'liber').length
  // Ce urmează din program în zona ta. Apare doar cât zona e „Liber” și nu e niciun mesaj al organizatorului pe ecran:
  // altfel ar suna a invitație într-un loc care se umple. Nu arată niciodată altă zonă, ca să nu trimită pe nimeni undeva înaintea operatorului.
  const now = mins(state.clock) ?? 0
  const calm = me.status === 'liber' && !state.message && !state.emergency
  const next = calm ? OPTIONS.filter((o) => o.zoneId === me.id && (mins(o.time) ?? -1) >= now).sort((a, b) => mins(a.time)! - mins(b.time)!)[0] : undefined
  const page = useReveal<HTMLDivElement>()
  const line = useRef<HTMLElement>(null)
  useEffect(() => {
    // grosimile traseului rămân în pixeli la orice lățime a desenului
    const fit = () => {
      const m = line.current!.querySelector<SVGSVGElement>('.line-over')!.getScreenCTM()
      if (m?.a) line.current!.style.setProperty('--u', String(1 / m.a))
    }
    fit()
    addEventListener('resize', fit)
    return () => removeEventListener('resize', fit)
  }, [])
  const pts = ROUTE.points.map((p) => p.join(',')).join(' ')
  const [start, end] = [ROUTE.points[0], ROUTE.points[ROUTE.points.length - 1]]

  return (
    <div className="home" ref={page}>
      <header className="hero">
        <FlowField />
        <div className="grain" aria-hidden="true" />
        <div className="hero-scrim" aria-hidden="true" />
        <div className="hero-copy">
          <p className="eyebrow">{DAY_LABEL} · NIBIRU, Costinești</p>
          <h1 className="display h-hero">
            <span className="ln">Mergi pe unde</span> <span className="ln ln-open">e liber.</span>
          </h1>
          <p className="hero-sub">Vezi cât de plină e fiecare zonă și drumul spre una mai liberă.</p>
          {/* „Acum”: prima pagină începe cu ce se întâmplă, nu cu prezentarea. Arată doar starea pe care o vede oricine pe hartă. */}
          <section className="card acum" aria-label="Acum">
            <div className="acum-head">
              <span className="eyebrow">Acum · {state.clock}</span>
              <SimBadge />
            </div>
            <p className="acum-where">
              <span>
                <small>Ești la</small>
                <strong>{ZONE_BY_ID[me.id].name}</strong>
              </span>
              <StatusChip status={me.status} />
            </p>
            <ul className="rows">
              <li className="row">
                <span>
                  <strong>
                    {free} din {state.zones.length} zone
                  </strong>{' '}
                  sunt libere
                </span>
                <span className="acum-dots" aria-hidden="true">
                  {state.zones.map((z) => (
                    <svg key={z.id} viewBox="-3 -3 6 6" width="12" height="12">
                      <StatusShape status={z.status} size={5} />
                    </svg>
                  ))}
                </span>
              </li>
              {next && (
                <li className="row">
                  <span>
                    Urmează aici: <strong>{next.name}</strong>
                  </span>
                  <span className="row-side">{next.time.slice(0, 5)}</span>
                </li>
              )}
            </ul>
            <Link to="harta" go={go} className="btn btn-primary">
              Vezi harta
            </Link>
          </section>
        </div>
      </header>

      <section className="sec">
        <div className="sec-head" data-rv>
          <p className="eyebrow">Ce găsești în FLOW</p>
          <h2 className="display h-sec">Totul pe o singură hartă.</h2>
        </div>
        <div className="xgrid">
          <button className="xcard" data-rv onClick={() => props.openMap()}>
            <svg viewBox="0 0 44 44" aria-hidden="true">
              <path d="M22 4l15.6 9v18L22 40 6.4 31V13z" />
              <path d="M22 14l8.7 5v10L22 34l-8.7-5V19z" />
            </svg>
            <strong>Harta, cu starea zonelor</strong>
            <span>Liber, Aglomerat sau Foarte aglomerat, pe harta reală a stațiunii.</span>
            <SimBadge />
          </button>
          <button className="xcard" data-rv onClick={() => props.openMap()}>
            <svg viewBox="0 0 44 44" aria-hidden="true">
              <path d="M6 36c8 0 6-12 14-12s6-14 18-14" />
              <circle cx="38" cy="10" r="3" />
            </svg>
            <strong>Standuri, meniuri și drumul pe alei</strong>
            <span>Atingi un stand: vezi ce are și în câte minute ajungi. Descrierile sunt demonstrative.</span>
          </button>
          <button className="xcard" data-rv onClick={() => go('oferte')}>
            <svg viewBox="0 0 44 44" aria-hidden="true">
              <path d="M6 20L22 6h14v14L22 38z" />
              <circle cx="29" cy="15" r="2.5" />
            </svg>
            <strong>Oferte în zonele liniștite</strong>
            <span>Doar la standuri din zone libere. Niciodată în înghesuială.</span>
          </button>
          <button className="xcard" data-rv onClick={() => props.openMap('meet')}>
            <svg viewBox="0 0 44 44" aria-hidden="true">
              <path d="M6 8c10 4 14 12 16 28" />
              <path d="M38 8c-10 4-14 12-16 28" />
              <circle cx="22" cy="36" r="3" />
            </svg>
            <strong>Ne întâlnim?</strong>
            <span>Un loc liber între tine și prietenul tău, cu drumul pentru fiecare.</span>
          </button>
        </div>
      </section>

      <section className="sec">
        <div className="sec-head" data-rv>
          <p className="eyebrow">Descoperă NIBIRU</p>
          <h2 className="display h-sec">Alege o planetă.</h2>
          <p>Fiecare e un fel de loc din stațiune. Atinge una și harta îți arată doar locurile acelea.</p>
        </div>
        <div data-rv>
          <Orrery
            onPick={(c) => {
              props.setCat(c)
              props.openMap()
            }}
          />
        </div>
      </section>

      <section className="sec line" ref={line} aria-label="Cum merge FLOW">
        <div className="sec-head line-head" data-rv>
          <p className="eyebrow">Cum merge</p>
          <h2 className="display h-sec">
            De la înghesuială <span className="wide">la loc.</span>
          </h2>
        </div>
        {/* drumul de exemplu se desenează o dată, când ajunge pe ecran */}
        <div className="line-fig" data-rv>
          <MapArt />
          <svg viewBox={VIEW} className="line-over" role="img" aria-label={`Drum pe alei de la Center Stage la Muzeul Planetelor, ${ROUTE.walkMin} minute`}>
            <polyline points={pts} pathLength={1} className="line-base" />
            <polyline points={pts} pathLength={1} className="line-draw" />
            <circle cx={end[0]} cy={end[1]} className="line-dest" />
            <circle cx={start[0]} cy={start[1]} className="me-ring" />
            <circle cx={start[0]} cy={start[1]} className="me-dot" />
          </svg>
          <span className="map-note">EXEMPLU DE DRUM</span>
          <a className="line-osm" href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">
            © OpenStreetMap
          </a>
        </div>
        <ol className="line-steps">
          <li data-rv>
            <b>FLOW vede cât de plină e fiecare zonă.</b>
            În prototip, aglomerația e simulată.
          </li>
          <li data-rv>
            <b>Un om aprobă.</b>
            Nimic nu ajunge la tine înainte ca operatorul să aprobe mesajul.
          </li>
          <li data-rv>
            <b>Primești drumul.</b>
            Pe aleile reale, spre o zonă mai liberă. Aici: de la Center Stage la Muzeul Planetelor, {ROUTE.walkMin} minute.
          </li>
        </ol>
      </section>

      <footer className="sea">
        <svg viewBox="0 0 1600 130" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          {WAVES.map((w, k) => (
            <path key={k} d={w.d} className="wave" style={{ ['--wl' as string]: `${w.wl}px`, animationDuration: `${10 + k * 4}s`, opacity: 0.7 - k * 0.12 }} />
          ))}
        </svg>
        <div className="sea-row">
          <button className="btn-sos" disabled={!!state.me.help} onClick={props.onHelp} aria-label="Urgență: cerere de ajutor către operator">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M9 3h6v6h6v6h-6v6H9v-6H3V9h6z" />
            </svg>
            <span>
              Urgență<small>cerere de ajutor către operator</small>
            </span>
          </button>
          <Link to="poveste" go={go}>
            Povestea FLOW
          </Link>
          <Link to="info" go={go}>
            Informații și siguranță
          </Link>
        </div>
        <p className="sea-note">
          <SimBadge /> Aglomerația e simulată. Descrierile și meniurile standurilor sunt demonstrative. Date hartă ©{' '}
          <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">
            OpenStreetMap
          </a>
          .
        </p>
      </footer>
    </div>
  )
}

// Marea de la Costinești, din aceleași linii: cinci valuri care se repetă fără cusur.
const WAVES = Array.from({ length: 5 }, (_, k) => {
  const wl = 200 + k * 55, amp = 5 + k * 2.2, y = 20 + k * 21
  let d = `M${-wl} ${y}`
  for (let x = -wl; x <= 1600 + wl; x += 10) d += `L${x} ${(y + amp * Math.sin((x / wl) * 2 * Math.PI)).toFixed(1)}`
  return { d, wl }
})
