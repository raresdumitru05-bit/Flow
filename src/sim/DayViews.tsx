import { useEffect, useMemo, useRef, useState } from 'react'
import type { DayResult, SimConfig, SimRun, Spread } from '../../server/daysim'
import { nearestHelp, walk, type Pt } from '../../shared/paths'
import { STATUS_LABEL, THRESHOLDS, approx, dealGate, fruinOf, nextStatus, redirectSummary } from '../../shared/rules'
import { SENSORS, SOURCE_IDS, type SourceId } from '../../shared/sensors'
import type { Status } from '../../shared/types'
import { venueInfo } from '../../shared/venueInfo'
import { ALERT_HORIZON, linear, nextHourBand } from '../../shared/forecast'
import { ALL_SCENARIOS, AREAS, AREA_M2, CAT_LABEL, DAY, DAYS, METERS_PER_UNIT, PERSONAS, REALISM, VENUES, WAIT, clockOf, dayOf, usableM2, venueWeight, type Venue } from '../../shared/world'
import { QrCard } from '../components/Cards'
import { PhoneFrame, TabBar } from '../components/Phone'
import { SimBadge, StatusChip } from '../components/Status'
import { SimLegend, SimMap, anchorOf } from './SimMap'

/** Cererea de ajutor trimisă din telefonul zilei alese. Ține de HUD, ca operatorul să o vadă în secțiunea lui. */
export interface Sos {
  area: number
  at: string
  help: string
  ack: boolean
}

const nf = new Intl.NumberFormat('ro-RO')
const lei = (v: number) => `${nf.format(v)} lei`
const TREND = { up: '↑ crește', flat: '→ stabil', down: '↓ scade' }

/** Oamenii pe zone pe care îi vede FLOW: estimarea din senzori în zilele care o au, altfel adevărul modelului. */
export const seenAt = (d: DayResult, step: number) => (d.est ? d.est.series[step].map((z) => z[0]) : d.areaSeries[step])
/** Adevărul modelului, pentru harta din Simulare. */
export const truthAt = (d: DayResult, step: number) => d.areaSeries[step]
const densityAt = (d: DayResult, step: number, area: number) => (seenAt(d, step)[area] / AREAS[area].cap) * 100
/** Starea publicată a fiecărei zone la pasul dat: aceeași regulă cu histerezis ca în model, aplicată de la începutul zilei. */
export function statusesAt(d: DayResult, step: number, margin: number, counts = seenAt): Status[] {
  const s: Status[] = AREAS.map(() => 'liber')
  for (let t = 0; t <= step; t++) {
    const c = counts(d, t)
    AREAS.forEach((a, i) => (s[i] = nextStatus(s[i], (c[i] / a.cap) * 100, margin)))
  }
  return s
}
/** Operatorul a oprit Jackpot în ziua `day`, de la pasul `at`; telefonul nu-l mai arată de atunci (doar afișare, ziua nu se recalculează). */
export interface JackpotStop {
  day: number
  at: number
}
/** Jackpot la pasul dat: premii date, rămase, ritmul din ultima jumătate de oră și ora până la care ajung (null = nu se știe). */
const jackpotAt = (d: DayResult, step: number, cap: number) => {
  const given = d.prizeSeries![step]
  const pace = (given - d.prizeSeries![Math.max(0, step - 6)]) / 30
  const left = Math.max(0, cap - given)
  const end = pace > 0 ? step + Math.ceil(left / pace / DAY.stepMin) : Infinity
  return { given, left, pace, until: left > 0 && end < d.areaSeries.length ? clockOf(end) : left > 0 && pace > 0 ? 'închidere' : null }
}
const untilText = (until: string | null) => (until === 'închidere' ? 'până la închidere' : `până pe la ~${until}`)

const ago = (sec: number) => (sec < 120 ? `${sec} s` : `${Math.round(sec / 60)} min`)
const pctOf = (v: number) => `${Math.round(v * 100)}%`
const activeAlerts = (d: DayResult, step: number) => d.alerts.filter((a) => a.step <= step && step <= a.until)
const HOUR = 60 / DAY.stepMin
/** Câte alerte au pornit în ora care se termină la pasul dat. */
export const alertsInHour = (d: DayResult, step: number) => d.alerts.filter((a) => a.step > step - HOUR && a.step <= step).length
const PRIORITY: Record<Status, string> = { foarte: 'Prioritate 1', aglomerat: 'Prioritate 2', liber: 'Prioritate 3 · se liniștește' }

