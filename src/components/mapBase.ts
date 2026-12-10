import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { createElement, type ReactElement } from 'react'
import { createRoot } from 'react-dom/client'
import { MAP } from '../../shared/fixture'
import { snap, walk, type Pt } from '../../shared/paths'
import type { Status } from '../../shared/types'
import { HEXES, hexAt, hexPath, HEX_STEP } from '../map/geo'
import { DETAIL_VIEW, MapBuildingsDetailed, MapGroundDetailed, MapLabelsDetailed } from '../map/NibiruMapDetailed'

// Imaginea are y în jos; Leaflet (CRS.Simple) are y în sus.
export const ll = ([x, y]: number[]) => L.latLng(MAP.h - y, x)

// Desenul acoperă și împrejurimile (marea, campingul, străzile), deci e mai mare decât incinta.
const V = DETAIL_VIEW
const CANVAS = L.latLngBounds(ll([V.x, V.y + V.h]), ll([V.x + V.w, V.y]))

/** Un strat desenat în React (SVG), întins peste toată pânza hărții. */
function svgLayer(map: L.Map, node: ReactElement, pane?: string) {
  const el = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
  el.setAttribute('viewBox', `${V.x} ${V.y} ${V.w} ${V.h}`)
  const root = createRoot(el)
  root.render(node)
  L.svgOverlay(el, CANVAS, pane ? { pane } : {}).addTo(map)
  map.on('unload', () => setTimeout(() => root.unmount())) // nu în timpul unui render React
}

/** Harta redesenată ca fundal, cu zoom și mutare. Folosită de harta live și de harta simulării pe zile.
 *  Straturi, de jos în sus: teren și alei, hexagoane și puncte (450), clădiri (460), numele facilităților (465), marcaje și trasee (470). */
export function createBaseMap(el: HTMLElement): L.Map {
  const map = L.map(el, {
    crs: L.CRS.Simple,
    minZoom: -3,
    maxZoom: 2,
    zoomSnap: 0.25,
    zoomDelta: 0.5,
    attributionControl: false,
    zoomControl: false,
    maxBounds: CANVAS.pad(0.05),
  })
  svgLayer(map, createElement(MapGroundDetailed))
  map.createPane('dots').style.zIndex = '450'
  Object.assign(map.createPane('buildings').style, { zIndex: '460', pointerEvents: 'none' })
  map.createPane('marks').style.zIndex = '470'
  svgLayer(map, createElement(MapBuildingsDetailed), 'buildings')
  // numele facilităților și ale împrejurimilor; cele mici apar doar de aproape (clasa .near)
  Object.assign(map.createPane('maplabels').style, { zIndex: '465', pointerEvents: 'none' })
  svgLayer(map, createElement(MapLabelsDetailed, { zones: false }), 'maplabels')
  const v = MAP.view
  const fit = () => map.fitBounds(L.latLngBounds(ll([v.x1, v.y2]), ll([v.x2, v.y1])), { animate: false })
  fit()
  // Containerul își poate afla dimensiunea după montare: până când omul atinge harta, o reîncadrăm la fiecare redimensionare.
  let touched = false
  for (const ev of ['pointerdown', 'wheel', 'keydown']) el.addEventListener(ev, () => (touched = true), { passive: true })
  const ro = new ResizeObserver(() => {
    map.invalidateSize({ animate: false })
    if (!touched) fit()
  })
  ro.observe(el)
  map.on('unload', () => ro.disconnect())
  L.control.zoom({ position: 'bottomleft', zoomInTitle: 'Mărește', zoomOutTitle: 'Micșorează' }).addTo(map)
  // licența ODbL cere mențiunea sursei pe hartă
  L.control.attribution({ position: 'bottomright', prefix: false }).addAttribution('© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a>').addTo(map)
  // 2^zoom = pixeli pe unitate de hartă; peste 0.45 etichetele au loc pentru detalii
  const near = () => el.classList.toggle('near', 2 ** map.getZoom() >= 0.45)
  map.on('zoomend', near)
  near()
  return map
}

// --- Hexagoanele și punctele: o ilustrare a densității simulate, nu persoane reale. ---
export interface DotArea {
  id: string
  /** Punctul (x, y) e în zonă? */
  has: (x: number, y: number) => boolean
}
interface Dot {
  area: number
  x: number
  y: number
  /** Punctele prin care mai are de trecut; ultimul e ținta. */
  path: Pt[]
  /** Merge spre altă zonă (repede, pe alei) sau se plimbă prin zona lui (încet). */
  travel: boolean
  leaving: boolean
}
const TRAVEL = 150 // unități de hartă pe secundă între zone
const WANDER = 10 // în interiorul zonei

