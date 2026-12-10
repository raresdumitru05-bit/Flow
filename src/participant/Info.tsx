import { useMemo } from 'react'
import { DAY_LABEL, OPTIONS, VIBES, ZONE_BY_ID } from '../../shared/fixture'
import { ENTRANCES } from '../../shared/mapReal'
import { HELP } from '../../shared/paths'
import type { PublicState } from '../../shared/types'
import { FestivalMap } from '../components/FestivalMap'
import { SimBadge } from '../components/Status'
import { pathTo } from './data'
import { Link, type Page } from './route'

/** Informații și siguranță: „Urgență”, punctele de ajutor, programul zilei, accesul și contactul.
 *  Ce nu știm încă de la organizatori e marcat „de completat”, nu inventat. */
export function Info(props: { state: PublicState; go: (p: Page) => void; onHelp: () => void; onVibe: () => void }) {
  const { state } = props
  // aceeași listă pentru hartă și pentru rândurile de sub ea; se reface doar când te muți, ca harta să nu se redeseneze la fiecare actualizare
  const points = useMemo(() => HELP.map((h) => ({ ...h, min: pathTo(state.me.zoneId, h.at).walkMin })).sort((a, b) => a.min - b.min), [state.me.zoneId])
  const vibe = VIBES.find((v) => v.id === state.me.vibe)
  return (
    <div className="p-page p-narrow">
      <h1 className="display h-page">Informații și siguranță</h1>

      <section className="sos-card" aria-labelledby="sos-h">
        <h2 id="sos-h">Urgență</h2>
        <p>
          <strong>Ceri ajutor operatorului</strong> și vezi drumul spre cel mai apropiat punct de ajutor.
        </p>
        <button className="btn btn-danger" disabled={!!state.me.help} onClick={props.onHelp}>
          {state.me.help ? 'Cerere trimisă' : 'Cere ajutor'}
        </button>
        <p>
          Urgență gravă? <strong>Sună la 112.</strong>
        </p>
        <details>
          <summary>Cum funcționează</summary>
          <p className="small">
            Operatorul primește zona în care ești. Cererea ajunge doar la el, niciodată la alți participanți, și merge oricând. Butonul nu este
            „Mod urgență”: acela e al organizatorului, care îți trimite el un mesaj când e cazul. În prototip, zona ta e simulată; nu citim
            poziția telefonului.
          </p>
        </details>
      </section>

      <section className="card">
        <h2>Puncte de ajutor</h2>
        <p className="muted small">NIBIRU, Costinești. De la {ZONE_BY_ID[state.me.zoneId].name}, pe alei:</p>
        <div className="info-map">
          <FestivalMap zones={state.zones} me={state.me.zoneId} points={points} />
        </div>
        <ul className="rows">
          {points.map((h, i) => (
            <li key={h.name} className="row">
              <span className="row-main">
                <strong>{h.name}</strong>
                {i === 0 && <span className="muted">cel mai aproape de tine</span>}
              </span>
              <span className="row-side">{h.min} min</span>
            </li>
          ))}
        </ul>
      </section>

      <section className="card">
        <header className="card-head">
          <h2>Programul de azi</h2>
          <span className="tag">{DAY_LABEL}</span>
        </header>
        <ul className="rows">
          {OPTIONS.map((o) => (
            <li key={o.id} className="row">
              <span className="row-main">
                <strong>{o.name}</strong>
                <span className="muted">
                  {ZONE_BY_ID[o.zoneId].name}
                  {o.note ? ` · ${o.note}` : ''}
                </span>
              </span>
              <span className="row-side">{o.time}</span>
            </li>
          ))}
        </ul>
        <p className="muted small">Programul este cel publicat pe nibiru.net. Orele activităților sunt demo.</p>
      </section>

      <section className="card">
        <h2>Cum intri, te miști și ieși</h2>
        <ul className="rows">
          {ENTRANCES.map((e) => (
            <li key={e.name} className="row">
              <span className="row-main">
                <strong>{e.name}</strong>
                <span className="muted">intrare, pe hartă</span>
              </span>
            </li>
          ))}
        </ul>
        <p>Prin stațiune, drumurile din aplicație merg pe aleile reale, socotite la aproximativ 75 de metri pe minut.</p>
        <p className="ph">
          <strong>De completat cu organizatorii</strong>
          Orarul porților, regulile de acces, brățara și punctele de top-up, pe unde se iese după concert.
        </p>
      </section>

      <section className="card">
        <h2>Contact organizator</h2>
        <p className="ph">
          <strong>De completat cu organizatorii</strong>
          Telefon, e-mail, obiecte pierdute.
        </p>
      </section>

      <section className="card">
        <h2>Despre tine și despre FLOW</h2>
        <p className="here">
          <span>
            Vibe: <strong>{vibe?.label ?? 'neales'}</strong>
          </span>
          <button className="btn btn-ghost btn-small" onClick={props.onVibe}>
            {vibe ? 'Schimbă' : 'Alege'}
          </button>
        </p>
        <p className="muted small">
          <SimBadge /> Aglomerația din aplicație e simulată. Descrierile și meniurile standurilor sunt demonstrative. Harta: date ©{' '}
          <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">
            OpenStreetMap
          </a>
          .
        </p>
        <Link to="poveste" go={props.go} className="btn btn-secondary">
          Povestea FLOW
        </Link>
      </section>
    </div>
  )
}
