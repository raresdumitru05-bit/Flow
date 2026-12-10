import { useState } from 'react'
import { DAY_LABEL, OPTION_BY_ID, PHASE_INFO, SPONSOR, VIBES, ZONE_BY_ID } from '../../shared/fixture'
import { REDIRECT, THRESHOLDS, fruinOf, redirectSummary } from '../../shared/rules'
import type { OpsState, ZoneId } from '../../shared/types'
import { call, opsKey, setOpsKey } from '../api'
import { QrCard, ResultsCard } from '../components/Cards'
import { FestivalMap, MapLegend } from '../components/FestivalMap'
import { SimBadge, StatusChip } from '../components/Status'
import { useFlowState } from '../useFlowState'

const TREND = { up: '↑ crește', flat: '→ stabil', down: '↓ scade' }
const AI_LABEL = { idle: 'AI: în așteptare', pending: 'AI: Claude scrie…', ai: 'AI: Claude', rules: 'Rezervă: reguli' }

/** Densitatea reală a unei zone demo, în oameni pe m², cu nivelul Fruin (doar afișare). */
const perM2 = (id: ZoneId, density: number) => {
  const z = ZONE_BY_ID[id]
  const v = (z.cap * density) / 100 / z.m2
  return `${new Intl.NumberFormat('ro-RO').format(Math.round(v * 10) / 10)} · ${fruinOf(v)}`
}

