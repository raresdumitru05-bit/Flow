import L from 'leaflet'
import { useEffect, useRef } from 'react'
import type { DayResult } from '../../server/daysim'
import type { Status } from '../../shared/types'
import { STATUS_LABEL, statusOf } from '../../shared/rules'
import { AREAS, CAT_LABEL, VENUES, type Cat } from '../../shared/world'
import { HELP, NODE, snap, type Pt } from '../../shared/paths'
import { createBaseMap, ll, runDots, type DotArea } from '../components/mapBase'

/** Un punct pe hartă ține locul atâtor oameni. */
export const PEOPLE_PER_DOT = 120

const CAT_COLOR: Record<Cat, string> = {
  scena: '#ffffff',
  experienta: '#ffffff',
  sport: '#ffffff',
  music: '#c1a5fc',
  food: '#ffa0d1',
  cafe: '#c1a5fc',
  fashion: '#bce7ff',
  partener: '#7fd6c8', // nu galben: galbenul înseamnă „Aglomerat”
}

const DOT_AREAS: DotArea[] = AREAS.map((a) => ({ id: a.id, has: (x, y) => x >= a.x && x <= a.x + a.w && y >= a.y && y <= a.y + a.h }))

/** Unde stă pe hartă cineva dintr-o zonă: pe aleea cea mai apropiată de mijlocul ei. */
export const anchorOf = (area: number): Pt => snap([AREAS[area].x + AREAS[area].w / 2, AREAS[area].y + AREAS[area].h / 2]).at

const nf = new Intl.NumberFormat('ro-RO')

/** Harta unei zile simulate: zonele colorate după stare la ora aleasă, toate locurile din legendă și punctele. */
/** `plain`: toate locurile cu același punct gri, pentru panoul operatorului, unde culoarea e păstrată pentru probleme. */
/** Pentru ecranul de telefon: `me` = zona în care e omul, `route` = drumul de arătat (se termină la locul ales),
 *  `onVenue` = punctele standurilor se pot atinge și arată doar numele, fără cifrele simulării.
 *  Pentru operator: `sos` = zona din care a venit o cerere de ajutor. */
