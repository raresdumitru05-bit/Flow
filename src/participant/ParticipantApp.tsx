import { useState } from 'react'
import { ZONE_BY_ID } from '../../shared/fixture'
import type { Cat } from '../../shared/world'
import { TabBar } from '../components/Phone'
import { useParticipant } from './data'
import { Deals } from './Deals'
import { Home } from './Home'
import { Info } from './Info'
import { MapPage, type MapSel } from './MapPage'
import { Link, usePage, type Page } from './route'
import { Story } from './Story'

const NAV: [Page, string][] = [
  ['acasa', 'Acasă'],
  ['harta', 'Hartă'],
  ['oferte', 'Oferte'],
  ['poveste', 'Poveste'],
  ['info', 'Info'],
]

/** Sigla: litere trase dintr-o singură linie, cu două valuri în O. E desenată, nu scrisă, ca să arate la fel și înainte să se încarce fonturile. */
function Logo() {
  return (
    <svg className="logo" viewBox="5 1 127 38" role="img" aria-label="FLOW">
      <g transform="skewX(-10) translate(8 0)">
        <path d="M8 34V6h15M8 20h12M36 6v28h13M94 6l6 28 7-20 7 20 6-28" />
        <ellipse cx="71" cy="20" rx="11.5" ry="14" />
        <path className="logo-wave" d="M64 17c2.5-2.5 4.5-2.5 7 0s4.5 2.5 7 0M64 24c2.5-2.5 4.5-2.5 7 0s4.5 2.5 7 0" />
      </g>
    </svg>
  )
}

/** Rama aplicației participantului: bara cu „Urgență”, mesajele care nu așteaptă (organizator, ajutor), pagina curentă și taburile.
 *  Paginile stau fiecare în fișierul ei; datele vin doar prin useParticipant. */
export function ParticipantApp() {
  const p = useParticipant()
  const [page, go] = usePage()
  const [asking, setAsking] = useState(false)
  // ce arată harta: ținut aici, ca alte pagini să poată deschide harta direct pe o ofertă, pe o categorie sau pe „Ne întâlnim?”
  const [sel, setSel] = useState<MapSel>(null)
  const [cat, setCat] = useState<Cat | null>(null)
  const [recRoute, setRecRoute] = useState(false)
  const [pickingVibe, setPickingVibe] = useState(false)
  const { state, error } = p

  if (!state)
    return (
      <main className="p-loading">
        <Logo />
        <p className="muted">{error ? `Nu pot ajunge la FLOW: ${error.message}` : 'Se încarcă…'}</p>
      </main>
    )

  const help = state.me.help
  const zone = ZONE_BY_ID[state.me.zoneId].name
  const openMap = (s: MapSel = null) => {
    setSel(s)
    go('harta')
  }
  // Mesajul aprobat de operator se vede pe orice pagină; pe hartă, când fișa îl arată deja întreg, nu îl repetăm.
  const hasMsg = !state.emergency && !!state.message && (!!state.rec || state.noAlternative || !state.me.vibe)
  const msgInSheet = page === 'harta' && sel === null && !help && !!state.me.vibe

  return (
    <div className={`p-shell page-${page}`}>
      {/* Tot ce e aici apare pe loc, fără animație, și rămâne pe ecran când derulezi. */}
      <div className="p-top">
        <header className="p-bar">
          <div className="brand">
            <Link to="acasa" go={go} aria-label="FLOW, pagina Acasă">
              <Logo />
            </Link>
            <span className="brand-note" title="Toate valorile sunt simulate pentru demo">
              simulat
            </span>
          </div>
          <nav className="p-nav" aria-label="Pagini">
            {NAV.map(([id, label]) => (
              <Link key={id} to={id} go={go} current={page === id}>
                {label}
              </Link>
            ))}
          </nav>
          <button className="sos-fab" disabled={!!help} onClick={() => setAsking(true)} aria-label="Urgență: cerere de ajutor către operator">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M9 3h6v6h6v6h-6v6H9v-6H3V9h6z" />
            </svg>
            Urgență
          </button>
        </header>

        <div className="p-live">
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
                Trimitem operatorului zona în care ești ({zone}) și îți arătăm drumul spre cel mai apropiat punct de ajutor. Pentru o urgență
                gravă sună la 112.
              </p>
              <div className="actions">
                <button
                  className="btn btn-danger"
                  onClick={async () => {
                    await p.help(true)
                    setAsking(false)
                    go('harta')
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
                <strong>{zone}</strong>. Mergi la <strong>{help.point}</strong>, la {help.route.walkMin} min pe alei: drumul e pe hartă. Pentru o
                urgență gravă sună la 112.
              </p>
              <p className="muted small">Demonstrativ: locația este zona simulată, nu poziția reală a telefonului.</p>
              <div className="actions">
                {page !== 'harta' && (
                  <button className="btn btn-primary" onClick={() => go('harta')}>
                    Vezi drumul
                  </button>
                )}
                <button className="btn btn-secondary" onClick={() => p.help(false)}>
                  Anulează cererea
                </button>
              </div>
            </section>
          )}
          {hasMsg && !msgInSheet && (
            <section className="banner banner-msg" role="status">
              <h2>Mesaj de la organizator</h2>
              <p>{state.message}</p>
              <div className="actions">
                {state.rec && (
                  <button
                    className="btn btn-primary"
                    onClick={() => {
                      setRecRoute(true)
                      openMap()
                    }}
                  >
                    Vezi alternativa
                  </button>
                )}
                {!state.me.vibe && (
                  <button
                    className="btn btn-primary"
                    onClick={() => {
                      setPickingVibe(true)
                      openMap()
                    }}
                  >
                    Alege un vibe
                  </button>
                )}
              </div>
            </section>
          )}
          {p.notice && (
            <p className="banner banner-warn" role="status">
              {p.notice}
            </p>
          )}
        </div>
      </div>

      <main className="p-main">
        {page === 'acasa' && <Home state={state} go={go} openMap={openMap} setCat={setCat} onHelp={() => setAsking(true)} />}
        {page === 'harta' && (
          <MapPage
            state={state}
            p={p}
            sel={sel}
            setSel={setSel}
            cat={cat}
            setCat={setCat}
            recRoute={recRoute}
            setRecRoute={setRecRoute}
            pickingVibe={pickingVibe}
            setPickingVibe={setPickingVibe}
          />
        )}
        {page === 'oferte' && <Deals state={state} p={p} onRoute={() => openMap('offer')} />}
        {page === 'info' && (
          <Info
            state={state}
            go={go}
            onHelp={() => setAsking(true)}
            onVibe={() => {
              setPickingVibe(true)
              openMap()
            }}
          />
        )}
        {page === 'poveste' && <Story go={go} />}
      </main>

      <TabBar
        value={page}
        onChange={go}
        tabs={[
          { id: 'acasa', label: 'Acasă', icon: 'home' },
          { id: 'harta', label: 'Hartă', icon: 'map' },
          { id: 'oferte', label: 'Oferte', icon: 'deals', badge: !!state.deal?.canClaim },
          { id: 'info', label: 'Info', icon: 'info' },
        ]}
      />
    </div>
  )
}
