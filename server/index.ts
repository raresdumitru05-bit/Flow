import express from 'express'
import os from 'node:os'
import path from 'node:path'
import { Worker } from 'node:worker_threads'
import { HOTSPOT, START_ZONE, VIBES, ZONE_BY_ID, routeBetween } from '../shared/fixture'
import type { Vibe } from '../shared/types'
import { enrich } from './ai'
import { DEFAULT_CONFIG, clampConfig, type SimConfig, type SimRun } from './daysim'
import {
  arrive,
  claim,
  ackHelp,
  createState,
  setHelp,
  currentEligible,
  decide,
  next,
  opsView,
  participant,
  publicView,
  setEmergency,
  setOffer,
  tick,
  type State,
} from './sim'

try {
  process.loadEnvFile()
} catch {
  // fără .env: rulăm pe valorile implicite și pe reguli
}

// Două adrese în același proces: PORT = HUD-ul cu simularea pe zile, LIVE_PORT = demo-ul live (operatorul și /p).
const PORT = Number(process.env.PORT ?? 3000)
const LIVE_PORT = Number(process.env.LIVE_PORT ?? 4000)
if (PORT === LIVE_PORT) throw new Error(`PORT și LIVE_PORT sunt amândouă ${PORT}: HUD-ul și demo-ul live au nevoie de porturi diferite.`)
// Fără OPS_KEY în .env, dashboard-ul este deschis oricui ajunge la /ops. Setează cheia înainte de un demo public.
const OPS_KEY = process.env.OPS_KEY || ''
// adaptoarele virtuale (Docker, WSL) nu sunt accesibile de pe telefoane
const lanIp = Object.entries(os.networkInterfaces())
  .filter(([name]) => !/vEthernet|docker|vbox|vmware/i.test(name))
  .flatMap(([, addrs]) => addrs ?? [])
  .find((i) => i.family === 'IPv4' && !i.internal)?.address
const PUBLIC_URL = process.env.PUBLIC_URL || `http://${lanIp ?? 'localhost'}:${LIVE_PORT}`

let state = createState()

/** Pornește apelul AI pentru alerta abia creată. Textul pe reguli este deja în stare; AI-ul doar îl înlocuiește. */
async function runAi(s: State) {
  const alert = s.alert!
  const eligible = currentEligible(s)
  s.ai = 'pending'
  try {
    const out = await enrich({
      facts: alert.facts,
      zoneName: ZONE_BY_ID[HOTSPOT].name,
      vibes: VIBES,
      options: eligible.map((o) => ({
        ...o,
        zoneName: ZONE_BY_ID[o.zoneId].name,
        walkMin: routeBetween(HOTSPOT, o.zoneId)!.walkMin,
      })),
    })
    if (s !== state || s.alert !== alert) return // între timp s-a dat Reset
    alert.summary = out.summary
    alert.source = 'ai'
    for (const r of out.recs) {
      // AI-ul alege doar dintre opțiunile eligibile; orice alt id este ignorat.
      if (eligible.some((o) => o.id === r.optionId)) s.recs[r.vibe] = { ...r, source: 'ai' }
    }
    s.ai = 'ai'
    s.aiNote = null
  } catch (e) {
    if (s !== state) return
    s.ai = 'rules'
    s.aiNote = e instanceof Error ? e.message : String(e)
    console.warn('[FLOW] AI indisponibil, rămânem pe reguli:', s.aiNote)
  }
}

setInterval(() => {
  if (tick(state)) void runAi(state)
}, 1000)

const app = express()
app.use(express.json({ limit: '2kb' }))

// Ce adresă a fost cerută se vede după portul pe care a sosit cererea (în spatele tunelului adresa publică nu are port).
// Fiecare adresă își servește doar paginile și API-ul ei; paginile celeilalte sunt trimise acolo.
const isSimApi = (p: string) => p.startsWith('/api/sim') || p === '/api/ops/sim/run'
app.use((req, res, nextFn) => {
  const live = req.socket.localPort === LIVE_PORT
  const query = req.originalUrl.slice(req.path.length) // păstrează ?key= și ?pid=
  if (req.path.startsWith('/api/')) {
    if (isSimApi(req.path) === live) return void res.status(404).json({ error: live ? 'Simularea pe zile este pe adresa HUD-ului.' : 'Demo-ul live este pe adresa lui.' })
  } else if (live && ['/', '/ops', '/user'].includes(req.path)) return void res.redirect(`/live${query}`)
  else if (!live && ['/p', '/live'].includes(req.path)) return void res.redirect(`http://${req.hostname}:${LIVE_PORT}${req.path}${query}`)
  nextFn()
})

const pidOf = (v: unknown) => (typeof v === 'string' && /^[\w-]{6,40}$/.test(v) ? v : null)
const isVibe = (v: unknown): v is Vibe => VIBES.some((x) => x.id === v)

app.get('/api/state', (req, res) => {
  const pid = pidOf(req.query.pid)
  const view = pid && publicView(state, pid)
  if (!view) return void res.status(400).json({ error: 'Participant invalid.' })
  res.json(view)
})

app.post('/api/vibe', (req, res) => {
  const pid = pidOf(req.body?.pid)
  const p = pid && participant(state, pid)
  if (!p || !isVibe(req.body?.vibe)) return void res.status(400).json({ error: 'Cerere invalidă.' })
  p.vibe = req.body.vibe
  res.json({ ok: true })
})