export function SimMap(props: {
  counts: number[]
  venues: DayResult['venues']
  plain?: boolean
  statuses?: Status[]
  me?: number
  route?: Pt[] | null
  onVenue?: (id: number) => void
  sos?: number | null
  /** Fără FLOW omul nu știe cât de pline sunt zonele: harta arată doar numele lor, în gri, fără puncte. */
  blind?: boolean
}) {
  const box = useRef<HTMLDivElement>(null)
  const refs = useRef<{ rects: L.Rectangle[]; markers: (L.CircleMarker | L.Marker)[]; overlay: L.LayerGroup } | null>(null)
  const counts = useRef(props.counts)
  counts.current = props.counts
  const onVenue = useRef(props.onVenue)
  onVenue.current = props.onVenue
  const blind = useRef(props.blind)
  blind.current = props.blind
  const statuses = AREAS.map((a, i) => props.statuses?.[i] ?? statusOf(Math.round(((props.counts[i] ?? 0) / a.cap) * 100)))
  const shown = useRef(statuses)
  shown.current = statuses

  useEffect(() => {
    const map = createBaseMap(box.current!)
    const rects = AREAS.map((a) =>
      // dreptunghiul nu se vede: starea zonei o arată hexagoanele; el doar ține eticheta
      L.rectangle(L.latLngBounds(ll([a.x, a.y + a.h]), ll([a.x + a.w, a.y])), { stroke: false, fill: false, interactive: false })
        .bindTooltip('', { permanent: true, direction: 'center', className: 'zone-label' })
        .addTo(map),
    )
    // Pe telefon (onVenue), standurile sunt pătrate albe, ca la /p: acolo rozul, movul și albastrul înseamnă „tu”, „oferta” și „FLOW”.
    const pin = L.divIcon({ className: 'stand-pin', iconSize: undefined })
    const markers = VENUES.map((v) =>
      (props.onVenue
        ? L.marker(ll([v.x, v.y]), { pane: 'marks', icon: pin, keyboard: false, bubblingMouseEvents: true })
        : L.circleMarker(ll([v.x, v.y]), { pane: 'marks', radius: 3.5, color: '#000', weight: 1.2, fillColor: props.plain ? '#cfcfcf' : CAT_COLOR[v.cat], fillOpacity: 1 })
      ).bindTooltip('', { className: 'venue-tip', direction: 'top' }),
    )
    markers.forEach((m) => m.addTo(map))
    // Punctele sunt mici și dese: o atingere alege standul cel mai apropiat de deget, dacă e la cel mult 18 px.
    if (props.onVenue)
      map.on('click', (e) => {
        let best = -1
        let bestD = 18
        VENUES.forEach((v, i) => {
          const d = map.latLngToContainerPoint(ll([v.x, v.y])).distanceTo(e.containerPoint)
          if (d < bestD) [best, bestD] = [i, d]
        })
        if (best >= 0) onVenue.current?.(best)
      })
    // punctele de ajutor
    for (const h of HELP)
      L.marker(ll(h.at), { pane: 'marks', title: h.name, alt: h.name, icon: L.divIcon({ className: 'help-pin', html: '+', iconSize: [16, 16] }) })
        .bindTooltip(h.name, { className: 'venue-tip', direction: 'top' })
        .addTo(map)
    refs.current = { rects, markers, overlay: L.layerGroup().addTo(map) }
    const stop = runDots(
      map,
      box.current!,
      DOT_AREAS,
      NODE.gate_se,
      () => counts.current.map((c) => (blind.current ? 0 : Math.round(c / PEOPLE_PER_DOT))),
      () => (blind.current ? null : shown.current),
      2.2,
    )
    return () => {
      stop()
      map.remove()
      refs.current = null
    }
  }, [])

  useEffect(() => {
    const r = refs.current
    if (!r) return
    AREAS.forEach((a, i) => {
      const density = Math.round(((props.counts[i] ?? 0) / a.cap) * 100)
      const status = statuses[i]
      if (props.blind) return void r.rects[i].setTooltipContent(`<b>${a.short}</b>`)
      r.rects[i].setTooltipContent(
        `<b class="zl-${status}">${density}%</b><span class="zl-more zl-${status}">${a.name} · ${STATUS_LABEL[status]}</span>`,
      )
    })
  })

  useEffect(() => {
    refs.current?.markers.forEach((m, i) => {
      const v = VENUES[i]
      const s = props.venues[i]
      if (props.onVenue) return void m.setTooltipContent(`<b>${v.name}</b>`)
      m.setTooltipContent(
        `<b>${v.name}</b><br>${CAT_LABEL[v.cat]} · ${nf.format(s.visits)} vizite` +
          (s.transactions ? `<br>${nf.format(s.revenue)} lei din ${nf.format(s.transactions)} vânzări` : '') +
          (s.lost ? `<br>${nf.format(s.lost)} vânzări pierdute la coadă` : ''),
      )
    })
  }, [props.venues])

  // „Tu ești aici”, drumul pe alei până la locul ales și, la operator, cererea de ajutor.
  const routeKey = props.route?.map((p) => p.join()).join(';') ?? ''
  useEffect(() => {
    const r = refs.current
    if (!r) return
    r.overlay.clearLayers()
    const mark = (at: Pt, radius: number, className: string) => L.circleMarker(ll(at), { pane: 'marks', radius, className, interactive: false }).addTo(r.overlay)
    if (props.route) {
      const pts = props.route.map(ll)
      L.polyline(pts, { pane: 'marks', className: 'route-base', interactive: false }).addTo(r.overlay)
      L.polyline(pts, { pane: 'marks', className: 'route-flow', interactive: false }).addTo(r.overlay)
      const end = props.route[props.route.length - 1]
      mark(end, 13, 'route-dest')
      mark(end, 5, 'dest-dot')
    }
    if (props.me != null) {
      mark(anchorOf(props.me), 10, 'me-ring')
      mark(anchorOf(props.me), 5, 'me-dot')
    }
    if (props.sos != null) {
      mark(anchorOf(props.sos), 16, 'sos-ring')
      mark(anchorOf(props.sos), 6, 'sos-dot')
    }
  }, [props.me, routeKey, props.sos])

  return (
    <div className="map-wrap">
      <div ref={box} className="map map-sim" aria-label="Harta NIBIRU redesenată, cu zonele, locurile și punctele simulării" />
      <span className="map-note">SIMULARE</span>
    </div>
  )
}

export function SimLegend({ plain }: { plain?: boolean }) {
  return (
    <ul className="legend" aria-label="Legendă">
      {plain && (
        <li>
          <svg viewBox="-5 -5 10 10" width="12" height="12" aria-hidden="true">
            <circle r="4" fill="#cfcfcf" stroke="#000" />
          </svg>
          Loc din legenda hărții
        </li>
      )}
      {(plain ? [] : (Object.entries({ food: 'Mâncare', cafe: 'Cafenea, bar, music spot', fashion: 'Magazine', partener: 'Parteneri', scena: 'Scene, experiențe, sport' }) as [Cat, string][])).map(
        ([cat, label]) => (
          <li key={cat}>
            <svg viewBox="-5 -5 10 10" width="12" height="12" aria-hidden="true">
              <circle r="4" fill={CAT_COLOR[cat]} stroke="#000" />
            </svg>
            {label}
          </li>
        ),
      )}
      <li>
        <svg viewBox="-5 -5 10 10" width="12" height="12" aria-hidden="true">
          <circle r="3" fill="#0a0a0a" stroke="#fff" strokeWidth="1.4" />
        </svg>
        1 punct = {PEOPLE_PER_DOT} de oameni simulați
      </li>
      <li>
        <svg viewBox="-5 -5 10 10" width="12" height="12" aria-hidden="true">
          <path d="M0 -4.5L3.9 -2.2V2.2L0 4.5L-3.9 2.2V-2.2Z" fill="#a3a3ad" fillOpacity=".5" />
        </svg>
        Hexagon gri = gol; colorat = starea zonei lui
      </li>
    </ul>
  )
}