/** Ce ar vedea operatorul în ziua aleasă, la ora aleasă. În simulare, alertele sunt aprobate automat. */
export function DayOps({
  run,
  day,
  step,
  sos,
  onAck,
  jackpotStop,
  setJackpotStop,
}: {
  run: SimRun
  day: number
  step: number
  sos: Sos | null
  onAck: () => void
  jackpotStop: JackpotStop | null
  setJackpotStop: (s: JackpotStop | null) => void
}) {
  const d = run.days[day]
  // banda „Următoarea oră”, calculată o dată pe zi pentru toți pașii (doar în zilele cu FLOW)
  const band = useMemo(
    () =>
      d.flow
        ? nextHourBand(
            d.areaSeries.map((_, t) => seenAt(d, t)),
            d.areaSeries.map((r) => r.reduce((a, b) => a + b, 0)),
            ALL_SCENARIOS.find((s) => s.id === d.scenario.id)!.events,
            run.config.mix,
          )
        : null,
    [d, run.config.mix],
  )
  const prev = Math.max(0, step - 1)
  const status = statusesAt(d, step, run.config.hysteresis)
  const seen = seenAt(d, step)
  const rows = AREAS.map((a, i) => {
    const now = densityAt(d, step, i)
    const slope = now - densityAt(d, prev, i)
    const est = d.est?.series[step][i]
    const sources = est ? SOURCE_IDS.filter((_, b) => est[3] & (1 << b)) : []
    return {
      area: a,
      people: seen[i],
      range: est && `${approx(est[1])}–${approx(est[2])}`,
      sources: sources.length ? `${sources.map((id) => SENSORS[id].label).join(', ')} · acum ${ago(Math.max(...sources.map((id) => SENSORS[id].ageSec)))}` : null,
      density: Math.round(now),
      perM2: seen[i] / (REALISM ? usableM2(a.id) : AREA_M2[a.id]), // cu REALISM, pe suprafața utilă, ca și capacitatea
      status: status[i],
      trend: slope > 1 ? ('up' as const) : slope < -1 ? ('down' as const) : ('flat' as const),
      forecast: Math.round(linear(now, densityAt(d, Math.max(0, step - 2), i), ALERT_HORIZON)), // aceeași prognoză la 15 minute ca alertele din model
    }
  }).sort((a, b) => b.density - a.density)
  // alertele active, cea mai aglomerată zonă prima; cele trecute, grupate pe zonă
  const active = activeAlerts(d, step)
    .map((a) => ({ ...a, density: Math.round(densityAt(d, step, a.areaIndex)) }))
    .sort((a, b) => b.density - a.density)
  const byZone = new Map<string, string[]>()
  for (const a of d.alerts) if (a.step <= step) byZone.set(a.area, [...(byZone.get(a.area) ?? []), a.at])
  const past = [...byZone].sort((a, b) => b[1].length - a[1].length)
  // ofertele sunt decise la începutul pasului; arătăm doar pe cele din zone care sunt „Liber” și la sfârșitul lui
  const deals = d.dealsAt[step].filter((id) => status[VENUES[id].area] === 'liber')

  return (
    <main className="o-app">
      <header className="o-header">
        <div>
          <h1 className="wordmark">Operator · ziua {day + 1}</h1>
          <p className="muted small">
            {d.scenario.title} · {d.scenario.date} · ora {clockOf(step)} · {d.flow ? 'cu FLOW' : 'fără FLOW'}
          </p>
        </div>
        <SimBadge text="DATE SIMULATE" />
      </header>
      {!d.flow && (
        <p className="banner banner-warn">
          În ziua aceasta FLOW este oprit: operatorul nu primește alerte și nu poate trimite recomandări sau oferte. Mai jos
          este ce se întâmplă în stațiune fără el. Alege ziua {dayOf(DAYS[day].scenario, true) + 1} ca să vezi aceeași zi cu FLOW.
        </p>
      )}
      {sos && (
        <section className="banner banner-emergency" role="alert">
          <h2>Cerere de ajutor · simulată</h2>
          <p>
            Un participant din <strong>{AREAS[sos.area].name}</strong> a cerut ajutor la {sos.at}. Cel mai apropiat punct de
            ajutor: {sos.help}. Zona lui e marcată cu roșu pe hartă.
          </p>
          {sos.ack ? (
            <p className="muted small">Cerere preluată. Participantul a fost anunțat.</p>
          ) : (
            <div className="actions">
              <button className="btn btn-danger" onClick={onAck}>
                Am preluat cererea
              </button>
            </div>
          )}
        </section>
      )}
      <div className="o-grid o-grid-day">
        <section className="o-col">
          <div className="card">
            <SimMap counts={seen} statuses={status} venues={d.venues} plain sos={sos?.area} />
            <SimLegend plain />
          </div>
          <div className="card">
            <h2>Până la ora {clockOf(step)}</h2>
            <dl className="stats">
              {/* porțile numără exact, deci totalul e același și în estimare */}
              <Stat label="Oameni în stațiune" value={nf.format(d.areaSeries[step].reduce((a, b) => a + b, 0))} />
              <Stat label="Vânzări încasate" value={lei(d.revenueSeries[step])} />
              <Stat label="Vânzări pierdute la coadă" value={nf.format(d.lostSeries[step])} />
            </dl>
          </div>
          {d.est && <SourcesCard c={run.config} />}
        </section>

        <section className="o-col">
          {band && <NextHour d={d} step={step} rows={band[step]} score={run.forecast?.[DAYS[day].scenario]} />}
          {d.flow && <ExitCard d={d} step={step} c={run.config} />}
          {d.flow && (
            <div className={`card alert alert-${active.length ? 'pending' : 'none'}`}>
              <header className="card-head">
                <h2>Alerte</h2>
                <span className="tag">{active.length ? `${active.length} active acum` : 'Niciuna activă'}</span>
              </header>
              {active.map((a) => (
                <p key={`${a.step}-${a.areaIndex}`} className="alert-row">
                  <span className="tag">{PRIORITY[status[a.areaIndex]]}</span>
                  <strong>
                    {a.area} · {a.density}%
                  </strong>
                  <span className="muted small">
                    {a.etaMin === null ? '' : a.etaMin === 0 ? 'era peste 85% · ' : `prognoza: peste 85% în ~${a.etaMin} min · `}
                    aprobată la {a.at}, activă până la {clockOf(a.until)}
                  </span>
                  <span className="alert-plan">{redirectSummary(a.plan, (id) => AREAS[id].short, run.config.redirectTarget)}</span>
                </p>
              ))}
              {past.length === 0 ? (
                <p className="muted">Nicio alertă până la ora asta.</p>
              ) : (
                <>
                  <h3>Până acum, pe zone</h3>
                  <ul className="log">
                    {past.map(([area, times]) => (
                      <li key={area}>
                        <strong>
                          {area} ×{times.length}
                        </strong>{' '}
                        <span className="muted">{times.join(', ')}</span>
                      </li>
                    ))}
                  </ul>
                </>
              )}
              <p className="muted small">
                În ultima oră: {alertsInHour(d, step)} alerte.
              </p>
              <p className="muted small">
                Starea zonelor o văd toți cei cu FLOW; sugestia de a pleca ajunge doar la câți trebuie, socotind că o urmează{' '}
                {Math.round(run.config.followRate * 100)}% (ipoteză). În simularea pe zile, operatorul aprobă fiecare alertă după{' '}
                {run.config.operatorDelayMin} minute. Aprobarea manuală se vede în demo-ul live, la adresa lui („Demo live” din bara
                de sus).
              </p>
            </div>
          )}

          {d.flow && d.jackpot && (
            <JackpotCard
              d={d}
              step={step}
              cap={run.config.prizesPerDay}
              prizeCost={run.config.prizeCost}
              stands={deals.length}
              stoppedAt={jackpotStop?.day === day && jackpotStop.at <= step ? jackpotStop.at : null}
              onStop={(on) => setJackpotStop(on ? { day, at: step } : null)}
            />
          )}
          {d.flow && !d.jackpot && (
            <div className="card">
              <header className="card-head">
                <h2>FLOW Deals</h2>
                <span className="tag">{deals.length ? `${deals.length} standuri cu ofertă` : 'Nicio ofertă activă'}</span>
              </header>
              <p className="muted small">
                O ofertă pornește doar la un stand dintr-o zonă liberă care are loc de clienți, cu număr limitat de coduri.
                Reducere: {Math.round(run.config.discount * 100)}%.
              </p>
              <ul className="recs">
                {deals.slice(0, 8).map((id) => (
                  <li key={id}>
                    <strong>{VENUES[id].name}</strong> · {AREAS[VENUES[id].area].name}
                  </li>
                ))}
                {deals.length > 8 && <li className="muted">și încă {deals.length - 8}</li>}
              </ul>
            </div>
          )}

          <div className="card">
            <header className="card-head">
              <h2>Zone</h2>
              {d.flow && <span className="tag">{d.est ? 'estimare din senzori' : 'adevărul modelului'}</span>}
            </header>
            <table className="zones">
              <thead>
                <tr>
                  <th>Zonă</th>
                  <th>Stare</th>
                  <th className="num">Oameni</th>
                  <th className="num">Acum</th>
                  <th className="num">Oameni/m²</th>
                  <th>Tendință</th>
                  <th className="num">În 15 min</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.area.id}>
                    <td>
                      {r.area.name}
                      {r.sources && <span className="zone-src">{r.sources}</span>}
                    </td>
                    <td>
                      <StatusChip status={r.status} />
                    </td>
                    <td className="num">
                      {r.range ? `~${approx(r.people)}` : nf.format(r.people)}
                      {r.range && <span className="range">{r.range}</span>}
                    </td>
                    <td className="num">{r.density}%</td>
                    <td className="num">
                      {nf.format(Math.round(r.perM2 * 10) / 10)} · {fruinOf(r.perM2)}
                    </td>
                    <td>{TREND[r.trend]}</td>
                    <td className={`num ${r.forecast >= 85 ? 'num-over' : ''}`}>{r.forecast}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="muted small">
              {d.est && 'Oamenii sunt estimați: „~” este estimarea, dedesubt intervalul în care e adevărul cu 95% probabilitate. '}
              {run.config.hysteresis > 0 &&
                `O zonă devine „Aglomerat” la ${THRESHOLDS.aglomerat}% și revine la „Liber” abia sub ${THRESHOLDS.aglomerat - run.config.hysteresis}%. `}
              Capacitățile și pragurile sunt ipoteze de simulare, nu limite reale. Oameni/m²: pe suprafața reală a zonei
              (OpenStreetMap), cu nivelul Fruin pentru zone de mers, de la A (liber) la F (blocat); doar afișare, FLOW decide tot
              pe procente.
            </p>
          </div>
        </section>
      </div>
    </main>
  )
}

