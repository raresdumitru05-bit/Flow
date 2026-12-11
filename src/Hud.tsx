import { useEffect, useState } from 'react'
import type { SimConfig, SimRun } from '../server/daysim'
import { ALL_SCENARIOS, DAYS, STEPS, clockOf } from '../shared/world'
import { call, opsKey } from './api'
import { SimBadge } from './components/Status'
import { DayOps, DayUser, type JackpotStop, type Sos } from './sim/DayViews'
import { SimPage } from './sim/SimPage'
import { useFlowState } from './useFlowState'

type Tab = 'sim' | 'ops' | 'user'
const TABS: { id: Tab; path: string; label: string }[] = [
  { id: 'sim', path: '/', label: 'Simulare' },
  { id: 'ops', path: '/ops', label: 'Operator' },
  { id: 'user', path: '/user', label: 'Utilizator' },
]
const tabOf = (path: string): Tab => (path.startsWith('/ops') ? 'ops' : path.startsWith('/user') ? 'user' : 'sim')
const key = opsKey()
const total = (row: number[]) => row.reduce((a, b) => a + b, 0)

export interface SimStatus {
  busy: boolean
  runId: number
  defaults: SimConfig
  /** Portul pe care rulează demo-ul live, pe aceeași mașină; 0 pe Vercel, unde nu există. */
  livePort: number
  /** Pe Vercel: rularea implicită, calculată la build (scripts/sim-static.mts); nu se poate rula din nou. */
  static?: boolean
}

/** Bara de sus: cele trei secțiuni și ceasul comun. Ziua și ora alese aici sunt aceleași în Simulare, Operator și Utilizator.
 *  Demo-ul live (aprobare manuală, QR, aplicația de telefon) nu e aici: are adresa lui, spre care duce linkul din bară. */
export function Hud() {
  const [tab, setTab] = useState<Tab>(() => tabOf(location.pathname))
  const { state: status } = useFlowState<SimStatus>('/api/sim')
  const [run, setRun] = useState<SimRun | null>(null)
  const [day, setDay] = useState(0)
  const [step, setStep] = useState(72)
  const [playing, setPlaying] = useState(false)
  const [notice, setNotice] = useState<string | null>(null)
  const [sos, setSos] = useState<Sos | null>(null) // cererea de ajutor din telefonul zilei alese, văzută și de operator
  const [jackpotStop, setJackpotStop] = useState<JackpotStop | null>(null) // operatorul a oprit Jackpot (P1-3); telefonul îl ascunde

  useEffect(() => {
    const onPop = () => setTab(tabOf(location.pathname))
    addEventListener('popstate', onPop)
    return () => removeEventListener('popstate', onPop)
  }, [])

  const runId = status?.runId ?? 0
  // se reîncarcă la o rulare nouă și încă o dată când se termină rulările cu alt hazard (busy devine false)
  const busy = status?.busy ?? false
  useEffect(() => {
    if (runId) call<SimRun>('/api/sim/run').then(setRun, (e) => setNotice((e as Error).message))
  }, [runId, busy])

  // La schimbarea zilei sau la o rulare nouă, ceasul sare la ora cu cei mai mulți oameni în stațiune.
  // Depinde de id-ul rulării, nu de obiect: completarea intervalelor nu mută ceasul.
  const loadedId = run ? runId : 0
  useEffect(() => {
    if (!run) return
    const series = run.days[day].areaSeries
    setStep(series.reduce((best, row, i) => (total(row) > total(series[best]) ? i : best), 0))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loadedId, day])

  useEffect(() => {
    if (!playing) return
    const t = setInterval(() => setStep((s) => (s + 1) % STEPS), 350)
    return () => clearInterval(t)
  }, [playing])

  const go = (t: (typeof TABS)[number]) => {
    history.pushState(null, '', t.path + location.search)
    setTab(t.id)
  }
  const startRun = async (config: SimConfig) => {
    if (status?.static) return setNotice('Aici se vede doar rularea cu setările implicite, calculată la publicare. Pentru alte setări, rulează FLOW pe laptop (npm run dev).')
    try {
      await call('/api/ops/sim/run', { body: { config }, key })
      setNotice(null)
    } catch (e) {
      setNotice((e as Error).message)
    }
  }

  return (
    <>
      <nav className="hud" aria-label="Secțiuni FLOW">
        <span className="wordmark">FLOW</span>
        <div className="hud-tabs">
          {TABS.map((t) => (
            <button key={t.id} className={tab === t.id ? 'active' : ''} aria-current={tab === t.id ? 'page' : undefined} onClick={() => go(t)}>
              {t.label}
            </button>
          ))}
        </div>
        <SimBadge text="TOTUL ESTE SIMULAT" />
        {!!status?.livePort && (
          <a className="btn btn-ghost btn-small" href={`http://${location.hostname}:${status.livePort}/${location.search}`} target="_blank" rel="noreferrer">
            Demo live ↗
          </a>
        )}
        {run && (
          <div className="hud-clock">
            <label>
              <span className="sr-only">Ziua</span>
              <select value={day} onChange={(e) => setDay(Number(e.target.value))}>
                {run.days.map((d, i) => (
                  <option key={i} value={i}>
                    Ziua {i + 1} · {DAYS[i].flow ? 'cu FLOW' : 'fără FLOW'} · {ALL_SCENARIOS[DAYS[i].scenario].title}
                  </option>
                ))}
              </select>
            </label>
            <button className="btn btn-ghost btn-small" onClick={() => setPlaying(!playing)}>
              {playing ? 'Pauză' : 'Redă ziua'}
            </button>
            <label className="hud-time">
              <span>
                Ora {clockOf(step)} · {new Intl.NumberFormat('ro-RO').format(total(run.days[day].areaSeries[step]))} oameni
              </span>
              <input type="range" min={0} max={STEPS - 1} value={step} onChange={(e) => setStep(Number(e.target.value))} />
            </label>
          </div>
        )}
      </nav>

      {tab === 'sim' && <SimPage status={status} run={run} day={day} setDay={setDay} step={step} onRun={startRun} notice={notice} />}
      {tab !== 'sim' && !run && <main className="o-gate muted">Se calculează zilele simulate…</main>}
      {tab === 'ops' && run && <DayOps run={run} day={day} step={step} sos={sos} onAck={() => sos && setSos({ ...sos, ack: true })} jackpotStop={jackpotStop} setJackpotStop={setJackpotStop} />}
      {tab === 'user' && run && <DayUser run={run} day={day} step={step} setDay={setDay} sos={sos} setSos={setSos} jackpotStop={jackpotStop} />}
    </>
  )
}