export function OpsDashboard() {
  const [key, setKey] = useState(opsKey)
  const { state, error, refresh } = useFlowState<OpsState>('/api/ops/state', key)
  const [notice, setNotice] = useState<string | null>(null)
  // participantul din cadrul de telefon supraviețuiește unui refresh al dashboard-ului
  const [demoN, setDemoN] = useState(() => Number(sessionStorage.getItem('flow-demo')) || Date.now())
  sessionStorage.setItem('flow-demo', String(demoN))

  const act = async (action: string, body: object = {}) => {
    try {
      await call(`/api/ops/${action}`, { body, key })
      setNotice(null)
    } catch (e) {
      setNotice((e as Error).message)
    }
    await refresh()
  }

  if (error?.status === 401)
    return (
      <main className="o-gate">
        <h1 className="wordmark">FLOW · operator</h1>
        <p className="muted">Deschide linkul de operator afișat în consola serverului sau introdu cheia.</p>
        <form
          onSubmit={(e) => {
            e.preventDefault()
            const k = new FormData(e.currentTarget).get('key')
            if (typeof k === 'string' && k) {
              setOpsKey(k)
              setKey(k)
            }
          }}
        >
          <label>
            Cheia de operator
            <input name="key" type="password" autoComplete="off" />
          </label>
          <button className="btn btn-primary">Intră</button>
        </form>
      </main>
    )

  if (!state) return <main className="o-gate muted">{error ? `Eroare: ${error.message}` : 'Se încarcă…'}</main>

  const { alert, offer } = state
  const stand = state.zones.find((z) => z.id === SPONSOR.zoneId)!
  return (
    <main className="o-app">
      <header className="o-header">
        <div>
          <h1 className="wordmark">FLOW · operator</h1>
          <p className="muted small">
            {DAY_LABEL} · ora simulată {state.clock} · {PHASE_INFO[state.phase].label}
          </p>
        </div>
        <SimBadge text="DATE SIMULATE" />
        <span className={`ai-badge ai-${state.ai}`} title={state.aiNote ?? undefined}>
          {AI_LABEL[state.ai]}
        </span>
        <div className="o-controls">
          {state.phase === 'idle' ? (
            <button className="btn btn-primary" onClick={() => act('start')}>
              Pornește simularea
            </button>
          ) : (
            <button className="btn btn-primary" onClick={() => act('next')} disabled={state.phase === 'results'}>
              Pasul următor
            </button>
          )}
          <button className="btn btn-ghost" onClick={() => act('reset')}>
            Reset
          </button>
          <button
            className={`btn ${state.emergency ? 'btn-danger' : 'btn-ghost'}`}
            aria-pressed={state.emergency}
            onClick={() => act('emergency', { on: !state.emergency })}
          >
            {state.emergency ? 'Oprește modul urgență' : 'Mod urgență'}
          </button>
        </div>
      </header>

      {notice && (
        <p className="banner banner-warn" role="status">
          {notice}
        </p>
      )}

      {state.help.map((h) => (
        <section key={h.pid} className="banner banner-emergency" role="alert">
          <h2>Cerere de ajutor · simulată</h2>
          <p>
            Un participant din <strong>{ZONE_BY_ID[h.zoneId].name}</strong> a cerut ajutor la {h.at}. Cel mai apropiat punct de
            ajutor: {h.point}. Zona lui e marcată cu roșu pe hartă.
          </p>
          {h.ack ? (
            <p className="muted small">Cerere preluată. Participantul a fost anunțat.</p>
          ) : (
            <div className="actions">
              <button className="btn btn-danger" onClick={() => act('help-ack', { pid: h.pid })}>
                Am preluat cererea
              </button>
            </div>
          )}
        </section>
      ))}

      <div className="o-grid">
        <section className="o-col">
          <div className="card">
            <FestivalMap zones={state.zones} showDensity help={state.help.map((h) => h.zoneId)} />
            <MapLegend />
          </div>
          <div className="card">
            <h2>Zone</h2>
            <table className="zones">
              <thead>
                <tr>
                  <th>Zonă</th>
                  <th>Stare</th>
                  <th className="num">Acum</th>
                  <th className="num">Oameni/m²</th>
                  <th>Tendință</th>
                  <th className="num">În 10 min</th>
                </tr>
              </thead>
              <tbody>
                {state.zones.map((z) => (
                  <tr key={z.id}>
                    <td>{ZONE_BY_ID[z.id].name}</td>
                    <td>
                      <StatusChip status={z.status} />
                    </td>
                    <td className="num">{z.density}%</td>
                    <td className="num">{perM2(z.id, z.density)}</td>
                    <td>{TREND[z.trend]}</td>
                    <td className={`num ${z.forecast10 >= THRESHOLDS.foarte ? 'num-over' : ''}`}>{z.forecast10}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="muted small">
              Praguri demo: sub {THRESHOLDS.aglomerat}% liber, peste {THRESHOLDS.foarte}% foarte aglomerat. Nu sunt
              capacități reale. Oameni/m²: pe suprafața reală a zonei (OpenStreetMap), cu nivelul Fruin de la A (liber) la F
              (blocat); doar afișare.
            </p>
          </div>
        </section>

        <section className="o-col">
          {state.results && <ResultsCard r={state.results} />}

          <div className={`card alert alert-${alert?.decision ?? 'none'}`}>
            <header className="card-head">
              <h2>Alertă</h2>
              {alert && (
                <span className="tag">
                  {{ pending: 'Așteaptă decizia', approved: 'Aprobată', rejected: 'Respinsă' }[alert.decision]}
                </span>
              )}
            </header>
            {!alert ? (
              <p className="muted">Nicio alertă. FLOW avertizează când estimarea unei zone trece de pragul demo.</p>
            ) : (
              <>
                <p className="alert-summary">{alert.summary}</p>
                <p className="muted small">
                  {alert.source === 'ai' ? 'Rezumat scris de AI din cifrele de mai jos' : 'Rezumat pe reguli'}
                </p>
                <dl className="stats">
                  <div>
                    <dt>Acum</dt>
                    <dd>{alert.facts.density}%</dd>
                  </div>
                  <div>
                    <dt>Ritm</dt>
                    <dd>+{alert.facts.slope} pp/min</dd>
                  </div>
                  <div>
                    <dt>În 10 min</dt>
                    <dd>{alert.facts.forecast10}%</dd>
                  </div>
                  <div>
                    <dt>{alert.facts.eventName}</dt>
                    <dd>{alert.facts.eventTime}</dd>
                  </div>
                </dl>
                <p className="alert-plan">
                  <span className="eyebrow">Câți anunțăm</span>
                  {redirectSummary(alert.plan, (id) => ZONE_BY_ID[id].short, REDIRECT.target)}
                  <span className="muted small"> Ipoteză: urmează sugestia {Math.round(REDIRECT.followRate * 100)}% din cei anunțați.</span>
                </p>
                <div className="proposal">
                  <span className="eyebrow">Mesaj public propus</span>
                  <p>{alert.publicMessage}</p>
                  <span className="eyebrow">Alternative pe vibe</span>
                  <ul className="recs">
                    {VIBES.map((v) => {
                      const r = state.recs.find((x) => x.vibe === v.id)
                      const o = r && OPTION_BY_ID[r.optionId]
                      return (
                        <li key={v.id}>
                          <strong>{v.label}:</strong> {o ? `${o.name} · ${ZONE_BY_ID[o.zoneId].name}` : 'fără alternativă liberă'}
                          {r && <span className="muted"> ({r.source === 'ai' ? 'AI' : 'reguli'})</span>}
                        </li>
                      )
                    })}
                  </ul>
                </div>
                {alert.decision !== 'approved' && (
                  <div className="actions">
                    <button className="btn btn-primary" onClick={() => act('approve')}>
                      Aprobă mesajul și traseele
                    </button>
                    {alert.decision === 'pending' && (
                      <button className="btn btn-secondary" onClick={() => act('reject')}>
                        Respinge
                      </button>
                    )}
                  </div>
                )}
              </>
            )}
          </div>

          <div className="card">
            <header className="card-head">
              <h2>Ofertă sponsor · demo</h2>
              <span className="tag">
                {{ off: 'Oprită', active: 'Activă', paused_auto: 'Oprită automat' }[offer.status]}
              </span>
            </header>
            <p>
              <strong>{SPONSOR.name}</strong> · {SPONSOR.title} · {ZONE_BY_ID[SPONSOR.zoneId].name}{' '}
              <StatusChip status={stand.status} />
            </p>
            {offer.pausedReason && <p className="banner banner-warn">{offer.pausedReason} Codurile existente rămân valabile.</p>}
            <div className="actions">
              <button
                className={`btn ${offer.status === 'active' ? 'btn-secondary' : 'btn-primary'}`}
                aria-pressed={offer.status === 'active'}
                onClick={() => act('offer', { on: offer.status !== 'active' })}
              >
                {offer.status === 'active' ? 'Oprește oferta' : 'Pornește oferta'}
              </button>
            </div>
            <h3>
              Coduri: {state.claims.length} revendicate, {state.claims.filter((c) => c.scannedAt).length} scanate
            </h3>
            {state.claims.length > 0 && (
              <table className="zones">
                <thead>
                  <tr>
                    <th>Cod</th>
                    <th>Revendicat</th>
                    <th>Scanat</th>
                  </tr>
                </thead>
                <tbody>
                  {state.claims.map((c) => (
                    <tr key={c.code}>
                      <td className="code">{c.code}</td>
                      <td>{c.claimedAt}</td>
                      <td>{c.scannedAt ?? '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>

          <div className="card">
            <h2>Jurnal</h2>
            <ul className="log">
              {state.log.length === 0 && <li className="muted">Nimic încă.</li>}
              {state.log.slice(0, 8).map((e, i) => (
                <li key={i}>
                  <span className="muted">{e.clock}</span> {e.text}
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className="o-col o-side">
          <div className="card phone-card">
            <header className="card-head">
              <h2>Participant</h2>
              <button className="btn btn-ghost btn-small" onClick={() => setDemoN(Date.now())}>
                Participant nou
              </button>
            </header>
            <div className="phone">
              <iframe key={demoN} src={`/p/harta?pid=demo-${demoN}`} title="Aplicația participantului" />
            </div>
          </div>
          <div className="card">
            <h2>Pentru juriu</h2>
            <QrCard value={state.publicUrl} caption={state.publicUrl} size={148} />
            <p className="muted small center">
              Scanează ca să urmărești simularea pe telefon. {state.participants} participanți conectați.
            </p>
          </div>
        </section>
      </div>
    </main>
  )
}
