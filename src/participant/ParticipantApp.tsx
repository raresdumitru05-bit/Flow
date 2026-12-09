import { useState } from 'react'
import { DAY_LABEL, HOTSPOT, MAP, VIBES, ZONES, ZONE_BY_ID } from '../../shared/fixture'
import { snap, walk, type Pt } from '../../shared/paths'
import type { PublicState, RouteView, Vibe, ZoneId } from '../../shared/types'
import { venueInfo } from '../../shared/venueInfo'
import { AREAS, CAT_LABEL, VENUES } from '../../shared/world'
import { call, participantId } from '../api'
import { QrCard, ResultsCard } from '../components/Cards'
import { FestivalMap, MapLegend } from '../components/FestivalMap'
import { TabBar } from '../components/Phone'
import { SimBadge, StatusChip } from '../components/Status'
import { useFlowState } from '../useFlowState'

const pid = participantId()
type RouteMode = 'none' | 'rec' | 'deal'

export function ParticipantApp() {
  const { state, error, refresh } = useFlowState<PublicState>(`/api/state?pid=${encodeURIComponent(pid)}`)
  const [tab, setTab] = useState<'map' | 'deals'>('map')
  const [routeMode, setRouteMode] = useState<RouteMode>('none')
  const [pickingVibe, setPickingVibe] = useState(false)
  const [notice, setNotice] = useState<string | null>(null)
  const [asking, setAsking] = useState(false)
  // standul ales pe hartă sau din listă, și punctul de întâlnire (ca în telefonul din HUD)
  const [picked, setPicked] = useState<number | null>(null)
  const [friend, setFriend] = useState<ZoneId>('arena')
  const [meet, setMeet] = useState<number | null>(null)
  const [invited, setInvited] = useState(false)

  const act = async (path: string, body: object) => {
    try {
      await call(path, { body: { pid, ...body } })
      setNotice(null)
    } catch (e) {
      setNotice((e as Error).message)
    }
    await refresh()
  }

  if (!state)
    return (
      <main className="p-app p-center">
        <p className="muted">{error ? `Nu pot ajunge la FLOW: ${error.message}` : 'Se încarcă…'}</p>
      </main>
    )

  if (!state.me.vibe || pickingVibe)
    return (
      <VibePicker
        current={state.me.vibe}
        onPick={async (vibe) => {
          await act('/api/vibe', { vibe })
          setPickingVibe(false)
        }}
      />
    )

  const vibe = VIBES.find((v) => v.id === state.me.vibe)!
  const myZone = state.zones.find((z) => z.id === state.me.zoneId)!
  const help = state.me.help
  // drumurile pornesc de pe aleea din zona mea și merg pe rețeaua de alei, ~75 m pe minut
  const anchor = (id: ZoneId): Pt => snap([ZONE_BY_ID[id].x, ZONE_BY_ID[id].y]).at
  const from = anchor(myZone.id)
  const minutes = (len: number) => Math.max(1, Math.ceil((len * MAP.metersPerUnit) / 75))
  const pathTo = (to: Pt): RouteView => {
    const r = walk(from, to)
    const last = r.points[r.points.length - 1]
    return { from: myZone.id, to: myZone.id, points: [...r.points, to], walkMin: minutes(r.length + Math.hypot(to[0] - last[0], to[1] - last[1])) }
  }
  const stand = picked == null ? null : VENUES[picked]
  const standRoute = stand ? pathTo([stand.x, stand.y]) : null
  const nearby = [...VENUES].sort((a, b) => Math.hypot(a.x - from[0], a.y - from[1]) - Math.hypot(b.x - from[0], b.y - from[1])).slice(0, 5)
  // punctul de întâlnire: zone „Liber” (fără poartă); prima e cea la care ajunge cel mai repede cel care are mai mult de mers
  const spots =
    meet === null
      ? []
      : state.zones
          .filter((z) => z.status === 'liber' && z.id !== 'gate')
          .map((z) => ({ id: z.id, density: z.density, me: minutes(walk(from, anchor(z.id)).length), fr: minutes(walk(anchor(friend), anchor(z.id)).length) }))
          .sort((a, b) => Math.max(a.me, a.fr) - Math.max(b.me, b.fr) || a.me + a.fr - (b.me + b.fr))
  const meetSpot = meet !== null && spots.length ? spots[meet % spots.length] : null
  const [hh, mm] = state.clock.split(':').map(Number)
  const meetUntil = `${String(Math.floor((hh * 60 + mm + 30) / 60) % 24).padStart(2, '0')}:${String((mm + 30) % 60).padStart(2, '0')}`
  // cât timp ai o cerere de ajutor, harta arată doar drumul spre punctul de ajutor
  const route: RouteView | null = help
    ? help.route
    : standRoute
      ? standRoute
      : meetSpot
        ? pathTo(anchor(meetSpot.id))
        : routeMode === 'rec' ? (state.rec?.route ?? null) : routeMode === 'deal' ? (state.deal?.route ?? null) : null

  return (
    <main className="p-app">
      <header className="p-header">
        <div>
          <h1 className="wordmark">FLOW</h1>
          <p className="muted small">
            {DAY_LABEL} · {state.clock}
          </p>
        </div>
        <div className="p-header-right">
          <SimBadge />
          <button className="btn btn-ghost btn-small" onClick={() => setPickingVibe(true)}>
            Vibe: {vibe.label}
          </button>
          <button className="btn-sos" disabled={!!help} onClick={() => setAsking(true)}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M9 3h6v6h6v6h-6v6H9v-6H3V9h6z" />
            </svg>
            Urgență
          </button>
        </div>
      </header>

      {error && <p className="banner banner-warn">Conexiune întreruptă. Reîncerc…</p>}
      {state.emergency && (
        <section className="banner banner-emergency" role="alert">
          <h2>Mesaj de la organizator</h2>
          <p>{state.emergency}</p>
        </section>
      )}

      {asking && !help && (
        <section className="banner banner-emergency" role="alertdialog" aria-label="Cerere de ajutor">
          <h2>Ai nevoie de ajutor?</h2>
          <p>
            Trimitem operatorului zona în care ești ({ZONE_BY_ID[myZone.id].name}) și îți arătăm drumul spre cel mai apropiat punct
            de ajutor. Pentru o urgență gravă sună la 112.
          </p>
          <div className="actions">
            <button
              className="btn btn-danger"
              onClick={async () => {
                await act('/api/help', { on: true })
                setAsking(false)
                setTab('map')
                window.scrollTo({ top: 0 })
              }}
            >
              Trimite cererea
            </button>
            <button className="btn btn-secondary" onClick={() => setAsking(false)}>
              Renunță
            </button>
          </div>
        </section>
      )}
      {help && (
        <section className="banner banner-emergency" role="alert">
          <h2>Cerere de ajutor trimisă · {help.at}</h2>
          <p>
            {help.ack ? 'Operatorul a preluat cererea și știe că ești în ' : 'Operatorul a primit zona ta: '}
            <strong>{ZONE_BY_ID[myZone.id].name}</strong>. Mergi la <strong>{help.point}</strong>, la {help.route.walkMin} min pe alei:
            drumul e pe hartă. Pentru o urgență gravă sună la 112.
          </p>
          <p className="muted small">Demonstrativ: locația este zona simulată, nu poziția reală a telefonului.</p>
          <div className="actions">
            <button className="btn btn-secondary" onClick={() => act('/api/help', { on: false })}>
              Anulează cererea
            </button>
          </div>
        </section>
      )}

      {tab === 'map' ? (
        <div className="p-body">
          {state.results && <ResultsCard r={state.results} />}
          <FestivalMap
            zones={state.zones}
            me={state.me.zoneId}
            route={route}
            onVenue={(id) => {
              setPicked(id)
              window.scrollTo({ top: 0, behavior: 'smooth' })
            }}
          />
          <MapLegend />
          {stand && !help && (
            <section className="app-card place" aria-live="polite">
              <span className="eyebrow">{CAT_LABEL[stand.cat]}</span>
              <h2>{stand.name}</h2>
              <p className="rec-meta">
                {AREAS[stand.area].name} · {standRoute!.walkMin} min pe alei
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
                Descriere{venueInfo(stand).menu ? ' și meniu' : ''} demonstrative, scrise pentru prototip. Drumul de pe hartă merge pe alei.
              </p>
              <div className="actions">
                <button className="btn btn-secondary" onClick={() => setPicked(null)}>
                  Închide
                </button>
              </div>
            </section>
          )}
          {!state.emergency && (
            <MapCard
              state={state}
              routeShown={routeMode === 'rec'}
              onRoute={() => {
                setRouteMode(routeMode === 'rec' ? 'none' : 'rec')
                window.scrollTo({ top: 0, behavior: 'smooth' }) // harta este sus
              }}
              onArrived={async () => {
                await act('/api/arrived', { target: 'rec' })
                setRouteMode('none')
              }}
            />
          )}
          {!state.rec && (
            <p className="muted small p-here">
              Ești la {ZONE_BY_ID[myZone.id].name} <StatusChip status={myZone.status} />
            </p>
          )}
          {!state.emergency && !help && (
            <>
              <section className="app-card">
                {meetSpot === null ? (
                  <>
                    <h2>Ne întâlnim?</h2>
                    <p className="muted small">Alegi unde e prietenul tău; FLOW propune un loc liber între voi.</p>
                    <label className="pick-area small">
                      Prietenul e în
                      <select value={friend} onChange={(e) => setFriend(e.target.value as ZoneId)}>
                        {ZONES.map((z) => (
                          <option key={z.id} value={z.id}>
                            {z.name}
                          </option>
                        ))}
                      </select>
                    </label>
                    {meet !== null && <p className="muted">Acum nu e nicio zonă liberă.</p>}
                    <div className="actions">
                      <button
                        className="btn btn-primary"
                        onClick={() => {
                          setMeet(0)
                          setInvited(false)
                          setPicked(null)
                          window.scrollTo({ top: 0, behavior: 'smooth' })
                        }}
                      >
                        Propune un loc
                      </button>
                    </div>
                  </>
                ) : (
                  <>
                    <span className="eyebrow">Loc de întâlnire · până la {meetUntil}</span>
                    <p className="meet-big">{ZONE_BY_ID[meetSpot.id].name}</p>
                    <p className="rec-meta">
                      <StatusChip status="liber" /> · {meetSpot.density}% acum
                    </p>
                    <dl className="times">
                      <div>
                        <dt>Tu, de la {ZONE_BY_ID[myZone.id].name}</dt>
                        <dd>{meetSpot.me} min</dd>
                      </div>
                      <div>
                        <dt>Prietenul, din {ZONE_BY_ID[friend].name}</dt>
                        <dd>{meetSpot.fr} min</dd>
                      </div>
                    </dl>
                    {invited && <p className="rec-note">Invitație trimisă (demonstrativ).</p>}
                    <div className="actions">
                      <button className="btn btn-primary" disabled={invited} onClick={() => setInvited(true)}>
                        {invited ? 'Invitație trimisă' : 'Trimite invitația'}
                      </button>
                      <button
                        className="btn btn-secondary"
                        onClick={() => {
                          setMeet(meet! + 1)
                          setInvited(false)
                        }}
                      >
                        Alt loc
                      </button>
                      <button
                        className="btn btn-secondary"
                        onClick={() => {
                          setMeet(null)
                          setInvited(false)
                        }}
                      >
                        Anulează
                      </button>
                    </div>
                    <p className="muted small">
                      Prietenul vede doar locul și ora, după ce acceptă. Pozițiile voastre nu se trimit și nu se păstrează; invitația
                      dispare la {meetUntil}. Demonstrativ: zona prietenului e aleasă de tine, nu vine de pe telefonul lui.
                    </p>
                  </>
                )}
              </section>
              <section className="app-card">
                <h2>Standuri aproape de tine</h2>
                <ul className="rows">
                  {nearby.map((v) => (
                    <li key={v.id} className={picked === v.id ? 'row selected' : 'row'}>
                      <button
                        className="row-main"
                        aria-pressed={picked === v.id}
                        onClick={() => {
                          setPicked(picked === v.id ? null : v.id)
                          window.scrollTo({ top: 0, behavior: 'smooth' })
                        }}
                      >
                        <strong>{v.name}</strong>
                        <span className="muted">
                          {CAT_LABEL[v.cat]} · {AREAS[v.area].name}
                        </span>
                      </button>
                      <span className="row-side">{pathTo([v.x, v.y]).walkMin} min</span>
                    </li>
                  ))}
                </ul>
                <p className="muted small">Atinge un stand din listă sau un punct de pe hartă ca să vezi drumul, descrierea și meniul.</p>
              </section>
            </>
          )}
        </div>
      ) : (
        <div className="p-body">
          <DealsTab
            state={state}
            onClaim={() => act('/api/claim', {})}
            onRoute={() => {
              setRouteMode('deal')
              setTab('map')
              window.scrollTo({ top: 0 })
            }}
            onArrived={async () => {
              await act('/api/arrived', { target: 'deal' })
              setRouteMode('none')
            }}
          />
        </div>
      )}

      {notice && (
        <p className="banner banner-warn" role="status">
          {notice}
        </p>
      )}

      <TabBar
        value={tab}
        onChange={setTab}
        tabs={[
          { id: 'map', label: 'Hartă', icon: 'map' },
          { id: 'deals', label: 'Oferte', icon: 'deals', badge: !!state.deal?.canClaim },
        ]}
      />
    </main>
  )
}

