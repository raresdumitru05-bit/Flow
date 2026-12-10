import { useEffect, useState } from 'react'
import { HOTSPOT, VIBES, ZONES, ZONE_BY_ID } from '../../shared/fixture'
import { walk } from '../../shared/paths'
import type { PublicState, RouteView, Vibe, ZoneId } from '../../shared/types'
import { venueInfo } from '../../shared/venueInfo'
import { AREAS, CAT_LABEL, VENUES, type Cat } from '../../shared/world'
import { ResultsCard } from '../components/Cards'
import { FestivalMap, MapLegend } from '../components/FestivalMap'
import { StatusChip } from '../components/Status'
import { anchor, minutes, pathTo, type Participant } from './data'
import { DealCard } from './Deals'
import { Sheet } from './Sheet'

/** Ce arată fișa hărții: nimic ales (răsfoire), un stand, oferta sau punctul de întâlnire. */
export type MapSel = null | { stand: number } | 'offer' | 'meet'

const CATS = Object.keys(CAT_LABEL) as Cat[]
// Pe filtre, nume scurte, ca să încapă mai multe pe ecran; numele întreg rămâne în fișă și în listă.
const CAT_SHORT: Record<Cat, string> = { scena: 'Scene', experienta: 'Experiențe', sport: 'Sport', music: 'Muzică', food: 'Mâncare', cafe: 'Cafea și bar', fashion: 'Fashion', partener: 'Parteneri' }

