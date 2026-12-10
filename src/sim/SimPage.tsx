import { useState } from 'react'
import type { Comparison, DayResult, SimConfig, SimRun, Spread } from '../../server/daysim'
import { ALL_SCENARIOS, AREAS, COMMERCE, DAYS, PERSONAS, STEPS, VENUES, dayOf } from '../../shared/world'
import type { SimStatus } from '../Hud'
import { SimBadge } from '../components/Status'
import { alertsInHour, statusesAt, truthAt } from './DayViews'
import { SimLegend, SimMap } from './SimMap'

const nf = new Intl.NumberFormat('ro-RO')
const lei = (v: number) => `${nf.format(v)} lei`
const signedPct = (v: number) => `${v > 0 ? '+' : ''}${nf.format(v)}%`

export function SimPage(props: {
  status: SimStatus | null
  run: SimRun | null
  day: number
  setDay: (d: number) => void
  step: number
  onRun: (c: SimConfig) => void
  notice: string | null
}) {
  const { status, run, day, setDay, notice } = props
  const runId = status?.runId ?? 0
  const start = props.onRun

  return (
    <main className="sim">
      <aside className="sim-side">
        <section className="card">
          <header className="card-head">
            <h2>Zilele simulate</h2>
            {status?.busy && <span className="tag">Se calculează…</span>}
          </header>
          <p className="muted small">
            4 scenarii, fiecare rulat de două ori pe același public: zilele 1–3 fără FLOW, zilele 4–6 cu FLOW, iar seara cu
            headliner (plecarea după concert) în zilele 7 (fără FLOW) și 8 (cu FLOW).
          </p>
          <ol className="days">
            {DAYS.map(({ scenario, flow }, i) => {
              const d = run?.days[i]
              const sc = ALL_SCENARIOS[scenario]
              return (
                <li key={i}>
                  <button className={`day ${day === i ? 'active' : ''}`} aria-pressed={day === i} onClick={() => setDay(i)}>
                    <span className="eyebrow">
                      Ziua {i + 1} · {flow ? 'cu FLOW' : 'fără FLOW'}
                    </span>
                    <strong>{sc.title}</strong>
                    <span className="muted small">{sc.date}</span>
                    {d && (
                      <span className="small">
                        {nf.format(d.areas.reduce((x, a) => x + a.minFoarte, 0))} min foarte aglomerat · {lei(d.kpi.revenue)}
                      </span>
                    )}
                  </button>
                </li>
              )
            })}
          </ol>
        </section>
        {status && <ConfigCard key={runId} initial={run?.config ?? status.defaults} busy={status.busy} onRun={start} />}
        {notice && (
          <p className="banner banner-warn" role="status">
            {notice}
          </p>
        )}
      </aside>

      <section className="sim-main">
        {!run ? (
          <div className="card">
            <h2>Se calculează cele {DAYS.length} zile…</h2>
            <p className="muted">Prima rulare durează câteva secunde: 100.000 de oameni simulați în fiecare zi.</p>
          </div>
        ) : (
          <DayView index={day} run={run} step={props.step} />
        )}
      </section>
    </main>
  )
}