function VibePicker({ current, onPick }: { current: Vibe | null; onPick: (v: Vibe) => void }) {
  return (
    <main className="p-app p-center">
      <h1 className="wordmark wordmark-big">FLOW</h1>
      <p className="lead">Ce vibe cauți în seara asta?</p>
      <div className="vibe-grid">
        {VIBES.map((v) => (
          <button key={v.id} className={`vibe ${current === v.id ? 'vibe-current' : ''}`} onClick={() => onPick(v.id)}>
            <strong>{v.label}</strong>
            <span>{v.hint}</span>
          </button>
        ))}
      </div>
      <p className="muted small">
        Demo: programul este cel publicat pentru {DAY_LABEL}; aglomerația este simulată.
      </p>
    </main>
  )
}

function MapCard(props: { state: PublicState; routeShown: boolean; onRoute: () => void; onArrived: () => void }) {
  const { state } = props
  if (state.rec) {
    const { option, explanation, source, route } = state.rec
    const density = (id: string) => state.zones.find((z) => z.id === id)?.density ?? 0
    return (
      <section className="card rec" aria-live="polite">
        <p className="org-message">
          <span className="eyebrow">Mesaj de la organizator</span>
          {state.message}
        </p>
        <div className="rec-main">
          <span className="eyebrow">Alternativa ta</span>
          <h2>{option.name}</h2>
          <p className="rec-meta">
            {ZONE_BY_ID[option.zoneId].name} · {option.time} · {route.walkMin} min de mers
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
      <section className="card">
        <p className="org-message">
          <span className="eyebrow">Mesaj de la organizator</span>
          {state.message}
        </p>
        <p>Momentan nu există o alternativă liberă pentru vibe-ul tău.</p>
      </section>
    )
  if (state.message && state.me.zoneId !== HOTSPOT)
    return (
      <section className="card">
        <h2>Ai ajuns la {ZONE_BY_ID[state.me.zoneId].name}</h2>
        <p className="muted">Mulțumim că ai ales o zonă mai liberă.</p>
      </section>
    )
  return null
}

function DealsTab(props: { state: PublicState; onClaim: () => void; onRoute: () => void; onArrived: () => void }) {
  const { deal, me } = props.state
  if (!deal)
    return (
      <section className="card">
        <h2>FLOW Deals</h2>
        <p className="muted">Ofertele sunt suspendate. Urmează mesajul organizatorului.</p>
      </section>
    )
  const stand = props.state.zones.find((z) => z.id === deal.zoneId)!
  const atStand = me.zoneId === deal.zoneId
  return (
    <section className="card deal">
      <span className="eyebrow">FLOW Deals · sponsor demo</span>
      <h2>{deal.sponsor}</h2>
      <p className="deal-title">{deal.title}</p>
      <p className="rec-meta">
        {ZONE_BY_ID[deal.zoneId].name} <StatusChip status={stand.status} />
      </p>

      {deal.claim ? (
        <>
          <QrCard value={`FLOW-DEMO:${deal.claim.code}`} caption={deal.claim.code} />
          <p className="muted small center">Cod demonstrativ. Arată-l la stand.</p>
          {deal.claim.scannedAt ? (
            <p className="banner banner-ok">Cod scanat la {deal.claim.scannedAt}. Poftă bună!</p>
          ) : (
            <div className="actions">
              {!atStand && (
                <button className="btn btn-primary" onClick={props.onRoute}>
                  Vezi traseul
                </button>
              )}
              <button className="btn btn-secondary" onClick={props.onArrived}>
                Am ajuns
              </button>
            </div>
          )}
        </>
      ) : deal.canClaim ? (
        <>
          <p className="muted">Oferta este activă cât timp zona standului rămâne liberă.</p>
          <div className="actions">
            <button className="btn btn-primary" onClick={props.onClaim}>
              Revendică oferta
            </button>
          </div>
        </>
      ) : (
        <p className="banner banner-warn">{deal.reason}</p>
      )}
    </section>
  )
}