export function MapPage(props: {
  state: PublicState
  p: Participant
  sel: MapSel
  setSel: (s: MapSel) => void
  cat: Cat | null
  setCat: (c: Cat | null) => void
  recRoute: boolean
  setRecRoute: (on: boolean) => void
  pickingVibe: boolean
  setPickingVibe: (on: boolean) => void
}) {
  const { state, p, sel, setSel } = props
  const [friend, setFriend] = useState<ZoneId>('arena')
  const [meet, setMeet] = useState<number | null>(null)
  const [invited, setInvited] = useState(false)
  const [pad, setPad] = useState(0) // câți pixeli din hartă acoperă fișa: traseul se încadrează deasupra ei

  const help = state.me.help
  const myZone = state.zones.find((z) => z.id === state.me.zoneId)!
  const stand = sel && typeof sel === 'object' ? VENUES[sel.stand] : null
  const standRoute = stand ? pathTo(myZone.id, [stand.x, stand.y]) : null
  const from = anchor(myZone.id)
  // cele mai apropiate în linie dreaptă; drumul pe alei se calculează doar pentru ele
  const nearby = VENUES.filter((v) => !props.cat || v.cat === props.cat)
    .sort((a, b) => Math.hypot(a.x - from[0], a.y - from[1]) - Math.hypot(b.x - from[0], b.y - from[1]))
    .slice(0, 6)
    .map((v) => ({ v, r: pathTo(myZone.id, [v.x, v.y]) }))
  // punctul de întâlnire: zone „Liber” (fără poartă); prima e cea la care ajunge cel mai repede cel care are mai mult de mers
  const spots =
    sel !== 'meet' || meet === null
      ? []
      : state.zones
          .filter((z) => z.status === 'liber' && z.id !== 'gate')
          .map((z) => ({ id: z.id, density: z.density, me: minutes(walk(from, anchor(z.id)).length), fr: minutes(walk(anchor(friend), anchor(z.id)).length) }))
          .sort((a, b) => Math.max(a.me, a.fr) - Math.max(b.me, b.fr) || a.me + a.fr - (b.me + b.fr))
  const meetSpot = spots.length ? spots[meet! % spots.length] : null
  const [hh, mm] = state.clock.split(':').map(Number)
  const meetUntil = `${String(Math.floor((hh * 60 + mm + 30) / 60) % 24).padStart(2, '0')}:${String((mm + 30) % 60).padStart(2, '0')}`

  // cât timp ai o cerere de ajutor, harta arată doar drumul spre punctul de ajutor
  let route: RouteView | null = null
  if (help) route = help.route
  else if (standRoute) route = standRoute
  else if (sel === 'offer') route = state.deal?.route ?? null
  else if (meetSpot) route = pathTo(myZone.id, anchor(meetSpot.id))
  else if (props.recRoute) route = state.rec?.route ?? null

  // „Înapoi” închide fișa în loc să plece de pe hartă: alegerea pune o intrare în istoric, iar închiderea o scoate.
  const pick = (s: MapSel) => {
    if (s && !history.state?.sheet) history.pushState({ sheet: 1 }, '')
    if (!s && history.state?.sheet) return history.back() // o închide ascultătorul de mai jos
    setSel(s)
    if (s !== 'meet') setMeet(null)
    if (!s) setInvited(false)
  }
  useEffect(() => {
    const onPop = () => {
      if (history.state?.sheet) return
      setSel(null)
      setMeet(null)
      setInvited(false)
    }
    addEventListener('popstate', onPop)
    return () => removeEventListener('popstate', onPop)
  }, [])
  const needVibe = (!state.me.vibe || props.pickingVibe) && !help && !state.emergency
  const offerOn = !state.emergency && !!state.deal && (state.deal.canClaim || !!state.deal.claim)
  const busy = !!(sel || state.rec || state.results)

  return (
    <div className="map-stage">
      <div className="map-col">
        <FestivalMap
          zones={state.zones}
          me={state.me.zoneId}
          route={route}
          onVenue={(id) => pick({ stand: id })}
          cat={props.cat}
          picked={stand ? stand.id : null}
          offer={offerOn ? state.deal!.zoneId : null}
          onOffer={() => pick('offer')}
          friend={sel === 'meet' && meetSpot ? friend : null}
          pad={pad}
        />
        <div className="fchips" role="group" aria-label="Ce standuri apar pe hartă">
          <button className="fchip" aria-pressed={!props.cat} onClick={() => props.setCat(null)}>
            Toate
          </button>
          {offerOn && (
            <button className="fchip fchip-offer" aria-pressed={sel === 'offer'} onClick={() => pick(sel === 'offer' ? null : 'offer')}>
              Cu ofertă
            </button>
          )}
          {CATS.map((c) => (
            <button key={c} className="fchip" title={CAT_LABEL[c]} aria-pressed={props.cat === c} onClick={() => props.setCat(props.cat === c ? null : c)}>
              {CAT_SHORT[c]}
            </button>
          ))}
        </div>
      </div>

      {!help && (
        <Sheet rest={busy ? 'mid' : 'peek'} restKey={`${JSON.stringify(sel)}|${!!state.rec}|${!!state.results}`} label="Detalii" onSettle={setPad} onClose={sel ? () => pick(null) : undefined}>
            {stand ? (
              <div className="place" aria-live="polite">
                <span className="eyebrow">{CAT_LABEL[stand.cat]}</span>
                <h2>{stand.name}</h2>
                <p className="rec-meta">
                  {AREAS[stand.area].name} <strong className="walk">{standRoute!.walkMin} min pe alei</strong>
                </p>
                <p>{venueInfo(stand).about}</p>
                {venueInfo(stand).menu && (
                  <>
                    <span className="eyebrow">Meniu</span>
                    <ul className="menu">
                      {venueInfo(stand).menu!.map(([item, price]) => (
                        <li key={item}>
                          <span>{item}</span>
                          <span>{price} lei</span>
                        </li>
                      ))}
                    </ul>
                  </>
                )}
                <p className="muted small">
                  {venueInfo(stand).menu ? 'Descriere și meniu demonstrative, scrise' : 'Descriere demonstrativă, scrisă'} pentru prototip. Drumul de pe hartă merge pe alei.
                </p>
              </div>
            ) : sel === 'offer' ? (
              <DealCard state={state} p={p} />
            ) : sel === 'meet' && !state.emergency ? (
              <Meet
                spot={meetSpot}
                asked={meet !== null}
                me={ZONE_BY_ID[myZone.id].name}
                friend={friend}
                setFriend={setFriend}
                until={meetUntil}
                invited={invited}
                onPropose={() => {
                  setMeet(0)
                  setInvited(false)
                }}
                onInvite={() => setInvited(true)}
                onOther={() => {
                  setMeet(meet! + 1)
                  setInvited(false)
                }}
              />
            ) : (
              <>
                {state.results && <ResultsCard r={state.results} />}
                {!state.emergency && (
                  <RecCard
                    state={state}
                    routeShown={props.recRoute}
                    onRoute={() => props.setRecRoute(!props.recRoute)}
                    onArrived={async () => {
                      await p.arrived('rec')
                      props.setRecRoute(false)
                    }}
                  />
                )}
                <p className="here">
                  <span>
                    Ești la <strong>{ZONE_BY_ID[myZone.id].name}</strong> · {state.clock}
                  </span>
                  <StatusChip status={myZone.status} />
                </p>
                {!state.emergency && (
                  <>
                    <div className="actions">
                      <button className="btn btn-ghost" onClick={() => pick('meet')}>
                        Ne întâlnim?
                      </button>
                      <button className="btn btn-ghost" onClick={() => props.setPickingVibe(true)}>
                        Vibe: {VIBES.find((v) => v.id === state.me.vibe)?.label ?? 'alege'}
                      </button>
                    </div>
                    <h2 className="sheet-h">{props.cat ? CAT_LABEL[props.cat] : 'Standuri'} aproape de tine</h2>
                    <ul className="rows">
                      {nearby.map(({ v, r }) => (
                        <li key={v.id} className="row">
                          <button className="row-main" onClick={() => pick({ stand: v.id })}>
                            <strong>{v.name}</strong>
                            <span className="muted">
                              {CAT_LABEL[v.cat]} · {AREAS[v.area].name}
                            </span>
                          </button>
                          <span className="row-side">{r.walkMin} min</span>
                        </li>
                      ))}
                    </ul>
                  </>
                )}
                <MapLegend stands />
              </>
            )}
        </Sheet>
      )}

      {needVibe && (
        <div className="vibe-layer">
          <section className="vibe-sheet" role="dialog" aria-modal="true" aria-labelledby="vibe-h">
            <div className="sheet-body">
              <h2 id="vibe-h" className="sheet-title">
                Ce vibe cauți în seara asta?
              </h2>
              <div className="vibe-grid">
                {VIBES.map((v, i) => (
                  <button
                    key={v.id}
                    autoFocus={i === 0}
                    className={`vibe ${state.me.vibe === v.id ? 'vibe-current' : ''}`}
                    onClick={async () => {
                      await p.setVibe(v.id as Vibe)
                      props.setPickingVibe(false)
                    }}
                  >
                    <strong>{v.label}</strong>
                    <span>{v.hint}</span>
                  </button>
                ))}
              </div>
              <p className="muted small">Alternativele pe care le primești de la organizator țin cont de el. Îl poți schimba oricând.</p>
              {state.me.vibe && (
                <div className="actions">
                  <button className="btn btn-secondary" onClick={() => props.setPickingVibe(false)}>
                    Renunță
                  </button>
                </div>
              )}
            </div>
          </section>
        </div>
      )}
    </div>
  )
}