/** Jackpot la Operator (P1-3): câte premii s-au dat, cât mai ajung și oprirea. */
function JackpotCard(props: {
  d: DayResult
  step: number
  cap: number
  prizeCost: number
  stands: number
  stoppedAt: number | null
  onStop: (on: boolean) => void
}) {
  const { d, step, cap, prizeCost, stands, stoppedAt, onStop } = props
  const j = jackpotAt(d, step, cap)
  return (
    <div className="card">
      <header className="card-head">
        <h2>Jackpot</h2>
        <span className="tag">{stoppedAt !== null ? `oprit la ${clockOf(stoppedAt)}` : stands ? `${stands} standuri acum` : 'niciun stand acum'}</span>
      </header>
      <div className="meter" role="img" aria-label={`${nf.format(j.given)} din ${nf.format(cap)} de premii date`}>
        <span style={{ width: `${cap ? Math.min(100, (j.given / cap) * 100) : 0}%` }} />
      </div>
      <p>
        <strong>{nf.format(j.given)}</strong> din {nf.format(cap)} de premii date.{' '}
        {j.left === 0
          ? 'Premiile de azi s-au terminat.'
          : j.pace > 0
            ? `La ritmul de acum (~${nf.format(Math.round(j.pace))} pe minut) ajung ${untilText(j.until)}.`
            : 'Acum nu se dau premii: nicio zonă liberă cu loc la standuri.'}
      </p>
      <div className="actions">
        <button className="btn btn-secondary" onClick={() => onStop(stoppedAt === null)}>
          {stoppedAt === null ? 'Oprește Jackpot' : 'Repornește Jackpot'}
        </button>
      </div>
      <p className="muted small">
        Doar la standuri din zone libere, cu număr limitat de participări pe stand; niciodată în zone „Foarte aglomerat” sau în
        modul urgență. Premiile le plătește sponsorul (~{prizeCost} lei în medie, ipoteză). În simulare, „Oprește” ascunde Jackpot din
        telefon de la ora aleasă; nu refacem calculul zilei.
      </p>
    </div>
  )
}

/** Banda „Următoarea oră”: zonele care, după program, trec de 85% în ora următoare, cu ora și motivul. Doar afișare. */
function NextHour({ d, step, rows, score }: { d: DayResult; step: number; rows: { z: number; h: number }[]; score?: Spread }) {
  const min = DAY.startMin + step * DAY.stepMin
  const events = ALL_SCENARIOS.find((s) => s.id === d.scenario.id)!.events
  const seen = seenAt(d, step)
  const why = (z: number) => {
    const ev = events.filter((e) => VENUES.find((v) => v.name === e.venue)?.area === z && e.start > min - 30 && e.start <= min + 60)
    if (!ev.length) return 'creșterea din ultimele 10 minute'
    return ev
      .map((e) => {
        const at = clockOf((e.start - DAY.startMin) / DAY.stepMin)
        const tickets = e.ticketShare ? ` (bilet pentru ${Math.round(e.ticketShare * 100)}% din public)` : ''
        return `${e.name} ${e.start > min ? 'începe' : 'a început'} la ${at}${tickets}`
      })
      .join('; ')
  }
  const mean = (prefix: string) => score?.rows.find((r) => r.label.startsWith(prefix))?.mean
  const early = mean('Banda, prognoza pe program: treceri')
  const right = mean('Banda, prognoza pe program: zone')
  const H = 12
  return (
    <div className="card">
      <header className="card-head">
        <h2>Următoarea oră</h2>
        <span className="tag">prognoză pe program · SIMULAT</span>
      </header>
      {rows.length === 0 ? (
        <p className="muted">După program, nicio zonă nu trece de 85% în ora următoare.</p>
      ) : (
        <>
          <div className="band-axis" aria-hidden="true">
            <span className="now" />
            {[0, 3, 6, 9, 12].map((h) => (
              <span key={h} className="tick" style={{ left: `${(h / H) * 100}%` }}>
                {clockOf(step + h)}
              </span>
            ))}
            {rows.map((r, i) => (
              <span key={r.z}>
                <span className="dot" style={{ left: `${(r.h / H) * 100}%` }} />
                <span className={`lbl ${i % 2 ? 'lbl-up' : ''}`} style={{ left: `${(r.h / H) * 100}%` }}>
                  {AREAS[r.z].short}
                </span>
              </span>
            ))}
          </div>
          <ol className="band-list">
            {rows.map((r) => (
              <li key={r.z}>
                <span className="band-time">~{clockOf(step + r.h)}</span>
                <span>
                  <strong>{AREAS[r.z].name}</strong> · {Math.round((seen[r.z] / AREAS[r.z].cap) * 100)}% acum
                </span>
                <span className="chip chip-foarte">trece de 85%</span>
                <span className="band-why">{why(r.z)}</span>
              </li>
            ))}
          </ol>
        </>
      )}
      <p className="muted small">
        Ora poate greși cu ~5–10 minute.
        {early !== undefined &&
          right !== undefined &&
          ` Măsurat pe ziua fără FLOW, cu aceiași senzori: ${nf.format(Math.round(early))}% din trecerile peste 85% apar aici cu 30–60 de minute înainte, dar doar ~${nf.format(Math.round(right))}% din zonele arătate trec de fapt.`}{' '}
        E o listă de „atenție”, nu o alertă. Prognoza folosește gusturile din model, deci în realitate ar ieși mai slab.
      </p>
    </div>
  )
}