/** Locurile din zonă în care poate sta un punct: lângă o alee, nu pe peluze sau prin clădiri. */
function standPoints(a: DotArea): Pt[] {
  const all = HEXES.filter(([x, y]) => a.has(x, y))
  const near = all.filter((p) => snap(p).d < 42)
  return near.length ? near : all
}

/** De unde e acum până la țintă, pe alei. Drumurile scurte se fac direct. */
function pathTo(d: { x: number; y: number }, to: Pt): Pt[] {
  return Math.hypot(to[0] - d.x, to[1] - d.y) < 36 ? [to] : [...walk([d.x, d.y], to).points, to]
}

/** Aduce numărul de puncte din fiecare zonă spre ținta ei: mută din zonele cu surplus, altfel aduce de la intrare. */
function stepDots(dots: Dot[], stand: Pt[][], want: number[], entry: Pt, dt: number, instant: boolean) {
  const spot = (a: number): Pt => {
    const [x, y] = stand[a][Math.floor(Math.random() * stand[a].length)] ?? entry
    return [x + (Math.random() - 0.5) * 9, y + (Math.random() - 0.5) * 9]
  }
  const have = stand.map(() => 0)
  for (const d of dots) if (!d.leaving) have[d.area]++
  let unmet = false
  for (let a = 0; a < stand.length; a++) {
    while (have[a] < want[a]) {
      const donor = dots.find((d) => !d.leaving && d.area !== a && have[d.area] > want[d.area])
      const to = spot(a)
      if (donor) {
        have[donor.area]--
        Object.assign(donor, { area: a, travel: true, path: pathTo(donor, to) })
      } else if (instant) dots.push({ area: a, x: to[0], y: to[1], path: [], travel: false, leaving: false })
      else dots.push({ area: a, x: entry[0], y: entry[1], path: pathTo({ x: entry[0], y: entry[1] }, to), travel: true, leaving: false })
      have[a]++
      if (!instant) {
        unmet ||= have[a] < want[a]
        break // câte unul pe cadru: se vede fluxul
      }
    }
  }
  if (!unmet)
    for (let a = 0; a < stand.length; a++) {
      if (have[a] <= want[a]) continue
      const d = dots.find((x) => !x.leaving && x.area === a)!
      Object.assign(d, { leaving: true, travel: true, path: pathTo(d, entry) })
    }
  for (let i = dots.length - 1; i >= 0; i--) {
    const d = dots[i]
    if (instant && d.path.length) {
      ;[d.x, d.y] = d.path[d.path.length - 1]
      d.path = []
    }
    let step = (d.travel ? TRAVEL : WANDER) * dt
    while (d.path.length && step > 0) {
      const [tx, ty] = d.path[0]
      const dist = Math.hypot(tx - d.x, ty - d.y)
      if (dist <= step) {
        ;[d.x, d.y] = [tx, ty]
        d.path.shift()
        step -= dist
      } else {
        d.x += ((tx - d.x) / dist) * step
        d.y += ((ty - d.y) / dist) * step
        step = 0
      }
    }
    if (d.path.length) continue
    if (d.leaving) dots.splice(i, 1)
    else if (!instant) {
      // se plimbă pe loc: caută un punct apropiat din zonă, ca mulțimea să stea în piațetă, nu înșirată pe alei
      let to = spot(d.area)
      for (let k = 0; k < 5 && Math.hypot(to[0] - d.x, to[1] - d.y) > 34; k++) to = spot(d.area)
      Object.assign(d, { travel: false, path: pathTo(d, to) })
    }
  }
}

const GRID = new Path2D(HEXES.map((h) => hexPath(h)).join(''))
const HEX_PATHS = HEXES.map((h) => new Path2D(hexPath(h)))
// un hexagon și cei șase vecini ai lui
const AROUND: Pt[] = [[0, 0], ...Array.from({ length: 6 }, (_, k): Pt => [Math.cos((k * Math.PI) / 3) * HEX_STEP, Math.sin((k * Math.PI) / 3) * HEX_STEP])]
const STATUSES: Status[] = ['liber', 'aglomerat', 'foarte']