/** Mesajul aprobat de operator, cu alternativa ta. Apare doar după aprobare: vine din starea publică (publicView). */
function RecCard(props: { state: PublicState; routeShown: boolean; onRoute: () => void; onArrived: () => void }) {
  const { state } = props
  if (state.rec) {
    const { option, explanation, source, route } = state.rec
    const density = (id: string) => state.zones.find((z) => z.id === id)?.density ?? 0
    return (
      <section className="rec" aria-live="polite">
        <p className="org-message">
          <span className="eyebrow">Mesaj de la organizator</span>
          {state.message}
        </p>
        <div className="rec-main">
          <span className="eyebrow">Alternativa ta</span>
          <h2>{option.name}</h2>
          <p className="rec-meta">
            {ZONE_BY_ID[option.zoneId].name} · {option.time} <strong className="walk">{route.walkMin} min de mers</strong>
          </p>
          {option.note && <p className="rec-note">{option.note}</p>}
        </div>
        <div className="actions">
          <button className="btn btn-primary" onClick={props.onRoute}>
            {props.routeShown ? 'Ascunde traseul' : 'Vezi traseul'}
          </button>
          <button className="btn btn-secondary" onClick={props.onArrived}>
            Am ajuns
          </button>
        </div>
        <p className="rec-reason">
          {ZONE_BY_ID[state.me.zoneId].name} {density(state.me.zoneId)}% → {ZONE_BY_ID[option.zoneId].name} {density(option.zoneId)}%
          <small>Aglomerație simulată la ora {state.clock}</small>
        </p>
        <div>
          <p className="rec-why">{explanation}</p>
          <p className="muted small">{source === 'ai' ? 'Explicație generată de AI' : 'Recomandare pe reguli'}</p>
        </div>
      </section>
    )
  }
  if (state.noAlternative)
    return (
      <section className="rec">
        <p className="org-message">
          <span className="eyebrow">Mesaj de la organizator</span>
          {state.message}
        </p>
        <p>Momentan nu există o alternativă liberă pentru vibe-ul tău.</p>
      </section>
    )
  if (state.message && state.me.zoneId !== HOTSPOT)
    return (
      <section className="rec rec-done">
        <h2>Ai ajuns la {ZONE_BY_ID[state.me.zoneId].name}</h2>
        <p className="muted">Mulțumim că ai ales o zonă mai liberă.</p>
      </section>
    )
  return null
}