const PHASES = ['Intrare', 'Circulație', 'Ieșire'] as const
const GATE_NAMES = ['Poarta Acces 1 · nord-vest', 'Poarta Acces 2 · sud-est']
const GATE_IDS = ['gate_nv', 'gate_se'].map((id) => AREAS.findIndex((a) => a.id === id))
/** Faza serii la fiecare pas, din câți oameni sunt în stațiune față de acum 30 de minute (porțile numără exact). */
const phasesOf = (d: DayResult) => {
  const present = d.areaSeries.map((r) => r.reduce((a, b) => a + b, 0))
  return present.map((p, t) => {
    const before = present[Math.max(0, t - 6)]
    const change = before ? (p - before) / before : 1
    return change > 0.02 ? 0 : change < -0.02 ? 2 : 1
  })
}

/** Ieșirea pe cele două porți (P1-1): faza serii, coada de acum, ce urmează. Coada se măsoară; ce urmează vine din program. */
function ExitCard({ d, step, c }: { d: DayResult; step: number; c: SimConfig }) {
  const phases = useMemo(() => phasesOf(d), [d])
  // pentru fiecare fază, ultima perioadă în care a fost, până acum
  const ranges = PHASES.map((_, k) => {
    let end = -1
    for (let t = step; t >= 0; t--)
      if (phases[t] === k) {
        end = t
        break
      }
    if (end < 0) return null
    let start = end
    while (start > 0 && phases[start - 1] === k) start--
    return end === step ? `de la ${clockOf(start)}` : `${clockOf(start)}–${clockOf(end)}`
  })
  const cap = d.exit.capPerMin
  const queue = d.exit.queue[step]
  const min = DAY.startMin + step * DAY.stepMin
  const sc = ALL_SCENARIOS.find((s) => s.id === d.scenario.id)!
  const wave = sc.exitWave && sc.events.find((e) => e.name === sc.exitWave!.event)
  const waveVenue = wave ? VENUES.find((v) => v.name === wave.venue)! : null
  const people = waveVenue ? seenAt(d, step)[waveVenue.area] : 0
  const distTo = (k: number) => {
    const g = AREAS[GATE_IDS[k]]
    return waveVenue ? Math.hypot(waveVenue.x - g.x - g.w / 2, waveVenue.y - g.y - g.h / 2) : 0
  }
  const nearest = distTo(0) <= distTo(1) ? 0 : 1
  const long = Math.min(...queue) / cap > 10 // și la poarta cea mai liberă
  return (
    <div className="card">
      <header className="card-head">
        <h2>Ieșirea</h2>
        <span className="tag">porți · SIMULAT</span>
      </header>
      <div className="phase" role="list" aria-label="Faza serii">
        {PHASES.map((name, k) => (
          <span key={name} role="listitem" className={phases[step] === k ? 'on' : ''} aria-current={phases[step] === k ? 'step' : undefined}>
            {name}
            <small>{ranges[k] ?? '—'}</small>
          </span>
        ))}
      </div>
      <dl className="gates">
        {queue.map((q, k) => (
          <div key={k}>
            <dt>{GATE_NAMES[k]}</dt>
            <dd>{q < 1 ? 'fără coadă' : `~${approx(q)} · ~${Math.max(1, Math.round(q / cap))} min`}</dd>
          </div>
        ))}
      </dl>
      <h3>Urmează</h3>
      <ul className="next">
        {wave && wave.end > min && wave.end <= min + 60 && (
          <li>
            <span className="t">{clockOf((wave.end - DAY.startMin) / DAY.stepMin)}</span>
            <strong>Se termină {wave.name}</strong>
            <span className="why">
              În {AREAS[waveVenue!.area].name} sunt ~{approx(people)} de oameni. Dacă {Math.round(c.exitShare * 100)}% pleacă
              (ipoteză), ~{approx(people * c.exitShare)} ies în 30 de minute, cei mai mulți pe Poarta Acces {nearest + 1}. FLOW le
              arată celor cu aplicația poarta mai rapidă.
            </span>
          </li>
        )}
        <li>
          <span className="t">{clockOf(d.areaSeries.length)}</span>
          <strong>Închiderea</strong>
          <span className="why">Ies deodată toți cei rămași.</span>
        </li>
      </ul>
      <p className="muted small">
        Faza vine din câți oameni sunt în stațiune față de acum 30 de minute: peste +2% e intrare, sub −2% e ieșire. Coada de la
        porți se măsoară exact (camere la porți); capacitatea, ~{Math.round(cap)} de oameni pe minut pe poartă, e o ipoteză. „Mai
        stai 20–30 de minute” pornește doar dacă și la poarta cea mai liberă s-ar aștepta peste 10 minute.{' '}
        {long ? 'Acum se aplică celor care pleacă.' : 'Acum nu e nevoie.'}
      </p>
    </div>
  )
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt>{label}</dt>
      <dd>{value}</dd>
    </div>
  )
}

/** Pentru juriu: de unde ar ști FLOW câți oameni sunt în fiecare zonă. Cifrele vin din SENSORS și din configurația rulării. */
function SourcesCard({ c }: { c: SimConfig }) {
  const k = c.sensorNoise
  const { camere, wifi, aplicatie } = SENSORS
  const q = Math.min(aplicatie.share, c.adoption)
  const pm = (v: number) => (v === 0 ? 'exactă' : `±${pctOf(v)}`)
  const appAt = (n: number) => pctOf(k * Math.sqrt((1 - q) / (q * n)))
  const names = (ids: string[]) => ids.map((id) => AREAS.find((a) => a.id === id)!.name).join(', ')
  const rows: { source: SourceId; name: string; what: string; precision: string; off?: boolean }[] = [
    { source: 'porti', name: 'Porți de acces', what: 'Intrări și ieșiri la cele două porți; diferența lor este totalul din stațiune.', precision: 'exactă' },
    {
      source: 'camere',
      name: 'Camere',
      what: `Oameni numărați chiar în cameră; din ea pleacă doar numărul. ${names(camere.zones)}.`,
      precision: pm(camere.noise * k),
    },
    {
      source: 'wifi',
      name: 'Wi-Fi',
      what: `Telefoane detectate în zonă, ~${Math.round(wifi.factor * 10)} din 10 oameni. Factorul se reglează din totalul de la porți.`,
      precision: k ? `±${pctOf(wifi.noise * k)}, plus ±${pctOf(wifi.zoneNoise * k)} fix pe zonă` : 'exactă',
    },
    {
      source: 'aplicatie',
      name: 'Aplicația FLOW',
      what:
        `Zona celor care au acceptat (${pctOf(q)} din public). Dă proporția pe zone, nu totalul. E sursa cea mai precisă, dar doar ` +
        'dacă eșantionul seamănă cu restul publicului; în realitate cei cu aplicația sunt chiar cei pe care FLOW îi mută.',
      precision: q === 0 ? 'oprită: nimeni nu are aplicația' : k ? `~${appAt(5000)} la 5.000 de oameni, ~${appAt(150)} la 150` : 'exactă',
      off: q === 0,
    },
    {
      source: 'case',
      name: 'Case cashless',
      what: 'Plățile cu brățara, în zonele cu standuri. Nu le folosim când standurile sunt pline: atunci nu mai cresc cu oamenii.',
      precision: pm(SENSORS.case.sigma),
    },
    {
      source: 'rfid',
      name: 'Porți RFID',
      what: SENSORS.rfid.zones.length
        ? `Intrări și ieșiri în ${names(SENSORS.rfid.zones)}.`
        : 'Intrări și ieșiri într-o zonă mare (Arena, Central Stage). Opționale, oprite acum.',
      precision: 'exactă',
      off: !SENSORS.rfid.zones.length,
    },
  ]
  return (
    <section className="card">
      <header className="card-head">
        <h2>Surse de date</h2>
        <SimBadge />
      </header>
      <p>
        FLOW nu vede oamenii direct. Totalul din stațiune vine exact de la porți; câți sunt în fiecare zonă se estimează din
        celelalte surse, combinate.
      </p>
      <table className="zones sources">
        <thead>
          <tr>
            <th>Sursă</th>
            <th>Ce măsoară</th>
            <th>Precizie</th>
            <th className="num">Întârziere</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.source} className={r.off ? 'off' : undefined}>
              <td>{r.name}</td>
              <td>{r.what}</td>
              <td>{r.precision}</td>
              <td className="num">{ago(SENSORS[r.source].ageSec)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="muted small">
        Cum se combină: fiecare sursă cântărește după cât de precisă e, estimarea se netezește de la un pas la altul, iar suma
        pe zone este adusă la totalul de la porți. Toate preciziile și întârzierile sunt ipoteze de prototip, nu măsurători pe
        echipamente reale{k !== 1 ? `; zgomotul senzorilor este ×${nf.format(k)} față de ele` : ''}.
      </p>
    </section>
  )
}