/** Pornește desenarea grilei de hexagoane și a punctelor într-un strat propriu (peste teren, sub clădiri).
 *  Un hexagon e gri cât timp nu e nimeni în el; cu puncte în el sau lângă el ia culoarea stării zonei lui.
 *  `status` întoarce starea fiecărei zone, sau null când aglomerația nu trebuie arătată. Întoarce funcția de oprire. */
export function runDots(map: L.Map, box: HTMLElement, areas: DotArea[], entry: Pt, want: () => number[] | null, status: () => Status[] | null, radius = 2.7) {
  const cv = L.DomUtil.create('canvas', 'map-dots', map.getPane('dots'))
  const ctx = cv.getContext('2d')!
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches
  const stand = areas.map(standPoints)
  const hexArea = HEXES.map(([x, y]) => areas.findIndex((a) => a.has(x, y)))
  const level = new Uint8Array(HEXES.length)
  const dots: Dot[] = []
  let last = performance.now()
  let raf = 0
  let zooming = false
  const css = getComputedStyle(box)
  const colors = STATUSES.map((s) => css.getPropertyValue(`--${s}`).trim()) // citite o dată, nu în fiecare cadru
  const frame = (now: number) => {
    if (zooming) {
      last = now
      raf = requestAnimationFrame(frame)
      return
    }
    const dt = Math.min(0.1, (now - last) / 1000)
    last = now
    const w = want()
    if (w) stepDots(dots, stand, w, entry, dt, reduce || dots.length === 0)
    const dpr = window.devicePixelRatio || 1
    const { clientWidth, clientHeight } = box
    if (cv.width !== clientWidth * dpr || cv.height !== clientHeight * dpr) {
      cv.width = clientWidth * dpr
      cv.height = clientHeight * dpr
    }
    cv.style.width = `${clientWidth}px`
    cv.style.height = `${clientHeight}px`
    L.DomUtil.setPosition(cv, map.containerPointToLayerPoint([0, 0])) // stratul se mișcă odată cu harta
    ctx.setTransform(1, 0, 0, 1, 0, 0)
    ctx.clearRect(0, 0, cv.width, cv.height)
    // de aici desenăm direct în unități de hartă
    const o = map.latLngToContainerPoint(ll([0, 0]))
    const scale = (map.latLngToContainerPoint(ll([1000, 0])).x - o.x) / 1000 // Leaflet rotunjește la pixel: măsurăm pe o distanță mare
    ctx.setTransform(dpr * scale, 0, 0, dpr * scale, dpr * o.x, dpr * o.y)
    ctx.fillStyle = 'rgba(163,163,173,.1)'
    ctx.fill(GRID)
    const st = status()
    if (st) {
      level.fill(0)
      for (const d of dots)
        AROUND.forEach(([dx, dy], k) => {
          const i = hexAt(d.x + dx, d.y + dy)
          if (i >= 0 && level[i] < 2) level[i] = k ? Math.max(level[i], 1) : 2
        })
      const shapes = STATUSES.map(() => [new Path2D(), new Path2D()])
      // între zone, pe alei, oamenii în mers sunt „Liber”
      level.forEach((l, i) => l && shapes[STATUSES.indexOf(st[hexArea[i]] ?? 'liber')][l - 1].addPath(HEX_PATHS[i]))
      STATUSES.forEach((s, k) => {
        ctx.fillStyle = colors[k]
        ctx.globalAlpha = 0.3
        ctx.fill(shapes[k][0])
        ctx.globalAlpha = 0.66
        ctx.fill(shapes[k][1])
      })
      ctx.globalAlpha = 1
    }
    ctx.fillStyle = '#0a0a0a'
    ctx.strokeStyle = '#fff'
    ctx.lineWidth = 1.2 / scale
    for (const d of dots) {
      ctx.beginPath()
      ctx.arc(d.x, d.y, radius / scale, 0, Math.PI * 2)
      ctx.fill()
      ctx.stroke()
    }
    raf = requestAnimationFrame(frame)
  }
  raf = requestAnimationFrame(frame)
  // în timpul animației de zoom pozițiile ar sări, așa că ascundem stratul până se termină
  map.on('zoomstart', () => {
    zooming = true
    cv.style.opacity = '0'
  })
  map.on('zoomend', () => {
    zooming = false
    cv.style.opacity = '1'
  })
  return () => cancelAnimationFrame(raf)
}