function ConfigCard(props: { initial: SimConfig; busy: boolean; onRun: (c: SimConfig) => void }) {
  const [c, setC] = useState(props.initial)
  const set = (patch: Partial<SimConfig>) => setC({ ...c, ...patch })
  const pct = (v: number) => `${Math.round(v * 100)}%`
  return (
    <section className="card">
      <h2>Configurare</h2>
      <form
        className="config"
        onSubmit={(e) => {
          e.preventDefault()
          props.onRun(c)
        }}
      >
        <label>
          Oameni pe zi
          <input type="number" min={1000} max={150000} step={1000} value={c.people} onChange={(e) => set({ people: Number(e.target.value) })} />
        </label>
        <label>
          Folosesc FLOW: {pct(c.adoption)}
          <input type="range" min={0} max={1} step={0.05} value={c.adoption} onChange={(e) => set({ adoption: Number(e.target.value) })} />
        </label>
        <label>
          Reducerea unei oferte: {pct(c.discount)}
          <input type="range" min={0} max={0.5} step={0.05} value={c.discount} onChange={(e) => set({ discount: Number(e.target.value) })} />
        </label>
        <label>
          Cu ofertă, șansa de a cumpăra crește de {c.dealUplift.toFixed(2)}× (ipoteză)
          <input type="range" min={1} max={2} step={0.05} value={c.dealUplift} onChange={(e) => set({ dealUplift: Number(e.target.value) })} />
        </label>
        <label>
          Operatorul aprobă după {c.operatorDelayMin} min
          <input type="range" min={0} max={30} step={5} value={c.operatorDelayMin} onChange={(e) => set({ operatorDelayMin: Number(e.target.value) })} />
        </label>
        <fieldset>
          <legend>Personalități în public</legend>
          {PERSONAS.map((p, i) => (
            <label key={p.id} title={p.about}>
              {p.name}: {pct(c.mix[i] / c.mix.reduce((a, b) => a + b, 0))}
              <input
                type="range"
                min={0}
                max={0.5}
                step={0.01}
                value={c.mix[i]}
                onChange={(e) => set({ mix: c.mix.map((m, k) => (k === i ? Number(e.target.value) : m)) })}
              />
            </label>
          ))}
        </fieldset>
        <div className="pick-area">
          <span>Deciziile FLOW se iau pe</span>
          <div className="pick" role="group" aria-label="Pe ce decide FLOW">
            {(
              [
                ['senzori', 'Estimarea din senzori'],
                ['adevar', 'Adevărul modelului'],
              ] as const
            ).map(([id, label]) => (
              <button key={id} type="button" className={c.estimator === id ? 'active' : ''} aria-pressed={c.estimator === id} onClick={() => set({ estimator: id })}>
                {label}
              </button>
            ))}
          </div>
        </div>
        {c.estimator === 'senzori' && (
          <label>
            Zgomotul senzorilor: ×{nf.format(c.sensorNoise)} (ipotezele din „Surse de date”)
            <input type="range" min={0} max={2} step={0.25} value={c.sensorNoise} onChange={(e) => set({ sensorNoise: Number(e.target.value) })} />
          </label>
        )}
        <div className="pick-area">
          <span>Cine are o ofertă primește</span>
          <div className="pick" role="group" aria-label="Tipul ofertelor">
            {(
              [
                ['reducere', `reducere de ${pct(c.discount)}`],
                ['jackpot', 'Jackpot: premiu de la sponsor'],
              ] as const
            ).map(([v, label]) => (
              <button key={v} type="button" className={c.offers === v ? 'active' : ''} aria-pressed={c.offers === v} onClick={() => set({ offers: v })}>
                {label}
              </button>
            ))}
          </div>
        </div>
        <div className="pick-area">
          <span>Sugestiile FLOW propun</span>
          <div className="pick" role="group" aria-label="Ce propun sugestiile">
            {(
              [
                [true, 'aceeași categorie, în zonă liberă'],
                [false, 'orice loc din zonă liberă'],
              ] as const
            ).map(([v, label]) => (
              <button key={String(v)} type="button" className={c.sameCategory === v ? 'active' : ''} aria-pressed={c.sameCategory === v} onClick={() => set({ sameCategory: v })}>
                {label}
              </button>
            ))}
          </div>
        </div>
        <div className="pick-area">
          <span>FLOW îi ține pe oameni departe de</span>
          <div className="pick" role="group" aria-label="Ce zone evită FLOW">
            {(
              [
                [false, 'zonele „Foarte aglomerat”'],
                [true, 'și zonele „Aglomerat”'],
              ] as const
            ).map(([v, label]) => (
              <button key={String(v)} type="button" className={c.penalizeBusy === v ? 'active' : ''} aria-pressed={c.penalizeBusy === v} onClick={() => set({ penalizeBusy: v })}>
                {label}
              </button>
            ))}
          </div>
        </div>
        <label>
          Jackpot: {nf.format(c.prizesPerDay)} de premii pe zi, ~{c.prizeCost} lei premiul (ipoteză; plătit de sponsor)
          <input type="range" min={0} max={20000} step={1000} value={c.prizesPerDay} onChange={(e) => set({ prizesPerDay: Number(e.target.value) })} />
        </label>
        <label>
          Jackpot crește șansa de cumpărare cu {pct(c.jackpotUplift - 1)} (ipoteză; reducerea: {pct(c.dealUplift - 1)})
          <input type="range" min={1} max={1.5} step={0.05} value={c.jackpotUplift} onChange={(e) => set({ jackpotUplift: Number(e.target.value) })} />
        </label>
        <div className="pick-area">
          <span>La o alertă, zona trebuie adusă sub</span>
          <div className="pick" role="group" aria-label="Ținta alertelor">
            {(
              [
                [85, '85%: iese din „Foarte aglomerat”'],
                [60, '60%: devine „Liber”'],
              ] as const
            ).map(([v, label]) => (
              <button key={v} type="button" className={c.redirectTarget === v ? 'active' : ''} aria-pressed={c.redirectTarget === v} onClick={() => set({ redirectTarget: v })}>
                {label}
              </button>
            ))}
          </div>
        </div>
        <label>
          Din cei anunțați urmează sugestia {pct(c.followRate)} (ipoteză, S1/S2: 20–35%)
          <input type="range" min={0.2} max={0.35} step={0.05} value={c.followRate} onChange={(e) => set({ followRate: Number(e.target.value) })} />
        </label>
        <label>
          După headliner pleacă acasă {pct(c.exitShare)} din public, în 30 de minute (ipoteză; doar ziua 7–8)
          <input type="range" min={0} max={1} step={0.1} value={c.exitShare} onChange={(e) => set({ exitShare: Number(e.target.value) })} />
        </label>
        <label>
          Culoar de ieșire: {c.exitLaneM} m pe poartă, ~{Math.round(c.exitLaneM * 82)} de oameni pe minut (ipoteză)
          <input type="range" min={1} max={12} step={1} value={c.exitLaneM} onChange={(e) => set({ exitLaneM: Number(e.target.value) })} />
        </label>
        <label>
          Acceptă „mai stai” {pct(c.stayAccept)} (ipoteză: 20–40%)
          <input type="range" min={0.2} max={0.4} step={0.05} value={c.stayAccept} onChange={(e) => set({ stayAccept: Number(e.target.value) })} />
        </label>
        <label>
          Starea revine abia cu {c.hysteresis} puncte sub prag
          <input type="range" min={0} max={20} step={5} value={c.hysteresis} onChange={(e) => set({ hysteresis: Number(e.target.value) })} />
        </label>
        <label>
          Rulări cu hazard diferit: {c.runs}
          <input type="range" min={1} max={10} step={1} value={c.runs} onChange={(e) => set({ runs: Number(e.target.value) })} />
        </label>
        <label>
          Sămânța de hazard
          <input type="number" min={1} max={999999} value={c.seed} onChange={(e) => set({ seed: Number(e.target.value) })} />
        </label>
        <button className="btn btn-primary" disabled={props.busy}>
          {props.busy ? 'Se calculează…' : `Rulează cele ${DAYS.length} zile`}
        </button>
      </form>
    </section>
  )
}

function DayView({ index, run, step }: { index: number; run: SimRun; step: number }) {
  const d = run.days[index]
  const pair = DAYS[index].scenario
  const cmp: Comparison | null = DAYS[index].flow ? run.compare[pair] : null

  return (
    <>
      <header className="card sim-head">
        <div>
          <span className="eyebrow">
            Ziua {index + 1} · {d.scenario.date} · {nf.format(d.people)} oameni
          </span>
          <h2>
            {d.scenario.title} · {d.flow ? 'cu FLOW' : 'fără FLOW'}
          </h2>
          <p className="muted">{d.scenario.about}</p>
        </div>
        <SimBadge text="REZULTATE SIMULATE" />
      </header>

      <div className="card">
        {/* vederea de ansamblu a modelului: adevărul, nu ce estimează FLOW (aceea e în Operator și Utilizator) */}
        <SimMap counts={d.areaSeries[step]} statuses={statusesAt(d, step, run.config.hysteresis, truthAt)} venues={d.venues} />
        <SimLegend />
      </div>

      {cmp && <CompareCard cmp={cmp} base={run.days[dayOf(pair, false)]} flow={d} spread={run.spread[pair]} planned={run.config.runs} />}
      {d.est && run.precision && <PrecisionCard p={run.precision[pair]} planned={run.config.runs} />}
      {d.dosing && run.dosing && <DosingCard d={d} p={run.dosing[pair]} c={run.config} />}
      {run.forecast && <LeadCard p={run.forecast[pair]} planned={run.config.runs} />}
      {run.exit && <ExitReport p={run.exit[pair]} c={run.config} wave={!!d.exit.wave} />}
      {run.offers && <OffersCard p={run.offers[pair]} c={run.config} />}
      <Report d={d} />
      {d.realism && <RealismCard d={d} />}
      {d.byStyle && <StylesCard d={d} />}
      <Assumptions c={run.config} tookMs={run.tookMs} />
    </>
  )
}

