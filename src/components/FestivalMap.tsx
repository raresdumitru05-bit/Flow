import L from 'leaflet'
import { useEffect, useRef } from 'react'
import { MAP, ZONES, ZONE_BY_ID } from '../../shared/fixture'
import { STATUS_LABEL } from '../../shared/rules'
import type { Pt } from '../../shared/paths'
import type { RouteView, Status, ZoneDef, ZoneId, ZoneState } from '../../shared/types'
import { VENUES, type Cat } from '../../shared/world'
import { createBaseMap, ll, runDots, type DotArea } from './mapBase'
import { StatusShape } from './Status'

const SHAPE: Record<Status, string> = {
  liber: '<circle r="2.5"/>',
  aglomerat: '<polygon points="0,-2.6 2.6,2.4 -2.6,2.4"/>',
  foarte: '<rect x="-2.5" y="-2.5" width="5" height="5" rx=".7"/><rect x="-.4" y="-1.6" width=".8" height="2" fill="#000"/><rect x="-.4" y="1" width=".8" height=".8" fill="#000"/>',
}
const labelHtml = (z: ZoneDef, s: ZoneState | undefined, density: boolean) => {
  const status = s?.status ?? 'liber'
  // De departe: formă + nume. De aproape (clasa .near pe hartă): și starea în cuvinte.
  return (
    `<b class="zl-${status}"><svg viewBox="-3 -3 6 6" width="11" height="11" aria-hidden="true">${SHAPE[status]}</svg>${z.short}</b>` +
    `<span class="zl-more zl-${status}">${STATUS_LABEL[status]}${density && s ? ` · ${s.density}%` : ''}</span>`
  )
}

/** Câte puncte are o zonă la 100% (valoare de desen, fără legătură cu o capacitate reală). */
const DOTS_AT_FULL: Record<ZoneId, number> = { arena: 60, center: 48, beraria: 26, parc: 28, planete: 34, partners: 22, gate: 10 }
const DOT_AREAS: DotArea[] = ZONES.map((z) => ({ id: z.id, has: (x, y) => Math.hypot(x - z.x, y - z.y) <= z.r }))

/** Harta NIBIRU redesenată, cu zoom, starea zonelor și punctele simulării. Aceeași componentă pentru participant și operator. */
/** `help`: zonele din care a venit o cerere de ajutor (pe harta operatorului).
 *  `onVenue`: pe telefon, standurile din legendă apar ca pătrate albe care se pot atinge (doar numele, fără cifre).
 *  Tot pentru telefon: `cat` lasă pe hartă doar o categorie, `picked` = standul ales, `offer` = zona cu ofertă (atingerea cheamă `onOffer`),
 *  `friend` = zona prietenului, `points` = punctele de ajutor, `pad` = locul ocupat jos de fișă: traseul se încadrează deasupra ei. */