app.post('/api/claim', (req, res) => {
  const pid = pidOf(req.body?.pid)
  if (!pid) return void res.status(400).json({ error: 'Participant invalid.' })
  const r = claim(state, pid)
  res.status(r.error ? 409 : 200).json(r)
})

app.post('/api/arrived', (req, res) => {
  const pid = pidOf(req.body?.pid)
  const target = req.body?.target
  if (!pid || (target !== 'rec' && target !== 'deal')) return void res.status(400).json({ error: 'Cerere invalidă.' })
  const error = arrive(state, pid, target)
  res.status(error ? 409 : 200).json({ error })
})

// Tot ce urmează este doar pentru operator.
app.use('/api/ops', (req, res, nextFn) => {
  if (OPS_KEY && req.get('x-ops-key') !== OPS_KEY) return void res.status(401).json({ error: 'Cheie de operator invalidă.' })
  nextFn()
})

app.get('/api/ops/state', (_req, res) => {
  res.json(opsView(state, `${PUBLIC_URL}/p`))
})

// Butonul de urgență al participantului: merge în orice fază, fără aprobarea operatorului.
app.post('/api/help', (req, res) => {
  const pid = pidOf(req.body?.pid)
  const error = pid ? setHelp(state, pid, req.body?.on === true) : 'Participant invalid.'
  res.status(error ? 400 : 200).json({ error })
})

// --- Simularea pe zile (100.000 de oameni, 3 scenarii × fără/cu FLOW). O singură rulare o dată. ---
let simRun: SimRun | null = null
let simBusy = false
let simRunId = 0
function startSim(cfg: SimConfig) {
  if (simBusy) return false
  simBusy = true
  // Zilele apar imediat ce prima rulare e gata și primesc un id nou (unic și după repornirea serverului).
  // Rulările cu alt hazard doar completează intervalele: același id, ca ecranul să nu se reseteze a doua oară.
  new Worker(new URL('./simWorker.ts', import.meta.url), { workerData: cfg })
    .on('message', (m: { main?: SimRun; done?: SimRun }) => {
      if (m.main) {
        simRun = m.main
        simRunId = Date.now()
      } else if (m.done) {
        simRun = m.done
        console.log(`[FLOW] Simulare pe zile gata în ${m.done.tookMs} ms (${cfg.people} oameni, ${cfg.runs} rulări).`)
      }
    })
    .on('error', (e) => console.error('[FLOW] Simularea pe zile a eșuat:', e))
    .on('exit', () => (simBusy = false))
  return true
}

app.get('/api/sim', (_req, res) => {
  res.json({ busy: simBusy, runId: simRunId, defaults: DEFAULT_CONFIG, livePort: LIVE_PORT })
})

app.get('/api/sim/run', (_req, res) => {
  res.json(simRun)
})

app.post('/api/ops/sim/run', (req, res) => {
  if (!startSim(clampConfig(req.body?.config))) return void res.status(409).json({ error: 'O simulare rulează deja.' })
  res.status(202).json({ error: null })
})

app.post('/api/ops/:action', (req, res) => {
  const on = req.body?.on === true
  let error: string | null = null
  switch (req.params.action) {
    case 'start':
      error = state.phase === 'idle' ? next(state) : 'Simularea rulează deja.'
      break
    case 'next':
      error = state.phase === 'idle' ? 'Apasă „Pornește simularea”.' : next(state)
      break
    case 'reset': {
      const old = state
      state = createState()
      // participanții rămân conectați și își păstrează vibe-ul
      for (const [id, p] of old.participants) state.participants.set(id, { vibe: p.vibe, zoneId: START_ZONE, followed: false, help: null })
      break
    }
    case 'approve':
      error = decide(state, 'approved')
      break
    case 'reject':
      error = decide(state, 'rejected')
      break
    case 'offer':
      error = setOffer(state, on)
      break
    case 'emergency':
      setEmergency(state, on)
      break
    case 'help-ack':
      error = pidOf(req.body?.pid) ? ackHelp(state, req.body.pid) : 'Cerere invalidă.'
      break
    default:
      return void res.status(404).json({ error: 'Acțiune necunoscută.' })
  }
  res.status(error ? 409 : 200).json({ error })
})

if (process.env.NODE_ENV === 'production') {
  app.use(express.static('dist'))
  app.use((_req, res) => res.sendFile(path.resolve('dist/index.html')))
} else {
  const { createServer } = await import('vite')
  const vite = await createServer({ server: { middlewareMode: true }, appType: 'spa' })
  app.use(vite.middlewares)
}

app.listen(LIVE_PORT)
app.listen(PORT, () => {
  startSim(DEFAULT_CONFIG)
  const key = OPS_KEY ? `?key=${OPS_KEY}` : ''
  console.log(`[FLOW] Simulare și ziua aleasă: http://localhost:${PORT}/${key}`)
  console.log(`[FLOW] Demo live, operator:   http://localhost:${LIVE_PORT}/${key}${OPS_KEY ? '' : '  (fără cheie: deschis oricui)'}`)
  console.log(`[FLOW] Demo live, telefon:    ${PUBLIC_URL}/p`)
  console.log(`[FLOW] AI:                    ${process.env.ANTHROPIC_API_KEY ? 'Claude' : 'fără cheie, rezervă pe reguli'}`)
})