/** 10.12: ce a adus realismul din planurile festivalurilor reale (REALISM în shared/world.ts): intrarea, cozile, toaletele, densitatea. */
function RealismCard({ d }: { d: DayResult }) {
  const r = d.realism!
  const one = (v: number) => nf.format(Math.round(v * 10) / 10)
  const rows = r.density.map((x, i) => ({ ...x, name: AREAS[i].name, cap: AREAS[i].cap })).sort((a, b) => b.peakPerM2 - a.peakPerM2)
  return (
    <section className="card">
      <h2>Intrare, cozi, toalete, densitate</h2>
      <p className="muted">
        Parametri din planurile festivalurilor reale (Longitude 2024, Beyond the Pale 2023, Purple Guide, Weidmann). Numărul de benzi și de
        cabine NIBIRU nu îl știm: sunt ipoteze, în shared/world.ts.
      </p>
      <dl className="stats">
        <Kpi
          label="Așteptare la intrare"
          value={`${one(r.entry.avgWaitMin)} min`}
          hint={`medie · cel mult ${nf.format(r.entry.maxWaitMin)} min · ${r.entry.lanesPerGate} benzi pe poartă${r.entry.neverIn ? ` · ${nf.format(r.entry.neverIn)} n-au mai intrat` : ''}`}
        />
        <Kpi label="Coada maximă la intrare" value={nf.format(r.entry.peakQueue)} hint={r.entry.fullMin ? `${r.entry.fullMin} min cu stațiunea la 90%` : 'oameni, la ambele porți'} />
        <Kpi label="Așteptare la standuri" value={`${one(r.venues.avgWaitMin)} min`} hint={`medie, la cei care au stat la coadă · ${nf.format(r.venues.balked)} au renunțat văzând coada`} />
        <Kpi label="Toalete" value={`${one(r.toilets.avgWaitMin)} min`} hint={`așteptare medie · ${nf.format(r.toilets.trips)} vizite · ${nf.format(r.toilets.units)} cabine presupuse`} />
      </dl>
      <h3>Densitatea maximă pe zonă</h3>
      <table className="zones">
        <thead>
          <tr>
            <th>Zonă</th>
            <th className="num">m² utili</th>
            <th className="num">Capacitate</th>
            <th className="num">Vârf (oameni/m²)</th>
            <th className="num">Min. peste 4/m²</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((x) => (
            <tr key={x.id}>
              <td>{x.name}</td>
              <td className="num">{nf.format(x.usableM2)}</td>
              <td className="num">{nf.format(x.cap)}</td>
              <td className="num">{one(x.peakPerM2)}</td>
              <td className="num">{x.minCritic}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  )
}

/** 10.12: stilurile de decizie luate din campus-sim (STYLES în shared/world.ts): cum aleg oamenii, peste ce le place. */
function StylesCard({ d }: { d: DayResult }) {
  const rows = [...d.byStyle!].sort((a, b) => b.people - a.people)
  return (
    <section className="card">
      <h2>Stiluri de decizie</h2>
      <p className="muted">
        Cele 10 profiluri din simularea colegului (campus-sim), puse peste cele 6 personalități: personalitatea spune ce îi place omului,
        stilul spune cum alege (drum, aglomerație, preț, răbdare la coadă, pas).
      </p>
      <table className="zones">
        <thead>
          <tr>
            <th>Stil</th>
            <th className="num">Oameni</th>
            <th className="num">Lei de persoană</th>
            <th className="num">Au renunțat la coadă</th>
            <th className="num">Așteptare medie (min)</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((x) => (
            <tr key={x.id}>
              <td>{x.name}</td>
              <td className="num">{nf.format(x.people)}</td>
              <td className="num">{nf.format(x.avgSpend)}</td>
              <td className="num">{nf.format(x.balked)}</td>
              <td className="num">{nf.format(x.avgWaitMin)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  )
}

function Kpi({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div>
      <dt>{label}</dt>
      <dd>{value}</dd>
      {hint && <span className="muted small">{hint}</span>}
    </div>
  )
}

const pctOf = (a: number, b: number) => (a > 0 ? Math.round(((b - a) / a) * 1000) / 10 : 0)

function CompareCard({ cmp, base, flow, spread, planned }: { cmp: Comparison; base: DayResult; flow: DayResult; spread: Spread; planned: number }) {
  const e = cmp.dealsEffect
  const up = cmp.salesDeltaPct > 0
  return (
    <section className="card">
      <h2>Față de aceeași zi fără FLOW</h2>
      <dl className="stats">
        <Kpi
          label="Vânzări încasate"
          value={`${up ? '+' : ''}${cmp.salesDeltaPct}%`}
          hint={`${lei(base.kpi.revenue)} → ${lei(flow.kpi.revenue)}`}
        />
        <Kpi
          label="Efectul ofertelor"
          value={`${e.revenuePct > 0 ? '+' : ''}${e.revenuePct}%`}
          hint={`${e.revenueDelta > 0 ? '+' : ''}${lei(e.revenueDelta)} față de FLOW fără oferte`}
        />
        <Kpi label="Oferte folosite" value={nf.format(e.redeemed)} hint={`reduceri acordate: ${lei(e.discountCost)}`} />
        <Kpi
          label="Vânzări fără reducere"
          value={signedPct(pctOf(base.kpi.gross, flow.kpi.gross))}
          hint={`${lei(base.kpi.gross)} → ${lei(flow.kpi.gross)}`}
        />
        <Kpi
          label="Tranzacții"
          value={signedPct(pctOf(base.kpi.transactions, flow.kpi.transactions))}
          hint={`${nf.format(base.kpi.transactions)} → ${nf.format(flow.kpi.transactions)}`}
        />
        <Kpi
          label="Timp în zone foarte aglomerate"
          value={signedPct(pctOf(base.kpi.crowdedPersonMin, flow.kpi.crowdedPersonMin))}
          hint="minute-persoană"
        />
      </dl>
      <p className="muted small">
        {flow.kpi.revenue < base.kpi.revenue
          ? `Costul siguranței: ${lei(base.kpi.revenue - flow.kpi.revenue)} pe seară (din care reduceri ${lei(flow.kpi.discountCost)}), pentru ${signedPct(pctOf(base.kpi.crowdedPersonMin, flow.kpi.crowdedPersonMin))} timp petrecut în zone foarte aglomerate.`
          : `Vânzări ${lei(flow.kpi.revenue - base.kpi.revenue)} în plus pe seară, cu ${signedPct(pctOf(base.kpi.crowdedPersonMin, flow.kpi.crowdedPersonMin))} timp petrecut în zone foarte aglomerate.`}
      </p>
      <p className="chain">
        <span>
          Fără FLOW <strong>{lei(cmp.chain.without)}</strong>
        </span>
        <span>
          → cu FLOW, fără oferte <strong>{lei(cmp.chain.flowNoDeals)}</strong> ({cmp.chain.steeringPct > 0 ? '+' : ''}
          {cmp.chain.steeringPct}%)
        </span>
        <span>
          → cu FLOW și oferte <strong>{lei(cmp.chain.flow)}</strong>
        </span>
      </p>
      <p className="muted small">
        Redirecționarea oamenilor schimbă vânzările cu {cmp.chain.steeringPct}%; ofertele adaugă apoi {e.revenuePct}%, după
        scăderea reducerilor. „Efectul ofertelor” este măsurat (aceeași zi cu și fără oferte) și depinde de ipoteza că o ofertă
        crește șansa de a cumpăra.
      </p>
      <h3>
        {spread.runs > 1
          ? `Cât ține rezultatul de hazard: ${spread.runs} rulări cu zaruri diferite`
          : planned > 1
            ? `O singură rulare deocamdată; se calculează încă ${planned - 1}`
            : 'O singură rulare: fără interval'}
      </h3>
      {spread.runs > 1 && (
        <table className="zones">
          <thead>
            <tr>
              <th>Cu FLOW față de fără FLOW</th>
              <th className="num">Medie</th>
              <th className="num">Cel mai mic</th>
              <th className="num">Cel mai mare</th>
            </tr>
          </thead>
          <tbody>
            {spread.rows.map((r) => (
              <tr key={r.label}>
                <td>{r.label}</td>
                <td className="num">
                  <strong>{signedPct(r.mean)}</strong>
                </td>
                <td className="num">{signedPct(r.min)}</td>
                <td className="num">{signedPct(r.max)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      <h3>Minute „Foarte aglomerat” pe zonă</h3>
      <table className="zones">
        <thead>
          <tr>
            <th>Zonă</th>
            <th className="num">Fără FLOW</th>
            <th className="num">Cu FLOW</th>
          </tr>
        </thead>
        <tbody>
          {base.areas
            .map((a, i) => ({ name: a.name, without: a.minFoarte, with: flow.areas[i].minFoarte }))
            .filter((r) => r.without || r.with)
            .map((r) => (
              <tr key={r.name}>
                <td>{r.name}</td>
                <td className="num">{r.without}</td>
                <td className={`num ${r.with > r.without ? 'num-over' : ''}`}>{r.with}</td>
              </tr>
            ))}
        </tbody>
      </table>
      <div className="plusminus">
        <div>
          <h3>Plusuri</h3>
          <CompareList items={cmp.plus} />
        </div>
        <div>
          <h3>Minusuri</h3>
          <CompareList items={cmp.minus} />
        </div>
      </div>
      <div className="plusminus">
        <div>
          <h3>Au câștigat cel mai mult</h3>
          <ul className="recs">
            {cmp.winners.map((w) => (
              <li key={w.name}>
                {w.name}: <strong>+{lei(w.delta)}</strong>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <h3>Au pierdut cel mai mult</h3>
          <ul className="recs">
            {cmp.losers.map((w) => (
              <li key={w.name}>
                {w.name}: <strong>{lei(w.delta)}</strong>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  )
}

/** Cât de bine a știut FLOW câți oameni sunt în fiecare zonă, față de adevărul modelului. Rândurile vin din runAll. */
function PrecisionCard({ p, planned }: { p: Spread; planned: number }) {
  const [mape, coverage, falseAlerts, missed, truthAlerts] = p.rows
  const one = (v: number) => nf.format(v)
  const range = (r: Spread['rows'][number], unit = '') => (p.runs > 1 ? `${one(r.min)}–${one(r.max)}${unit}` : 'o singură rulare')
  return (
    <section className="card">
      <header className="card-head">
        <h2>Precizia estimării</h2>
        <span className="tag">
          {p.runs > 1 ? `media pe ${p.runs} rulări (min–max)` : planned > 1 ? `o rulare; se calculează încă ${planned - 1}` : 'o rulare'}
        </span>
      </header>
      <dl className="stats">
        <Kpi label="Eroare medie pe zonă" value={`${one(mape.mean)}%`} hint={range(mape, '%')} />
        <Kpi label="Adevărul în interval" value={`${one(coverage.mean)}%`} hint={`${range(coverage, '%')} · ținta e 95%`} />
        <Kpi label="Alerte false" value={one(falseAlerts.mean)} hint={range(falseAlerts)} />
        <Kpi label="Alerte ratate" value={one(missed.mean)} hint={`${range(missed)}, din ${one(truthAlerts.mean)} pe adevăr`} />
      </dl>
      <p className="muted small">
        Comparat cu adevărul modelului în aceleași momente. O alertă e „falsă” dacă adevărul nu ar fi dat alertă în aceeași zonă
        la ±10 minute, „ratată” invers. Eroarea se socotește doar când zona are cel puțin 10% din capacitate.{' '}
        {coverage.mean < 95 && 'Intervalul prinde adevărul ceva mai rar decât 95%, deci e puțin prea optimist. '}
        Cea mai mare parte
        din precizie vine din eșantionul aplicației, presupus reprezentativ: dacă nu e, eroarea reală e mai mare decât arată aici.
      </p>
    </section>
  )
}

/** Reduceri sau Jackpot (P1-3): aceeași seară cu FLOW în cele două variante, fiecare față de ziua fără FLOW, media pe rulări. */
function OffersCard({ p, c }: { p: Spread; c: SimConfig }) {
  const row = (label: string) => p.rows.find((r) => r.label === label)!.mean
  const n = (v: number) => nf.format(Math.round(v))
  const rows: [string, string, string][] = [
    ['Vânzări încasate', signedPct(row('Vânzări, FLOW cu reduceri, %')), signedPct(row('Vânzări, FLOW cu Jackpot, %'))],
    ['Vânzări pierdute la coadă', signedPct(row('Vânzări pierdute la coadă, FLOW cu reduceri, %')), signedPct(row('Vânzări pierdute la coadă, FLOW cu Jackpot, %'))],
    [
      'Persoane-minute în zone foarte aglomerate',
      signedPct(row('Persoane-minute foarte aglomerate, FLOW cu reduceri, %')),
      signedPct(row('Persoane-minute foarte aglomerate, FLOW cu Jackpot, %')),
    ],
    ['Oferte folosite pe zi', n(row('Oferte folosite: reduceri')), n(row('Oferte folosite: Jackpot'))],
    ['Cât costă', `${n(row('Costul reducerilor, lei'))} lei, din vânzările standurilor`, `${n(row('Costul premiilor (sponsor), lei'))} lei, de la sponsor`],
  ]
  return (
    <section className="card">
      <header className="card-head">
        <h2>Reduceri sau Jackpot</h2>
        <span className="tag">{p.runs > 1 ? `media pe ${p.runs} rulări · același public` : 'o rulare'}</span>
      </header>
      <table className="zones lead-table">
        <thead>
          <tr>
            <th>Față de ziua fără FLOW</th>
            <th className={`num ${c.offers === 'reducere' ? 'used' : ''}`}>FLOW cu reduceri{c.offers === 'reducere' ? ' (zilele cu FLOW)' : ''}</th>
            <th className={`num ${c.offers === 'jackpot' ? 'used' : ''}`}>FLOW cu Jackpot{c.offers === 'jackpot' ? ' (zilele cu FLOW)' : ''}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map(([label, a, b]) => (
            <tr key={label}>
              <td>{label}</td>
              <td className="num">{a}</td>
              <td className="num">{b}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="muted small">
        Aceleași reguli pentru amândouă: doar standuri din zone libere, cu loc de clienți, coduri limitate pe stand. Cu reduceri,
        clientul plătește cu {Math.round(c.discount * 100)}% mai puțin; cu Jackpot plătește prețul întreg și primește o șansă la un
        premiu. Ipoteze: Jackpot crește șansa de cumpărare cu {Math.round((c.jackpotUplift - 1) * 100)}% (reducerea cu{' '}
        {Math.round((c.dealUplift - 1) * 100)}%), un premiu costă ~{c.prizeCost} lei, {nf.format(c.prizesPerDay)} de premii pe zi.
        Ipoteza care decide: Jackpot atrage oamenii la stand cât o reducere. Măsurat pe 8.12: dacă atrage doar pe jumătate, iese
        cam ca reducerile la vânzări și mai slab la vânzările pierdute; cu 2.000 de premii pe zi, premiile se terminau până la
        17:00 și Jackpot ieșea mai slab (vânzări −1,6%). Creșterea șansei de cumpărare contează doar la fashion: la mâncare și
        cafenele se cumpără oricum în 95% din cazuri.
      </p>
    </section>
  )
}

/** Ieșirea pe cele două porți (P1-1): aceeași seară fără și cu FLOW, media pe rulări. */
function ExitReport({ p, c, wave }: { p: Spread; c: SimConfig; wave: boolean }) {
  const row = (label: string) => p.rows.find((r) => r.label === label)!.mean
  const one = (v: number) => nf.format(v)
  const change = (a: number, b: number) => (a > 0 && b !== a ? ` (${signedPct(Math.round(((b - a) / a) * 1000) / 10)})` : '')
  const pair = (name: string, unit = '') => {
    const keep = unit === 'min' ? (v: number) => v : Math.round // oameni și lei, fără zecimale
    const [a, b] = [keep(row(`${name}, fără FLOW${unit ? `, ${unit}` : ''}`)), keep(row(`${name}, cu FLOW${unit ? `, ${unit}` : ''}`))]
    return [a, b, change(a, b)] as const
  }
  const rows: [string, readonly [number, number, string], string][] = [
    ['Vârful cozii la porți', pair('Vârful cozii'), ' de oameni'],
    ['Așteptarea maximă', pair('Așteptarea maximă', 'min'), ' min'],
    ['Minute-persoană la coadă', pair('Minute-persoană la coadă'), ''],
  ]
  if (wave) rows.push(['Vânzări în ora de după headliner', pair('Vânzări în ora de după headliner', 'lei'), ' lei'])
  return (
    <section className="card">
      <header className="card-head">
        <h2>Ieșirea pe porți</h2>
        <span className="tag">{p.runs > 1 ? `media pe ${p.runs} rulări` : 'o rulare'}</span>
      </header>
      <table className="zones lead-table">
        <thead>
          <tr>
            <th />
            <th className="num">Fără FLOW</th>
            <th className="num">Cu FLOW</th>
          </tr>
        </thead>
        <tbody>
          {rows.map(([label, [a, b, ch], unit]) => (
            <tr key={label}>
              <td>{label}</td>
              <td className="num">
                {one(a)}
                {unit}
              </td>
              <td className="num">
                {one(b)}
                {unit}
                {ch}
              </td>
            </tr>
          ))}
          <tr>
            <td>„Mai stai”: propuse / acceptate</td>
            <td className="num">—</td>
            <td className="num">
              {one(Math.round(row('Au primit „mai stai”')))} / {one(Math.round(row('Au acceptat')))}
            </td>
          </tr>
        </tbody>
      </table>
      <p className="muted small">
        Fiecare om care pleacă merge pe jos (~75 m/min) la poarta cea mai apropiată; cei cu FLOW, la poarta cu drum plus așteptare
        mai mici. Porțile scot câte ~{Math.round(c.exitLaneM * 82)} de oameni pe minut (culoar de {c.exitLaneM} m, debitul maxim
        Fruin: ipoteză). La închidere, la 03:00, ies toți cei rămași. Rezultatul depinde mult de capacitate: măsurat pe 8.12, cu
        8 m nu se face coadă după headliner, cu 2 m se ajunge la 55 de minute fără FLOW și 14 cu FLOW. Încotro merg oamenii după
        poartă (parcare, autobuz) nu e modelat.
        {wave && ' Vânzările de după headliner cresc din ofertele FLOW obișnuite; „mai stai” pornește doar dacă și la poarta cea mai liberă s-ar aștepta peste 10 minute.'}
      </p>
    </section>
  )
}

/** Cu cât timp înainte avertizează fiecare regulă de alertă și cât greșește prognoza; măsurat pe ziua fără FLOW (P0-3). */
function LeadCard({ p, planned }: { p: Spread; planned: number }) {
  const row = (label: string) => p.rows.find((r) => r.label === label)!.mean
  const one = (v: number) => nf.format(v)
  const crossings = row('Treceri peste 85%, pe adevăr')
  // regulile comparate vin din etichetele rândurilor (FORECAST_RULES din server), ca browserul să nu încarce simularea
  const LEAD = ': avans mediu, min'
  const rules = p.rows.filter((r) => r.label.endsWith(LEAD)).map((r) => r.label.slice(0, -LEAD.length))
  const methods = [
    { name: 'Liniară', key: 'liniară', used: false },
    { name: 'Pe program (banda)', key: 'pe program', used: true },
  ]
  return (
    <section className="card">
      <header className="card-head">
        <h2>Avansul alertelor</h2>
        <span className="tag">
          {p.runs > 1 ? `media pe ${p.runs} rulări · ziua fără FLOW` : planned > 1 ? `o rulare; se calculează încă ${planned - 1}` : 'o rulare'}
        </span>
      </header>
      <table className="zones lead-table">
        <thead>
          <tr>
            <th>Regula de alertă</th>
            <th className="num">Avans mediu</th>
            <th className="num">Treceri ratate</th>
            <th className="num">Alerte false pe zi</th>
            <th className="num">Alerte pe zi</th>
          </tr>
        </thead>
        <tbody>
          {rules.map((r) => (
            <tr key={r} className={r.includes('folosită') ? 'used' : ''}>
              <td>{r}</td>
              <td className="num">{one(row(r + LEAD))} min</td>
              <td className="num">
                {one(row(`${r}: treceri ratate`))} din {one(crossings)}
              </td>
              <td className="num">{one(row(`${r}: alerte false`))}</td>
              <td className="num">{one(row(`${r}: alerte`))}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <table className="zones lead-table">
        <thead>
          <tr>
            <th>Prognoza</th>
            <th className="num">Eroare la 15 min</th>
            <th className="num">la 30 min</th>
            <th className="num">la 60 min</th>
            <th className="num">Banda: treceri prinse cu 30–60 min înainte</th>
            <th className="num">Banda: zone arătate care trec</th>
            <th className="num">Ora greșită cu</th>
          </tr>
        </thead>
        <tbody>
          {methods.map((m) => (
            <tr key={m.key} className={m.used ? 'used' : ''}>
              <td>{m.name}</td>
              {[15, 30, 60].map((min) => (
                <td key={min} className="num">
                  {one(row(`Eroarea prognozei ${m.key} la ${min} min, %`))}%
                </td>
              ))}
              <td className="num">{one(row(`Banda, prognoza ${m.key}: treceri arătate cu 30–60 min înainte, %`))}%</td>
              <td className="num">{one(row(`Banda, prognoza ${m.key}: zone arătate care au trecut, %`))}%</td>
              <td className="num">~{one(row(`Banda, prognoza ${m.key}: eroarea orei estimate, min`))} min</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="muted small">
        Măsurat pe ziua fără FLOW, cu aceiași senzori, pentru că e singura zi în care alerta nu schimbă ce urmează. Avansul: de la
        momentul în care operatorul vede alerta până când zona trece de 85% pe adevăr; participanții o primesc după încă
        5 minute, la aprobare. Se numără doar alertele după care zona trece de 85% în cel mult 30 de minute; celelalte sunt
        „false”. O trecere e „ratată” dacă nu a avut nicio alertă în cele 30 de minute dinainte. La 20 de minute, unele alerte
        veneau prea devreme: se numărau false, iar pauza de 45 de minute o oprea pe următoarea. De aceea 15 minute dau mai
        puține alerte false și mai puține treceri ratate, cu aproape același avans (ales după măsurare, verificat pe alte 5
        rulări). Prognoza pe program folosește gusturile din model, deci în realitate ar ieși mai slab.
      </p>
    </section>
  )
}

/** Câți oameni a anunțat FLOW la alerte și dacă a ajuns: ziua afișată, plus media pe rulări. */
function DosingCard({ d, p, c }: { d: DayResult; p: Spread; c: SimConfig }) {
  const x = d.dosing!
  const [needed, reached, capped, perAlert, , moved, revenue] = p.rows
  /** Media pe rulări, de pus după valoarea zilei afișate; nimic cât timp e o singură rulare. */
  const avg = (text: string) => (p.runs > 1 ? `medie pe ${p.runs} rulări: ${text}` : '')
  const join = (...parts: string[]) => parts.filter(Boolean).join(' · ')
  return (
    <section className="card">
      <header className="card-head">
        <h2>Câți oameni am anunțat</h2>
        <span className="tag">ținta: sub {c.redirectTarget}% în 15 minute</span>
      </header>
      <dl className="stats">
        <Kpi
          label="Zona sub țintă după 15 minute"
          value={x.needed ? `${x.reached} din ${x.needed}` : '—'}
          hint={join('alerte cu ceva de mutat', avg(`${nf.format(reached.mean)}% (${nf.format(reached.min)}–${nf.format(reached.max)}%)`))}
        />
        <Kpi
          label="Anunțați"
          value={nf.format(x.notified)}
          hint={join(
            x.needed ? `~${nf.format(Math.round(x.notified / x.needed))} pe alertă` : 'nicio alertă cu ceva de mutat',
            avg(`${nf.format(Math.round(perAlert.mean))} pe alertă`),
          )}
        />
        <Kpi
          label="Au plecat după sugestie"
          value={nf.format(x.moved)}
          hint={join(`din ${nf.format(x.followers)} care au acceptat-o`, avg(nf.format(Math.round(moved.mean))))}
        />
        <Kpi
          label="Alerte plafonate"
          value={nf.format(x.capped)}
          hint={join('prea puțini cu aplicația în zonă sau puțin loc liber în jur', avg(nf.format(capped.mean)))}
        />
        <Kpi label="Vânzări din sugestii" value={lei(x.pushRevenue)} hint={avg(lei(Math.round(revenue.mean))) || undefined} />
      </dl>
      <p className="muted small">
        {d.alerts.length - x.needed} din {d.alerts.length} alerte nu aveau nimic de mutat când le-a aprobat operatorul: prognoza
        coborâse deja sub {c.redirectTarget}%. Ținta se verifică pe adevărul modelului, la 15 minute. Alertele vin și pe zone care
        încă nu trecuseră de prag, iar unele nici n-ar fi trecut, deci procentul nu e o rată de succes și nu se compară cu
        măsurătorile de dinainte de 8.12 seara, făcute la 10 minute. În model urmează sugestia tot{' '}
        {Math.round(c.followRate * 100)}% din cei anunțați, cât a presupus și planul, deci rezultatul arată doar ce lipsește din
        plan: prea puțini cu aplicația, oameni care continuă să vină și erorile estimării. „Vânzări din sugestii” sunt cumpărăturile
        celor care au urmat-o, la locul spre care au plecat.{' '}
        {needed.mean > 0 && `Media pe rulări: ${nf.format(needed.mean)} alerte cu ceva de mutat pe zi.`}
      </p>
    </section>
  )
}

function CompareList({ items }: { items: Comparison['plus'] }) {
  if (!items.length) return <p className="muted">Niciunul în această zi.</p>
  return (
    <ul className="cmp">
      {items.map((i) => (
        <li key={i.label}>
          <strong>{i.label}</strong>
          <span>
            {i.without} → {i.with}
          </span>
          <span className="muted small">{i.delta}</span>
        </li>
      ))}
    </ul>
  )
}

function Report({ d }: { d: DayResult }) {
  const k = d.kpi
  const attempts = k.transactions + k.lostSales
  const withNames = d.venues.map((v) => ({ ...v, name: VENUES[v.id].name, cat: VENUES[v.id].cat }))
  const top = [...withNames].sort((a, b) => b.revenue - a.revenue).slice(0, 10)
  const topLost = [...withNames].sort((a, b) => b.lost - a.lost).slice(0, 5).filter((v) => v.lost > 0)
  const quiet = withNames.filter((v) => COMMERCE[v.cat].price > 0).sort((a, b) => a.revenue - b.revenue).slice(0, 5)
  const areas = [...d.areas].sort((a, b) => b.peak - a.peak)
  return (
    <>
      <section className="card">
        <h2>Raportul zilei</h2>
        <dl className="stats">
          <Kpi label="Vârf în stațiune" value={nf.format(k.peakPresent)} hint="oameni în același timp" />
          <Kpi label="Vânzări încasate" value={lei(k.revenue)} hint={`${lei(Math.round(k.revenue / d.people))} pe persoană`} />
          <Kpi label="Tranzacții" value={nf.format(k.transactions)} />
          <Kpi
            label="Vânzări pierdute la coadă"
            value={nf.format(k.lostSales)}
            hint={`${attempts ? Math.round((k.lostSales / attempts) * 100) : 0}% din încercări · ~${lei(k.lostValue)}`}
          />
          <Kpi label="Drumuri făcute degeaba" value={nf.format(k.wastedTrips)} hint="au găsit zona plină" />
          <Kpi label="Persoane-minute în zone foarte aglomerate" value={nf.format(k.crowdedPersonMin)} />
          <Kpi label="Mers pe jos" value={`${nf.format(k.avgWalkM)} m`} hint="medie pe persoană" />
          {d.flow && (
            <Kpi
              label="Alerte aprobate"
              value={nf.format(k.alerts)}
              hint={`în medie ${nf.format(Math.round((k.alerts / (STEPS / 12)) * 10) / 10)} pe oră · cel mult ${Math.max(...d.areaSeries.map((_, s) => alertsInHour(d, s)))} într-o oră`}
            />
          )}
        </dl>
      </section>

      <section className="card">
        <h2>Cele mai aglomerate zone</h2>
        <table className="zones">
          <thead>
            <tr>
              <th>Zonă</th>
              <th className="num">Vârf</th>
              <th>La ora</th>
              <th className="num">Min. aglomerat</th>
              <th className="num">Min. foarte aglomerat</th>
            </tr>
          </thead>
          <tbody>
            {areas.map((a) => (
              <tr key={a.id}>
                <td>{a.name}</td>
                <td className={`num ${a.peak >= 85 ? 'num-over' : ''}`}>{a.peak}%</td>
                <td>{a.peakAt}</td>
                <td className="num">{a.minAglomerat}</td>
                <td className="num">{a.minFoarte}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {d.alerts.length > 0 && (
          <p className="muted small">
            Alerte: {d.alerts.slice(0, 8).map((a) => `${a.at} ${a.area}`).join(' · ')}
            {d.alerts.length > 8 ? ` · și încă ${d.alerts.length - 8}` : ''}
          </p>
        )}
      </section>

      <section className="card">
        <h2>Vânzări după unde s-au dus oamenii</h2>
        <table className="zones">
          <thead>
            <tr>
              <th>Categorie</th>
              <th className="num">Vizite</th>
              <th className="num">Vânzări</th>
              <th className="num">Încasări</th>
              <th className="num">Pierdute la coadă</th>
            </tr>
          </thead>
          <tbody>
            {d.byCat.map((c) => (
              <tr key={c.cat}>
                <td>{c.label}</td>
                <td className="num">{nf.format(c.visits)}</td>
                <td className="num">{nf.format(c.transactions)}</td>
                <td className="num">{c.revenue ? lei(c.revenue) : '—'}</td>
                <td className="num">{nf.format(c.lost)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="plusminus">
          <div>
            <h3>Top 10 locuri după încasări</h3>
            <ol className="recs">
              {top.map((v) => (
                <li key={v.id}>
                  {v.name}: <strong>{lei(v.revenue)}</strong> <span className="muted">({nf.format(v.transactions)} vânzări)</span>
                </li>
              ))}
            </ol>
          </div>
          <div>
            <h3>Unde s-au pierdut cele mai multe vânzări</h3>
            <ol className="recs">
              {topLost.map((v) => (
                <li key={v.id}>
                  {v.name}: <strong>{nf.format(v.lost)}</strong> clienți plecați
                </li>
              ))}
            </ol>
            <h3>Cele mai slabe încasări</h3>
            <ol className="recs">
              {quiet.map((v) => (
                <li key={v.id}>
                  {v.name}: <strong>{lei(v.revenue)}</strong>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>

      <section className="card">
        <h2>Personalități și evenimente</h2>
        <div className="plusminus">
          <table className="zones">
            <thead>
              <tr>
                <th>Personalitate</th>
                <th className="num">Oameni</th>
                <th className="num">Cheltuit în medie</th>
              </tr>
            </thead>
            <tbody>
              {d.byPersona.map((p) => (
                <tr key={p.id}>
                  <td>{p.name}</td>
                  <td className="num">{nf.format(p.people)}</td>
                  <td className="num">{lei(p.avgSpend)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <table className="zones">
            <thead>
              <tr>
                <th>Eveniment</th>
                <th>Ore</th>
                <th className="num">Public maxim</th>
              </tr>
            </thead>
            <tbody>
              {d.events.map((e) => (
                <tr key={e.name}>
                  <td>
                    {e.name}
                    <br />
                    <span className="muted small">{e.venue}</span>
                  </td>
                  <td>{e.time}</td>
                  <td className="num">{nf.format(e.peak)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </>
  )
}

function Assumptions({ c, tookMs }: { c: SimConfig; tookMs: number }) {
  return (
    <details className="card assumptions">
      <summary>Ipotezele din spatele cifrelor</summary>
      <ul>
        <li>Toate cifrele sunt rezultatul unui model, nu date NIBIRU. Programul zilelor este cel publicat pe nibiru.net.</li>
        <li>
          {nf.format(c.people)} de oameni pe zi este peste zilele declarate public pentru 2026 (42.000 în medie, 70.000 la vârf).
        </li>
        <li>
          Capacitățile zonelor sunt alese de noi, potrivite pe cererea din model astfel încât ziua fără FLOW să aibă și zone
          aglomerate, și zone liniștite. Care zone ies aglomerate în zilele 1–3 este deci în mare parte o alegere, nu o
          descoperire.
        </li>
        <li>Prețurile, ritmul de servire și gusturile personalităților sunt tot ipoteze.</li>
        <li>
          Mecanismul FLOW a fost corectat de trei ori după ce am văzut rezultate: prima variantă muta aglomerația în zonele
          libere și scădea vânzările cu ~7%; am adăugat dozarea pe zonă, codurile limitate pe stand și excluderea standurilor
          pline. Pe 8.12, alerta s-a schimbat din penalizare pentru toți cei cu FLOW în sugestie trimisă doar câtor trebuie
          (O4); schimbarea a fost decisă înainte de a-i vedea rezultatele. Tot pe 8.12, alerta pornește pe prognoza liniară la
          15 minute (înainte: zona peste 70% și prognoza la 10 minute peste 85%), ca operatorul să afle mai devreme. Prognoza
          liniară a fost aleasă pe un prototip; 15 minute în loc de 20 au fost alese după măsurare, pentru mai puține alerte
          false, și verificate pe alte 5 rulări.
        </li>
        <li>Pozițiile locurilor sunt citite de pe harta oficială și sunt aproximative.</li>
        <li>
          Cu FLOW: {Math.round(c.adoption * 100)}% din public vede starea zonelor, primește alternative doar cât loc are zona și
          nu primește sugestii spre standuri pline. Operatorul aprobă fiecare alertă după {c.operatorDelayMin} minute.
        </li>
        <li>
          Oferte: reducere de {Math.round(c.discount * 100)}%, doar la mâncare, cafenele/baruri și magazine, doar în zone libere,
          cu număr limitat de coduri pe stand. Partenerii sunt doar activări, fără vânzări în model.
        </li>
        <li>
          {c.estimator === 'senzori'
            ? `FLOW decide pe estimarea din senzori simulați (porți, camere, Wi-Fi, aplicație, case; zgomot ×${nf.format(c.sensorNoise)}), nu pe adevăr. Rapoartele de mai sus și harta din Simulare sunt pe adevărul modelului; Operator și Utilizator arată ce a estimat FLOW.`
            : 'FLOW decide pe adevărul modelului, ca și cum ar ști exact câți oameni sunt în fiecare zonă. Comută pe „Estimarea din senzori” ca să vezi ce costă faptul că nu știe.'}
        </li>
        <li>
          Alertele anunță doar câți trebuie: cei care trebuie să plece ca zona să ajungă sub {c.redirectTarget}%, împărțiți la{' '}
          {Math.round(c.followRate * 100)}%, cât presupunem că urmează sugestia. Plafonul este numărul celor cu aplicația din zonă.
          Cei anunțați sunt împărțiți pe cel mult 3 zone libere din apropiere, după locul liber din fiecare. Notificarea ajunge doar
          la telefoanele din zonă (ipoteză: geofencing pe telefon). Cine o urmează pleacă imediat, iar în model o urmează tot{' '}
          {Math.round(c.followRate * 100)}%.
        </li>
        <li>Cele două zile dintr-o pereche au același public și aceleași zaruri: diferă doar deciziile schimbate de FLOW.</li>
        <li>
          Zilele afișate sunt prima rulare. Tabelul „Cât ține rezultatul de hazard” repetă totul de {c.runs} ori cu alte zaruri
          și arată media și extremele.
        </li>
        <li>
          {c.hysteresis > 0
            ? `Starea pe care o publică FLOW urcă la prag și coboară abia cu ${c.hysteresis} puncte sub el. Minutele din rapoarte sunt numărate după pragurile brute.`
            : 'Starea zonelor urmează pragurile brute. Se poate face „lipicioasă” din Configurare: mai puține schimbări de stare, dar vânzări ceva mai mici în model.'}
        </li>
      </ul>
      <p className="muted small">Calculul celor 9 rulări a durat {nf.format(tookMs)} ms.</p>
    </details>
  )
}