function Meet(props: {
  spot: { id: ZoneId; density: number; me: number; fr: number } | null
  asked: boolean
  me: string
  friend: ZoneId
  setFriend: (z: ZoneId) => void
  until: string
  invited: boolean
  onPropose: () => void
  onInvite: () => void
  onOther: () => void
}) {
  const { spot } = props
  if (!spot)
    return (
      <div className="meet">
        <h2>Ne întâlnim?</h2>
        <p className="muted small">Alegi unde e prietenul tău; FLOW propune un loc liber între voi.</p>
        <label className="pick-area small">
          Prietenul e în
          <select value={props.friend} onChange={(e) => props.setFriend(e.target.value as ZoneId)}>
            {ZONES.map((z) => (
              <option key={z.id} value={z.id}>
                {z.name}
              </option>
            ))}
          </select>
        </label>
        {props.asked && <p className="muted">Acum nu e nicio zonă liberă.</p>}
        <div className="actions">
          <button className="btn btn-primary" onClick={props.onPropose}>
            Propune un loc
          </button>
        </div>
      </div>
    )
  return (
    <div className="meet" aria-live="polite">
      <span className="eyebrow eyebrow-friend">Loc de întâlnire · până la {props.until}</span>
      <h2>{ZONE_BY_ID[spot.id].name}</h2>
      <p className="rec-meta">
        <StatusChip status="liber" /> · {spot.density}% acum
      </p>
      <dl className="times">
        <div>
          <dt>Tu, de la {props.me}</dt>
          <dd>{spot.me} min</dd>
        </div>
        <div>
          <dt>Prietenul, din {ZONE_BY_ID[props.friend].name}</dt>
          <dd>{spot.fr} min</dd>
        </div>
      </dl>
      {props.invited && <p className="rec-note">Invitație trimisă (demonstrativ).</p>}
      <div className="actions">
        <button className="btn btn-primary" disabled={props.invited} onClick={props.onInvite}>
          {props.invited ? 'Invitație trimisă' : 'Trimite invitația'}
        </button>
        <button className="btn btn-secondary" onClick={props.onOther}>
          Alt loc
        </button>
      </div>
      <p className="muted small">
        Prietenul vede doar locul și ora, după ce acceptă. Pozițiile voastre nu se trimit și nu se păstrează; invitația dispare la {props.until}.
        Demonstrativ: zona prietenului e aleasă de tine, nu vine de pe telefonul lui.
      </p>
    </div>
  )
}