export function FestivalMap(props: {
  zones: ZoneState[]
  route?: RouteView | null
  me?: ZoneId
  showDensity?: boolean
  help?: ZoneId[]
  onVenue?: (id: number) => void
  cat?: Cat | null
  picked?: number | null
  offer?: ZoneId | null
  onOffer?: () => void
  friend?: ZoneId | null
  /** Puncte de ajutor. Cu `labelDir`, fiecare își arată numele (și minutele), iar „tu” primește și el etichetă: harta mică din Info. */
  points?: { name: string; at: Pt; labelDir?: 'left' | 'right' | 'top' | 'bottom'; min?: number }[]
  pad?: number
}) {
  const box = useRef<HTMLDivElement>(null)
  const refs = useRef<{ map: L.Map; circles: Record<string, L.Circle>; overlay: L.LayerGroup; venues: L.Marker[] } | null>(null)
  const density = useRef<Partial<Record<ZoneId, number>>>({})
  density.current = Object.fromEntries(props.zones.map((z) => [z.id, z.density]))
  const state = Object.fromEntries(props.zones.map((z) => [z.id, z]))
  const shown = useRef<Status[] | null>(null)
  shown.current = props.zones.length ? ZONES.map((z) => state[z.id]?.status ?? 'liber') : null
  const onVenue = useRef(props.onVenue)
  onVenue.current = props.onVenue
  const onOffer = useRef(props.onOffer)
  onOffer.current = props.onOffer
  const cat = useRef(props.cat)
  cat.current = props.cat
  const touched = useRef(false) // omul a mutat harta

  useEffect(() => {
    const map = createBaseMap(box.current!)

    const circles: Record<string, L.Circle> = {}
    for (const z of ZONES) {
      // cercul nu se vede: starea zonei o arată hexagoanele; el doar ține eticheta
      circles[z.id] = L.circle(ll([z.x, z.y]), { radius: z.r, stroke: false, fill: false, interactive: false })
        .bindTooltip('', { permanent: true, direction: z.labelDir, className: 'zone-label', opacity: 1 })
        .addTo(map)
    }
    const venues: L.Marker[] = []
    if (props.onVenue) {
      // Pătrate albe: punctele rotunde sunt ale simulării, iar rozul, movul și albastrul înseamnă „tu”, „oferta” și „FLOW”.
      // Categoria se vede în filtre și în fișă. Mărimea e în CSS (.stand-pin), ca să crească la apropiere.
      const icon = L.divIcon({ className: 'stand-pin', iconSize: undefined })
      for (const v of VENUES)
        venues.push(
          L.marker(ll([v.x, v.y]), { pane: 'marks', icon, keyboard: false, bubblingMouseEvents: true })
            .bindTooltip(`<b>${v.name}</b>`, { className: 'venue-tip', direction: 'top' })
            .addTo(map),
        )
      // punctele sunt mici și dese: o atingere alege standul cel mai apropiat de deget, dacă e la cel mult 18 px
      map.on('click', (e) => {
        let best = -1
        let bestD = 18
        VENUES.forEach((v, i) => {
          if (cat.current && v.cat !== cat.current) return
          const d = map.latLngToContainerPoint(ll([v.x, v.y])).distanceTo(e.containerPoint)
          if (d < bestD) [best, bestD] = [i, d]
        })
        if (best >= 0) onVenue.current?.(best)
      })
    }
    refs.current = { map, circles, overlay: L.layerGroup().addTo(map), venues }
    for (const ev of ['pointerdown', 'wheel']) box.current!.addEventListener(ev, () => (touched.current = true), { passive: true })

    const stopDots = runDots(
      map,
      box.current!,
      DOT_AREAS,
      [ZONE_BY_ID.gate.x, ZONE_BY_ID.gate.y],
      () => {
        const d = density.current
        return Object.keys(d).length ? ZONES.map((z) => Math.round(((d[z.id] ?? 0) / 100) * DOTS_AT_FULL[z.id])) : null
      },
      () => shown.current,
    )

    return () => {
      stopDots()
      map.remove()
      refs.current = null
    }
  }, [])

  // Starea zonelor: culoare + etichetă cu formă și text (nu doar culoare).
  useEffect(() => {
    const r = refs.current
    if (!r) return
    for (const z of ZONES) r.circles[z.id].setTooltipContent(labelHtml(z, state[z.id], !!props.showDensity))
  })

  // Filtrul pe categorie: celelalte standuri ies de pe hartă.
  useEffect(() => {
    const r = refs.current
    r?.venues.forEach((m, i) => (!props.cat || VENUES[i].cat === props.cat ? m.addTo(r.map) : m.remove()))
  }, [props.cat])

  // Traseul și poziția participantului.
  const routeKey = props.route ? `${props.route.from}-${props.route.to}-${props.route.points.length}-${props.route.points[props.route.points.length - 1].join()}` : ''
  const helpKey = props.help?.join() ?? ''
  useEffect(() => {
    const r = refs.current
    if (!r) return
    r.overlay.clearLayers()
    if (props.route) {
      const pts = props.route.points.map(ll)
      L.polyline(pts, { pane: 'marks', className: 'route-base', interactive: false }).addTo(r.overlay)
      L.polyline(pts, { pane: 'marks', className: 'route-flow', interactive: false }).addTo(r.overlay)
      L.circleMarker(pts[pts.length - 1], { pane: 'marks', radius: 9, className: 'route-dest', interactive: false }).addTo(r.overlay)
    }
    if (props.me) {
      const z = ZONE_BY_ID[props.me]
      const at = ll([z.x, z.y - z.r]) // pe marginea de sus a zonei, ca să nu acopere eticheta
      const ring = L.circleMarker(at, { pane: 'marks', radius: 9, className: 'me-ring', interactive: false }).addTo(r.overlay)
      if (props.points?.some((h) => h.labelDir)) ring.bindTooltip(`Tu · ${z.short}`, { permanent: true, direction: 'left', offset: [-8, 0], className: 'zone-label help-label me-label', opacity: 1 })
      L.circleMarker(at, { pane: 'marks', radius: 4.5, className: 'me-dot', interactive: false }).addTo(r.overlay)
    }
    if (props.picked != null) L.circleMarker(ll([VENUES[props.picked].x, VENUES[props.picked].y]), { pane: 'marks', radius: 9, className: 'venue-pick', interactive: false }).addTo(r.overlay)
    if (props.friend) {
      const z = ZONE_BY_ID[props.friend]
      L.circleMarker(ll([z.x, z.y + z.r]), { pane: 'marks', radius: 8, className: 'friend-ring', interactive: false }).addTo(r.overlay)
    }
    if (props.offer) {
      const z = ZONE_BY_ID[props.offer]
      L.marker(ll([z.x, z.y]), { pane: 'marks', title: 'Ofertă', alt: 'Ofertă', icon: L.divIcon({ className: 'offer-pin', html: '%', iconSize: [28, 28] }) })
        .on('click', () => onOffer.current?.())
        .addTo(r.overlay)
    }
    for (const h of props.points ?? []) {
      const pin = L.marker(ll(h.at), { pane: 'marks', title: h.name, alt: h.name, interactive: false, icon: L.divIcon({ className: 'help-pin', html: '+', iconSize: [16, 16] }) }).addTo(r.overlay)
      if (h.labelDir) pin.bindTooltip(h.name + (h.min == null ? '' : ` · <i>${h.min} min</i>`), { permanent: true, direction: h.labelDir, className: 'zone-label help-label', opacity: 1 })
    }
    for (const id of props.help ?? []) {
      const at = ll([ZONE_BY_ID[id].x, ZONE_BY_ID[id].y])
      L.circleMarker(at, { pane: 'marks', radius: 16, className: 'sos-ring', interactive: false }).addTo(r.overlay)
      L.circleMarker(at, { pane: 'marks', radius: 6, className: 'sos-dot', interactive: false }).addTo(r.overlay)
    }
  }, [routeKey, props.me, helpKey, props.picked, props.friend, props.offer, props.points])

  // Cu o fișă peste hartă (`pad`), traseul se încadrează în partea rămasă liberă, sub bară și filtre.
  // Fără traseu, tot acolo se încadrează stațiunea, până când omul mută el harta.
  useEffect(() => {
    const r = refs.current
    if (!r || props.pad === undefined || (!props.route && touched.current)) return
    box.current!.dispatchEvent(new Event('keydown')) // de aici harta nu se mai reîncadrează singură la redimensionare (vezi createBaseMap)
    const v = MAP.view
    const bounds = props.route ? L.latLngBounds(props.route.points.map(ll)) : L.latLngBounds(ll([v.x1, v.y2]), ll([v.x2, v.y1]))
    const edge = props.route ? 40 : 0
    r.map.fitBounds(bounds, { paddingTopLeft: [edge, 124 + edge], paddingBottomRight: [edge, props.pad + edge], maxZoom: 0, animate: false })
  }, [routeKey, props.pad])

  return (
    <div className="map-wrap">
      <ul className="sr-only">
        {ZONES.map((z) => (
          <li key={z.id}>
            {z.name}: {STATUS_LABEL[state[z.id]?.status ?? 'liber']}
            {props.me === z.id ? ' (ești aici)' : ''}
          </li>
        ))}
      </ul>
      <div ref={box} className="map" aria-label="Harta NIBIRU cu starea zonelor. Se poate mări și muta." />
      <span className="map-note">SIMULARE</span>
    </div>
  )
}