type UserTab = 'map' | 'deals' | 'program'
const hhmm = (min: number) => `${String(Math.floor(min / 60) % 24).padStart(2, '0')}:${String(min % 60).padStart(2, '0')}`

/** Aplicația de telefon a unui utilizator FLOW în ziua și la ora alese, pentru personalitatea și zona alese în stânga. */
export function DayUser(props: {
  run: SimRun
  day: number
  step: number
  setDay: (d: number) => void
  sos: Sos | null
  setSos: (s: Sos | null) => void
  jackpotStop: JackpotStop | null
}) {
  const { run, day, step, setDay, sos, setSos, jackpotStop } = props
  const [asking, setAsking] = useState(false)
  const content = useRef<HTMLDivElement>(null)
  const [who, setWho] = useState(0)
  const [where, setWhere] = useState(() => AREAS.findIndex((a) => a.id === 'center'))
  const [tab, setTab] = useState<UserTab>('map')
  const [target, setTarget] = useState<number | null>(null)
  const [claimed, setClaimed] = useState<number | null>(null)
  // P2, punctul de întâlnire: zona prietenului (aleasă aici, demonstrativ), a câta propunere arătăm (null = niciuna) și invitația
  const [friend, setFriend] = useState(() => AREAS.findIndex((a) => a.id === 'arena'))
  const [meet, setMeet] = useState<number | null>(null)
  const [invited, setInvited] = useState(false)
  const d = run.days[day]
  const sc = ALL_SCENARIOS[DAYS[day].scenario]
  const min = DAY.startMin + step * DAY.stepMin
  const status = statusesAt(d, step, run.config.hysteresis)
  const here = AREAS[where]
  const alertHere = activeAlerts(d, step).some((a) => a.areaIndex === where)
  const persona = PERSONAS[who]
  const density = (area: number) => Math.round(densityAt(d, step, area))

  // drumurile pornesc de pe aleea din zona în care e omul și merg pe rețeaua de alei
  const from = anchorOf(where)
  const minutes = (len: number) => Math.max(1, Math.ceil((len * METERS_PER_UNIT) / 75)) // ~75 m pe minut
  const routeTo = (to: Pt) => {
    const r = walk(from, to)
    const last = r.points[r.points.length - 1]
    return { points: [...r.points, to], min: minutes(r.length + Math.hypot(to[0] - last[0], to[1] - last[1])) }
  }
  const walkTo = (v: Venue) => routeTo([v.x, v.y]).min
  const help = nearestHelp(from)
  const picked = target == null ? null : VENUES[target]
  // P2: zonele care, după prognoza pe program, trec de 60% („Aglomerat”) în ora următoare; calculat o dată pe zi
  const fills = useMemo(
    () =>
      d.flow
        ? nextHourBand(
            d.areaSeries.map((_, t) => seenAt(d, t)),
            d.areaSeries.map((r) => r.reduce((a, b) => a + b, 0)),
            ALL_SCENARIOS.find((s) => s.id === d.scenario.id)!.events,
            run.config.mix,
            THRESHOLDS.aglomerat,
          )
        : null,
    [d, run.config.mix],
  )
  const MEET_STEPS = 6 // întâlnirea e valabilă 30 de minute
  const fillsSoon = new Set((fills?.[step] ?? []).filter((r) => r.h <= MEET_STEPS).map((r) => r.z))
  // locuri posibile: zone libere, fără porți; primul e cel la care ajunge cel mai repede cel care are mai mult de mers
  const open =
    meet === null
      ? []
      : AREAS.map((a, z) => ({ z, me: minutes(walk(from, anchorOf(z)).length), fr: minutes(walk(anchorOf(friend), anchorOf(z)).length) })).filter(
          ({ z }) => status[z] === 'liber' && !AREAS[z].id.startsWith('gate'),
        )
  const spots = open.filter(({ z }) => !fillsSoon.has(z)).sort((a, b) => Math.max(a.me, a.fr) - Math.max(b.me, b.fr) || a.me + a.fr - (b.me + b.fr))
  const meetSpot = meet !== null && spots.length ? spots[meet % spots.length] : null
  // zona liberă cea mai apropiată de mine, dacă am sărit-o pentru că se aglomerează: spunem de ce
  const closest = [...open].sort((a, b) => a.me - b.me)[0]
  const skipped = meetSpot && closest && fillsSoon.has(closest.z) ? closest : null
  const skippedWhy = (z: number) => {
    const e = sc.events.find((x) => VENUES.find((v) => v.name === x.venue)?.area === z && x.start > min && x.start <= min + 60)
    return e ? `acolo începe ${e.name} la ${hhmm(e.start)} și se aglomerează` : 'după prognoză, se aglomerează în următoarea jumătate de oră'
  }
  const route = sos ? help.points : picked ? routeTo([picked.x, picked.y]).points : meetSpot ? routeTo(anchorOf(meetSpot.z)).points : null
  const rank = (ids: number[], n = 3) =>
    ids
      .map((id) => {
        const v = VENUES[id]
        const w = venueWeight(persona, v, sc.events, min)
        return { v, score: w > 0 ? Math.log(w) - Math.hypot(v.x - from[0], v.y - from[1]) / 600 : -Infinity }
      })
      .filter((x) => Number.isFinite(x.score))
      .sort((a, b) => b.score - a.score)
      .slice(0, n)
      .map((x) => x.v)

  // Aceleași reguli ca în model: alternative doar din zone libere, oferte doar dacă zona mea nu e foarte aglomerată.
  const crowded = status[where] !== 'liber' || alertHere
  const freeIds = VENUES.filter((v) => status[v.area] === 'liber' && (!crowded || v.area !== where)).map((v) => v.id)
  const places = d.flow ? rank(freeIds) : []
  const dealOk = (standStatus: Status) => dealGate({ offer: 'active', standStatus, myZoneStatus: status[where], emergency: false }).ok
  const seesDeals = d.flow && dealOk('liber')
  const deals = seesDeals ? rank(d.dealsAt[step].filter((id) => dealOk(status[VENUES[id].area])), 5) : []
  // P1-2: minutele de coadă estimate la standurile de mâncare și cafenele (doar zilele cu FLOW; doar afișare)
  const waitOf = (id: number) => {
    const j = d.waits ? d.waits.venues.indexOf(id) : -1
    return j >= 0 ? d.waits!.series[step][j] : null
  }
  const waitText = (m: number) => (m > WAIT.maxMin ? `peste ${WAIT.maxMin} min` : `~${m} min`)
  const food = d.waits
    ? VENUES.filter((v) => v.cat === 'food' && status[v.area] !== 'foarte').map((v) => ({ v, walk: walkTo(v), wait: waitOf(v.id)! }))
    : []
  const fastest = [...food].sort((a, b) => a.walk + a.wait - (b.walk + b.wait)).slice(0, 3)
  const nearestFood = [...food].sort((a, b) => a.walk - b.walk || a.wait - b.wait)[0]
  // cel mai apropiat stand, doar dacă pierzi cel puțin 3 minute față de cel mai rapid
  const slowNearest =
    nearestFood && fastest.length && !fastest.includes(nearestFood) && nearestFood.walk + nearestFood.wait >= fastest[0].walk + fastest[0].wait + 3
      ? nearestFood
      : null
  const jackpotOff = jackpotStop?.day === day && jackpotStop.at <= step ? jackpotStop.at : null
  const jp = d.jackpot ? jackpotAt(d, step, run.config.prizesPerDay) : null
  const needsTicket = (v: Venue) => sc.events.some((e) => e.venue === v.name && e.ticketShare && min >= e.start - 30 && min < e.end)
  const program = sc.events.filter((e) => !e.name.includes('ipoteză')).sort((a, b) => a.start - b.start)

  // harta, fișa locului și mesajele de urgență sunt sus: când apar, ecranul urcă la ele
  useEffect(() => {
    content.current?.scrollTo({ top: 0 })
  }, [target, asking, sos, tab])

  const goTo = (area: number) => {
    setWhere(area)
    setTarget(null)
    if (sos) setSos({ ...sos, area, help: nearestHelp(anchorOf(area)).name }) // operatorul vede mereu zona curentă
  }
  const sendSos = () => {
    setSos({ area: where, at: clockOf(step), help: help.name, ack: false })
    setAsking(false)
    setTarget(null)
    setTab('map')
  }
  const showOnMap = (id: number) => {
    setTarget(id)
    setTab('map')
  }
  const withFlow = (
    <button className="btn btn-primary" onClick={() => setDay(dayOf(DAYS[day].scenario, true))}>
      Vezi aceeași seară cu FLOW
    </button>
  )

  return (
    <main className="user-day">
      <section className="card user-controls">
        <h2>Cine ține telefonul</h2>
        <p className="muted small">
          Alege personalitatea și zona în care se află. Ziua și ora vin din ceasul de sus; ecranul telefonului se schimbă odată
          cu ele.
        </p>
        <span className="eyebrow">Personalitate</span>
        <div className="pick">
          {PERSONAS.map((p, i) => (
            <button key={p.id} className={who === i ? 'active' : ''} aria-pressed={who === i} title={p.about} onClick={() => setWho(i)}>
              {p.name}
            </button>
          ))}
        </div>
        <p className="muted small">{persona.about}</p>
        <label className="pick-area">
          <span className="eyebrow">Unde se află</span>
          <select value={where} onChange={(e) => goTo(Number(e.target.value))}>
            {AREAS.map((a, i) => (
              <option key={a.id} value={i}>
                {a.name} · {STATUS_LABEL[status[i]]}
              </option>
            ))}
          </select>
        </label>
        <p className="muted small">
          Ecranul este refăcut din regulile FLOW pentru omul ales. Nu este înregistrarea unei persoane din simulare.
        </p>
      </section>

      <PhoneFrame clock={clockOf(step)}>
        <div className="app">
          <header className="app-bar">
            <h1 className="wordmark">FLOW</h1>
            <SimBadge />
            <button className="btn-sos" onClick={() => setAsking(true)} disabled={!!sos}>
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M9 3h6v6h6v6h-6v6H9v-6H3V9h6z" />
              </svg>
              Urgență
            </button>
          </header>
          <p className="app-where">
            <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
              <path d="M12 2a7 7 0 0 0-7 7c0 5.2 7 13 7 13s7-7.8 7-13a7 7 0 0 0-7-7Zm0 9.5A2.5 2.5 0 1 1 12 6.5a2.5 2.5 0 0 1 0 5Z" />
            </svg>
            <strong>{here.name}</strong>
            {d.flow && <StatusChip status={status[where]} />}
            {d.flow && <span className="muted">{density(where)}%</span>}
          </p>

          <div className="app-content" ref={content}>
            {asking && !sos && (
              <section className="banner banner-emergency" role="alertdialog" aria-label="Cerere de ajutor">
                <h2>Ai nevoie de ajutor?</h2>
                <p>
                  Trimitem operatorului zona în care ești ({here.name}) și îți arătăm drumul spre cel mai apropiat punct de
                  ajutor. Pentru o urgență gravă sună la 112.
                </p>
                <div className="actions">
                  <button className="btn btn-danger" onClick={sendSos}>
                    Trimite cererea
                  </button>
                  <button className="btn btn-secondary" onClick={() => setAsking(false)}>
                    Renunță
                  </button>
                </div>
              </section>
            )}
            {sos && (
              <section className="banner banner-emergency" role="alert">
                <h2>Cerere de ajutor trimisă · {sos.at}</h2>
                <p>
                  {sos.ack ? 'Operatorul a preluat cererea și știe că ești în ' : 'Operatorul a primit zona ta: '}
                  <strong>{here.name}</strong>. Mergi la <strong>{help.name}</strong>, la {minutes(help.length)} min pe alei: drumul e
                  pe hartă. Pentru o urgență gravă sună la 112.
                </p>
                <p className="muted small">Demonstrativ: locația este zona simulată, nu poziția reală a telefonului.</p>
                <div className="actions">
                  <button className="btn btn-secondary" onClick={() => setSos(null)}>
                    Anulează cererea
                  </button>
                </div>
              </section>
            )}
            {tab === 'map' && d.flow && crowded && !sos && (
              <p className="org-message">
                <span className="eyebrow">Mesaj de la organizator</span>
                {here.name} se aglomerează ({density(where)}%). Ai locuri libere la câteva minute de mers.
              </p>
            )}
            {/* harta rămâne montată și când e ascunsă, ca zoomul și punctele să nu se reseteze */}
            <div hidden={tab !== 'map'}>
              <SimMap
                counts={seenAt(d, step)}
                statuses={status}
                venues={d.venues}
                me={where}
                route={route}
                blind={!d.flow}
                onVenue={(id) => {
                  setTarget(id)
                  setTab('map')
                }}
              />
            </div>

            {tab === 'map' && picked && !sos && (
              <section className="app-card place" aria-live="polite">
                <span className="eyebrow">{CAT_LABEL[picked.cat]}</span>
                <h2>{picked.name}</h2>
                <p className="rec-meta">
                  {AREAS[picked.area].name} {d.flow && <StatusChip status={status[picked.area]} />} · {walkTo(picked)} min pe alei
                </p>
                {waitOf(picked.id) !== null && (
                  <p className="waitline">
                    <span className="muted">La coadă acum</span>
                    <strong className={waitOf(picked.id)! > 5 ? 'wait-slow' : ''}>{waitText(waitOf(picked.id)!)}</strong>
                  </p>
                )}
                <p>{venueInfo(picked).about}</p>
                {needsTicket(picked) && <p className="rec-note">Necesită bilet</p>}
                {venueInfo(picked).menu && (
                  <>
                    <span className="eyebrow">Meniu</span>
                    <ul className="menu">
                      {venueInfo(picked).menu!.map(([item, price]) => (
                        <li key={item}>
                          <span>{item}</span>
                          <span>{price} lei</span>
                        </li>
                      ))}
                    </ul>
                  </>
                )}
                <p className="muted small">
                  Descriere{venueInfo(picked).menu ? ' și meniu' : ''} demonstrative, scrise pentru prototip. Drumul de pe hartă merge pe
                  alei.
                  {waitOf(picked.id) !== null && ' Coada e estimată din cât vinde standul față de cât poate servi; SIMULAT.'}
                </p>
                <div className="actions">
                  <button className="btn btn-primary" onClick={() => goTo(picked.area)}>
                    Am ajuns
                  </button>
                  <button className="btn btn-secondary" onClick={() => setTarget(null)}>
                    Închide
                  </button>
                </div>
              </section>
            )}

            {tab === 'map' &&
              (!d.flow ? (
                <section className="app-card">
                  <h2>În seara asta FLOW e oprit</h2>
                  <p className="muted">
                    Vezi harta, standurile și programul, dar nu afli cât de pline sunt zonele decât când ajungi și nu primești
                    alternative sau oferte.
                  </p>
                  {withFlow}
                </section>
              ) : (
                <>
                  <section className="app-card">
                    {meetSpot === null ? (
                      <>
                        <h2>Ne întâlnim?</h2>
                        <p className="muted small">Alegi unde e prietenul tău; FLOW propune un loc liber între voi.</p>
                        <label className="pick-area small">
                          Prietenul e în
                          <select value={friend} onChange={(e) => setFriend(Number(e.target.value))}>
                            {AREAS.map((a, i) => (
                              <option key={a.id} value={i}>
                                {a.name} · {STATUS_LABEL[status[i]]}
                              </option>
                            ))}
                          </select>
                        </label>
                        {meet !== null && (
                          <p className="muted">Acum nu e nicio zonă liberă care să rămână liberă în următoarea jumătate de oră.</p>
                        )}
                        <div className="actions">
                          <button
                            className="btn btn-primary"
                            onClick={() => {
                              setMeet(0)
                              setInvited(false)
                              setTarget(null)
                            }}
                          >
                            Propune un loc
                          </button>
                        </div>
                      </>
                    ) : (
                      <>
                        <span className="eyebrow">Loc de întâlnire · până la {clockOf(step + MEET_STEPS)}</span>
                        <p className="meet-big">{AREAS[meetSpot.z].name}</p>
                        <p className="rec-meta">
                          <StatusChip status="liber" /> · {density(meetSpot.z)}% · rămâne liber, după prognoză
                        </p>
                        <dl className="times">
                          <div>
                            <dt>Tu, de la {here.name}</dt>
                            <dd>{meetSpot.me} min</dd>
                          </div>
                          <div>
                            <dt>Prietenul, din {AREAS[friend].name}</dt>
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
                        {skipped && (
                          <p className="muted small">
                            {AREAS[skipped.z].name} e mai aproape de tine ({skipped.me} min), dar {skippedWhy(skipped.z)}.
                          </p>
                        )}
                        <p className="muted small">
                          Prietenul vede doar locul și ora, după ce acceptă. Pozițiile voastre nu se trimit și nu se păstrează;
                          invitația dispare la {clockOf(step + MEET_STEPS)}. Demonstrativ: zona prietenului e aleasă de tine, nu
                          vine de pe telefonul lui.
                        </p>
                      </>
                    )}
                  </section>
                  {fastest.length > 0 && (
                    <section className="app-card">
                      <h2>Cel mai rapid loc pentru mâncare acum</h2>
                      <ul className="rows">
                        {fastest.map(({ v, walk: w, wait }) => (
                          <li key={v.id} className={target === v.id ? 'row selected' : 'row'}>
                            <button className="row-main" aria-pressed={target === v.id} onClick={() => setTarget(target === v.id ? null : v.id)}>
                              <strong>{v.name}</strong>
                              <span className="muted">
                                {CAT_LABEL[v.cat]} · {AREAS[v.area].name}
                              </span>
                            </button>
                            <span className="row-side">
                              ~{w + Math.min(wait, WAIT.maxMin)} min
                              <small>
                                {w} mers · {wait > WAIT.maxMin ? `peste ${WAIT.maxMin}` : wait} coadă
                              </small>
                            </span>
                          </li>
                        ))}
                      </ul>
                      <p className="muted small">
                        {slowNearest && (
                          <>
                            Cel mai aproape e <strong>{slowNearest.v.name}</strong> ({slowNearest.walk} min de mers), dar acolo stai acum{' '}
                            <span className="wait-slow">{waitText(slowNearest.wait)} la coadă</span>.{' '}
                          </>
                        )}
                        Minutele de coadă sunt estimate din plățile la stand; SIMULAT.
                      </p>
                    </section>
                  )}
                  <section className="app-card">
                    <h2>{crowded ? 'Alternative libere pentru tine' : 'În apropiere, pe gustul tău'}</h2>
                    {places.length === 0 && <p className="muted">Momentan nu există un loc liber pe gustul tău.</p>}
                    <ul className="rows">
                      {places.map((v) => (
                        <li key={v.id} className={target === v.id ? 'row selected' : 'row'}>
                          <button className="row-main" aria-pressed={target === v.id} onClick={() => setTarget(target === v.id ? null : v.id)}>
                            <strong>{v.name}</strong>
                            <span className="muted">
                              {CAT_LABEL[v.cat]} · {AREAS[v.area].name} {density(v.area)}%
                            </span>
                            {needsTicket(v) && <span className="rec-note">Necesită bilet</span>}
                          </button>
                          <span className="row-side">{walkTo(v)} min</span>
                        </li>
                      ))}
                    </ul>
                    <p className="muted small">
                      Atinge un loc din listă sau un punct de pe hartă ca să vezi drumul, descrierea și meniul. Aglomerație
                      simulată la ora {clockOf(step)}; punctele care se mișcă nu sunt persoane reale.
                    </p>
                  </section>
                </>
              ))}

            {tab === 'deals' && (
              <section className="app-card">
                <h2>{d.jackpot ? 'Jackpot' : 'Oferte'}</h2>
                {!d.flow ? (
                  <>
                    <p className="muted">Ofertele apar doar când FLOW e pornit.</p>
                    {withFlow}
                  </>
                ) : !seesDeals ? (
                  <p className="banner banner-warn">Ești într-o zonă foarte aglomerată. Aici nu afișăm oferte.</p>
                ) : d.jackpot ? (
                  jackpotOff !== null ? (
                    <p className="muted">Organizatorul a oprit Jackpot la {clockOf(jackpotOff)}.</p>
                  ) : (
                    <>
                      <p className="muted small">
                        Cumperi ceva de la un stand de mai jos și învârți roata: merch, puncte sau acces prioritar, de la sponsor.
                        Plătești prețul întreg.
                      </p>
                      <div className="meter" aria-hidden="true">
                        <span style={{ width: `${run.config.prizesPerDay ? (jp!.left / run.config.prizesPerDay) * 100 : 0}%` }} />
                      </div>
                      <p className="small">
                        {jp!.left === 0 ? (
                          'Premiile de azi s-au terminat.'
                        ) : (
                          <>
                            Mai sunt <strong>~{approx(jp!.left)} de premii</strong> azi.
                            {jp!.pace > 0 && ` La ritmul de acum ajung ${untilText(jp!.until)}.`}
                          </>
                        )}
                      </p>
                      {deals.length === 0 ? (
                        <p className="muted">Niciun stand cu Jackpot acum. Încearcă o oră mai liniștită.</p>
                      ) : (
                        <ul className="rows">
                          {deals.map((v) => (
                            <li key={v.id} className="row deal-row">
                              <span className="jp">JACKPOT</span>
                              <div className="row-main">
                                <strong>{v.name}</strong>
                                <span className="muted">
                                  {AREAS[v.area].name} {density(v.area)}% · {walkTo(v)} min
                                </span>
                              </div>
                              {claimed === v.id ? (
                                <div className="row-actions column">
                                  <QrCard value={`FLOW-JACKPOT:${v.id}`} caption={`JACKPOT-${1000 + v.id}`} size={132} />
                                  <span className="muted small">Cod demonstrativ: îl arăți la casă după ce cumperi și învârți roata.</span>
                                  <button className="btn btn-secondary btn-small" onClick={() => showOnMap(v.id)}>
                                    Arată pe hartă
                                  </button>
                                </div>
                              ) : (
                                <div className="row-actions">
                                  <button className="btn btn-secondary btn-small" onClick={() => showOnMap(v.id)}>
                                    Pe hartă
                                  </button>
                                  <button className="btn btn-primary btn-small" onClick={() => setClaimed(v.id)}>
                                    Joacă
                                  </button>
                                </div>
                              )}
                            </li>
                          ))}
                        </ul>
                      )}
                      <p className="muted small">
                        Jackpot apare doar la standuri din zone libere care mai au loc de clienți și dispare când zona se aglomerează.
                        SIMULAT.
                      </p>
                    </>
                  )
                ) : deals.length === 0 ? (
                  <p className="muted">
                    Nicio ofertă acum. O ofertă pornește doar la un stand dintr-o zonă liberă care mai are loc de clienți, iar la
                    ora de vârf nu e niciunul. Încearcă o oră mai liniștită.
                  </p>
                ) : (
                  <ul className="rows">
                    {deals.map((v) => (
                      <li key={v.id} className="row deal-row">
                        <span className="deal-pct">−{Math.round(run.config.discount * 100)}%</span>
                        <div className="row-main">
                          <strong>{v.name}</strong>
                          <span className="muted">
                            {AREAS[v.area].name} {density(v.area)}% · {walkTo(v)} min
                          </span>
                        </div>
                        {claimed === v.id ? (
                          <div className="row-actions column">
                            <QrCard value={`FLOW-DEMO:${v.id}`} caption={`FLOW-${1000 + v.id}`} size={132} />
                            <span className="muted small">Cod demonstrativ, nelegat de numărul limitat de coduri din model.</span>
                            <button className="btn btn-secondary btn-small" onClick={() => showOnMap(v.id)}>
                              Arată pe hartă
                            </button>
                          </div>
                        ) : (
                          <div className="row-actions">
                            <button className="btn btn-secondary btn-small" onClick={() => showOnMap(v.id)}>
                              Pe hartă
                            </button>
                            <button className="btn btn-primary btn-small" onClick={() => setClaimed(v.id)}>
                              Revendică
                            </button>
                          </div>
                        )}
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            )}

            {tab === 'program' && (
              <section className="app-card">
                <h2>Programul serii</h2>
                <ul className="rows">
                  {program.map((e) => {
                    const v = VENUES.find((x) => x.name === e.venue)!
                    const when = min >= e.end ? 's-a terminat' : min >= e.start ? 'acum' : e.start - min <= 90 ? `în ${e.start - min} min` : `la ${hhmm(e.start)}`
                    return (
                      <li key={e.name} className="row">
                        <button className="row-main" onClick={() => showOnMap(v.id)}>
                          <strong>{e.name}</strong>
                          <span className="muted">
                            {v.name} · {hhmm(e.start)}–{hhmm(e.end)}
                          </span>
                          {d.flow && (
                            <span>
                              <StatusChip status={status[v.area]} /> <span className="muted">{density(v.area)}%</span>
                            </span>
                          )}
                        </button>
                        <span className="row-side">{when}</span>
                      </li>
                    )
                  })}
                </ul>
                <p className="muted small">Program publicat pe nibiru.net. Atinge un eveniment ca să-l vezi pe hartă.</p>
              </section>
            )}
          </div>

          <TabBar
            value={tab}
            onChange={setTab}
            tabs={[
              { id: 'map', label: 'Hartă', icon: 'map' },
              { id: 'deals', label: 'Oferte', icon: 'deals', badge: deals.length > 0 },
              { id: 'program', label: 'Program', icon: 'program' },
            ]}
          />
        </div>
      </PhoneFrame>
    </main>
  )
}