export function MapLegend(props: { stands?: boolean }) {
  return (
    <ul className="legend" aria-label="Legendă">
      {(['liber', 'aglomerat', 'foarte'] as const).map((s) => (
        <li key={s}>
          <svg viewBox="-3 -3 6 6" width="14" height="14" aria-hidden="true">
            <StatusShape status={s} size={5} />
          </svg>
          {STATUS_LABEL[s]}
        </li>
      ))}
      <li>
        <svg viewBox="-5 -5 10 10" width="14" height="14" aria-hidden="true">
          <circle r="3.6" className="me-ring" />
          <circle r="1.8" className="me-dot" />
        </svg>
        Tu
      </li>
      <li>
        <svg viewBox="-5 -5 10 10" width="14" height="14" aria-hidden="true">
          <circle r="3" fill="#0a0a0a" stroke="#fff" strokeWidth="1.4" />
        </svg>
        Puncte simulate, nu persoane reale
      </li>
      {props.stands && (
        <li>
          <svg viewBox="-5 -5 10 10" width="14" height="14" aria-hidden="true">
            <rect x="-3" y="-3" width="6" height="6" rx="1" fill="#fff" stroke="#000" strokeWidth="1" />
          </svg>
          Stand
        </li>
      )}
      <li>
        <svg viewBox="-5 -5 10 10" width="14" height="14" aria-hidden="true">
          <path d="M0 -4.5L3.9 -2.2V2.2L0 4.5L-3.9 2.2V-2.2Z" fill="#a3a3ad" fillOpacity=".5" />
        </svg>
        Hexagon gri = gol; colorat = starea zonei
      </li>
    </ul>
  )
}
